import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock, Flame, History, Trophy, X } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import { AchievementStatus } from '../utils/achievements';
import {
  SavedWorkoutRecord,
  formatHistoryDate,
  getFeelingOption,
  groupWorkoutsByWeek,
  pluralizeDays,
} from '../utils/storage';
import {
  AchievementsGrid,
  AchievementsSummaryBanner,
} from './AchievementsView';

export type HistorySheetTab = 'history' | 'achievements';

interface HistorySheetProps {
  isOpen: boolean;
  mode: WorkoutMode;
  streakDays: number;
  records: SavedWorkoutRecord[];
  achievements: AchievementStatus[];
  initialTab?: HistorySheetTab;
  onClose: () => void;
}

function pluralizeSessions(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} тренировка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} тренировки`;
  }
  return `${count} тренировок`;
}

export function HistorySheet({
  isOpen,
  mode,
  streakDays,
  records,
  achievements,
  initialTab = 'history',
  onClose,
}: HistorySheetProps) {
  const [activeTab, setActiveTab] = useState<HistorySheetTab>(initialTab);
  const weeklyGroups = useMemo(() => groupWorkoutsByWeek(records), [records]);
  const unlockedCount = useMemo(
    () => achievements.filter((item) => item.unlocked).length,
    [achievements]
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-700/80 rounded-t-[28px] shadow-[0_-8px_32px_rgba(15,23,42,0.14)] px-5 pt-3 pb-safe max-h-[85dvh] flex flex-col"
          >
            <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 shrink-0" />

            <div className="flex items-center justify-between gap-2 mb-3.5 shrink-0">
              <div className="min-w-0">
                <h2
                  id="history-sheet-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug"
                >
                  {activeTab === 'history'
                    ? 'История тренировок'
                    : 'Мои достижения'}
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeTab === 'history'
                    ? 'Все завершённые комплексы и самочувствие'
                    : 'Награды за регулярность и заботу о теле'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть историю"
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Segmented Tab Switcher: Тренировки / Достижения */}
            <div
              role="tablist"
              aria-label="Разделы истории"
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 mb-4 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'history'}
                onClick={() => setActiveTab('history')}
                className={`h-9 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  activeTab === 'history'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>Тренировки</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'achievements'}
                onClick={() => setActiveTab('achievements')}
                className={`h-9 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  activeTab === 'achievements'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Trophy
                  className={`w-3.5 h-3.5 shrink-0 ${
                    unlockedCount > 0
                      ? 'text-amber-500'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                  strokeWidth={2.2}
                />
                <span>Достижения</span>
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                  {unlockedCount}/{achievements.length}
                </span>
              </button>
            </div>

            {activeTab === 'achievements' ? (
              <AchievementsGrid achievements={achievements} mode={mode} />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-3 shrink-0">
                  <div className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-700/75">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      <Flame
                        className={`w-3.5 h-3.5 ${
                          streakDays > 0
                            ? 'text-orange-500 fill-orange-500'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                        strokeWidth={2.2}
                      />
                      <span>Серия подряд</span>
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                      {streakDays}{' '}
                      <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                        {pluralizeDays(streakDays)}
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-700/75">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      <Calendar
                        className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500"
                        strokeWidth={2.2}
                      />
                      <span>Выполнено</span>
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                      {records.length}{' '}
                      <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                        компл.
                      </span>
                    </div>
                  </div>
                </div>

                <AchievementsSummaryBanner
                  achievements={achievements}
                  mode={mode}
                  onOpenAchievementsTab={() => setActiveTab('achievements')}
                />

                {records.length === 0 ? (
                  <div className="py-7 px-4 text-center rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-dashed border-slate-200 dark:border-slate-700 mb-5">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                      Здесь появится ваша история
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[260px] mx-auto">
                      Завершите первый комплекс и отметьте ощущения — тренировка
                      автоматически сохранится здесь.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-y-auto space-y-4 mb-5 pr-0.5 flex-1">
                    {weeklyGroups.map((group) => (
                      <section
                        key={group.weekKey}
                        aria-label={group.label}
                        className="space-y-2"
                      >
                        <div className="flex items-baseline justify-between gap-2 px-0.5">
                          <h3 className="text-[13px] font-extrabold text-slate-800 dark:text-slate-200 tracking-tight">
                            {group.label}
                          </h3>
                          <span className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
                            {pluralizeSessions(group.records.length)} ·{' '}
                            {group.totalMinutes} мин
                          </span>
                        </div>

                        <ul className="space-y-2.5">
                          {group.records.map((entry) => {
                            const entryTheme = MODE_THEMES[entry.mode];
                            const feeling = getFeelingOption(entry.feeling);
                            const modeColor =
                              entry.mode === 'sos'
                                ? 'var(--bf-sos-text)'
                                : entry.mode === 'stretch'
                                  ? 'var(--bf-stretch-text)'
                                  : 'var(--bf-fitness-text)';

                            return (
                              <li
                                key={entry.id}
                                className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/75 dark:border-slate-700/75"
                              >
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <div className="min-w-0">
                                    <p className="text-[14px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug truncate">
                                      {entry.zoneName}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                                      <span style={{ color: modeColor }}>
                                        {entryTheme.shortLabel}
                                      </span>
                                      <span
                                        aria-hidden="true"
                                        className="text-slate-300 dark:text-slate-600"
                                      >
                                        ·
                                      </span>
                                      <span className="inline-flex items-center gap-1 tabular-nums">
                                        <Clock
                                          className="w-3 h-3 text-slate-400 dark:text-slate-500"
                                          strokeWidth={2.2}
                                        />
                                        {entry.durationMinutes} мин
                                      </span>
                                    </div>
                                  </div>

                                  <span className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums shrink-0 mt-0.5">
                                    {formatHistoryDate(entry.dateISO)}
                                  </span>
                                </div>

                                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/70 flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200">
                                  <span
                                    role="img"
                                    aria-hidden="true"
                                    className="text-base leading-none"
                                  >
                                    {feeling.emoji}
                                  </span>
                                  <span>{feeling.label}</span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    ))}
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-2xl text-sm font-bold text-white transition-transform active:scale-[0.98] shrink-0"
              style={{
                backgroundColor:
                  mode === 'sos'
                    ? '#EA580C'
                    : mode === 'stretch'
                      ? '#059669'
                      : '#2563EB',
              }}
            >
              {records.length === 0 && activeTab === 'history'
                ? 'Выбрать зону на карте'
                : 'Закрыть'}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
