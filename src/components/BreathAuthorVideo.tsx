import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const VIDEO_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/q_auto,f_auto/v1797964220/breath-intro.mp4';
const FALLBACK_VIDEO_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/v1797964220/breath-intro.mp4';
const POSTER_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/so_1,q_auto,f_auto/v1797964220/breath-intro.jpg';
const FALLBACK_POSTER_URL = `${import.meta.env?.BASE_URL ?? "/"}breath-intro-poster.svg`;

interface BreathAuthorVideoProps {
  onClose: () => void;
}

export function BreathAuthorVideo({ onClose }: BreathAuthorVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState(VIDEO_URL);
  const [poster, setPoster] = useState(POSTER_URL);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), video[controls], [href], [tabindex]:not([tabindex="-1"])'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (video) {
        video.pause();
        try { video.currentTime = 0; } catch { /* Media may not have loaded yet. */ }
      }
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const handleVideoError = () => {
    videoRef.current?.pause();
    if (videoRef.current) {
      try { videoRef.current.currentTime = 0; } catch { /* The failed source may not be seekable. */ }
    }
    if (source === VIDEO_URL) {
      setSource(FALLBACK_VIDEO_URL);
    } else {
      setHasError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-5" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="author-video-title" onClick={event => event.stopPropagation()} className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="author-video-title" className="text-base font-bold leading-snug text-slate-900 dark:text-slate-100">Вступление от автора</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">Видео · 1:34</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть видео" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:text-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <div className="mx-auto w-full" style={{ maxWidth: 'min(360px, calc((100dvh - 150px) * 9 / 16))' }}>
          {/* Probe the remote poster separately: video does not report poster failures. */}
          {poster === POSTER_URL && <img src={POSTER_URL} alt="" aria-hidden="true" className="hidden" onError={() => setPoster(FALLBACK_POSTER_URL)} />}
          {hasError ? (
            <div role="status" className="flex aspect-[9/16] flex-col items-center justify-center rounded-xl bg-orange-50 p-5 text-center text-sm font-medium text-orange-950 dark:bg-slate-800 dark:text-slate-100">
              Видео пока недоступно. Попробуйте открыть его позже.
            </div>
          ) : (
            <video ref={videoRef} src={source} poster={poster} controls playsInline preload="metadata" onError={handleVideoError} aria-label="Вступление от автора" className="aspect-[9/16] w-full rounded-xl bg-orange-50 object-contain dark:bg-slate-800" />
          )}
        </div>
      </div>
    </div>
  );
}
