import { act, render, screen, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

const mocks = vi.hoisted(() => ({
  callback: null as null | ((event: string, session: any) => unknown),
  locked: false,
  from: vi.fn(),
  rpc: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null } })),
      onAuthStateChange: vi.fn((callback) => {
        mocks.callback = callback;
        return { data: { subscription: { unsubscribe: mocks.unsubscribe } } };
      }),
    },
    from: mocks.from,
    rpc: mocks.rpc,
  },
}));

function Status() {
  const { loading, profile, role } = useAuth();
  return <div>{loading ? 'Carregando' : `${profile?.display_name ?? 'Sem perfil'} / ${role ?? 'Sem cargo'}`}</div>;
}

describe('auth session loading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.locked = false;
    mocks.from.mockImplementation(() => {
      if (mocks.locked) throw new Error('Query attempted inside session lock');
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { display_name: 'Paula', approved: true } }) }) }) };
    });
    mocks.rpc.mockImplementation(async () => {
      if (mocks.locked) throw new Error('Query attempted inside session lock');
      return { data: 'admin' };
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('releases the auth callback before loading the profile and role', async () => {
    render(<AuthProvider><Status /></AuthProvider>);
    await act(async () => {});
    mocks.locked = true;
    let result: unknown;
    act(() => {
      result = mocks.callback!('SIGNED_IN', { user: { id: 'user-1' } });
    });
    expect(result).toBeUndefined();
    expect(mocks.from).not.toHaveBeenCalled();
    mocks.locked = false;
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(mocks.from).toHaveBeenCalledWith('profiles');
    expect(mocks.rpc).toHaveBeenCalledWith('get_user_role', { _user_id: 'user-1' });
    expect(screen.getByText('Paula / admin')).toBeInTheDocument();
  });

  it('cancels pending profile loading when the user signs out', async () => {
    render(<AuthProvider><Status /></AuthProvider>);
    await act(async () => {});
    act(() => {
      mocks.callback!('SIGNED_IN', { user: { id: 'user-1' } });
      mocks.callback!('SIGNED_OUT', null);
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(screen.getByText('Sem perfil / Sem cargo')).toBeInTheDocument();
  });
});