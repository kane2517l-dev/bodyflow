import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, SlidersHorizontal, Wind, X } from 'lucide-react';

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
  {
    title: 'Карта тела', Icon: MapPin,
    description: 'Нажмите на зону напряжения или дискомфорта на силуэте спереди или сзади, чтобы собрать точечный комплекс. Снять выделение поможет кнопка «Сбросить».',
  },
  {
    title: 'Режимы и быстрые сценарии', Icon: SlidersHorizontal,
    description: 'Переключайтесь между вкладками «Зажим (SOS)», «Растяжка», «Фитнес» и «Дыхание» или прокрутите вниз к быстрым сценариям.',
  },
  {
    title: 'Гибкая практика и ритм', Icon: Wind,
    description: 'Запускайте готовые комплексы или «Дыхательный коктейль». Создавайте «Свой ритм» по секундам, минутам или кругам и включайте голосовой гид.',
  },
] as const;

export function OnboardingSheet({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;

  useEffect(() => {
    const previousFocus = typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const body = document.body;
    const previousOverflow = body?.style.overflow;
    if (body) body.style.overflow = 'hidden';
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
      if (body && previousOverflow !== undefined) body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  const { title, description, Icon } = steps[step];
  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-950/55 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="onboarding-title" aria-describedby="onboarding-description" ref={dialogRef}>
      <div className="w-full max-w-md max-h-[min(90dvh,620px)] overflow-y-auto rounded-t-[28px] border border-slate-200 bg-white px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-[28px]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300">Как пользоваться BodyFlow</p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть обучение" title="Закрыть" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"><Icon className="h-6 w-6" aria-hidden="true" /></div>
          <span className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300" aria-label={`Шаг ${step + 1} из ${steps.length}`}>{step + 1} / {steps.length}</span>
        </div>
        <div aria-hidden="true" className="mt-4 flex gap-1.5">{steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-orange-500' : 'bg-slate-200 dark:bg-slate-700'}`} />)}</div>
        <div aria-live="polite">
          <h2 id="onboarding-title" className="mt-4 text-xl font-extrabold leading-tight text-slate-900 dark:text-slate-50">{title}</h2>
          <p id="onboarding-description" className="mt-2 min-h-[4.5rem] text-sm leading-relaxed text-slate-700 dark:text-slate-300">{description}</p>
        </div>
        <div className="mt-5 flex gap-2">
          {step === 0 ? (
            <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Пропустить</button>
          ) : (
            <button type="button" onClick={() => setStep(value => value - 1)} className="min-h-12 flex-1 inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Назад</button>
          )}
          <button type="button" onClick={() => step === steps.length - 1 ? onClose() : setStep(value => value + 1)} className="min-h-12 flex-[1.5] inline-flex items-center justify-center gap-1 rounded-2xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">{step === steps.length - 1 ? 'Понятно' : <>Далее<ArrowRight className="h-4 w-4" aria-hidden="true" /></>}</button>
        </div>
      </div>
    </div>
  );
}
