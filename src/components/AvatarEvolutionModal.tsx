import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Lock,
  Pencil,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { WorkoutMode } from '../types/workout';
import {
  AvatarGender,
  SILHOUETTE_LEVELS,
  SilhouetteLevelNumber,
  getSilhouetteImageUrl,
  getSilhouetteLevelInfo,
  pluralizeWorkoutsCount,
} from '../utils/silhouetteEvolution';
import {
  getUserInitials,
  processUploadedAvatarFile,
} from '../utils/avatar';

interface AvatarEvolutionModalProps {
  isOpen: boolean;
  mode: WorkoutMode;
  gender: AvatarGender;
  completedWorkouts: number;
  userPhoto: string | null;
  userName: string;
  onChangeGender: (gender: AvatarGender) => void;
  onChangeUserPhoto: (dataUrl: string | null) => void;
  onChangeUserName: (name: string) => void;
  onClose: () => void;
}

const LEVEL_GLOW_INTENSITY: Record<SilhouetteLevelNumber, string> = {
  1: 'opacity-85',
  2: 'opacity-90',
  3: 'opacity-95',
  4: 'opacity-100',
};

export function AvatarEvolutionModal({
  isOpen,
  gender,
  completedWorkouts,
  userPhoto,
  userName,
  onChangeGender,
  onChangeUserPhoto,
  onChangeUserName,
  onClose,
}: AvatarEvolutionModalProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [erroredUrl, setErroredUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const stagesListRef = useRef<HTMLUListElement | null>(null);
  const activeStageRef = useRef<HTMLLIElement | null>(null);

  const levelInfo = getSilhouetteLevelInfo(completedWorkouts);
  const nextStage = SILHOUETTE_LEVELS.find(
    (stage) => stage.level === levelInfo.level + 1
  );
  const imageUrl = getSilhouetteImageUrl(gender, levelInfo.level);
  const hasError = erroredUrl === imageUrl;
  const isLoaded = loadedUrl === imageUrl && !hasError;
  const glowIntensityClass = LEVEL_GLOW_INTENSITY[levelInfo.level];
  const userInitials = getUserInitials(userName);

  useEffect(() => {
    if (!isOpen) return;
    setUploadError(null);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedUrl(imageUrl);
    }
  }, [imageUrl, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const list = stagesListRef.current;
      const activeEl = activeStageRef.current;
      if (list && activeEl) {
        list.scrollTo({
          left: Math.max(0, activeEl.offsetLeft - list.offsetLeft),
          behavior: 'auto',
        });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, levelInfo.level]);

  const handlePhotoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsProcessingPhoto(true);
    try {
      const dataUrl = await processUploadedAvatarFile(file);
      onChangeUserPhoto(dataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Не удалось загрузить фото.'
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const remainingWorkouts =
    levelInfo.nextLevelWorkouts !== null
      ? Math.max(0, levelInfo.nextLevelWorkouts - levelInfo.completedWorkouts)
      : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="relative z-10 w-full max-w-[404px] max-h-[90dvh] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-[28px] shadow-[0_24px_60px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-100/90 dark:border-orange-500/30 flex items-center justify-center shrink-0">
                  <Sparkles
                    className="w-4 h-4 text-orange-500"
                    strokeWidth={2.3}
                  />
                </span>
                <h2
                  id="profile-modal-title"
                  className="text-[16.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight truncate"
                >
                  Мой профиль
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть профиль"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="px-4 sm:px-5 pb-4 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Top Block: Compact User Profile Card */}
              <div className="mb-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-3 bg-slate-50/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 rounded-2xl p-2.5">
                  {/* Left: Clickable Photo Circle with Camera Badge + Optional Remove Button */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={
                        userPhoto
                          ? 'Изменить фото профиля'
                          : 'Загрузить фото профиля'
                      }
                      title="Загрузить фото"
                      className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-sm bg-gradient-to-b from-white via-[#FFFDFB] to-[#FFF7ED] flex items-center justify-center active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-60"
                    >
                      {userPhoto ? (
                        <img
                          src={userPhoto}
                          alt="Фото профиля"
                          className="w-full h-full object-cover"
                        />
                      ) : userInitials ? (
                        <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 text-orange-700 font-semibold text-base select-none">
                          {userInitials}
                        </span>
                      ) : !hasError ? (
                        <img
                          src={imageUrl}
                          alt="Портрет 3D-аватара"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top scale-[1.75] translate-y-3 select-none"
                        />
                      ) : (
                        <User
                          className="w-6 h-6 text-orange-400"
                          strokeWidth={1.9}
                        />
                      )}
                    </button>

                    {/* Camera Upload Trigger Badge */}
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Выбрать фото с устройства"
                      className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-orange-500 text-white border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center hover:bg-orange-600 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                    >
                      <Camera className="w-3 h-3" strokeWidth={2.4} />
                    </button>

                    {/* Delete Photo Button (only when custom photo is set) */}
                    {userPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadError(null);
                          onChangeUserPhoto(null);
                        }}
                        aria-label="Удалить фото и вернуть 3D-портрет"
                        title="Удалить фото"
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-slate-700 text-slate-400 hover:text-rose-500 border border-slate-200/90 dark:border-slate-600 shadow-xs flex items-center justify-center active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Trash2 className="w-2.5 h-2.5" strokeWidth={2.4} />
                      </button>
                    )}
                  </div>

                  {/* Center: Borderless Editable User Name Input with Pencil Icon */}
                  <div className="min-w-0 flex-1 flex items-center gap-1.5">
                    <input
                      ref={nameInputRef}
                      type="text"
                      maxLength={32}
                      value={userName}
                      onChange={(e) => onChangeUserName(e.target.value)}
                      placeholder="Ваше имя"
                      aria-label="Ваше имя"
                      className="w-full min-w-0 bg-transparent border-none p-0 text-[15px] font-extrabold text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-semibold focus:outline-none focus:ring-0 truncate"
                    />
                    <button
                      type="button"
                      onClick={() => nameInputRef.current?.focus()}
                      aria-label="Редактировать имя"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-white/80 dark:hover:bg-slate-700/70 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                {uploadError && (
                  <p className="mt-1.5 px-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                {/* Center Block: Volumetric Studio 3D Avatar Showcase */}
                <div className="relative w-full h-72 sm:h-80 rounded-3xl bg-gradient-to-b from-slate-50 via-orange-50/60 to-orange-100/70 border border-orange-100/90 dark:border-orange-200/30 shadow-[inset_0_-14px_30px_rgba(249,115,22,0.08)] overflow-hidden flex items-center justify-center pt-3 pb-2">
                  {/* Top-Right Glassmorphic M / Ж Gender Switcher */}
                  <div
                    role="group"
                    aria-label="Выбор пола силуэта"
                    className="absolute top-3 right-3 z-20 bg-white/80 backdrop-blur-md p-1 rounded-full border border-white/80 shadow-sm inline-flex items-center"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeGender('m')}
                      aria-pressed={gender === 'm'}
                      aria-label="Мужской силуэт"
                      className={`min-w-[30px] h-7 px-2 rounded-full text-[11.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                        gender === 'm'
                          ? 'bg-orange-500 text-white shadow-[0_1px_4px_rgba(249,115,22,0.35)]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      М
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeGender('f')}
                      aria-pressed={gender === 'f'}
                      aria-label="Женский силуэт"
                      className={`min-w-[30px] h-7 px-2 rounded-full text-[11.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                        gender === 'f'
                          ? 'bg-orange-500 text-white shadow-[0_1px_4px_rgba(249,115,22,0.35)]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Ж
                    </button>
                  </div>

                  {/* Studio Backdrop: 2 Thin Concentric Rings + Calm Breathing Radial Glow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="w-60 h-60 sm:w-68 sm:h-68 border border-white/60 rounded-full" />
                    <div className="absolute w-40 h-40 sm:w-44 sm:h-44 border border-white/60 rounded-full" />
                    <div
                      className={`absolute transition-opacity duration-500 ${glowIntensityClass}`}
                    >
                      <div className="w-56 h-56 rounded-full bg-gradient-to-tr from-orange-300/45 via-amber-200/40 to-transparent blur-2xl bf-studio-glow" />
                    </div>
                  </div>

                  {/* Studio 3D Podium Platform & Soft Contact Shadow Under Sneakers */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-[5] flex items-center justify-center"
                  >
                    <div className="w-48 h-8 rounded-[100%] bg-white/75 border border-orange-200/60 shadow-inner" />
                    <div className="absolute w-28 h-3 bg-slate-900/15 blur-md rounded-full" />
                  </div>

                  {/* Loading Shimmer */}
                  {!isLoaded && !hasError && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center"
                    >
                      <div className="w-28 h-48 rounded-full bg-orange-200/30 animate-pulse blur-2xl" />
                    </div>
                  )}

                  {/* Full-Height Transparent PNG 3D Avatar Image */}
                  {!hasError ? (
                    <img
                      key={imageUrl}
                      ref={imgRef}
                      src={imageUrl}
                      alt={`Аватар: Уровень ${levelInfo.level} — ${levelInfo.title}`}
                      referrerPolicy="no-referrer"
                      onLoad={() => setLoadedUrl(imageUrl)}
                      onError={() => setErroredUrl(imageUrl)}
                      className={`h-full w-auto object-contain scale-[1.12] origin-center relative z-10 drop-shadow-[0_12px_20px_rgba(249,115,22,0.15)] select-none transition-opacity duration-300 ease-out ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  ) : (
                    <div className="relative z-10 h-full w-full flex flex-col items-center justify-center text-center px-6">
                      <span className="w-16 h-16 rounded-2xl bg-white border border-orange-100 shadow-sm flex items-center justify-center mb-2.5 text-orange-400">
                        <User className="w-8 h-8" strokeWidth={1.7} />
                      </span>
                      <p className="text-[13.5px] font-bold text-slate-800">
                        Уровень {levelInfo.level}: {levelInfo.title}
                      </p>
                      <p className="text-[11.5px] font-medium text-slate-400 mt-0.5 max-w-[220px]">
                        Изображение силуэта загрузится, как только файл станет доступен
                      </p>
                    </div>
                  )}
                </div>

                {/* Bottom Block 1: Workout Progress Card */}
                <div className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl px-3.5 py-3 border border-slate-200/75 dark:border-slate-700/75">
                  <div className="flex items-baseline justify-between gap-2 mb-0.5">
                    <p className="text-[13.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
                      Уровень {levelInfo.level}: {levelInfo.title}
                    </p>
                    <span className="text-[12px] font-extrabold tabular-nums shrink-0 text-orange-600 dark:text-orange-400">
                      {levelInfo.isMaxLevel
                        ? 'Макс. уровень'
                        : `${levelInfo.completedWorkouts} / ${levelInfo.nextLevelWorkouts}`}
                    </span>
                  </div>

                  <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mb-2">
                    Завершено: {levelInfo.completedWorkouts}{' '}
                    {pluralizeWorkoutsCount(levelInfo.completedWorkouts)}
                    {!levelInfo.isMaxLevel && nextStage && (
                      <>
                        {' '}
                        • Ещё{' '}
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {remainingWorkouts}
                        </span>{' '}
                        до уровня «{nextStage.title}»
                      </>
                    )}
                  </p>

                  <div
                    className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-700/80 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={levelInfo.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Прогресс до следующего уровня аватара"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-500 ease-out"
                      style={{
                        width: `${levelInfo.progressPercent}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Bottom Block 2: Horizontal Scrollable Evolution Stages Rail */}
                <div className="pb-1">
                  <p className="text-[11.5px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Этапы эволюции
                  </p>
                  <ul
                    ref={stagesListRef}
                    className="flex gap-2.5 overflow-x-auto pb-1 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    aria-label="Этапы эволюции аватара"
                  >
                    {SILHOUETTE_LEVELS.map((stage) => {
                      const isUnlocked = levelInfo.level >= stage.level;
                      const isCurrent = levelInfo.level === stage.level;

                      return (
                        <li
                          key={stage.level}
                          ref={isCurrent ? activeStageRef : null}
                          className={`min-w-[132px] shrink-0 snap-start rounded-2xl px-3 py-2 border transition-colors ${
                            isCurrent
                              ? 'bg-orange-50/60 dark:bg-orange-500/10 border-orange-300 dark:border-orange-500/50 shadow-[0_2px_8px_rgba(249,115,22,0.08)]'
                              : isUnlocked
                                ? 'bg-[#F8FAFC] dark:bg-slate-800/85 border-slate-200/80 dark:border-slate-700/80'
                                : 'bg-slate-50/75 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/50 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-0.5">
                            <span
                              className={`text-[10px] font-extrabold uppercase tracking-wide ${
                                isCurrent
                                  ? 'text-orange-600 dark:text-orange-400'
                                  : isUnlocked
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              Уровень {stage.level}
                            </span>

                            {isUnlocked ? (
                              <span
                                className="w-4 h-4 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0"
                                aria-label="Этап открыт"
                              >
                                <Check className="w-2.5 h-2.5" strokeWidth={3} />
                              </span>
                            ) : (
                              <span
                                className="w-4 h-4 rounded-full bg-slate-200/85 dark:bg-slate-700/80 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0"
                                aria-label="Этап пока закрыт"
                              >
                                <Lock
                                  className="w-2.5 h-2.5"
                                  strokeWidth={2.4}
                                />
                              </span>
                            )}
                          </div>

                          <p
                            className={`text-[13px] font-extrabold leading-tight ${
                              isUnlocked
                                ? 'text-slate-900 dark:text-slate-50'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {stage.title}
                          </p>
                          <p className="text-[10.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                            {stage.rangeLabel}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
