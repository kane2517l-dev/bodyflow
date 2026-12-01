import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Heart,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MODE_THEMES } from '../types/workout';
import { GeneratedWorkout } from '../utils/workoutGenerator';
import {
  playCountdownBeep,
  playPhaseChangeBeep,
  playWorkoutCompleteChime,
  triggerLightHaptic,
  unlockAudio,
} from '../utils/sound';
import {
  BG_MUSIC_BASE_VOLUME,
  VOICE_CUES,
  VoiceCue,
  getCurrentMusicTargetVolume,
  getExerciseVoiceCue,
  getSetVoiceCue,
  playVoiceCue,
  playVoiceSequence,
  registerBackgroundMusicElement,
  stopVoice,
  unlockVoiceAudio,
  warmUpSpeech,
} from '../utils/speech';
import { getRandomQuote } from '../data/quotes';
import { ExerciseVisualizer } from './ExerciseVisualCard';

const CLOUDINARY_BASE_URL =
  'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto';
const CLOUDINARY_VIDEO_URL =
  'https://res.cloudinary.com/esaxqubt/video/upload/q_auto';
export const BG_MUSIC_URL =
  'https://res.cloudinary.com/esaxqubt/video/upload/v1795949824/bg-music.mp3.mp3';
export const MUSIC_STORAGE_KEY = 'bodyflow_music_enabled';

export function getStoredMusicEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(MUSIC_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // Ignore storage errors
  }
  return true;
}

interface WorkoutPlayerProps {
  workout: GeneratedWorkout;
  bgAudioRef?: RefObject<HTMLAudioElement | null>;
  musicTrackUrl?: string;
  isVoiceEnabled: boolean;
  onChangeVoiceEnabled: (enabled: boolean) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onExit: () => void;
  onComplete: (workout: GeneratedWorkout, shouldSpeakFinish?: boolean) => void;
}

type PlayerPhase = 'work' | 'rest' | 'completed';
type RestTarget = 'next-exercise' | 'next-set';

const FITNESS_REST_SEC = 45;

