import { RefObject } from 'react';
import { ChevronRight, Clock, Flame, Monitor, Zap } from 'lucide-react';
import { MODE_THEMES, QUICK_SCENARIOS, QuickScenario } from '../types/workout';

interface QuickScenariosProps {
  activeScenarioId: string | null;
  onSelectScenario: (scenario: QuickScenario) => void;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

export function QuickScenarios({
  activeScenarioId,
  onSelectScenario,
  headingRef,
}: QuickScenariosProps) {
  const renderIcon = (id: string, color: string) => {
    switch (id) {
      case 'office-neck':
        return <Monitor className="w-[18px] h-[18px]" style={{ color }} strokeWidth={2.1} />;
      case 'tired-lower-back':
        return <Flame className="w-[18px] h-[18px]" style={{ color }} strokeWidth={2.1} />;
      default:
        return <Zap className="w-[18px] h-[18px]" style={{ color }} strokeWidth={2.1} />;
    }
  };

  return (
    <section aria-labelledby="quick-scenarios-heading" className="space-y-2.5">
      <div className="flex items-baseline justify-between px-4">
        <h2
          ref={headingRef}
          id="quick-scenarios-heading"
          className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-50"
        >
          Быстрые сценарии
        </h2>
        <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
          В один тап
        </span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4 pb-1 snap-x snap-mandatory">
        {QUICK_SCENARIOS.map((scenario) => {
          const scenarioTheme = MODE_THEMES[scenario.mode];
          const isSelected = activeScenarioId === scenario.id;

          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelectScenario(scenario)}
              className={`snap-start shrink-0 w-[212px] text-left bg-white dark:bg-slate-800/90 rounded-2xl p-3.5 border transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 ${scenarioTheme.ringClass} ${
                isSelected
                  ? 'shadow-[0_4px_14px_rgba(15,23,42,0.08)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.35)]'
                  : 'border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:border-slate-300 dark:hover:border-slate-600'
              }`}
              style={{
                borderColor: isSelected ? scenarioTheme.hex : undefined,
              }}
            >
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: scenarioTheme.hexSoftBg }}
                >
                  {renderIcon(scenario.id, scenarioTheme.hex)}
                </div>

                <ChevronRight
                  className="w-4 h-4 text-slate-300 dark:text-slate-600 mt-1 shrink-0"
                  strokeWidth={2.2}
                />
              </div>

              <div className="text-[14px] font-bold text-slate-900 dark:text-slate-50 leading-snug mb-1">
                {scenario.title} ({scenario.durationMinutes} мин)
              </div>

              <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 font-medium">
                <Clock
                  className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0"
                  strokeWidth={2.2}
                />
                <span className="tabular-nums">{scenario.durationMinutes} мин</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="truncate">{scenarioTheme.shortLabel}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
