import React, { useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  Play,
  RotateCcw,
  Settings,
  Layers,
  Award,
} from 'lucide-react';
import { ChapterId, GameSettings, QualityPreset, SaveData } from '../game/types';
import { CHAPTERS, ENDINGS } from '../game/storyData';
import { MetaProgress } from '../game/saveSystem';
import { PWAInstallButton } from '../hooks/usePWAInstall';

interface MainMenuProps {
  saveData: SaveData | null;
  meta: MetaProgress;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onNewGame: (startChapter?: ChapterId) => void;
  onContinue: () => void;
}

export const SettingsPanel: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
}> = ({ settings, onChange }) => {
  const presets: QualityPreset[] = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'];

  return (
    <div className="space-y-4 text-sm">
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
          Graphics Quality (Android / Desktop Scaling)
        </label>
        <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-zinc-950 p-1 border border-zinc-800">
          {presets.map((q) => (
            <button
              key={q}
              onClick={() => onChange({ ...settings, quality: q })}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                settings.quality === q ? 'bg-red-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Camera Perspective</label>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-950 p-1 border border-zinc-800">
            {(['FPS', 'TPS'] as const).map((m) => (
              <button
                key={m}
                onClick={() => onChange({ ...settings, cameraMode: m })}
                className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                  settings.cameraMode === m ? 'bg-zinc-800 text-amber-300' : 'text-zinc-400'
                }`}
              >
                {m === 'FPS' ? '1st Person' : '3rd Person'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Touch Controls</label>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-950 p-1 border border-zinc-800">
            {(['auto', 'always', 'off'] as const).map((t) => (
              <button
                key={t}
                onClick={() => onChange({ ...settings, touchControls: t })}
                className={`rounded-md py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  settings.touchControls === t ? 'bg-zinc-800 text-amber-300' : 'text-zinc-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs text-zinc-400 mb-1">
            <span>Look Sensitivity</span>
            <span className="font-mono-tabular text-zinc-200">{settings.sensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.4"
            max="2.4"
            step="0.1"
            value={settings.sensitivity}
            onChange={(e) => onChange({ ...settings, sensitivity: parseFloat(e.target.value) })}
            className="w-full accent-red-600"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs text-zinc-400 mb-1">
            <span>Field of View</span>
            <span className="font-mono-tabular text-zinc-200">{settings.fov}°</span>
          </div>
          <input
            type="range"
            min="60"
            max="90"
            step="2"
            value={settings.fov}
            onChange={(e) => onChange({ ...settings, fov: parseInt(e.target.value, 10) })}
            className="w-full accent-red-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <div className="flex justify-between text-xs text-zinc-400 mb-1">
            <span>Master</span>
            <span className="font-mono-tabular">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.masterVolume}
            onChange={(e) => onChange({ ...settings, masterVolume: parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs text-zinc-400 mb-1">
            <span>SFX</span>
            <span className="font-mono-tabular">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.sfxVolume}
            onChange={(e) => onChange({ ...settings, sfxVolume: parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs text-zinc-400 mb-1">
            <span>Ambience</span>
            <span className="font-mono-tabular">{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.musicVolume}
            onChange={(e) => onChange({ ...settings, musicVolume: parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </div>
      </div>
    </div>
  );
};

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  meta,
  settings,
  onUpdateSettings,
  onNewGame,
  onContinue,
}) => {
  const [section, setSection] = useState<'home' | 'chapters' | 'settings' | 'controls' | 'credits'>('home');
  const [unlockAllChapters, setUnlockAllChapters] = useState(true);

  return (
    <div className="relative flex h-full w-full overflow-y-auto bg-[#06070b] text-zinc-100">
      {/* Generated Haveli Backdrop */}
      <img
        src="/src/assets/images/menu_purnima_haveli_1796199111088.jpg"
        alt="Devgarh Haunted Zamindar Haveli under Full Moon"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-r from-[#06070b] via-[#06070b]/82 to-[#06070b]/40" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between p-6 sm:p-10">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img
              src="/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png"
              alt="THE PURNIMA Logo"
              referrerPolicy="no-referrer"
              className="h-9 w-16 rounded border border-red-900/60 object-cover"
            />
            <span className="font-display text-lg font-bold tracking-wider text-amber-200">
              <span className="font-hindi mr-2 text-red-400">द पूर्णिमा</span> · THE PURNIMA
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-5 text-sm font-medium text-zinc-300">
            <button onClick={() => setSection('home')} className={`hover:text-white cursor-pointer whitespace-nowrap ${section === 'home' ? 'text-amber-300 underline underline-offset-4' : ''}`}>
              Home
            </button>
            <button onClick={() => setSection('chapters')} className={`hover:text-white cursor-pointer whitespace-nowrap ${section === 'chapters' ? 'text-amber-300 underline underline-offset-4' : ''}`}>
              Chapters
            </button>
            <button onClick={() => setSection('settings')} className={`hover:text-white cursor-pointer whitespace-nowrap ${section === 'settings' ? 'text-amber-300 underline underline-offset-4' : ''}`}>
              Graphics & Audio
            </button>
            <button onClick={() => setSection('controls')} className={`hover:text-white cursor-pointer whitespace-nowrap ${section === 'controls' ? 'text-amber-300 underline underline-offset-4' : ''}`}>
              Controls
            </button>
            <button onClick={() => setSection('credits')} className={`hover:text-white cursor-pointer whitespace-nowrap ${section === 'credits' ? 'text-amber-300 underline underline-offset-4' : ''}`}>
              Credits
            </button>
          </nav>
        </header>

        {/* Main Content Switcher */}
        <main className="my-auto py-8">
          {section === 'home' && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <p className="text-xs font-medium tracking-widest text-red-400">
                    Devgarh, India · Survival Horror · Landscape Edition
                  </p>
                  <h1 className="mt-2 font-hindi text-4xl sm:text-5xl font-bold text-amber-100">
                    द पूर्णिमा
                  </h1>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                    THE PURNIMA
                  </h2>
                  <p className="mt-4 text-sm sm:text-base leading-relaxed text-zinc-300">
                    Drawn to the vanished village of Devgarh by his missing father’s final letter, Aarav steps into an ancient cycle of blood moons, forgotten experiments, and an interconnected colonial residence hiding the gateway to the Other Side.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {saveData && (
                    <button
                      onClick={onContinue}
                      className="inline-flex items-center gap-2.5 rounded-lg bg-red-800 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-red-700 transition-colors cursor-pointer"
                    >
                      <Play className="h-4 w-4" />
                      Continue (Ch. {saveData.chapter})
                    </button>
                  )}
                  <button
                    onClick={() => onNewGame(1)}
                    className={`inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                      saveData
                        ? 'border border-zinc-700 bg-zinc-900/90 text-zinc-100 hover:bg-zinc-800'
                        : 'bg-red-800 text-white hover:bg-red-700 shadow-lg'
                    }`}
                  >
                    <RotateCcw className="h-4 w-4" />
                    New Game
                  </button>
                  <button
                    onClick={() => setSection('chapters')}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Layers className="h-4 w-4" />
                    Chapters (6)
                  </button>
                  <button
                    onClick={() => setSection('settings')}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    Graphics
                  </button>
                  <PWAInstallButton />
                </div>

                {meta.unlockedEndings.length > 0 && (
                  <div className="pt-3 border-t border-white/10 text-xs text-zinc-400 flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-400" />
                    <span>
                      Endings Discovered ({meta.unlockedEndings.length}/4):{' '}
                      {meta.unlockedEndings.map((e) => ENDINGS[e].title).join(' · ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-xl border border-red-900/50 bg-[#08090e] shadow-2xl">
                  <img
                    src="/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png"
                    alt="THE PURNIMA — द पूर्णिमा Official Crest"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {section === 'chapters' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Six Connected Chapters</h2>
                  <p className="text-xs text-zinc-400">
                    Play sequentially from Chapter 1 or jump directly into any chapter.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={unlockAllChapters}
                    onChange={(e) => setUnlockAllChapters(e.target.checked)}
                    className="accent-red-600"
                  />
                  Free Chapter Access
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {CHAPTERS.map((ch) => {
                  const unlocked = unlockAllChapters || meta.unlockedChapters.includes(ch.id);
                  return (
                    <div
                      key={ch.id}
                      className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800 bg-[#0b0d13]/95"
                    >
                      <div className="relative h-36 w-full overflow-hidden">
                        <img
                          src={ch.image}
                          alt={ch.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d13] via-black/30 to-transparent" />
                        <div className="absolute bottom-2 left-3 right-3">
                          <div className="font-hindi text-xs text-amber-300">{ch.hindiTitle}</div>
                          <div className="font-display text-base font-bold text-white">
                            {ch.id}. {ch.title}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <p className="text-xs leading-relaxed text-zinc-400">{ch.summary}</p>
                        <button
                          disabled={!unlocked}
                          onClick={() => onNewGame(ch.id)}
                          className={`mt-4 w-full rounded-lg py-2 text-xs font-semibold transition-colors ${
                            unlocked
                              ? 'bg-red-800 text-white hover:bg-red-700 cursor-pointer'
                              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? `Play Chapter ${ch.id}` : 'Locked'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'settings' && (
            <div className="max-w-xl rounded-xl border border-zinc-800 bg-[#0b0d13]/95 p-6">
              <h2 className="font-display text-2xl font-bold text-white mb-4">Graphics, Camera & Audio</h2>
              <SettingsPanel settings={settings} onChange={onUpdateSettings} />
            </div>
          )}

          {section === 'controls' && (
            <div className="grid max-w-3xl gap-5 sm:grid-cols-2 rounded-xl border border-zinc-800 bg-[#0b0d13]/95 p-6">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-amber-300 mb-3">
                  <Gamepad2 className="h-5 w-5" />
                  Desktop Controls
                </h3>
                <ul className="space-y-1.5 text-xs text-zinc-300">
                  <li><strong>W A S D / Arrows</strong> — Move</li>
                  <li><strong>Mouse / Click Canvas</strong> — Lock Pointer & Look</li>
                  <li><strong>Left Click</strong> — Fire Weapon</li>
                  <li><strong>Right Click (Hold)</strong> — Aim Zoom</li>
                  <li><strong>R</strong> — Reload Weapon</li>
                  <li><strong>1 / 2</strong> — Switch Revolver / Shotgun</li>
                  <li><strong>E</strong> — Interact / Open Doors / Solve Puzzles</li>
                  <li><strong>F</strong> — Toggle Flashlight</li>
                  <li><strong>Shift / C / Space</strong> — Run / Crouch / Jump</li>
                  <li><strong>H</strong> — Quick Use Herbal Medkit</li>
                  <li><strong>V</strong> — Toggle 1st / 3rd Person Camera</li>
                  <li><strong>Tab / Esc</strong> — Inventory / Pause</li>
                </ul>
              </div>
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-amber-300 mb-3">
                  <BookOpen className="h-5 w-5" />
                  Android Touch Controls
                </h3>
                <ul className="space-y-1.5 text-xs text-zinc-300">
                  <li><strong>Left Virtual Stick</strong> — Move & Sprint at outer rim</li>
                  <li><strong>Right Screen Drag</strong> — Smooth Camera Rotation</li>
                  <li><strong>Trigger Icon</strong> — Fire Equipped Weapon</li>
                  <li><strong>Reload / Torch / Medkit</strong> — Dedicated thumb buttons</li>
                  <li><strong>Interact Banner</strong> — Appears near doors, notes, & keys</li>
                  <li><strong>Landscape Orientation</strong> — Locked to landscape on Android & fullscreen</li>
                </ul>
              </div>
            </div>
          )}

          {section === 'credits' && (
            <div className="max-w-xl rounded-xl border border-zinc-800 bg-[#0b0d13]/95 p-6 space-y-3">
              <h2 className="font-display text-2xl font-bold text-white">द पूर्णिमा · THE PURNIMA</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                An original Indian supernatural survival horror experience built with Three.js PBR rendering, procedural textures, procedural Web Audio synthesis, articulated 3D creature AI, and PWA + Capacitor Android packaging.
              </p>
              <p className="text-xs text-zinc-400">
                Storyline, Architecture & Six-Chapter World Design: Original Devgarh & Project Soma Lore · Four Divergent Endings.
              </p>
            </div>
          )}
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-zinc-500">
          <span>द पूर्णिमा (THE PURNIMA) · 6 Chapters · 4 Endings</span>
          <span>Android Touch & Desktop WebGL Ready</span>
        </footer>
      </div>
    </div>
  );
};
