import { useEffect, useState } from 'react';
import { CircleHelp, Flame, Settings, User } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import {
  AvatarGender,
  SilhouetteLevelNumber,
  getSilhouetteImageUrl,
} from '../utils/silhouetteEvolution';
import { getUserInitials } from '../utils/avatar';

interface HeaderProps {
  mode: WorkoutMode;
  streakDays: number;
  userPhoto: string | null;
  userName: string;
  avatarGender: AvatarGender;
  avatarLevel: SilhouetteLevelNumber;
  avatarProgressPercent: number;
  onOpenProfile: () => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

const RING_RADIUS = 18.25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function Header({
  mode,
  streakDays,
  userPhoto,
  userName,
  avatarGender,
  avatarLevel,
  avatarProgressPercent,
  onOpenProfile,
  onOpenProgress,
  onOpenSettings,
  onOpenHelp,
}: HeaderProps) {
  const theme = MODE_THEMES[mode];
  const avatar3dUrl = getSilhouetteImageUrl(avatarGender, avatarLevel);
  const [errored3dUrl, setErrored3dUrl] = useState<string | null>(null);

  useEffect(() => {
    setErrored3dUrl(null);
  }, [avatar3dUrl]);

  const userInitials = getUserInitials(userName);
  const clampedProgress = Math.max(0, Math.min(100, avatarProgressPercent));
  const strokeDashoffset =
    RING_CIRCUMFERENCE * (1 - clampedProgress / 100);
  const has3dError = errored3dUrl === avatar3dUrl;
  const hasActiveStreak = streakDays > 0;

  return (
    <header className="sticky top-0 z-30 h-[56px] sm:h-[58px] px-2.5 sm:px-4 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 transition-colors">
      <div className="flex items-center min-w-0">
        <span className="text-[18px] sm:text-[19px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 leading-none">
          Body
          <span
            className="transition-colors duration-200"
            style={{ color: theme.hex }}
          >
            Flow
          </span>
        </span>
      </div>

      <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenProgress}
          className={`min-h-11 max-w-[76px] px-2 sm:px-3 rounded-full flex items-center gap-1.5 text-sm font-semibold transition-all active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
            hasActiveStreak
              ? 'bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/35 text-orange-600 dark:text-orange-400 shadow-sm hover:bg-orange-100/75 dark:hover:bg-orange-500/20'
              : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700/80'
          }`}
          aria-label={`Мой прогресс. Серия дней: ${streakDays}`}
          title={`Мой прогресс · Серия: ${streakDays}`}
        >
          <Flame
            className={`w-[16px] h-[16px] transition-colors shrink-0 ${
              hasActiveStreak
                ? 'text-orange-500 fill-orange-500'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            strokeWidth={2.2}
          />
          <span className="tabular-nums leading-none truncate">{streakDays}</span>
        </button>

        {/* Unified Smart Profile Circle with Level Progress Ring */}
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label={`Мой профиль, уровень ${avatarLevel}`}
          title={
            userName.trim()
              ? `${userName.trim()} · Уровень ${avatarLevel}`
              : `Мой профиль · Уровень ${avatarLevel}`
          }
          className="relative w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
        >
          {/* Thin SVG Progress Ring */}
          <svg
            viewBox="0 0 40 40"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          >
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="2.25"
              className="stroke-[#E2E8F0] dark:stroke-slate-700"
            />
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              fill="none"
              stroke="#F97316"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>

          {/* Inner Circular Portrait: 1) User Photo -> 2) Initials -> 3) 3D Avatar Portrait Crop */}
          <span className="w-[33px] h-[33px] rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-b from-white via-[#FFFDFB] to-[#FFF7ED] dark:bg-slate-800 border border-white dark:border-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)]">
            {userPhoto ? (
              <img
                src={userPhoto}
                alt="Фото профиля"
                className="w-full h-full object-cover"
              />
            ) : userInitials ? (
              <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 text-orange-700 font-semibold text-xs leading-none select-none">
                {userInitials}
              </span>
            ) : !has3dError ? (
              <img
                src={avatar3dUrl}
                alt="3D-аватар"
                onError={() => setErrored3dUrl(avatar3dUrl)}
                className="w-full h-full object-cover object-top scale-[1.75] translate-y-3 select-none"
              />
            ) : (
              <User
                className="w-4 h-4 text-orange-500"
                strokeWidth={2.1}
              />
            )}
          </span>

          {/* Bottom Level Mini-Badge */}
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#F97316] text-white shadow-sm whitespace-nowrap leading-none tabular-nums">
            Ур. {avatarLevel}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Как пользоваться приложением"
          title="Как пользоваться"
          className="w-11 h-11 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-transform active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <CircleHelp className="w-[18px] h-[18px]" aria-hidden="true" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Настройки и тема"
          title="Настройки и тема"
          className="w-11 h-11 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-slate-50 transition-transform active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Settings className="w-[17px] h-[17px]" strokeWidth={2} />
        </button>
      </div>
    </header>
  );
}
