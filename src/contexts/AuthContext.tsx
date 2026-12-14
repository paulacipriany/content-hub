import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { withTimeout, withRetry } from '@/lib/utils';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'admin' | 'moderator' | 'social_media' | 'client';

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  theme: string;
  approved: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signUp: (email: string, password: string, displayName: string, role: AppRole) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updatePassword: (password: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfileAndRole = useCallback(async (userId: string, currentUser?: User | null) => {
    try {
      const [profileRes, roleRes] = await withRetry(
        () => Promise.all([
          supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
          supabase.rpc('get_user_role', { _user_id: userId }),
        ]),
        { retries: 2, ms: 8000, delay: 400 }
      ).catch(err => {
        console.warn('fetchProfileAndRole warning:', err);
        return [{ data: null, error: err }, { data: null, error: err }];
      });
      
      if (profileRes?.data) {
        setProfile(profileRes.data as Profile);
        console.log('Profile fetched:', profileRes.data);
      } else if (currentUser) {
        // Fallback profile if record is still propagating
        setProfile(prev => prev ?? {
          id: userId,
          user_id: userId,
          display_name: currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'Usuário',
          avatar_url: currentUser.user_metadata?.avatar_url || null,
          theme: 'light',
          approved: true,
        });
      }
      
      if (roleRes?.data) {
        setRole(roleRes.data as AppRole);
        console.log('Role fetched:', roleRes.data);
      } else if (currentUser?.user_metadata?.role) {
        setRole(currentUser.user_metadata.role as AppRole);
      } else {
        setRole(prev => prev ?? 'social_media');
      }
    } catch (err) {
      console.error('Fatal error in fetchProfileAndRole:', err);
    }
  }, []);

  useEffect(() => {
    console.log('AuthContext: Initializing...');
    let mounted = true;
    let initialized = false;
    let profileTimer: ReturnType<typeof setTimeout> | undefined;

    // Safety timeout: ensure loading spinner doesn't hang indefinitely
    const timeout = setTimeout(() => {
      if (mounted) {
        setLoading(false);
      }
    }, 6000);

    const initAuth = async () => {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!mounted) return;

        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          await fetchProfileAndRole(initialSession.user.id, initialSession.user);
        } else {
          setProfile(null);
          setRole(null);
        }
      } catch (err) {
        console.error('AuthContext: getSession failed:', err);
      } finally {
        initialized = true;
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        console.log('AuthContext: onAuthStateChange event:', event);
        if (!mounted) return;

        // Skip duplicate work if getSession already handled INITIAL_SESSION
        if (event === 'INITIAL_SESSION' && initialized) {
          return;
        }

        setSession(newSession);
        setUser(newSession?.user ?? null);
        clearTimeout(profileTimer);

        if (event === 'SIGNED_OUT') {
          setProfile(null);
          setRole(null);
          setLoading(false);
        } else if (newSession?.user) {
          // Auth callbacks run under the session lock. Query only after it is released.
          profileTimer = setTimeout(async () => {
            if (!mounted) return;
            await fetchProfileAndRole(newSession.user.id, newSession.user);
            if (mounted) setLoading(false);
          }, 0);
        } else {
          setProfile(null);
          setRole(null);
          if (mounted) setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      clearTimeout(timeout);
      clearTimeout(profileTimer);
      subscription.unsubscribe();
    };
  }, [fetchProfileAndRole]);

  const signUp = async (email: string, password: string, displayName: string, role: AppRole) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName, role },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setRole(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  const refreshProfile = async () => {
    if (user) await fetchProfileAndRole(user.id);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, role, loading, refreshProfile, signUp, signIn, signOut, resetPassword, updatePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
