import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

export const ONBOARDING_KEY = 'bodyflow_onboarding_seen';

export function hasSeenOnboarding(): boolean {
  try { return window.localStorage.getItem(ONBOARDING_KEY) === 'true'; }
  catch { return false; }
}

export function markOnboardingSeen(): void {
  try { window.localStorage.setItem(ONBOARDING_KEY, 'true'); }
  catch { /* The guide remains usable if storage is blocked. */ }
}

const steps = [
  { title: 'Карта тела', target: 'body', description: 'Нажмите на зону напряжения спереди или сзади — подберём точечный комплекс.' },
  { title: '4 режима под задачу', target: 'modes', description: 'Переключайте режимы в один тап — от снятия зажима до дыхательных практик.' },
  { title: 'Быстрые сценарии в один тап', target: 'scenarios', description: 'Нет времени выбирать зону? Нажмите сюда для перехода к готовым сценариям.' },
] as const;

type Spotlight = { top: number; left: number; width: number; height: number };

/** Leave room for the sticky header, the card, and padding on short viewports. */
export function getTourBodyMaxWidth(viewportHeight: number, cardHeight: number): number {
  const availableHeight = Math.max(32, viewportHeight - cardHeight - 88);
  return availableHeight * 328 / 462;
}

export function OnboardingSheet({ step, onStepChange, onClose }: { step: number; onStepChange: (step: number) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeHandler = useRef(onClose);
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null);
  closeHandler.current = onClose;

  useEffect(() => {
    const previousFocus = typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeHandler.current();
      } else if (event.key === 'Tab') {
        const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])');
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    let observer: ResizeObserver | null = null;
    let target: HTMLElement | null = null;
    let previousMaxWidth = '';
    const measure = () => {
      if (!target) return;
      const rect = target.getBoundingClientRect();
      setSpotlight({ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 });
    };
    const placeTarget = () => {
      if (!target) return;
      const cardHeight = dialogRef.current?.getBoundingClientRect().height ?? 180;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      if (step === 0 && target.style && Number.isFinite(viewportHeight)) {
        const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
        const designMaxWidth = viewportWidth >= 640 ? 341 : viewportWidth >= 390 ? 309 : 298;
        target.style.maxWidth = `${Math.min(designMaxWidth, getTourBodyMaxWidth(viewportHeight, cardHeight))}px`;
      }
      const rect = target.getBoundingClientRect();
      const desiredTop = Math.max(56, Math.min(100, viewportHeight - cardHeight - rect.height - 20));
      window.scrollBy?.({ top: rect.top - desiredTop, behavior: 'instant' });
      measure();
    };
    const findTarget = () => {
      const next = document.querySelector?.<HTMLElement>(`[data-tour="${steps[step].target}"]`) ?? null;
      if (!next || next === target) return;
      observer?.disconnect();
      if (target?.style) target.style.maxWidth = previousMaxWidth;
      target = next;
      previousMaxWidth = target.style?.maxWidth ?? '';
      placeTarget();
      if (typeof requestAnimationFrame !== 'undefined') frame = requestAnimationFrame(placeTarget);
      observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(placeTarget);
      observer?.observe(target);
      if (dialogRef.current) observer?.observe(dialogRef.current);
    };
    setSpotlight(null);
    findTarget();
    // A screen transition may mount its target after this effect runs.
    const mutationObserver = typeof MutationObserver === 'undefined' || !document.body ? null : new MutationObserver(findTarget);
    mutationObserver?.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', placeTarget);
    window.visualViewport?.addEventListener('resize', placeTarget);
    window.visualViewport?.addEventListener('scroll', measure);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', placeTarget);
      window.visualViewport?.removeEventListener('resize', placeTarget);
      window.visualViewport?.removeEventListener('scroll', measure);
      observer?.disconnect();
      mutationObserver?.disconnect();
      if (target?.style) target.style.maxWidth = previousMaxWidth;
    };
  }, [step]);

  const { title, description } = steps[step];
  return (
    <div className="fixed inset-0 z-[110]" data-testid="onboarding-overlay">
      <div className="absolute inset-0" aria-hidden="true" />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <defs><mask id="onboarding-mask"><rect width="100%" height="100%" fill="white" />{spotlight && <rect x={spotlight.left} y={spotlight.top} width={spotlight.width} height={spotlight.height} rx="16" fill="black" />}</mask></defs>
        <rect width="100%" height="100%" fill="rgba(15,23,42,0.68)" mask="url(#onboarding-mask)" />
      </svg>
      {spotlight && <div aria-hidden="true" className="tour-glow pointer-events-none fixed rounded-2xl" style={spotlight} />}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="onboarding-title" aria-describedby="onboarding-description" className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 w-[calc(100%-1rem)] max-w-md max-h-[60dvh] overflow-y-auto overscroll-contain -translate-x-1/2 rounded-3xl border border-slate-200 bg-white px-4 py-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="sticky -top-3 z-10 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
          <p className="text-[11px] font-bold uppercase tracking-wide text-orange-700 dark:text-orange-300">Как пользоваться BodyFlow</p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300" aria-label={`Шаг ${step + 1} из ${steps.length}`}>{step + 1} / {steps.length}</span>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть обучение" title="Закрыть" className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><X className="h-5 w-5" aria-hidden="true" /></button>
          </div>
        </div>
        <div aria-hidden="true" className="mt-1 flex gap-1.5">{steps.map((item, index) => <span key={item.title} className={`h-1 flex-1 rounded-full ${index <= step ? 'bg-orange-500' : 'bg-slate-200 dark:bg-slate-700'}`} />)}</div>
        <div aria-live="polite">
          <h2 id="onboarding-title" className="mt-2 text-base font-extrabold leading-tight text-slate-900 dark:text-slate-50">{title}</h2>
          <p id="onboarding-description" className="mt-1 text-sm leading-snug text-slate-700 dark:text-slate-300">{description}</p>
        </div>
        <div className="mt-3 flex gap-2">
          {step === 0 ? (
            <button type="button" onClick={onClose} className="min-h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Пропустить</button>
          ) : (
            <button type="button" onClick={() => onStepChange(step - 1)} className="min-h-10 flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Назад</button>
          )}
          <button type="button" onClick={() => step === steps.length - 1 ? onClose() : onStepChange(step + 1)} className="min-h-10 flex-[1.5] inline-flex items-center justify-center gap-1 rounded-xl bg-orange-700 px-2 text-sm font-bold text-white hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">{step === steps.length - 1 ? 'Начать' : <>Далее<ArrowRight className="h-4 w-4" aria-hidden="true" /></>}</button>
        </div>
      </div>
    </div>
  );
}
