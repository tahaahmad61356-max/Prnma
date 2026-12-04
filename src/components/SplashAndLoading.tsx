import React, { useEffect, useState } from 'react';
import { LevelMeta, GameModeMeta, SurvivorDef } from '../game/types';
import { ThemeConfig } from '../game/themes';

const SURVIVAL_TIPS = [
  'Tip: Crouching reduces creature detection radius and muffles footsteps in tight corridors.',
  'Tip: Headshots deal 1.6x damage—aim calmly when stalkers rush under your beam.',
  'Tip: Reserve your Combat Knife for weak zombies to conserve .38 and Shotgun ammunition.',
  'Tip: Collect Project Soma evidence dossiers to unlock Secret Ending IV at the Final Altar.',
  'Tip: Switch between FPS and TPS view anytime in Settings or HUD without restarting.',
];

interface SplashProps {
  theme: ThemeConfig;
  onEnter: () => void;
}

export const SplashScreen: React.FC<SplashProps> = ({ theme, onEnter }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden p-6 select-none"
      style={{ backgroundColor: theme.bg }}
    >
      <img
        src="/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png"
        alt="Devgarh Eclipse Horizon"
        className="animate-fog-drift pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 38%, transparent 12%, ${theme.bg} 86%)`,
        }}
      />

      <div className="relative z-10 flex max-w-xl flex-col items-center text-center">
        <img
          src="/assets/sliced/logo/purnima_logo.png"
          alt="THE PURNIMA"
          className="h-32 w-auto rounded-2xl border object-contain shadow-2xl sm:h-40"
          style={{ borderColor: theme.border, boxShadow: `0 0 42px ${theme.glowColor}` }}
        />
        <p className="mt-4 font-hindi text-lg tracking-wider" style={{ color: theme.accentText }}>
          द पूर्णिमा · देवगढ़ का अभिशाप
        </p>
        <p className="mt-2 max-w-md text-xs leading-relaxed sm:text-sm" style={{ color: theme.textMuted }}>
          3D Supernatural Survival Horror · Recommended with headphones &amp; landscape view
        </p>

        <button
          onClick={onEnter}
          className="theme-btn-primary mt-6 min-h-12 cursor-pointer rounded-xl px-9 py-3 font-display text-sm font-bold tracking-[0.18em] whitespace-nowrap uppercase"
        >
          Tap To Awaken The Night
        </button>
      </div>
    </div>
  );
};

interface LoadingProps {
  theme: ThemeConfig;
  level: LevelMeta;
  mode: GameModeMeta;
  survivor: SurvivorDef;
  onReady: () => void;
}

export const LoadingScreen: React.FC<LoadingProps> = ({ theme, level, mode, survivor, onReady }) => {
  const [progress, setProgress] = useState(12);
  const [tipIndex] = useState(() => Math.floor(Math.random() * SURVIVAL_TIPS.length));

  useEffect(() => {
    const start = performance.now();
    const duration = 950;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(12 + ((now - start) / duration) * 88));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(onReady, 120);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onReady]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden p-6 sm:p-10 select-none"
      style={{ backgroundColor: theme.bg }}
    >
      <img
        src={level.slicedArt || level.image}
        alt={level.title}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `linear-gradient(to top, ${theme.bg} 18%, rgba(0,0,0,0.45) 55%, ${theme.bg} 100%)` }}
      />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase" style={{ color: theme.accentText }}>
            Loading {mode.title} · Level {level.id} of 10
          </p>
          <h1 className="font-display text-2xl font-bold sm:text-4xl" style={{ color: theme.textPrimary }}>
            {level.title}
          </h1>
          <p className="font-hindi text-xs sm:text-sm" style={{ color: theme.textMuted }}>
            {level.hindiTitle} — {level.location}
          </p>
        </div>

        <div className="hidden items-center gap-3 rounded-xl border p-2.5 sm:flex theme-surface">
          <img src={survivor.portrait} alt={survivor.name} className="h-12 w-12 rounded-lg object-cover" />
          <div>
            <p className="text-xs font-bold">{survivor.name}</p>
            <p className="text-[10px]" style={{ color: theme.accentText }}>
              {survivor.perk}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-2xl space-y-3">
        <div className="rounded-xl border p-3.5 theme-surface">
          <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: theme.accentText }}>
            Mission Objective
          </p>
          <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: theme.textPrimary }}>
            {level.briefing}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono-tabular" style={{ color: theme.textMuted }}>
            <span>Initializing 3D World Geometry &amp; Spatial Audio...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/70 border" style={{ borderColor: theme.border }}>
            <div
              className="h-full transition-all duration-100"
              style={{ width: `${progress}%`, backgroundColor: theme.accent }}
            />
          </div>
          <p className="pt-1 text-[11px]" style={{ color: theme.textMuted }}>
            {SURVIVAL_TIPS[tipIndex]}
          </p>
        </div>
      </div>
    </div>
  );
};
