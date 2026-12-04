import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  EndingId,
  GameModeId,
  GameSettings,
  HudSnapshot,
  LevelId,
  MetaProgress,
  PuzzleState,
  SaveData,
} from './game/types';
import { applyGlobalTheme, HORROR_THEMES } from './game/themes';
import { GAME_MODES, LEVELS, SURVIVOR_MAP, SURVIVORS } from './game/storyData';
import {
  createNewGameSave,
  loadMetaProgress,
  loadSaveData,
  loadSettings,
  recordEndingProgress,
  recordRunStats,
  saveMetaProgress,
  saveSettings,
  unlockChapterProgress,
  writeSaveData,
} from './game/saveSystem';
import { PurnimaGameEngine } from './game/engine';
import { LoadingScreen, SplashScreen } from './components/SplashAndLoading';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { TouchControls } from './components/TouchControls';
import {
  DeathOrEndingModal,
  DocumentModal,
  InventoryModal,
  PauseModal,
  PuzzleModal,
} from './components/Modals';
import { OfflineIndicator } from './hooks/usePWAInstall';

type ScreenPhase = 'splash' | 'menu' | 'loading' | 'game';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PurnimaGameEngine | null>(null);
  const lastUnlockedChapterRef = useRef<LevelId | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [saveData, setSaveData] = useState<SaveData | null>(() => loadSaveData());
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());

  const [phase, setPhase] = useState<ScreenPhase>('splash');
  const [pendingLaunch, setPendingLaunch] = useState<{ save: SaveData; resetPos: boolean } | null>(null);

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<{ puzzle: PuzzleState; evidenceCount: number } | null>(null);
  const [endScreen, setEndScreen] = useState<'death' | EndingId | { type: 'victory'; title: string } | null>(null);
  const [runSummary, setRunSummary] = useState({ kills: 0, score: 0, shards: 0, seconds: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState(false);

  const theme = HORROR_THEMES[settings.theme] || HORROR_THEMES.blood_moon;

  // Apply selected theme & UI scale globally across every HTML/CSS surface
  useEffect(() => {
    applyGlobalTheme(settings.theme, settings.uiScale);
  }, [settings.theme, settings.uiScale]);

  useEffect(() => {
    const checkLayout = () => {
      const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
      setIsTouchDevice(touch);
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkLayout();
    window.addEventListener('resize', checkLayout);
    window.addEventListener('orientationchange', checkLayout);
    return () => {
      window.removeEventListener('resize', checkLayout);
      window.removeEventListener('orientationchange', checkLayout);
    };
  }, []);

  const requestLandscapeLock = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Orientation lock requires fullscreen/PWA context on some browsers
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const handleUpdateSettings = useCallback(
    (next: GameSettings) => {
      setSettings(next);
      saveSettings(next);
      engineRef.current?.updateSettings(next, meta.survivorCustomization);
    },
    [meta.survivorCustomization]
  );

  const handleUpdateMeta = useCallback((next: MetaProgress) => {
    setMeta(next);
    saveMetaProgress(next);
  }, []);

  const syncPauseState = useCallback((shouldPause: boolean) => {
    setPaused(shouldPause);
    engineRef.current?.setPaused(shouldPause);
  }, []);

  const launchSession = useCallback(
    (save: SaveData, resetPos: boolean) => {
      setPhase('game');
      setPaused(false);
      setInventoryOpen(false);
      setActiveDocId(null);
      setActivePuzzle(null);
      setEndScreen(null);
      lastUnlockedChapterRef.current = save.chapter;
      requestLandscapeLock();

      window.requestAnimationFrame(() => {
        if (!mountRef.current) return;
        if (engineRef.current) {
          engineRef.current.dispose();
          engineRef.current = null;
        }
        const engine = new PurnimaGameEngine(mountRef.current, settings, meta.survivorCustomization, {
          onHudUpdate: (snapshot) => {
            setHud(snapshot);
            if (lastUnlockedChapterRef.current !== snapshot.chapter) {
              lastUnlockedChapterRef.current = snapshot.chapter;
              setMeta(unlockChapterProgress(snapshot.chapter));
            }
          },
          onOpenDocument: (docId) => {
            setActiveDocId(docId);
            engine.setPaused(true);
          },
          onOpenPuzzle: (puzzle, ctx) => {
            setActivePuzzle({ puzzle, evidenceCount: ctx.evidenceCount });
            engine.setPaused(true);
          },
          onPlayerDeath: (summary) => {
            const nextMeta = recordRunStats({ ...summary, completed: false });
            setMeta(nextMeta);
            setRunSummary({
              kills: summary.kills,
              score: summary.score,
              shards: summary.shards,
              seconds: summary.seconds,
            });
            setEndScreen('death');
            engine.setPaused(true);
          },
          onTriggerEnding: (ending, summary) => {
            recordEndingProgress(ending);
            const nextMeta = recordRunStats({ ...summary, completed: true });
            setMeta(nextMeta);
            setRunSummary({
              kills: summary.kills,
              score: summary.score,
              shards: summary.shards,
              seconds: summary.seconds,
            });
            setEndScreen(ending);
            engine.setPaused(true);
          },
          onModeVictory: (summary) => {
            const nextMeta = recordRunStats({ ...summary, completed: true });
            setMeta(nextMeta);
            setRunSummary({
              kills: summary.kills,
              score: summary.score,
              shards: summary.shards,
              seconds: summary.seconds,
            });
            setEndScreen({ type: 'victory', title: summary.title });
            engine.setPaused(true);
          },
          onToast: showToast,
          onRequestPause: () => {
            setPaused((p) => {
              const next = !p;
              engine.setPaused(next);
              return next;
            });
          },
          onDamageFlash: () => {
            setDamageFlash(true);
            window.setTimeout(() => setDamageFlash(false), 240);
          },
          onOpenInventory: () => {
            setInventoryOpen((open) => {
              const next = !open;
              engine.setPaused(next);
              return next;
            });
          },
        });
        engineRef.current = engine;
        engine.loadFromSave(save, resetPos);
        engine.start();
      });
    },
    [settings, meta.survivorCustomization, showToast, requestLandscapeLock]
  );

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleLaunchFromMenu = useCallback(
    (opts: { levelId: LevelId; mode: GameModeId; resetPos: boolean; useSave?: boolean }) => {
      const targetSave =
        opts.useSave && saveData
          ? saveData
          : createNewGameSave(opts.levelId, opts.mode, meta);

      if (!opts.useSave) {
        writeSaveData(targetSave);
        setSaveData(targetSave);
      }

      if (!settings.cinematicIntro) {
        launchSession(targetSave, opts.resetPos);
      } else {
        setPendingLaunch({ save: targetSave, resetPos: opts.resetPos });
        setPhase('loading');
      }
    },
    [saveData, meta, settings.cinematicIntro, launchSession]
  );

  const handleLoadingReady = useCallback(() => {
    if (!pendingLaunch) {
      setPhase('menu');
      return;
    }
    const target = pendingLaunch;
    setPendingLaunch(null);
    launchSession(target.save, target.resetPos);
  }, [pendingLaunch, launchSession]);

  const handleSaveCheckpoint = () => {
    if (!engineRef.current) return;
    const exported = engineRef.current.exportSaveData();
    writeSaveData(exported);
    setSaveData(exported);
    showToast(`Checkpoint saved (Level ${exported.chapter})`);
  };

  const handleQuitToMenu = () => {
    if (engineRef.current) {
      const exported = engineRef.current.exportSaveData();
      writeSaveData(exported);
      setSaveData(exported);
      engineRef.current.dispose();
      engineRef.current = null;
    }
    setPhase('menu');
    setHud(null);
    setEndScreen(null);
    setPaused(false);
    setInventoryOpen(false);
    setActiveDocId(null);
    setActivePuzzle(null);
  };

  const showTouchControls =
    settings.touchControls === 'always' || (settings.touchControls === 'auto' && isTouchDevice);

  const anyModalOpen = paused || inventoryOpen || !!activeDocId || !!activePuzzle || !!endScreen;

  const loadingLevelMeta = pendingLaunch
    ? LEVELS.find((l) => l.id === pendingLaunch.save.chapter) || LEVELS[0]
    : LEVELS[0];
  const loadingModeMeta = pendingLaunch
    ? GAME_MODES.find((m) => m.id === pendingLaunch.save.mode) || GAME_MODES[0]
    : GAME_MODES[0];
  const loadingSurvivorMeta = pendingLaunch
    ? SURVIVOR_MAP[pendingLaunch.save.survivor] || SURVIVORS[0]
    : SURVIVORS[0];

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ backgroundColor: theme.bg, color: theme.textPrimary }}>
      {phase === 'splash' && (
        <SplashScreen
          theme={theme}
          onEnter={() => {
            requestLandscapeLock();
            setPhase('menu');
          }}
        />
      )}

      {phase === 'menu' && (
        <MainMenu
          saveData={saveData}
          meta={meta}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onUpdateMeta={handleUpdateMeta}
          onLaunchGame={handleLaunchFromMenu}
          onShowToast={showToast}
        />
      )}

      {phase === 'loading' && pendingLaunch && (
        <LoadingScreen
          theme={theme}
          level={loadingLevelMeta}
          mode={loadingModeMeta}
          survivor={loadingSurvivorMeta}
          onReady={handleLoadingReady}
        />
      )}

      {phase === 'game' && (
        <>
          <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

          {hud && (
            <GameHUD
              hud={hud}
              theme={theme}
              damageFlash={damageFlash}
              toast={toast}
              touchActive={showTouchControls}
              onPause={() => syncPauseState(true)}
              onOpenInventory={() => {
                setInventoryOpen(true);
                engineRef.current?.setPaused(true);
              }}
              onToggleCamera={() => {
                const nextCam = settings.cameraMode === 'FPS' ? 'TPS' : 'FPS';
                handleUpdateSettings({ ...settings, cameraMode: nextCam });
              }}
              onToggleFlashlight={() => engineRef.current?.triggerAction('flashlight')}
              onInteract={() => engineRef.current?.triggerAction('interact')}
              onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
            />
          )}

          {showTouchControls && hud && !anyModalOpen && (
            <TouchControls
              engine={engineRef.current}
              hasInteractable={!!hud.interactPrompt}
              flashlightOn={hud.flashlightOn}
              isCrouching={hud.isCrouching}
              canSwitchWeapon={
                hud.weapons.shotgun.unlocked || hud.weapons.carbine.unlocked || hud.weapons.knife.unlocked
              }
              buttonScale={settings.buttonScale}
              buttonLayout={settings.buttonLayout}
            />
          )}

          {inventoryOpen && hud && (
            <InventoryModal
              hud={hud}
              theme={theme}
              onClose={() => {
                setInventoryOpen(false);
                engineRef.current?.setPaused(false);
              }}
              onUseItem={(id) => engineRef.current?.useInventoryItem(id)}
              onSelectWeapon={(wid) => engineRef.current?.selectWeapon(wid)}
              onSelectDoc={(docId) => {
                setInventoryOpen(false);
                setActiveDocId(docId);
              }}
            />
          )}

          {activeDocId && (
            <DocumentModal
              docId={activeDocId}
              theme={theme}
              onClose={() => {
                setActiveDocId(null);
                engineRef.current?.setPaused(false);
              }}
            />
          )}

          {activePuzzle && (
            <PuzzleModal
              puzzle={activePuzzle.puzzle}
              evidenceCount={activePuzzle.evidenceCount}
              theme={theme}
              onSolve={(pid, choice) => engineRef.current?.solvePuzzle(pid, choice)}
              onClose={() => {
                setActivePuzzle(null);
                engineRef.current?.setPaused(false);
              }}
            />
          )}

          {paused && !inventoryOpen && !activeDocId && !activePuzzle && !endScreen && (
            <PauseModal
              settings={settings}
              theme={theme}
              onUpdateSettings={handleUpdateSettings}
              onResume={() => syncPauseState(false)}
              onSaveCheckpoint={handleSaveCheckpoint}
              onQuitMenu={handleQuitToMenu}
            />
          )}

          {endScreen && (
            <DeathOrEndingModal
              mode={endScreen}
              stats={runSummary}
              theme={theme}
              onRespawn={() => {
                setEndScreen(null);
                engineRef.current?.respawnPlayer();
              }}
              onRetry={() => {
                const latest = loadSaveData() || createNewGameSave(hud?.chapter || 1, hud?.mode || 'story', meta);
                launchSession(latest, false);
              }}
              onMainMenu={handleQuitToMenu}
            />
          )}
        </>
      )}

      {/* Non-game Toast Notification */}
      {phase !== 'game' && toast && (
        <div
          className="theme-surface pointer-events-none fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-4 py-2 text-xs font-semibold shadow-xl whitespace-nowrap"
          style={{ borderColor: theme.accent, color: theme.accentText }}
        >
          {toast}
        </div>
      )}

      {/* Mobile Landscape Prompt */}
      {isTouchDevice && isPortrait && !dismissRotatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-6 text-center">
          <div className="theme-surface max-w-sm space-y-4 rounded-2xl border p-6">
            <img
              src="/assets/sliced/logo/purnima_logo.png"
              alt="THE PURNIMA Logo"
              className="mx-auto h-24 w-auto rounded-lg border object-contain"
              style={{ borderColor: theme.border }}
            />
            <h2 className="font-display text-xl font-bold" style={{ color: theme.accentText }}>
              Rotate Device to Landscape
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
              THE PURNIMA is built for landscape orientation. Rotate your phone sideways or tap below to enter landscape fullscreen.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={requestLandscapeLock}
                className="theme-btn-primary w-full cursor-pointer rounded-lg py-2.5 text-xs font-semibold"
              >
                Enter Landscape Fullscreen
              </button>
              <button
                onClick={() => setDismissRotatePrompt(true)}
                className="theme-btn-secondary w-full cursor-pointer rounded-lg py-2 text-xs"
              >
                Continue Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
