import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import { BreathStage } from '../utils/breathwork';
import { BreathThemedCover } from './BreathThemedCover';

interface BreathStageIllustrationProps {
  stage: Pick<BreathStage, 'title' | 'imageLight' | 'imageDark'>;
  variant?: 'inline' | 'preparation' | 'button';
  preparationImages?: { light: string; dark: string };
}

/** The same illustration can be reused by any future breathing-method view. */
export function BreathStageIllustration({ stage, variant = 'inline', preparationImages }: BreathStageIllustrationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lightUrl = stage.imageLight ?? stage.imageDark;
  const darkUrl = stage.imageDark ?? stage.imageLight;

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsOpen(false);
        setIsZoomed(false);
      } else if (event.key === 'Tab') {
        const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>('button');
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    // Capture Escape before the application's global keyboard handler.
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      (triggerRef.current ?? previousFocus)?.focus();
    };
  }, [isOpen]);

  if (!lightUrl || !darkUrl) return null;

  const close = () => {
    setIsOpen(false);
    setIsZoomed(false);
  };
  const imageAlt = `Иллюстрация техники: ${stage.title}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Открыть иллюстрацию: ${stage.title}`}
        className={variant === 'button'
          ? 'inline-flex items-center gap-1 rounded text-[11.5px] font-semibold text-orange-600 dark:text-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400'
          : variant === 'preparation'
            ? 'block w-full max-w-[min(420px,64dvh)] aspect-[4/3] shrink-0 mx-auto rounded-2xl shadow-sm overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400'
            : 'mt-3 block w-full max-w-[360px] mx-auto rounded-xl border border-slate-200/70 dark:border-slate-700/70 shadow-sm overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400'}
      >
        {variant === 'button' ? (
          <><ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />Схема этапа</>
        ) : variant === 'preparation' && preparationImages ? (
          <BreathThemedCover {...preparationImages} alt={`Подготовка: ${stage.title}`} />
        ) : (
          <>
            <img src={lightUrl} alt={imageAlt} loading="lazy" decoding="async" className="block dark:hidden w-full h-auto" />
            <img src={darkUrl} alt={imageAlt} loading="lazy" decoding="async" className="hidden dark:block w-full h-auto" />
          </>
        )}
      </button>

      {isOpen && createPortal(
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={imageAlt}
          className="fixed inset-0 z-[100] flex flex-col bg-black/90"
          onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        >
          <div className="flex shrink-0 justify-end gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
            <button
              type="button"
              onClick={() => setIsZoomed((value) => !value)}
              aria-label={isZoomed ? 'Уменьшить иллюстрацию' : 'Увеличить иллюстрацию'}
              aria-pressed={isZoomed}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isZoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Закрыть иллюстрацию"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={close}>
            <div className={`mx-auto ${isZoomed ? 'w-[800px] max-w-none' : 'w-full max-w-[800px] px-4'}`}>
              <img src={lightUrl} alt={imageAlt} decoding="async" className="block dark:hidden w-full h-auto rounded-xl" />
              <img src={darkUrl} alt={imageAlt} decoding="async" className="hidden dark:block w-full h-auto rounded-xl" />
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
