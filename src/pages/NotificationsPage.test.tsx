import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationsPage from './NotificationsPage';

const mocks = vi.hoisted(() => ({
  markAsRead: vi.fn(),
  setSelectedProject: vi.fn(),
  setSelectedContent: vi.fn(),
  single: vi.fn(),
  notification: {
    id: 'n1',
    type: 'status_change' as const,
    title: 'Conteúdo atualizado',
    message: 'Um conteúdo precisa da sua atenção.',
    contentId: 'c1',
    createdAt: '2026-12-22T12:00:00Z',
    read: false,
  },
  project: { id: 'p1', name: 'Cliente Um' },
}));

vi.mock('@/components/layout/TopBar', () => ({ default: () => <div /> }));
vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));
vi.mock('@/hooks/useRealtimeNotifications', () => ({
  useRealtimeNotifications: () => ({
    notifications: [mocks.notification],
    markAsRead: mocks.markAsRead,
    markAllAsRead: vi.fn(),
    deleteNotification: vi.fn(),
    clearAll: vi.fn(),
  }),
}));
vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({
    projects: [mocks.project],
    setSelectedProject: mocks.setSelectedProject,
    setSelectedContent: mocks.setSelectedContent,
  }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ single: mocks.single })),
      })),
    })),
  },
}));

function CurrentPath() {
  return <div data-testid="current-path">{useLocation().pathname}</div>;
}

describe('notification history navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('marks a notification as read and opens its content directly', async () => {
    const content = { id: 'c1', project_id: 'p1', status: 'review', title: 'Post de teste' };
    mocks.single.mockResolvedValue({ data: content });
    render(<MemoryRouter><NotificationsPage /><CurrentPath /></MemoryRouter>);

    fireEvent.click(screen.getByText('Conteúdo atualizado'));

    await waitFor(() => expect(mocks.setSelectedContent).toHaveBeenCalledWith(content));
    expect(mocks.markAsRead).toHaveBeenCalledWith('n1');
    expect(mocks.setSelectedProject).toHaveBeenCalledWith(mocks.project);
  });

  it('opens the approvals page for content awaiting client approval', async () => {
    mocks.single.mockResolvedValue({ data: { id: 'c1', project_id: 'p1', status: 'approval-client' } });
    render(<MemoryRouter><NotificationsPage /><CurrentPath /></MemoryRouter>);

    fireEvent.click(screen.getByText('Conteúdo atualizado'));

    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent('/clients/p1/approvals'));
    expect(mocks.setSelectedContent).not.toHaveBeenCalled();
  });
});
