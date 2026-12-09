import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AppSidebar from './AppSidebar';

const state = vi.hoisted(() => ({
  collapsed: false,
  contents: [
    { id: '1', project_id: 'p1', status: 'client-request' },
    { id: '2', project_id: 'p1', status: 'client-request' },
    { id: '3', project_id: 'p2', status: 'client-request' },
    { id: '4', project_id: 'p1', status: 'review' },
  ],
}));
vi.mock('@/contexts/AppContext', () => ({ useApp: () => ({ sidebarCollapsed: state.collapsed, setSidebarCollapsed: vi.fn(), selectedProject: { id: 'p1', name: 'Projeto', color: '#ffffff' }, projects: [], setSelectedProject: vi.fn(), contents: state.contents, pendingUsersCount: 0 }) }));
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

describe('workflow request counter', () => {
  beforeEach(() => { state.collapsed = false; });

  it('counts only client requests belonging to the selected project', () => {
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    const counters = screen.getAllByLabelText('2 solicitações do cliente');
    expect(counters).toHaveLength(2);
    expect(counters.every(c => c.textContent === '2')).toBe(true);
  });

  it('keeps the request count available in the compact sidebar', () => {
    state.collapsed = true;
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    const counters = screen.getAllByLabelText('2 solicitações do cliente');
    expect(counters).toHaveLength(2);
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

  it('shows the request count on both Workflow and Solicitação', () => {
    renderSidebar();
    const counters = screen.getAllByLabelText('2 solicitações do cliente');
    expect(counters).toHaveLength(2);
    expect(counters[0].closest('button')?.textContent).toContain('Workflow');
    expect(counters[1].closest('button')?.textContent).toContain('Solicitação');
  });
});
