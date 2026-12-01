import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Mic,
  MicOff,
  Monitor,
  Moon,
  Music,
  Pause,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import { ResolvedTheme, ThemePreference } from '../utils/theme';
import { MUSIC_TRACKS, MusicTrack, MusicTrackId } from '../utils/music';

interface SettingsSheetProps {
  isOpen: boolean;
  mode: WorkoutMode;
  preference: ThemePreference;
  systemTheme: ResolvedTheme;
  selectedTrackId: MusicTrackId;
  isVoiceEnabled: boolean;
  onChangePreference: (next: ThemePreference) => void;
  onChangeTrack: (trackId: MusicTrackId) => void;
  onToggleVoice: () => void;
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
  selectedTrackId,
  isVoiceEnabled,
  onChangePreference,
  onChangeTrack,
  onToggleVoice,
  onClose,
}: SettingsSheetProps) {
  const [previewingTrackId, setPreviewingTrackId] =
    useState<MusicTrackId | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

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

  const stopPreview = () => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPreviewingTrackId(null);
  };

  useEffect(() => {
    if (!isOpen) {
      stopPreview();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      const audio = previewAudioRef.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  const handleClose = () => {
    stopPreview();
    onClose();
  };

  const handleTogglePreview = (track: MusicTrack) => {
    const audio = previewAudioRef.current;
    if (!audio) return;

    if (previewingTrackId === track.id) {
      audio.pause();
      audio.currentTime = 0;
      setPreviewingTrackId(null);
      return;
    }

    audio.pause();
    audio.src = track.url;
    audio.volume = 0.35;
    audio.currentTime = 0;
    audio.play().catch(() => {
      setPreviewingTrackId(null);
    });
    setPreviewingTrackId(track.id);
  };

  const renderIcon = (id: ThemePreference, isActive: boolean) => {
    const style = isActive ? { color: accentTextVar } : undefined;
    const className = `w-[18px] h-[18px] shrink-0 ${
      isActive ? '' : 'text-slate-500 dark:text-slate-400'
    }`;

    if (id === 'light')
      return <Sun className={className} style={style} strokeWidth={2.2} />;
    if (id === 'dark')
      return <Moon className={className} style={style} strokeWidth={2.2} />;
    return <Monitor className={className} style={style} strokeWidth={2.2} />;
  };

  return (
    <>
      <audio
        ref={previewAudioRef}
        loop
        preload="none"
        className="hidden"
        onEnded={() => setPreviewingTrackId(null)}
      />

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
              onClick={handleClose}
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
                  handleClose();
                }
              }}
              className="relative z-10 w-full max-w-md max-h-[86dvh] flex flex-col bg-[var(--bf-surface)] dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-700/80 rounded-t-[28px] shadow-[0_-10px_36px_rgba(15,23,42,0.18)] px-5 pt-3 pb-safe"
            >
              <div
                className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 cursor-grab active:cursor-grabbing shrink-0"
                aria-hidden="true"
              />

              <div className="flex items-center justify-between mb-4 shrink-0">
                <div>
                  <h2
                    id="settings-sheet-title"
                    className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tracking-tight"
                  >
                    Настройки
                  </h2>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Голос тренера, музыка и оформление
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Закрыть настройки"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <X className="w-5 h-5" strokeWidth={2.2} />
                </button>
              </div>

              <div className="overflow-y-auto overscroll-contain space-y-5 pr-0.5 pb-4 flex-1">
                {/* Coach Voice Prompts Toggle */}
                <section aria-labelledby="settings-voice-heading">
                  <div className="flex items-center justify-between mb-2">
                    <span
                      id="settings-voice-heading"
                      className="inline-flex items-center gap-1.5 text-[13px] font-bold text-slate-800 dark:text-slate-200"
                    >
                      <Mic
                        className="w-3.5 h-3.5 text-orange-500 shrink-0"
                        strokeWidth={2.3}
                      />
                      <span>Голосовые подсказки</span>
                    </span>
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {isVoiceEnabled ? 'Включены' : 'Выключены'}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isVoiceEnabled}
                    onClick={onToggleVoice}
                    className={`w-full rounded-2xl border p-3 flex items-center justify-between gap-3 text-left transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                      isVoiceEnabled
                        ? 'bg-orange-50/75 dark:bg-orange-500/15 border-orange-300/90 dark:border-orange-500/50 shadow-[0_2px_10px_rgba(249,115,22,0.08)]'
                        : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                          isVoiceEnabled
                            ? 'bg-white dark:bg-slate-900/80 border-orange-200/80 dark:border-orange-500/40 text-orange-500'
                            : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {isVoiceEnabled ? (
                          <Mic className="w-[18px] h-[18px]" strokeWidth={2.2} />
                        ) : (
                          <MicOff className="w-[18px] h-[18px]" strokeWidth={2.2} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-slate-900 dark:text-slate-50 leading-snug">
                          Голос тренера
                        </p>
                        <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          Озвучка упражнений, отдыха и отсчёта
                        </p>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 ${
                        isVoiceEnabled
                          ? 'bg-orange-500'
                          : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          isVoiceEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                </section>

                {/* Background Music Selection */}
                <section aria-labelledby="settings-music-heading">
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      id="settings-music-heading"
                      className="inline-flex items-center gap-1.5 text-[13px] font-bold text-slate-800 dark:text-slate-200"
                    >
                      <Music
                        className="w-3.5 h-3.5 text-orange-500 shrink-0"
                        strokeWidth={2.3}
                      />
                      <span>Фоновая музыка</span>
                    </span>
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {previewingTrackId ? 'Прослушивание...' : 'Для тренировок'}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Выбор фоновой музыки"
                    className="space-y-2"
                  >
                    {MUSIC_TRACKS.map((track) => {
                      const isSelected = selectedTrackId === track.id;
                      const isPreviewing = previewingTrackId === track.id;

                      return (
                        <div
                          key={track.id}
                          className={`rounded-2xl border p-2.5 pl-3 flex items-center gap-2.5 transition-all duration-150 ${
                            isSelected
                              ? 'bg-orange-50/75 dark:bg-orange-500/15 border-orange-400 dark:border-orange-500/70 shadow-[0_2px_10px_rgba(249,115,22,0.08)]'
                              : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleTogglePreview(track)}
                            aria-label={
                              isPreviewing
                                ? `Остановить предпрослушивание трека ${track.title}`
                                : `Прослушать трек ${track.title}`
                            }
                            aria-pressed={isPreviewing}
                            title={isPreviewing ? 'Пауза' : 'Прослушать'}
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                              isPreviewing
                                ? 'bg-orange-500 border-orange-500 text-white shadow-[0_2px_8px_rgba(249,115,22,0.3)]'
                                : isSelected
                                  ? 'bg-white dark:bg-slate-900/80 border-orange-200/80 dark:border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-slate-800'
                                  : 'bg-white dark:bg-slate-800 border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 hover:border-orange-200'
                            }`}
                          >
                            {isPreviewing ? (
                              <Pause
                                className="w-4 h-4 fill-current"
                                strokeWidth={2.2}
                              />
                            ) : (
                              <Play
                                className="w-4 h-4 fill-current translate-x-[0.5px]"
                                strokeWidth={2.2}
                              />
                            )}
                          </button>

                          <button
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => onChangeTrack(track.id)}
                            className="min-w-0 flex-1 flex items-center justify-between gap-2.5 text-left py-0.5 pr-0.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-[13.5px] font-bold leading-snug truncate ${
                                  isSelected
                                    ? 'text-slate-900 dark:text-slate-50'
                                    : 'text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {track.title}
                              </p>
                              <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug truncate mt-0.5">
                                {track.subtitle}
                              </p>
                            </div>

                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-orange-500 text-white'
                                  : 'border border-slate-300 dark:border-slate-600 bg-transparent'
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                              )}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Theme Selection */}
                <section aria-labelledby="settings-theme-heading">
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      id="settings-theme-heading"
                      className="text-[13px] font-bold text-slate-800 dark:text-slate-200"
                    >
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
                          className={`w-full text-left rounded-2xl border p-3 flex items-center gap-3 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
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
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                              isActive
                                ? 'bg-white/90 dark:bg-slate-900/70 border-transparent'
                                : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700'
                            }`}
                          >
                            {renderIcon(option.id, isActive)}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[13.5px] font-bold leading-snug ${
                                isActive
                                  ? 'text-slate-900 dark:text-slate-50'
                                  : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {option.title}
                            </p>
                            <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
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
                            {isActive && (
                              <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full h-12 rounded-2xl text-sm font-bold text-white transition-transform active:scale-[0.98] shrink-0"
                style={{ backgroundColor: accentStrong }}
              >
                Готово
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
