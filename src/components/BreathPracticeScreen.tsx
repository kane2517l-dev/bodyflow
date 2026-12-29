import { BreathCueSettings, type BreathCueSettingsProps } from './BreathCueSettings';
import { breathCueEngine, cueModeHasVoice, cuePhaseForKind } from '../utils/breathCueAudio';
import { BreathVoiceToggle } from './BreathVoiceToggle';
import { getBreathPreparationImages } from '../utils/breathPreparationImages';
import { BreathStageIllustration } from './BreathStageIllustration';
import { getBreathStageVoice, getBreathPhaseVoice, playBreathVoiceSequence, playBreathPhaseVoice, stopBreathVoice, getBreathVoiceGeneration } from '../utils/breathVoiceAudio';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue } from 'motion/react';
import { getBreathSphereScale } from '../utils/breathPhase';
import { Pause, Play, ChevronDown, ChevronUp, Info, SkipBack, SkipForward, X } from 'lucide-react';
import {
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
  playFinalBreathBowl,
  playBreathPhaseBell,
  playHoldPulse,
  playKapalabhatiPulse,
  unlockBreathAudio,
} from '../utils/breathSound';

interface BreathPracticeScreenProps {
  isCustom?: boolean;
  stages: BreathStage[];
  isVoiceEnabled: boolean;
  onChangeVoice: (enabled: boolean) => void;
  isSoundEnabled: boolean;
  cueSettings?: BreathCueSettingsProps;
  musicPlayer?: { pause: () => void; resume: () => void; stop: () => void };
  isVibrationEnabled: boolean;
  isExitConfirmationOpen?: boolean;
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
  'hold-out': '#6366F1',
  kapalabhati: '#F97316',
  bhastrika: '#F97316',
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
  isCustom = false,
  stages,
  isVoiceEnabled,
  onChangeVoice,
  isSoundEnabled,
  cueSettings,
  musicPlayer,
  isVibrationEnabled,
  isExitConfirmationOpen = false,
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
  const [isPaused, setIsPaused] = useState(false);
  const [isPreparing, setIsPreparing] = useState(!isCustom);
  const [preparationKey, setPreparationKey] = useState(0);
  const [isTechniqueOpen, setIsTechniqueOpen] = useState(false);

  const completedRef = useRef(false);
  const isClosedRef = useRef(false);
  const pausedRef = useRef(false);
  const phaseElapsedMsRef = useRef(0);
  const sessionElapsedMsRef = useRef(0);
  const activeSinceRef = useRef<number | null>(null);
  const phaseTransitionRef = useRef<number | null>(null);
  const finishedNaturallyRef = useRef(false);
  const sphereScale = useMotionValue(getBreathSphereScale(flatPhases[0]?.phase.kind ?? 'recovery', 0, flatPhases[0]?.phase.durationSec ?? 0));
  const lastCueRef = useRef<number | null>(null);
  const voiceRef = useRef(isVoiceEnabled);
  voiceRef.current = isVoiceEnabled;
  const soundRef = useRef(isSoundEnabled);
  soundRef.current = isSoundEnabled;
  const vibrationRef = useRef(isVibrationEnabled);
  vibrationRef.current = isVibrationEnabled;

