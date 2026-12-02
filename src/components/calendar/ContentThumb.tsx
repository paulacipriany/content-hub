import { useState } from 'react';
import { workflowPreviewImage } from '@/lib/workflowPreview';
import type { ContentWithRelations } from '@/data/types';

interface Props {
  content: ContentWithRelations;
  className?: string;
}

// Small media preview used by calendar cards: first carousel image, video cover.
// Renders nothing when there is no registered media or when the file fails to load.
const ContentThumb = ({ content, className }: Props) => {
  const [failed, setFailed] = useState(false);
  const src = workflowPreviewImage(content);

  if (!src || failed) return null;

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default ContentThumb;
