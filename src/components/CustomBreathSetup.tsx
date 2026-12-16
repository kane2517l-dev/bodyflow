import { useState } from 'react';
import { ArrowLeft, Plus, Minus, Trash2 } from 'lucide-react';
import { CustomBreathConfig, DEFAULT_CUSTOM_BREATH, cycleSeconds, isValidCustomBreath, loadCustomBreathPresets, saveCustomBreathPresets } from '../utils/customBreath';
import { formatBreathTime } from '../utils/breathwork';

type NumericKey = 'inhale' | 'holdIn' | 'exhale' | 'holdOut' | 'minutes' | 'rounds';
type Draft = Omit<CustomBreathConfig, NumericKey> & Record<NumericKey, number | ''>;
const fields: { key: NumericKey; label: string }[] = [
  { key: 'inhale', label: 'Вдох' }, { key: 'holdIn', label: 'Задержка после вдоха' },
  { key: 'exhale', label: 'Выдох' }, { key: 'holdOut', label: 'Задержка после выдоха' },
];
const presets = [[5, 5, 5, 5], [4, 7, 8, 0], [10, 10, 10, 10]];
const button = 'rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400';

export function CustomBreathSetup({ initial, onBack, onStart }: { initial?: CustomBreathConfig; onBack: () => void; onStart: (config: CustomBreathConfig) => void }) {
  const [draft, setDraft] = useState<Draft>(initial ?? DEFAULT_CUSTOM_BREATH);
  const [saved, setSaved] = useState(loadCustomBreathPresets);
  const [message, setMessage] = useState('');
  const config = draft as CustomBreathConfig;
  const valid = Object.values(draft).every(value => value !== '') && isValidCustomBreath(config);
  const cycle = fields.reduce((sum, { key }) => sum + (typeof draft[key] === 'number' ? draft[key] as number : 0), 0);
  const setValue = (key: NumericKey, value: number | '') => { setDraft(prev => ({ ...prev, [key]: value })); setMessage(''); };
  const setPattern = (values: number[]) => { setDraft(prev => ({ ...prev, inhale: values[0], holdIn: values[1], exhale: values[2], holdOut: values[3] })); setMessage(''); };
  const numberInput = (key: NumericKey, min: number, max: number, label: string) => (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button type="button" aria-label={`Уменьшить: ${label}`} onClick={() => setValue(key, Math.max(min, (Number(draft[key]) || 0) - 1))} className={`${button} w-9 h-9 inline-flex items-center justify-center`}><Minus className="w-4 h-4" /></button>
      <input aria-label={label} type="number" inputMode="numeric" min={min} max={max} step="1" value={draft[key]} onChange={event => setValue(key, event.target.value === '' ? '' : Number(event.target.value))} className={`${button} w-14 h-9 text-center text-sm font-bold tabular-nums`} />
      <button type="button" aria-label={`Увеличить: ${label}`} onClick={() => setValue(key, Math.min(max, (Number(draft[key]) || 0) + 1))} className={`${button} w-9 h-9 inline-flex items-center justify-center`}><Plus className="w-4 h-4" /></button>
    </div>
  );
  return (
    <div className="flex-1 flex flex-col text-slate-900 dark:text-slate-100">
      <header className="px-4 py-4 border-b border-slate-200 dark:border-slate-800">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 dark:text-slate-400"><ArrowLeft className="w-4 h-4" /> К дыхательному коктейлю</button>
        <h1 className="mt-3 text-xl font-extrabold">Свой ритм</h1><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Настройте комфортный цикл дыхания. Не задерживайте дыхание через силу; при дискомфорте остановитесь.</p>
      </header>
      <main className="px-4 py-4 flex flex-col gap-4">
        <section aria-label="Быстрые пресеты"><h2 className="text-xs uppercase font-bold tracking-wide text-slate-500">Быстрые ритмы</h2><div className="flex flex-wrap gap-2 mt-2">{presets.map(values => <button key={values.join('-')} type="button" onClick={() => setPattern(values)} className={`${button} px-3 py-2 text-sm font-bold`}>{values.join('·')}</button>)}</div></section>
        <section aria-label="Фазы дыхания" className="space-y-2"><h2 className="text-xs uppercase font-bold tracking-wide text-slate-500">Фазы, секунды</h2>{fields.map(({ key, label }) => <div key={key} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2"><span className="min-w-0 text-[13px] font-semibold leading-tight">{label}</span>{numberInput(key, 0, 120, `${label}, сек`)}</div>)}<p className="text-xs text-slate-500 dark:text-slate-400">Нулевые фазы пропускаются. Один круг: {formatBreathTime(cycle)}.</p></section>
        <section aria-label="Длительность"><h2 className="text-xs uppercase font-bold tracking-wide text-slate-500 mb-2">Длительность</h2><div className="flex rounded-2xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">{([['time', 'По времени (мин)'], ['rounds', 'По количеству кругов']] as const).map(([mode, label]) => <button key={mode} type="button" aria-pressed={draft.mode === mode} onClick={() => setDraft(prev => ({ ...prev, mode }))} className={`flex-1 min-w-0 rounded-xl px-2 py-2 text-xs font-bold ${draft.mode === mode ? 'bg-white dark:bg-slate-700 text-orange-600 dark:text-orange-300 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}>{label}</button>)}</div>
          <div className="flex flex-wrap gap-2 mt-3">{(draft.mode === 'time' ? [3, 5, 10, 15] : [5, 10, 15, 20]).map(value => <button key={value} type="button" aria-pressed={draft[draft.mode === 'time' ? 'minutes' : 'rounds'] === value} onClick={() => setValue(draft.mode === 'time' ? 'minutes' : 'rounds', value)} className={`${button} px-3 py-2 text-xs font-bold aria-pressed:border-orange-500 aria-pressed:text-orange-600`}>{value} {draft.mode === 'time' ? 'мин' : 'кр.'}</button>)}</div>
          <div className="flex items-center justify-between gap-2 mt-3"><span className="text-sm font-semibold">{draft.mode === 'time' ? 'Минуты' : 'Круги'}</span>{numberInput(draft.mode === 'time' ? 'minutes' : 'rounds', 1, draft.mode === 'time' ? 120 : 300, draft.mode === 'time' ? 'Минуты' : 'Круги')}</div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{valid ? draft.mode === 'time' ? `Примерно ${(config.minutes * 60 / cycle).toFixed(1)} кругов; последний может быть неполным.` : `Итоговое время: ${formatBreathTime(config.rounds * cycle)}.` : 'Укажите целые числа: фазы 0–120 с, минуты 1–120, круги 1–300. Хотя бы одна фаза должна быть больше нуля.'}</p>
        </section>
        <section aria-label="Сохранённые ритмы"><div className="flex items-center justify-between gap-2"><h2 className="text-xs uppercase font-bold tracking-wide text-slate-500">Мои пресеты</h2><button type="button" disabled={!valid} onClick={() => { if (!valid) return; const next = [config, ...saved.filter(item => JSON.stringify(item) !== JSON.stringify(config))].slice(0, 10); if (saveCustomBreathPresets(next)) { setSaved(next); setMessage('Пресет сохранён на устройстве'); } else setMessage('Не удалось сохранить пресет: хранилище недоступно.'); }} className={`${button} px-3 py-2 text-xs font-bold disabled:opacity-40`}>Сохранить</button></div>
          {saved.map((item, index) => <div key={`${JSON.stringify(item)}-${index}`} className="flex items-center gap-2 mt-2"><button type="button" onClick={() => { setDraft(item); setMessage(''); }} className={`${button} flex-1 text-left px-3 py-2 text-xs font-semibold`}>{[item.inhale, item.holdIn, item.exhale, item.holdOut].join('·')} — {item.mode === 'time' ? `${item.minutes} мин` : `${item.rounds} кругов`}</button><button type="button" aria-label={`Удалить пресет ${index + 1}`} onClick={() => { const next = saved.filter((_, i) => i !== index); if (saveCustomBreathPresets(next)) setSaved(next); else setMessage('Не удалось изменить пресеты: хранилище недоступно.'); }} className={`${button} p-2`}><Trash2 className="w-4 h-4" /></button></div>)}
          <p className="text-xs text-slate-500 mt-2" role="status">{message}</p>
        </section>
      </main>
      <footer className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><button type="button" disabled={!valid} onClick={() => onStart(config)} className="w-full rounded-2xl bg-orange-500 py-4 font-bold text-white disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Начать свой ритм</button></footer>
    </div>
  );
}
