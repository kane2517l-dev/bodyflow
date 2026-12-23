import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getBreathMusicBalanceLabel, type BreathMusicPreferences } from '../utils/music';
import { createBreathCueEngine, type BreathCueMode, type BreathCuePreferences, type BreathCuePreset, type CuePhase } from '../utils/breathCueAudio';

export interface BreathCueSettingsProps {
  value: BreathCuePreferences;
  onChange: (value: BreathCuePreferences) => void;
  stopPreviewSignal?: boolean;
  music?: { value: BreathMusicPreferences; onChange: (value: BreathMusicPreferences) => void };
}
const modes: [BreathCueMode, string][] = [['voice-sounds', 'Голос + звуки'], ['sounds', 'Только звуки'], ['voice', 'Только голос'], ['silent', 'Тишина']];
const presets: [BreathCuePreset, string][] = [['bowls', 'Чаши'], ['wave', 'Волна'], ['zen', 'Дзен-клик']];
const phases: [CuePhase, string][] = [['inhale', 'Вдох'], ['hold-in', 'Задержка вдох'], ['exhale', 'Выдох'], ['hold-out', 'Задержка выдох'], ['rest', 'Спокойный отдых']];
const control = 'min-h-11 rounded-xl border px-2 py-1 text-xs font-semibold leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 aria-pressed:border-orange-600 aria-pressed:bg-orange-100 aria-pressed:text-orange-950 dark:aria-pressed:bg-orange-500/20 dark:aria-pressed:text-orange-100 border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200';
export function BreathCueSettings({ value, onChange, stopPreviewSignal, music }: BreathCueSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const preview = useRef<ReturnType<typeof createBreathCueEngine> | null>(null);
  if (!preview.current) preview.current = createBreathCueEngine();
  useEffect(() => { const engine = preview.current; return () => engine?.close(); }, []);
  useEffect(() => { if (stopPreviewSignal) preview.current?.close(); }, [stopPreviewSignal]);
  return <section aria-label="Подсказки дыхания" className="rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/70">
    <button type="button" aria-expanded={isOpen} onClick={() => { if (isOpen) preview.current?.close(); setIsOpen(!isOpen); }} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
      <span className="min-w-0"><span className="block text-sm font-bold text-slate-900 dark:text-slate-100">Настроить подсказки</span><span className="block break-words text-xs leading-snug text-slate-600 dark:text-slate-300">{modes.find(([id]) => id === value.mode)?.[1]} · {presets.find(([id]) => id === value.preset)?.[1]} · Музыка {music?.value.enabled ? 'вкл' : 'выкл'}</span></span>
      <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-600 transition-transform dark:text-slate-300 ${isOpen ? 'rotate-180' : ''}`} />
    </button>
    {isOpen && <div className="space-y-2 px-3 pb-3">
    <div role="group" aria-label="Режим подсказок" className="grid grid-cols-2 gap-1.5">{modes.map(([mode, label]) => <button key={mode} type="button" aria-pressed={value.mode === mode} onClick={() => { preview.current?.stop(); onChange({ ...value, mode }); }} className={control}>{label}</button>)}</div>
    {music && <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800">
      <button type="button" role="switch" aria-checked={music.value.enabled} onClick={() => music.onChange({ ...music.value, enabled: !music.value.enabled })} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg text-left text-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:text-slate-100"><span>Фоновая музыка</span><span aria-hidden="true" className={`rounded-full px-2 py-1 text-xs ${music.value.enabled ? 'bg-orange-700 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100'}`}>{music.value.enabled ? 'Вкл' : 'Выкл'}</span></button>
      <p className="text-xs text-slate-600 dark:text-slate-300">{getBreathMusicBalanceLabel(value.mode)}{value.mode === 'silent' ? ' · тишина относится к подсказкам' : ''}</p>
      {music.value.enabled && <label className="mt-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">Громкость музыки · {Math.round(music.value.baseVolume * 100)}%<input type="range" aria-label="Громкость фоновой музыки" min="0" max="100" step="5" value={Math.round(music.value.baseVolume * 100)} onChange={event => music.onChange({ ...music.value, baseVolume: Number(event.target.value) / 100 })} className="mt-1 block h-10 w-full accent-orange-700" /></label>}
    </div>}
    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Звучание фаз</p>
    <div role="group" aria-label="Звуковой пресет" className="grid grid-cols-3 gap-1.5">{presets.map(([preset, label]) => <button key={preset} type="button" aria-pressed={value.preset === preset} onClick={() => { preview.current?.stop(); onChange({ ...value, preset }); }} className={control}>{label}</button>)}</div>
    <p className="text-xs text-slate-600 dark:text-slate-300">Проверить звуки: выберите фазу</p>
    <div role="group" aria-label="Проверить звуки" className="grid grid-cols-2 gap-1.5">{phases.map(([phase, label]) => <button key={phase} type="button" onClick={() => { preview.current?.unlock(); preview.current?.play(phase, value.preset); }} className={control}>{label}</button>)}</div>
    </div>}
  </section>;
}
