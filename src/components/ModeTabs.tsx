import { Activity, Dumbbell, Sparkles, Wind } from 'lucide-react';
import { motion } from 'motion/react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';

export type AppTab = WorkoutMode | 'breath';

interface ModeTabsProps {
  mode: AppTab;
  onChange: (mode: AppTab) => void;
}

const MODE_ORDER: AppTab[] = ['sos', 'stretch', 'fitness', 'breath'];

export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Режим тренировки"
      className="w-full bg-slate-200/75 dark:bg-slate-800/90 p-0.5 sm:p-1 rounded-2xl flex items-center gap-1 overflow-hidden transition-colors"
    >
      {MODE_ORDER.map((modeId) => {
        const isBreath = modeId === 'breath';
        const item = isBreath ? undefined : MODE_THEMES[modeId as WorkoutMode];
        const isActive = mode === modeId;
        const activeTextVar =
          modeId === 'sos'
            ? 'var(--bf-sos-text)'
            : modeId === 'stretch'
              ? 'var(--bf-stretch-text)'
              : 'var(--bf-fitness-text)';
        const tabLabel = modeId === 'sos' ? 'Зажим (SOS)' : isBreath ? 'Дыхание' : item?.label ?? '';

        return (
          <button
            key={modeId}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(modeId)}
            className={`relative flex-1 min-w-0 min-h-[34px] sm:min-h-[40px] px-1.5 sm:px-2.5 rounded-xl text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-1 sm:gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${isBreath ? 'focus-visible:ring-orange-400' : item?.ringClass ?? ''} ${
              isActive
                ? 'text-slate-900 dark:text-slate-50'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="activeModeTab"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-[0_1px_4px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_6px_rgba(0,0,0,0.35)] border border-transparent dark:border-slate-700/70"
              />
            )}

            <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5 min-w-0">
              {modeId === 'sos' && item && (
                <Activity
                  className="w-3.5 h-3.5 shrink-0 transition-colors"
                  style={{ color: isActive ? item.hex : 'currentColor' }}
                  strokeWidth={2.4}
                />
              )}
              {modeId === 'stretch' && item && (
                <Sparkles
                  className="w-3.5 h-3.5 shrink-0 transition-colors"
                  style={{ color: isActive ? item.hex : 'currentColor' }}
                  strokeWidth={2.2}
                />
              )}
              {modeId === 'fitness' && item && (
                <Dumbbell
                  className="w-3.5 h-3.5 shrink-0 transition-colors"
                  style={{ color: isActive ? item.hex : 'currentColor' }}
                  strokeWidth={2.2}
                />
              )}
              {isBreath && (
                <Wind
                  className="w-3.5 h-3.5 shrink-0 transition-colors"
                  style={{ color: isActive ? '#F97316' : 'currentColor' }}
                  strokeWidth={2.2}
                />
              )}
              <span
                style={{
                  color: isActive && !isBreath ? activeTextVar : undefined,
                }}
              >
                {tabLabel}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
