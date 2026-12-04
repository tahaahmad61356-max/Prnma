import React, { useState } from 'react';
import {
  Compass,
  Gamepad2,
  Map as MapIcon,
  Palette,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Skull,
  Sparkles,
  Trophy,
  Users,
  Power,
  AlertTriangle,
} from 'lucide-react';
import {
  GameModeId,
  GameSettings,
  LevelId,
  MetaProgress,
  SaveData,
  ShopItem,
  SurvivorCustomization,
  SurvivorId,
} from '../game/types';
import { HORROR_THEMES } from '../game/themes';
import { GAME_MODES, LEVELS, SURVIVOR_MAP, SURVIVORS } from '../game/storyData';
import {
  CharacterSelectModal,
  GameModesModal,
  LevelAndMapModal,
  MissionBriefingModal,
  MonsterGalleryModal,
} from './CollectionScreens';
import { ProfileHubModal, SettingsModal, ShopModal } from './ProgressionScreens';

interface MainMenuProps {
  saveData: SaveData | null;
  meta: MetaProgress;
  settings: GameSettings;
  onUpdateSettings: (s: GameSettings) => void;
  onUpdateMeta: (m: MetaProgress) => void;
  onLaunchGame: (opts: { levelId: LevelId; mode: GameModeId; resetPos: boolean; useSave?: boolean }) => void;
  onShowToast: (msg: string) => void;
}

