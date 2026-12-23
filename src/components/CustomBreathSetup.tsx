import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, Minus, Trash2, X } from 'lucide-react';
import { CustomBreathConfig, DEFAULT_CUSTOM_BREATH, isValidCustomBreath, loadCustomBreathPresets, saveCustomBreathPresets } from '../utils/customBreath';
import { BreathCueSettings, type BreathCueSettingsProps } from './BreathCueSettings';
import { formatBreathTime } from '../utils/breathwork';

type NumericKey = 'inhale' | 'holdIn' | 'exhale' | 'holdOut' | 'minutes' | 'rounds';
type Draft = Omit<CustomBreathConfig, NumericKey> & Record<NumericKey, number | ''>;
const fields: { key: NumericKey; label: string }[] = [
  { key: 'inhale', label: 'Вдох' }, { key: 'holdIn', label: 'Задержка после вдоха' },
  { key: 'exhale', label: 'Выдох' }, { key: 'holdOut', label: 'Задержка после выдоха' },
];
const presets = [[5, 5, 5, 5], [4, 7, 8, 0], [10, 10, 10, 10]];
const button = 'rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400';

export function CustomBreathSetup({ initial, onBack, onClose, onStart, cueSettings }: { initial?: CustomBreathConfig; onBack: () => void; onClose: () => void; onStart: (config: CustomBreathConfig) => void; cueSettings?: BreathCueSettingsProps }) {
  const [draft, setDraft] = useState<Draft>(initial ?? DEFAULT_CUSTOM_BREATH);
  const [saved, setSaved] = useState(loadCustomBreathPresets);
  const [message, setMessage] = useState('');
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const updateScrollHint = useCallback(() => {
    const element = scrollRef.current;
    if (element) setHasMoreBelow(element.scrollTop + element.clientHeight < element.scrollHeight - 2);
  }, []);
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    updateScrollHint();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateScrollHint);
    observer?.observe(scroll);
    if (contentRef.current) observer?.observe(contentRef.current);
    window.addEventListener('resize', updateScrollHint);
    return () => { observer?.disconnect(); window.removeEventListener('resize', updateScrollHint); };
  }, [updateScrollHint, saved.length, message, draft]);
  const config = draft as CustomBreathConfig;
  const valid = Object.values(draft).every(value => value !== '') && isValidCustomBreath(config);
  const cycle = fields.reduce((sum, { key }) => sum + (typeof draft[key] === 'number' ? draft[key] as number : 0), 0);
  const setValue = (key: NumericKey, value: number | '') => { setDraft(prev => ({ ...prev, [key]: value })); setMessage(''); };
  const setPattern = (values: number[]) => { setDraft(prev => ({ ...prev, inhale: values[0], holdIn: values[1], exhale: values[2], holdOut: values[3] })); setMessage(''); };
  const numberInput = (key: NumericKey, min: number, max: number, label: string) => (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button type="button" aria-label={`Уменьшить: ${label}`} onClick={() => setValue(key, Math.max(min, (Number(draft[key]) || 0) - 1))} className={`${button} w-11 h-11 inline-flex items-center justify-center`}><Minus className="w-4 h-4" /></button>
      <input aria-label={label} type="number" inputMode="numeric" min={min} max={max} step="1" value={draft[key]} onChange={event => setValue(key, event.target.value === '' ? '' : Number(event.target.value))} className={`${button} w-14 h-11 text-center text-sm font-bold tabular-nums`} />
      <button type="button" aria-label={`Увеличить: ${label}`} onClick={() => setValue(key, Math.min(max, (Number(draft[key]) || 0) + 1))} className={`${button} w-11 h-11 inline-flex items-center justify-center`}><Plus className="w-4 h-4" /></button>
    </div>
  );
  return (
    <div className="fixed inset-0 z-30 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="mx-auto flex h-[100dvh] w-full max-w-md flex-col bg-slate-50 dark:bg-slate-950 sm:border-x sm:border-slate-200 dark:sm:border-slate-800">
        <header className="shrink-0 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
          <div className="flex items-center justify-between gap-2 pb-1">
            <button type="button" onClick={onBack} className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-orange-200/80 bg-orange-50/90 px-3 py-1.5 text-left text-sm font-medium leading-tight text-orange-800 transition-colors hover:bg-orange-100/90 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" /> К дыхательному коктейлю
            </button>
            <button type="button" onClick={onClose} aria-label="Закрыть и вернуться на главный экран" title="Закрыть" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-100 text-stone-800 transition-colors hover:bg-stone-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <h1 className="text-xl font-extrabold leading-tight">Свой ритм</h1>
          <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-400">Дышите комфортно, не задерживайте дыхание через силу. При дискомфорте остановитесь.</p>
        </header>
        <div className="relative min-h-0 flex-1">
          <div ref={scrollRef} onScroll={updateScrollHint} role="region" aria-label="Настройки своего ритма" tabIndex={0} className="h-full overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400">
            <div ref={contentRef} className="flex flex-col gap-3 px-4 pt-3 pb-6">
              <section aria-label="Быстрые пресеты">
                <h2 className="text-[11px] uppercase font-bold tracking-wide text-slate-600 dark:text-slate-400">Быстрые ритмы</h2>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {presets.map(values => <button key={values.join('-')} type="button" onClick={() => setPattern(values)} className={`${button} min-h-10 px-3 text-sm font-bold`}>{values.join('·')}</button>)}
                </div>
              </section>
              <section aria-label="Фазы дыхания">
                <h2 className="mb-1.5 text-[11px] uppercase font-bold tracking-wide text-slate-600 dark:text-slate-400">Фазы, секунды</h2>
                <div className="divide-y divide-slate-200/80 dark:divide-slate-700/70 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {fields.map(({ key, label }) => <div key={key} className="flex items-center justify-between gap-2 px-2.5 py-0.5"><span className="min-w-0 text-[13px] font-semibold leading-tight">{label}</span>{numberInput(key, 0, 120, `${label}, сек`)}</div>)}
                </div>
                <p className="mt-1.5 inline-flex flex-wrap items-center gap-x-1 rounded-lg bg-orange-50 dark:bg-orange-500/10 px-2 py-1 text-[11px] font-medium text-orange-900 dark:text-orange-200">Один круг: {formatBreathTime(cycle)} <span aria-hidden="true">·</span> Нулевые фазы пропускаются</p>
              </section>
              <section aria-label="Длительность">
                <h2 className="mb-1.5 text-[11px] uppercase font-bold tracking-wide text-slate-600 dark:text-slate-400">Длительность</h2>
                <div className="flex gap-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800 p-1">
                  {([['time', 'По времени (мин)'], ['rounds', 'По количеству кругов']] as const).map(([mode, label]) => <button key={mode} type="button" aria-pressed={draft.mode === mode} onClick={() => setDraft(prev => ({ ...prev, mode }))} className={`min-h-10 flex-1 min-w-0 rounded-xl px-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${draft.mode === mode ? 'bg-white dark:bg-slate-700 text-orange-700 dark:text-orange-200 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>{label}</button>)}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">{(draft.mode === 'time' ? [3, 5, 10, 15] : [5, 10, 15, 20]).map(value => <button key={value} type="button" aria-pressed={draft[draft.mode === 'time' ? 'minutes' : 'rounds'] === value} onClick={() => setValue(draft.mode === 'time' ? 'minutes' : 'rounds', value)} className={`${button} min-h-10 px-3 text-xs font-bold aria-pressed:border-orange-500 aria-pressed:text-orange-700 dark:aria-pressed:text-orange-300`}>{value} {draft.mode === 'time' ? 'мин' : 'кр.'}</button>)}</div>
                <div className="mt-1.5 flex items-center justify-between gap-2"><span className="text-sm font-semibold">{draft.mode === 'time' ? 'Минуты' : 'Круги'}</span>{numberInput(draft.mode === 'time' ? 'minutes' : 'rounds', 1, draft.mode === 'time' ? 120 : 300, draft.mode === 'time' ? 'Минуты' : 'Круги')}</div>
                <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-400">{valid ? draft.mode === 'time' ? `Примерно ${(config.minutes * 60 / cycle).toFixed(1)} кругов; последний может быть неполным.` : `Итоговое время: ${formatBreathTime(config.rounds * cycle)}.` : 'Укажите целые числа: фазы 0–120 с, минуты 1–120, круги 1–300. Хотя бы одна фаза должна быть больше нуля.'}</p>
              </section>
              {cueSettings && <BreathCueSettings {...cueSettings} />}
              <section aria-label="Сохранённые ритмы">
                <div className="flex items-center justify-between gap-2"><h2 className="text-[11px] uppercase font-bold tracking-wide text-slate-600 dark:text-slate-400">Мои пресеты</h2><button type="button" disabled={!valid} onClick={() => { if (!valid) return; const next = [config, ...saved.filter(item => JSON.stringify(item) !== JSON.stringify(config))].slice(0, 10); if (saveCustomBreathPresets(next)) { setSaved(next); setMessage('Пресет сохранён на устройстве'); } else setMessage('Не удалось сохранить пресет: хранилище недоступно.'); }} className={`${button} min-h-11 px-3 text-xs font-bold disabled:opacity-40`}>Сохранить</button></div>
                {saved.map((item, index) => <div key={`${JSON.stringify(item)}-${index}`} className="mt-1.5 flex items-center gap-2"><button type="button" onClick={() => { setDraft(item); setMessage(''); }} className={`${button} min-h-11 min-w-0 flex-1 px-3 py-2 text-left text-xs font-semibold`}>{[item.inhale, item.holdIn, item.exhale, item.holdOut].join('·')} — {item.mode === 'time' ? `${item.minutes} мин` : `${item.rounds} кругов`}</button><button type="button" aria-label={`Удалить пресет ${index + 1}`} onClick={() => { const next = saved.filter((_, i) => i !== index); if (saveCustomBreathPresets(next)) setSaved(next); else setMessage('Не удалось изменить пресеты: хранилище недоступно.'); }} className={`${button} h-11 w-11 inline-flex items-center justify-center`}><Trash2 className="w-4 h-4" /></button></div>)}
                {message && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400" role="status">{message}</p>}
              </section>
            </div>
          </div>
          <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-50 via-slate-50/80 to-transparent dark:from-slate-950 dark:via-slate-950/80 transition-opacity duration-200 ${hasMoreBelow ? 'opacity-100' : 'opacity-0'}`} />
        </div>
        <footer className="sticky bottom-0 z-10 shrink-0 border-t border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/95 backdrop-blur-md px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" disabled={!valid} onClick={() => onStart(config)} className="min-h-12 w-full rounded-2xl bg-orange-500 px-4 text-sm font-bold text-white shadow-sm hover:bg-orange-600 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Начать свой ритм</button>
        </footer>
      </div>
    </div>
  );
}
