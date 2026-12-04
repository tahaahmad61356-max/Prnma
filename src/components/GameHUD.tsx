import React from 'react';
import {
  Backpack,
  Camera,
  EyeOff,
  Flashlight,
  Hand,
  Pause,
  Shield,
  Skull,
  Sparkles,
  Timer,
} from 'lucide-react';
import { HudSnapshot, WeaponId } from '../game/types';
import { ThemeConfig } from '../game/themes';

interface GameHUDProps {
  hud: HudSnapshot;
  theme: ThemeConfig;
  damageFlash: boolean;
  toast: string | null;
  touchActive: boolean;
  onPause: () => void;
  onOpenInventory: () => void;
  onToggleCamera: () => void;
  onToggleFlashlight: () => void;
  onInteract: () => void;
  onSelectWeapon: (w: WeaponId) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  theme,
  damageFlash,
  toast,
  touchActive,
  onPause,
  onOpenInventory,
  onToggleCamera,
  onToggleFlashlight,
  onInteract,
  onSelectWeapon,
}) => {
  const activeWeapon = hud.weapons[hud.activeWeapon];
  const weaponOrder: WeaponId[] = ['knife', 'revolver', 'shotgun', 'carbine'];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Danger + Theme Vignette */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          boxShadow: `inset 0 0 ${75 + Math.round(hud.nearbyEnemyDanger * 95)}px ${theme.vignetteColor}`,
          opacity: hud.nearbyEnemyDanger > 0.1 || damageFlash ? 1 : 0.35,
        }}
      />

      {/* Jump Scare Overlay */}
      {hud.jumpScareActive && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-red-950/35">
          <img
            src="/assets/sliced/fx/claw_marks.png"
            alt="Claw Slash"
            className="h-72 w-72 object-contain opacity-85"
          />
        </div>
      )}

      {/* Boss Health Bar (Top Center) */}
      {hud.bossName && hud.bossHealth > 0 && (
        <div
          className="theme-surface absolute top-14 left-1/2 w-[min(90vw,440px)] -translate-x-1/2 rounded-xl border px-4 py-2"
          style={{ borderColor: theme.border }}
        >
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase" style={{ color: theme.accentText }}>
            <span className="flex items-center gap-1.5">
              <Skull className="h-3.5 w-3.5" />
              {hud.bossName}
            </span>
            <span className="font-mono-tabular">
              {Math.ceil(hud.bossHealth)} / {hud.bossMaxHealth}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/75">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.bossHealth / hud.bossMaxHealth) * 100))}%`,
                backgroundColor: theme.accentHover,
              }}
            />
          </div>
        </div>
      )}

      {/* Top Left: Mission Objective + Wave/Mode Timer */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5 max-w-[46vw] sm:max-w-sm">
        <div className="theme-surface rounded-xl border px-3 py-2 shadow-lg">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase" style={{ color: theme.accentText }}>
            <span className="truncate">Lv.{hud.chapter} · {hud.chapterTitle}</span>
            <span className="shrink-0 font-mono-tabular">{hud.fps} FPS</span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug">
            {hud.objective}
          </p>
        </div>

        {(hud.mode === 'survival' || hud.mode === 'endless') && (
          <div className="theme-surface flex items-center gap-3 rounded-lg border px-3 py-1 text-[11px] font-bold font-mono-tabular">
            <span className="flex items-center gap-1" style={{ color: theme.accentText }}>
              <Timer className="h-3.5 w-3.5" />
              {hud.mode === 'survival'
                ? `${Math.max(0, hud.survivalTargetSeconds - hud.survivalTimer)}s`
                : `${hud.survivalTimer}s`}
            </span>
            <span>Wave {hud.wave}</span>
            <span>Kills {hud.kills}</span>
          </div>
        )}
      </div>

      {/* Top Right: Quick Utility Controls */}
      <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-1.5">
        <div
          className="hidden items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold font-mono-tabular sm:flex theme-surface"
          style={{ color: theme.accentText }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          +{hud.shardsEarned}
        </div>
        <button
          onClick={onToggleCamera}
          title="Switch FPS / TPS (V)"
          className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
        >
          <Camera className="h-4 w-4" />
        </button>
        <button
          onClick={onOpenInventory}
          title="Inventory & Documents (Tab)"
          className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
        >
          <Backpack className="h-4 w-4" />
        </button>
        <button
          onClick={onPause}
          title="Pause Menu (Esc)"
          className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Center Reticle */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="h-1.5 w-1.5 rounded-full bg-white/85 shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
        {hud.isCrouching && (
          <div className="mt-2 flex items-center justify-center gap-1 text-[9px] font-bold uppercase" style={{ color: theme.accentText }}>
            <EyeOff className="h-3 w-3" /> Stealth
          </div>
        )}
      </div>

      {/* Interactive Prompt Banner */}
      {hud.interactPrompt && (
        <div className="pointer-events-auto absolute bottom-32 left-1/2 -translate-x-1/2 sm:bottom-28">
          <button
            onClick={onInteract}
            className="theme-btn-primary flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shadow-xl"
          >
            <Hand className="h-4 w-4" />
            <span>{hud.interactPrompt}</span>
            {!touchActive && (
              <kbd className="rounded bg-black/50 px-1.5 py-0.5 font-mono-tabular text-[10px]">E</kbd>
            )}
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className="theme-surface absolute top-16 left-1/2 -translate-x-1/2 rounded-xl border px-4 py-1.5 text-xs font-semibold shadow-lg whitespace-nowrap"
          style={{ borderColor: theme.accent, color: theme.accentText }}
        >
          {toast}
        </div>
      )}

      {/* Subtitles */}
      {hud.subtitle && (
        <div className="theme-surface absolute bottom-20 left-1/2 w-[min(92vw,560px)] -translate-x-1/2 rounded-xl border px-4 py-2.5 text-center shadow-lg">
          <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: theme.accentText }}>
            {hud.subtitle.speaker}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed">{hud.subtitle.text}</p>
        </div>
      )}

      {/* Bottom Left: Vitals (Armor, Health, Stamina, Battery) */}
      <div
        className={`theme-surface absolute ${touchActive ? 'top-20 left-3 w-44' : 'bottom-4 left-4 w-56'} space-y-1.5 rounded-xl border p-2.5 shadow-lg`}
      >
        {hud.armor > 0 && (
          <div className="space-y-0.5">
            <div className="flex justify-between text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-sky-300">
                <Shield className="h-3 w-3" /> Armor
              </span>
              <span className="font-mono-tabular">{hud.armor}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/70">
              <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, (hud.armor / 50) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="space-y-0.5">
          <div className="flex justify-between text-[10px] font-semibold">
            <span>HP</span>
            <span className="font-mono-tabular">
              {hud.health}/{hud.maxHealth}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/70">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${(hud.health / hud.maxHealth) * 100}%`,
                backgroundColor: hud.health < 30 ? '#ef4444' : theme.accentHover,
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[9px]" style={{ color: theme.textMuted }}>
              <span>Stamina</span>
              <span className="font-mono-tabular">{hud.stamina}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/70">
              <div
                className="h-full bg-emerald-400"
                style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
              />
            </div>
          </div>

          <button
            onClick={onToggleFlashlight}
            className="pointer-events-auto cursor-pointer space-y-0.5 text-left"
          >
            <div className="flex justify-between text-[9px]" style={{ color: theme.textMuted }}>
              <span className="flex items-center gap-0.5">
                <Flashlight className="h-2.5 w-2.5" /> Light
              </span>
              <span className="font-mono-tabular">{hud.battery}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/70">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${(hud.battery / hud.maxBattery) * 100}%` }}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Bottom Right (or Top Right below buttons on touch): Weapon & Ammo */}
      <div
        className={`pointer-events-auto theme-surface absolute ${touchActive ? 'top-16 right-3' : 'bottom-4 right-4'} flex flex-col items-end gap-1.5 rounded-xl border p-2.5 shadow-lg`}
      >
        <div className="flex items-center gap-2.5">
          <img src={activeWeapon.icon} alt={activeWeapon.name} className="h-8 w-12 object-contain" />
          <div className="text-right">
            <p className="text-[11px] font-bold leading-tight">{activeWeapon.name}</p>
            <p className="font-mono-tabular text-sm font-black" style={{ color: theme.accentText }}>
              {activeWeapon.isMelee
                ? 'MELEE'
                : hud.isReloading
                ? 'RELOADING...'
                : `${activeWeapon.magAmmo} / ${activeWeapon.reserveAmmo}`}
            </p>
          </div>
        </div>

        <div className="flex gap-1">
          {weaponOrder.map((wid, idx) => {
            const w = hud.weapons[wid];
            if (!w.unlocked) return null;
            const active = hud.activeWeapon === wid;
            return (
              <button
                key={wid}
                onClick={() => onSelectWeapon(wid)}
                className="cursor-pointer rounded border px-2 py-0.5 font-mono-tabular text-[10px] font-bold uppercase"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.accent : 'transparent',
                  color: active ? '#fff' : theme.textMuted,
                }}
              >
                {idx + 1}:{wid === 'knife' ? 'KNIFE' : wid.slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
