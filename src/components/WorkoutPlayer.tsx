import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronUp,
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
import { GeneratedWorkout } from '../utils/workoutGenerator';
import {
  playCountdownBeep,
  playRestStartCue,
  playWorkStartCue,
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
  playVoiceMp3Once,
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
const AUTHOR_PORTRAIT_URL =
  'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto/author-konstantin';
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

  const isFullBodyWorkout = workout.zoneId === 'full-body';
  const [isIntroPreparing, setIsIntroPreparing] = useState<boolean>(
    () => isFullBodyWorkout && isVoiceEnabled
  );
  const [isAuthorPhotoError, setIsAuthorPhotoError] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState<boolean>(() =>
    getStoredMusicEnabled()
  );
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [mediaStage, setMediaStage] = useState<'video' | 'image' | 'svg'>('video');
  const [restQuote, setRestQuote] = useState<string>(() => getRandomQuote());
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const completedNotifiedRef = useRef(false);
  const initialMountHandledRef = useRef(false);
  const cancelIntroRef = useRef<(() => void) | null>(null);
  const firstExerciseRef = useRef(workout.items[0]?.exercise ?? null);
  firstExerciseRef.current = workout.items[0]?.exercise ?? null;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearMediaTimeout = () => { if (mediaTimeoutRef.current !== null) clearTimeout(mediaTimeoutRef.current); mediaTimeoutRef.current = null; };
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
  const nextItem = workout.items[exerciseIndex + 1] ?? null;
  const totalSets = parseSetsCount(currentExercise?.reps ?? null);

  // During rest, preview the upcoming exercise in the same media frame
  const displayExercise =
    phase === 'rest'
      ? isFitness && restTarget === 'next-set'
        ? currentExercise
        : nextItem?.exercise ?? currentExercise
      : currentExercise;
  const displayFileName = displayExercise
    ? displayExercise.id.replace('-', '_-_')
    : '';

  useEffect(() => {
    setMediaStage('video');
  }, [displayExercise?.id]);

  // Remote exercise media may stall without an error on restricted networks.
  useEffect(() => {
    if (isIntroPreparing || !displayExercise || mediaStage === 'svg') return;
    clearMediaTimeout();
    mediaTimeoutRef.current = setTimeout(() => {
      setMediaStage(previous => previous === 'video' ? 'image' : 'svg');
    }, 10000);
    return clearMediaTimeout;
  }, [displayExercise?.id, mediaStage, isIntroPreparing]);

  useEffect(() => {
    setIsDescriptionExpanded(false);
  }, [exerciseIndex, phase]);

  useEffect(() => {
    if (phase === 'rest') {
      setRestQuote((prev) => getRandomQuote(prev));
    }
  }, [phase, exerciseIndex, currentSet]);

  useEffect(() => {
    if (isIntroPreparing || mediaStage !== 'video' || !videoRef.current) return;
    if (isPaused || isExitConfirmOpen) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
  }, [isIntroPreparing, isPaused, isExitConfirmOpen, mediaStage, phase, displayExercise?.id]);

  const accentStrong =
    workout.mode === 'sos'
      ? '#EA580C'
      : workout.mode === 'stretch'
        ? '#059669'
        : '#2563EB';

  // Unlock Web Audio & warm up speech voices on mount, stop speech & reset music on unmount
  useEffect(() => {
    unlockAudio();
    warmUpSpeech();
    registerBackgroundMusicElement(audioRef.current, BG_MUSIC_BASE_VOLUME);
    return () => {
      cancelIntroRef.current?.();
      cancelIntroRef.current = null;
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

  const dismissIntroImmediately = useCallback(() => {
    cancelIntroRef.current?.();
    cancelIntroRef.current = null;
    stopVoice();
    setIsIntroPreparing(false);
  }, []);

  const handleCloseIntroToHome = useCallback(() => {
    cancelIntroRef.current?.();
    cancelIntroRef.current = null;
    stopVoice();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    onExit();
  }, [audioRef, onExit]);

  // Keyboard Escape exits intro splash or toggles exit confirmation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (phase === 'completed') {
          onExit();
        } else if (isIntroPreparing) {
          handleCloseIntroToHome();
        } else {
          setIsExitConfirmOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isIntroPreparing, onExit, handleCloseIntroToHome]);

  // Notify parent once when workout completes
  useEffect(() => {
    if (phase === 'completed' && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      stopVoice();
      onComplete(workout, isVoiceActiveRef.current);
    }
  }, [phase, onComplete, workout]);

  // Immediately stop voice output and clear intro wait on pause, exit modal, mute, or voice toggle off
  useEffect(() => {
    if (isPaused || isExitConfirmOpen || isMuted || !isVoiceEnabled) {
      dismissIntroImmediately();
    }
  }, [isPaused, isExitConfirmOpen, isMuted, isVoiceEnabled, dismissIntroImmediately]);

  // Full-screen author voice greeting before starting 1st exercise of full-body scenario
  useEffect(() => {
    if (!isIntroPreparing) return;
    if (!isVoiceActiveRef.current || isPausedOrDialogRef.current) {
      setIsIntroPreparing(false);
      return;
    }

    const cancelIntro = playVoiceMp3Once(
      VOICE_CUES.introFullBody.ids[0],
      (outcome) => {
        cancelIntroRef.current = null;
        if (outcome === 'cancelled') return;

        setIsIntroPreparing(false);

        if (!isVoiceActiveRef.current || isPausedOrDialogRef.current) return;

        const firstExercise = firstExerciseRef.current;
        if (outcome === 'ended') {
          if (firstExercise) {
            speakCues([getExerciseVoiceCue(firstExercise)]);
          }
        } else {
          // Missing MP3 or load error -> immediately fall back to standard start without blocking timer
          const fallbackCues = firstExercise
            ? [VOICE_CUES.start, getExerciseVoiceCue(firstExercise)]
            : [VOICE_CUES.start];
          speakCues(fallbackCues);
        }
      }
    );

    cancelIntroRef.current = cancelIntro;

    return () => {
      cancelIntro();
      if (cancelIntroRef.current === cancelIntro) {
        cancelIntroRef.current = null;
      }
    };
  }, [isIntroPreparing, speakCues]);

  // Voice coach: announce exercise start and rest transitions via Cloudinary MP3 queue
  useEffect(() => {
    if (phase === 'completed') return;
    if (!isVoiceActiveRef.current || isPausedOrDialogRef.current) return;

    // On initial mount right after clicking "Начать тренировку", App.tsx already
    // queued [VOICE_CUES.start, firstExerciseCue] synchronously inside the user gesture
    // (or the full-body intro effect handles exercise 0) — skip re-announcing exercise 0 here.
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
    !isIntroPreparing &&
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

      if (!isMutedRef.current) playRestStartCue();
      const restDuration = currentExercise?.restSec ?? 15;
      setRestTarget('next-exercise');
      setPhase('rest');
      setPhaseTotalSeconds(restDuration);
      setSecondsLeft(restDuration);
    } else if (phase === 'rest') {
      if (isFitness && restTarget === 'next-set') {
        if (!isMutedRef.current) playWorkStartCue();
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

      if (!isMutedRef.current) playWorkStartCue();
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
      if (!isMutedRef.current) playRestStartCue();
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

    if (!isMutedRef.current) playRestStartCue();
    setRestTarget('next-exercise');
    setPhase('rest');
    setIsPaused(false);
    setPhaseTotalSeconds(fitnessRestDuration);
    setSecondsLeft(fitnessRestDuration);
  };

  const handleSkipIntro = () => {
    if (!isIntroPreparing) return;
    unlockAudio();
    triggerLightHaptic();
    dismissIntroImmediately();
    const firstExercise = firstExerciseRef.current;
    if (firstExercise && !isMutedRef.current && isVoiceEnabledRef.current) {
      speakCues([getExerciseVoiceCue(firstExercise)]);
    }
  };

  const handlePrevious = () => {
    unlockAudio();
    if (isIntroPreparing) {
      dismissIntroImmediately();
    }

    if (phase === 'rest') {
      if (!isMutedRef.current) playWorkStartCue();
      // Return to current exercise work phase
      const duration = currentExercise?.durationSec ?? 45;
      setPhase('work');
      setIsPaused(false);
      setPhaseTotalSeconds(duration);
      setSecondsLeft(duration);
      return;
    }

    if (isFitness && currentSet > 1) {
      if (!isMutedRef.current) playWorkStartCue();
      setCurrentSet((prev) => prev - 1);
      setIsPaused(false);
      return;
    }

    if (exerciseIndex > 0) {
      if (!isMutedRef.current) playWorkStartCue();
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
    if (isIntroPreparing) {
      dismissIntroImmediately();
    }

    if (phase === 'rest') {
      if (isFitness && restTarget === 'next-set') {
        if (!isMutedRef.current) playWorkStartCue();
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
      if (!isMutedRef.current) playWorkStartCue();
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

    if (!isMutedRef.current) playWorkStartCue();
    const nextIdx = exerciseIndex + 1;
    const nextDuration = workout.items[nextIdx].exercise.durationSec;
    setExerciseIndex(nextIdx);
    setCurrentSet(1);
    setPhase('work');
    setIsPaused(false);
    setPhaseTotalSeconds(nextDuration);
    setSecondsLeft(nextDuration);
  };

  // Compact glassmorphic timer SVG math
  const isRestPhase = phase === 'rest';
  const compactRingRadius = 16;
  const compactRingCircumference = 2 * Math.PI * compactRingRadius;
  const timedRingProgress =
    phaseTotalSeconds > 0
      ? Math.max(0, Math.min(1, secondsLeft / phaseTotalSeconds))
      : 0;
  const compactRingProgress =
    !isRestPhase && isFitness
      ? totalSets > 0
        ? Math.max(0, Math.min(1, currentSet / totalSets))
        : 1
      : timedRingProgress;
  const compactRingDashOffset =
    compactRingCircumference * (1 - compactRingProgress);

  // Emerald-teal accent during Rest, warm orange (#F97316) during Work
  const timerAccentStroke = isRestPhase ? '#10B981' : '#F97316';
  const phaseBadgeLabel = isRestPhase
    ? isPaused
      ? 'Отдых · пауза'
      : 'Отдых'
    : isFitness
      ? `Подход ${currentSet}/${totalSets}`
      : isPaused
        ? 'Пауза'
        : 'Работа';

  const fitnessRepsText = currentExercise?.reps ?? '3 x 12';
  const techniqueDescription = currentExercise
    ? currentExercise.cues.join(' ')
    : '';

  // Overall progress bar percentage
  const overallProgress =
    phase === 'completed'
      ? 100
      : Math.round(
          ((exerciseIndex + (phase === 'rest' ? 0.5 : 0.15)) / totalExercises) *
            100
        );

  if (phase === 'completed') {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[100dvh] sm:min-h-[740px] flex-1 flex flex-col justify-between bg-[var(--bf-bg-app)] dark:bg-slate-900 relative transition-colors"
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

      {/* Full-Screen Author Greeting Splash (completely replaces workout UI while voice-intro-fullbody plays) */}
      <AnimatePresence>
        {isIntroPreparing && (
          <motion.div
            key="author-intro-splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 bg-gradient-to-b from-white via-[#FFF9F5] to-[#FFF2E8] flex flex-col items-center justify-center px-6 text-center"
          >
            {/* Minimal Top-Left Close Button -> Stops Audio & Returns Home */}
            <button
              type="button"
              onClick={handleCloseIntroToHome}
              aria-label="Закрыть приветствие и вернуться на главную"
              className="absolute top-5 left-5 w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-slate-100 text-slate-500 hover:text-slate-700 flex items-center justify-center active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <X className="w-5 h-5" strokeWidth={2.2} />
            </button>

            {/* Centered Author Portrait with Soft Orange Voice Pulse */}
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full bg-orange-400/15 animate-pulse"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full border-2 border-orange-400/35 bg-orange-400/10 animate-ping [animation-duration:2.4s]"
              />
              <div className="relative z-10 rounded-full ring-4 ring-orange-400/25">
                {!isAuthorPhotoError ? (
                  <img
                    src={AUTHOR_PORTRAIT_URL}
                    alt="Автор приложения Константин"
                    referrerPolicy="no-referrer"
                    onError={() => setIsAuthorPhotoError(true)}
                    className="w-44 h-44 sm:w-52 sm:h-52 rounded-full object-cover object-top border-4 border-white shadow-xl select-none"
                  />
                ) : (
                  <div
                    aria-label="Автор приложения Константин"
                    className="w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 border-white shadow-xl bg-gradient-to-br from-orange-100 via-orange-50 to-amber-100 flex items-center justify-center text-orange-600 text-6xl font-extrabold select-none"
                  >
                    К
                  </div>
                )}
              </div>
            </div>

            {/* Two-Line Author Caption */}
            <h1 className="text-xl font-bold text-slate-900 mt-6 leading-snug">
              Автор приложения Константин
            </h1>
            <p className="text-sm text-orange-600 font-medium mt-1 leading-snug">
              (персональный тренер, нутрициолог)
            </p>

            {/* Skip Greeting & Start Complex Immediately */}
            <button
              type="button"
              onClick={handleSkipIntro}
              className="mt-8 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white text-sm font-semibold shadow-lg shadow-orange-500/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
            >
              <span>Пропустить и начать комплекс</span>
              <SkipForward className="w-4 h-4 shrink-0" strokeWidth={2.3} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Workout Interface (rendered only once intro greeting finishes or is skipped) */}
      {!isIntroPreparing && (
        <>
          {/* 1. Compact Top Bar: Close, Favorite, Exercise Progress + Bar, Music, Voice, Mute */}
          <header className="sticky top-0 z-20 shrink-0 bg-[#F8FAFC]/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 pt-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800 transition-colors">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-2">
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
              {isRestPhase ? 'Отдых' : workout.title}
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
            style={{ backgroundColor: isRestPhase ? '#10B981' : '#F97316' }}
            initial={false}
            animate={{ width: `${overallProgress}%` }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </header>

      {/* 2. Single-Screen Center Content: Media + Floating Glass Timer + Compact Description */}
      <main className="flex-1 flex flex-col justify-start px-3.5 sm:px-4 pt-2.5 pb-2 gap-2.5 min-h-0">
        {/* Media Frame with Embedded Glass Timer */}
        {displayExercise && (
          <div
            className={`relative w-full aspect-[4/3] max-h-[42dvh] sm:max-h-[320px] rounded-[22px] border shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_14px_rgba(0,0,0,0.28)] overflow-hidden shrink-0 transition-colors ${
              isRestPhase
                ? 'border-emerald-200/80 dark:border-emerald-500/35'
                : 'border-slate-200/80 dark:border-slate-700/80'
            } ${
              mediaStage === 'svg'
                ? 'bg-white dark:bg-slate-800/90'
                : 'bg-white'
            }`}
          >
            {mediaStage === 'video' ? (
              <video
                key={displayExercise.id}
                ref={videoRef}
                src={`${CLOUDINARY_VIDEO_URL}/${displayFileName}.mp4`}
                autoPlay
                loop
                muted
                playsInline
                onLoadedData={clearMediaTimeout}
                onError={() => { clearMediaTimeout(); setMediaStage('image'); }}
                className={`w-full h-full object-contain px-2 py-1 transition-opacity duration-200 ${
                  isRestPhase ? 'opacity-85' : 'opacity-100'
                }`}
              />
            ) : mediaStage === 'image' ? (
              <img
                key={displayExercise.id}
                src={`${CLOUDINARY_BASE_URL}/${displayFileName}`}
                alt={displayExercise.name}
                referrerPolicy="no-referrer"
                onLoad={clearMediaTimeout}
                onError={() => { clearMediaTimeout(); setMediaStage('svg'); }}
                className={`w-full h-full object-contain px-2 py-1 transition-opacity duration-200 ${
                  isRestPhase ? 'opacity-85' : 'opacity-100'
                }`}
              />
            ) : (
              <motion.div
                key={`fallback-${displayExercise.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full"
              >
                <ExerciseVisualizer
                  exercise={displayExercise}
                  mode={workout.mode}
                  isPaused={isPaused || isExitConfirmOpen}
                  currentSet={currentSet}
                  totalSets={totalSets}
                  embedded
                />
              </motion.div>
            )}

            {/* Subtle top-left badge during Rest to clarify upcoming preview */}
            {isRestPhase && (
              <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/90 dark:bg-emerald-950/80 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-500/35 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>
                  {isFitness && restTarget === 'next-set'
                    ? `Далее · подход ${currentSet + 1}/${totalSets}`
                    : 'Далее'}
                </span>
              </div>
            )}

            {/* Floating Glass Timer Capsule (Bottom-Left) */}
            <div className="absolute bottom-3 left-3 z-20 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-[0_6px_20px_-4px_rgba(15,23,42,0.08)] pl-2 pr-4 py-1.5 flex items-center gap-2.5">
              {/* Compact SVG Progress Ring with Centered Pulsing Status Dot */}
              <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 40 40"
                  className="w-full h-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="20"
                    cy="20"
                    r={compactRingRadius}
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="3"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r={compactRingRadius}
                    fill="none"
                    stroke={timerAccentStroke}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={compactRingCircumference}
                    strokeDashoffset={compactRingDashOffset}
                    style={{
                      transition:
                        'stroke-dashoffset 320ms linear, stroke 200ms ease',
                    }}
                  />
                </svg>
                <span
                  aria-hidden="true"
                  className="absolute w-2 h-2 rounded-full animate-pulse transition-colors"
                  style={{ backgroundColor: timerAccentStroke }}
                />
              </div>

              {/* Phase Micro-Label + Countdown */}
              <div className="flex flex-col">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider leading-none transition-colors"
                  style={{ color: timerAccentStroke }}
                >
                  {phaseBadgeLabel}
                </span>
                <span
                  className={`text-xl font-extrabold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 transition-colors ${
                    !isRestPhase && isFitness && fitnessRepsText.length > 8
                      ? 'text-base'
                      : ''
                  }`}
                >
                  {!isRestPhase && isFitness
                    ? fitnessRepsText
                    : formatTime(secondsLeft)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3. Compact Exercise Title + Expandable Description Below Media */}
        <AnimatePresence mode="wait">
          {isRestPhase ? (
            <motion.div
              key={`rest-info-${exerciseIndex}-${currentSet}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2 min-h-0"
            >
              <div className="bg-white dark:bg-slate-800/90 rounded-[20px] border border-emerald-200/70 dark:border-emerald-500/25 p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    {isFitness && restTarget === 'next-set'
                      ? 'Отдых между подходами'
                      : 'Отдых · далее'}
                  </span>
                  {displayExercise && (
                    <span className="text-[11.5px] font-bold text-slate-400 dark:text-slate-400 tabular-nums shrink-0">
                      {displayExercise.reps
                        ? displayExercise.reps
                        : `${displayExercise.durationSec} сек`}
                    </span>
                  )}
                </div>

                <h1 className="text-[17px] sm:text-[18px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug">
                  {displayExercise?.name}
                </h1>

                {displayExercise?.cues[0] && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug line-clamp-2 mt-1.5">
                    {displayExercise.cues[0]}
                  </p>
                )}
              </div>

              <p className="px-2 text-center text-[12px] italic font-medium text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                «{restQuote}»
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={`work-info-${exerciseIndex}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2 min-h-0"
            >
              <h1 className="text-[18px] sm:text-[19px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug">
                {currentExercise?.name}
              </h1>

              {/* Compact Tap-to-Expand Technique Card */}
              <button
                type="button"
                onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                aria-expanded={isDescriptionExpanded}
                className="w-full text-left bg-white dark:bg-slate-800/90 rounded-[18px] border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 transition-colors hover:border-slate-300 dark:hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <p
                  className={`text-sm text-slate-600 dark:text-slate-300 leading-snug ${
                    isDescriptionExpanded ? '' : 'line-clamp-3'
                  }`}
                >
                  {techniqueDescription}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                  <span>{isDescriptionExpanded ? 'Свернуть' : 'Полная техника'}</span>
                  {isDescriptionExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.4} />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.4} />
                  )}
                </span>
              </button>

              {/* Compact Fitness Set Completion Action */}
              {isFitness && (
                <button
                  type="button"
                  onClick={handleFitnessSetDone}
                  className="w-full h-11 rounded-2xl text-[14px] font-bold text-white flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(37,99,235,0.22)] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-offset-slate-900"
                  style={{ backgroundColor: accentStrong }}
                >
                  <Check className="w-[18px] h-[18px]" strokeWidth={2.6} />
                  <span>
                    Подход выполнен ({currentSet}/{totalSets})
                  </span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 4. Pinned Bottom Control Bar: Back, Pause/Continue, Skip */}
      <footer className="sticky bottom-0 z-20 shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-3.5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] transition-colors">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrevious}
            aria-label="Предыдущий шаг"
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <SkipBack className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span>Назад</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className={`flex-1 min-w-[120px] h-[50px] px-4 rounded-2xl text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(249,115,22,0.22)] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
              isPaused
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.16)]'
                : 'bg-orange-500 hover:bg-orange-600 text-white'
            }`}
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
            onClick={handleSkip}
            aria-label="Пропустить шаг"
            className="h-[50px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <span>Пропустить</span>
            <SkipForward className="w-4 h-4 shrink-0" strokeWidth={2.2} />
          </button>
        </div>
          </footer>
        </>
      )}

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
                    dismissIntroImmediately();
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
