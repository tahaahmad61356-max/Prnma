import React, { useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Gift,
  Palette,
  ShoppingBag,
  Sliders,
  Sparkles,
  Trophy,
  User,
  Volume2,
  Gamepad2,
  Monitor,
  X,
} from 'lucide-react';
import {
  DifficultyId,
  GameSettings,
  LanguageId,
  MetaProgress,
  QualityPreset,
  ShopItem,
} from '../game/types';
import { THEME_LIST, ThemeConfig } from '../game/themes';
import { ACHIEVEMENTS, REWARD_TIERS, SHOP_ITEMS, SURVIVOR_MAP } from '../game/storyData';

// =========================================================================
// 1. SHOP MODAL (Weapons, Equipment, Recruit Survivors via Soul Shards)
// =========================================================================
export const ShopModal: React.FC<{
  meta: MetaProgress;
  theme: ThemeConfig;
  onPurchase: (item: ShopItem) => void;
  onClose: () => void;
}> = ({ meta, theme, onPurchase, onClose }) => {
  const [cat, setCat] = useState<'all' | 'weapon' | 'equipment' | 'survivor'>('all');

  const isOwned = (item: ShopItem) => {
    if (item.weaponId) return meta.unlockedWeapons.includes(item.weaponId);
    if (item.survivorId) return meta.unlockedSurvivors.includes(item.survivorId);
    if (item.itemId) return meta.purchasedEquipment.includes(item.itemId);
    return false;
  };

  const list = SHOP_ITEMS.filter((it) => cat === 'all' || it.category === cat);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5" style={{ color: theme.accentText }} />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wider sm:text-xl">
                Devgarh Black Market Armory
              </h2>
              <p className="text-xs" style={{ color: theme.textMuted }}>
                Spend Soul Shards earned from slaying entities &amp; completing runs
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-tabular text-xs font-bold"
              style={{ borderColor: theme.border, backgroundColor: theme.accentSoft, color: theme.accentText }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {meta.soulShards} Shards
            </div>
            <button
              onClick={onClose}
              aria-label="Close Shop"
              className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex gap-2 border-b px-5 py-2.5" style={{ borderColor: theme.border }}>
          {(['all', 'weapon', 'equipment', 'survivor'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap"
              style={{
                borderColor: cat === c ? theme.accent : theme.border,
                backgroundColor: cat === c ? theme.accent : 'transparent',
                color: cat === c ? '#fff' : theme.textMuted,
              }}
            >
              {c === 'all' ? 'All Goods' : `${c}s`}
            </button>
          ))}
        </div>

        <div className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((it) => {
            const owned = isOwned(it);
            const canAfford = meta.soulShards >= it.price;
            return (
              <div key={it.id} className="theme-card flex flex-col justify-between gap-3 rounded-xl border p-3.5">
                <div className="flex items-start gap-3">
                  <img
                    src={it.icon}
                    alt={it.name}
                    className="h-14 w-14 shrink-0 rounded-lg border bg-black/50 object-contain p-1"
                    style={{ borderColor: theme.border }}
                  />
                  <div>
                    <span className="text-[10px] font-bold uppercase" style={{ color: theme.accentText }}>
                      {it.category}
                    </span>
                    <h3 className="text-sm font-bold leading-snug">{it.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                      {it.description}
                    </p>
                  </div>
                </div>
                {owned ? (
                  <div className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-700/50 bg-emerald-950/50 text-xs font-bold text-emerald-300">
                    <Check className="h-4 w-4" />
                    Owned &amp; Active
                  </div>
                ) : (
                  <button
                    disabled={!canAfford}
                    onClick={() => onPurchase(it)}
                    className="theme-btn-primary flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-bold disabled:opacity-45"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Unlock ({it.price} Shards)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. PROFILE, ACHIEVEMENTS, REWARDS & LEADERBOARD HUB
// =========================================================================
export const ProfileHubModal: React.FC<{
  meta: MetaProgress;
  theme: ThemeConfig;
  initialTab?: 'profile' | 'achievements' | 'rewards' | 'leaderboard';
  onUpdateName: (name: string) => void;
  onClaimAchievement: (id: string, shards: number) => void;
  onClaimReward: (id: string, shards: number) => void;
  onClose: () => void;
}> = ({ meta, theme, initialTab = 'profile', onUpdateName, onClaimAchievement, onClaimReward, onClose }) => {
  const [tab, setTab] = useState(initialTab);
  const [nameInput, setNameInput] = useState(meta.playerName);

  const achEligible: Record<string, boolean> = {
    first_blood: meta.totalKills >= 1,
    hunter_25: meta.totalKills >= 25,
    survivor_haveli: meta.missionsCompleted >= 1 || meta.unlockedEndings.length > 0,
    collector_lore: meta.xp >= 150,
    ending_unlocked: meta.unlockedEndings.length >= 1,
    secret_ending: meta.unlockedEndings.includes('SECRET'),
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'profile', label: 'Profile', icon: User },
                { id: 'achievements', label: 'Achievements', icon: Award },
                { id: 'rewards', label: 'Rewards', icon: Gift },
                { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  style={{
                    borderColor: tab === t.id ? theme.accent : theme.border,
                    backgroundColor: tab === t.id ? theme.accent : 'transparent',
                    color: tab === t.id ? '#fff' : theme.textMuted,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={onClose}
            aria-label="Close Profile Hub"
            className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="theme-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={SURVIVOR_MAP[meta.selectedSurvivor]?.portrait || '/assets/sliced/heroes/aarav.png'}
                    alt="Survivor"
                    className="h-16 w-16 rounded-xl border object-cover"
                    style={{ borderColor: theme.border }}
                  />
                  <div>
                    <p className="text-[11px] font-bold uppercase" style={{ color: theme.accentText }}>
                      Rank Level {meta.level} Investigator
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        onBlur={() => onUpdateName(nameInput.trim() || 'Aarav Sen')}
                        maxLength={24}
                        className="rounded border bg-black/50 px-2.5 py-1 text-sm font-bold outline-none"
                        style={{ borderColor: theme.border }}
                      />
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <p className="text-xs" style={{ color: theme.textMuted }}>XP: {meta.xp}</p>
                  <p className="text-sm font-bold" style={{ color: theme.accentText }}>{meta.soulShards} Soul Shards</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono-tabular">
                <div className="theme-card rounded-xl border p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: theme.textMuted }}>Entities Slain</p>
                  <p className="mt-1 text-2xl font-bold">{meta.totalKills}</p>
                </div>
                <div className="theme-card rounded-xl border p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: theme.textMuted }}>Missions Cleared</p>
                  <p className="mt-1 text-2xl font-bold">{meta.missionsCompleted}</p>
                </div>
                <div className="theme-card rounded-xl border p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: theme.textMuted }}>Endings Found</p>
                  <p className="mt-1 text-2xl font-bold">{meta.unlockedEndings.length} / 4</p>
                </div>
                <div className="theme-card rounded-xl border p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: theme.textMuted }}>Playtime</p>
                  <p className="mt-1 text-2xl font-bold">{Math.floor(meta.totalPlaySeconds / 60)}m</p>
                </div>
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const claimed = meta.unlockedAchievements.includes(a.id);
                const ready = achEligible[a.id];
                return (
                  <div key={a.id} className="theme-card flex items-center justify-between gap-3 rounded-xl border p-3.5">
                    <div className="flex items-center gap-3">
                      <img src={a.icon} alt={a.title} className="h-11 w-11 rounded-lg bg-black/40 p-1 object-contain" />
                      <div>
                        <p className="text-sm font-bold">{a.title}</p>
                        <p className="text-xs" style={{ color: theme.textMuted }}>{a.description}</p>
                        <p className="mt-0.5 text-[10px] font-bold" style={{ color: theme.accentText }}>
                          Reward: +{a.rewardShards} Shards
                        </p>
                      </div>
                    </div>
                    {claimed ? (
                      <span className="shrink-0 rounded bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                        CLAIMED
                      </span>
                    ) : ready ? (
                      <button
                        onClick={() => onClaimAchievement(a.id, a.rewardShards)}
                        className="theme-btn-primary shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="shrink-0 text-[10px]" style={{ color: theme.textMuted }}>Locked</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'rewards' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {REWARD_TIERS.map((r) => {
                const claimed = meta.claimedRewards.includes(r.id);
                const unlocked = r.checkUnlocked({
                  totalKills: meta.totalKills,
                  missionsCompleted: meta.missionsCompleted,
                  endings: meta.unlockedEndings.length,
                });
                return (
                  <div key={r.id} className="theme-card flex items-center justify-between gap-3 rounded-xl border p-4">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Crown className="h-4 w-4" style={{ color: theme.accentText }} />
                        <p className="text-sm font-bold">{r.title}</p>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>{r.requirementLabel}</p>
                      <p className="mt-1 text-xs font-bold" style={{ color: theme.accentText }}>+{r.shards} Soul Shards</p>
                    </div>
                    {claimed ? (
                      <span className="rounded bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                        CLAIMED
                      </span>
                    ) : unlocked ? (
                      <button
                        onClick={() => onClaimReward(r.id, r.shards)}
                        className="theme-btn-primary cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold"
                      >
                        Claim Gift
                      </button>
                    ) : (
                      <span className="text-[11px]" style={{ color: theme.textMuted }}>In Progress</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="space-y-2.5">
              {meta.leaderboard.length === 0 ? (
                <div className="theme-card rounded-xl border p-8 text-center text-sm" style={{ color: theme.textMuted }}>
                  No survival runs recorded yet. Play any Survival, Endless, Boss Challenge, or Story expedition to post your score.
                </div>
              ) : (
                meta.leaderboard.map((row, i) => (
                  <div key={row.id} className="theme-card flex items-center justify-between gap-3 rounded-xl border p-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full font-mono-tabular font-bold"
                        style={{ backgroundColor: theme.accentSoft, color: theme.accentText }}
                      >
                        #{i + 1}
                      </span>
                      <div>
                        <p className="font-bold">
                          {SURVIVOR_MAP[row.survivor]?.name || row.survivor} · Level {row.levelId} ({row.mode})
                        </p>
                        <p style={{ color: theme.textMuted }}>
                          {row.kills} kills · {row.secondsSurvived}s · {row.date}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold" style={{ color: theme.accentText }}>
                      {row.score.toLocaleString()} pts
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 3. SETTINGS MODAL (Graphics, Audio, Controls, Gameplay, Appearance + 10 Themes)
// =========================================================================
export const SettingsModal: React.FC<{
  settings: GameSettings;
  theme: ThemeConfig;
  initialTab?: 'graphics' | 'audio' | 'controls' | 'gameplay' | 'themes';
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
}> = ({ settings, theme, initialTab = 'themes', onUpdateSettings, onClose }) => {
  const [tab, setTab] = useState(initialTab);
  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'themes', label: '10 Horror Themes', icon: Palette },
                { id: 'graphics', label: 'Graphics', icon: Monitor },
                { id: 'audio', label: 'Audio', icon: Volume2 },
                { id: 'controls', label: 'Controls', icon: Gamepad2 },
                { id: 'gameplay', label: 'Gameplay', icon: Sliders },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  style={{
                    borderColor: tab === t.id ? theme.accent : theme.border,
                    backgroundColor: tab === t.id ? theme.accent : 'transparent',
                    color: tab === t.id ? '#fff' : theme.textMuted,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={onClose}
            aria-label="Close Settings"
            className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: ALL 10 GLOBAL HORROR THEMES */}
          {tab === 'themes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold">Global Theme Switcher (Applies Everywhere Instantly)</h3>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    Updates menus, HUD, buttons, touch joystick, modals, and 3D moonlight/fog without restart.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span style={{ color: theme.textMuted }}>UI Scale: {Math.round(settings.uiScale * 100)}%</span>
                  <input
                    type="range"
                    min="0.9"
                    max="1.15"
                    step="0.05"
                    value={settings.uiScale}
                    onChange={(e) => update('uiScale', Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
                {THEME_LIST.map((t) => {
                  const active = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => update('theme', t.id)}
                      className="theme-card flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border p-2.5 text-left transition-all"
                      style={{
                        borderColor: active ? t.accentHover : theme.border,
                        boxShadow: active ? `0 0 22px ${t.glowColor}` : undefined,
                      }}
                    >
                      <img
                        src={t.previewCard}
                        alt={t.name}
                        className="h-20 w-36 shrink-0 rounded-lg border object-cover"
                        style={{ borderColor: t.border }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase" style={{ color: t.accentText }}>
                            Theme {t.number}
                          </span>
                          {active && (
                            <span className="rounded px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: t.accent }}>
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="truncate font-display text-sm font-bold">{t.name}</p>
                        <p className="line-clamp-2 text-[11px]" style={{ color: theme.textMuted }}>
                          {t.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: GRAPHICS & PERFORMANCE */}
          {tab === 'graphics' && (
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div>
                <p className="mb-1.5 font-semibold" style={{ color: theme.textMuted }}>Master Quality Preset</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as QualityPreset[]).map((q) => (
                    <button
                      key={q}
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          quality: q,
                          shadowQuality: q,
                          textureQuality: q,
                          particleQuality: q,
                        })
                      }
                      className="cursor-pointer rounded-lg border py-2 font-bold"
                      style={{
                        borderColor: settings.quality === q ? theme.accent : theme.border,
                        backgroundColor: settings.quality === q ? theme.accent : 'transparent',
                        color: settings.quality === q ? '#fff' : theme.textMuted,
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-semibold" style={{ color: theme.textMuted }}>FPS Cap</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {([30, 45, 60, 0] as const).map((cap) => (
                    <button
                      key={cap}
                      onClick={() => update('fpsCap', cap)}
                      className="cursor-pointer rounded-lg border py-2 font-bold"
                      style={{
                        borderColor: settings.fpsCap === cap ? theme.accent : theme.border,
                        backgroundColor: settings.fpsCap === cap ? theme.accent : 'transparent',
                        color: settings.fpsCap === cap ? '#fff' : theme.textMuted,
                      }}
                    >
                      {cap === 0 ? 'MAX' : `${cap} FPS`}
                    </button>
                  ))}
                </div>
              </div>

              <label className="theme-card flex flex-col gap-1.5 rounded-xl border p-3">
                <div className="flex justify-between">
                  <span>Resolution Scale</span>
                  <span className="font-mono-tabular">{Math.round(settings.resolutionScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="1.25"
                  step="0.05"
                  value={settings.resolutionScale}
                  onChange={(e) => update('resolutionScale', Number(e.target.value))}
                />
              </label>

              <label className="theme-card flex flex-col gap-1.5 rounded-xl border p-3">
                <div className="flex justify-between">
                  <span>Field of View (FOV)</span>
                  <span className="font-mono-tabular">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min="58"
                  max="95"
                  value={settings.fov}
                  onChange={(e) => update('fov', Number(e.target.value))}
                />
              </label>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3">
                <span>Auto-Adapt Graphics (Thermal/FPS Protection)</span>
                <input
                  type="checkbox"
                  checked={settings.autoAdaptGraphics}
                  onChange={(e) => update('autoAdaptGraphics', e.target.checked)}
                />
              </label>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3">
                <span>Horror Visual FX &amp; Jump Scares</span>
                <input
                  type="checkbox"
                  checked={settings.visualEffects}
                  onChange={(e) => update('visualEffects', e.target.checked)}
                />
              </label>
            </div>
          )}

          {/* TAB 3: AUDIO MIXER (5 Channels) */}
          {tab === 'audio' && (
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              {(
                [
                  { key: 'masterVolume', label: 'Master Volume' },
                  { key: 'musicVolume', label: 'Music & Adaptive Chase Score' },
                  { key: 'ambientVolume', label: 'Ambient Wind, Rain & Whispers' },
                  { key: 'monsterVolume', label: 'Monster Screams & Roars' },
                  { key: 'sfxVolume', label: 'Gunshots, Footsteps & UI SFX' },
                ] as const
              ).map((ch) => (
                <label key={ch.key} className="theme-card flex flex-col gap-2 rounded-xl border p-3.5">
                  <div className="flex justify-between font-semibold">
                    <span>{ch.label}</span>
                    <span className="font-mono-tabular">{Math.round(settings[ch.key] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings[ch.key]}
                    onChange={(e) => update(ch.key, Number(e.target.value))}
                  />
                </label>
              ))}
            </div>
          )}

          {/* TAB 4: CONTROLS */}
          {tab === 'controls' && (
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="theme-card rounded-xl border p-3.5">
                <p className="mb-2 font-semibold">Camera Mode</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['FPS', 'TPS'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => update('cameraMode', mode)}
                      className="cursor-pointer rounded-lg border py-2 font-bold"
                      style={{
                        borderColor: settings.cameraMode === mode ? theme.accent : theme.border,
                        backgroundColor: settings.cameraMode === mode ? theme.accent : 'transparent',
                        color: settings.cameraMode === mode ? '#fff' : theme.textMuted,
                      }}
                    >
                      {mode === 'FPS' ? 'First Person' : 'Third Person'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="theme-card rounded-xl border p-3.5">
                <p className="mb-2 font-semibold">Touch Controls Visibility</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['auto', 'always', 'off'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => update('touchControls', m)}
                      className="cursor-pointer rounded-lg border py-2 font-bold uppercase"
                      style={{
                        borderColor: settings.touchControls === m ? theme.accent : theme.border,
                        backgroundColor: settings.touchControls === m ? theme.accent : 'transparent',
                        color: settings.touchControls === m ? '#fff' : theme.textMuted,
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <label className="theme-card flex flex-col gap-1.5 rounded-xl border p-3.5">
                <div className="flex justify-between">
                  <span>Camera Look Sensitivity</span>
                  <span className="font-mono-tabular">{settings.sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.2"
                  step="0.1"
                  value={settings.sensitivity}
                  onChange={(e) => update('sensitivity', Number(e.target.value))}
                />
              </label>

              <label className="theme-card flex flex-col gap-1.5 rounded-xl border p-3.5">
                <div className="flex justify-between">
                  <span>Touch Button Scale</span>
                  <span className="font-mono-tabular">{Math.round(settings.buttonScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.3"
                  step="0.05"
                  value={settings.buttonScale}
                  onChange={(e) => update('buttonScale', Number(e.target.value))}
                />
              </label>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
                <span>Haptic Vibration Feedback</span>
                <input
                  type="checkbox"
                  checked={settings.vibration}
                  onChange={(e) => update('vibration', e.target.checked)}
                />
              </label>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
                <span>Invert Look Y-Axis</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => update('invertY', e.target.checked)}
                />
              </label>
            </div>
          )}

          {/* TAB 5: GAMEPLAY */}
          {tab === 'gameplay' && (
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="theme-card rounded-xl border p-3.5">
                <p className="mb-2 font-semibold">Difficulty Level</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['easy', 'normal', 'hard', 'nightmare'] as DifficultyId[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => update('difficulty', d)}
                      className="cursor-pointer rounded-lg border py-2 font-bold capitalize"
                      style={{
                        borderColor: settings.difficulty === d ? theme.accent : theme.border,
                        backgroundColor: settings.difficulty === d ? theme.accent : 'transparent',
                        color: settings.difficulty === d ? '#fff' : theme.textMuted,
                      }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="theme-card rounded-xl border p-3.5">
                <p className="mb-2 font-semibold">Language</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिन्दी + English' },
                  ] as { id: LanguageId; label: string }[]).map((l) => (
                    <button
                      key={l.id}
                      onClick={() => update('language', l.id)}
                      className="cursor-pointer rounded-lg border py-2 font-bold"
                      style={{
                        borderColor: settings.language === l.id ? theme.accent : theme.border,
                        backgroundColor: settings.language === l.id ? theme.accent : 'transparent',
                        color: settings.language === l.id ? '#fff' : theme.textMuted,
                      }}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
                <span>Story &amp; Dialogue Subtitles</span>
                <input
                  type="checkbox"
                  checked={settings.subtitles}
                  onChange={(e) => update('subtitles', e.target.checked)}
                />
              </label>

              <label className="theme-card flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
                <span>Reduced Motion (Less Head Bob &amp; Sway)</span>
                <input
                  type="checkbox"
                  checked={settings.reducedMotion}
                  onChange={(e) => update('reducedMotion', e.target.checked)}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
