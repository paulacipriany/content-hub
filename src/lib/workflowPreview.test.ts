import { describe, expect, it } from 'vitest';
import { workflowPreviewImage } from './workflowPreview';

const base = { content_type: 'post' as const, media_urls: [], media_url: null, thumbnail_url: null };

describe('workflow preview image', () => {
  it('shows an attached post image', () => {
    expect(workflowPreviewImage({ ...base, media_urls: ['post.jpg'] })).toBe('post.jpg');
  });
  it('shows only the first carousel image in saved order', () => {
    expect(workflowPreviewImage({ ...base, content_type: 'carousel', media_urls: ['first.jpg', 'second.jpg'] })).toBe('first.jpg');
  });
  it.each(['video', 'reels', 'shorts'] as const)('uses the cover for %s', content_type => {
    expect(workflowPreviewImage({ ...base, content_type, media_urls: ['clip.mp4'], thumbnail_url: 'cover.jpg' })).toBe('cover.jpg');
  });
  it('detects video uploads with query parameters', () => {
    expect(workflowPreviewImage({ ...base, content_type: 'stories', media_urls: ['clip.mp4?token=example'], thumbnail_url: 'cover.jpg' })).toBe('cover.jpg');
  });
  it('does not use a video file as an image when there is no cover', () => {
    expect(workflowPreviewImage({ ...base, content_type: 'video', media_urls: ['clip.mp4'] })).toBeNull();
  });
  it('supports the legacy single-image field', () => {
    expect(workflowPreviewImage({ ...base, media_url: 'legacy.jpg' })).toBe('legacy.jpg');
  });
  it('shows no image when no media is registered', () => {
    expect(workflowPreviewImage(base)).toBeNull();
  });
  it('uses the first briefing image when production opts in and final media is absent', () => {
    expect(workflowPreviewImage({ ...base, briefing_images: ['first.jpg', 'second.jpg'] }, true)).toBe('first.jpg');
  });
  it('prioritizes final media over briefing images', () => {
    expect(workflowPreviewImage({ ...base, media_urls: ['final.jpg'], briefing_images: ['briefing.jpg'] }, true)).toBe('final.jpg');
  });
  it('keeps briefing images out of other previews by default', () => {
    expect(workflowPreviewImage({ ...base, briefing_images: ['briefing.jpg'] })).toBeNull();
  });
  it('keeps videos without a cover from using briefing images', () => {
    expect(workflowPreviewImage({ ...base, content_type: 'video', briefing_images: ['briefing.jpg'] }, true)).toBeNull();
  });
});