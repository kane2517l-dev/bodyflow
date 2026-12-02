import {
  Award,
  Check,
  ChevronRight,
  Compass,
  Flame,
  Lock,
  Moon,
  Sparkles,
  Sunrise,
  Trophy,
  Zap,
} from 'lucide-react';
import { WorkoutMode } from '../types/workout';
import {
  AchievementAccent,
  AchievementIconKey,
  AchievementStatus,
  formatAchievementUnlockDate,
} from '../utils/achievements';

const ACCENT_STYLES: Record<
  AchievementAccent,
  {
    iconBg: string;
    iconText: string;
    cardBorder: string;
    checkBg: string;
    barColor: string;
  }
> = {
  amber: {
    iconBg: 'bg-amber-100/90 dark:bg-amber-500/20',
    iconText: 'text-amber-600 dark:text-amber-400',
    cardBorder: 'border-amber-200/80 dark:border-amber-500/35',
    checkBg: 'bg-amber-500',
    barColor: '#F59E0B',
  },
  orange: {
    iconBg: 'bg-orange-100/90 dark:bg-orange-500/20',
    iconText: 'text-orange-600 dark:text-orange-400',
    cardBorder: 'border-orange-200/80 dark:border-orange-500/35',
    checkBg: 'bg-orange-500',
    barColor: '#EA580C',
  },
  emerald: {
    iconBg: 'bg-emerald-100/90 dark:bg-emerald-500/20',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    cardBorder: 'border-emerald-200/80 dark:border-emerald-500/35',
    checkBg: 'bg-emerald-500',
    barColor: '#10B981',
  },
  blue: {
    iconBg: 'bg-blue-100/90 dark:bg-blue-500/20',
    iconText: 'text-blue-600 dark:text-blue-400',
    cardBorder: 'border-blue-200/80 dark:border-blue-500/35',
    checkBg: 'bg-blue-500',
    barColor: '#2563EB',
  },
  violet: {
    iconBg: 'bg-violet-100/90 dark:bg-violet-500/20',
    iconText: 'text-violet-600 dark:text-violet-400',
    cardBorder: 'border-violet-200/80 dark:border-violet-500/35',
    checkBg: 'bg-violet-500',
    barColor: '#7C3AED',
  },
  teal: {
    iconBg: 'bg-teal-100/90 dark:bg-teal-500/20',
    iconText: 'text-teal-600 dark:text-teal-400',
    cardBorder: 'border-teal-200/80 dark:border-teal-500/35',
    checkBg: 'bg-teal-500',
    barColor: '#0D9488',
  },
};

export function AchievementGlyph({
  icon,
  className = 'w-5 h-5',
}: {
  icon: AchievementIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={2.1} />;
    case 'flame':
      return <Flame className={className} strokeWidth={2.1} />;
    case 'sunrise':
      return <Sunrise className={className} strokeWidth={2.1} />;
    case 'zap':
      return <Zap className={className} strokeWidth={2.1} />;
    case 'compass':
      return <Compass className={className} strokeWidth={2.1} />;
    case 'moon':
      return <Moon className={className} strokeWidth={2.1} />;
    case 'award':
      return <Award className={className} strokeWidth={2.1} />;
    case 'trophy':
      return <Trophy className={className} strokeWidth={2.1} />;
  }
}

export function getAchievementAccentStyle(accent: AchievementAccent) {
  return ACCENT_STYLES[accent];
}

function getModeAccentHex(mode: WorkoutMode): string {
  if (mode === 'sos') return '#EA580C';
  if (mode === 'stretch') return '#059669';
  return '#2563EB';
}

interface AchievementsSummaryBannerProps {
  achievements: AchievementStatus[];
  mode: WorkoutMode;
  onOpenAchievementsTab: () => void;
}

