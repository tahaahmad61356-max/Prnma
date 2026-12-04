import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Check,
  Compass,
  Flame,
  Lock,
  MapPin,
  Play,
  Shield,
  Skull,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CreatureType,
  GameModeId,
  LevelId,
  MetaProgress,
  SurvivorCustomization,
  SurvivorId,
} from '../game/types';
import { ThemeConfig } from '../game/themes';
import { GAME_MODES, LEVELS, MONSTERS, SURVIVORS, SURVIVOR_MAP } from '../game/storyData';
import {
  ArticulatedRig,
  RigAnimationState,
  animateCharacterRig,
  createCreatureRig,
  createSurvivorRig,
} from '../game/characters';
import { detectSoftwareWebGL } from '../game/engine';

interface MiniPreviewProps {
  kind: 'survivor' | 'monster';
  survivorId?: SurvivorId;
  customization?: SurvivorCustomization;
  monsterType?: CreatureType;
  animState: RigAnimationState;
  theme: ThemeConfig;
}

const ThreePreviewStage: React.FC<MiniPreviewProps> = ({
  kind,
  survivorId = 'aarav',
  customization,
  monsterType = 'ghost_girl',
  animState,
  theme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animStateRef = useRef<RigAnimationState>(animState);
  animStateRef.current = animState;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const isSoft = detectSoftwareWebGL();
    const w = el.clientWidth || 260;
    const h = el.clientHeight || 240;

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoft, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoft ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(0, 1.45, kind === 'monster' && monsterType === 'mahapurnima_boss' ? 5.1 : 3.6);
    camera.lookAt(0, 1.05, 0);

    const hemi = new THREE.HemisphereLight(theme.hemiSkyHex, 0x1a1412, 1.4);
    const key = new THREE.DirectionalLight(theme.moonTintHex, 2.2);
    key.position.set(2.5, 4, 3);
    const rim = new THREE.PointLight(theme.particleHex, 2.5, 10);
    rim.position.set(-2, 2.2, -1.5);
    scene.add(hemi, key, rim);

    // Pedestal disc
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0x18141c, roughness: 0.4, metalness: 0.5 })
    );
    disc.position.y = -0.06;
    scene.add(disc);

    const rig: ArticulatedRig =
      kind === 'survivor'
        ? createSurvivorRig(survivorId, customization)
        : createCreatureRig(monsterType);
    scene.add(rig.root);

    let raf = 0;
    const start = performance.now();
    const renderLoop = (now: number) => {
      const t = (now - start) * 0.001;
      rig.root.rotation.y = t * 0.65;
      animateCharacterRig(rig, animStateRef.current, t, (t * 1.4) % 1, 0);
      renderer.render(scene, camera);
      if (isSoft) {
        raf = window.setTimeout(() => requestAnimationFrame(renderLoop), 75);
      } else {
        raf = requestAnimationFrame(renderLoop);
      }
    };
    raf = requestAnimationFrame(renderLoop);

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 260;
      const nh = el.clientHeight || 240;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      renderer.dispose();
    };
  }, [kind, survivorId, customization, monsterType, theme]);

  return <div ref={containerRef} className="h-52 w-full sm:h-60" />;
};

