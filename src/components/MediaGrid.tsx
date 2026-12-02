import { useEffect, useMemo, useRef, useState } from 'react';
import type { Media } from '../../shared/types';
import { IconAudio, IconPause, IconPlay, IconVideo } from './Icons';
import { bytes } from '../lib/format';

/* ------------------------------------------------------------------ audio */

function bars(seed: string, count = 42): number[] {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 9973;
  return Array.from({ length: count }, (_, i) => {
    h = (h * 1103 + 12345 + i * 7919) % 9973;
    return 22 + ((h % 78) * 1) ;
  });
}

export function AudioRow({ media }: { media: Media }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const shape = useMemo(() => bars(media.id), [media.id]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => {
      if (!el.duration || !Number.isFinite(el.duration)) return;
      setProgress(el.currentTime / el.duration);
    };
    const onEnd = () => {
      setPlaying(false);
      setProgress(0);
    };
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('ended', onEnd);
    el.addEventListener('pause', () => setPlaying(false));
    el.addEventListener('play', () => setPlaying(true));
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('ended', onEnd);
    };
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };

  return (
    <div className={`audio-row${playing ? ' is-playing' : ''}`}>
      <button className="audio-play" onClick={toggle} aria-label={playing ? 'Pause voice note' : 'Play voice note'}>
        {playing ? <IconPause /> : <IconPlay />}
      </button>
      <div className="audio-wave" aria-hidden="true">
        {shape.map((h, i) => (
          <i
            key={i}
            style={{
              ['--h' as string]: `${h}%`,
              ['--d' as string]: `${(i % 9) * 0.07}s`,
              opacity: playing ? 0.6 + progress * 0.4 : 0.45 + (i / shape.length) * 0.45,
            }}
          />
        ))}
      </div>
      <span className="thumb-label">
        <IconAudio width={12} height={12} style={{ verticalAlign: '-2px', marginRight: 5 }} />
        {media.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 18) || 'voice'}
        {media.size ? ` · ${bytes(media.size)}` : ''}
      </span>
      <audio ref={audioRef} src={media.url} preload="metadata" />
    </div>
  );
}

/* ------------------------------------------------------------------- grid */

interface Props {
  media: Media[];
  onOpen: (m: Media) => void;
}

export function MediaGrid({ media, onOpen }: Props) {
  const visual = media.filter((m) => m.kind !== 'audio');
  const audio = media.filter((m) => m.kind === 'audio');
  const layout = visual.length === 1 ? 'one' : visual.length === 2 ? 'two' : 'many';

  return (
    <>
      {visual.length > 0 && (
        <div className={`media ${layout}`}>
          {visual.map((m) => (
            <button key={m.id} className="media-cell" onClick={() => onOpen(m)} aria-label="Open media">
              {m.kind === 'video' ? (
                <video src={m.url} preload="metadata" muted playsInline />
              ) : (
                <img src={m.url} alt={m.name} loading="lazy" />
              )}
              {m.kind === 'video' && (
                <span className="media-badge">
                  <IconVideo /> video
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {audio.map((m) => (
        <AudioRow key={m.id} media={m} />
      ))}
    </>
  );
}
