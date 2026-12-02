import React, { useRef, useState } from 'react';
import {
  Crosshair,
  Flashlight,
  Hand,
  HeartPulse,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Zap,
  Repeat,
} from 'lucide-react';
import { PurnimaGameEngine } from '../game/engine';

interface TouchControlsProps {
  engine: PurnimaGameEngine | null;
  hasInteractable: boolean;
  flashlightOn: boolean;
  isCrouching: boolean;
  canSwitchWeapon: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  engine,
  hasInteractable,
  flashlightOn,
  isCrouching,
  canSwitchWeapon,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const joyTouchId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lookTouchId = useRef<number | null>(null);
  const lastLook = useRef({ x: 0, y: 0 });

  const maxRadius = 46;

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    joyTouchId.current = t.identifier;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(t.clientX, t.clientY);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        updateJoystick(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setKnob({ x: 0, y: 0 });
        engine?.setJoystick(0, 0);
        break;
      }
    }
  };

  const updateJoystick = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const ang = Math.atan2(dy, dx);
    const nx = Math.cos(ang) * clamped;
    const ny = Math.sin(ang) * clamped;
    setKnob({ x: nx, y: ny });
    engine?.setJoystick(nx / maxRadius, ny / maxRadius);
  };

  // Right-side camera look pad
  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    lookTouchId.current = t.identifier;
    lastLook.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId.current) {
        const dx = t.clientX - lastLook.current.x;
        const dy = t.clientY - lastLook.current.y;
        lastLook.current = { x: t.clientX, y: t.clientY };
        engine?.addLookDelta(dx * 1.4, dy * 1.4);
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
        break;
      }
    }
  };

  const toggleRun = () => {
    const next = !sprintLocked;
    setSprintLocked(next);
    engine?.setTouchRunning(next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Right-half invisible touch camera rotation area */}
      <div
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[40%]"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Left Virtual Thumbstick */}
      <div className="pointer-events-auto absolute bottom-6 left-6 flex flex-col items-center gap-2">
        <div
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
          className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/20 bg-black/45"
        >
          <div
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            className="h-12 w-12 rounded-full border border-amber-400/50 bg-zinc-200/25 shadow-lg"
          />
        </div>
      </div>

      {/* Left auxiliary Run & Crouch buttons */}
      <div className="pointer-events-auto absolute bottom-6 left-38 flex flex-col gap-2.5">
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            toggleRun();
          }}
          aria-label="Toggle Run"
          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
            sprintLocked
              ? 'border-amber-400 bg-amber-900/75 text-amber-100'
              : 'border-white/20 bg-black/55 text-zinc-200'
          }`}
        >
          <Zap className="h-5 w-5" />
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engine?.triggerAction('crouch');
          }}
          aria-label="Crouch"
          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
            isCrouching
              ? 'border-red-400 bg-red-900/75 text-red-100'
              : 'border-white/20 bg-black/55 text-zinc-200'
          }`}
        >
          <ArrowDown className="h-5 w-5" />
        </button>
      </div>

      {/* Right Ergonomic Combat & Survival Action Cluster */}
      <div className="pointer-events-auto absolute right-5 bottom-6 flex flex-col items-end gap-3">
        <div className="flex items-center gap-2.5">
          {hasInteractable && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                engine?.triggerAction('interact');
              }}
              className="flex h-12 items-center gap-2 rounded-xl border border-amber-400/70 bg-amber-900/80 px-4 text-xs font-semibold text-amber-100 shadow-lg"
            >
              <Hand className="h-4 w-4" />
              Interact
            </button>
          )}
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.triggerAction('heal');
            }}
            aria-label="Heal"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-500/40 bg-black/60 text-emerald-300"
          >
            <HeartPulse className="h-5 w-5" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.triggerAction('flashlight');
            }}
            aria-label="Flashlight"
            className={`flex h-11 w-11 items-center justify-center rounded-full border ${
              flashlightOn
                ? 'border-amber-400 bg-amber-900/70 text-amber-100'
                : 'border-white/20 bg-black/60 text-zinc-300'
            }`}
          >
            <Flashlight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          {canSwitchWeapon && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                engine?.triggerAction('switchWeapon');
              }}
              aria-label="Switch Weapon"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-zinc-200"
            >
              <Repeat className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.triggerAction('jump');
            }}
            aria-label="Jump"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-zinc-200"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.triggerAction('reload');
            }}
            aria-label="Reload"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/65 text-zinc-100"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.triggerAction('shoot');
            }}
            aria-label="Fire Weapon"
            className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-red-500/80 bg-red-950/85 text-red-100 shadow-xl active:scale-95"
          >
            <Crosshair className="h-7 w-7" />
          </button>
        </div>
      </div>
    </div>
  );
};