// =========================================================================
// 1. GAME MODES MODAL (6 Playable Modes)
// =========================================================================
export const GameModesModal: React.FC<{
  selectedMode: GameModeId;
  selectedLevel: LevelId;
  theme: ThemeConfig;
  onSelectMode: (mode: GameModeId) => void;
  onLaunchBriefing: (mode: GameModeId) => void;
  onClose: () => void;
}> = ({ selectedMode, selectedLevel, theme, onSelectMode, onLaunchBriefing, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wider sm:text-xl">Game Modes</h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Choose how you enter Devgarh · Active Map: Level {selectedLevel}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Game Modes"
            className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3.5 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_MODES.map((m) => {
            const active = m.id === selectedMode;
            return (
              <div
                key={m.id}
                onClick={() => onSelectMode(m.id)}
                className="theme-card flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-all"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  boxShadow: active ? `0 0 22px ${theme.glowColor}` : undefined,
                }}
              >
                <div className="relative h-28 w-full overflow-hidden">
                  <img src={m.image} alt={m.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                  <span
                    className="absolute top-2 right-2 rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                    style={{ backgroundColor: theme.accent, color: '#fff' }}
                  >
                    {m.difficulty}
                  </span>
                  <div className="absolute bottom-2 left-3">
                    <h3 className="font-display text-sm font-bold text-white">{m.title}</h3>
                    <p className="text-[10px]" style={{ color: theme.accentText }}>
                      {m.subtitle}
                    </p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                  <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                    {m.description}
                  </p>
                  <p className="text-[10px] font-medium" style={{ color: theme.accentText }}>
                    {m.rulesSummary}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onLaunchBriefing(m.id);
                    }}
                    className="theme-btn-primary mt-1 flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Select &amp; Prepare
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. CHARACTER SELECT & CUSTOMIZATION (7 Survivors + Live 3D Rig)
// =========================================================================
export const CharacterSelectModal: React.FC<{
  meta: MetaProgress;
  theme: ThemeConfig;
  onSelectSurvivor: (id: SurvivorId) => void;
  onUnlockSurvivor: (id: SurvivorId, cost: number) => void;
  onUpdateCustomization: (c: SurvivorCustomization) => void;
  onClose: () => void;
}> = ({ meta, theme, onSelectSurvivor, onUnlockSurvivor, onUpdateCustomization, onClose }) => {
  const [inspectId, setInspectId] = useState<SurvivorId>(meta.selectedSurvivor || 'aarav');
  const [animState, setAnimState] = useState<RigAnimationState>('idle');
  const surv = SURVIVOR_MAP[inspectId] || SURVIVORS[0];
  const unlocked = meta.unlockedSurvivors.includes(surv.id);
  const isSelected = meta.selectedSurvivor === surv.id;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wider sm:text-xl">
              Survivors Roster &amp; Customization
            </h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Soul Shards Available: <span className="font-bold font-mono-tabular">{meta.soulShards}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Character Select"
            className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12">
          {/* Left: 7 Survivors List */}
          <div className="grid gap-2 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
            {SURVIVORS.map((s) => {
              const isOwned = meta.unlockedSurvivors.includes(s.id);
              const active = inspectId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setInspectId(s.id)}
                  className="theme-card flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all"
                  style={{
                    borderColor: active ? theme.accent : theme.border,
                    backgroundColor: active ? theme.accentSoft : undefined,
                  }}
                >
                  <img
                    src={s.portrait}
                    alt={s.name}
                    className="h-14 w-14 shrink-0 rounded-lg border object-cover"
                    style={{ borderColor: theme.border }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold">{s.name}</span>
                      {meta.selectedSurvivor === s.id ? (
                        <span className="shrink-0 rounded bg-emerald-900/70 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          EQUIPPED
                        </span>
                      ) : !isOwned ? (
                        <span
                          className="shrink-0 rounded px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: theme.accentSoft, color: theme.accentText }}
                        >
                          {s.unlockCost} Shards
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[11px]" style={{ color: theme.textMuted }}>
                      {s.role}
                    </p>
                    <p className="truncate text-[10px]" style={{ color: theme.accentText }}>
                      {s.perk}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: 3D Preview + Stats + Customization */}
          <div className="theme-card flex flex-col justify-between gap-3 rounded-xl border p-4 lg:col-span-6">
            <div>
              <div className="relative overflow-hidden rounded-xl border bg-black/50" style={{ borderColor: theme.border }}>
                <ThreePreviewStage
                  kind="survivor"
                  survivorId={surv.id}
                  customization={meta.survivorCustomization}
                  animState={animState}
                  theme={theme}
                />
                <div className="flex flex-wrap gap-1 border-t p-2" style={{ borderColor: theme.border }}>
                  {(['idle', 'walk', 'sprint', 'crouch', 'attack'] as RigAnimationState[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => setAnimState(st)}
                      className="cursor-pointer rounded px-2.5 py-1 text-[10px] font-semibold uppercase whitespace-nowrap"
                      style={{
                        backgroundColor: animState === st ? theme.accent : theme.surface,
                        color: '#fff',
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="mt-3 font-display text-lg font-bold">{surv.name}</h3>
              <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                {surv.bio}
              </p>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center font-mono-tabular">
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>HP</p>
                  <p className="text-sm font-bold">{surv.baseHealth}</p>
                </div>
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>STAMINA</p>
                  <p className="text-sm font-bold">{surv.baseStamina}</p>
                </div>
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>DMG</p>
                  <p className="text-sm font-bold">{Math.round(surv.damageBonus * 100)}%</p>
                </div>
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>LIGHT</p>
                  <p className="text-sm font-bold">{Math.round(surv.batteryBonus * 100)}%</p>
                </div>
              </div>

              {/* Outfit / Headgear / Lantern Customization */}
              <div className="mt-3 space-y-2 rounded-xl border p-3 theme-surface">
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentText }}>
                  Gear Customization
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="w-16 text-[11px]" style={{ color: theme.textMuted }}>Outfit:</span>
                  {(['classic', 'tactical', 'ritual', 'stealth'] as SurvivorCustomization['outfitVariant'][]).map((v) => (
                    <button
                      key={v}
                      onClick={() => onUpdateCustomization({ ...meta.survivorCustomization, outfitVariant: v })}
                      className="cursor-pointer rounded border px-2 py-1 text-[10px] capitalize"
                      style={{
                        borderColor: meta.survivorCustomization.outfitVariant === v ? theme.accent : theme.border,
                        backgroundColor: meta.survivorCustomization.outfitVariant === v ? theme.accentSoft : 'transparent',
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="w-16 text-[11px]" style={{ color: theme.textMuted }}>Headgear:</span>
                  {(['default', 'hood', 'cap', 'turban'] as SurvivorCustomization['headgear'][]).map((h) => (
                    <button
                      key={h}
                      onClick={() => onUpdateCustomization({ ...meta.survivorCustomization, headgear: h })}
                      className="cursor-pointer rounded border px-2 py-1 text-[10px] capitalize"
                      style={{
                        borderColor: meta.survivorCustomization.headgear === h ? theme.accent : theme.border,
                        backgroundColor: meta.survivorCustomization.headgear === h ? theme.accentSoft : 'transparent',
                      }}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="w-16 text-[11px]" style={{ color: theme.textMuted }}>Lantern:</span>
                  {(['amber', 'crimson', 'ghost_blue', 'emerald'] as SurvivorCustomization['lanternColor'][]).map((l) => (
                    <button
                      key={l}
                      onClick={() => onUpdateCustomization({ ...meta.survivorCustomization, lanternColor: l })}
                      className="cursor-pointer rounded border px-2 py-1 text-[10px] capitalize"
                      style={{
                        borderColor: meta.survivorCustomization.lanternColor === l ? theme.accent : theme.border,
                        backgroundColor: meta.survivorCustomization.lanternColor === l ? theme.accentSoft : 'transparent',
                      }}
                    >
                      {l.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              {unlocked ? (
                <button
                  onClick={() => onSelectSurvivor(surv.id)}
                  className="theme-btn-primary flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  <UserCheck className="h-4 w-4" />
                  {isSelected ? 'Currently Equipped' : `Select ${surv.name}`}
                </button>
              ) : (
                <button
                  disabled={meta.soulShards < surv.unlockCost}
                  onClick={() => onUnlockSurvivor(surv.id, surv.unlockCost)}
                  className="theme-btn-primary flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-45"
                >
                  <Lock className="h-4 w-4" />
                  Unlock for {surv.unlockCost} Soul Shards
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 3. MONSTER GALLERY MODAL (All 16 Supernatural + Monsters + Bosses + 3D Inspect)
// =========================================================================
export const MonsterGalleryModal: React.FC<{
  theme: ThemeConfig;
  onClose: () => void;
}> = ({ theme, onClose }) => {
  const [filter, setFilter] = useState<'All' | 'Supernatural' | 'Monster' | 'Boss'>('All');
  const [selectedId, setSelectedId] = useState<CreatureType>('ghost_girl');
  const [animState, setAnimState] = useState<RigAnimationState>('idle');

  const filtered = MONSTERS.filter((m) => filter === 'All' || m.category === filter);
  const current = MONSTERS.find((m) => m.id === selectedId) || MONSTERS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wider sm:text-xl">
              Monster &amp; Supernatural Bestiary ({MONSTERS.length})
            </h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Inspect 3D anatomy, abilities, and AI threat behaviors across all 16 Devgarh horrors
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(['All', 'Supernatural', 'Monster', 'Boss'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                style={{
                  borderColor: filter === cat ? theme.accent : theme.border,
                  backgroundColor: filter === cat ? theme.accent : 'transparent',
                  color: filter === cat ? '#fff' : theme.textMuted,
                }}
              >
                {cat}
              </button>
            ))}
            <button
              onClick={onClose}
              aria-label="Close Monster Gallery"
              className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12">
          {/* Grid of 16 monsters */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-7 lg:grid-cols-4">
            {filtered.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className="theme-card flex cursor-pointer flex-col items-center rounded-xl border p-2 text-center transition-all"
                  style={{
                    borderColor: active ? theme.accent : theme.border,
                    backgroundColor: active ? theme.accentSoft : undefined,
                  }}
                >
                  <img src={m.portrait} alt={m.name} className="h-20 w-20 rounded-lg object-contain" />
                  <p className="mt-1.5 line-clamp-2 text-[11px] font-bold leading-tight">{m.name}</p>
                  <span className="mt-0.5 text-[9px] font-semibold uppercase" style={{ color: theme.accentText }}>
                    {m.category}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3D Interactive Inspection */}
          <div className="theme-card flex flex-col justify-between gap-3 rounded-xl border p-4 lg:col-span-5">
            <div>
              <div className="relative overflow-hidden rounded-xl border bg-black/55" style={{ borderColor: theme.border }}>
                <ThreePreviewStage kind="monster" monsterType={current.id} animState={animState} theme={theme} />
                <div className="flex flex-wrap gap-1 border-t p-2" style={{ borderColor: theme.border }}>
                  {(['idle', 'patrol', 'chase', 'attack', 'roar'] as RigAnimationState[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => setAnimState(st)}
                      className="cursor-pointer rounded px-2.5 py-1 text-[10px] font-semibold uppercase"
                      style={{ backgroundColor: animState === st ? theme.accent : theme.surface, color: '#fff' }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold sm:text-lg">{current.name}</h3>
                <span
                  className="shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                  style={{ backgroundColor: theme.accentSoft, color: theme.accentText }}
                >
                  Threat: {current.threat}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                {current.description}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono-tabular">
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>HP</p>
                  <p className="text-sm font-bold">{current.hp}</p>
                </div>
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>SPEED</p>
                  <p className="text-sm font-bold">{current.speed.toFixed(1)}</p>
                </div>
                <div className="rounded-lg border p-2 theme-surface">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>DAMAGE</p>
                  <p className="text-sm font-bold">{current.damage}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {current.abilities.map((ab) => (
                  <span
                    key={ab}
                    className="rounded border px-2 py-0.5 text-[10px] font-medium"
                    style={{ borderColor: theme.border, color: theme.accentText }}
                  >
                    {ab}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[11px] italic" style={{ color: theme.textMuted }}>
                AI Profile: {current.behaviorProfile}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 4. LEVEL SELECT & INTERACTIVE WORLD MAP (All 10 Horror Environments)
// =========================================================================
export const LevelAndMapModal: React.FC<{
  selectedLevel: LevelId;
  unlockedChapters: LevelId[];
  theme: ThemeConfig;
  initialTab?: 'levels' | 'map';
  onSelectLevel: (id: LevelId) => void;
  onProceedBriefing: (id: LevelId) => void;
  onClose: () => void;
}> = ({ selectedLevel, unlockedChapters, theme, initialTab = 'levels', onSelectLevel, onProceedBriefing, onClose }) => {
  const [tab, setTab] = useState<'levels' | 'map'>(initialTab);
  const current = LEVELS.find((l) => l.id === selectedLevel) || LEVELS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wider sm:text-xl">
              Devgarh Regions &amp; World Map (10 Environments)
            </h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Explore every cursed sector from the Zamindar Haveli to the Demonic Realm
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('levels')}
              className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
              style={{
                borderColor: tab === 'levels' ? theme.accent : theme.border,
                backgroundColor: tab === 'levels' ? theme.accent : 'transparent',
                color: tab === 'levels' ? '#fff' : theme.textMuted,
              }}
            >
              10 Levels Grid
            </button>
            <button
              onClick={() => setTab('map')}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
              style={{
                borderColor: tab === 'map' ? theme.accent : theme.border,
                backgroundColor: tab === 'map' ? theme.accent : 'transparent',
                color: tab === 'map' ? '#fff' : theme.textMuted,
              }}
            >
              <Compass className="h-3.5 w-3.5" />
              Interactive World Map
            </button>
            <button
              onClick={onClose}
              aria-label="Close Level Select"
              className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {tab === 'levels' ? (
          <div className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">
            {LEVELS.map((lvl) => {
              const unlocked = unlockedChapters.includes(lvl.id);
              const active = selectedLevel === lvl.id;
              return (
                <div
                  key={lvl.id}
                  onClick={() => unlocked && onSelectLevel(lvl.id)}
                  className="theme-card flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-all"
                  style={{
                    borderColor: active ? theme.accent : theme.border,
                    boxShadow: active ? `0 0 20px ${theme.glowColor}` : undefined,
                  }}
                >
                  <div className="relative h-28 w-full overflow-hidden">
                    <img src={lvl.slicedArt || lvl.image} alt={lvl.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                    <span
                      className="absolute top-2 left-2 rounded px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: 'rgba(0,0,0,0.75)', color: theme.accentText }}
                    >
                      LEVEL {lvl.id}
                    </span>
                    <span className="absolute top-2 right-2 rounded bg-black/70 px-2 py-0.5 text-[10px] text-zinc-200">
                      {lvl.difficultyLabel}
                    </span>
                    <div className="absolute bottom-2 left-3 right-3">
                      <h3 className="font-display text-sm font-bold text-white">{lvl.title}</h3>
                      <p className="truncate font-hindi text-[10px]" style={{ color: theme.accentText }}>
                        {lvl.hindiTitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                    <p className="line-clamp-3 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                      {lvl.summary}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onProceedBriefing(lvl.id);
                      }}
                      className="theme-btn-primary flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Deploy Here
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12">
            {/* Visual Devgarh Cartography Map */}
            <div
              className="relative min-h-[340px] overflow-hidden rounded-xl border lg:col-span-8"
              style={{ borderColor: theme.border, backgroundColor: theme.bgElevated }}
            >
              <img
                src="/assets/sliced/environments/env_abandoned_village.png"
                alt="Devgarh Map"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {LEVELS.slice(0, -1).map((lvl, idx) => {
                  const next = LEVELS[idx + 1];
                  return (
                    <line
                      key={lvl.id}
                      x1={lvl.mapPos.x}
                      y1={lvl.mapPos.y}
                      x2={next.mapPos.x}
                      y2={next.mapPos.y}
                      stroke={theme.accentText}
                      strokeOpacity="0.45"
                      strokeWidth="0.6"
                      strokeDasharray="1.5 1.2"
                    />
                  );
                })}
              </svg>

              {LEVELS.map((lvl) => {
                const active = lvl.id === selectedLevel;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => onSelectLevel(lvl.id)}
                    style={{ left: `${lvl.mapPos.x}%`, top: `${lvl.mapPos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                  >
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg transition-transform group-hover:scale-110"
                      style={{
                        borderColor: active ? '#fff' : theme.accentText,
                        backgroundColor: active ? theme.accent : theme.surface,
                        boxShadow: active ? `0 0 18px ${theme.glowColor}` : undefined,
                      }}
                    >
                      <MapPin className="h-4 w-4 text-white" />
                    </div>
                    <span
                      className="mt-1 block rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap shadow"
                      style={{ backgroundColor: 'rgba(0,0,0,0.85)', color: active ? theme.accentText : '#e4e4e7' }}
                    >
                      {lvl.id}. {lvl.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Node Details */}
            <div className="theme-card flex flex-col justify-between gap-3 rounded-xl border p-4 lg:col-span-4">
              <div>
                <img
                  src={current.slicedArt || current.image}
                  alt={current.title}
                  className="h-36 w-full rounded-lg border object-cover"
                  style={{ borderColor: theme.border }}
                />
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentText }}>
                  Sector {current.id} · {current.environmentType}
                </p>
                <h3 className="font-display text-lg font-bold">{current.title}</h3>
                <p className="font-hindi text-xs" style={{ color: theme.textMuted }}>{current.hindiTitle}</p>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.textMuted }}>{current.summary}</p>
                <div className="mt-3">
                  <p className="text-[10px] font-bold uppercase" style={{ color: theme.accentText }}>
                    Active Entities In Sector
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {current.featuredCreatures.map((cid) => (
                      <span
                        key={cid}
                        className="rounded border px-2 py-0.5 text-[10px] capitalize"
                        style={{ borderColor: theme.border }}
                      >
                        {cid.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                onClick={() => onProceedBriefing(current.id)}
                className="theme-btn-primary flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                <Play className="h-4 w-4" />
                Open Mission Briefing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// 5. MISSION BRIEFING MODAL (Pre-Deployment Check)
// =========================================================================
export const MissionBriefingModal: React.FC<{
  levelId: LevelId;
  modeId: GameModeId;
  meta: MetaProgress;
  theme: ThemeConfig;
  onChangeLevel: () => void;
  onChangeMode: () => void;
  onLaunch: () => void;
  onClose: () => void;
}> = ({ levelId, modeId, meta, theme, onChangeLevel, onChangeMode, onLaunch, onClose }) => {
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
  const mode = GAME_MODES.find((m) => m.id === modeId) || GAME_MODES[0];
  const surv = SURVIVOR_MAP[meta.selectedSurvivor] || SURVIVORS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/86 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="relative h-40 w-full overflow-hidden">
          <img src={level.slicedArt || level.image} alt={level.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
          <button
            onClick={onClose}
            aria-label="Close Briefing"
            className="theme-btn-secondary absolute top-3 right-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-5 right-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase" style={{ color: theme.accentText }}>
                Mission Briefing · {mode.title}
              </p>
              <h2 className="font-display text-2xl font-bold text-white">
                {level.id}. {level.title}
              </h2>
            </div>
            <span className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold" style={{ borderColor: theme.border, backgroundColor: theme.surface }}>
              {level.difficultyLabel}
            </span>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <p className="text-xs leading-relaxed sm:text-sm" style={{ color: theme.textMuted }}>
            {level.briefing}
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="theme-card rounded-xl border p-3">
              <p className="text-[10px] font-bold uppercase" style={{ color: theme.accentText }}>Survivor</p>
              <div className="mt-1.5 flex items-center gap-2.5">
                <img src={surv.portrait} alt={surv.name} className="h-10 w-10 rounded-lg object-cover" />
                <div>
                  <p className="text-xs font-bold">{surv.name}</p>
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>{surv.perk.split('·')[0]}</p>
                </div>
              </div>
            </div>

            <div className="theme-card flex flex-col justify-between rounded-xl border p-3">
              <div>
                <p className="text-[10px] font-bold uppercase" style={{ color: theme.accentText }}>Location</p>
                <p className="mt-1 text-xs font-bold">{level.location}</p>
              </div>
              <button onClick={onChangeLevel} className="mt-2 cursor-pointer text-left text-[11px] underline" style={{ color: theme.accentText }}>
                Switch Environment
              </button>
            </div>

            <div className="theme-card flex flex-col justify-between rounded-xl border p-3">
              <div>
                <p className="text-[10px] font-bold uppercase" style={{ color: theme.accentText }}>Active Rules</p>
                <p className="mt-1 text-xs font-bold">{mode.title}</p>
              </div>
              <button onClick={onChangeMode} className="mt-2 cursor-pointer text-left text-[11px] underline" style={{ color: theme.accentText }}>
                Switch Game Mode
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 theme-card text-xs">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" style={{ color: theme.accentText }} />
              <span>
                Gear:{' '}
                {meta.purchasedEquipment.length
                  ? meta.purchasedEquipment.map((e) => (e === 'equip_kevlar_vest' ? 'Tactical Vest' : 'Purnima Amulet')).join(', ')
                  : 'Standard Field Kit'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4" style={{ color: theme.accentText }} />
              <span>Weapons: {meta.unlockedWeapons.join(', ').toUpperCase()}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              onClick={onLaunch}
              className="theme-btn-primary flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl font-display text-sm font-bold tracking-widest uppercase"
            >
              <Play className="h-4 w-4" />
              Enter {level.title}
            </button>
            <button
              onClick={onClose}
              className="theme-btn-secondary min-h-12 cursor-pointer rounded-xl px-6 text-xs font-semibold"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
