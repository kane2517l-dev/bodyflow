import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import {
  AVATAR_EMBLEMS,
  AVATAR_PALETTES,
  AVATAR_PATTERNS,
  AvatarCharacterVariant,
  AvatarStyle,
  GeneratedAvatarConfig,
  createRandomAvatarConfig,
  processUploadedAvatarFile,
  renderAvatarSvgDataUrl,
} from '../utils/avatar';

interface AvatarSheetProps {
  isOpen: boolean;
  mode: WorkoutMode;
  currentAvatar: string | null;
  onSaveAvatar: (dataUrl: string) => void;
  onRemoveAvatar: () => void;
  onClose: () => void;
}

type AvatarTab = 'generate' | 'upload';

const CHARACTER_VARIANTS: { id: AvatarCharacterVariant; label: string }[] = [
  { id: 0, label: 'Спорт' },
  { id: 1, label: 'Дзен' },
  { id: 2, label: 'Улыбка' },
  { id: 3, label: 'Баланс' },
];

export function AvatarSheet({
  isOpen,
  mode,
  currentAvatar,
  onSaveAvatar,
  onRemoveAvatar,
  onClose,
}: AvatarSheetProps) {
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

  const [activeTab, setActiveTab] = useState<AvatarTab>('generate');
  const [config, setConfig] = useState<GeneratedAvatarConfig>(() => ({
    style: 'character',
    paletteId: mode === 'sos' ? 'sunset' : mode === 'stretch' ? 'emerald' : 'cobalt',
    pattern: 'rings',
    initials: 'BF',
    emblem: 'lotus',
    characterVariant: 0,
  }));
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUploadError(null);
    if (currentAvatar && currentAvatar.startsWith('data:image/jpeg')) {
      setUploadedPreview(currentAvatar);
      setActiveTab('upload');
    } else {
      setUploadedPreview(null);
      setActiveTab('generate');
    }
  }, [isOpen, currentAvatar]);

  const generatedPreview = useMemo(
    () => renderAvatarSvgDataUrl(config),
    [config]
  );

  const activePreviewUrl =
    activeTab === 'upload'
      ? uploadedPreview ?? currentAvatar ?? generatedPreview
      : generatedPreview;

  const handleRandomize = () => {
    setActiveTab('generate');
    setConfig((prev) => createRandomAvatarConfig(prev));
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsProcessingFile(true);
    try {
      const dataUrl = await processUploadedAvatarFile(file);
      setUploadedPreview(dataUrl);
      setActiveTab('upload');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Не удалось загрузить фото.'
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSave = () => {
    const targetUrl =
      activeTab === 'upload' && uploadedPreview
        ? uploadedPreview
        : activeTab === 'upload' && currentAvatar
          ? currentAvatar
          : generatedPreview;
    onSaveAvatar(targetUrl);
  };

  const canSave = activeTab === 'generate' || Boolean(uploadedPreview || currentAvatar);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-sheet-title"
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
            className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar bg-[var(--bf-surface)] dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-700/80 rounded-t-[28px] shadow-[0_-10px_36px_rgba(15,23,42,0.18)] px-5 pt-3 pb-safe"
          >
            <div
              className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-3.5 cursor-grab active:cursor-grabbing"
              aria-hidden="true"
            />

            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2
                  id="avatar-sheet-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tracking-tight"
                >
                  Персональный аватар
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Загрузите фото или создайте свой стиль
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть настройку аватара"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Live Circular Preview */}
            <div className="flex flex-col items-center mb-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden border-[3px] border-white dark:border-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.16)] bg-slate-100 dark:bg-slate-800">
                  <img
                    src={activePreviewUrl}
                    alt="Предпросмотр аватара"
                    className="w-full h-full object-cover"
                  />
                </div>
                {activeTab === 'generate' && (
                  <button
                    type="button"
                    onClick={handleRandomize}
                    aria-label="Сгенерировать случайный аватар"
                    title="Случайный вариант"
                    className="absolute -right-1 -bottom-1 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                  >
                    <Shuffle className="w-4 h-4" strokeWidth={2.2} />
                  </button>
                )}
              </div>
            </div>

            {/* Mode Switcher: Generate vs Upload */}
            <div
              role="tablist"
              aria-label="Способ создания аватара"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 mb-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'generate'}
                onClick={() => setActiveTab('generate')}
                className={`h-10 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'generate'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-4 h-4" strokeWidth={2.2} />
                <span>Сгенерировать</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'upload'}
                onClick={() => setActiveTab('upload')}
                className={`h-10 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'upload'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Upload className="w-4 h-4" strokeWidth={2.2} />
                <span>Загрузить фото</span>
              </button>
            </div>

            {activeTab === 'generate' ? (
              <div className="space-y-4 mb-5">
                {/* Style tabs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12.5px] font-bold text-slate-700 dark:text-slate-300">
                      Стиль
                    </span>
                    <button
                      type="button"
                      onClick={handleRandomize}
                      className="text-[12px] font-bold inline-flex items-center gap-1 hover:opacity-80 transition-opacity"
                      style={{ color: accentTextVar }}
                    >
                      <Shuffle className="w-3.5 h-3.5" strokeWidth={2.3} />
                      <span>Случайный</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'character', label: 'Персонаж' },
                        { id: 'initials', label: 'Инициалы' },
                        { id: 'emblem', label: 'Символ' },
                      ] as { id: AvatarStyle; label: string }[]
                    ).map((item) => {
                      const isActive = config.style === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, style: item.id }))
                          }
                          className={`h-10 rounded-xl border text-[13px] font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                            isActive
                              ? 'shadow-xs'
                              : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                          style={
                            isActive
                              ? {
                                  backgroundColor: accentSoftVar,
                                  borderColor: theme.hex,
                                  color: accentTextVar,
                                }
                              : undefined
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contextual style customization */}
                {config.style === 'initials' && (
                  <div>
                    <label
                      htmlFor="avatar-initials-input"
                      className="block text-[12.5px] font-bold text-slate-700 dark:text-slate-300 mb-2"
                    >
                      Ваши инициалы (1–2 символа)
                    </label>
                    <input
                      id="avatar-initials-input"
                      type="text"
                      maxLength={2}
                      value={config.initials}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          initials: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="BF"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-900 dark:text-slate-50 text-base font-extrabold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-slate-400"
                    />
                  </div>
                )}

                {config.style === 'character' && (
                  <div className="grid grid-cols-4 gap-2">
                    {CHARACTER_VARIANTS.map((variant) => {
                      const isActive = config.characterVariant === variant.id;
                      const thumbUrl = renderAvatarSvgDataUrl({
                        ...config,
                        style: 'character',
                        characterVariant: variant.id,
                      });
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              characterVariant: variant.id,
                            }))
                          }
                          className={`p-1.5 rounded-2xl border flex flex-col items-center gap-1 transition-all active:scale-95 ${
                            isActive
                              ? 'shadow-xs'
                              : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80'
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
                          <img
                            src={thumbUrl}
                            alt={variant.label}
                            className="w-11 h-11 rounded-full object-cover"
                          />
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            {variant.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {config.style === 'emblem' && (
                  <div className="grid grid-cols-3 gap-2">
                    {AVATAR_EMBLEMS.map((item) => {
                      const isActive = config.emblem === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, emblem: item.id }))
                          }
                          className={`h-10 rounded-xl border text-[12.5px] font-bold transition-all active:scale-[0.97] ${
                            isActive
                              ? 'shadow-xs'
                              : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                          style={
                            isActive
                              ? {
                                  backgroundColor: accentSoftVar,
                                  borderColor: theme.hex,
                                  color: accentTextVar,
                                }
                              : undefined
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Palette picker */}
                <div>
                  <span className="block text-[12.5px] font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Цвет фона
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    {AVATAR_PALETTES.map((palette) => {
                      const isActive = config.paletteId === palette.id;
                      return (
                        <button
                          key={palette.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              paletteId: palette.id,
                            }))
                          }
                          aria-label={palette.label}
                          title={palette.label}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                            isActive
                              ? 'scale-110 ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900'
                              : 'opacity-90 hover:opacity-100'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${palette.from}, ${palette.to})`,
                          }}
                        >
                          {isActive && (
                            <Check
                              className="w-4 h-4 text-white"
                              strokeWidth={3}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pattern picker */}
                <div>
                  <span className="block text-[12.5px] font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Узор
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {AVATAR_PATTERNS.map((item) => {
                      const isActive = config.pattern === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, pattern: item.id }))
                          }
                          className={`h-9 rounded-xl border text-[12.5px] font-bold transition-all active:scale-[0.97] ${
                            isActive
                              ? 'shadow-xs'
                              : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                          }`}
                          style={
                            isActive
                              ? {
                                  backgroundColor: accentSoftVar,
                                  borderColor: theme.hex,
                                  color: accentTextVar,
                                }
                              : undefined
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mb-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={isProcessingFile}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 px-4 py-7 flex flex-col items-center justify-center gap-2 text-center transition-colors active:scale-[0.99]"
                >
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: accentSoftVar }}
                  >
                    <Camera
                      className="w-5 h-5"
                      style={{ color: accentStrong }}
                      strokeWidth={2.2}
                    />
                  </span>
                  <span className="text-[14px] font-bold text-slate-800 dark:text-slate-100">
                    {isProcessingFile
                      ? 'Обрабатываем фото…'
                      : uploadedPreview
                        ? 'Выбрать другое фото'
                        : 'Выбрать фото с устройства'}
                  </span>
                  <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400 max-w-[260px]">
                    Изображение автоматически обрежется по центру и сохранится в браузере
                  </span>
                </button>

                {uploadError && (
                  <p className="mt-2.5 text-center text-[12.5px] font-semibold text-rose-600 dark:text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>
            )}

            {/* Footer actions */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={!canSave || isProcessingFile}
                onClick={handleSave}
                className="w-full h-12 rounded-2xl text-sm font-bold text-white transition-transform active:scale-[0.985] disabled:opacity-50"
                style={{ backgroundColor: accentStrong }}
              >
                Сохранить аватар
              </button>

              {currentAvatar && (
                <button
                  type="button"
                  onClick={onRemoveAvatar}
                  className="w-full h-10 rounded-xl text-[13px] font-bold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>Удалить текущий аватар</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
