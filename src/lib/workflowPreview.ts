import type { ContentWithRelations } from '@/data/types';

type PreviewContent = Pick<ContentWithRelations, 'content_type' | 'media_urls' | 'media_url' | 'thumbnail_url'>
  & Partial<Pick<ContentWithRelations, 'briefing_images'>>;

export function workflowPreviewImage(content: PreviewContent, includeBriefingImages = false): string | null {
  const firstMedia = content.media_urls?.find(url => url?.trim()) || content.media_url;
  const isVideo = ['video', 'reels', 'shorts'].includes(content.content_type)
    || /\.(mp4|webm|mov|m4v|avi|mkv)(?:[?#]|$)/i.test(firstMedia || '');

  if (isVideo) return content.thumbnail_url?.trim() || null;
  if (firstMedia?.trim()) return firstMedia.trim();
  const briefingImage = includeBriefingImages
    ? content.briefing_images?.find(url => url?.trim() && !/\.(mp4|webm|mov|m4v|avi|mkv)(?:[?#]|$)/i.test(url))
    : null;
  return briefingImage?.trim() || null;
}