import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClientDashboardPage from './ClientDashboardPage';

const state = vi.hoisted(() => ({
  role: 'client',
  project: { id: 'project-1', name: 'Projeto teste', platforms: ['instagram'] },
  contents: [] as { id: string; status: string; project_id: string; updated_at: string }[],
  createDialog: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({ projectContents: state.contents, selectedProject: state.project, loading: false }),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ role: state.role, user: null }) }));
vi.mock('@/hooks/useClientFromUrl', () => ({ useClientFromUrl: vi.fn() }));
vi.mock('@/components/layout/TopBar', () => ({ default: ({ actions }: { actions?: React.ReactNode }) => <>{actions}</> }));
vi.mock('@/components/dashboard/TaskListCard', () => ({ default: () => null }));
vi.mock('@/components/content/CreateContentDialog', () => ({ default: (props: unknown) => { state.createDialog(props); return null; } }));
vi.mock('react-router-dom', async importOriginal => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => state.navigate,
}));

const requestContent = (id: string) => ({
  id,
  status: 'client-request',
  project_id: 'project-1',
  updated_at: '2026-12-11T12:00:00.000Z',
});

const renderPage = () => render(<MemoryRouter><ClientDashboardPage /></MemoryRouter>);

describe('client dashboard request shortcut', () => {
  beforeEach(() => {
    state.role = 'client';
    state.contents = [];
    state.createDialog.mockClear();
    state.navigate.mockClear();
  });

  it('opens the existing request flow scoped to the selected project for clients', () => {
    renderPage();
    expect(state.createDialog).toHaveBeenCalledWith(expect.objectContaining({ defaultProjectId: 'project-1' }));
  });

  it.each(['admin', 'moderator', 'user'])('does not add the client shortcut for %s', role => {
    state.role = role;
    renderPage();
    expect(state.createDialog).not.toHaveBeenCalled();
  });
});

describe('client dashboard request notification', () => {
  beforeEach(() => {
    state.role = 'admin';
    state.contents = [];
    state.createDialog.mockClear();
    state.navigate.mockClear();
  });

  it('shows one request notification with the project count', () => {
    state.contents = [requestContent('r1'), requestContent('r2')];
    renderPage();

    const banner = screen.getByText('2 solicitações de posts do cliente').closest('button');
    expect(banner).not.toBeNull();
    expect(banner?.className).toContain('dashboard-request-notification');
  });

  it('uses singular wording for a single request', () => {
    state.contents = [requestContent('r1')];
    renderPage();

    expect(screen.getByText('1 solicitação de post do cliente')).toBeInTheDocument();
  });

  it('opens the project requests page when clicked', () => {
    state.contents = [requestContent('r1')];
    renderPage();

    fireEvent.click(screen.getByText('1 solicitação de post do cliente').closest('button')!);
    expect(state.navigate).toHaveBeenCalledWith('/clients/project-1/requests');
  });

  it('hides the notification when the project has no requests', () => {
    state.contents = [{ id: 'c1', status: 'review', project_id: 'project-1', updated_at: '2026-12-11T12:00:00.000Z' }];
    renderPage();

    expect(screen.queryByText(/solicitaç/)).not.toBeInTheDocument();
  });

  it('does not show the notification to client users', () => {
    state.role = 'client';
    state.contents = [requestContent('r1')];
    renderPage();

    expect(screen.queryByText(/solicitaç/)).not.toBeInTheDocument();
  });
});
