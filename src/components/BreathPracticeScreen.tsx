import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Pause, Play, ChevronDown, ChevronUp, Info, SkipBack, SkipForward, X } from 'lucide-react';
import {
  BreathFlatPhase,
  BreathPresetId,
  BreathStage,
  flattenBreathSession,
  formatBreathTime,
  getSessionTotalSec,
  getStageTotalSec,
  isHoldPhase,
} from '../utils/breathwork';
import {
  closeBreathAudio,
  playBhastrikaBreath,
  playBreathBowl,
  playBreathPhaseBell,
  playHoldPulse,
  playKapalabhatiPulse,
  unlockBreathAudio,
} from '../utils/breathSound';

interface BreathPracticeScreenProps {
  presetId: BreathPresetId;
  stages: BreathStage[];
  isSoundEnabled: boolean;
  isVibrationEnabled: boolean;
  onComplete: (summary: {
    totalPracticedSec: number;
    maxHoldSec: number;
    totalHoldSec: number;
    completedCircles: number;
  }) => void;
  onExit: () => void;
}

function triggerVibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration
  }
}

const PHASE_COLORS: Record<string, string> = {
  inhale: '#F97316',
  exhale: '#10B981',
  'hold-in': '#6366F1',
  kapalabhati: '#F97316',
  recovery: '#10B981',
  'nadi-inhale-left': '#F97316',
  'nadi-hold-left': '#6366F1',
  'nadi-exhale-right': '#10B981',
  'nadi-inhale-right': '#F97316',
  'nadi-hold-right': '#6366F1',
  'nadi-exhale-left': '#10B981',
  silence: '#0EA5E9',
};

const HOLD_ACCENT = '#F97316';

