import TopBar from '@/components/layout/TopBar';
import RemindersCard from '@/components/dashboard/RemindersCard';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { STATUS_LABELS, WorkflowStatus, ContentWithRelations } from '@/data/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FileText, CheckCircle, Clock, AlertTriangle, TrendingUp, Wrench, CalendarClock, Radio, ArrowRight, Eye, UserPlus, Inbox } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const groupClientRequests = (contents: Pick<ContentWithRelations, 'status' | 'project_id'>[]) => {
  const counts = new Map<string, number>();
  for (const content of contents) {
    if (content.status === 'client-request') {
      counts.set(content.project_id, (counts.get(content.project_id) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([projectId, count]) => ({ projectId, count }));
};

const Dashboard = () => {
  const { contents, projects, setSelectedProject, pendingUsersCount } = useApp();
  const { role, user } = useAuth();
  const navigate = useNavigate();
  const [approvedIds, setApprovedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (user) {
      supabase.from('approvals')
        .select('content_id')
        .eq('reviewer_id', user.id)
        .eq('decision', 'approved')
        .then(({ data }) => {
          if (data) setApprovedIds(new Set(data.map(d => d.content_id)));
        });
    }
  }, [user]);

  const published = contents.filter(c => c.status === 'published').length;
  // For clients, only count those NOT yet approved by them
  const inApproval = contents.filter(c => c.status === 'approval-client' && (role !== 'client' || !approvedIds.has(c.id))).length;
  const inReview = contents.filter(c => c.status === 'review').length;
  const inProduction = contents.filter(c => c.status === 'production').length;
  const scheduled = contents.filter(c => c.status === 'scheduled').length;
  const programmed = contents.filter(c => c.status === 'programmed').length;

  const stats = [
    { label: 'Total de Conteúdos', value: contents.length, icon: FileText, color: 'text-primary' },
    { label: 'Publicados', value: published, icon: CheckCircle, color: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Programados', value: programmed, icon: Radio, color: 'text-purple-600 dark:text-purple-400' },
    { label: 'Agendados', value: scheduled, icon: CalendarClock, color: 'text-blue-600 dark:text-blue-400' },
    { label: 'Em Aprovação', value: inApproval, icon: Clock, color: 'text-red-600 dark:text-red-400' },
    { label: 'Em Produção', value: inProduction, icon: TrendingUp, color: 'text-orange-600 dark:text-orange-400' },
  ];

  const pendingApprovals = contents.filter(c => c.status === 'approval-client' && (role !== 'client' || !approvedIds.has(c.id)));
  const reviewContents = contents.filter(c => c.status === 'review');
  const productionContents = contents.filter(c => c.status === 'production');
  const scheduledContents = contents.filter(c => c.status === 'scheduled');
  const clientRequests = groupClientRequests(contents);

  const handleProjectClick = (project: typeof projects[number]) => {
    setSelectedProject(project);
    navigate(`/clients/${project.id}/dashboard`);
  };

  // Recent sorted by updated_at
  const recent = [...contents].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()).slice(0, 6);

  const isAdminOrModerator = role === 'admin' || role === 'moderator';

  return (
    <>
      <TopBar title="Dashboard" subtitle="Visão geral do SocialFlow" />
      <div className="p-6 space-y-6">
        {/* Pending Users Alert */}
        {isAdminOrModerator && pendingUsersCount > 0 && (
          <button
            onClick={() => navigate('/users')}
            className="w-full flex items-center justify-between gap-3 px-4 py-4 rounded-xl border bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900 transition-all hover:shadow-md hover:brightness-105 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-600 dark:text-amber-400 flex-shrink-0">
                <UserPlus size={20} />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Novos usuários aguardando aprovação
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                  Existem {pendingUsersCount} {pendingUsersCount === 1 ? 'usuário pendente' : 'usuários pendentes'} que precisa{pendingUsersCount === 1 ? '' : 'm'} de aprovação para acessar a plataforma.
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="text-amber-600 dark:text-amber-400" />
          </button>
        )}

        {/* Alert banners */}
        <div className="flex flex-col gap-3">
          {role !== 'client' && clientRequests.map(({ projectId, count }) => (
            <Button
              key={projectId}
              variant="ghost"
              onClick={() => navigate(`/clients/${projectId}/requests`)}
              className="dashboard-request-notification w-full h-auto justify-between gap-3 whitespace-normal px-4 py-3 rounded-lg border text-left"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Inbox size={18} className="flex-shrink-0" />
                <span className="text-sm font-medium break-words">
                  {count} {count === 1 ? 'solicitação de post do cliente' : 'solicitações de posts do cliente'}
                  {projects.find(project => project.id === projectId)?.name && (
                    <span className="block text-xs font-normal mt-0.5">
                      {projects.find(project => project.id === projectId)?.name}
                    </span>
                  )}
                </span>
              </span>
              <ArrowRight size={16} className="flex-shrink-0" />
            </Button>
          ))}
          {inApproval > 0 && (
            <button
              onClick={() => {
                if (pendingApprovals.length > 0) {
                  const firstPending = pendingApprovals[0];
                  navigate(`/clients/${firstPending.project_id}/approvals`);
                } else {
                  navigate('/all-tasks', { state: { filterStatus: 'approval-client' } });
                }
              }}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-red-50 border-red-200 dark:bg-red-950/50 dark:border-red-800 transition-all hover:shadow-sm hover:brightness-105 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle size={18} className="text-red-700 dark:text-red-400" />
                <span className="text-sm font-medium text-red-700 dark:text-red-400">
                  {inApproval} conteúdo{inApproval > 1 ? 's' : ''} aguardando aprovação
                </span>
              </div>
              <ArrowRight size={16} className="text-red-700 dark:text-red-400" />
            </button>
          )}
          {role !== 'client' && (
            <>
              {inReview > 0 && (
                <button
                  onClick={() => {
                    if (reviewContents.length > 0) {
                      navigate(`/clients/${reviewContents[0].project_id}/review`);
                    }
                  }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-orange-50 border-orange-200 dark:bg-orange-950/50 dark:border-orange-800 transition-all hover:shadow-sm hover:brightness-105 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    <Eye size={18} className="text-orange-700 dark:text-orange-400" />
                    <span className="text-sm font-medium text-orange-700 dark:text-orange-400">
                      {inReview} conteúdo{inReview > 1 ? 's' : ''} em revisão
                    </span>
                  </div>
                  <ArrowRight size={16} className="text-orange-700 dark:text-orange-400" />
                </button>
              )}
              {scheduled > 0 && (
                <button
                  onClick={() => {
                    if (scheduledContents.length > 0) {
                      navigate(`/clients/${scheduledContents[0].project_id}/scheduling`);
                    }
                  }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-blue-50 border-blue-200 dark:bg-blue-950/50 dark:border-blue-800 transition-all hover:shadow-sm hover:brightness-105 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    <CalendarClock size={18} className="text-blue-700 dark:text-blue-400" />
                    <span className="text-sm font-medium text-blue-700 dark:text-blue-400">
                      {scheduled} post{scheduled > 1 ? 's' : ''} pronto{scheduled > 1 ? 's' : ''} para agendar
                    </span>
                  </div>
                  <ArrowRight size={16} className="text-blue-700 dark:text-blue-400" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {stats.map(s => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4 hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <s.icon size={20} className={s.color} />
              </div>
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Reminders */}
        <RemindersCard />

        <div className={cn(
          "grid grid-cols-1 gap-6",
          role === 'client' ? "lg:grid-cols-2" : "lg:grid-cols-3"
        )}>
          {/* Projects */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Projetos</h2>
            <div className="space-y-2.5">
              {projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum projeto ainda.</p>
              ) : (
                projects.map(p => {
                  const pContents = contents.filter(c => c.project_id === p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleProjectClick(p)}
                      className="w-full p-3 rounded-lg hover:bg-secondary transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        {(p as any).logo_url ? (
                          <img src={(p as any).logo_url} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                        )}
                        <span className="text-sm font-medium text-foreground">{p.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">{pContents.length}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* In Review (Only for Agency) */}
          {role !== 'client' && (
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Eye size={16} className="text-orange-600 dark:text-orange-400" />
                <h2 className="text-sm font-semibold text-foreground">Em Revisão</h2>
                <span className="ml-auto text-xs font-semibold text-muted-foreground">{reviewContents.length}</span>
              </div>
              <div className="space-y-2.5">
                {reviewContents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum conteúdo em revisão.</p>
                ) : (
                  reviewContents.slice(0, 5).map(c => {
                    const project = projects.find(p => p.id === c.project_id);
                    return (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{c.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{project?.name ?? ''}</p>
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                          {c.assignee_profile?.display_name?.split(' ')[0] ?? ''}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Pending Approvals */}
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
              <h2 className="text-sm font-semibold text-foreground">Aguardando Aprovação</h2>
              <span className="ml-auto text-xs font-semibold text-muted-foreground">{pendingApprovals.length}</span>
            </div>
            <div className="space-y-2.5">
              {pendingApprovals.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum conteúdo pendente.</p>
              ) : (
                pendingApprovals.slice(0, 5).map(c => {
                  const project = projects.find(p => p.id === c.project_id);
                  return (
                    <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{c.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{project?.name ?? ''}</p>
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                        {c.assignee_profile?.display_name?.split(' ')[0] ?? ''}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Atividade Recente</h2>
          <div className="space-y-3">
            {contents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma atividade ainda.</p>
            ) : (
              recent.map(c => (
                <div key={c.id} className="flex items-center gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                  <span className="text-foreground font-medium truncate flex-1">{c.title}</span>
                  <span className="text-muted-foreground text-xs flex-shrink-0">{STATUS_LABELS[c.status as WorkflowStatus]}</span>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">{new Date(c.updated_at).toLocaleDateString('pt-BR')}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
