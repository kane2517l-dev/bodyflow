import { Flame, History, Settings, User } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';

interface HeaderProps {
  mode: WorkoutMode;
  streakDays: number;
  avatarUrl: string | null;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenAvatar: () => void;
}

export function Header({
  mode,
  streakDays,
  avatarUrl,
  onOpenHistory,
  onOpenSettings,
  onOpenAvatar,
}: HeaderProps) {
  const theme = MODE_THEMES[mode];

  return (
    <header className="sticky top-0 z-20 h-14 px-3.5 sm:px-4 bg-[#F8FAFC]/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 transition-colors">
      <div className="flex items-center whitespace-nowrap shrink-0">
        <span className="text-[19px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          Body
          <span
            className="transition-colors duration-200"
            style={{ color: theme.hex }}
          >
            Flow
          </span>
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className="flex items-center gap-1 px-1.5 h-9 rounded-xl text-slate-700 dark:text-slate-200"
          aria-label={`Серия дней: ${streakDays}`}
          title={`Серия: ${streakDays} дней`}
        >
          <Flame
            className={`w-[17px] h-[17px] transition-colors ${
              streakDays > 0
                ? 'text-orange-500 fill-orange-500'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            strokeWidth={2.1}
          />
          <span className="text-[13.5px] font-bold tabular-nums text-slate-800 dark:text-slate-100">
            {streakDays}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl text-[12.5px] sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-slate-50 dark:hover:bg-slate-700/80 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <History
            className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
            strokeWidth={2}
          />
          <span>История</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Настройки и тема"
          title="Настройки и тема"
          className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-slate-50 active:scale-[0.97] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Settings className="w-[17px] h-[17px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onOpenAvatar}
          aria-label={avatarUrl ? 'Изменить аватар' : 'Добавить аватар'}
          title={avatarUrl ? 'Изменить аватар' : 'Добавить аватар'}
          className="w-9 h-9 rounded-full overflow-hidden inline-flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.08)] hover:border-slate-300 dark:hover:border-slate-500 active:scale-[0.95] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
          style={avatarUrl ? { borderColor: theme.hex } : undefined}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Аватар пользователя"
              className="w-full h-full object-cover"
            />
          ) : (
            <User
              className="w-[17px] h-[17px] text-slate-500 dark:text-slate-400"
              strokeWidth={2.1}
            />
          )}
        </button>
      </div>
    </header>
  );
}
