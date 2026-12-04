import React, { useRef, useState } from 'react';
import {
  Crosshair,
  Flashlight,
  Hand,
  HeartPulse,
  RotateCw,
  ArrowUp,
  EyeOff,
  Repeat,
} from 'lucide-react';
import { PurnimaGameEngine } from '../game/engine';
import { ButtonLayoutPreset } from '../game/types';

interface TouchControlsProps {
  engine: PurnimaGameEngine | null;
  hasInteractable: boolean;
  flashlightOn: boolean;
  isCrouching: boolean;
  canSwitchWeapon: boolean;
  buttonScale: number;
  buttonLayout: ButtonLayoutPreset;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  engine,
  hasInteractable,
  flashlightOn,
  isCrouching,
  canSwitchWeapon,
  buttonScale,
  buttonLayout,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lastLook = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const scale = Math.max(0.8, Math.min(1.35, buttonScale));
  const joySize = Math.round((buttonLayout === 'compact' ? 100 : 114) * scale);
  const maxR = Math.round(joySize * 0.36);

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joyRef.current || !engine) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    engine.setJoystick(dx / maxR, dy / maxR);
    engine.setTouchRunning(sprintLocked || dist / maxR > 0.88);
  };

  const onJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyMove = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyUp = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0 });
    engine?.setJoystick(0, 0);
    engine?.setTouchRunning(false);
  };

  const onLookDown = (e: React.PointerEvent) => {
    if (lookPointerId.current !== null) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lastLook.current = { x: e.clientX, y: e.clientY };
  };

  const onLookMove = (e: React.PointerEvent) => {
    if (lookPointerId.current !== e.pointerId || !engine) return;
    const dx = e.clientX - lastLook.current.x;
    const dy = e.clientY - lastLook.current.y;
    lastLook.current = { x: e.clientX, y: e.clientY };
    engine.addLookDelta(dx * 1.45, dy * 1.45);
  };

  const onLookUp = (e: React.PointerEvent) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  const btnSize = buttonLayout === 'compact' ? 'h-11 w-11' : 'h-12 w-12';
  const shootSize = buttonLayout === 'compact' ? 'h-14 w-14' : 'h-16 w-16';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Right-half invisible touch look surface */}
      <div
        className="pointer-events-auto absolute top-0 right-0 bottom-0 left-[42%] touch-none"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Left Virtual Joystick + Sprint Toggle */}
      <div
        className="pointer-events-auto absolute bottom-5 left-5 flex flex-col items-center gap-2 touch-none"
        style={{ transform: `scale(${scale})`, transformOrigin: 'bottom left' }}
      >
        <button
          onClick={() => {
            const next = !sprintLocked;
            setSprintLocked(next);
            engine?.setTouchRunning(next);
          }}
          className="rounded-md border px-2.5 py-1 text-[10px] font-semibold tracking-wider whitespace-nowrap uppercase"
          style={{
            borderColor: sprintLocked ? 'var(--theme-accent)' : 'var(--theme-border)',
            backgroundColor: sprintLocked ? 'var(--theme-accent)' : 'var(--theme-surface)',
            color: 'var(--theme-text)',
          }}
        >
          {sprintLocked ? 'Sprint On' : 'Sprint'}
        </button>

        <div
          ref={joyRef}
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
          className="relative flex items-center justify-center rounded-full border"
          style={{
            width: `${joySize}px`,
            height: `${joySize}px`,
            borderColor: 'var(--theme-border)',
            backgroundColor: 'var(--theme-surface)',
          }}
        >
          <div
            className="h-11 w-11 rounded-full border shadow-lg transition-transform duration-75"
            style={{
              borderColor: 'var(--theme-accent-text)',
              backgroundColor: 'var(--theme-accent-soft)',
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Action Cluster */}
      <div
        className="pointer-events-auto absolute right-4 bottom-4 flex flex-col items-end gap-2.5 touch-none"
        style={{ transform: `scale(${scale})`, transformOrigin: 'bottom right' }}
      >
        <div className="flex items-center gap-2">
          {hasInteractable && (
            <button
              onClick={() => engine?.triggerAction('interact')}
              className="theme-btn-primary flex h-12 items-center gap-1.5 rounded-full px-4 text-xs font-bold whitespace-nowrap shadow-lg"
            >
              <Hand className="h-4 w-4" />
              Interact
            </button>
          )}
          <button
            onClick={() => engine?.triggerAction('flashlight')}
            aria-label="Flashlight"
            className={`flex ${btnSize} items-center justify-center rounded-full border`}
            style={{
              borderColor: flashlightOn ? 'var(--theme-accent)' : 'var(--theme-border)',
              backgroundColor: flashlightOn ? 'var(--theme-accent-soft)' : 'var(--theme-surface)',
              color: flashlightOn ? 'var(--theme-accent-text)' : 'var(--theme-text-muted)',
            }}
          >
            <Flashlight className="h-5 w-5" />
          </button>
          <button
            onClick={() => engine?.triggerAction('crouch')}
            aria-label="Crouch"
            className={`flex ${btnSize} items-center justify-center rounded-full border`}
            style={{
              borderColor: isCrouching ? 'var(--theme-accent)' : 'var(--theme-border)',
              backgroundColor: isCrouching ? 'var(--theme-accent-soft)' : 'var(--theme-surface)',
              color: isCrouching ? 'var(--theme-accent-text)' : 'var(--theme-text-muted)',
            }}
          >
            <EyeOff className="h-5 w-5" />
          </button>
          <button
            onClick={() => engine?.triggerAction('jump')}
            aria-label="Jump"
            className={`flex ${btnSize} items-center justify-center rounded-full border theme-surface`}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {canSwitchWeapon && (
            <button
              onClick={() => engine?.triggerAction('switchWeapon')}
              aria-label="Switch Weapon"
              className={`flex ${btnSize} items-center justify-center rounded-full border theme-surface`}
            >
              <Repeat className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => engine?.triggerAction('heal')}
            aria-label="Use Medkit"
            className={`flex ${btnSize} items-center justify-center rounded-full border border-emerald-500/45 bg-emerald-950/80 text-emerald-300`}
          >
            <HeartPulse className="h-5 w-5" />
          </button>
          <button
            onClick={() => engine?.triggerAction('reload')}
            aria-label="Reload"
            className={`flex ${btnSize} items-center justify-center rounded-full border theme-surface`}
          >
            <RotateCw className="h-5 w-5" />
          </button>
          <button
            onClick={() => engine?.triggerAction('shoot')}
            aria-label="Fire Weapon"
            className={`theme-btn-primary flex ${shootSize} items-center justify-center rounded-full`}
          >
            <Crosshair className="h-7 w-7" />
          </button>
        </div>
      </div>
    </div>
  );
};
