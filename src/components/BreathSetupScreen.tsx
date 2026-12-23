import { useCallback, useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, Wind, Timer, PlayCircle } from 'lucide-react';
import { BreathCueSettings, type BreathCueSettingsProps } from './BreathCueSettings';
import { BreathAuthorVideo } from './BreathAuthorVideo';
import { BreathStageIllustration } from './BreathStageIllustration';
import {
  BREATH_PRESETS,
  BreathPresetId,
  buildBreathStages,
  formatBreathTime,
  getSessionTotalSec,
  getStageTotalSec,
} from '../utils/breathwork';

interface BreathSetupScreenProps {
  presetId: BreathPresetId;
  isVoiceEnabled: boolean;
  isSoundEnabled: boolean;
  isVibrationEnabled: boolean;
  onChangePreset: (id: BreathPresetId) => void;
  onChangeVoice: (enabled: boolean) => void;
  onChangeSound: (enabled: boolean) => void;
  onChangeVibration: (enabled: boolean) => void;
  onStart: () => void;
  onCustomRhythm?: () => void;
  cueSettings?: BreathCueSettingsProps;
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 bg-white dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/70 rounded-2xl px-3.5 py-3 text-left active:scale-[0.99] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <span className="min-w-0">
        <span className="block text-[13.5px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
          {label}
        </span>
        <span className="block text-[11.5px] font-medium text-slate-400 dark:text-slate-400 leading-snug mt-0.5">
          {description}
        </span>
      </span>
      <span
        className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
          checked ? 'bg-orange-500' : 'bg-slate-200 dark:bg-slate-600'
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export function BreathSetupScreen({
  presetId,
  isVoiceEnabled,
  isSoundEnabled,
  isVibrationEnabled,
  onChangePreset,
  onChangeVoice,
  onChangeSound,
  onChangeVibration,
  onStart,
  onCustomRhythm,
  cueSettings,
}: BreathSetupScreenProps) {
  const [isAuthorVideoOpen, setIsAuthorVideoOpen] = useState(false);
  const closeAuthorVideo = useCallback(() => setIsAuthorVideoOpen(false), []);
  const [isPlanExpanded, setIsPlanExpanded] = useState(false);
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const stages = buildBreathStages(presetId);
  const totalSec = getSessionTotalSec(stages);

  return (
    <div className="flex-1 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 px-4 pt-5 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20 flex items-center justify-center shrink-0">
            <Wind className="w-5 h-5 text-orange-500" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Дыхательный коктейль
            </h1>
            <p className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
              Перезагрузка нервной системы, энергия и ясность ума
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-3 px-4 pt-4 pb-4">
        <section aria-label="Формат времени">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Формат времени
          </p>
          <div className="grid grid-cols-2 gap-2">
            {BREATH_PRESETS.map((preset) => {
              const isActive = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onChangePreset(preset.id)}
                  className={`min-h-[44px] px-3 rounded-full border text-[13px] font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                    isActive
                      ? 'bg-orange-500 dark:bg-[#F97316] border-orange-500 dark:border-[#F97316] text-white shadow-[0_4px_14px_rgba(249,115,22,0.28)]'
                      : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-200 hover:border-slate-300 dark:hover:bg-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setIsAuthorVideoOpen(true)}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-left text-sm font-semibold leading-snug text-orange-900 shadow-sm hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-100 dark:hover:bg-orange-500/20"
          >
            <PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Вступление от автора</span>
          </button>
          {onCustomRhythm && (
            <button
              type="button"
              onClick={onCustomRhythm}
              className="self-start inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2 text-sm font-semibold text-stone-800 shadow-sm transition-all hover:bg-amber-100/80 active:scale-[0.99] dark:border-slate-700/80 dark:bg-slate-800/75 dark:text-amber-100/90 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <Timer className="w-4 h-4" aria-hidden="true" />
              Свой ритм
            </button>
          )}
        </div>

        <section aria-label="Настройки практики" className="flex flex-col gap-2">
          {cueSettings ? <BreathCueSettings {...cueSettings} /> : <>
          <ToggleRow label="Голосовой гид" description="Голосовые команды во время практики" checked={isVoiceEnabled} onChange={onChangeVoice} />
          <ToggleRow
            label="Звуковые подсказки"
            description="Поющая чаша и ритм"
            checked={isSoundEnabled}
            onChange={onChangeSound}
          />
          </>}
          <ToggleRow
            label="Виброотклик"
            description="Лёгкая вибрация при смене фаз"
            checked={isVibrationEnabled}
            onChange={onChangeVibration}
          />
        </section>

        <section className="bg-white dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/70 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPlanExpanded((prev) => !prev)}
            aria-expanded={isPlanExpanded}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
          >
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold text-slate-900 dark:text-slate-100">
                План практики · {formatBreathTime(totalSec)}
              </span>
              <span className="block text-[11.5px] font-medium text-slate-400 dark:text-slate-400 mt-0.5">
                6 этапов · нажмите, чтобы раскрыть
              </span>
            </span>
            {isPlanExpanded ? (
              <ChevronUp className="w-4.5 h-4.5 w-[18px] h-[18px] text-slate-400 shrink-0" strokeWidth={2.2} />
            ) : (
              <ChevronDown className="w-[18px] h-[18px] text-slate-400 shrink-0" strokeWidth={2.2} />
            )}
          </button>

          {isPlanExpanded && (
            <ol className="px-3.5 pb-3.5 flex flex-col divide-y divide-slate-100 dark:divide-slate-700/70">
              {stages.map((stage) => {
                const isStageOpen = expandedStage === stage.kind;
                return (
                  <li key={stage.kind} className="py-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedStage(isStageOpen ? null : stage.kind)
                      }
                      aria-expanded={isStageOpen}
                      className="w-full flex items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug">
                          {stage.number}. {stage.title}
                        </p>
                        <p className="text-[11.5px] font-medium text-slate-400 dark:text-slate-400 leading-snug mt-0.5">
                          {stage.planSummary}
                        </p>
                      </div>
                      <span className="flex items-center gap-1.5 shrink-0 mt-0.5">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatBreathTime(getStageTotalSec(stage))}
                        </span>
                        {isStageOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" strokeWidth={2.2} />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" strokeWidth={2.2} />
                        )}
                      </span>
                    </button>

                    {isStageOpen && (
                      <div className="mt-2 rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/70 px-3 py-2.5">
                        <p className="text-[11.5px] font-semibold text-orange-600 dark:text-orange-400 leading-snug">
                          {stage.essence}
                        </p>
                        <p className="text-[12px] font-medium text-slate-600 dark:text-slate-400 leading-relaxed mt-1.5">
                          {stage.technique}
                        </p>
                        <BreathStageIllustration stage={stage} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="flex items-start gap-2.5 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 rounded-2xl px-3.5 py-3">
          <ShieldCheck className="w-4.5 h-4.5 w-[18px] h-[18px] text-amber-600 shrink-0 mt-0.5" strokeWidth={2.2} />
          <p className="text-[12px] font-medium text-amber-900 dark:text-amber-200 leading-relaxed">
            <span className="font-bold">Техника и безопасность.</span> Не делайте
            задержки дыхания на полный желудок, при беременности и гипертонии.
            При головокружении сразу переходите к спокойному дыханию.
          </p>
        </div>

      </main>
      <footer className="sticky bottom-0 z-20 border-t border-slate-200/80 bg-white/95 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
        <button type="button" onClick={onStart} className="w-full min-h-14 rounded-2xl bg-orange-500 text-[16px] font-extrabold text-white shadow-[0_8px_24px_rgba(249,115,22,0.32)] transition-all hover:bg-orange-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900">Начать практику</button>
      </footer>
      {isAuthorVideoOpen && <BreathAuthorVideo onClose={closeAuthorVideo} />}
    </div>
  );
}
