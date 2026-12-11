import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AppSidebar from './AppSidebar';

const state = vi.hoisted(() => ({
  collapsed: false,
  selectedProject: { id: 'p1', name: 'Projeto', color: '#ffffff' } as { id: string; name: string; color: string } | null,
  projects: [
    { id: 'p1', name: 'Cliente um', color: '#ffffff' },
    { id: 'p2', name: 'Cliente dois', color: '#ffffff' },
    { id: 'p3', name: 'Sem pendências', color: '#ffffff' },
  ],
  contents: [
    { id: '1', project_id: 'p1', status: 'client-request' },
    { id: '2', project_id: 'p1', status: 'client-request' },
    { id: '3', project_id: 'p2', status: 'client-request' },
    { id: '4', project_id: 'p1', status: 'review' },
  ],
}));
vi.mock('@/contexts/AppContext', () => ({ useApp: () => ({ sidebarCollapsed: state.collapsed, setSidebarCollapsed: vi.fn(), selectedProject: state.selectedProject, projects: state.projects, setSelectedProject: vi.fn(), contents: state.contents, pendingUsersCount: 0 }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ role: 'admin', profile: null, user: null, signOut: vi.fn() }) }));
vi.mock('next-themes', () => ({ useTheme: () => ({ theme: 'light', setTheme: vi.fn() }) }));
vi.mock('./UserProfileDialog', () => ({ default: () => null }));

const Landed = () => {
  const { pathname } = useLocation();
  return <div data-testid="landed">{pathname}</div>;
};

const renderSidebar = () =>
  render(
    <MemoryRouter initialEntries={['/clients/p1/workflow']}>
      <AppSidebar />
      <Routes>
        <Route path="*" element={<Landed />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => { state.selectedProject = { id: 'p1', name: 'Projeto', color: '#ffffff' }; });

describe('workflow request counter', () => {
  beforeEach(() => { state.collapsed = false; });

  it('counts only client requests belonging to the selected project', () => {
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    const counters = screen.getAllByLabelText('2 solicitações do cliente');
    expect(counters).toHaveLength(1);
    expect(counters.every(c => c.textContent === '2')).toBe(true);
  });

  it('keeps the request count available in the compact sidebar', () => {
    state.collapsed = true;
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    const counters = screen.getAllByLabelText('2 solicitações do cliente');
    expect(counters).toHaveLength(1);
    expect(counters.every(c => c.textContent === '2')).toBe(true);
  });

  it('hides the counter when the project has no client requests', () => {
    const original = state.contents;
    state.contents = original.filter(c => c.project_id !== 'p1' || c.status !== 'client-request');
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.queryByLabelText(/solicitações do cliente/)).toBeNull();
    state.contents = original;
  });
});

describe('solicitação menu item', () => {
  beforeEach(() => { state.collapsed = false; });

  it('shows the Solicitação item under Workflow', () => {
    renderSidebar();
    expect(screen.getByText('Solicitação')).toBeTruthy();
  });

  it('opens the project requests page when clicked', () => {
    renderSidebar();
    fireEvent.click(screen.getByText('Solicitação'));
    expect(screen.getByText('/clients/p1/requests')).toBeTruthy();
  });

  it('shows the subtotal on Solicitação and the aggregate on Workflow', () => {
    renderSidebar();
    expect(screen.getByLabelText('3 notificações do workflow').textContent).toBe('3');
    expect(screen.getByLabelText('2 solicitações do cliente').closest('button')?.textContent).toContain('Solicitação');
  });
});

describe('workflow notification total', () => {
  const original = state.contents;
  beforeEach(() => { state.collapsed = false; state.contents = original; });

  it('sums requests, review, approvals and scheduling for the selected project only', () => {
    state.contents = [
      ...original,
      { id: '5', project_id: 'p1', status: 'approval-client' },
      { id: '6', project_id: 'p1', status: 'scheduled' },
      { id: '7', project_id: 'p1', status: 'production' },
      { id: '8', project_id: 'p2', status: 'scheduled' },
    ];
    renderSidebar();
    expect(screen.getByLabelText('5 notificações do workflow').textContent).toBe('5');
  });

  it('keeps the aggregate available when compact', () => {
    state.collapsed = true;
    renderSidebar();
    expect(screen.getByLabelText('3 notificações do workflow').textContent).toBe('3');
  });

  it('shows other notifications even without requests', () => {
    state.contents = original.filter(c => c.status !== 'client-request');
    renderSidebar();
    expect(screen.getByLabelText('1 notificações do workflow').textContent).toBe('1');
  });

  it('hides the aggregate when all submenu counts are zero', () => {
    state.contents = [{ id: '9', project_id: 'p1', status: 'idea' }];
    renderSidebar();
    expect(screen.queryByLabelText(/notificações do workflow/)).toBeNull();
  });
});

describe('project notifications outside projects', () => {
  beforeEach(() => {
    state.selectedProject = null;
    state.collapsed = false;
    state.contents = [
      { id: '1', project_id: 'p1', status: 'client-request' },
      { id: '2', project_id: 'p1', status: 'review' },
      { id: '3', project_id: 'p1', status: 'approval-client' },
      { id: '4', project_id: 'p1', status: 'scheduled' },
      { id: '5', project_id: 'p1', status: 'production' },
      { id: '6', project_id: 'p2', status: 'review' },
    ];
  });

  it('shows separate workflow totals beside each client outside a project', () => {
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.getByLabelText('4 notificações de Cliente um').textContent).toBe('4');
    expect(screen.getByLabelText('1 notificações de Cliente dois').textContent).toBe('1');
  });

  it('does not show a counter for a project without notifications', () => {
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.queryByLabelText(/notificações de Sem pendências/)).toBeNull();
  });

  it('opens the correct project from its name and counter', () => {
    renderSidebar();
    fireEvent.click(screen.getByLabelText('4 notificações de Cliente um'));
    expect(screen.getByTestId('landed').textContent).toBe('/clients/p1/dashboard');
  });

  it('updates the count when pending content changes', () => {
    const view = render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    state.contents = state.contents.filter(c => c.status !== 'review');
    view.rerender(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.getByLabelText('3 notificações de Cliente um').textContent).toBe('3');
    expect(screen.queryByLabelText(/notificações de Cliente dois/)).toBeNull();
  });

  it('keeps the global project counters hidden inside a project', () => {
    state.selectedProject = state.projects[0];
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.queryByLabelText(/notificações de Cliente/)).toBeNull();
    expect(screen.getByLabelText('4 notificações do workflow').textContent).toBe('4');
  });
});
