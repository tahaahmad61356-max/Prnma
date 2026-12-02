import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChapterId, EndingId, GameSettings, HudSnapshot, PuzzleState, SaveData } from './game/types';
import {
  createNewGameSave,
  loadMetaProgress,
  loadSaveData,
  loadSettings,
  recordEndingProgress,
  saveSettings,
  unlockChapterProgress,
  writeSaveData,
} from './game/saveSystem';
import { PurnimaGameEngine } from './game/engine';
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

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PurnimaGameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [saveData, setSaveData] = useState<SaveData | null>(() => loadSaveData());
  const [meta, setMeta] = useState(() => loadMetaProgress());

  const [inGame, setInGame] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<{ puzzle: PuzzleState; evidenceCount: number } | null>(null);
  const [endScreen, setEndScreen] = useState<'death' | EndingId | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState(false);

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

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const syncPauseState = useCallback(
    (shouldPause: boolean) => {
      setPaused(shouldPause);
      engineRef.current?.setPaused(shouldPause);
    },
    []
  );

  // Mount / Destroy Three.js engine strictly when entering/exiting active game session
  const launchSession = useCallback(
    (save: SaveData, resetPos: boolean) => {
      setInGame(true);
      setPaused(false);
      setInventoryOpen(false);
      setActiveDocId(null);
      setActivePuzzle(null);
      setEndScreen(null);
      requestLandscapeLock();

      // Wait a tick for mountRef div to appear if coming from MainMenu
      window.requestAnimationFrame(() => {
        if (!mountRef.current) return;
        if (engineRef.current) {
          engineRef.current.dispose();
          engineRef.current = null;
        }
        const engine = new PurnimaGameEngine(mountRef.current, settings, {
          onHudUpdate: (snapshot) => {
            setHud(snapshot);
            setMeta(unlockChapterProgress(snapshot.chapter));
          },
          onOpenDocument: (docId) => {
            setActiveDocId(docId);
            engine.setPaused(true);
          },
          onOpenPuzzle: (puzzle, ctx) => {
            setActivePuzzle({ puzzle, evidenceCount: ctx.evidenceCount });
            engine.setPaused(true);
          },
          onPlayerDeath: () => {
            setEndScreen('death');
            engine.setPaused(true);
          },
          onTriggerEnding: (ending) => {
            setMeta(recordEndingProgress(ending));
            setEndScreen(ending);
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
    [settings, showToast, requestLandscapeLock]
  );

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleNewGame = (startChapter: ChapterId = 1) => {
    const fresh = createNewGameSave(startChapter);
    writeSaveData(fresh);
    setSaveData(fresh);
    launchSession(fresh, true);
  };

  const handleContinue = () => {
    if (!saveData) return;
    launchSession(saveData, false);
  };

  const handleSaveCheckpoint = () => {
    if (!engineRef.current) return;
    const exported = engineRef.current.exportSaveData();
    writeSaveData(exported);
    setSaveData(exported);
    showToast(`Checkpoint saved (Chapter ${exported.chapter})`);
  };

  const handleQuitToMenu = () => {
    if (engineRef.current) {
      const exported = engineRef.current.exportSaveData();
      writeSaveData(exported);
      setSaveData(exported);
      engineRef.current.dispose();
      engineRef.current = null;
    }
    setInGame(false);
    setHud(null);
    setEndScreen(null);
  };

  const showTouchControls =
    settings.touchControls === 'always' || (settings.touchControls === 'auto' && isTouchDevice);

  const anyModalOpen = paused || inventoryOpen || !!activeDocId || !!activePuzzle || !!endScreen;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07080b]">
      {!inGame && (
        <MainMenu
          saveData={saveData}
          meta={meta}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
        />
      )}

      {inGame && (
        <>
          {/* Dedicated empty container for Three.js WebGL canvas */}
          <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

          {hud && (
            <GameHUD
              hud={hud}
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
            />
          )}

          {showTouchControls && hud && !anyModalOpen && (
            <TouchControls
              engine={engineRef.current}
              hasInteractable={!!hud.interactPrompt}
              flashlightOn={hud.flashlightOn}
              isCrouching={hud.isCrouching}
              canSwitchWeapon={hud.weapons.shotgun.unlocked}
            />
          )}

          {inventoryOpen && hud && (
            <InventoryModal
              hud={hud}
              onClose={() => {
                setInventoryOpen(false);
                engineRef.current?.setPaused(false);
              }}
              onUseItem={(id) => engineRef.current?.useInventoryItem(id)}
              onSelectDoc={(docId) => {
                setInventoryOpen(false);
                setActiveDocId(docId);
              }}
            />
          )}

          {activeDocId && (
            <DocumentModal
              docId={activeDocId}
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
              onUpdateSettings={handleUpdateSettings}
              onResume={() => syncPauseState(false)}
              onSaveCheckpoint={handleSaveCheckpoint}
              onQuitMenu={handleQuitToMenu}
            />
          )}

          {endScreen && (
            <DeathOrEndingModal
              mode={endScreen}
              onRetry={() => {
                const latest = loadSaveData() || createNewGameSave(hud?.chapter || 1);
                launchSession(latest, false);
              }}
              onMainMenu={handleQuitToMenu}
            />
          )}
        </>
      )}

      {isTouchDevice && isPortrait && !dismissRotatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-6 text-center">
          <div className="max-w-sm space-y-4 rounded-xl border border-red-900/50 bg-[#0b0d13] p-6">
            <img
              src="/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png"
              alt="THE PURNIMA Logo"
              referrerPolicy="no-referrer"
              className="mx-auto h-24 w-44 rounded-lg border border-red-900/40 object-cover"
            />
            <h2 className="font-display text-xl font-bold text-amber-200">Rotate Device to Landscape</h2>
            <p className="text-xs leading-relaxed text-zinc-400">
              THE PURNIMA is designed for landscape orientation. Rotate your phone sideways or tap below to enter landscape fullscreen.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={requestLandscapeLock}
                className="w-full rounded-lg bg-red-800 py-2.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Enter Landscape Fullscreen
              </button>
              <button
                onClick={() => setDismissRotatePrompt(true)}
                className="w-full rounded-lg border border-zinc-800 py-2 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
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
