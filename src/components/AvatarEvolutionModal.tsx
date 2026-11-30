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

const LEVEL_AURA_STYLES: Record<
  SilhouetteLevelNumber,
  {
    primaryClass: string;
    secondaryClass: string;
  }
> = {
  1: {
    primaryClass: 'w-44 h-44 bg-orange-200/35 blur-3xl',
    secondaryClass: 'w-28 h-28 bg-amber-100/40 blur-2xl',
  },
  2: {
    primaryClass: 'w-48 h-48 bg-orange-300/45 blur-3xl',
    secondaryClass: 'w-32 h-32 bg-amber-200/45 blur-2xl',
  },
  3: {
    primaryClass:
      'w-52 h-52 bg-gradient-to-tr from-orange-400/50 via-orange-300/55 to-amber-200/50 blur-3xl',
    secondaryClass: 'w-36 h-36 bg-amber-300/45 blur-2xl',
  },
  4: {
    primaryClass:
      'w-60 h-60 bg-gradient-to-tr from-amber-400/70 via-orange-300/65 to-yellow-200/70 blur-3xl',
    secondaryClass: 'w-40 h-40 bg-amber-300/60 blur-2xl',
  },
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

  const levelInfo = getSilhouetteLevelInfo(completedWorkouts);
  const imageUrl = getSilhouetteImageUrl(gender, levelInfo.level);
  const hasError = erroredUrl === imageUrl;
  const isLoaded = loadedUrl === imageUrl && !hasError;
  const aura = LEVEL_AURA_STYLES[levelInfo.level];
  const userInitials = getUserInitials(userName);

  useEffect(() => {
    if (!isOpen) return;
    setUploadError(null);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedUrl(imageUrl);
    }
  }, [imageUrl, isOpen]);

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
            <div className="px-4 sm:px-5 pt-4 pb-2.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-100/90 dark:border-orange-500/30 flex items-center justify-center shrink-0">
                  <Sparkles
                    className="w-4 h-4 text-orange-500"
                    strokeWidth={2.3}
                  />
                </span>
                <div className="min-w-0">
                  <h2
                    id="profile-modal-title"
                    className="text-[16.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
                  >
                    Мой профиль
                  </h2>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-slate-400 mt-0.5">
                    Личные данные и эволюция 3D-аватара
                  </p>
                </div>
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
            <div className="px-4 sm:px-5 pb-4 overflow-y-auto overscroll-contain">
              {/* Top Block: Compact User Profile Card */}
              <div className="mb-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />

                <div className="flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 rounded-2xl p-3">
                  {/* Left: Clickable Photo Circle (w-14 h-14) with Camera Badge + Optional Remove Button */}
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
                      className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-sm bg-gradient-to-b from-white via-[#FFFDFB] to-[#FFF7ED] flex items-center justify-center active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-60"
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
                          className="w-full h-full object-cover object-top scale-125 select-none"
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
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-white/80 dark:hover:bg-slate-700/70 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </button>
                  </div>

                  {/* Right: Compact M / Ж Gender Switcher */}
                  <div
                    role="group"
                    aria-label="Выбор пола силуэта"
                    className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 shadow-xs p-0.5 rounded-xl inline-flex items-center shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeGender('m')}
                      aria-pressed={gender === 'm'}
                      aria-label="Мужской силуэт"
                      className={`min-w-[28px] h-7 px-2 rounded-[9px] text-[11.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                        gender === 'm'
                          ? 'bg-orange-500 text-white shadow-[0_1px_4px_rgba(249,115,22,0.35)]'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      М
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeGender('f')}
                      aria-pressed={gender === 'f'}
                      aria-label="Женский силуэт"
                      className={`min-w-[28px] h-7 px-2 rounded-[9px] text-[11.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                        gender === 'f'
                          ? 'bg-orange-500 text-white shadow-[0_1px_4px_rgba(249,115,22,0.35)]'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Ж
                    </button>
                  </div>
                </div>

                {uploadError && (
                  <p className="mt-1.5 px-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                {/* Center Block: Light Studio 3D Avatar Showcase */}
                <div className="relative w-full rounded-3xl bg-gradient-to-b from-white via-[#FFFDFB] to-[#FFF7ED] border border-slate-100 dark:border-slate-200/80 shadow-[inset_0_-12px_28px_rgba(251,146,60,0.06)] overflow-hidden pt-12 pb-5 px-3 flex flex-col items-center justify-end">
                  {/* Top-Left Light Level Badge */}
                  <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur border border-orange-100 text-slate-800 shadow-sm text-[11.5px] font-bold leading-none">
                    <Sparkles
                      className="w-3.5 h-3.5 text-orange-500 shrink-0"
                      strokeWidth={2.4}
                    />
                    <span className="tabular-nums">
                      Уровень {levelInfo.level} • {levelInfo.title}
                    </span>
                  </div>

                  {/* Soft Decorative Warm Studio Glow Behind Character (Scales with Level) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center pt-4"
                  >
                    <div
                      className={`rounded-full transition-all duration-500 ${aura.primaryClass}`}
                    />
                    <div
                      className={`absolute rounded-full transition-all duration-500 ${aura.secondaryClass}`}
                    />
                  </div>

                  {/* Subtle Studio Podium Floor Shadow Under Feet */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center justify-center"
                  >
                    <div className="w-44 h-6 rounded-full bg-slate-900/[0.06] blur-md" />
                    <div className="absolute w-28 h-2.5 rounded-full bg-orange-950/[0.1] blur-[3px]" />
                  </div>

                  {/* Loading Shimmer */}
                  {!isLoaded && !hasError && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center pt-8"
                    >
                      <div className="w-28 h-52 rounded-full bg-orange-200/25 animate-pulse blur-2xl" />
                    </div>
                  )}

                  {/* Full-Height Transparent PNG 3D Avatar Image with soft drop shadow */}
                  {!hasError ? (
                    <img
                      key={imageUrl}
                      ref={imgRef}
                      src={imageUrl}
                      alt={`Аватар: Уровень ${levelInfo.level} — ${levelInfo.title}`}
                      onLoad={() => setLoadedUrl(imageUrl)}
                      onError={() => setErroredUrl(imageUrl)}
                      className={`relative z-10 h-72 sm:h-80 w-full object-contain drop-shadow-md select-none transition-opacity duration-300 ease-out ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  ) : (
                    <div className="relative z-10 h-72 sm:h-80 w-full flex flex-col items-center justify-center text-center px-6">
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
                    {!levelInfo.isMaxLevel && (
                      <>
                        {' '}
                        · Ещё{' '}
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {remainingWorkouts}
                        </span>{' '}
                        до следующего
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

                {/* Bottom Block 2: 4 Evolution Stages Grid */}
                <div className="pb-4">
                  <p className="text-[11.5px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Этапы эволюции
                  </p>
                  <ul
                    className="grid grid-cols-2 gap-2"
                    aria-label="Этапы эволюции аватара"
                  >
                    {SILHOUETTE_LEVELS.map((stage) => {
                      const isUnlocked = levelInfo.level >= stage.level;
                      const isCurrent = levelInfo.level === stage.level;

                      return (
                        <li
                          key={stage.level}
                          className={`rounded-2xl px-3 py-2.5 border transition-colors ${
                            isCurrent
                              ? 'bg-orange-50/60 dark:bg-orange-500/10 border-orange-300 dark:border-orange-500/50 shadow-[0_2px_8px_rgba(249,115,22,0.08)]'
                              : isUnlocked
                                ? 'bg-[#F8FAFC] dark:bg-slate-800/85 border-slate-200/80 dark:border-slate-700/80'
                                : 'bg-slate-50/75 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/50 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-0.5">
                            <span
                              className={`text-[10.5px] font-extrabold uppercase tracking-wide ${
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

                          <div className="flex items-baseline justify-between gap-1.5">
                            <p
                              className={`text-[13px] font-extrabold leading-tight ${
                                isUnlocked
                                  ? 'text-slate-900 dark:text-slate-50'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {stage.title}
                            </p>
                            <span className="text-[10.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                              {stage.rangeLabel}
                            </span>
                          </div>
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
