import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClientDashboardPage from './ClientDashboardPage';

const state = vi.hoisted(() => ({
  role: 'client',
  project: { id: 'project-1', name: 'Projeto teste', platforms: ['instagram'] },
  createDialog: vi.fn(),
}));

vi.mock('@/contexts/AppContext', () => ({ useApp: () => ({ projectContents: [], selectedProject: state.project, loading: false }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ role: state.role, user: null }) }));
vi.mock('@/hooks/useClientFromUrl', () => ({ useClientFromUrl: vi.fn() }));
vi.mock('@/components/layout/TopBar', () => ({ default: ({ actions }: { actions?: React.ReactNode }) => <>{actions}</> }));
vi.mock('@/components/dashboard/TaskListCard', () => ({ default: () => null }));
vi.mock('@/components/content/CreateContentDialog', () => ({ default: (props: unknown) => { state.createDialog(props); return null; } }));

describe('client dashboard request shortcut', () => {
  beforeEach(() => { state.role = 'client'; state.createDialog.mockClear(); });

  it('opens the existing request flow scoped to the selected project for clients', () => {
    render(<MemoryRouter><ClientDashboardPage /></MemoryRouter>);
    expect(state.createDialog).toHaveBeenCalledWith(expect.objectContaining({ defaultProjectId: 'project-1' }));
  });

  it.each(['admin', 'moderator', 'user'])('does not add the client shortcut for %s', role => {
    state.role = role;
    render(<MemoryRouter><ClientDashboardPage /></MemoryRouter>);
    expect(state.createDialog).not.toHaveBeenCalled();
  });
});