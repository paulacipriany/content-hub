import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

describe('workflow request counter', () => {
  beforeEach(() => { state.collapsed = false; });
  it('counts only client requests belonging to the selected project', () => {
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.getByLabelText('2 solicitações do cliente').textContent).toBe('2');
  });
  it('keeps the request count available in the compact sidebar', () => {
    state.collapsed = true;
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.getByLabelText('2 solicitações do cliente').textContent).toBe('2');
  });
  it('hides the counter when the project has no client requests', () => {
    const original = state.contents;
    state.contents = original.filter(c => c.project_id !== 'p1' || c.status !== 'client-request');
    render(<MemoryRouter><AppSidebar /></MemoryRouter>);
    expect(screen.queryByLabelText(/solicitações do cliente/)).toBeNull();
    state.contents = original;
  });
});