export function BreathPracticeScreen({
  presetId,
  stages,
  isSoundEnabled,
  isVibrationEnabled,
  onComplete,
  onExit,
}: BreathPracticeScreenProps) {
  const flatPhases = useMemo(() => flattenBreathSession(stages), [stages]);
  const sessionTotalSec = useMemo(
    () => getSessionTotalSec(stages),
    [stages]
  );

  const [flatIndex, setFlatIndex] = useState(0);
  const [secondsLeftInPhase, setSecondsLeftInPhase] = useState(
    () => flatPhases[0]?.phase.durationSec ?? 0
  );
  const [elapsedBeforePhase, setElapsedBeforePhase] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTechniqueOpen, setIsTechniqueOpen] = useState(false);

  const completedRef = useRef(false);
  const isClosedRef = useRef(false);
  const soundRef = useRef(isSoundEnabled);
  soundRef.current = isSoundEnabled;
  const vibrationRef = useRef(isVibrationEnabled);
  vibrationRef.current = isVibrationEnabled;

  const current = flatPhases[flatIndex];
  const phase = current?.phase;
  const stage = current?.stage;

  const completedSessionSec = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < flatIndex; i++) {
      sum += flatPhases[i].phase.durationSec;
    }
    return sum;
  }, [flatPhases, flatIndex]);

  const sessionLeftSec = Math.max(
    0,
    sessionTotalSec - completedSessionSec - (phase ? phase.durationSec - secondsLeftInPhase : 0)
  );

  const stageElapsedSec = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < flatIndex; i++) {
      if (flatPhases[i].stageIndex === current?.stageIndex) {
        sum += flatPhases[i].phase.durationSec;
      }
    }
    return sum;
  }, [flatPhases, flatIndex, current?.stageIndex]);

  const stageTotalSec = stage ? getStageTotalSec(stage) : 0;

  // Cumulative hold statistics
  const holdStatsRef = useRef({ max: 0, total: 0, circles: 0 });
  const circlesCompletedRef = useRef(0);

  const advance = useCallback(() => {
    const currentEntry = flatPhases[flatIndex];
    if (!currentEntry || isClosedRef.current) return;

    // Record hold stats for the phase just finished
    if (isHoldPhase(currentEntry.phase.kind)) {
      holdStatsRef.current.max = Math.max(
        holdStatsRef.current.max,
        currentEntry.phase.durationSec
      );
      holdStatsRef.current.total += currentEntry.phase.durationSec;
    }
    const isLastPhaseOfCycle =
      currentEntry.phaseIndexInCycle ===
      currentEntry.stage.cycles[currentEntry.cycleIndex].phases.length - 1;
    if (isLastPhaseOfCycle && currentEntry.cycleRound === currentEntry.cycleRounds) {
      circlesCompletedRef.current += 1;
    }

    if (flatIndex >= flatPhases.length - 1) {
      if (!completedRef.current) {
        completedRef.current = true;
        if (soundRef.current) playBreathBowl(true);
        triggerVibrate([40, 60, 90], vibrationRef.current);
        onComplete({
          totalPracticedSec: Math.min(sessionTotalSec, completedSessionSec + currentEntry.phase.durationSec),
          maxHoldSec: holdStatsRef.current.max,
          totalHoldSec: holdStatsRef.current.total,
          completedCircles: circlesCompletedRef.current,
        });
      }
      return;
    }

    const nextEntry = flatPhases[flatIndex + 1];
    const isStageChange = nextEntry.stageIndex !== currentEntry.stageIndex;
    setFlatIndex(flatIndex + 1);
    setElapsedBeforePhase(0);
    setSecondsLeftInPhase(nextEntry.phase.durationSec);

    if (soundRef.current) {
      if (isStageChange) {
        playBreathBowl(false);
      } else {
        playBreathPhaseBell(nextEntry.phase.kind);
      }
    }
    triggerVibrate(18, vibrationRef.current);
  }, [flatPhases, flatIndex, onComplete, sessionTotalSec, completedSessionSec]);

  // Main 1-second tick
  useEffect(() => {
    if (isPaused || !phase) return;
    const intervalId = window.setInterval(() => {
      setSecondsLeftInPhase((prev) => {
        const next = prev - 1;
        setElapsedBeforePhase((elapsed) => elapsed + 1);
        if (next <= 0) {
          window.setTimeout(() => advance(), 0);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isPaused, phase, advance]);

  // Rhythmic sound cues during active breathing phases
  useEffect(() => {
    if (isPaused || !phase || !isSoundEnabled) return;
    if (phase.kind === 'kapalabhati') {
      const id = window.setInterval(() => playKapalabhatiPulse(), 1000);
      return () => window.clearInterval(id);
    }
    if (stage?.kind === 'bhastrika' && (phase.kind === 'inhale' || phase.kind === 'exhale')) {
      // Bhastrika 1.5s cycle: alternate high/low tones
      const id = window.setInterval(() => {
        playBhastrikaBreath(phase.kind === 'inhale');
      }, 1500);
      playBhastrikaBreath(phase.kind === 'inhale');
      return () => window.clearInterval(id);
    }
  }, [isPaused, phase, stage?.kind, isSoundEnabled]);

  // Soft orientation pulse every 10s during holds
  useEffect(() => {
    if (isPaused || !phase || !isHoldPhase(phase.kind) || !isSoundEnabled) return;
    const id = window.setInterval(() => playHoldPulse(), 10000);
    return () => window.clearInterval(id);
  }, [isPaused, phase, isSoundEnabled]);

  // Screen Wake Lock: keep the display on during practice
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const isWakeLockActive = !isPaused;

  useEffect(() => {
    let cancelled = false;

    const release = async () => {
      const lock = wakeLockRef.current;
      wakeLockRef.current = null;
      if (!lock) return;
      try {
        await lock.release();
      } catch {
        // Already released
      }
    };

    const request = async () => {
      if (cancelled || !isWakeLockActive) return;
      if (
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator) ||
        typeof navigator.wakeLock?.request !== 'function'
      ) {
        return;
      }
      if (wakeLockRef.current && !wakeLockRef.current.released) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
        sentinel.addEventListener('release', () => {
          if (wakeLockRef.current === sentinel) wakeLockRef.current = null;
        });
      } catch {
        // Wake Lock unsupported or blocked
      }
    };

    if (isWakeLockActive) void request();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && isWakeLockActive) {
        void request();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void release();
    };
  }, [isWakeLockActive]);

  const handleEarlyReleaseHold = () => {
    if (!phase || !isHoldPhase(phase.kind)) return;
    advance();
  };

  // Close practice: stop timers, oscillators and Wake Lock, reset to setup
  const handleClose = () => {
    isClosedRef.current = true;
    setIsPaused(true);
    if (wakeLockRef.current) {
      const lock = wakeLockRef.current;
      wakeLockRef.current = null;
      lock.release().catch(() => {});
    }
    closeBreathAudio();
    onExit();
  };

  const handleGoBackStage = () => {
    // Rewind to the start of the current stage (or previous stage)
    let target = 0;
    for (let i = flatIndex - 1; i >= 0; i--) {
      if (flatPhases[i].stageIndex !== current?.stageIndex) {
        target = i;
        break;
      }
    }
    const entry = flatPhases[target];
    if (!entry) return;
    setFlatIndex(target);
    setElapsedBeforePhase(0);
    setSecondsLeftInPhase(entry.phase.durationSec);
    if (soundRef.current) playBreathBowl(false);
  };

  const handleSkipStage = () => {
    // Jump to the first phase of the next stage (or finish)
    let target = -1;
    for (let i = flatIndex + 1; i < flatPhases.length; i++) {
      if (flatPhases[i].stageIndex !== current?.stageIndex) {
        target = i;
        break;
      }
    }
    if (target === -1) {
      advance();
      return;
    }
    const entry = flatPhases[target];
    setFlatIndex(target);
    setElapsedBeforePhase(0);
    setSecondsLeftInPhase(entry.phase.durationSec);
    if (soundRef.current) playBreathBowl(false);
  };

  // Collapse technique hint when moving to another stage
  const stageKey = current?.stage.kind;
  const techniqueForStage = stage?.technique;
  useEffect(() => {
    setIsTechniqueOpen(false);
  }, [stageKey]);

  if (!current || !phase || !stage) return null;

  const phaseColor = isHoldPhase(phase.kind) ? HOLD_ACCENT : PHASE_COLORS[phase.kind] ?? '#F97316';
  const stageNumber = stage.number;
  const stageProgress = stageTotalSec > 0 ? (stageElapsedSec + (phase.durationSec - secondsLeftInPhase)) / stageTotalSec : 0;

  // Sphere animation parameters
  const phaseDuration = Math.max(1, phase.durationSec);
  const phaseElapsed = phase.durationSec - secondsLeftInPhase;
  const linearT = Math.min(1, phaseElapsed / phaseDuration);
  const isExpand = phase.kind === 'inhale' || phase.kind.startsWith('nadi-inhale');
  const isShrink = phase.kind === 'exhale' || phase.kind.startsWith('nadi-exhale');
  const isHold = isHoldPhase(phase.kind);
  const isKapalabhati = phase.kind === 'kapalabhati';
  const isSilence = phase.kind === 'silence';
  const sphereScale = isExpand
    ? 0.62 + 0.38 * linearT
    : isShrink
      ? 1.0 - 0.38 * linearT
      : isHold
        ? 1.0
        : 0.82;

  const nostrilLabel =
    phase.nostril === 'left' ? 'ЛЕВАЯ НОЗДРЯ' : phase.nostril === 'right' ? 'ПРАВАЯ НОЗДРЯ' : null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top: session progress + stage info */}
      <header className="shrink-0 px-4 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[12px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            Этап {stageNumber}/6 • Круг {current.cycleRound} из {current.cycleRounds}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              −{formatBreathTime(sessionLeftSec)}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Завершить практику"
              className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <X className="w-4 h-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {stages.map((s, i) => (
            <div key={s.kind} className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: i === current.stageIndex ? '#F97316' : '#CBD5E1' }}
                initial={false}
                animate={{ width: i < current.stageIndex ? '100%' : i === current.stageIndex ? `${stageProgress * 100}%` : '0%' }}
                transition={{ duration: 0.3 }}
              />
            </div>
          ))}
        </div>
        <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-2.5 leading-snug">
          {stage.title}
        </h2>

        {/* Collapsible technique hint for the active stage */}
        <button
          type="button"
          onClick={() => setIsTechniqueOpen((prev) => !prev)}
          aria-expanded={isTechniqueOpen}
          className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-400 hover:text-orange-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded"
        >
          <Info className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          <span>Техника этапа</span>
          {isTechniqueOpen ? (
            <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.2} />
          )}
        </button>
        {isTechniqueOpen && stage.technique && (
          <p className="mt-1.5 rounded-xl bg-white dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/70 px-3 py-2 text-[12px] font-medium text-slate-600 dark:text-slate-400 leading-relaxed shadow-sm">
            {stage.technique}
          </p>
        )}
      </header>

      {/* Center: living breath pacer */}
      <main className="flex-1 flex flex-col items-center justify-center min-h-0 px-6">
        <div className="relative flex items-center justify-center aspect-square w-full max-w-[300px]">
          {/* Outer halo ring */}
          <div
            className="absolute inset-0 rounded-full border border-slate-100 dark:border-slate-700"
            aria-hidden="true"
          />
          {/* Breathing sphere */}
          <motion.div
            className="relative flex items-center justify-center rounded-full"
            style={{
              width: '100%',
              height: '100%',
              background: `radial-gradient(circle at 38% 34%, ${phaseColor}14 0%, ${phaseColor}30 55%, ${phaseColor}55 100%)`,
              border: `2px solid ${phaseColor}55`,
              boxShadow: isHold
                ? `0 0 44px ${HOLD_ACCENT}45, inset 0 0 30px ${HOLD_ACCENT}30`
                : `0 0 34px ${phaseColor}22`,
            }}
            animate={
              isKapalabhati
                ? { scale: [0.85, 0.95, 0.85] }
                : isHold
                  ? { scale: [1, 1.015, 1] }
                  : { scale: sphereScale }
            }
            transition={
              isKapalabhati
                ? { duration: 1, repeat: Infinity, ease: 'easeInOut' }
                : isHold
                  ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: phaseDuration, ease: 'easeInOut' }
            }
          >
            <div className="flex flex-col items-center text-center px-6">
              <span
                className="text-[11px] font-bold uppercase tracking-wider leading-none"
                style={{ color: phaseColor }}
              >
                {nostrilLabel ?? 'Дыхание'}
              </span>
              <span
                className="text-6xl font-extrabold tabular-nums text-slate-900 dark:text-white leading-tight mt-1"
                aria-live="polite"
              >
                {secondsLeftInPhase}
              </span>
              <span className="text-[15px] font-extrabold text-slate-800 dark:text-slate-200 tracking-tight leading-snug mt-1">
                {phase.command}
              </span>
              {phase.hint && (
                <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-300 leading-snug mt-1.5 max-w-[200px]">
                  {phase.hint}
                </span>
              )}
            </div>
          </motion.div>
        </div>

        {/* Safety release during holds */}
        {isHold && (
          <button
            type="button"
            onClick={handleEarlyReleaseHold}
            className="mt-6 px-5 py-3 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[13px] font-bold text-slate-700 dark:text-slate-200 shadow-[0_4px_16px_rgba(15,23,42,0.08)] active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            Завершить задержку и вдохнуть
          </button>
        )}
      </main>

      {/* Bottom control bar */}
      <footer className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/70 dark:border-slate-800 px-3.5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleGoBackStage}
            aria-label="Назад к этапу"
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:border dark:border-slate-700 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <SkipBack className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span>Назад к этапу</span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockBreathAudio();
              setIsPaused((prev) => !prev);
            }}
            className="flex-1 min-w-[110px] h-[50px] px-4 rounded-2xl text-[15px] font-bold inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white shadow-[0_6px_18px_rgba(249,115,22,0.22)] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
          >
            {isPaused ? (
              <>
                <Play className="w-[18px] h-[18px] fill-current shrink-0" strokeWidth={2} />
                <span>Продолжить</span>
              </>
            ) : (
              <>
                <Pause className="w-[18px] h-[18px] fill-current shrink-0" strokeWidth={2} />
                <span>Пауза</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkipStage}
            aria-label="Пропустить этап"
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:border dark:border-slate-700 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <span>Пропустить</span>
            <SkipForward className="w-4 h-4 shrink-0" strokeWidth={2.2} />
          </button>
        </div>
      </footer>
    </div>
  );
}
