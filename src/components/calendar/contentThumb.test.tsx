import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import ContentThumb from './ContentThumb';
import WeeklyContentCard from './WeeklyContentCard';
import type { ContentWithRelations } from '@/data/types';

const content = (overrides: Partial<ContentWithRelations> = {}) =>
  ({
    id: 'c1',
    title: 'Post de teste',
    status: 'idea',
    platform: ['instagram'],
    content_type: 'post',
    media_urls: [],
    media_url: null,
    thumbnail_url: null,
    copy_text: '',
    ...overrides,
  }) as ContentWithRelations;

describe('calendar content thumbnail', () => {
  it('shows the first carousel image in saved order', () => {
    const { container } = render(
      <ContentThumb
        content={content({ content_type: 'carousel', media_urls: ['primeira.jpg', 'segunda.jpg'] })}
        className="h-5 w-5"
      />
    );
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('primeira.jpg');
    expect(img?.className).toBe('h-5 w-5');
  });

  it('shows the cover for a video', () => {
    const { container } = render(
      <ContentThumb content={content({ content_type: 'reels', media_urls: ['clip.mp4'], thumbnail_url: 'capa.jpg' })} />
    );
    expect(container.querySelector('img')?.getAttribute('src')).toBe('capa.jpg');
  });

  it('renders nothing when no media is registered', () => {
    const { container } = render(<ContentThumb content={content()} />);
    expect(container.querySelector('img')).toBeNull();
  });

  it('renders nothing when a video has no cover', () => {
    const { container } = render(
      <ContentThumb content={content({ content_type: 'video', media_urls: ['clip.mp4'] })} />
    );
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('weekly calendar card preview', () => {
  it('uses the cover for a video instead of the video file', () => {
    const { container } = render(
      <DndContext>
        <WeeklyContentCard
          content={content({ content_type: 'video', media_urls: ['clip.mp4'], thumbnail_url: 'capa.jpg' })}
          onClick={() => {}}
        />
      </DndContext>
    );
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('capa.jpg');
    expect(container.querySelector('video')).toBeNull();
  });

  it('keeps the card unchanged when there is no media', () => {
    const { container } = render(
      <DndContext>
        <WeeklyContentCard content={content({ copy_text: 'Texto do post' })} onClick={() => {}} />
      </DndContext>
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('Texto do post');
  });
});
