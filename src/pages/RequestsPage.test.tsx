import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RequestsPage from './RequestsPage';

const state = vi.hoisted(() => ({
  role: 'admin',
  updateContentStatus: vi.fn(),
  contents: [
    {
      id: 'r1',
      title: 'Solicitação de carrossel',
      status: 'client-request',
      content_type: 'carousel',
      platform: ['instagram'],
      description: '<p>Precisamos de um carrossel sobre lançamentos</p>',
      briefing_images: ['https://cdn.test/a.jpg', 'https://cdn.test/b.jpg'],
      created_at: '2026-12-08T12:00:00Z',
    },
    {
      id: 'c1',
      title: 'Conteúdo em revisão',
      status: 'review',
      content_type: 'post',
      platform: ['instagram'],
      description: '<p>Este não é uma solicitação</p>',
      briefing_images: [],
      created_at: '2026-12-08T12:00:00Z',
    },
  ],
}));

vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({
    projectContents: state.contents,
    setSelectedContent: vi.fn(),
    updateContentStatus: state.updateContentStatus,
  }),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ role: state.role }) }));
vi.mock('@/hooks/useClientFromUrl', () => ({ useClientFromUrl: vi.fn() }));
vi.mock('@/components/layout/TopBar', () => ({ default: () => null }));

describe('requests page', () => {
  beforeEach(() => {
    state.role = 'admin';
    state.updateContentStatus.mockClear();
  });

  it('lists only the client requests, with briefing and reference images', () => {
    render(<MemoryRouter><RequestsPage /></MemoryRouter>);
    expect(screen.getByText('Solicitação de carrossel')).toBeTruthy();
    expect(screen.queryByText('Conteúdo em revisão')).toBeNull();
    expect(screen.getByText('Precisamos de um carrossel sobre lançamentos')).toBeTruthy();
    expect(screen.getByText('+1 imagem de referência')).toBeTruthy();
  });

  it('shows the empty state when the project has no requests', () => {
    const original = state.contents;
    state.contents = original.filter(c => c.status !== 'client-request');
    render(<MemoryRouter><RequestsPage /></MemoryRouter>);
    expect(screen.getByText('Nenhuma solicitação')).toBeTruthy();
    state.contents = original;
  });

  it('accepts a request by moving it to the idea stage', () => {
    render(<MemoryRouter><RequestsPage /></MemoryRouter>);
    fireEvent.click(screen.getByText('Aceitar e criar'));
    expect(state.updateContentStatus).toHaveBeenCalledWith('r1', 'idea');
  });

  it('hides the accept action for clients', () => {
    state.role = 'client';
    render(<MemoryRouter><RequestsPage /></MemoryRouter>);
    expect(screen.queryByText('Aceitar e criar')).toBeNull();
    expect(screen.getByText('Ver briefing')).toBeTruthy();
  });
});
