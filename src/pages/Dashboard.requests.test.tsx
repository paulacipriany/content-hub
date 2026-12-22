import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import Dashboard, { groupClientRequests, groupProjectContents } from './Dashboard';

const state = vi.hoisted(() => {
  const initialContents: Array<{
    id: string;
    project_id: string;
    status: 'client-request' | 'production' | 'approval-client' | 'review' | 'scheduled';
    updated_at: string;
  }> = [
    { id: 'r1', project_id: 'p1', status: 'client-request', updated_at: '2026-12-11' },
    { id: 'r2', project_id: 'p1', status: 'client-request', updated_at: '2026-12-11' },
    { id: 'r3', project_id: 'p2', status: 'client-request', updated_at: '2026-12-11' },
    { id: 'other', project_id: 'p1', status: 'production', updated_at: '2026-12-11' },
  ];
  return {
    role: 'admin',
    navigate: vi.fn(),
    initialContents,
    contents: [...initialContents],
  };
});

vi.mock('@/contexts/AppContext', () => ({ useApp: () => ({
  contents: state.contents,
  projects: [{ id: 'p1', name: 'Cliente Um' }, { id: 'p2', name: 'Cliente Dois' }],
  pendingUsersCount: 0,
  setSelectedProject: vi.fn(),
}) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ role: state.role, user: null }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => state.navigate }));
vi.mock('@/components/layout/TopBar', () => ({ default: () => null }));
vi.mock('@/components/dashboard/RemindersCard', () => ({ default: () => null }));

describe('Home client requests', () => {
  beforeEach(() => {
    cleanup();
    state.role = 'admin';
    state.navigate.mockClear();
    state.contents.splice(0, state.contents.length, ...state.initialContents);
  });

  it('counts only client requests separately for each project', () => {
    expect(groupClientRequests(state.contents)).toEqual([
      { projectId: 'p1', count: 2 }, { projectId: 'p2', count: 1 },
    ]);
  });

  it('has no notifications when there are no client requests', () => {
    expect(groupClientRequests([{ project_id: 'p1', status: 'review' }])).toEqual([]);
  });

  it('expands a multi-project notification and opens the requests for the chosen project', () => {
    render(<Dashboard />);
    expect(screen.queryByRole('button', { name: /Cliente Um 2 solicitações/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /3 solicitações de posts do cliente/ }));
    fireEvent.click(screen.getByRole('button', { name: /Cliente Um 2 solicitações/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p1/requests');

    fireEvent.click(screen.getByRole('button', { name: /Cliente Dois 1 solicitação/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p2/requests');
  });

  it('keeps a single-project notification as a direct link', () => {
    state.contents.splice(0, state.contents.length, state.initialContents[0]);
    render(<Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /solicitação de post do cliente Cliente Um/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p1/requests');
  });
});

describe('Home project notification accordions', () => {
  beforeEach(() => {
    cleanup();
    state.role = 'admin';
    state.navigate.mockClear();
  });

  it('groups approval items by project and follows each project link', () => {
    state.contents.splice(0, state.contents.length,
      { id: 'a1', project_id: 'p1', status: 'approval-client' as const, updated_at: '2026-12-11' },
      { id: 'a2', project_id: 'p1', status: 'approval-client' as const, updated_at: '2026-12-11' },
      { id: 'a3', project_id: 'p2', status: 'approval-client' as const, updated_at: '2026-12-11' },
    );
    expect(groupProjectContents(state.contents)).toEqual([
      { projectId: 'p1', count: 2 }, { projectId: 'p2', count: 1 },
    ]);

    render(<Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /3 conteúdos aguardando aprovação/ }));
    fireEvent.click(screen.getByRole('button', { name: /Cliente Um 2 conteúdos/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p1/approvals');
    fireEvent.click(screen.getByRole('button', { name: /Cliente Dois 1 conteúdo/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p2/approvals');
  });

  it('expands review notifications and opens the selected project review', () => {
    state.contents.splice(0, state.contents.length,
      { id: 'v1', project_id: 'p1', status: 'review' as const, updated_at: '2026-12-11' },
      { id: 'v2', project_id: 'p2', status: 'review' as const, updated_at: '2026-12-11' },
    );
    render(<Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /2 conteúdos em revisão/ }));
    fireEvent.click(screen.getByRole('button', { name: /Cliente Dois 1 conteúdo/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p2/review');
  });

  it('expands scheduling notifications and opens the selected project scheduling', () => {
    state.contents.splice(0, state.contents.length,
      { id: 's1', project_id: 'p1', status: 'scheduled' as const, updated_at: '2026-12-11' },
      { id: 's2', project_id: 'p2', status: 'scheduled' as const, updated_at: '2026-12-11' },
    );
    render(<Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /2 posts prontos para agendar/ }));
    fireEvent.click(screen.getByRole('button', { name: /Cliente Um 1 post/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p1/scheduling');
  });
});
