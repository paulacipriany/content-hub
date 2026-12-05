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
  it('shows the first registered briefing image for production when media preview is enabled', () => {
    const { container } = render(<ContentCard content={content({ briefing_images: ['first.jpg', 'second.jpg'] })} hideStatus showMediaPreview />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('first.jpg');
  });

  it('does not show briefing images outside production', () => {
    const { container } = render(<ContentCard content={content({ status: 'review', briefing_images: ['briefing.jpg'] })} hideStatus showMediaPreview />);
    expect(container.querySelector('img')).toBeNull();
  });

  it('keeps production media opt-in on other screens', () => {
    const { container } = render(<ContentCard content={content({ briefing_images: ['briefing.jpg'] })} />);
    expect(container.querySelector('img')).toBeNull();
  });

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

describe('workflow card date', () => {
  it('shows the year and the post time when the card asks for the full date', () => {
    const { container } = render(
      <ContentCard
        content={content({ publish_date: '2026-12-07', publish_time: '14:00' })}
        hideStatus
        showFullDate
      />
    );
    expect(container.textContent).toContain('07/12/2026 às 14:00');
  });

  it('shows only the date with year when no time is registered', () => {
    const { container } = render(
      <ContentCard content={content({ publish_date: '2026-12-07' })} hideStatus showFullDate />
    );
    expect(container.textContent).toContain('07/12/2026');
    expect(container.textContent).not.toContain('às');
  });

  it('keeps the short date without time on screens that do not ask for the full date', () => {
    const { container } = render(
      <ContentCard content={content({ publish_date: '2026-12-07', publish_time: '14:00' })} />
    );
    expect(container.textContent).toContain('07 de dez.');
    expect(container.textContent).not.toContain('2026');
    expect(container.textContent).not.toContain('às');
  });
});