function parseSetsCount(reps: string | null): number {
  if (!reps) return 3;
  const match = reps.match(/^(\d+)\s*[xх×]/i);
  if (match) {
    const parsed = Number.parseInt(match[1], 10);
    if (parsed > 0 && parsed <= 10) return parsed;
  }
  return 3;
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WorkoutPlayer({
  workout,
  bgAudioRef,
  musicTrackUrl = BG_MUSIC_URL,
  isVoiceEnabled,
  onChangeVoiceEnabled,
  isFavorite,
  onToggleFavorite,
  onExit,
  onComplete,
}: WorkoutPlayerProps) {
  const totalExercises = workout.items.length;
  const isFitness = workout.mode === 'fitness';

  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [phase, setPhase] = useState<PlayerPhase>('work');
  const [restTarget, setRestTarget] = useState<RestTarget>('next-exercise');
  const [currentSet, setCurrentSet] = useState(1);

  const initialDuration = workout.items[0]?.exercise.durationSec ?? 45;
  const [secondsLeft, setSecondsLeft] = useState(initialDuration);
  const [phaseTotalSeconds, setPhaseTotalSeconds] = useState(initialDuration);

  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState<boolean>(() =>
    getStoredMusicEnabled()
  );
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [mediaStage, setMediaStage] = useState<'video' | 'image' | 'svg'>('video');
  const [restQuote, setRestQuote] = useState<string>(() => getRandomQuote());

  const completedNotifiedRef = useRef(false);
  const initialMountHandledRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioRef = bgAudioRef ?? localAudioRef;
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const isVoiceEnabledRef = useRef(isVoiceEnabled);
  isVoiceEnabledRef.current = isVoiceEnabled;
  const isVoiceActiveRef = useRef(!isMuted && isVoiceEnabled);
  isVoiceActiveRef.current = !isMuted && isVoiceEnabled;
  const isPausedOrDialogRef = useRef(isPaused || isExitConfirmOpen);
  isPausedOrDialogRef.current = isPaused || isExitConfirmOpen;

  const speakCues = useCallback((cues: VoiceCue[]) => {
    if (isMutedRef.current || !isVoiceEnabledRef.current) return;
    playVoiceSequence(cues);
  }, []);

  const currentItem = workout.items[exerciseIndex];
  const currentExercise = currentItem?.exercise;
  const fileName = currentExercise
    ? currentExercise.id.replace('-', '_-_')
    : '';
  const nextItem = workout.items[exerciseIndex + 1] ?? null;
  const totalSets = parseSetsCount(currentExercise?.reps ?? null);

  useEffect(() => {
    setMediaStage('video');
  }, [currentExercise?.id]);

  useEffect(() => {
    if (phase === 'rest') {
      setRestQuote((prev) => getRandomQuote(prev));
    }
  }, [phase, exerciseIndex, currentSet]);

  useEffect(() => {
    if (mediaStage !== 'video' || !videoRef.current) return;
    if (isPaused || isExitConfirmOpen) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
  }, [isPaused, isExitConfirmOpen, mediaStage, phase, currentExercise?.id]);

  const theme = MODE_THEMES[workout.mode];
  const accentStrong =
    workout.mode === 'sos'
      ? '#EA580C'
      : workout.mode === 'stretch'
        ? '#059669'
        : '#2563EB';
  const accentText =
    workout.mode === 'sos'
      ? 'var(--bf-sos-text)'
      : workout.mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  // Unlock Web Audio & warm up speech voices on mount, stop speech & reset music on unmount
  useEffect(() => {
    unlockAudio();
    warmUpSpeech();
    registerBackgroundMusicElement(audioRef.current, BG_MUSIC_BASE_VOLUME);
    return () => {
      stopVoice();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, [audioRef]);

  // Persist background music preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, String(isMusicEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [isMusicEnabled]);

  // Synchronize background music playback with workout state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    registerBackgroundMusicElement(audio, BG_MUSIC_BASE_VOLUME);
    try {
      audio.volume = getCurrentMusicTargetVolume();
    } catch {
      // Ignore read-only volume on iOS Safari
    }

    if (phase === 'completed') {
      audio.pause();
      audio.currentTime = 0;
      return;
    }

    if (!isPaused && !isExitConfirmOpen && isMusicEnabled) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPaused, isExitConfirmOpen, isMusicEnabled, phase, audioRef]);

  // Pause workout timer and stop background music when page becomes hidden
  useEffect(() => {
    if (typeof document === 'undefined' || phase === 'completed') return;

    const pauseOnHide = () => {
      setIsPaused(true);
      audioRef.current?.pause();
      videoRef.current?.pause();
      stopVoice();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseOnHide();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', pauseOnHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', pauseOnHide);
    };
  }, [phase, audioRef]);

  // Keep screen awake during active workout via Screen Wake Lock API
  const isWakeLockActive = phase !== 'completed' && !isPaused;

  useEffect(() => {
    let isCancelled = false;

    const releaseWakeLock = async () => {
      const currentLock = wakeLockRef.current;
      wakeLockRef.current = null;
      if (!currentLock) return;
      try {
        await currentLock.release();
      } catch {
        // Ignore errors if already released
      }
    };

    const requestWakeLock = async () => {
      if (isCancelled || !isWakeLockActive) return;
      if (
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator) ||
        typeof navigator.wakeLock?.request !== 'function'
      ) {
        return;
      }
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        return;
      }

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (isCancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
        sentinel.addEventListener('release', () => {
          if (wakeLockRef.current === sentinel) {
            wakeLockRef.current = null;
          }
        });
      } catch {
        // Wake Lock API unsupported, denied, or blocked by power-saver mode
      }
    };

    if (isWakeLockActive) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isWakeLockActive) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isCancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseWakeLock();
    };
  }, [isWakeLockActive]);

  // Keyboard Escape opens exit confirmation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (phase === 'completed') {
          onExit();
        } else {
          setIsExitConfirmOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, onExit]);

  // Notify parent once when workout completes
  useEffect(() => {
    if (phase === 'completed' && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      stopVoice();
      onComplete(workout, isVoiceActiveRef.current);
    }
  }, [phase, onComplete, workout]);

  // Immediately stop voice output on pause, exit modal, mute, or voice toggle off
  useEffect(() => {
    if (isPaused || isExitConfirmOpen || isMuted || !isVoiceEnabled) {
      stopVoice();
    }
  }, [isPaused, isExitConfirmOpen, isMuted, isVoiceEnabled]);

  // Voice coach: announce exercise start and rest transitions via Cloudinary MP3 queue
  useEffect(() => {
    if (phase === 'completed') return;
    if (!isVoiceActiveRef.current || isPausedOrDialogRef.current) return;

    // On initial mount right after clicking "Начать тренировку", App.tsx already
    // queued [VOICE_CUES.start, firstExerciseCue] synchronously inside the user gesture
    // to unlock iOS/Android audio — skip re-announcing exercise 0 here.
    if (!initialMountHandledRef.current && exerciseIndex === 0 && phase === 'work') {
      initialMountHandledRef.current = true;
      return;
    }
    initialMountHandledRef.current = true;

    if (phase === 'work' && currentExercise) {
      const exerciseCue = getExerciseVoiceCue(currentExercise);
      if (isFitness && currentSet > 1) {
        speakCues([getSetVoiceCue(currentSet), exerciseCue]);
      } else {
        speakCues([VOICE_CUES.start, exerciseCue]);
      }
    } else if (phase === 'rest') {
      if (isFitness && restTarget === 'next-set' && currentExercise) {
        speakCues([VOICE_CUES.restNextSet, getExerciseVoiceCue(currentExercise)]);
      } else if (nextItem) {
        speakCues([
          VOICE_CUES.restNextExercise,
          getExerciseVoiceCue(nextItem.exercise),
        ]);
      } else {
        speakCues([VOICE_CUES.rest]);
      }
    }
  }, [
    phase,
    exerciseIndex,
    currentSet,
    restTarget,
    isFitness,
    currentExercise,
    nextItem,
    speakCues,
  ]);

  // Voice coach: 3-second countdown before the end of a timed exercise
  useEffect(() => {
    if (
      phase === 'work' &&
      !isFitness &&
      secondsLeft === 3 &&
      !isPaused &&
      !isExitConfirmOpen &&
      !isMuted &&
      isVoiceEnabled
    ) {
      speakCues([VOICE_CUES.countdown]);
    }
  }, [
    secondsLeft,
    phase,
    isFitness,
    isPaused,
    isExitConfirmOpen,
    isMuted,
    isVoiceEnabled,
    speakCues,
  ]);

  // Determine whether the countdown timer should actively tick
  const isTimerActive =
    phase !== 'completed' &&
    !isPaused &&
    !isExitConfirmOpen &&
    (phase === 'rest' || !isFitness);

  // Main 1-second interval countdown
  useEffect(() => {
    if (!isTimerActive) return;

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;
        if (next >= 1 && next <= 3 && !isMutedRef.current) {
          playCountdownBeep();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isTimerActive]);

  // Handle phase completion when countdown hits 0
  useEffect(() => {
    if (phase === 'completed') return;
    if (isFitness && phase === 'work') return;
    if (secondsLeft > 0) return;

    if (phase === 'work') {
      // SOS / Stretch finished an exercise
      if (exerciseIndex >= totalExercises - 1) {
        if (!isMutedRef.current) playWorkoutCompleteChime();
        setPhase('completed');
        return;
      }

      if (!isMutedRef.current) playPhaseChangeBeep();
      const restDuration = currentExercise?.restSec ?? 15;
      setRestTarget('next-exercise');
      setPhase('rest');
      setPhaseTotalSeconds(restDuration);
      setSecondsLeft(restDuration);
    } else if (phase === 'rest') {
      if (isFitness && restTarget === 'next-set') {
        if (!isMutedRef.current) playPhaseChangeBeep();
        const fitnessRestDuration =
          currentExercise?.restSec ?? FITNESS_REST_SEC;
        setCurrentSet((prev) => prev + 1);
        setPhase('work');
        setPhaseTotalSeconds(fitnessRestDuration);
        setSecondsLeft(fitnessRestDuration);
        return;
      }

      const nextIdx = exerciseIndex + 1;
      if (nextIdx >= totalExercises) {
        if (!isMutedRef.current) playWorkoutCompleteChime();
        setPhase('completed');
        return;
      }

      if (!isMutedRef.current) playPhaseChangeBeep();
      const nextDuration = workout.items[nextIdx].exercise.durationSec;
      setExerciseIndex(nextIdx);
      setCurrentSet(1);
      setPhase('work');
      setPhaseTotalSeconds(nextDuration);
      setSecondsLeft(nextDuration);
    }
  }, [
    secondsLeft,
    phase,
    isFitness,
    restTarget,
    exerciseIndex,
    totalExercises,
    currentExercise,
    workout.items,
  ]);

  const handleToggleMute = () => {
    unlockVoiceAudio();
    const nextMuted = !isMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      stopVoice();
    }
  };

  const handleToggleVoice = () => {
    unlockAudio();
    const currentlyActive = isVoiceEnabled && !isMuted;
    if (currentlyActive) {
      isVoiceEnabledRef.current = false;
      onChangeVoiceEnabled(false);
      stopVoice();
    } else {
      isMutedRef.current = false;
      isVoiceEnabledRef.current = true;
      setIsMuted(false);
      onChangeVoiceEnabled(true);
      playVoiceCue(VOICE_CUES.voiceOn);
    }
  };

  const handleTestVoice = () => {
    unlockAudio();
    isMutedRef.current = false;
    isVoiceEnabledRef.current = true;
    setIsMuted(false);
    onChangeVoiceEnabled(true);
    playVoiceCue(VOICE_CUES.voiceOn);
  };

  const handleToggleMusic = () => {
    unlockAudio();
    const nextEnabled = !isMusicEnabled;
    setIsMusicEnabled(nextEnabled);

    const audio = audioRef.current;
    if (!audio) return;
    registerBackgroundMusicElement(audio, BG_MUSIC_BASE_VOLUME);
    try {
      audio.volume = getCurrentMusicTargetVolume();
    } catch {
      // Ignore read-only volume on iOS Safari
    }

    if (nextEnabled) {
      if (!isPaused && !isExitConfirmOpen && phase !== 'completed') {
        audio.play().catch(() => {});
      }
    } else {
      audio.pause();
    }
  };

  const handleTogglePause = () => {
    unlockAudio();
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    if (nextPaused) {
      stopVoice();
      audioRef.current?.pause();
    } else {
      if (!isMutedRef.current && isVoiceEnabledRef.current) {
        playVoiceCue(VOICE_CUES.start);
      } else {
        unlockVoiceAudio();
      }
      if (isMusicEnabled && audioRef.current) {
        try {
          audioRef.current.volume = getCurrentMusicTargetVolume();
        } catch {
          // Ignore read-only volume on iOS Safari
        }
        audioRef.current.play().catch(() => {});
      }
    }
  };

  const handleFitnessSetDone = () => {
    unlockAudio();
    const fitnessRestDuration = currentExercise?.restSec ?? FITNESS_REST_SEC;

    if (currentSet < totalSets) {
      if (!isMutedRef.current) playPhaseChangeBeep();
      setRestTarget('next-set');
      setPhase('rest');
      setIsPaused(false);
      setPhaseTotalSeconds(fitnessRestDuration);
      setSecondsLeft(fitnessRestDuration);
      return;
    }

    // Completed all sets for current exercise
    if (exerciseIndex >= totalExercises - 1) {
      if (!isMutedRef.current) playWorkoutCompleteChime();
      setPhase('completed');
      return;
    }

    if (!isMutedRef.current) playPhaseChangeBeep();
    setRestTarget('next-exercise');
    setPhase('rest');
    setIsPaused(false);
    setPhaseTotalSeconds(fitnessRestDuration);
    setSecondsLeft(fitnessRestDuration);
  };

  const handlePrevious = () => {
    unlockAudio();

    if (phase === 'rest') {
      if (!isMutedRef.current) playPhaseChangeBeep();
      // Return to current exercise work phase
      const duration = currentExercise?.durationSec ?? 45;
      setPhase('work');
      setIsPaused(false);
      setPhaseTotalSeconds(duration);
      setSecondsLeft(duration);
      return;
    }

    if (isFitness && currentSet > 1) {
      if (!isMutedRef.current) playPhaseChangeBeep();
      setCurrentSet((prev) => prev - 1);
      setIsPaused(false);
      return;
    }

    if (exerciseIndex > 0) {
      if (!isMutedRef.current) playPhaseChangeBeep();
      const prevIdx = exerciseIndex - 1;
      const prevDuration = workout.items[prevIdx].exercise.durationSec;
      setExerciseIndex(prevIdx);
      setCurrentSet(1);
      setPhase('work');
      setIsPaused(false);
      setPhaseTotalSeconds(prevDuration);
      setSecondsLeft(prevDuration);
    } else if (!isFitness && currentExercise) {
      // Restart first exercise timer
      setSecondsLeft(currentExercise.durationSec);
      setPhaseTotalSeconds(currentExercise.durationSec);
      setIsPaused(false);
    }
  };

  const handleSkip = () => {
    unlockAudio();

    if (phase === 'rest') {
      if (isFitness && restTarget === 'next-set') {
        if (!isMutedRef.current) playPhaseChangeBeep();
        setCurrentSet((prev) => prev + 1);
        setPhase('work');
        setIsPaused(false);
        return;
      }

      const nextIdx = exerciseIndex + 1;
      if (nextIdx >= totalExercises) {
        if (!isMutedRef.current) playWorkoutCompleteChime();
        setPhase('completed');
        return;
      }
      if (!isMutedRef.current) playPhaseChangeBeep();
      const nextDuration = workout.items[nextIdx].exercise.durationSec;
      setExerciseIndex(nextIdx);
      setCurrentSet(1);
      setPhase('work');
      setIsPaused(false);
      setPhaseTotalSeconds(nextDuration);
      setSecondsLeft(nextDuration);
      return;
    }

    // Skip current exercise directly to next exercise (or complete)
    if (exerciseIndex >= totalExercises - 1) {
      if (!isMutedRef.current) playWorkoutCompleteChime();
      setPhase('completed');
      return;
    }

    if (!isMutedRef.current) playPhaseChangeBeep();
    const nextIdx = exerciseIndex + 1;
    const nextDuration = workout.items[nextIdx].exercise.durationSec;
    setExerciseIndex(nextIdx);
    setCurrentSet(1);
    setPhase('work');
    setIsPaused(false);
    setPhaseTotalSeconds(nextDuration);
    setSecondsLeft(nextDuration);
  };

  // Circular timer SVG math
  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress =
    phaseTotalSeconds > 0
      ? Math.max(0, Math.min(1, secondsLeft / phaseTotalSeconds))
      : 0;
  const ringDashOffset = ringCircumference * (1 - ringProgress);
  const isFinalCountdown =
    (phase === 'rest' || !isFitness) && secondsLeft > 0 && secondsLeft <= 3;

  // Overall progress bar percentage
  const overallProgress =
    phase === 'completed'
      ? 100
      : Math.round(((exerciseIndex + (phase === 'rest' ? 0.5 : 0.15)) / totalExercises) * 100);

  if (phase === 'completed') {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col min-h-dvh sm:min-h-[740px] bg-[var(--bf-bg-app)] dark:bg-slate-900 relative transition-colors"
    >
      {/* Background workout music (fallback if not provided by App) */}
      {!bgAudioRef && (
        <audio
          ref={localAudioRef}
          src={musicTrackUrl}
          loop
          preload="auto"
          className="hidden"
        />
      )}

      {/* 1. Top Bar: Close, Favorite, Exercise Progress + Bar, Music, Voice, Mute */}
      <header className="sticky top-0 z-20 bg-[#F8FAFC]/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 transition-colors">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-2.5">
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsExitConfirmOpen(true)}
              aria-label="Закрыть плеер"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerLightHaptic();
                onToggleFavorite();
              }}
              aria-label={
                isFavorite
                  ? 'Убрать комплекс из избранного'
                  : 'Добавить комплекс в избранное'
              }
              aria-pressed={isFavorite}
              title={isFavorite ? 'В избранном' : 'В избранное'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                isFavorite
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35 text-rose-500'
                  : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Heart
                className={`w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] transition-transform ${
                  isFavorite ? 'fill-rose-500 text-rose-500 scale-105' : ''
                }`}
                strokeWidth={2.2}
              />
            </button>
          </div>

          <div className="flex-1 text-center min-w-0 px-0.5">
            <p className="text-[12.5px] sm:text-[13px] font-extrabold text-slate-900 dark:text-slate-50 tabular-nums truncate">
              Упражнение {exerciseIndex + 1} из {totalExercises}
            </p>
            <p className="text-[11px] sm:text-[11.5px] font-semibold text-slate-400 dark:text-slate-400 truncate">
              {phase === 'rest' ? 'Отдых' : workout.title}
            </p>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMusic}
              aria-label={
                isMusicEnabled
                  ? 'Выключить фоновую музыку'
                  : 'Включить фоновую музыку'
              }
              aria-pressed={isMusicEnabled}
              title={
                isMusicEnabled
                  ? 'Фоновая музыка включена'
                  : 'Фоновая музыка выключена'
              }
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                !isMusicEnabled
                  ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 text-slate-400 dark:text-slate-500'
                  : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Music
                className={`w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] transition-opacity ${
                  isMusicEnabled ? 'opacity-100' : 'opacity-45'
                }`}
                strokeWidth={2.2}
              />
              {!isMusicEnabled && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[18px] sm:w-[20px] h-[1.8px] bg-current rounded-full -rotate-45 opacity-80"
                />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={
                isVoiceEnabled
                  ? 'Выключить голосового помощника'
                  : 'Включить голосового помощника'
              }
              aria-pressed={isVoiceEnabled && !isMuted}
              title={
                isVoiceEnabled
                  ? 'Голосовой помощник включён'
                  : 'Голосовой помощник выключен'
              }
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                !isVoiceEnabled || isMuted
                  ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 text-slate-400 dark:text-slate-500'
                  : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {isVoiceEnabled && !isMuted ? (
                <Mic className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px]" strokeWidth={2.2} />
              ) : (
                <MicOff className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px]" strokeWidth={2.2} />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
              aria-pressed={!isMuted}
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                isMuted
                  ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 text-slate-400 dark:text-slate-500'
                  : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px]" strokeWidth={2.2} />
              ) : (
                <Volume2 className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px]" strokeWidth={2.2} />
              )}
            </button>
          </div>
        </div>

        {/* Segmented Step Progress Bar */}
        <div
          className="w-full h-1.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={overallProgress}
        >
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: accentStrong }}
            initial={false}
            animate={{ width: `${overallProgress}%` }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </header>

      {/* 2. Center Screen: Visual Placeholder + Name + Cues + Timer */}
      <main className="flex-1 flex flex-col justify-between px-4 pt-3.5 pb-4 gap-3.5">
        <AnimatePresence mode="wait">
          {phase === 'rest' ? (
            <motion.div
              key={`rest-${exerciseIndex}-${currentSet}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col justify-between gap-4"
            >
              {/* Calm Rest Visual & Circular Countdown */}
              <div className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.28)] p-5 flex flex-col items-center text-center">
                <p
                  className="text-xs font-extrabold tracking-wide mb-1"
                  style={{ color: accentText }}
                >
                  {isFitness && restTarget === 'next-set'
                    ? 'Отдых между подходами'
                    : 'Восстановление'}
                </p>
                <h2 className="text-[22px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight mb-4">
                  Отдых
                </h2>

                {/* Circular Countdown Timer */}
                <div className="relative w-[156px] h-[156px] flex items-center justify-center mb-2">
                  <svg
                    viewBox="0 0 144 144"
                    className="w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="72"
                      cy="72"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--bf-ring-track)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r={ringRadius}
                      fill="none"
                      stroke={isFinalCountdown ? '#F97316' : accentStrong}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      style={{
                        transition: 'stroke-dashoffset 320ms linear, stroke 180ms ease',
                      }}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className={`text-[36px] font-extrabold tabular-nums tracking-tight leading-none transition-colors ${
                        isFinalCountdown
                          ? 'text-[#EA580C] dark:text-orange-400'
                          : 'text-slate-900 dark:text-slate-50'
                      }`}
                    >
                      {formatTime(secondsLeft)}
                    </span>
                    <span className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-400 mt-1">
                      {isPaused ? 'На паузе' : 'Спокойный вдох'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Next Up Preview Card + Motivational Quote */}
              <div className="space-y-3">
                <div className="bg-white dark:bg-slate-800/90 rounded-[22px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.24)] p-4">
                  <p className="text-xs font-bold text-slate-400 dark:text-slate-400 mb-1">
                    Далее
                  </p>
                  {isFitness && restTarget === 'next-set' ? (
                    <>
                      <h3 className="text-[16px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                        {currentExercise?.name}
                      </h3>
                      <p
                        className="text-[13px] font-bold mt-1 tabular-nums"
                        style={{ color: accentText }}
                      >
                        Подход {currentSet + 1} из {totalSets} · {currentExercise?.reps}
                      </p>
                    </>
                  ) : nextItem ? (
                    <>
                      <h3 className="text-[16px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                        {nextItem.exercise.name}
                      </h3>
                      <p className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {nextItem.exercise.reps
                          ? `${nextItem.exercise.reps}`
                          : `${nextItem.exercise.durationSec} сек`}
                      </p>
                      <p className="text-[12.5px] text-slate-500 dark:text-slate-300 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/70 leading-relaxed">
                        {nextItem.exercise.cues[0]}
                      </p>
                    </>
                  ) : null}
                </div>

                <p className="px-3 text-center text-[12.5px] italic font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  «{restQuote}»
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`work-${exerciseIndex}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col gap-3.5"
            >
              {/* 4:3 Exercise Visualization: Cloudinary video -> image -> ExerciseVisualizer */}
              {currentExercise && (
                <div
                  className={`relative w-full aspect-[4/3] rounded-[22px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_14px_rgba(0,0,0,0.28)] overflow-hidden ${
                    mediaStage === 'svg'
                      ? 'bg-white dark:bg-slate-800/90'
                      : 'bg-white'
                  }`}
                >
                  {mediaStage === 'video' ? (
                    <video
                      key={currentExercise.id}
                      ref={videoRef}
                      src={`${CLOUDINARY_VIDEO_URL}/${fileName}.mp4`}
                      autoPlay
                      loop
                      muted
                      playsInline
                      onError={() => setMediaStage('image')}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : mediaStage === 'image' ? (
                    <img
                      key={currentExercise.id}
                      src={`${CLOUDINARY_BASE_URL}/${fileName}`}
                      alt={currentExercise.name}
                      referrerPolicy="no-referrer"
                      onError={() => setMediaStage('svg')}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <motion.div
                      key={`fallback-${currentExercise.id}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className="w-full h-full"
                    >
                      <ExerciseVisualizer
                        exercise={currentExercise}
                        mode={workout.mode}
                        isPaused={isPaused || isExitConfirmOpen}
                        currentSet={currentSet}
                        totalSets={totalSets}
                        embedded
                      />
                    </motion.div>
                  )}
                </div>
              )}

              {/* Large Exercise Title + 2 Technique Cues */}
              <div className="space-y-2.5">
                <h1 className="text-[20px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug">
                  {currentExercise?.name}
                </h1>

                <div className="bg-white dark:bg-slate-800/90 rounded-[20px] border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-2">
                  {currentExercise?.cues.map((cue, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-[13px] text-slate-600 dark:text-slate-300 leading-snug"
                    >
                      <span
                        className="w-5 h-5 rounded-lg flex items-center justify-center text-[11px] font-extrabold shrink-0 mt-0.5 tabular-nums"
                        style={{
                          backgroundColor: theme.hexSoftBg,
                          color: accentText,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span>{cue}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timer / Fitness Sets Control Block */}
              <div className="mt-auto bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_14px_rgba(0,0,0,0.28)] p-4 flex flex-col items-center">
                {isFitness ? (
                  <div className="w-full space-y-3.5 text-center">
                    <div>
                      <p className="text-xs font-bold text-slate-400 dark:text-slate-400 tabular-nums mb-1">
                        Подход {currentSet} из {totalSets}
                      </p>
                      <div className="text-[32px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight tabular-nums leading-none">
                        {currentExercise?.reps ?? '3 x 12'}
                      </div>
                    </div>

                    {/* Visual set progress bars */}
                    <div className="flex items-center justify-center gap-1.5 max-w-[180px] mx-auto">
                      {Array.from({ length: totalSets }).map((_, idx) => {
                        const setNum = idx + 1;
                        const isDone = setNum < currentSet;
                        const isCurrent = setNum === currentSet;
                        return (
                          <div
                            key={setNum}
                            className="h-1.5 flex-1 rounded-full transition-colors"
                            style={{
                              backgroundColor: isDone
                                ? accentStrong
                                : isCurrent
                                  ? theme.hexLight
                                  : 'var(--bf-ring-track)',
                              border: isCurrent
                                ? `1px solid ${accentStrong}`
                                : 'none',
                            }}
                          />
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleFitnessSetDone}
                      className="w-full h-12 rounded-2xl text-[14.5px] font-bold text-white flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(37,99,235,0.22)] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-offset-slate-900"
                      style={{ backgroundColor: accentStrong }}
                    >
                      <Check className="w-[18px] h-[18px]" strokeWidth={2.6} />
                      <span>Подход выполнен</span>
                    </button>
                  </div>
                ) : (
                  <div className="relative w-[144px] h-[144px] flex items-center justify-center">
                    <svg
                      viewBox="0 0 144 144"
                      className="w-full h-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="72"
                        cy="72"
                        r={ringRadius}
                        fill="none"
                        stroke="var(--bf-ring-track)"
                        strokeWidth="8"
                      />
                      <circle
                        cx="72"
                        cy="72"
                        r={ringRadius}
                        fill="none"
                        stroke={isFinalCountdown ? '#F97316' : accentStrong}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringDashOffset}
                        style={{
                          transition:
                            'stroke-dashoffset 320ms linear, stroke 180ms ease',
                        }}
                      />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className={`text-[34px] font-extrabold tabular-nums tracking-tight leading-none transition-colors ${
                          isFinalCountdown
                            ? 'text-[#EA580C] dark:text-orange-400'
                            : 'text-slate-900 dark:text-slate-50'
                        }`}
                      >
                        {formatTime(secondsLeft)}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-400 mt-1">
                        {isPaused ? 'На паузе' : 'Осталось'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 4. Bottom Control Bar: Back, Pause/Start, Skip + Voice Test */}
      <footer className="sticky bottom-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-3.5 pt-2.5 pb-safe transition-colors">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrevious}
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <SkipBack className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span>Назад</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className={`flex-1 min-w-[116px] h-[50px] px-4 rounded-2xl text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(15,23,42,0.12)] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
              isPaused
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-white'
            }`}
            style={isPaused ? undefined : { backgroundColor: accentStrong }}
          >
            {isPaused ? (
              <>
                <Play className="w-[18px] h-[18px] fill-current shrink-0" strokeWidth={2} />
                <span>Старт</span>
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
            onClick={handleSkip}
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <span>Пропустить</span>
            <SkipForward className="w-4 h-4 shrink-0" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={handleTestVoice}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11.5px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <Mic className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>Тест голоса</span>
          </button>
        </div>
      </footer>

      {/* Exit Confirmation Modal: "Прервать тренировку?" */}
      <AnimatePresence>
        {isExitConfirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-confirm-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsExitConfirmOpen(false)}
              className="absolute inset-0 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-[340px] bg-white dark:bg-slate-900 rounded-[24px] shadow-[0_20px_50px_rgba(15,23,42,0.22)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.55)] border border-slate-200/80 dark:border-slate-700/80 p-5 text-center"
            >
              <h2
                id="exit-confirm-title"
                className="text-[18px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight mb-1.5"
              >
                Прервать тренировку?
              </h2>
              <p className="text-[13.5px] text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
                Текущий прогресс комплекса не будет сохранён.
              </p>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsExitConfirmOpen(false)}
                  className="w-full h-12 rounded-2xl text-sm font-bold text-white active:scale-[0.985] transition-all"
                  style={{ backgroundColor: accentStrong }}
                >
                  Продолжить
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (audioRef.current) {
                      audioRef.current.pause();
                      audioRef.current.currentTime = 0;
                    }
                    setIsExitConfirmOpen(false);
                    onExit();
                  }}
                  className="w-full h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold active:scale-[0.985] transition-all"
                >
                  Прервать и выйти
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