export function AchievementsSummaryBanner({
  achievements,
  mode,
  onOpenAchievementsTab,
}: AchievementsSummaryBannerProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;
  const percent =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const accentHex = getModeAccentHex(mode);

  const previewItems = [
    ...achievements.filter((a) => a.unlocked),
    ...achievements.filter((a) => !a.unlocked),
  ].slice(0, 3);

  return (
    <button
      type="button"
      onClick={onOpenAchievementsTab}
      className="w-full mb-4 shrink-0 text-left bg-[#F8FAFC] dark:bg-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-800 rounded-2xl p-3.5 border border-slate-200/75 dark:border-slate-700/75 transition-colors active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-100/90 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold text-slate-900 dark:text-slate-50 leading-tight whitespace-nowrap">
              Достижения
            </p>
            <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              Открыто {unlockedCount} из {totalCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center -space-x-1.5" aria-hidden="true">
            {previewItems.map((item) => {
              const style = ACCENT_STYLES[item.accent];
              return (
                <span
                  key={item.id}
                  className={`w-7 h-7 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center ${
                    item.unlocked
                      ? `${style.iconBg} ${style.iconText}`
                      : 'bg-slate-200/80 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <AchievementGlyph icon={item.icon} className="w-3.5 h-3.5" />
                </span>
              );
            })}
          </div>
          <ChevronRight
            className="w-4 h-4 text-slate-400 dark:text-slate-500"
            strokeWidth={2.2}
          />
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-700/80 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${percent}%`,
            backgroundColor: accentHex,
          }}
        />
      </div>
    </button>
  );
}

interface AchievementsGridProps {
  achievements: AchievementStatus[];
  mode: WorkoutMode;
}

export function AchievementsGrid({
  achievements,
  mode,
}: AchievementsGridProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;
  const overallPercent =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const accentHex = getModeAccentHex(mode);

  const summarySubtitle =
    unlockedCount === 0
      ? 'Завершите первый комплекс, чтобы открыть стартовую награду'
      : unlockedCount === totalCount
        ? 'Собраны все достижения — невероятная регулярность!'
        : 'Продолжайте в том же темпе, чтобы собрать все награды';

  return (
    <div className="overflow-y-auto space-y-3.5 pb-2 flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/75 dark:border-slate-700/75">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <Trophy
              className="w-4 h-4 text-amber-500 shrink-0"
              strokeWidth={2.2}
            />
            <span className="text-[13.5px] font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              Открыто {unlockedCount} из {totalCount}
            </span>
          </div>
          <span
            className="text-[12.5px] font-extrabold tabular-nums"
            style={{ color: accentHex }}
          >
            {overallPercent}%
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-200/85 dark:bg-slate-700/80 overflow-hidden mb-2">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${overallPercent}%`,
              backgroundColor: accentHex,
            }}
          />
        </div>

        <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug">
          {summarySubtitle}
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2.5" aria-label="Список достижений">
        {achievements.map((item) => {
          const style = ACCENT_STYLES[item.accent];

          return (
            <li
              key={item.id}
              className={`rounded-2xl p-3.5 border flex flex-col justify-between transition-colors ${
                item.unlocked
                  ? `bg-white dark:bg-slate-800/95 ${style.cardBorder} shadow-[0_2px_10px_rgba(15,23,42,0.04)]`
                  : 'bg-[#F8FAFC] dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      item.unlocked
                        ? `${style.iconBg} ${style.iconText}`
                        : 'bg-slate-200/75 dark:bg-slate-700/75 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <AchievementGlyph icon={item.icon} className="w-5 h-5" />
                  </span>

                  {item.unlocked ? (
                    <span
                      className={`w-5 h-5 rounded-full ${style.checkBg} text-white flex items-center justify-center shrink-0`}
                      aria-label="Достижение получено"
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  ) : (
                    <span
                      className="w-5 h-5 rounded-full bg-slate-200/75 dark:bg-slate-700/75 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0"
                      aria-label="Достижение ещё не получено"
                    >
                      <Lock className="w-2.5 h-2.5" strokeWidth={2.4} />
                    </span>
                  )}
                </div>

                <h3
                  className={`text-[13.5px] font-extrabold leading-snug mb-1 ${
                    item.unlocked
                      ? 'text-slate-900 dark:text-slate-50'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.title}
                </h3>

                <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug">
                  {item.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/65">
                {item.unlocked ? (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    Открыто · {formatAchievementUnlockDate(item.unlockedAtISO)}
                  </p>
                ) : (
                  <div>
                    <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1 tabular-nums">
                      <span>Прогресс</span>
                      <span>{item.progressLabel}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-700/75 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.progressPercent}%`,
                          backgroundColor: style.barColor,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
