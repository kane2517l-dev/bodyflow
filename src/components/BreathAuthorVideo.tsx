import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const VIDEO_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/v1797964220/breath-intro.mp4';
const FALLBACK_VIDEO_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/vc_h264,f_mp4/v1797964220/breath-intro.mp4';
const POSTER_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/so_1,q_auto,f_auto/v1797964220/breath-intro.jpg';
const FALLBACK_POSTER_URL = `${import.meta.env?.BASE_URL ?? "/"}breath-intro-poster.svg`;

interface BreathAuthorVideoProps {
  onClose: () => void;
}

export function BreathAuthorVideo({ onClose }: BreathAuthorVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasPlayedRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState(VIDEO_URL);
  const [poster, setPoster] = useState(POSTER_URL);
  const [hasError, setHasError] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearLoadTimeout = () => { if (timeoutRef.current !== null) clearTimeout(timeoutRef.current); timeoutRef.current = null; };

  useEffect(() => {
    const video = videoRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), video[controls]:not(.hidden), [href], [tabindex]:not([tabindex="-1"])'));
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
    clearLoadTimeout();
    videoRef.current?.pause();
    if (videoRef.current) {
      try { videoRef.current.currentTime = 0; } catch { /* The failed source may not be seekable. */ }
    }
    // Only retry automatically before playback has ever started. An error during
    // playback must not silently replace the timeline underneath the viewer.
    if (source === VIDEO_URL && !hasPlayedRef.current) {
      setSource(FALLBACK_VIDEO_URL);
    } else {
      setHasError(true);
    }
  };

  // Metadata can hang indefinitely on captive portals or whitelisted networks.
  useEffect(() => {
    if (hasError) return;
    timeoutRef.current = setTimeout(handleVideoError, 10000);
    return clearLoadTimeout;
  }, [source, hasError]);

  const handleWaiting = () => {
    clearLoadTimeout();
    timeoutRef.current = setTimeout(handleVideoError, 10000);
  };

  const retryWithFallback = () => {
    hasPlayedRef.current = false;
    setSource(FALLBACK_VIDEO_URL);
    setHasError(false);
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
          <video ref={videoRef} src={source} poster={poster} controls playsInline preload="metadata" onPlaying={() => { clearLoadTimeout(); hasPlayedRef.current = true; }} onLoadedMetadata={clearLoadTimeout} onCanPlay={clearLoadTimeout} onPause={clearLoadTimeout} onWaiting={handleWaiting} onError={handleVideoError} aria-label="Вступление от автора" className={hasError ? 'hidden' : 'aspect-[9/16] w-full rounded-xl bg-orange-50 object-contain dark:bg-slate-800'} />
          {hasError && (
            <div role="status" className="flex aspect-[9/16] flex-col items-center justify-center gap-4 rounded-xl bg-orange-50 p-5 text-center text-sm font-medium text-orange-950 dark:bg-slate-800 dark:text-slate-100">
              <p>{source === VIDEO_URL ? 'Воспроизведение прервалось. Нет соединения или видео недоступно.' : 'Видео пока недоступно. Нет соединения или источник не отвечает.'}</p>
              <button type="button" onClick={onClose} className="min-h-11 rounded-xl bg-orange-700 px-4 py-2 font-bold text-white hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">Продолжить без видео</button>
              {source === VIDEO_URL && <button type="button" onClick={retryWithFallback} className="min-h-11 rounded-xl bg-orange-700 px-4 py-2 font-bold text-white hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">Попробовать другой источник</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