type OpenSubscreen =
  | null
  | 'modes'
  | 'characters'
  | 'monsters'
  | 'levels'
  | 'map'
  | 'briefing'
  | 'shop'
  | 'profile'
  | 'settings'
  | 'confirm_new'
  | 'confirm_exit';

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  meta,
  settings,
  onUpdateSettings,
  onUpdateMeta,
  onLaunchGame,
  onShowToast,
}) => {
  const [subscreen, setSubscreen] = useState<OpenSubscreen>(null);
  const [settingsTab, setSettingsTab] = useState<'themes' | 'graphics' | 'audio' | 'controls' | 'gameplay'>('themes');
  const [selectedMode, setSelectedMode] = useState<GameModeId>(saveData?.mode || 'story');
  const [selectedLevel, setSelectedLevel] = useState<LevelId>(saveData?.chapter || 1);
  const [exitedNotice, setExitedNotice] = useState(false);

  const theme = HORROR_THEMES[settings.theme] || HORROR_THEMES.blood_moon;
  const activeSurvivor = SURVIVOR_MAP[meta.selectedSurvivor] || SURVIVORS[0];
  const activeLevelMeta = LEVELS.find((l) => l.id === selectedLevel) || LEVELS[0];
  const activeModeMeta = GAME_MODES.find((m) => m.id === selectedMode) || GAME_MODES[0];

  const handlePurchase = (item: ShopItem) => {
    if (meta.soulShards < item.price) {
      onShowToast('Not enough Soul Shards!');
      return;
    }
    const next: MetaProgress = { ...meta, soulShards: meta.soulShards - item.price };
    if (item.weaponId && !next.unlockedWeapons.includes(item.weaponId)) {
      next.unlockedWeapons = [...next.unlockedWeapons, item.weaponId];
    }
    if (item.survivorId && !next.unlockedSurvivors.includes(item.survivorId)) {
      next.unlockedSurvivors = [...next.unlockedSurvivors, item.survivorId];
      next.selectedSurvivor = item.survivorId;
    }
    if (item.itemId && !next.purchasedEquipment.includes(item.itemId)) {
      next.purchasedEquipment = [...next.purchasedEquipment, item.itemId];
    }
    onUpdateMeta(next);
    onShowToast(`Unlocked ${item.name}!`);
  };

  const handleUnlockSurvivor = (id: SurvivorId, cost: number) => {
    if (meta.soulShards < cost) {
      onShowToast('Need more Soul Shards!');
      return;
    }
    onUpdateMeta({
      ...meta,
      soulShards: meta.soulShards - cost,
      unlockedSurvivors: [...meta.unlockedSurvivors, id],
      selectedSurvivor: id,
    });
    onShowToast(`Recruited ${SURVIVOR_MAP[id]?.name}!`);
  };

  const handleUpdateCustomization = (c: SurvivorCustomization) => {
    onUpdateMeta({ ...meta, survivorCustomization: c });
  };

  if (exitedNotice) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center p-6 text-center"
        style={{ backgroundColor: theme.bg, color: theme.textPrimary }}
      >
        <img src="/assets/sliced/logo/purnima_logo.png" alt="THE PURNIMA" className="mb-4 h-28 rounded-xl border object-contain" style={{ borderColor: theme.border }} />
        <h2 className="font-display text-2xl font-bold">Session Suspended</h2>
        <p className="mt-2 max-w-md text-xs" style={{ color: theme.textMuted }}>
          Your progress, Soul Shards, and theme preferences are safely stored. Return anytime beneath the full moon.
        </p>
        <button
          onClick={() => setExitedNotice(false)}
          className="theme-btn-primary mt-5 cursor-pointer rounded-xl px-7 py-3 text-xs font-bold uppercase tracking-wider"
        >
          Return To Title Menu
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none"
      style={{ backgroundColor: theme.bg, color: theme.textPrimary }}
    >
      {/* Layer 1: Theme-matched Scenic Horror Backdrop + Slow Animated Drift */}
      <img
        src={theme.backdropArt}
        alt="Devgarh Atmospheric Horizon"
        className={settings.reducedMotion ? 'pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50' : 'animate-fog-drift pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50'}
      />

      {/* Layer 2: Peripheral Monster & Castle Silhouettes */}
      <img
        src="/assets/sliced/fx/moon_castle_silhouette.png"
        alt="Lunar Castle Silhouette"
        className="pointer-events-none absolute top-4 right-4 hidden h-44 w-auto opacity-30 lg:block"
      />
      <img
        src="/assets/sliced/heroes/reaper.png"
        alt="Reaper Silhouette"
        className={settings.reducedMotion ? 'pointer-events-none absolute right-[20%] bottom-10 hidden h-[64%] w-auto opacity-20 md:block' : 'animate-silhouette-float pointer-events-none absolute right-[20%] bottom-10 hidden h-[64%] w-auto opacity-20 md:block'}
      />

      {/* Layer 3: Foreground Hero Survivor */}
      <img
        src={activeSurvivor.portrait}
        alt={activeSurvivor.name}
        className="pointer-events-none absolute right-2 bottom-0 hidden h-[78%] w-auto object-contain drop-shadow-[0_0_32px_rgba(0,0,0,0.95)] sm:block md:right-8"
      />

      {/* Theme Vignette Gradient */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(95deg, ${theme.bg} 22%, rgba(0,0,0,0.52) 62%, ${theme.bg} 100%)`,
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-8 sm:pt-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/sliced/logo/purnima_logo.png"
            alt="THE PURNIMA Logo"
            className="h-11 w-auto rounded-lg border object-contain sm:h-12"
            style={{ borderColor: theme.border }}
          />
          <div>
            <p className="font-hindi text-[11px] font-semibold tracking-wider" style={{ color: theme.accentText }}>
              द पूर्णिमा · {theme.name}
            </p>
            <p className="text-[11px]" style={{ color: theme.textMuted }}>
              Survivor: <strong style={{ color: theme.textPrimary }}>{activeSurvivor.name}</strong> · Lv.{meta.level}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubscreen('profile')}
            className="theme-btn-secondary flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accentText }} />
            <span className="font-mono-tabular">{meta.soulShards} Shards</span>
          </button>

          <button
            onClick={() => {
              setSettingsTab('themes');
              setSubscreen('settings');
            }}
            className="theme-btn-secondary flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Palette className="h-3.5 w-3.5" style={{ color: theme.accentText }} />
            Themes ({theme.number}/10)
          </button>

          <button
            onClick={() => {
              setSettingsTab('graphics');
              setSubscreen('settings');
            }}
            className="theme-btn-secondary flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex flex-1 flex-col justify-center px-5 py-2 sm:px-10">
        <div className="max-w-lg space-y-3">
          <p className="text-[11px] font-bold tracking-[0.24em] uppercase" style={{ color: theme.accentText }}>
            10 Environments · 16 Horrors · 7 Survivors
          </p>
          <h1 className="font-display text-3xl font-black tracking-wider sm:text-5xl">
            THE PURNIMA
          </h1>
          <p className="text-xs leading-relaxed sm:text-sm" style={{ color: theme.textMuted }}>
            Active Deployment: <strong style={{ color: theme.textPrimary }}>{activeModeMeta.title}</strong> in{' '}
            <strong style={{ color: theme.textPrimary }}>
              Level {activeLevelMeta.id}. {activeLevelMeta.title}
            </strong>
          </p>

          {/* Primary Play / Continue / New Game Stack */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => setSubscreen('briefing')}
              className="theme-btn-primary flex min-h-12 cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 font-display text-sm font-bold tracking-wider whitespace-nowrap uppercase"
            >
              <Play className="h-4 w-4" />
              Play Mission
            </button>

            {saveData && (
              <button
                onClick={() =>
                  onLaunchGame({
                    levelId: saveData.chapter,
                    mode: saveData.mode || 'story',
                    resetPos: false,
                    useSave: true,
                  })
                }
                className="theme-btn-secondary flex min-h-12 cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" style={{ color: theme.accentText }} />
                Continue (Lv.{saveData.chapter})
              </button>
            )}

            <button
              onClick={() => (saveData ? setSubscreen('confirm_new') : onLaunchGame({ levelId: 1, mode: 'story', resetPos: true }))}
              className="theme-btn-secondary flex min-h-12 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
            >
              New Game
            </button>
          </div>

          {/* Hub Navigation Grid */}
          <div className="grid grid-cols-3 gap-2 pt-2 sm:grid-cols-4">
            <button
              onClick={() => setSubscreen('modes')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Gamepad2 className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              Modes
            </button>
            <button
              onClick={() => setSubscreen('characters')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Users className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              Survivors
            </button>
            <button
              onClick={() => setSubscreen('levels')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              10 Levels
            </button>
            <button
              onClick={() => setSubscreen('map')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              World Map
            </button>
            <button
              onClick={() => setSubscreen('monsters')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Skull className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              Monsters
            </button>
            <button
              onClick={() => setSubscreen('shop')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              Shop
            </button>
            <button
              onClick={() => setSubscreen('profile')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
              Profile
            </button>
            <button
              onClick={() => setSubscreen('confirm_exit')}
              className="theme-card flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap hover:brightness-125"
            >
              <Power className="h-3.5 w-3.5 shrink-0" />
              Exit
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Status Strip */}
      <footer
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t px-5 py-2 text-[11px] sm:px-10"
        style={{ borderColor: theme.border, backgroundColor: 'rgba(0,0,0,0.45)', color: theme.textMuted }}
      >
        <span>
          Desktop: WASD Move · Mouse Aim · LMB Shoot/Slash · 1-4 Weapons · E Interact · F Flashlight · C Crouch · Tab Inventory
        </span>
        <span className="font-mono-tabular">
          Endings: {meta.unlockedEndings.length}/4 · Slain: {meta.totalKills}
        </span>
      </footer>

      {/* Sub-screens & Modals */}
      {subscreen === 'modes' && (
        <GameModesModal
          selectedMode={selectedMode}
          selectedLevel={selectedLevel}
          theme={theme}
          onSelectMode={setSelectedMode}
          onLaunchBriefing={(m) => {
            setSelectedMode(m);
            setSubscreen('briefing');
          }}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'characters' && (
        <CharacterSelectModal
          meta={meta}
          theme={theme}
          onSelectSurvivor={(id) => {
            onUpdateMeta({ ...meta, selectedSurvivor: id });
            onShowToast(`${SURVIVOR_MAP[id]?.name} equipped!`);
          }}
          onUnlockSurvivor={handleUnlockSurvivor}
          onUpdateCustomization={handleUpdateCustomization}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'monsters' && <MonsterGalleryModal theme={theme} onClose={() => setSubscreen(null)} />}

      {(subscreen === 'levels' || subscreen === 'map') && (
        <LevelAndMapModal
          selectedLevel={selectedLevel}
          unlockedChapters={meta.unlockedChapters}
          theme={theme}
          initialTab={subscreen === 'map' ? 'map' : 'levels'}
          onSelectLevel={setSelectedLevel}
          onProceedBriefing={(id) => {
            setSelectedLevel(id);
            setSubscreen('briefing');
          }}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'briefing' && (
        <MissionBriefingModal
          levelId={selectedLevel}
          modeId={selectedMode}
          meta={meta}
          theme={theme}
          onChangeLevel={() => setSubscreen('levels')}
          onChangeMode={() => setSubscreen('modes')}
          onLaunch={() => {
            setSubscreen(null);
            onLaunchGame({ levelId: selectedLevel, mode: selectedMode, resetPos: true });
          }}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'shop' && (
        <ShopModal meta={meta} theme={theme} onPurchase={handlePurchase} onClose={() => setSubscreen(null)} />
      )}

      {subscreen === 'profile' && (
        <ProfileHubModal
          meta={meta}
          theme={theme}
          onUpdateName={(name) => onUpdateMeta({ ...meta, playerName: name })}
          onClaimAchievement={(id, shards) => {
            onUpdateMeta({
              ...meta,
              soulShards: meta.soulShards + shards,
              unlockedAchievements: [...meta.unlockedAchievements, id],
            });
            onShowToast(`Claimed +${shards} Soul Shards!`);
          }}
          onClaimReward={(id, shards) => {
            onUpdateMeta({
              ...meta,
              soulShards: meta.soulShards + shards,
              claimedRewards: [...meta.claimedRewards, id],
            });
            onShowToast(`Reward Claimed: +${shards} Soul Shards!`);
          }}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'settings' && (
        <SettingsModal
          settings={settings}
          theme={theme}
          initialTab={settingsTab}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setSubscreen(null)}
        />
      )}

      {subscreen === 'confirm_new' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
          <div className="theme-surface max-w-sm space-y-4 rounded-2xl border p-6 text-center">
            <AlertTriangle className="mx-auto h-10 w-10" style={{ color: theme.accentText }} />
            <h3 className="font-display text-lg font-bold">Start Fresh Campaign?</h3>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              This begins a new Level 1 Story checkpoint. Your Soul Shards, Achievements, and Unlocked Survivors remain safe.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setSubscreen(null);
                  onLaunchGame({ levelId: 1, mode: 'story', resetPos: true });
                }}
                className="theme-btn-primary flex-1 cursor-pointer rounded-lg py-2.5 text-xs font-bold"
              >
                Start Level 1
              </button>
              <button
                onClick={() => setSubscreen(null)}
                className="theme-btn-secondary flex-1 cursor-pointer rounded-lg py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {subscreen === 'confirm_exit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
          <div className="theme-surface max-w-sm space-y-4 rounded-2xl border p-6 text-center">
            <Power className="mx-auto h-10 w-10" style={{ color: theme.accentText }} />
            <h3 className="font-display text-lg font-bold">Leave Devgarh?</h3>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Suspend the current title session? All progression is auto-saved.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setSubscreen(null);
                  setExitedNotice(true);
                }}
                className="theme-btn-primary flex-1 cursor-pointer rounded-lg py-2.5 text-xs font-bold"
              >
                Suspend
              </button>
              <button
                onClick={() => setSubscreen(null)}
                className="theme-btn-secondary flex-1 cursor-pointer rounded-lg py-2.5 text-xs font-semibold"
              >
                Stay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
