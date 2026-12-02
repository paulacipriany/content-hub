import type { ContentWithRelations } from '@/data/types';

type PreviewContent = Pick<ContentWithRelations, 'content_type' | 'media_urls' | 'media_url' | 'thumbnail_url'>;

export function workflowPreviewImage(content: PreviewContent): string | null {
  const firstMedia = content.media_urls?.find(url => url?.trim()) || content.media_url;
  const isVideo = ['video', 'reels', 'shorts'].includes(content.content_type)
    || /\.(mp4|webm|mov|m4v|avi|mkv)(?:[?#]|$)/i.test(firstMedia || '');

  if (isVideo) return content.thumbnail_url?.trim() || null;
  return firstMedia?.trim() || null;
}