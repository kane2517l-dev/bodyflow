import { AnimatePresence, motion } from 'motion/react';
import { Check, Monitor, Moon, Sun, X } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import { ResolvedTheme, ThemePreference } from '../utils/theme';

interface SettingsSheetProps {
  isOpen: boolean;
  mode: WorkoutMode;
  preference: ThemePreference;
  systemTheme: ResolvedTheme;
  onChangePreference: (next: ThemePreference) => void;
  onClose: () => void;
}

const THEME_OPTIONS: {
  id: ThemePreference;
  title: string;
  description: string;
}[] = [
  {
    id: 'light',
    title: 'Светлая',
    description: 'Чистый светлый интерфейс для дневных тренировок',
  },
  {
    id: 'dark',
    title: 'Тёмная',
    description: 'Мягкая тёмная палитра для комфорта глаз вечером',
  },
  {
    id: 'system',
    title: 'Системная',
    description: 'Автоматически следует настройкам вашего устройства',
  },
];

export function SettingsSheet({
  isOpen,
  mode,
  preference,
  systemTheme,
  onChangePreference,
  onClose,
}: SettingsSheetProps) {
  const theme = MODE_THEMES[mode];
  const accentStrong =
    mode === 'sos' ? '#EA580C' : mode === 'stretch' ? '#059669' : '#2563EB';
  const accentTextVar =
    mode === 'sos'
      ? 'var(--bf-sos-text)'
      : mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';
  const accentSoftVar =
    mode === 'sos'
      ? 'var(--bf-sos-soft)'
      : mode === 'stretch'
        ? 'var(--bf-stretch-soft)'
        : 'var(--bf-fitness-soft)';

  const renderIcon = (id: ThemePreference, isActive: boolean) => {
    const style = isActive ? { color: accentTextVar } : undefined;
    const className = `w-[18px] h-[18px] shrink-0 ${
      isActive ? '' : 'text-slate-500 dark:text-slate-400'
    }`;

    if (id === 'light') return <Sun className={className} style={style} strokeWidth={2.2} />;
    if (id === 'dark') return <Moon className={className} style={style} strokeWidth={2.2} />;
    return <Monitor className={className} style={style} strokeWidth={2.2} />;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) {
                onClose();
              }
            }}
            className="relative z-10 w-full max-w-md bg-[var(--bf-surface)] dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-700/80 rounded-t-[28px] shadow-[0_-10px_36px_rgba(15,23,42,0.18)] px-5 pt-3 pb-safe"
          >
            <div
              className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 cursor-grab active:cursor-grabbing"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between mb-5">
              <div>
                <h2
                  id="settings-sheet-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tracking-tight"
                >
                  Настройки
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Оформление и тема приложения
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть настройки"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                  Тема оформления
                </span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                  {preference === 'system'
                    ? `Сейчас: ${systemTheme === 'dark' ? 'тёмная' : 'светлая'}`
                    : preference === 'dark'
                      ? 'Тёмная'
                      : 'Светлая'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Выбор темы оформления"
                className="space-y-2"
              >
                {THEME_OPTIONS.map((option) => {
                  const isActive = preference === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => onChangePreference(option.id)}
                      className={`w-full text-left rounded-2xl border p-3.5 flex items-center gap-3 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                        isActive
                          ? 'shadow-[0_2px_10px_rgba(15,23,42,0.06)]'
                          : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: accentSoftVar,
                              borderColor: theme.hex,
                            }
                          : undefined
                      }
                    >
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          isActive
                            ? 'bg-white/90 dark:bg-slate-900/70 border-transparent'
                            : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700'
                        }`}
                      >
                        {renderIcon(option.id, isActive)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[14px] font-bold leading-snug ${
                            isActive
                              ? 'text-slate-900 dark:text-slate-50'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {option.title}
                        </p>
                        <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {option.description}
                        </p>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'text-white'
                            : 'border border-slate-300 dark:border-slate-600 bg-transparent'
                        }`}
                        style={
                          isActive
                            ? { backgroundColor: accentStrong }
                            : undefined
                        }
                      >
                        {isActive && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-2xl text-sm font-bold text-white transition-transform active:scale-[0.98]"
              style={{ backgroundColor: accentStrong }}
            >
              Готово
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
