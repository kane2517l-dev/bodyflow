import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Clock,
  Dumbbell,
  Infinity as InfinityIcon,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  BodySide,
  BodyZone,
  DURATION_OPTIONS,
  ENERGY_LEVEL_OPTIONS,
  EQUIPMENT_OPTIONS,
  EnergyLevel,
  EquipmentId,
  MODE_THEMES,
  QuickScenario,
  WorkoutMode,
} from '../types/workout';

interface WorkoutBottomSheetProps {
  isOpen: boolean;
  mode: WorkoutMode;
  side: BodySide;
  selectedZone: BodyZone | null;
  selectedZones?: BodyZone[];
  activeScenario: QuickScenario | null;
  durationMinutes: number;
  energyLevel: EnergyLevel;
  equipment: EquipmentId;
  onSelectDuration: (minutes: number) => void;
  onSelectEnergyLevel: (level: EnergyLevel) => void;
  onSelectEquipment: (equipment: EquipmentId) => void;
  onBuildWorkout: () => void;
  onClose: () => void;
}

export function WorkoutBottomSheet({
  isOpen,
  mode,
  side,
  selectedZone,
  selectedZones = [],
  activeScenario,
  durationMinutes,
  energyLevel,
  equipment,
  onSelectDuration,
  onSelectEnergyLevel,
  onSelectEquipment,
  onBuildWorkout,
  onClose,
}: WorkoutBottomSheetProps) {
  const theme = MODE_THEMES[mode];

  const title = activeScenario
    ? activeScenario.title
    : selectedZones.length > 1 ? `Микс: ${selectedZones.map(zone => zone.name).join(' + ')}` : selectedZone?.name ?? '';

  const subtitle = activeScenario
    ? `${activeScenario.zoneLabel} · ${activeScenario.subtitle}`
    : selectedZones.length > 1 ? `${selectedZones.length} зон · ${selectedZones.some(z => z.side === 'front') && selectedZones.some(z => z.side === 'back') ? 'спереди и сзади' : selectedZones[0]?.side === 'front' ? 'спереди' : 'сзади'}` : selectedZone?.hint ?? '';

  const sideLabel = side === 'front' ? 'Спереди' : 'Сзади';

  // Keep standard 5 / 10 / 15 min choices; if a quick scenario specifies a custom duration (e.g. 7 or 8 min),
  // include it cleanly in order so the user sees the scenario's exact duration selected and can still adjust.
  const durationChoices: number[] =
    activeScenario &&
    !DURATION_OPTIONS.includes(
      activeScenario.durationMinutes as (typeof DURATION_OPTIONS)[number]
    )
      ? [...DURATION_OPTIONS, activeScenario.durationMinutes].sort(
          (a, b) => a - b
        )
      : [...DURATION_OPTIONS];

  const ctaBackground =
    mode === 'sos' ? '#EA580C' : mode === 'stretch' ? '#059669' : '#2563EB';
  const accentTextVar =
    mode === 'sos'
      ? 'var(--bf-sos-text)'
      : mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  const renderEquipmentIcon = (id: EquipmentId, isActive: boolean) => {
    const color = isActive ? theme.hex : 'currentColor';
    const cls = `w-[18px] h-[18px] ${isActive ? '' : 'text-slate-500 dark:text-slate-400'}`;
    switch (id) {
      case 'bodyweight':
        return <User className={cls} style={{ color }} strokeWidth={2.1} />;
      case 'bands':
        return <InfinityIcon className={cls} style={{ color }} strokeWidth={2.1} />;
      case 'dumbbells':
        return <Dumbbell className={cls} style={{ color }} strokeWidth={2.1} />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (selectedZone || activeScenario) && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workout-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 390, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) {
                onClose();
              }
            }}
            className="relative z-10 w-full max-w-md max-h-[85dvh] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-700/80 rounded-t-[28px] shadow-[0_-10px_36px_rgba(15,23,42,0.16)] px-5 pt-3 pb-safe"
          >
            {/* Drag handle */}
            <div
              className="w-10 h-1.5 shrink-0 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 cursor-grab active:cursor-grabbing"
              aria-hidden="true"
            />

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" onPointerDown={(event) => event.stopPropagation()}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                  <span style={{ color: accentTextVar }}>{theme.label}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {activeScenario ? 'Быстрый сценарий' : selectedZones.length > 1 ? 'Несколько зон' : sideLabel}
                  </span>
                </div>
                <h2
                  id="workout-sheet-title"
                  className="text-[21px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-tight"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                    {subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть панель выбора"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Duration selector */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-[13px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2.2} />
                  <span>Длительность</span>
                </label>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                  {durationMinutes} минут
                </span>
              </div>

              <div
                className={`grid gap-2 ${
                  durationChoices.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {durationChoices.map((minutes) => {
                  const isActive = durationMinutes === minutes;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => onSelectDuration(minutes)}
                      className={`h-12 rounded-2xl border text-sm font-bold tabular-nums transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                        isActive
                          ? 'shadow-[0_2px_10px_rgba(15,23,42,0.06)]'
                          : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: theme.hexSoftBg,
                              borderColor: theme.hex,
                              color: accentTextVar,
                            }
                          : undefined
                      }
                    >
                      {minutes} мин
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Energy level (pace) selector */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-[13px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Zap
                    className="w-4 h-4 text-slate-400 dark:text-slate-500"
                    strokeWidth={2.2}
                  />
                  <span>Уровень энергии</span>
                </label>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                  {mode === 'fitness'
                    ? energyLevel === 'gentle'
                      ? '−1 подход · отдых 60 сек'
                      : 'Базовые подходы'
                    : energyLevel === 'gentle'
                      ? '30 сек · отдых 20 сек'
                      : '45–60 сек · отдых 10–15 сек'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {ENERGY_LEVEL_OPTIONS.map((option) => {
                  const isActive = energyLevel === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onSelectEnergyLevel(option.id)}
                      aria-pressed={isActive}
                      className={`h-12 rounded-2xl border text-sm font-bold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                        isActive
                          ? 'shadow-[0_2px_10px_rgba(15,23,42,0.06)]'
                          : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: theme.hexSoftBg,
                              borderColor: theme.hex,
                              color: accentTextVar,
                            }
                          : undefined
                      }
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Equipment selector — Fitness mode only */}
            <AnimatePresence initial={false}>
              {mode === 'fitness' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                        Инвентарь
                      </span>
                      <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                        Режим «Фитнес»
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {EQUIPMENT_OPTIONS.map((item) => {
                        const isActive = equipment === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectEquipment(item.id)}
                            className={`min-h-[72px] rounded-2xl border px-2 py-2.5 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                              isActive
                                ? 'shadow-[0_2px_10px_rgba(37,99,235,0.08)]'
                                : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                            style={
                              isActive
                                ? {
                                    backgroundColor: theme.hexSoftBg,
                                    borderColor: theme.hex,
                                  }
                                : undefined
                            }
                          >
                            {renderEquipmentIcon(item.id, isActive)}
                            <span
                              className={`text-[12.5px] font-bold leading-none whitespace-nowrap ${
                                isActive
                                  ? 'text-[#1D4ED8] dark:text-blue-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={onBuildWorkout}
              className="w-full h-[52px] shrink-0 rounded-2xl text-[15px] font-bold text-white flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(15,23,42,0.12)] active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              style={{
                backgroundColor: ctaBackground,
              }}
            >
              <span>Собрать комплекс</span>
              <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.4} />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
