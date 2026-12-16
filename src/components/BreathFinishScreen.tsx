import { useEffect } from 'react';
import { playBreathVoiceSequence, stopBreathVoice } from '../utils/breathVoiceAudio';
import { CheckCircle2, Clock, RefreshCw, Timer, Wind } from 'lucide-react';
import { formatBreathTime } from '../utils/breathwork';

export interface BreathSummary {
  totalPracticedSec: number;
  maxHoldSec: number;
  totalHoldSec: number;
  completedCircles: number;
}

interface BreathFinishScreenProps {
  summary: BreathSummary;
  isCustom?: boolean;
  isVoiceEnabled: boolean;
  onRepeat: () => void;
  onGoHome: () => void;
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex-1 min-w-0 bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 rounded-2xl px-3.5 py-3.5 flex flex-col items-center text-center gap-1">
      <span className="text-orange-500">{icon}</span>
      <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums leading-none mt-1">
        {value}
      </span>
      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-400 leading-snug">
        {label}
      </span>
    </div>
  );
}

export function BreathFinishScreen({
  summary,
  isCustom = false,
  isVoiceEnabled,
  onRepeat,
  onGoHome,
}: BreathFinishScreenProps) {
  useEffect(() => {
    if (!isVoiceEnabled) return;
    const generation = playBreathVoiceSequence(['practice-finish']);
    return () => stopBreathVoice(generation);
  }, [isVoiceEnabled]);

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-500" strokeWidth={2.2} />
        </div>

        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight mt-5">
          Практика завершена
        </h1>
        <p className="text-[13.5px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed mt-1.5 max-w-[280px]">
          {isCustom ? 'Вы завершили свой дыхательный ритм. Прислушайтесь к ощущениям.' : '«Дыхательный коктейль» пройден. Нервная система перезагружена — почувствуйте ясность и спокойствие.'}
        </p>

        <div className="w-full flex gap-2 mt-7">
          <SummaryCard
            icon={<Clock className="w-4.5 h-4.5 w-[18px] h-[18px]" strokeWidth={2.2} />}
            label="Время практики"
            value={formatBreathTime(summary.totalPracticedSec)}
          />
          <SummaryCard
            icon={<Timer className="w-[18px] h-[18px]" strokeWidth={2.2} />}
            label="Макс. задержка"
            value={`${summary.maxHoldSec} с`}
          />
          <SummaryCard
            icon={<Wind className="w-[18px] h-[18px]" strokeWidth={2.2} />}
            label="Кругов пройдено"
            value={String(summary.completedCircles)}
          />
        </div>

        <p className="text-[12px] font-medium text-slate-400 mt-4 tabular-nums">
          Суммарное время задержек дыхания: {formatBreathTime(summary.totalHoldSec)}
        </p>
      </main>

      <footer className="shrink-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onRepeat}
          className="w-full h-[52px] rounded-2xl bg-orange-500 hover:bg-orange-600 text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(249,115,22,0.25)] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
        >
          <RefreshCw className="w-[18px] h-[18px]" strokeWidth={2.3} />
          <span>Повторить</span>
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className="w-full h-[52px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:border dark:border-slate-700 text-[15px] font-bold active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          На главный экран
        </button>
      </footer>
    </div>
  );
}
