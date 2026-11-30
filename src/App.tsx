import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { AvatarEvolutionModal } from './components/AvatarEvolutionModal';
import { AvatarSheet } from './components/AvatarSheet';
import { BodyMap } from './components/BodyMap';
import { DailyMotivation } from './components/DailyMotivation';
import { FavoriteWorkoutsSection } from './components/FavoriteWorkoutsSection';
import { Header } from './components/Header';
import { HistorySheet, HistorySheetTab } from './components/HistorySheet';
import { ModeTabs } from './components/ModeTabs';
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
import { speakRussian } from './utils/speech';
import { useTheme } from './utils/theme';
import { loadUserAvatar, saveUserAvatar } from './utils/avatar';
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
  const [isAvatarOpen, setIsAvatarOpen] = useState<boolean>(false);
  const [isAvatarEvolutionOpen, setIsAvatarEvolutionOpen] =
    useState<boolean>(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState<boolean>(false);
  const [userAvatar, setUserAvatar] = useState<string | null>(() =>
    loadUserAvatar()
  );
  const [selectedMusicTrackId, setSelectedMusicTrackId] =
    useState<MusicTrackId>(() => loadSelectedMusicTrackId());
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const quickScenariosRef = useRef<HTMLDivElement | null>(null);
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

  const currentAvatarLevel = useMemo(
    () => getSilhouetteLevelInfo(completedWorkoutsCount).level,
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
    isAvatarOpen ||
    isAvatarEvolutionOpen ||
    isSafetyModalOpen;

  useEffect(() => {
    if (screen !== 'home') {
      setShowScrollHint(false);
      return;
    }

    const updateScrollHintVisibility = () => {
      const scrolledDown = window.scrollY > 70;
      const targetEl = quickScenariosRef.current;
      const isScenariosFullyVisible = targetEl
        ? targetEl.getBoundingClientRect().bottom <= window.innerHeight + 12
        : false;
      setShowScrollHint(!scrolledDown && !isScenariosFullyVisible);
    };

    updateScrollHintVisibility();
    const rafId = window.requestAnimationFrame(updateScrollHintVisibility);
    window.addEventListener('scroll', updateScrollHintVisibility, {
      passive: true,
    });
    window.addEventListener('resize', updateScrollHintVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollHintVisibility);
      window.removeEventListener('resize', updateScrollHintVisibility);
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

  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    audio.load();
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
        if (isSafetyModalOpen) {
          setIsSafetyModalOpen(false);
        } else {
          setIsSheetOpen(false);
          setIsHistoryOpen(false);
          setIsSettingsOpen(false);
          setIsAvatarOpen(false);
          setIsAvatarEvolutionOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSafetyModalOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen]);

  const handleModeChange = (nextMode: WorkoutMode) => {
    setMode(nextMode);
    setEnergyLevel(getDefaultEnergyLevel(nextMode));
    if (activeScenario && activeScenario.mode !== nextMode) {
      setActiveScenario(null);
    }
  };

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
    speakRussian('Начинаем.');
    if (getStoredMusicEnabled() && bgAudioRef.current) {
      bgAudioRef.current.volume = 0.2;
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

    setShouldSpeakFinish(speakFinish);
    setFinishedRecordId(null);
    setNewlyUnlockedAchievementIds([]);
    setScreen('finish');
  };

  const handleChangeAvatarGender = (nextGender: AvatarGender) => {
    setAvatarGender(nextGender);
    saveAvatarGender(nextGender);
  };

  const handleSelectFeeling = (feeling: FeelingRating) => {
    if (!generatedWorkout) return;

    const now = new Date();
    const nowISO = now.toISOString();
    const recordId =
      finishedRecordId ?? `${generatedWorkout.id}-${now.getTime()}`;

    if (!finishedRecordId) {
      setFinishedRecordId(recordId);
    }

    const exists = workoutHistory.some((item) => item.id === recordId);
    const nextHistory: SavedWorkoutRecord[] = exists
      ? workoutHistory.map((item) =>
          item.id === recordId ? { ...item, feeling } : item
        )
      : [
          {
            id: recordId,
            dateISO: nowISO,
            dayKey: getLocalDayKey(now),
            title: generatedWorkout.title,
            zoneId: generatedWorkout.zoneId,
            zoneName: generatedWorkout.zoneName,
            mode: generatedWorkout.mode,
            durationMinutes: generatedWorkout.durationMinutes,
            exerciseCount: generatedWorkout.items.length,
            feeling,
          },
          ...workoutHistory,
        ];

    saveWorkoutHistory(nextHistory);
    setWorkoutHistory(nextHistory);

    const { nextUnlocked, newlyUnlockedIds } = syncUnlockedAchievements(
      nextHistory,
      unlockedAchievements,
      nowISO
    );
    if (newlyUnlockedIds.length > 0) {
      saveStoredUnlockedAchievements(nextUnlocked);
      setUnlockedAchievements(nextUnlocked);
      setNewlyUnlockedAchievementIds((prev) =>
        Array.from(new Set([...prev, ...newlyUnlockedIds]))
      );
    }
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
          preload="auto"
          className="hidden"
        />
        <AnimatePresence mode="wait">
          {screen === 'home' && (
            <div key="home" className="flex-1 flex flex-col">
              <Header
                mode={mode}
                streakDays={streakDays}
                avatarUrl={userAvatar}
                avatarLevel={currentAvatarLevel}
                onOpenAvatarEvolution={() => setIsAvatarEvolutionOpen(true)}
                onOpenHistory={() => openHistorySheet('history')}
                onOpenAchievements={() => openHistorySheet('achievements')}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenAvatar={() => setIsAvatarOpen(true)}
              />

              <main className="flex-1 flex flex-col gap-2.5 sm:gap-4 pt-2.5 sm:pt-3.5 pb-8 sm:pb-6">
                <div className="px-4">
                  <ModeTabs mode={mode} onChange={handleModeChange} />
                </div>

                <div className="px-4">
                  <DailyMotivation />
                </div>

                <div className="px-4">
                  <BodyMap
                    mode={mode}
                    side={side}
                    selectedZoneId={selectedZone?.id ?? null}
                    completedWorkouts={completedWorkoutsCount}
                    zoneWorkoutCounts={zoneWorkoutCounts}
                    onChangeSide={setSide}
                    onSelectZone={handleSelectZone}
                    onOpenAvatarEvolution={() => setIsAvatarEvolutionOpen(true)}
                  />
                </div>

                <div ref={quickScenariosRef} className="scroll-mt-14 sm:scroll-mt-16">
                  <QuickScenarios
                    activeScenarioId={activeScenario?.id ?? null}
                    onSelectScenario={handleSelectScenario}
                  />
                </div>

                <FavoriteWorkoutsSection
                  favorites={favorites}
                  onOpenFavorite={handleOpenFavorite}
                  onDeleteFavorite={handleDeleteFavorite}
                />
              </main>

              <button
                type="button"
                onClick={handleScrollToQuickScenarios}
                aria-hidden={!showScrollHint || isAnyOverlayOpen}
                tabIndex={showScrollHint && !isAnyOverlayOpen ? 0 : -1}
                className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border border-orange-100 dark:border-orange-500/30 shadow-lg shadow-slate-200/60 dark:shadow-black/40 rounded-full px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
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
              leveledUpTo={leveledUpTo}
              onSelectFeeling={handleSelectFeeling}
              onToggleFavorite={handleToggleFavorite}
              onOpenAchievements={() => openHistorySheet('achievements')}
              onOpenAvatarEvolution={() => setIsAvatarEvolutionOpen(true)}
              onGoHome={handleReturnHome}
            />
          )}

          {screen === 'safety-warning' && (
            <div key="safety-warning" className="flex-1 flex flex-col">
              <Header
                mode={mode}
                streakDays={streakDays}
                avatarUrl={userAvatar}
                avatarLevel={currentAvatarLevel}
                onOpenAvatarEvolution={() => setIsAvatarEvolutionOpen(true)}
                onOpenHistory={() => openHistorySheet('history')}
                onOpenAchievements={() => openHistorySheet('achievements')}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenAvatar={() => setIsAvatarOpen(true)}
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

        {/* 3D Avatar Evolution Modal */}
        <AvatarEvolutionModal
          isOpen={isAvatarEvolutionOpen}
          mode={mode}
          gender={avatarGender}
          completedWorkouts={completedWorkoutsCount}
          onChangeGender={handleChangeAvatarGender}
          onClose={() => setIsAvatarEvolutionOpen(false)}
        />

        {/* Settings & Theme Bottom Sheet */}
        <SettingsSheet
          isOpen={isSettingsOpen}
          mode={mode}
          preference={themePreference}
          systemTheme={systemTheme}
          selectedTrackId={selectedMusicTrackId}
          onChangePreference={setThemePreference}
          onChangeTrack={handleChangeMusicTrack}
          onClose={() => setIsSettingsOpen(false)}
        />

        {/* Personal Avatar Bottom Sheet */}
        <AvatarSheet
          isOpen={isAvatarOpen}
          mode={mode}
          currentAvatar={userAvatar}
          onSaveAvatar={(nextAvatar) => {
            setUserAvatar(nextAvatar);
            saveUserAvatar(nextAvatar);
            setIsAvatarOpen(false);
          }}
          onRemoveAvatar={() => {
            setUserAvatar(null);
            saveUserAvatar(null);
            setIsAvatarOpen(false);
          }}
          onClose={() => setIsAvatarOpen(false)}
        />
      </div>
    </div>
  );
}
