import { CustomBreathSetup } from './components/CustomBreathSetup';
import { CustomBreathConfig, buildCustomBreathStages } from './utils/customBreath';
import { flattenBreathSession } from './utils/breathwork';
import { getBreathPhaseVoice } from './utils/breathVoiceAudio';
import { loadBreathVoiceEnabled, saveBreathVoiceEnabled, playBreathVoiceSequence, stopBreathVoice, getBreathVoiceGeneration } from './utils/breathVoiceAudio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { AvatarEvolutionModal } from './components/AvatarEvolutionModal';
import { BreathIntroScreen } from './components/BreathIntroScreen';
import { BreathFinishScreen, BreathSummary } from './components/BreathFinishScreen';
import { BreathPracticeScreen } from './components/BreathPracticeScreen';
import { BreathSetupScreen } from './components/BreathSetupScreen';
import { BodyMap } from './components/BodyMap';
import { DailyTipModal } from './components/DailyMotivation';
import { FavoriteWorkoutsSection } from './components/FavoriteWorkoutsSection';
import { Header } from './components/Header';
import { HistorySheet, HistorySheetTab } from './components/HistorySheet';
import { ModeTabs, AppTab } from './components/ModeTabs';
import { QuickScenarios } from './components/QuickScenarios';
import { SafetyCheckModal } from './components/SafetyCheckModal';
import { SafetyWarningScreen } from './components/SafetyWarningScreen';
import { SettingsSheet } from './components/SettingsSheet';
import { WorkoutBottomSheet } from './components/WorkoutBottomSheet';
import { WorkoutFinishScreen } from './components/WorkoutFinishScreen';
import {
  WorkoutPlayer,
  getStoredMusicEnabled,
} from './components/WorkoutPlayer';
import { WorkoutPreview } from './components/WorkoutPreview';
import {
  ALL_ZONES,
  BodySide,
  BodyZone,
  EnergyLevel,
  EquipmentId,
  QuickScenario,
  WorkoutMode,
  getDefaultEnergyLevel,
} from './types/workout';
import {
  FavoriteWorkout,
  FeelingRating,
  SavedWorkoutRecord,
  buildFavoriteTitle,
  calculateStreakDays,
  findMatchingFavorite,
  getLocalDayKey,
  incrementZoneWorkoutCount,
  loadFavoriteWorkouts,
  loadWorkoutHistory,
  loadZoneWorkoutCounts,
  saveFavoriteWorkouts,
  saveWorkoutHistory,
  saveZoneWorkoutCounts,
} from './utils/storage';
import {
  GeneratedWorkout,
  buildWorkoutFromFavorite,
  generateWorkout,
  replaceExerciseAtIndex,
} from './utils/workoutGenerator';
import { unlockAudio } from './utils/sound';
import {
  BreathPresetId,
  buildBreathStages,
} from './utils/breathwork';
import { unlockBreathAudio } from './utils/breathSound';
import {
  BG_MUSIC_BASE_VOLUME,
  VOICE_CUES,
  getCurrentMusicTargetVolume,
  getExerciseVoiceCue,
  loadVoiceEnabled,
  playVoiceCue,
  playVoiceSequence,
  registerBackgroundMusicElement,
  saveVoiceEnabled,
  stopVoice,
  unlockVoiceAudio,
} from './utils/speech';
import { useTheme } from './utils/theme';
import {
  loadUserName,
  loadUserPhoto,
  saveUserName,
  saveUserPhoto,
} from './utils/avatar';
import {
  StoredUnlockedAchievements,
  evaluateAchievements,
  loadStoredUnlockedAchievements,
  saveStoredUnlockedAchievements,
  syncUnlockedAchievements,
} from './utils/achievements';
import {
  AvatarGender,
  SilhouetteLevelInfo,
  getSilhouetteLevelInfo,
  loadAvatarGender,
  loadCompletedWorkoutsCount,
  saveAvatarGender,
  saveCompletedWorkoutsCount,
} from './utils/silhouetteEvolution';
import {
  MusicTrackId,
  getMusicTrackById,
  loadSelectedMusicTrackId,
  saveSelectedMusicTrackId,
} from './utils/music';

