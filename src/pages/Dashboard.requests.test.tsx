import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import Dashboard, { groupClientRequests } from './Dashboard';

const state = vi.hoisted(() => ({
  role: 'admin',
  navigate: vi.fn(),
  contents: [
    { id: 'r1', project_id: 'p1', status: 'client-request' as const, updated_at: '2026-12-11' },
    { id: 'r2', project_id: 'p1', status: 'client-request' as const, updated_at: '2026-12-11' },
    { id: 'r3', project_id: 'p2', status: 'client-request' as const, updated_at: '2026-12-11' },
    { id: 'other', project_id: 'p1', status: 'production' as const, updated_at: '2026-12-11' },
  ],
}));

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
  beforeEach(() => { cleanup(); state.role = 'admin'; state.navigate.mockClear(); });

  it('counts only client requests separately for each project', () => {
    expect(groupClientRequests(state.contents)).toEqual([
      { projectId: 'p1', count: 2 }, { projectId: 'p2', count: 1 },
    ]);
  });

  it('has no notifications when there are no client requests', () => {
    expect(groupClientRequests([{ project_id: 'p1', status: 'review' }])).toEqual([]);
  });

  it('opens the requests belonging to the chosen project', () => {
    render(<Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /solicitações de posts do cliente Cliente Um/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p1/requests');
    fireEvent.click(screen.getByRole('button', { name: /solicitação de post do cliente Cliente Dois/ }));
    expect(state.navigate).toHaveBeenLastCalledWith('/clients/p2/requests');
  });
});