  const current = flatPhases[flatIndex];
  const nextStageKind = current ? stages[current.stageIndex + 1]?.kind : undefined;
  useEffect(() => {
    if (!nextStageKind || typeof Image === 'undefined') return;
    const images = getBreathPreparationImages(nextStageKind);
    // Warm both themes without changing the visible stage or its timer.
    const preloads = [images.light, images.dark].map(src => {
      const image = new Image();
      image.src = src;
      return image;
    });
    return () => { preloads.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, [nextStageKind]);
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

  // Monotonic, active-only time. Pauses and skipped portions do not count.
  const holdStatsRef = useRef({ max: 0, total: 0 });
  const circlesCompletedRef = useRef(0);
  const cycleIntactRef = useRef(true);

  const clearTransition = useCallback(() => {
    if (phaseTransitionRef.current !== null) {
      window.clearTimeout(phaseTransitionRef.current);
      phaseTransitionRef.current = null;
    }
  }, []);

  const settleTime = useCallback(() => {
    if (activeSinceRef.current === null || !phase) return;
    const now = performance.now();
    const elapsed = Math.max(0, now - activeSinceRef.current);
    const credited = Math.min(elapsed, Math.max(0, phase.durationSec * 1000 - phaseElapsedMsRef.current));
    phaseElapsedMsRef.current += credited;
    sessionElapsedMsRef.current += credited;
    activeSinceRef.current = now;
  }, [phase]);

  const recordPhase = useCallback((completed: boolean) => {
    settleTime();
    const elapsed = phaseElapsedMsRef.current / 1000;
    if (phase && isHoldPhase(phase.kind)) {
      holdStatsRef.current.max = Math.max(holdStatsRef.current.max, elapsed);
      holdStatsRef.current.total += elapsed;
    }
    if (!completed) cycleIntactRef.current = false;
    if (current && current.stage.cycles[current.cycleIndex].phases.slice(current.phaseIndexInCycle + 1).every(item => !Number.isFinite(item.durationSec) || item.durationSec <= 0)) {
      if (completed && cycleIntactRef.current && (isCustom ? !current.stage.cycles[current.cycleIndex].isPartial : current.cycleRound === current.cycleRounds)) circlesCompletedRef.current += 1;
      cycleIntactRef.current = true;
    }
    activeSinceRef.current = null;
    phaseElapsedMsRef.current = 0;
  }, [settleTime, phase, current, isCustom]);

  const advance = useCallback((natural = false) => {
    const currentEntry = flatPhases[flatIndex];
    if (!currentEntry || isClosedRef.current || completedRef.current) return;
    clearTransition();
    recordPhase(natural);

    if (flatIndex >= flatPhases.length - 1) {
      completedRef.current = true;
      finishedNaturallyRef.current = natural;
      breathCueEngine.close();
      musicPlayer?.stop();
      if (natural && soundRef.current) playFinalBreathBowl();
      else closeBreathAudio();
      triggerVibrate([40, 60, 90], vibrationRef.current);
      onComplete({
        totalPracticedSec: Math.floor(sessionElapsedMsRef.current / 1000),
        maxHoldSec: Math.floor(holdStatsRef.current.max),
        totalHoldSec: Math.floor(holdStatsRef.current.total),
        completedCircles: circlesCompletedRef.current,
      });
      return;
    }

    const nextEntry = flatPhases[flatIndex + 1];
    if (nextEntry.stageIndex !== currentEntry.stageIndex) {
      stopBreathVoice();
      setIsPreparing(true);
      setPreparationKey(key => key + 1);
    } else if (isVoiceEnabled && !pausedRef.current) {
      playBreathPhaseVoice(getBreathPhaseVoice(nextEntry, isCustom));
    }
    setFlatIndex(flatIndex + 1);
    setSecondsLeftInPhase(nextEntry.phase.durationSec);
    if (soundRef.current && !pausedRef.current) {
      if (nextEntry.stageIndex !== currentEntry.stageIndex) playBreathBowl(false);
      else if (!cueSettings) playBreathPhaseBell(nextEntry.phase.kind);
    }
    triggerVibrate(18, vibrationRef.current);
  }, [flatPhases, flatIndex, onComplete, recordPhase, clearTransition, isVoiceEnabled, isCustom, cueSettings, musicPlayer]);

  const pausePractice = useCallback(() => {
    if (pausedRef.current || completedRef.current || isClosedRef.current) return;
    pausedRef.current = true;
    settleTime();
    activeSinceRef.current = null;
    clearTransition();
    if (phase) setSecondsLeftInPhase(Math.max(0, Math.ceil(phase.durationSec - phaseElapsedMsRef.current / 1000)));
    setIsPaused(true);
    closeBreathAudio();
    breathCueEngine.close();
    musicPlayer?.pause();
    stopBreathVoice();
  }, [settleTime, clearTransition, phase, musicPlayer]);

  useEffect(() => {
    const onVisibility = () => { if (document.hidden) pausePractice(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pausePractice);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', pausePractice);
    };
  }, [pausePractice]);

  useEffect(() => {
    if (isExitConfirmationOpen) pausePractice();
  }, [isExitConfirmationOpen, pausePractice]);

  const voiceMountedRef = useRef(false);
  useEffect(() => {
    voiceMountedRef.current = true;
    return () => {
      voiceMountedRef.current = false;
      const voiceGeneration = getBreathVoiceGeneration();
      // Defer cleanup so StrictMode's development-only remount does not cancel Start.
      queueMicrotask(() => {
        if (!voiceMountedRef.current) stopBreathVoice(voiceGeneration);
      });
      clearTransition();
      if (!finishedNaturallyRef.current) closeBreathAudio();
      breathCueEngine.close();
      musicPlayer?.stop();
    };
  }, [clearTransition, musicPlayer]);

  useEffect(() => {
    if (!isVoiceEnabled) stopBreathVoice();
  }, [isVoiceEnabled]);

  // Sound only at phase boundaries, not on timer ticks or resume.
  useEffect(() => {
    if (!cueSettings || !isSoundEnabled) { lastCueRef.current = null; return; }
    if (isPreparing || isPaused || isExitConfirmationOpen || !phase || lastCueRef.current === flatIndex) return;
    lastCueRef.current = flatIndex;
    const cue = cuePhaseForKind(phase.kind);
    if (cue) breathCueEngine.play(cue, cueSettings.value.preset);
  }, [cueSettings, isSoundEnabled, isPreparing, isPaused, isExitConfirmationOpen, phase, flatIndex]);

  // No phase clock, pulse or first command starts until this stage introduction ends.
  useEffect(() => {
    if (!isPreparing || isPaused || isExitConfirmationOpen || !current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let token: number | undefined;
    const beginPhase = () => {
      if (cancelled || pausedRef.current || isClosedRef.current) return;
      if (voiceRef.current) playBreathPhaseVoice(getBreathPhaseVoice(current, isCustom));
      setIsPreparing(false);
    };
    if (voiceRef.current) token = playBreathVoiceSequence([getBreathStageVoice(current.stage.kind)], false, beginPhase);
    else timer = setTimeout(beginPhase, 1000);
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
      if (token !== undefined) stopBreathVoice(token);
    };
  }, [isPreparing, isPaused, isExitConfirmationOpen, current, preparationKey]);

  // Timer callbacks only update the clock; transition is separately cancellable.
  useEffect(() => {
    if (isPreparing || isPaused || !phase || isExitConfirmationOpen) return;
    pausedRef.current = false;
    activeSinceRef.current = performance.now();
    const tick = () => {
      if (pausedRef.current || isClosedRef.current || completedRef.current) return;
      settleTime();
      const remaining = Math.max(0, phase.durationSec * 1000 - phaseElapsedMsRef.current);
      setSecondsLeftInPhase(Math.ceil(remaining / 1000));
      if (remaining <= 0 && phaseTransitionRef.current === null) {
        phaseTransitionRef.current = window.setTimeout(() => {
          phaseTransitionRef.current = null;
          if (!pausedRef.current && !isClosedRef.current) advance(true);
        }, 0);
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => {
      window.clearInterval(id);
      clearTransition();
      settleTime();
      activeSinceRef.current = null;
    };
  }, [isPreparing, isPaused, isExitConfirmationOpen, phase, flatIndex, settleTime, clearTransition, advance]);

  useEffect(() => {
    if (isPreparing || isPaused || !phase || !isSoundEnabled || isExitConfirmationOpen) return;
    if (phase.kind === 'bhastrika') {
      let inhale = true;
      const pulse = () => {
        if (pausedRef.current || isClosedRef.current) return;
        playBhastrikaBreath(inhale);
        inhale = !inhale;
      };
      pulse();
      const id = window.setInterval(pulse, 750);
      return () => window.clearInterval(id);
    }
    if (phase.kind === 'kapalabhati') {
      const id = window.setInterval(() => {
        if (!pausedRef.current && !isClosedRef.current) playKapalabhatiPulse();
      }, 1000);
      return () => window.clearInterval(id);
    }
  }, [isPreparing, isPaused, phase, isSoundEnabled, isExitConfirmationOpen]);

  // Soft orientation pulse every 10s during holds
  useEffect(() => {
    if (isPreparing || isPaused || !phase || !isHoldPhase(phase.kind) || !isSoundEnabled) return;
    const id = window.setInterval(() => {
      if (!pausedRef.current && !isClosedRef.current) playHoldPulse();
    }, 10000);
    return () => window.clearInterval(id);
  }, [isPreparing, isPaused, phase, isSoundEnabled]);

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
    advance(false);
  };

  // Close practice: stop timers, oscillators and Wake Lock, reset to setup
  const handleClose = () => {
    isClosedRef.current = true;
    pausedRef.current = true;
    clearTransition();
    setIsPaused(true);
    if (wakeLockRef.current) {
      const lock = wakeLockRef.current;
      wakeLockRef.current = null;
      lock.release().catch(() => {});
    }
    closeBreathAudio();
    breathCueEngine.close();
    musicPlayer?.stop();
    stopBreathVoice();
    onExit();
  };

  const handleGoBackStage = () => {
    const currentStart = flatPhases.findIndex(entry => entry.stageIndex === current?.stageIndex);
    const targetStage = flatIndex === currentStart ? Math.max(0, (current?.stageIndex ?? 0) - 1) : (current?.stageIndex ?? 0);
    const target = flatPhases.findIndex(entry => entry.stageIndex === targetStage);
    const entry = flatPhases[target];
    if (!entry) return;
    clearTransition();
    recordPhase(false);
    cycleIntactRef.current = true;
    stopBreathVoice();
    setIsPreparing(true);
    setPreparationKey(key => key + 1);
    lastCueRef.current = null;
    setFlatIndex(target);
    setSecondsLeftInPhase(entry.phase.durationSec);
    if (soundRef.current && !pausedRef.current) playBreathBowl(false);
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
      advance(false);
      return;
    }
    const entry = flatPhases[target];
    clearTransition();
    recordPhase(false);
    cycleIntactRef.current = true;
    stopBreathVoice();
    setIsPreparing(true);
    setPreparationKey(key => key + 1);
    lastCueRef.current = null;
    setFlatIndex(target);
    setSecondsLeftInPhase(entry.phase.durationSec);
    if (soundRef.current && !pausedRef.current) playBreathBowl(false);
  };

  // Collapse technique hint when moving to another stage
  const stageKey = current?.stage.kind;
  useEffect(() => {
    setIsTechniqueOpen(false);
  }, [stageKey]);

  // Sample the very same active-only monotonic clock as the timer, not the
  // rounded seconds label. Each phase starts at its own exact endpoint, even
  // after skipping a zero-length phase or jumping back to a stage. Set the
  // new endpoint before paint, so the previous phase cannot flash through.
  useLayoutEffect(() => {
    if (!phase) return;
    let frame: number | null = null;
    const running = !isPreparing && !isPaused && !isExitConfirmationOpen;
    const draw = () => {
      const liveElapsed = running && activeSinceRef.current !== null
        ? Math.max(0, performance.now() - activeSinceRef.current) : 0;
      sphereScale.set(getBreathSphereScale(phase.kind, phaseElapsedMsRef.current + liveElapsed, phase.durationSec));
      if (running && typeof window.requestAnimationFrame === 'function') frame = window.requestAnimationFrame(draw);
    };
    draw();
    return () => { if (frame !== null) window.cancelAnimationFrame(frame); };
  }, [sphereScale, isPreparing, isPaused, isExitConfirmationOpen, phase, flatIndex, preparationKey]);

  if (!current || !phase || !stage) return null;

  const handleVoiceChange = (enabled: boolean) => {
    if (!enabled) {
      stopBreathVoice();
      // Keep a user-initiated or automatic pause intact, but end the intro wait.
      if (isPreparing) setIsPreparing(false);
    }
    onChangeVoice(enabled);
  };

  const settingsPanel = cueSettings && <BreathCueSettings value={cueSettings.value} music={cueSettings.music} stopPreviewSignal={isPaused} onChange={next => {
      if (isPreparing && isVoiceEnabled && !cueModeHasVoice(next.mode)) {
        stopBreathVoice();
        if (!isPaused) setIsPreparing(false);
      }
      cueSettings.onChange(next);
    }} />;

  if (isPreparing) {
    const startNow = () => {
      if (isExitConfirmationOpen || document.hidden) return;
      stopBreathVoice();
      if (isPaused && isSoundEnabled) { unlockBreathAudio(); if (cueSettings) breathCueEngine.unlock(); }
      if (isPaused) musicPlayer?.resume();
      pausedRef.current = false;
      setIsPaused(false);
      if (isVoiceEnabled) playBreathPhaseVoice(getBreathPhaseVoice(current, isCustom));
      setIsPreparing(false);
    };
    return (
      <div className="fixed inset-0 z-30 overflow-hidden bg-[#FDFBF7] dark:bg-[#0F172A] text-center">
        <div className="h-[100dvh] w-full max-w-lg mx-auto flex flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="self-end flex items-center gap-2">
            <BreathVoiceToggle enabled={isVoiceEnabled} onChange={handleVoiceChange} />
            <button type="button" onClick={handleClose} aria-label="Завершить практику" className="rounded-full px-3 py-1.5 text-sm font-bold text-slate-600 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">✕</button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {settingsPanel}
          <div className="flex flex-col items-center justify-center gap-2 py-2">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">Подготовка к этапу {stage.number} из 6</p>
            <h2 className="max-w-sm text-xl sm:text-2xl font-extrabold leading-tight text-slate-900 dark:text-slate-100">{stage.title}</h2>
            <BreathStageIllustration stage={stage} variant="preparation" preparationImages={getBreathPreparationImages(stage.kind)} />
            <p className="max-w-xs text-sm leading-snug text-slate-600 dark:text-slate-300">{isPaused ? 'Подготовка на паузе.' : 'Дыхательный цикл начнётся после вступления.'}</p>
          </div>
          </div>
          <div className="w-full max-w-sm mx-auto flex shrink-0 gap-2 pt-2">
            <button type="button" onClick={() => {
              if (isPaused) {
                if (isSoundEnabled) { unlockBreathAudio(); if (cueSettings) breathCueEngine.unlock(); }
                musicPlayer?.resume();
                pausedRef.current = false;
                setIsPaused(false);
              } else pausePractice();
            }} className="flex-1 min-w-0 rounded-2xl border border-orange-500 px-2 py-3 text-sm font-bold text-orange-700 dark:text-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">{isPaused ? 'Продолжить' : 'Пауза'}</button>
            <button type="button" onClick={startNow} disabled={isExitConfirmationOpen} className="flex-[2] min-w-0 rounded-2xl bg-orange-500 px-2 py-3 text-sm font-bold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Начать сейчас</button>
          </div>
        </div>
      </div>
    );
  }

  const phaseColor = isHoldPhase(phase.kind) ? HOLD_ACCENT : PHASE_COLORS[phase.kind] ?? '#F97316';
  const stageNumber = stage.number;
  const stageProgress = stageTotalSec > 0 ? (stageElapsedSec + (phase.durationSec - secondsLeftInPhase)) / stageTotalSec : 0;

  const isHold = isHoldPhase(phase.kind);

  const nostrilLabel =
    phase.nostril === 'left' ? 'ЛЕВАЯ НОЗДРЯ' : phase.nostril === 'right' ? 'ПРАВАЯ НОЗДРЯ' : null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top: session progress + stage info */}
      <header className="shrink-0 px-4 pt-5 pb-3">
        <div className="max-h-[35dvh] overflow-y-auto overscroll-contain">{settingsPanel}</div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[12px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {isCustom ? `Круг ${stage.cycles.slice(0, current.cycleIndex).reduce((sum, cycle) => sum + cycle.rounds, 0) + current.cycleRound} из ${stage.cycles.reduce((sum, cycle) => sum + cycle.rounds, 0)}` : `Этап ${stageNumber}/6 • Круг ${current.cycleRound} из ${current.cycleRounds}`}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              −{formatBreathTime(sessionLeftSec)}
            </span>
            <BreathVoiceToggle enabled={isVoiceEnabled} onChange={handleVoiceChange} />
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

        {/* Compact access keeps the phase animation unobstructed. */}
        {!isCustom && <div className="flex items-center gap-4 flex-wrap mt-1.5">
          <button
          type="button"
          onClick={() => setIsTechniqueOpen((prev) => !prev)}
          aria-expanded={isTechniqueOpen}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-400 hover:text-orange-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded"
        >
          <Info className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          <span>Техника этапа</span>
          {isTechniqueOpen ? (
            <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.2} />
          )}
        </button>
          <BreathStageIllustration stage={stage} variant="button" />
        </div>}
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
              scale: sphereScale,
              background: `radial-gradient(circle at 38% 34%, ${phaseColor}14 0%, ${phaseColor}30 55%, ${phaseColor}55 100%)`,
              border: `2px solid ${phaseColor}55`,
              boxShadow: isHold
                ? `0 0 44px ${HOLD_ACCENT}45, inset 0 0 30px ${HOLD_ACCENT}30`
                : `0 0 34px ${phaseColor}22`,
            }}
            animate={isHold && !isPaused && !isExitConfirmationOpen
              ? { boxShadow: [`0 0 34px ${HOLD_ACCENT}35, inset 0 0 24px ${HOLD_ACCENT}22`, `0 0 48px ${HOLD_ACCENT}55, inset 0 0 34px ${HOLD_ACCENT}35`, `0 0 34px ${HOLD_ACCENT}35, inset 0 0 24px ${HOLD_ACCENT}22`], transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } }
              : { boxShadow: isHold ? `0 0 44px ${HOLD_ACCENT}45, inset 0 0 30px ${HOLD_ACCENT}30` : `0 0 34px ${phaseColor}22`, transition: { duration: 0 } }}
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
        {isHold && !isCustom && (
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
      <footer className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/70 dark:border-slate-800 px-3.5 max-[390px]:px-2 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2 max-[390px]:gap-1">
          {!isCustom && <button
            type="button"
            onClick={handleGoBackStage}
            aria-label="Назад к этапу"
            className="h-[50px] px-3 max-[390px]:px-1.5 max-[390px]:flex-1 max-[390px]:min-w-0 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:border dark:border-slate-700 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 max-[390px]:shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <SkipBack className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span className="max-[390px]:hidden">Назад к этапу</span>
            <span className="hidden max-[390px]:inline">Назад</span>
          </button>}

          <button
            type="button"
            onClick={() => {
              if (isPaused) {
                if (isSoundEnabled) { unlockBreathAudio(); if (cueSettings) breathCueEngine.unlock(); }
                if (isVoiceEnabled) playBreathVoiceSequence(['practice-resume']);
                musicPlayer?.resume();
                pausedRef.current = false;
                setIsPaused(false);
              } else {
                pausePractice();
              }
            }}
            className="flex-1 min-w-[110px] max-[390px]:flex-[1.4_1_0%] max-[390px]:min-w-0 h-[50px] px-4 max-[390px]:px-1 rounded-2xl text-[15px] font-bold inline-flex items-center justify-center gap-2 max-[390px]:gap-1 max-[390px]:text-[13px] bg-orange-500 hover:bg-orange-600 text-white shadow-[0_6px_18px_rgba(249,115,22,0.22)] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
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

          {!isCustom && <button
            type="button"
            onClick={handleSkipStage}
            aria-label="Пропустить этап"
            className="h-[50px] px-3 max-[390px]:px-1.5 max-[390px]:flex-1 max-[390px]:min-w-0 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:border dark:border-slate-700 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 max-[390px]:shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <span className="max-[390px]:hidden">Пропустить</span>
            <span className="hidden max-[390px]:inline">Далее</span>
            <SkipForward className="w-4 h-4 shrink-0" strokeWidth={2.2} />
          </button>}
        </div>
      </footer>
    </div>
  );
}
