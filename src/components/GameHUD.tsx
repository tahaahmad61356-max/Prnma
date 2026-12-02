import React from 'react';
import {
  Backpack,
  Camera,
  Flashlight,
  Pause,
  Hand,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  damageFlash: boolean;
  toast: string | null;
  touchActive: boolean;
  onPause: () => void;
  onOpenInventory: () => void;
  onToggleCamera: () => void;
  onToggleFlashlight: () => void;
  onInteract: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  damageFlash,
  toast,
  touchActive,
  onPause,
  onOpenInventory,
  onToggleCamera,
  onToggleFlashlight,
  onInteract,
}) => {
  const activeW = hud.weapons[hud.activeWeapon];
  const healthColor =
    hud.health > 60 ? 'bg-emerald-500' : hud.health > 30 ? 'bg-amber-500' : 'bg-red-600';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Damage & Low-Health Horror Vignette */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-200"
        style={{
          opacity: damageFlash ? 0.85 : hud.health < 35 ? 0.45 : hud.nearbyEnemyDanger * 0.4,
          background:
            'radial-gradient(circle at center, transparent 48%, rgba(127, 29, 29, 0.78) 100%)',
        }}
      />

      {/* Top Row: Left Vitals & Objective · Right Actions */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="max-w-xs sm:max-w-sm space-y-2 rounded-lg border border-white/10 bg-[#080a0f]/80 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-4 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200 truncate">
              Chapter {hud.chapter} · {hud.chapterTitle}
            </span>
            <span className="font-mono-tabular text-[11px] text-zinc-400 shrink-0">
              {hud.fps} FPS
            </span>
          </div>

          {/* Health, Stamina, Battery bars */}
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-0.5">
                <span>Health</span>
                <span className="font-mono-tabular text-zinc-200">{hud.health}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={`h-full transition-all duration-150 ${healthColor}`}
                  style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-0.5">
                <span>Stamina</span>
                <span className="font-mono-tabular text-zinc-200">{hud.stamina}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-0.5">
                <span>Torch</span>
                <span className="font-mono-tabular text-zinc-200">{hud.battery}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${(hud.battery / hud.maxBattery) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-amber-200/90 leading-snug line-clamp-2 pt-0.5">
            Objective: {hud.objective}
          </p>
        </div>

        {/* Top-Right Compact Action Cluster */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFlashlight}
            title="Toggle Flashlight (F)"
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              hud.flashlightOn
                ? 'border-amber-500/50 bg-amber-950/75 text-amber-200'
                : 'border-white/10 bg-[#080a0f]/80 text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Flashlight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleCamera}
            title="Switch First / Third Person (V)"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#080a0f]/80 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenInventory}
            title="Inventory & Documents (Tab)"
            className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-[#080a0f]/80 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <Backpack className="h-4 w-4" />
            <span className="hidden sm:inline">Inventory</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Pause (Esc)"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#080a0f]/80 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Boss Health Bar (when near active boss) */}
      {hud.bossName && (
        <div className="pointer-events-none mx-auto w-full max-w-md rounded-lg border border-red-900/60 bg-[#0a0608]/85 px-4 py-2 text-center">
          <div className="flex items-center justify-between text-xs font-semibold tracking-wider text-red-300 mb-1">
            <span>{hud.bossName}</span>
            <span className="font-mono-tabular">
              {hud.bossHealth} / {hud.bossMaxHealth}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
            <div
              className="h-full bg-gradient-to-r from-red-700 to-amber-500 transition-all duration-150"
              style={{ width: `${(hud.bossHealth / hud.bossMaxHealth) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Center Reticle + Interaction Prompt + Toast */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center">
        {toast && (
          <div className="mb-16 rounded-md border border-amber-500/40 bg-[#0c0e14]/90 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
            {toast}
          </div>
        )}

        {/* Precision Dot Crosshair */}
        <div className="h-1.5 w-1.5 rounded-full bg-white/80 shadow-[0_0_4px_rgba(0,0,0,0.9)]" />

        {hud.interactPrompt && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto mt-6 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#090b10]/90 px-4 py-2 text-xs font-medium text-amber-100 shadow-xl hover:bg-amber-950/80 cursor-pointer"
          >
            <Hand className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {touchActive ? 'Tap: ' : '[E] '}
              {hud.interactPrompt}
            </span>
          </button>
        )}
      </div>

      {/* Bottom Row: Subtitles & Weapon Status */}
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div className="hidden sm:block text-[11px] text-zinc-400 bg-[#080a0f]/75 border border-white/10 rounded-md px-3 py-1.5">
          Click view to lock cursor · WASD Move · Shift Run · F Torch · E Interact · R Reload · V 1P/3P
        </div>

        {hud.subtitle && (
          <div className="mx-auto max-w-xl rounded-lg border border-white/10 bg-[#07080d]/90 px-4 py-2.5 text-center shadow-xl">
            <span className="text-xs font-semibold text-amber-400">{hud.subtitle.speaker}: </span>
            <span className="text-xs sm:text-sm text-zinc-200">{hud.subtitle.text}</span>
          </div>
        )}

        {/* Desktop Weapon Card (hidden when touch controls occupy bottom-right) */}
        {!touchActive && (
          <div className="ml-auto rounded-lg border border-white/10 bg-[#080a0f]/85 px-4 py-2.5 text-right">
            <div className="text-[11px] text-zinc-400">{activeW.name}</div>
            <div className="font-mono-tabular text-xl font-bold text-zinc-100">
              {hud.isReloading ? (
                <span className="text-sm text-amber-400">Reloading...</span>
              ) : (
                <>
                  {activeW.magAmmo} <span className="text-sm font-normal text-zinc-500">/ {activeW.reserveAmmo}</span>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
