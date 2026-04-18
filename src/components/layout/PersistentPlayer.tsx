/** @jsxImportSource preact */
import { useEffect, useRef, useState } from 'preact/hooks';

type Track = {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover?: string;
};

declare global {
  interface Window {
    __prime6Player?: {
      play: (t: Track) => void;
      toggle: () => void;
    };
  }
}

export default function PersistentPlayer() {
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const howlRef = useRef<any>(null);
  const rafRef = useRef<number | null>(null);

  const tick = () => {
    if (howlRef.current && howlRef.current.playing()) {
      setProgress(howlRef.current.seek() as number);
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  const play = async (t: Track) => {
    const { Howl } = await import('howler');
    if (howlRef.current) {
      howlRef.current.stop();
      howlRef.current.unload();
    }
    const h = new Howl({
      src: [t.src],
      html5: true,
      volume: 0.8,
      onplay: () => {
        setPlaying(true);
        setDuration(h.duration());
        rafRef.current = requestAnimationFrame(tick);
      },
      onpause: () => setPlaying(false),
      onend: () => setPlaying(false),
      onstop: () => setPlaying(false),
    });
    howlRef.current = h;
    setTrack(t);
    h.play();
  };

  const toggle = () => {
    if (!howlRef.current) return;
    if (howlRef.current.playing()) howlRef.current.pause();
    else {
      howlRef.current.play();
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    window.__prime6Player = { play, toggle };
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      howlRef.current?.unload();
    };
  }, []);

  if (!track) return null;

  const pct = duration > 0 ? (progress / duration) * 100 : 0;

  return (
    <div
      class="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border)] bg-[rgba(10,10,10,0.92)] backdrop-blur-xl"
      role="region"
      aria-label="Audio player"
    >
      <div class="h-[2px] bg-[var(--color-muted)] relative">
        <div
          class="absolute inset-y-0 left-0 bg-[var(--color-accent)] transition-[width]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div class="container-wide flex items-center gap-5 py-3.5">
        {track.cover && (
          <img
            src={track.cover}
            alt=""
            class="size-11 object-cover border border-[var(--color-border)]"
            loading="lazy"
          />
        )}
        <div class="min-w-0 flex-1">
          <p class="font-display text-sm truncate">{track.title}</p>
          <p class="meta text-[10px] truncate">{track.artist}</p>
        </div>
        <button
          onClick={toggle}
          class="size-10 grid place-items-center border border-[var(--color-border)] hover:border-[var(--color-fg)] transition-colors"
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 4v16l13-8z" />
            </svg>
          )}
        </button>
        <button
          onClick={() => {
            howlRef.current?.stop();
            howlRef.current?.unload();
            howlRef.current = null;
            setTrack(null);
            setPlaying(false);
          }}
          class="size-10 grid place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-fg)] transition-colors"
          aria-label="Close player"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M6 6l12 12M18 6l-12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
