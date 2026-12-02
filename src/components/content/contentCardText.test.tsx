import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import ContentCard from './ContentCard';
import type { ContentWithRelations } from '@/data/types';

vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({ setSelectedContent: vi.fn(), deleteContent: vi.fn() }),
}));

vi.mock('./EditContentDialog', () => ({ default: () => null }));

const content = (overrides: Partial<ContentWithRelations> = {}) =>
  ({
    id: 'c1',
    title: 'post #1',
    status: 'production',
    platform: ['instagram'],
    content_type: 'carousel',
    media_urls: [],
    media_url: null,
    thumbnail_url: null,
    description: '<p>texto do briefing</p>',
    copy_text: '',
    ...overrides,
  }) as ContentWithRelations;

describe('workflow card text', () => {
  it('shows the copy text instead of the briefing when the card asks for copy', () => {
    const { container } = render(
      <ContentCard content={content({ copy_text: 'texto de copy' })} hideStatus showCopyText />
    );
    expect(container.textContent).toContain('texto de copy');
    expect(container.textContent).not.toContain('texto do briefing');
  });

  it('hides the text line when no copy is registered', () => {
    const { container } = render(<ContentCard content={content()} hideStatus showCopyText />);
    expect(container.textContent).not.toContain('texto do briefing');
    expect(container.querySelector('p')).toBeNull();
  });

  it('falls back to the per-platform copy when the main copy is empty', () => {
    const { container } = render(
      <ContentCard
        content={content({ copy_texts: { instagram: 'copy do instagram' } })}
        hideStatus
        showCopyText
      />
    );
    expect(container.textContent).toContain('copy do instagram');
    expect(container.textContent).not.toContain('texto do briefing');
  });

  it('keeps showing the briefing on screens that do not ask for copy', () => {
    const { container } = render(<ContentCard content={content()} />);
    expect(container.textContent).toContain('texto do briefing');
  });
});
