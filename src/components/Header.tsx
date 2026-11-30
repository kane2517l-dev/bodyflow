import { Flame, History, Settings, Sparkles, User } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import { SilhouetteLevelNumber } from '../utils/silhouetteEvolution';

interface HeaderProps {
  mode: WorkoutMode;
  streakDays: number;
  avatarUrl: string | null;
  avatarLevel: SilhouetteLevelNumber;
  onOpenAvatarEvolution: () => void;
  onOpenHistory: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onOpenAvatar: () => void;
}

export function Header({
  mode,
  streakDays,
  avatarUrl,
  avatarLevel,
  onOpenAvatarEvolution,
  onOpenHistory,
  onOpenAchievements,
  onOpenSettings,
  onOpenAvatar,
}: HeaderProps) {
  const theme = MODE_THEMES[mode];
  const modeAccentText =
    mode === 'sos'
      ? 'var(--bf-sos-text)'
      : mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  return (
    <header className="sticky top-0 z-20 h-12 sm:h-14 px-3 sm:px-4 bg-[#F8FAFC]/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2.5 sm:gap-3 transition-colors">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[17px] sm:text-[18px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 leading-none">
          Body
          <span
            className="transition-colors duration-200"
            style={{ color: theme.hex }}
          >
            Flow
          </span>
        </span>

        <button
          type="button"
          onClick={onOpenAvatarEvolution}
          aria-label={`Мой аватар, уровень ${avatarLevel}`}
          className="inline-flex items-center justify-center gap-1 h-8 px-2 min-[420px]:px-2.5 rounded-xl text-[11.5px] min-[420px]:text-[12px] font-bold border shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:brightness-95 dark:hover:brightness-110 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          style={{
            backgroundColor: theme.hexSoftBg,
            borderColor: theme.hexLight,
            color: modeAccentText,
          }}
        >
          <Sparkles
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: theme.hex }}
            strokeWidth={2.3}
          />
          <span className="tabular-nums min-[380px]:hidden">
            Ур. {avatarLevel}
          </span>
          <span className="tabular-nums hidden min-[380px]:inline min-[420px]:hidden">
            Аватар • Ур. {avatarLevel}
          </span>
          <span className="tabular-nums hidden min-[420px]:inline">
            Мой аватар • Ур. {avatarLevel}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenAchievements}
          className="inline-flex items-center justify-center gap-1 px-1.5 h-8 sm:h-9 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-[0.96] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          aria-label={`Серия дней: ${streakDays}. Открыть достижения`}
          title={`Серия: ${streakDays} дней · Достижения`}
        >
          <Flame
            className={`w-[16px] h-[16px] transition-colors shrink-0 ${
              streakDays > 0
                ? 'text-orange-500 fill-orange-500'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            strokeWidth={2.1}
          />
          <span className="text-[12.5px] sm:text-[13px] font-bold tabular-nums leading-none text-slate-800 dark:text-slate-100">
            {streakDays}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          aria-label="История тренировок"
          title="История тренировок"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-slate-50 active:scale-[0.97] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <History className="w-[16px] h-[16px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Настройки и тема"
          title="Настройки и тема"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-slate-50 active:scale-[0.97] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Settings className="w-[16px] h-[16px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onOpenAvatar}
          aria-label={avatarUrl ? 'Изменить фото профиля' : 'Добавить фото профиля'}
          title={avatarUrl ? 'Изменить фото профиля' : 'Добавить фото профиля'}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden inline-flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.08)] hover:border-slate-300 dark:hover:border-slate-500 active:scale-[0.95] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
          style={avatarUrl ? { borderColor: theme.hex } : undefined}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Фото профиля"
              className="w-full h-full object-cover"
            />
          ) : (
            <User
              className="w-[16px] h-[16px] text-slate-500 dark:text-slate-400"
              strokeWidth={2.1}
            />
          )}
        </button>
      </div>
    </header>
  );
}
