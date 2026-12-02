import type { Media } from '../../shared/types';
import { IconClose } from './Icons';
import { useEscape } from '../lib/hooks';

export function Lightbox({ media, onClose }: { media: Media | null; onClose: () => void }) {
  useEscape(Boolean(media), onClose);
  if (!media) return null;

  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true" aria-label={media.name}>
      <button className="lightbox-close" onClick={onClose} aria-label="Close">
        <IconClose />
      </button>
      {media.kind === 'image' && <img src={media.url} alt={media.name} onClick={(e) => e.stopPropagation()} />}
      {media.kind === 'video' && <video src={media.url} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />}
      {media.kind === 'audio' && <audio src={media.url} controls autoPlay onClick={(e) => e.stopPropagation()} />}
    </div>
  );
}
