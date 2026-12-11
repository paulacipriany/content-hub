import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { Home, FolderOpen, Calendar, GitBranch, CheckCircle, Image, BarChart3, Settings, ChevronLeft, ChevronRight, ChevronDown, Plus, LogOut, Users, Sun, Moon, ListTodo, Lightbulb, ClipboardList, Eye, CalendarClock, User, CalendarDays, StickyNote, FileText, Inbox } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { contrastText, generatePalette } from '@/lib/clientPalette';
import { useTheme } from 'next-themes';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import UserProfileDialog from './UserProfileDialog';
import { Button } from '@/components/ui/button';

const globalNavItems = [
{ icon: Home, label: 'Home', path: '/' },
{ icon: ListTodo, label: 'Tarefas Gerais', path: '/all-tasks', adminOnly: true },
{ icon: CalendarDays, label: 'Meu Calendário', path: '/my-calendar', hideFromClient: true },
{ icon: FolderOpen, label: 'Projetos', path: '/clients' },
{ icon: Users, label: 'Usuários', path: '/users', adminOnly: true },
{ icon: Settings, label: 'Configurações', path: '/settings' }];


const clientNavItems = [
{ icon: Home, label: 'Dashboard', path: '/dashboard' },
{ icon: ListTodo, label: 'Tarefas', path: '/tasks', adminOnly: true },
{ icon: StickyNote, label: 'Anotações', path: '/notes', adminOnly: true },
{ icon: FileText, label: 'Roteiros', path: '/scripts', adminOnly: true },
{ icon: Lightbulb, label: 'Banco de Ideias', path: '/ideas', hideFromClient: true },
{ icon: Calendar, label: 'Calendário', path: '/calendar' },
{ icon: GitBranch, label: 'Workflow', path: '/workflow' },
{ icon: Inbox, label: 'Solicitação', path: '/requests', subItem: true },
{ icon: Eye, label: 'Revisão', path: '/review', subItem: true },
{ icon: CheckCircle, label: 'Aprovações', path: '/approvals', subItem: true },
{ icon: CalendarClock, label: 'Agendamento', path: '/scheduling', subItem: true },
{ icon: Image, label: 'Biblioteca', path: '/media' },
{ icon: ClipboardList, label: 'Relatório de Postagens', path: '/post-reports' },
{ icon: BarChart3, label: 'Estatísticas', path: '/reports' },
{ icon: Settings, label: 'Configurações', path: '/settings', hideFromClient: true, hideFromSocialMedia: true }];


const AppSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { sidebarCollapsed, setSidebarCollapsed, selectedProject, projects, setSelectedProject, contents, pendingUsersCount } = useApp();
  const { profile, role, signOut, user } = useAuth();
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [otherProjectsOpen, setOtherProjectsOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  const clientBasePath = selectedProject ? `/clients/${selectedProject.id}` : '';

  // Load saved theme from profile
  useEffect(() => {
    if (profile?.theme) {
      setTheme(profile.theme);
    }
  }, [profile?.theme]);

  const handleThemeChange = async (dark: boolean) => {
    const newTheme = dark ? 'dark' : 'light';
    setTheme(newTheme);
    if (profile) {
      await supabase.from('profiles').update({ theme: newTheme } as any).eq('id', profile.id);
    }
  };

  const isClient = role === 'client';

  // Collapsible global menu — auto-collapses when a project is selected,
  // and auto-expands when no project is selected
  const [mainMenuOpen, setMainMenuOpen] = useState(!selectedProject);
  useEffect(() => {
    if (selectedProject) {
      setMainMenuOpen(false);
    } else {
      setMainMenuOpen(true);
    }
  }, [selectedProject?.id]);

  // Count posts pending approval for selected project
  const requestCount = selectedProject ?
  contents.filter((c) => c.project_id === selectedProject.id && c.status === 'client-request').length :
  0;

  const approvalCount = selectedProject ?
  contents.filter((c) => c.project_id === selectedProject.id && c.status === 'approval-client').length :
  0;

  // Count posts pending review for selected project
  const reviewCount = selectedProject ?
  contents.filter((c) => c.project_id === selectedProject.id && c.status === 'review').length :
  0;

  // Count posts ready for scheduling
  const schedulingCount = selectedProject ?
  contents.filter((c) => c.project_id === selectedProject.id && c.status === 'scheduled').length :
  0;

  const projectNotificationCounts = new Map<string, number>();
  for (const content of contents) {
    if (['client-request', 'review', 'approval-client', 'scheduled'].includes(content.status)) {
      projectNotificationCounts.set(content.project_id, (projectNotificationCounts.get(content.project_id) ?? 0) + 1);
    }
  }
  const workflowCount = selectedProject ? projectNotificationCounts.get(selectedProject.id) ?? 0 : 0;

  // Count published posts without analysis
  const [postReportsCount, setPostReportsCount] = useState(0);
  const publishedIds = selectedProject ?
  contents.filter((c) => c.project_id === selectedProject.id && c.status === 'published').map((c) => c.id) :
  [];

  const fetchPostReportsCount = useCallback(async () => {
    if (publishedIds.length === 0) {setPostReportsCount(publishedIds.length === 0 ? 0 : 0);return;}
    const { data } = await supabase.
    from('post_analyses').
    select('content_id').
    in('content_id', publishedIds);
    const analyzedIds = new Set((data ?? []).map((d: any) => d.content_id));
    setPostReportsCount(publishedIds.filter((id) => !analyzedIds.has(id)).length);
  }, [publishedIds.join(',')]);

  useEffect(() => {fetchPostReportsCount();}, [fetchPostReportsCount]);

  const roleLabels: Record<string, string> = {
    admin: 'Admin',
    moderator: 'Gestor',
    social_media: 'Social Media',
    client: 'Cliente'
  };

  const initials = profile?.display_name ?
  profile.display_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) :
  '??';



  return (
    <aside
      className={cn("flex flex-col h-screen border-r border-sidebar-border-custom transition-all duration-300 flex-shrink-0 bg-[#063c25]",

      sidebarCollapsed ? "w-16" : "w-60"
      )}
      style={{ backgroundColor: 'hsl(var(--sidebar-bg))' }}>
      
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 h-14 border-b border-sidebar-border-custom">
        <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-primary-foreground font-bold text-sm">S</span>
        </div>
        {!sidebarCollapsed &&
        <span className="text-sidebar-fg-active font-semibold text-base tracking-tight">SocialFlow</span>
        }
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="ml-auto text-sidebar-fg hover:text-sidebar-fg-active transition-colors">
          
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto scrollbar-thin">
        {!isClient && (
          <div className="space-y-0.5">
            {!sidebarCollapsed && (
              <button
                onClick={() => setMainMenuOpen(o => !o)}
                className="flex items-center justify-between w-full px-3 mb-1 group cursor-pointer"
              >
                <span className="text-xs uppercase tracking-wider text-sidebar-fg/60 font-medium">Menu principal</span>
                <ChevronDown size={14} className={cn("text-sidebar-fg/60 transition-transform", mainMenuOpen && "rotate-180")} />
              </button>
            )}
            {(sidebarCollapsed || mainMenuOpen) && globalNavItems
              .filter((item) => {
                if ((item as any).adminOnly && role !== 'admin') return false;
                if ((item as any).adminOrModerator && role !== 'admin' && role !== 'moderator') return false;
                if ((item as any).hideFromClient && isClient) return false;
                return true;
              })
              .map((item) => {
                const isActive = location.pathname === item.path || item.path !== '/' && location.pathname.startsWith(item.path);
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={cn(
                      "flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm text-left transition-colors",
                      isActive ?
                        "bg-sidebar-hover text-sidebar-fg-active" :
                        "text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-fg-active"
                    )}
                    title={sidebarCollapsed ? item.label : undefined}>

                    <item.icon size={18} className="flex-shrink-0" />
                    {!sidebarCollapsed && <span className="flex-1">{item.label}</span>}
                    {!sidebarCollapsed && item.path === '/users' && pendingUsersCount > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#d7ff73', color: '#000000' }}>
                        {pendingUsersCount}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        )}

        {/* Client sections - only when a client is selected */}
        {selectedProject &&
        <>
            {!sidebarCollapsed &&
          <div className="pt-4 pb-1 px-3">
                <span
              className="text-xs uppercase tracking-wider font-semibold truncate px-2 py-0.5 rounded"
              style={{ backgroundColor: selectedProject.color, color: contrastText(selectedProject.color) }}>
              
                  {selectedProject.name}
                </span>
              </div>
          }
            {sidebarCollapsed &&
          <div className="pt-3 pb-1 flex justify-center">
                <div className="w-6 h-4 rounded text-[8px] font-bold flex items-center justify-center" style={{ backgroundColor: selectedProject.color, color: contrastText(selectedProject.color) }}>
                  {selectedProject.name.charAt(0)}
                </div>
              </div>
          }
            {clientNavItems.
          filter((item) => {
            if ((item as any).adminOnly && role !== 'admin') return false;
            if (isClient && (item as any).hideFromClient) return false;
            if (role === 'social_media' && (item as any).hideFromSocialMedia) return false;
            return true;
          }).
          map((item) => {
            const fullPath = `${clientBasePath}${item.path}`;
            const isActive = location.pathname === fullPath || 
              (item.path === '/settings' && (
                location.pathname === `${clientBasePath}/platforms` ||
                location.pathname === `${clientBasePath}/members` ||
                location.pathname === `${clientBasePath}/appearance`
              ));

            // Sub-items: always visible, indented
            if ((item as any).subItem) {
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(fullPath)}
                  className={cn(
                    "flex items-center gap-3 w-full py-1.5 rounded-md text-sm text-left transition-all",
                    !sidebarCollapsed ? "pl-9 pr-3" : "px-3",
                    isActive ?
                    "bg-sidebar-hover text-sidebar-fg-active" :
                    "text-sidebar-fg/70 hover:bg-sidebar-hover hover:text-sidebar-fg-active"
                  )}
                  title={sidebarCollapsed ? item.label : undefined}>
                  
                    <item.icon size={15} className="flex-shrink-0" />
                    {!sidebarCollapsed && <span className="flex-1 text-left">{item.label}</span>}
                    {item.path === '/requests' && requestCount > 0 && (
                      <span
                        className="sidebar-notification min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0"
                        aria-label={`${requestCount} solicitações do cliente`}
                      >
                        {requestCount}
                      </span>
                    )}
                    {item.path === '/approvals' && approvalCount > 0 &&
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#d7ff73', color: '#000000' }}>
                        {approvalCount}
                      </span>
                  }
                    {item.path === '/review' && reviewCount > 0 &&
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#d7ff73', color: '#000000' }}>
                        {reviewCount}
                      </span>
                  }
                    {item.path === '/scheduling' && schedulingCount > 0 &&
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#d7ff73', color: '#000000' }}>
                        {schedulingCount}
                      </span>
                  }
                  </button>);

            }

            return (
              <button
                key={item.path}
                onClick={() => navigate(fullPath)}
                className={cn(
                  "relative flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm text-left transition-colors",
                  isActive ?
                  "bg-sidebar-hover text-sidebar-fg-active" :
                  "text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-fg-active"
                )}
                title={sidebarCollapsed ? item.label : undefined}>
                
                  <item.icon size={18} className="flex-shrink-0" />
                  {!sidebarCollapsed && <span className="flex-1 text-left">{item.label}</span>}
                  {item.path === '/workflow' && workflowCount > 0 && (
                    <span
                      className={cn("sidebar-notification min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0", sidebarCollapsed && "absolute right-0 top-0")}
                      aria-label={`${workflowCount} notificações do workflow`}
                    >
                      {workflowCount}
                    </span>
                  )}
                  {item.path === '/post-reports' && postReportsCount > 0 &&
                <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#d7ff73', color: '#000000' }}>
                      {postReportsCount}
                    </span>
                }
                </button>);

          })}

            {/* Other clients */}
            {projects.filter((p) => p.id !== selectedProject.id).length > 0 &&
          <div className="pt-4 -mx-2 space-y-0.5">
                <button
                  onClick={() => setOtherProjectsOpen(!otherProjectsOpen)}
                  className="flex items-center justify-between w-full px-4 mb-1 group cursor-pointer"
                >
                  <span className="text-xs uppercase tracking-wider text-sidebar-fg/60 font-medium">Outros projetos</span>
                  <ChevronDown size={14} className={cn("text-sidebar-fg/60 transition-transform", otherProjectsOpen && "rotate-180")} />
                </button>
                {otherProjectsOpen && projects.filter((p) => p.id !== selectedProject.id).map((project) => {
              return (
                <button
                  key={project.id}
                  onClick={() => {
                    setSelectedProject(project);
                    navigate(`/clients/${project.id}/dashboard`);
                  }}
                  className="w-full px-4 py-1.5 text-sm font-medium truncate text-left transition-all hover:brightness-125 active:scale-[0.98]">
                  
                      <span
                    className="px-2 py-0.5 rounded text-xs uppercase tracking-wider font-semibold"
                    style={{ backgroundColor: project.color, color: contrastText(project.color) }}>
                    
                        {project.name}
                      </span>
                    </button>);

            })}
              </div>
          }
            {sidebarCollapsed && projects.filter((p) => p.id !== selectedProject.id).length > 0 &&
          <div className="pt-3 space-y-1">
                {projects.filter((p) => p.id !== selectedProject.id).map((project) =>
            <button
              key={project.id}
              onClick={() => {
                setSelectedProject(project);
                navigate(`/clients/${project.id}/dashboard`);
              }}
              className="w-full flex justify-center py-1"
              title={project.name}>
              
                    {(project as any).logo_url ?
              <img src={(project as any).logo_url} alt="" className="w-5 h-5 rounded-full object-cover" /> :

              <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold" style={{ backgroundColor: project.color + '25', color: project.color }}>
                        {project.name.charAt(0)}
                      </div>
              }
                  </button>
            )}
              </div>
          }
          </>
        }

        {/* Quick client list */}
        {!selectedProject && !sidebarCollapsed &&
        <div className="pt-4 -mx-2 space-y-0.5">
            <div className="flex items-center justify-between px-4 mb-1">
              <span className="text-xs uppercase tracking-wider text-sidebar-fg/60 font-medium">Projetos</span>
              <Plus size={14} className="text-sidebar-fg/60 hover:text-sidebar-fg-active cursor-pointer" onClick={() => navigate('/clients')} />
            </div>
            {projects.map((project) => {
            const notificationCount = projectNotificationCounts.get(project.id) ?? 0;
            return (
              <Button
                variant="ghost"
                key={project.id}
                onClick={() => {
                  setSelectedProject(project);
                  navigate(`/clients/${project.id}/dashboard`);
                }}
                className="h-auto w-full justify-start gap-2 px-4 py-2 text-sm font-semibold text-left text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-fg-active transition-all duration-200 active:scale-[0.98]">
                
                  <span
                  className="min-w-0 truncate px-2 py-0.5 rounded text-xs uppercase tracking-wider font-semibold"
                  style={{ backgroundColor: project.color, color: contrastText(project.color) }}>
                  
                    {project.name}
                  </span>
                  {notificationCount > 0 && (
                    <span
                      className="sidebar-notification min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0"
                      aria-label={`${notificationCount} notificações de ${project.name}`}
                    >
                      {notificationCount}
                    </span>
                  )}
                </Button>);

          })}
          </div>
        }
      </nav>

      {/* Theme toggle */}
      <div className={cn("px-3 py-2 border-t border-sidebar-border-custom", sidebarCollapsed && "flex justify-center")}>
        {sidebarCollapsed ?
        <button
          onClick={() => handleThemeChange(!isDark)}
          className="w-8 h-8 rounded-md flex items-center justify-center text-sidebar-fg hover:text-sidebar-fg-active hover:bg-sidebar-hover transition-colors"
          title={isDark ? 'Modo claro' : 'Modo escuro'}>
          
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button> :

        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sidebar-fg">
              {isDark ? <Moon size={14} /> : <Sun size={14} />}
              <span className="text-xs">{isDark ? 'Escuro' : 'Claro'}</span>
            </div>
            <Switch
            checked={isDark}
            onCheckedChange={handleThemeChange}
            className="h-4 w-8 data-[state=checked]:bg-primary" />
          
          </div>
        }
      </div>

      <div className="px-3 py-3 border-t border-sidebar-border-custom">
        <Popover>
          <PopoverTrigger asChild>
            <button
              className={cn(
                "flex items-center gap-2.5 w-full rounded-lg px-1 py-1 hover:bg-sidebar-hover transition-colors cursor-pointer",
                sidebarCollapsed && "justify-center"
              )}>
              
              {profile?.avatar_url ?
              <img src={profile.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" /> :

              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary text-xs font-semibold">{initials}</span>
                </div>
              }
              {!sidebarCollapsed &&
              <div className="min-w-0 flex-1 text-left">
                  <p className="text-sm text-sidebar-fg-active font-medium truncate">{profile?.display_name ?? 'Usuário'}</p>
                  <p className="text-xs text-sidebar-fg/60 truncate">{role ? roleLabels[role] : ''}</p>
                </div>
              }
            </button>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-56 p-0 rounded-xl shadow-lg">
            {/* User info header */}
            <div className="flex flex-col items-center gap-1 px-4 pt-4 pb-3">
              {profile?.avatar_url ?
              <img src={profile.avatar_url} alt="" className="w-12 h-12 rounded-full object-cover" /> :

              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary text-base font-semibold">{initials}</span>
                </div>
              }
              <p className="text-sm font-medium text-foreground mt-1">{profile?.display_name ?? 'Usuário'}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <Separator />
            {/* Menu items */}
            <div className="p-1.5">
              <button
                onClick={() => setProfileDialogOpen(true)}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-foreground hover:bg-accent transition-colors">
                
                <User size={16} className="text-muted-foreground" />
                Perfil
              </button>
              <button
                onClick={signOut}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-foreground hover:bg-accent transition-colors">
                
                <LogOut size={16} className="text-muted-foreground" />
                Sair
              </button>
            </div>
          </PopoverContent>
        </Popover>
        <UserProfileDialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen} />
      </div>
    </aside>);

};

export default AppSidebar;