type AppScreen = 'home' | 'preview' | 'player' | 'finish' | 'safety-warning';
type BreathStep = 'setup' | 'custom-setup' | 'intro' | 'practice' | 'finish';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [mode, setMode] = useState<WorkoutMode>('sos');
  const [side, setSide] = useState<BodySide>('front');
  const [selectedZone, setSelectedZone] = useState<BodyZone | null>(null);
  const [activeScenario, setActiveScenario] = useState<QuickScenario | null>(
    null
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(10);
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>(() =>
    getDefaultEnergyLevel('sos')
  );
  const [equipment, setEquipment] = useState<EquipmentId>('bodyweight');
  const { preference: themePreference, systemTheme, setPreference: setThemePreference } =
    useTheme();
  const [isSheetOpen, setIsSheetOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [historyInitialTab, setHistoryInitialTab] =
    useState<HistorySheetTab>('history');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAvatarEvolutionOpen, setIsAvatarEvolutionOpen] =
    useState<boolean>(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState<boolean>(false);
  const [isDailyTipOpen, setIsDailyTipOpen] = useState<boolean>(false);
  const [userPhoto, setUserPhoto] = useState<string | null>(() =>
    loadUserPhoto()
  );
  const [userName, setUserName] = useState<string>(() => loadUserName());
  const [selectedMusicTrackId, setSelectedMusicTrackId] =
    useState<MusicTrackId>(() => loadSelectedMusicTrackId());
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(() =>
    loadVoiceEnabled()
  );
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const quickScenariosRef = useRef<HTMLDivElement | null>(null);
  const quickScenariosHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [showScrollHint, setShowScrollHint] = useState<boolean>(false);
  const [swappedHistoryBySlot, setSwappedHistoryBySlot] = useState<
    Record<number, string[]>
  >({});
  const [generatedWorkout, setGeneratedWorkout] =
    useState<GeneratedWorkout | null>(null);
  const [finishedRecordId, setFinishedRecordId] = useState<string | null>(null);
  const [shouldSpeakFinish, setShouldSpeakFinish] = useState<boolean>(true);
  const [workoutHistory, setWorkoutHistory] = useState<SavedWorkoutRecord[]>(
    () => loadWorkoutHistory()
  );
  const [zoneWorkoutCounts, setZoneWorkoutCounts] = useState<
    Record<string, number>
  >(() => loadZoneWorkoutCounts(loadWorkoutHistory()));
  const [unlockedAchievements, setUnlockedAchievements] =
    useState<StoredUnlockedAchievements>(() => {
      const initialHistory = loadWorkoutHistory();
      const stored = loadStoredUnlockedAchievements();
      const { nextUnlocked, newlyUnlockedIds } = syncUnlockedAchievements(
        initialHistory,
        stored
      );
      if (newlyUnlockedIds.length > 0) {
        saveStoredUnlockedAchievements(nextUnlocked);
      }
      return nextUnlocked;
    });
  const [newlyUnlockedAchievementIds, setNewlyUnlockedAchievementIds] =
    useState<string[]>([]);
  const [completedWorkoutsCount, setCompletedWorkoutsCount] = useState<number>(
    () => loadCompletedWorkoutsCount()
  );
  const [avatarGender, setAvatarGender] = useState<AvatarGender>(() =>
    loadAvatarGender()
  );
  const [leveledUpTo, setLeveledUpTo] = useState<SilhouetteLevelInfo | null>(
    null
  );
  const [favorites, setFavorites] = useState<FavoriteWorkout[]>(() =>
    loadFavoriteWorkouts()
  );
  const [activeTab, setActiveTab] = useState<AppTab>('sos');
  const [breathStep, setBreathStep] = useState<BreathStep>('setup');
  const introActiveRef = useRef(false);
  const introMountedRef = useRef(false);
  const introTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingBreathTab, setPendingBreathTab] = useState<AppTab | null>(null);
  const [customBreath, setCustomBreath] = useState<CustomBreathConfig | null>(null);
  const [isCustomBreath, setIsCustomBreath] = useState(false);
  const [breathPresetId, setBreathPresetId] = useState<BreathPresetId>(15);
  const [isBreathVoice, setIsBreathVoice] = useState(loadBreathVoiceEnabled);
  const [isBreathSound, setIsBreathSound] = useState(true);
  const [isBreathVibration, setIsBreathVibration] = useState(true);
  const [breathKey, setBreathKey] = useState(0);
  const [breathSummary, setBreathSummary] = useState<BreathSummary | null>(null);

  const streakDays = useMemo(
    () => calculateStreakDays(workoutHistory),
    [workoutHistory]
  );

  const achievements = useMemo(
    () => evaluateAchievements(workoutHistory, unlockedAchievements),
    [workoutHistory, unlockedAchievements]
  );

  const newlyUnlockedAchievements = useMemo(
    () =>
      achievements.filter((item) =>
        newlyUnlockedAchievementIds.includes(item.id)
      ),
    [achievements, newlyUnlockedAchievementIds]
  );

  const openHistorySheet = (tab: HistorySheetTab = 'history') => {
    setHistoryInitialTab(tab);
    setIsHistoryOpen(true);
  };

  const currentAvatarLevelInfo = useMemo(
    () => getSilhouetteLevelInfo(completedWorkoutsCount),
    [completedWorkoutsCount]
  );

  const selectedMusicTrack = useMemo(
    () => getMusicTrackById(selectedMusicTrackId),
    [selectedMusicTrackId]
  );

  const isAnyOverlayOpen =
    isSheetOpen ||
    isHistoryOpen ||
    isSettingsOpen ||
    isAvatarEvolutionOpen ||
    isSafetyModalOpen ||
    isDailyTipOpen ||
    pendingBreathTab !== null;

  useEffect(() => {
    if (screen !== 'home') {
      setShowScrollHint(false);
      return;
    }

    const targetEl =
      quickScenariosHeadingRef.current ?? quickScenariosRef.current;
    if (!targetEl) {
      setShowScrollHint(false);
      return;
    }

    const computeShouldShow = (
      isIntersecting: boolean,
      top: number
    ): boolean => {
      if (isIntersecting) return false;
      return top >= window.innerHeight;
    };

    const initialRect = targetEl.getBoundingClientRect();
    const initiallyInView =
      initialRect.top < window.innerHeight && initialRect.bottom > 0;
    setShowScrollHint(computeShouldShow(initiallyInView, initialRect.top));

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setShowScrollHint(
            computeShouldShow(entry.isIntersecting, entry.boundingClientRect.top)
          );
        },
        {
          root: null,
          threshold: 0,
          rootMargin: '0px',
        }
      );

      observer.observe(targetEl);
      return () => observer.disconnect();
    }

    const updateFallback = () => {
      const rect = targetEl.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      setShowScrollHint(computeShouldShow(inView, rect.top));
    };

    window.addEventListener('scroll', updateFallback, { passive: true });
    window.addEventListener('resize', updateFallback);
    return () => {
      window.removeEventListener('scroll', updateFallback);
      window.removeEventListener('resize', updateFallback);
    };
  }, [screen, favorites.length]);

  const handleScrollToQuickScenarios = () => {
    quickScenariosRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleChangeMusicTrack = (nextTrackId: MusicTrackId) => {
    setSelectedMusicTrackId(nextTrackId);
    saveSelectedMusicTrackId(nextTrackId);
  };

  const handleChangeVoiceEnabled = (nextEnabled: boolean, announce = false) => {
    setIsVoiceEnabled(nextEnabled);
    saveVoiceEnabled(nextEnabled);
    if (!nextEnabled) {
      stopVoice();
    } else if (announce) {
      unlockAudio();
      playVoiceCue(VOICE_CUES.voiceOn);
    }
  };

  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    registerBackgroundMusicElement(audio, BG_MUSIC_BASE_VOLUME);
  }, [selectedMusicTrack.url]);

  const isCurrentWorkoutFavorite = useMemo(() => {
    if (!generatedWorkout) return false;
    return Boolean(
      findMatchingFavorite(favorites, {
        mode: generatedWorkout.mode,
        energyLevel: generatedWorkout.energyLevel,
        exerciseIds: generatedWorkout.items.map((item) => item.exercise.id),
      })
    );
  }, [favorites, generatedWorkout]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingBreathTab !== null) {
          setPendingBreathTab(null);
        } else if (isSafetyModalOpen) {
          setIsSafetyModalOpen(false);
        } else {
          setIsSheetOpen(false);
          setIsHistoryOpen(false);
          setIsSettingsOpen(false);
          setIsAvatarEvolutionOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSafetyModalOpen, pendingBreathTab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen]);

  const handleModeChange = (nextTab: AppTab) => {
    if (nextTab === 'breath' && nextTab === activeTab) return;
    if (activeTab === 'breath' && breathStep === 'practice') {
      setPendingBreathTab(nextTab);
      return;
    }
    applyModeChange(nextTab);
  };

  const applyModeChange = (nextTab: AppTab) => {
    // Leaving the breath tab mid-practice resets the session and stops timers/audio
    if (activeTab === 'breath' && nextTab !== 'breath') {
      stopBreathVoice();
      setBreathStep('setup');
    }
    if (nextTab === 'breath') {
      setActiveTab('breath');
      setBreathStep('setup');
      return;
    }
    setActiveTab(nextTab);
    setMode(nextTab);
    setEnergyLevel(getDefaultEnergyLevel(nextTab));
    if (activeScenario && activeScenario.mode !== nextTab) {
      setActiveScenario(null);
    }
  };

  const breathStages = useMemo(() => buildBreathStages(breathPresetId), [breathPresetId]);

  const customStages = useMemo(() => customBreath ? buildCustomBreathStages(customBreath) : [], [customBreath]);

  const handleStartCustomBreath = (config: CustomBreathConfig) => {
    unlockBreathAudio();
    stopBreathVoice();
    const first = flattenBreathSession(buildCustomBreathStages(config))[0];
    if (isBreathVoice && first) playBreathVoiceSequence([getBreathPhaseVoice(first, true)]);
    setCustomBreath(config);
    setIsCustomBreath(true);
    setBreathKey(prev => prev + 1);
    setBreathStep('practice');
  };

  const handleChangeBreathVoice = (enabled: boolean) => {
    if (!enabled) stopBreathVoice();
    setIsBreathVoice(enabled);
    saveBreathVoiceEnabled(enabled);
  };

  const cancelIntro = () => {
    introActiveRef.current = false;
    if (introTimerRef.current !== null) clearTimeout(introTimerRef.current);
    introTimerRef.current = null;
    stopBreathVoice();
  };

  const finishIntro = () => {
    if (!introActiveRef.current) return;
    cancelIntro();
    setBreathStep('practice');
  };

  const handleStartBreath = () => {
    setIsCustomBreath(false);
    unlockBreathAudio();
    cancelIntro();
    introActiveRef.current = true;
    setBreathKey((prev) => prev + 1);
    setBreathStep('intro');
    // Start inside the user's click so mobile browsers can grant audio permission.
    const startedAt = performance.now();
    if (isBreathVoice) playBreathVoiceSequence(['practice-start'], false, () => {
      const remaining = Math.max(0, 350 - (performance.now() - startedAt));
      if (remaining > 0) introTimerRef.current = setTimeout(finishIntro, remaining);
      else finishIntro();
    });
    else introTimerRef.current = setTimeout(finishIntro, 1200);
  };

  useEffect(() => {
    if (breathStep !== 'intro') return;
    introMountedRef.current = true;
    const pauseIntro = () => {
      stopBreathVoice();
      if (introTimerRef.current !== null) clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    };
    const onVisibility = () => { if (document.hidden) pauseIntro(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pauseIntro);
    return () => {
      introMountedRef.current = false;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', pauseIntro);
      if (introTimerRef.current !== null) clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
      const generation = getBreathVoiceGeneration();
      queueMicrotask(() => {
        if (!introMountedRef.current && introActiveRef.current) {
          introActiveRef.current = false;
          stopBreathVoice(generation);
        }
      });
    };
  }, [breathStep]);

  const handleSelectZone = (zone: BodyZone) => {
    setActiveScenario(null);
    setSelectedZone(zone);
    if (
      durationMinutes !== 5 &&
      durationMinutes !== 10 &&
      durationMinutes !== 15
    ) {
      setDurationMinutes(10);
    }
    setIsSheetOpen(true);
  };

  const handleQuickOpenZoneExercises = (zone: BodyZone) => {
    const validDuration =
      durationMinutes === 5 || durationMinutes === 10 || durationMinutes === 15
        ? durationMinutes
        : 10;

    setActiveScenario(null);
    setSelectedZone(zone);
    if (validDuration !== durationMinutes) {
      setDurationMinutes(validDuration);
    }

    const workout = generateWorkout({
      zoneId: zone.id,
      mode,
      side: zone.side,
      durationMinutes: validDuration,
      energyLevel,
      equipment,
      scenario: null,
      variationSeed: 0,
    });

    setSwappedHistoryBySlot({});
    setGeneratedWorkout(workout);
    setIsSheetOpen(false);
    setIsSafetyModalOpen(false);
    setScreen('preview');
  };

  const handleSelectScenario = (scenario: QuickScenario) => {
    setMode(scenario.mode);
    setEnergyLevel(getDefaultEnergyLevel(scenario.mode));
    setSide(scenario.side);
    const matchedZone =
      ALL_ZONES.find((z) => z.id === scenario.zoneId) ?? null;
    setSelectedZone(matchedZone);
    setActiveScenario(scenario);
    setDurationMinutes(scenario.durationMinutes);
    setIsSheetOpen(true);
  };

  const runGenerationAndOpenPreview = (seed = 0) => {
    const zoneId =
      selectedZone?.id ?? activeScenario?.zoneId ?? 'lower-back';

    const workout = generateWorkout({
      zoneId,
      mode,
      side,
      durationMinutes,
      energyLevel,
      equipment,
      scenario: activeScenario,
      variationSeed: seed,
    });

    setSwappedHistoryBySlot({});
    setGeneratedWorkout(workout);
    setIsSheetOpen(false);
    setIsSafetyModalOpen(false);
    setScreen('preview');
  };

  const handleBuildWorkout = () => {
    if (mode === 'sos') {
      setIsSheetOpen(false);
      setIsSafetyModalOpen(true);
      return;
    }
    runGenerationAndOpenPreview(0);
  };

  const handleHasRedFlags = () => {
    setIsSafetyModalOpen(false);
    setIsSheetOpen(false);
    setScreen('safety-warning');
  };

  const handleConfirmSafe = () => {
    runGenerationAndOpenPreview(0);
  };

  const handleReplaceExercise = (slotIndex: number) => {
    if (!generatedWorkout) return;
    const currentItem = generatedWorkout.items[slotIndex];
    if (!currentItem) return;

    const prevSeen = swappedHistoryBySlot[slotIndex] ?? [];
    const nextSeen = prevSeen.includes(currentItem.exercise.id)
      ? prevSeen
      : [...prevSeen, currentItem.exercise.id];

    const updated = replaceExerciseAtIndex(
      generatedWorkout,
      slotIndex,
      nextSeen
    );
    if (!updated) return;

    const replacementId = updated.items[slotIndex].exercise.id;
    const resetCycle = nextSeen.includes(replacementId);

    setSwappedHistoryBySlot((prev) => ({
      ...prev,
      [slotIndex]: resetCycle ? [currentItem.exercise.id] : nextSeen,
    }));
    setGeneratedWorkout(updated);
  };

  const handleStartWorkout = () => {
    if (!generatedWorkout) return;
    unlockAudio();

    if (bgAudioRef.current) {
      registerBackgroundMusicElement(bgAudioRef.current, BG_MUSIC_BASE_VOLUME);
    }

    const isFullBodyIntro =
      generatedWorkout.zoneId === 'full-body' && isVoiceEnabled;

    if (isFullBodyIntro) {
      unlockVoiceAudio();
    } else if (isVoiceEnabled) {
      const firstExercise = generatedWorkout.items[0]?.exercise;
      const startCues = firstExercise
        ? [VOICE_CUES.start, getExerciseVoiceCue(firstExercise)]
        : [VOICE_CUES.start];
      playVoiceSequence(startCues);
    } else {
      unlockVoiceAudio();
    }

    if (getStoredMusicEnabled() && bgAudioRef.current) {
      try {
        bgAudioRef.current.volume = getCurrentMusicTargetVolume();
      } catch {
        // Ignore read-only volume on iOS Safari
      }
      bgAudioRef.current.currentTime = 0;
      bgAudioRef.current.play().catch(() => {});
    }
    setFinishedRecordId(null);
    setNewlyUnlockedAchievementIds([]);
    setLeveledUpTo(null);
    setScreen('player');
  };

  const handleWorkoutFinished = (
    workout: GeneratedWorkout,
    speakFinish = true
  ) => {
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
      bgAudioRef.current.currentTime = 0;
    }

    const prevLevel = getSilhouetteLevelInfo(completedWorkoutsCount);
    const nextCount = completedWorkoutsCount + 1;
    saveCompletedWorkoutsCount(nextCount);
    setCompletedWorkoutsCount(nextCount);
    const nextLevel = getSilhouetteLevelInfo(nextCount);
    setLeveledUpTo(nextLevel.level > prevLevel.level ? nextLevel : null);

    setZoneWorkoutCounts((prev) => {
      const next = incrementZoneWorkoutCount(prev, workout.zoneId);
      saveZoneWorkoutCounts(next);
      return next;
    });

    const now = new Date();
    const nowISO = now.toISOString();
    const recordId = `${workout.id}-${now.getTime()}-${Math.random().toString(36).slice(2, 9)}`;
    const record: SavedWorkoutRecord = {
      id: recordId,
      dateISO: nowISO,
      dayKey: getLocalDayKey(now),
      title: workout.title,
      zoneId: workout.zoneId,
      zoneName: workout.zoneName,
      mode: workout.mode,
      durationMinutes: workout.durationMinutes,
      exerciseCount: workout.items.length,
      feeling: null,
    };
    const nextHistory = [record, ...workoutHistory];
    saveWorkoutHistory(nextHistory);
    setWorkoutHistory(nextHistory);
    setFinishedRecordId(recordId);

    const { nextUnlocked, newlyUnlockedIds } = syncUnlockedAchievements(
      nextHistory, unlockedAchievements, nowISO
    );
    if (newlyUnlockedIds.length > 0) {
      saveStoredUnlockedAchievements(nextUnlocked);
      setUnlockedAchievements(nextUnlocked);
    }
    setNewlyUnlockedAchievementIds(newlyUnlockedIds);
    setShouldSpeakFinish(speakFinish);
    setScreen('finish');
  };

  const handleChangeAvatarGender = (nextGender: AvatarGender) => {
    setAvatarGender(nextGender);
    saveAvatarGender(nextGender);
  };

  const handleSelectFeeling = (feeling: FeelingRating) => {
    if (!finishedRecordId) return;
    const nextHistory = workoutHistory.map((item) =>
      item.id === finishedRecordId ? { ...item, feeling } : item
    );
    saveWorkoutHistory(nextHistory);
    setWorkoutHistory(nextHistory);
  };

  const handleToggleFavorite = () => {
    if (!generatedWorkout) return;
    const exerciseIds = generatedWorkout.items.map((item) => item.exercise.id);

    setFavorites((prev) => {
      const existing = findMatchingFavorite(prev, {
        mode: generatedWorkout.mode,
        energyLevel: generatedWorkout.energyLevel,
        exerciseIds,
      });

      const nextFavorites: FavoriteWorkout[] = existing
        ? prev.filter((item) => item.id !== existing.id)
        : [
            {
              id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              title: buildFavoriteTitle(
                generatedWorkout.title,
                generatedWorkout.mode
              ),
              zoneId: generatedWorkout.zoneId,
              zoneName: generatedWorkout.zoneName,
              mode: generatedWorkout.mode,
              side: generatedWorkout.side,
              energyLevel: generatedWorkout.energyLevel,
              equipment: generatedWorkout.equipment,
              durationMinutes: generatedWorkout.durationMinutes,
              exerciseIds,
              createdAtISO: new Date().toISOString(),
            },
            ...prev,
          ];

      saveFavoriteWorkouts(nextFavorites);
      return nextFavorites;
    });
  };

  const handleOpenFavorite = (favorite: FavoriteWorkout) => {
    const built = buildWorkoutFromFavorite(favorite);
    if (!built) return;

    setMode(favorite.mode);
    setSide(favorite.side);
    setEnergyLevel(favorite.energyLevel);
    setDurationMinutes(favorite.durationMinutes);
    setEquipment(favorite.equipment);
    setActiveScenario(null);
    const matchedZone =
      ALL_ZONES.find((z) => z.id === favorite.zoneId) ?? null;
    setSelectedZone(matchedZone);
    setSwappedHistoryBySlot({});
    setGeneratedWorkout(built);
    setIsSheetOpen(false);
    setIsSafetyModalOpen(false);
    setScreen('preview');
  };

  const handleDeleteFavorite = (favoriteId: string) => {
    setFavorites((prev) => {
      const nextFavorites = prev.filter((item) => item.id !== favoriteId);
      saveFavoriteWorkouts(nextFavorites);
      return nextFavorites;
    });
  };

  const handleReturnHome = () => {
    stopVoice();
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
      bgAudioRef.current.currentTime = 0;
    }
    setFinishedRecordId(null);
    setNewlyUnlockedAchievementIds([]);
    setLeveledUpTo(null);
    setScreen('home');
  };

  return (
    <div className="min-h-dvh bg-[var(--bf-bg-outer)] sm:py-6 sm:px-4 flex justify-center transition-colors duration-200">
      <div className="w-full max-w-md min-h-dvh sm:min-h-0 bg-[var(--bf-bg-app)] dark:bg-slate-900 sm:rounded-[32px] sm:shadow-[0_12px_40px_rgba(15,23,42,0.08)] dark:sm:shadow-[0_16px_48px_rgba(0,0,0,0.45)] sm:border sm:border-slate-200/80 dark:sm:border-slate-800 flex flex-col overflow-x-clip relative transition-colors duration-200">
        <audio
          ref={bgAudioRef}
          src={selectedMusicTrack.url}
          loop
          preload="none"
          className="hidden"
        />
        <AnimatePresence mode="wait">
          {screen === 'home' && (
            <div key="home" className="flex-1 flex flex-col">
              <Header
                mode={mode}
                streakDays={streakDays}
                userPhoto={userPhoto}
                userName={userName}
                avatarGender={avatarGender}
                avatarLevel={currentAvatarLevelInfo.level}
                avatarProgressPercent={currentAvatarLevelInfo.progressPercent}
                onOpenProfile={() => setIsAvatarEvolutionOpen(true)}
                onOpenProgress={() => openHistorySheet('history')}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />

              <main className="flex-1 flex flex-col gap-2.5 sm:gap-3.5 pt-2.5 sm:pt-3 pb-8 sm:pb-6">
                <div className="px-4">
                  <ModeTabs mode={activeTab} onChange={handleModeChange} />
                </div>

                {activeTab === 'breath' ? (
                  <div className="flex-1 flex flex-col">
                    {breathStep === 'setup' && (
                      <BreathSetupScreen
                        presetId={breathPresetId}
                        isVoiceEnabled={isBreathVoice}
                        isSoundEnabled={isBreathSound}
                        isVibrationEnabled={isBreathVibration}
                        onChangePreset={setBreathPresetId}
                        onChangeVoice={handleChangeBreathVoice}
                        onChangeSound={setIsBreathSound}
                        onChangeVibration={setIsBreathVibration}
                        onStart={handleStartBreath}
                        onCustomRhythm={() => setBreathStep('custom-setup')}
                      />
                    )}
                    {breathStep === 'custom-setup' && (
                      <CustomBreathSetup initial={customBreath ?? undefined} onBack={() => setBreathStep('setup')} onClose={() => applyModeChange('sos')} onStart={handleStartCustomBreath} />
                    )}
                    {breathStep === 'intro' && (
                      <BreathIntroScreen onSkip={finishIntro} onExit={() => { cancelIntro(); setBreathStep('setup'); }} />
                    )}
                    {breathStep === 'practice' && (
                      <BreathPracticeScreen
                        key={breathKey}
                        presetId={breathPresetId}
                        stages={isCustomBreath ? customStages : breathStages}
                        isCustom={isCustomBreath}
                        isVoiceEnabled={isBreathVoice}
                        onChangeVoice={handleChangeBreathVoice}
                        isSoundEnabled={isBreathSound}
                        isVibrationEnabled={isBreathVibration}
                        isExitConfirmationOpen={pendingBreathTab !== null}
                        onComplete={(summary) => {
                          setBreathSummary(summary);
                          setBreathStep('finish');
                        }}
                        onExit={() => setBreathStep(isCustomBreath ? 'custom-setup' : 'setup')}
                      />
                    )}
                    {breathStep === 'finish' && breathSummary && (
                      <BreathFinishScreen
                        summary={breathSummary}
                        isCustom={isCustomBreath}
                        isVoiceEnabled={isBreathVoice}
                        onRepeat={() => { if (isCustomBreath && customBreath) handleStartCustomBreath(customBreath); else handleStartBreath(); }}
                        onGoHome={() => {
                          stopBreathVoice();
                          setActiveTab('sos');
                          setMode('sos');
                          setBreathStep('setup');
                        }}
                      />
                    )}
                  </div>
                ) : (
                <>

                <div className="px-4">
                  <BodyMap
                    mode={mode}
                    side={side}
                    selectedZoneId={selectedZone?.id ?? null}
                    zoneWorkoutCounts={zoneWorkoutCounts}
                    onChangeSide={setSide}
                    onSelectZone={handleSelectZone}
                    onOpenZoneExercises={handleQuickOpenZoneExercises}
                    onOpenDailyTip={() => setIsDailyTipOpen(true)}
                  />
                </div>

                <div ref={quickScenariosRef} className="scroll-mt-14 sm:scroll-mt-16">
                  <QuickScenarios
                    activeScenarioId={activeScenario?.id ?? null}
                    onSelectScenario={handleSelectScenario}
                    headingRef={quickScenariosHeadingRef}
                  />
                </div>

                <FavoriteWorkoutsSection
                  favorites={favorites}
                  onOpenFavorite={handleOpenFavorite}
                  onDeleteFavorite={handleDeleteFavorite}
                />
                </>
                )}
              </main>

              <button
                type="button"
                onClick={handleScrollToQuickScenarios}
                aria-hidden={!showScrollHint || isAnyOverlayOpen}
                tabIndex={showScrollHint && !isAnyOverlayOpen ? 0 : -1}
                className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border border-orange-100 dark:border-orange-500/30 shadow-lg shadow-slate-200/60 dark:shadow-black/40 rounded-full px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                  showScrollHint && !isAnyOverlayOpen
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                <span>Быстрые сценарии</span>
                <ArrowDown
                  className="w-3.5 h-3.5 text-orange-500 animate-bounce shrink-0"
                  strokeWidth={2.4}
                />
              </button>
            </div>
          )}

          {screen === 'preview' && generatedWorkout && (
            <WorkoutPreview
              key="preview"
              workout={generatedWorkout}
              isFavorite={isCurrentWorkoutFavorite}
              onBack={handleReturnHome}
              onReplaceExercise={handleReplaceExercise}
              onToggleFavorite={handleToggleFavorite}
              onStartWorkout={handleStartWorkout}
            />
          )}

          {screen === 'player' && generatedWorkout && (
            <WorkoutPlayer
              key="player"
              workout={generatedWorkout}
              bgAudioRef={bgAudioRef}
              musicTrackUrl={selectedMusicTrack.url}
              isVoiceEnabled={isVoiceEnabled}
              onChangeVoiceEnabled={(nextEnabled) =>
                handleChangeVoiceEnabled(nextEnabled, false)
              }
              isFavorite={isCurrentWorkoutFavorite}
              onToggleFavorite={handleToggleFavorite}
              onExit={handleReturnHome}
              onComplete={handleWorkoutFinished}
            />
          )}

          {screen === 'finish' && generatedWorkout && (
            <WorkoutFinishScreen
              key="finish"
              workout={generatedWorkout}
              streakDays={streakDays}
              workoutHistory={workoutHistory}
              isCurrentWorkoutSaved={Boolean(finishedRecordId)}
              isFavorite={isCurrentWorkoutFavorite}
              shouldSpeakFinish={shouldSpeakFinish}
              newlyUnlockedAchievements={newlyUnlockedAchievements}
              completedWorkouts={completedWorkoutsCount}
              avatarGender={avatarGender}
              leveledUpTo={leveledUpTo}
              onSelectFeeling={handleSelectFeeling}
              onToggleFavorite={handleToggleFavorite}
              onOpenAchievements={() => openHistorySheet('achievements')}
              onOpenAvatarEvolution={() => {
                handleReturnHome();
                setIsAvatarEvolutionOpen(true);
              }}
              onGoHome={handleReturnHome}
            />
          )}

          {screen === 'safety-warning' && (
            <div key="safety-warning" className="flex-1 flex flex-col">
              <Header
                mode={mode}
                streakDays={streakDays}
                userPhoto={userPhoto}
                userName={userName}
                avatarGender={avatarGender}
                avatarLevel={currentAvatarLevelInfo.level}
                avatarProgressPercent={currentAvatarLevelInfo.progressPercent}
                onOpenProfile={() => setIsAvatarEvolutionOpen(true)}
                onOpenProgress={() => openHistorySheet('history')}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
              <SafetyWarningScreen onReturnHome={handleReturnHome} />
            </div>
          )}
        </AnimatePresence>

        {/* Selection Bottom Sheet */}
        <WorkoutBottomSheet
          isOpen={isSheetOpen}
          mode={mode}
          side={side}
          selectedZone={selectedZone}
          activeScenario={activeScenario}
          durationMinutes={durationMinutes}
          energyLevel={energyLevel}
          equipment={equipment}
          onSelectDuration={setDurationMinutes}
          onSelectEnergyLevel={setEnergyLevel}
          onSelectEquipment={setEquipment}
          onBuildWorkout={handleBuildWorkout}
          onClose={() => setIsSheetOpen(false)}
        />

        {pendingBreathTab !== null && (
          <div role="dialog" aria-modal="true" aria-labelledby="breath-exit-title" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/45 dark:bg-black/70" onClick={() => setPendingBreathTab(null)} />
            <div className="relative w-full max-w-[340px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 shadow-xl text-center">
              <h2 id="breath-exit-title" className="text-lg font-extrabold text-slate-900 dark:text-slate-100">Завершить текущую дыхательную практику?</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Практика поставлена на паузу.</p>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => setPendingBreathTab(null)} className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-3 font-bold">Отмена</button>
                <button type="button" onClick={() => { const target = pendingBreathTab; setPendingBreathTab(null); applyModeChange(target); }} className="flex-1 rounded-xl bg-orange-500 text-white px-3 py-3 font-bold">Завершить</button>
              </div>
            </div>
          </div>
        )}

        {/* SOS Red-Flags Safety Modal */}
        <SafetyCheckModal
          isOpen={isSafetyModalOpen}
          onHasRedFlags={handleHasRedFlags}
          onConfirmSafe={handleConfirmSafe}
          onClose={() => setIsSafetyModalOpen(false)}
        />

        {/* History & Achievements Bottom Sheet */}
        <HistorySheet
          isOpen={isHistoryOpen}
          mode={mode}
          streakDays={streakDays}
          records={workoutHistory}
          achievements={achievements}
          initialTab={historyInitialTab}
          onClose={() => setIsHistoryOpen(false)}
        />

        {/* Unified User Profile & 3D Avatar Evolution Modal */}
        <AvatarEvolutionModal
          isOpen={isAvatarEvolutionOpen}
          mode={mode}
          gender={avatarGender}
          completedWorkouts={completedWorkoutsCount}
          userPhoto={userPhoto}
          userName={userName}
          onChangeGender={handleChangeAvatarGender}
          onChangeUserPhoto={(nextPhoto) => {
            setUserPhoto(nextPhoto);
            saveUserPhoto(nextPhoto);
          }}
          onChangeUserName={(nextName) => {
            setUserName(nextName);
            saveUserName(nextName);
          }}
          onClose={() => setIsAvatarEvolutionOpen(false)}
        />

        {/* On-Demand Daily Tip Modal */}
        <DailyTipModal
          isOpen={isDailyTipOpen}
          onClose={() => setIsDailyTipOpen(false)}
        />

        {/* Settings & Theme Bottom Sheet */}
        <SettingsSheet
          isOpen={isSettingsOpen}
          mode={mode}
          preference={themePreference}
          systemTheme={systemTheme}
          selectedTrackId={selectedMusicTrackId}
          isVoiceEnabled={isVoiceEnabled}
          onChangePreference={setThemePreference}
          onChangeTrack={handleChangeMusicTrack}
          onToggleVoice={() => handleChangeVoiceEnabled(!isVoiceEnabled, true)}
          onClose={() => setIsSettingsOpen(false)}
        />
      </div>
    </div>
  );
}
