import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  KeyRound,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { EndingId, GameSettings, HudSnapshot, PuzzleState } from '../game/types';
import { ENDINGS, LORE_DOCUMENTS } from '../game/storyData';
import { SettingsPanel } from './MainMenu';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onUseItem: (id: string) => void;
  onSelectDoc: (docId: string) => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onClose,
  onUseItem,
  onSelectDoc,
}) => {
  const [tab, setTab] = useState<'items' | 'docs'>('items');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-zinc-800 bg-[#0b0d13] shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-100">Field Satchel & Case Files</h2>
            <p className="text-xs text-zinc-400">
              Evidence Collected: {hud.evidenceCount} / 6 · Checkpoint: {hud.checkpointTime}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-zinc-800 px-5 py-2.5">
          <button
            onClick={() => setTab('items')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              tab === 'items' ? 'bg-red-900/70 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Supplies & Keys ({hud.inventory.length})
          </button>
          <button
            onClick={() => setTab('docs')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              tab === 'docs' ? 'bg-red-900/70 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Documents ({hud.documents.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'items' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {hud.inventory.length === 0 && (
                <p className="col-span-2 text-sm text-zinc-500">Your satchel is currently empty.</p>
              )}
              {hud.inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-100">{item.name}</span>
                      <span className="font-mono-tabular text-xs text-amber-400">x{item.quantity}</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{item.description}</p>
                  </div>
                  {(item.category === 'medical' || item.category === 'battery') && (
                    <button
                      onClick={() => onUseItem(item.id)}
                      className="mt-3 w-full rounded-md bg-zinc-800 py-1.5 text-xs font-medium text-zinc-100 hover:bg-red-800 transition-colors cursor-pointer"
                    >
                      Use Item
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {hud.documents.length === 0 && (
                <p className="text-sm text-zinc-500">No documents discovered yet.</p>
              )}
              {hud.documents.map((docId) => {
                const doc = LORE_DOCUMENTS[docId];
                if (!doc) return null;
                return (
                  <button
                    key={docId}
                    onClick={() => onSelectDoc(docId)}
                    className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-left hover:border-amber-500/40 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-amber-400" />
                        <span className="text-sm font-medium text-zinc-100">{doc.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {doc.author} · {doc.date}
                        {doc.isEvidence ? ' · Key Evidence' : ''}
                      </p>
                    </div>
                    <span className="text-xs text-amber-300">Read</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DocumentModalProps {
  docId: string;
  onClose: () => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({ docId, onClose }) => {
  const doc = LORE_DOCUMENTS[docId];
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-lg rounded-xl border border-amber-900/40 bg-[#12100d] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-amber-900/30 pb-3">
          <div>
            <p className="text-xs text-amber-400">
              {doc.author} · {doc.date}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-amber-100">{doc.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-zinc-200 whitespace-pre-line">{doc.body}</p>
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-amber-800/80 py-2.5 text-sm font-semibold text-amber-50 hover:bg-amber-700 cursor-pointer"
        >
          Store in Satchel
        </button>
      </div>
    </div>
  );
};

interface PuzzleModalProps {
  puzzle: PuzzleState;
  evidenceCount: number;
  onSolve: (puzzleId: string, choice?: string) => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzle,
  evidenceCount,
  onSolve,
  onClose,
}) => {
  const [dials, setDials] = useState<[number, number, number]>([1, 1, 1]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const phaseLabels = ['New', 'Crescent', 'Half', 'Full', 'Eclipse'];

  const handleDialSubmit = () => {
    if (dials[0] === 3 && dials[1] === 1 && dials[2] === 4) {
      onSolve(puzzle.id);
      onClose();
    } else {
      setError('The brass rings lock tight. Hint: Check the Kitchen Ledger (3 - 1 - 4).');
    }
  };

  const handleKeypadSubmit = () => {
    if (code === '1984') {
      onSolve(puzzle.id);
      onClose();
    } else {
      setError('Incorrect Passcode. Hint: Check Quarantine Intake #409.');
      setCode('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-[#0b0d13] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-zinc-100">{puzzle.title}</h3>
            <p className="mt-1 text-xs text-zinc-400">{puzzle.prompt}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {puzzle.type === 'lunar_dial' && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-3 gap-3">
              {dials.map((val, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center rounded-lg border border-zinc-800 bg-zinc-900/60 p-3"
                >
                  <span className="text-[11px] text-zinc-400">Ring {idx + 1}</span>
                  <span className="my-2 font-mono-tabular text-2xl font-bold text-amber-300">{val}</span>
                  <span className="text-[11px] text-zinc-400 mb-2">{phaseLabels[val] || 'Phase'}</span>
                  <button
                    onClick={() => {
                      const next: [number, number, number] = [...dials] as [number, number, number];
                      next[idx] = (next[idx] % 4) + 1;
                      setDials(next);
                      setError('');
                    }}
                    className="w-full rounded-md bg-zinc-800 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
                  >
                    Rotate
                  </button>
                </div>
              ))}
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              onClick={handleDialSubmit}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Align Lunar Seal
            </button>
          </div>
        )}

        {puzzle.type === 'keypad' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-zinc-800 bg-black/70 px-4 py-3 text-center font-mono-tabular text-2xl tracking-[0.4em] text-emerald-400">
              {code.padEnd(4, '_')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    setError('');
                    if (k === 'CLR') setCode('');
                    else if (k === 'OK') handleKeypadSubmit();
                    else if (code.length < 4) setCode((c) => c + k);
                  }}
                  className={`h-11 rounded-lg border text-sm font-semibold cursor-pointer ${
                    k === 'OK'
                      ? 'border-emerald-700 bg-emerald-900/70 text-emerald-100 hover:bg-emerald-800'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
        )}

        {puzzle.type === 'final_gateway' && (
          <div className="mt-5 space-y-3">
            <button
              onClick={() => onSolve('final_gateway', 'ESCAPE')}
              className="w-full rounded-lg border border-amber-700/40 bg-zinc-900/80 p-3.5 text-left hover:border-amber-500 cursor-pointer"
            >
              <div className="text-sm font-semibold text-amber-200">Ending I — Flee Through the Collapsing Gate</div>
              <div className="text-xs text-zinc-400 mt-0.5">Escape Devgarh alive before the eclipse seals.</div>
            </button>
            <button
              onClick={() => onSolve('final_gateway', 'SACRIFICE')}
              className="w-full rounded-lg border border-sky-700/40 bg-zinc-900/80 p-3.5 text-left hover:border-sky-400 cursor-pointer"
            >
              <div className="text-sm font-semibold text-sky-200">Ending II — Step Into the Lunar Core (Sacrifice)</div>
              <div className="text-xs text-zinc-400 mt-0.5">Give your life to seal the Purnima rift forever.</div>
            </button>
            <button
              onClick={() => onSolve('final_gateway', 'DARKNESS')}
              className="w-full rounded-lg border border-red-800/50 bg-zinc-900/80 p-3.5 text-left hover:border-red-500 cursor-pointer"
            >
              <div className="text-sm font-semibold text-red-300">Ending III — Claim the Obsidian Crown</div>
              <div className="text-xs text-zinc-400 mt-0.5">Surrender to the Eclipse and become its vessel.</div>
            </button>

            {evidenceCount >= 4 ? (
              <button
                onClick={() => onSolve('final_gateway', 'SECRET')}
                className="w-full rounded-lg border border-yellow-500/70 bg-yellow-950/50 p-3.5 text-left hover:bg-yellow-900/60 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-yellow-300">
                  <Sparkles className="h-4 w-4" />
                  Ending IV — Invoke Project Soma Harmonic (Secret Truth)
                </div>
                <div className="text-xs text-yellow-100/80 mt-0.5">
                  Unlocked via {evidenceCount} Evidence Files · Save Vikramaditya & purify Devgarh.
                </div>
              </button>
            ) : (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs text-zinc-500 flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0" />
                Secret Ending Locked ({evidenceCount}/4 Evidence Documents found across chapters).
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onSaveCheckpoint: () => void;
  onQuitMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onSaveCheckpoint,
  onQuitMenu,
}) => {
  const [view, setView] = useState<'main' | 'settings'>('main');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-[#0b0d13] p-6 shadow-2xl">
        {view === 'main' ? (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-zinc-100">Game Paused</h2>
            <p className="text-xs text-zinc-400 pb-2">द पूर्णिमा · THE PURNIMA</p>
            <button
              onClick={onResume}
              className="w-full rounded-lg bg-red-800 py-3 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              Resume Investigation
            </button>
            <button
              onClick={onSaveCheckpoint}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800 cursor-pointer"
            >
              <Save className="h-4 w-4 text-amber-400" />
              Save Checkpoint
            </button>
            <button
              onClick={() => setView('settings')}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Graphics, Audio & Controls
            </button>
            <button
              onClick={onQuitMenu}
              className="w-full rounded-lg border border-zinc-800 bg-transparent py-2.5 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              Return to Main Menu
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-zinc-100">Settings</h3>
              <button
                onClick={() => setView('main')}
                className="text-xs text-amber-400 hover:underline cursor-pointer"
              >
                Back
              </button>
            </div>
            <SettingsPanel settings={settings} onChange={onUpdateSettings} />
          </div>
        )}
      </div>
    </div>
  );
};

interface DeathOrEndingModalProps {
  mode: 'death' | EndingId;
  onRetry: () => void;
  onMainMenu: () => void;
}

export const DeathOrEndingModal: React.FC<DeathOrEndingModalProps> = ({
  mode,
  onRetry,
  onMainMenu,
}) => {
  if (mode === 'death') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6">
        <div className="max-w-md text-center space-y-5">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
          <h2 className="font-display text-3xl font-bold text-red-400">You Succumbed to the Darkness</h2>
          <p className="text-sm text-zinc-400">
            The full moon claims another soul in Devgarh. Reload your last checkpoint to continue.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-800 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Load Checkpoint
            </button>
            <button
              onClick={onMainMenu}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  const info = ENDINGS[mode];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050609]/95 p-6">
      <div className="max-w-xl rounded-xl border border-zinc-800 bg-[#0b0d14] p-7 text-center shadow-2xl space-y-4">
        <p className="font-hindi text-lg text-amber-400">{info.hindiTitle}</p>
        <h2 className="font-display text-3xl font-bold text-zinc-100">{info.title}</h2>
        <p className="text-xs uppercase tracking-widest text-zinc-400">{info.subtitle}</p>
        <p className="text-sm leading-relaxed text-zinc-300 pt-2">{info.description}</p>
        <div className="pt-4 flex justify-center gap-3">
          <button
            onClick={onMainMenu}
            className="rounded-lg bg-amber-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 cursor-pointer"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
