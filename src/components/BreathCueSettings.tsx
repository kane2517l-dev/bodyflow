import { useEffect, useRef } from 'react';
import { createBreathCueEngine, type BreathCueMode, type BreathCuePreferences, type BreathCuePreset, type CuePhase } from '../utils/breathCueAudio';

export interface BreathCueSettingsProps {
  value: BreathCuePreferences;
  onChange: (value: BreathCuePreferences) => void;
  stopPreviewSignal?: boolean;
}
const modes: [BreathCueMode, string][] = [['voice-sounds', 'Голос + звуки'], ['sounds', 'Только звуки'], ['voice', 'Только голос'], ['silent', 'Тишина']];
const presets: [BreathCuePreset, string][] = [['bowls', 'Чаши'], ['wave', 'Волна'], ['zen', 'Дзен-клик']];
const phases: [CuePhase, string][] = [['inhale', 'Вдох'], ['hold-in', 'Задержка вдох'], ['exhale', 'Выдох'], ['hold-out', 'Задержка выдох']];
const control = 'min-h-11 rounded-xl border px-2 py-1 text-xs font-semibold leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 aria-pressed:border-orange-600 aria-pressed:bg-orange-100 aria-pressed:text-orange-950 dark:aria-pressed:bg-orange-500/20 dark:aria-pressed:text-orange-100 border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200';
export function BreathCueSettings({ value, onChange, stopPreviewSignal }: BreathCueSettingsProps) {
  const preview = useRef<ReturnType<typeof createBreathCueEngine> | null>(null);
  if (!preview.current) preview.current = createBreathCueEngine();
  useEffect(() => { const engine = preview.current; return () => engine?.close(); }, []);
  useEffect(() => { if (stopPreviewSignal) preview.current?.close(); }, [stopPreviewSignal]);
  return <section aria-label="Подсказки дыхания" className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/70">
    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Подсказки дыхания</p>
    <div role="group" aria-label="Режим подсказок" className="grid grid-cols-2 gap-1.5">{modes.map(([mode, label]) => <button key={mode} type="button" aria-pressed={value.mode === mode} onClick={() => { preview.current?.stop(); onChange({ ...value, mode }); }} className={control}>{label}</button>)}</div>
    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Звучание фаз</p>
    <div role="group" aria-label="Звуковой пресет" className="grid grid-cols-3 gap-1.5">{presets.map(([preset, label]) => <button key={preset} type="button" aria-pressed={value.preset === preset} onClick={() => { preview.current?.stop(); onChange({ ...value, preset }); }} className={control}>{label}</button>)}</div>
    <p className="text-xs text-slate-600 dark:text-slate-300">Проверить звуки: выберите фазу</p>
    <div role="group" aria-label="Проверить звуки" className="grid grid-cols-2 gap-1.5">{phases.map(([phase, label]) => <button key={phase} type="button" onClick={() => { preview.current?.unlock(); preview.current?.play(phase, value.preset); }} className={control}>{label}</button>)}</div>
  </section>;
}
