import { Activity, Dumbbell, Sparkles, Wind } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';

export type AppTab = WorkoutMode | 'breath';

interface ModeTabsProps {
  mode: AppTab;
  onChange: (mode: AppTab) => void;
}

const MODE_ORDER: AppTab[] = ['sos', 'stretch', 'fitness', 'breath'];

const TAB_META: Record<
  AppTab,
  { label: string; Icon: typeof Activity }
> = {
  sos: { label: 'Зажим (SOS)', Icon: Activity },
  stretch: { label: 'Растяжка', Icon: Sparkles },
  fitness: { label: 'Фитнес', Icon: Dumbbell },
  breath: { label: 'Дыхание', Icon: Wind },
};

export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  return (
    <div
      data-tour="modes"
      role="tablist"
      aria-label="Режим тренировки"
      className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60"
    >
      {MODE_ORDER.map((modeId) => {
        const { label, Icon } = TAB_META[modeId];
        const isBreath = modeId === 'breath';
        const isActive = mode === modeId;

        return (
          <button
            key={modeId}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => { if (modeId !== 'breath' || modeId !== mode) onChange(modeId); }}
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold leading-tight text-center transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
              isActive
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-900/5 dark:ring-white/10'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F97316]' : ''}`}
              strokeWidth={2.2}
            />
            <span className="w-full break-words px-0.5">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
