import { Heart, ListChecks, Play, Trash2, Zap } from 'lucide-react';
import { MODE_THEMES } from '../types/workout';
import { FavoriteWorkout } from '../utils/storage';

interface FavoriteWorkoutsSectionProps {
  favorites: FavoriteWorkout[];
  onOpenFavorite: (favorite: FavoriteWorkout) => void;
  onDeleteFavorite: (favoriteId: string) => void;
}

function pluralizeExercises(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} упражнение`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} упражнения`;
  }
  return `${count} упражнений`;
}

export function FavoriteWorkoutsSection({
  favorites,
  onOpenFavorite,
  onDeleteFavorite,
}: FavoriteWorkoutsSectionProps) {
  if (favorites.length === 0) return null;

  return (
    <section aria-labelledby="my-workouts-heading" className="space-y-2.5 px-4">
      <div className="flex items-baseline justify-between">
        <h2
          id="my-workouts-heading"
          className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-1.5"
        >
          <Heart
            className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0"
            strokeWidth={2.2}
          />
          <span>Мои комплексы</span>
        </h2>
        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
          {favorites.length}
        </span>
      </div>

      <div className="space-y-2.5">
        {favorites.map((favorite) => {
          const theme = MODE_THEMES[favorite.mode];
          const accentStrong =
            favorite.mode === 'sos'
              ? '#EA580C'
              : favorite.mode === 'stretch'
                ? '#059669'
                : '#2563EB';
          const accentText =
            favorite.mode === 'sos'
              ? 'var(--bf-sos-text)'
              : favorite.mode === 'stretch'
                ? 'var(--bf-stretch-text)'
                : 'var(--bf-fitness-text)';

          return (
            <div
              key={favorite.id}
              className="bg-white dark:bg-slate-800/90 rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-slate-900 dark:text-slate-50 leading-snug truncate">
                  {favorite.title}
                </p>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <ListChecks
                      className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                      strokeWidth={2.1}
                    />
                    {pluralizeExercises(favorite.exerciseIds.length)}
                  </span>

                  <span
                    aria-hidden="true"
                    className="text-slate-300 dark:text-slate-600"
                  >
                    ·
                  </span>

                  <span
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{ color: accentText }}
                  >
                    <Zap className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                    {favorite.energyLevel === 'gentle' ? 'Мягкий' : 'Бодрый'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenFavorite(favorite)}
                  aria-label={`Запустить комплекс: ${favorite.title}`}
                  className="h-9 px-3 rounded-xl text-[12.5px] font-bold text-white inline-flex items-center gap-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.12)] active:scale-[0.96] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-800"
                  style={{ backgroundColor: accentStrong }}
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" strokeWidth={2} />
                  <span>Открыть</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteFavorite(favorite.id)}
                  aria-label={`Удалить из избранного: ${favorite.title}`}
                  title="Удалить из избранного"
                  className={`w-9 h-9 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:border-rose-200 dark:hover:border-rose-500/30 flex items-center justify-center active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass}`}
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2.1} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
