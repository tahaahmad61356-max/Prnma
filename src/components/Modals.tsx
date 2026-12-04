import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  KeyRound,
  RotateCcw,
  Save,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  EndingId,
  GameSettings,
  HudSnapshot,
  PuzzleState,
  WeaponId,
} from '../game/types';
import { ThemeConfig } from '../game/themes';
import { ENDINGS, LORE_DOCUMENTS } from '../game/storyData';
import { SettingsModal } from './ProgressionScreens';

// =========================================================================
// 1. PAUSE MODAL
// =========================================================================
export const PauseModal: React.FC<{
  settings: GameSettings;
  theme: ThemeConfig;
  onUpdateSettings: (s: GameSettings) => void;
  onResume: () => void;
  onSaveCheckpoint: () => void;
  onQuitMenu: () => void;
}> = ({ settings, theme, onUpdateSettings, onResume, onSaveCheckpoint, onQuitMenu }) => {
  const [openSettings, setOpenSettings] = useState(false);

  if (openSettings) {
    return (
      <SettingsModal
        settings={settings}
        theme={theme}
        initialTab="themes"
        onUpdateSettings={onUpdateSettings}
        onClose={() => setOpenSettings(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4">
      <div className="theme-surface w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-2xl">
        <div className="text-center">
          <p className="text-[11px] font-bold tracking-[0.22em] uppercase" style={{ color: theme.accentText }}>
            Game Paused
          </p>
          <h2 className="font-display text-2xl font-bold">THE PURNIMA</h2>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={onResume}
            className="theme-btn-primary min-h-11 w-full cursor-pointer rounded-xl font-display text-sm font-bold tracking-wider uppercase"
          >
            Resume Survival
          </button>
          <button
            onClick={onSaveCheckpoint}
            className="theme-btn-secondary flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold"
          >
            <Save className="h-4 w-4" style={{ color: theme.accentText }} />
            Save Checkpoint
          </button>
          <button
            onClick={() => setOpenSettings(true)}
            className="theme-btn-secondary min-h-11 w-full cursor-pointer rounded-xl text-xs font-semibold"
          >
            Settings &amp; 10 Horror Themes
          </button>
          <button
            onClick={onQuitMenu}
            className="theme-btn-secondary min-h-11 w-full cursor-pointer rounded-xl text-xs font-semibold"
          >
            Save &amp; Return To Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. INVENTORY, WEAPONS, EQUIPMENT & DOCUMENTS MODAL
// =========================================================================
export const InventoryModal: React.FC<{
  hud: HudSnapshot;
  theme: ThemeConfig;
  onClose: () => void;
  onUseItem: (id: string) => void;
  onSelectWeapon: (wid: WeaponId) => void;
  onSelectDoc: (docId: string) => void;
}> = ({ hud, theme, onClose, onUseItem, onSelectWeapon, onSelectDoc }) => {
  const [tab, setTab] = useState<'items' | 'weapons' | 'equipment' | 'documents'>('items');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 sm:p-6">
      <div className="theme-surface flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5" style={{ borderColor: theme.border }}>
          <div className="flex gap-1.5">
            {(['items', 'weapons', 'equipment', 'documents'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap"
                style={{
                  borderColor: tab === t ? theme.accent : theme.border,
                  backgroundColor: tab === t ? theme.accent : 'transparent',
                  color: tab === t ? '#fff' : theme.textMuted,
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            aria-label="Close Inventory"
            className="theme-btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'items' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {hud.inventory.length === 0 ? (
                <p className="col-span-2 py-8 text-center text-sm" style={{ color: theme.textMuted }}>
                  Backpack is empty. Search tables, cottages, and wards for supplies.
                </p>
              ) : (
                hud.inventory.map((it) => (
                  <div key={it.id} className="theme-card flex items-center justify-between gap-3 rounded-xl border p-3">
                    <div className="flex items-center gap-3">
                      {it.icon ? (
                        <img src={it.icon} alt={it.name} className="h-10 w-10 rounded bg-black/40 p-1 object-contain" />
                      ) : (
                        <KeyRound className="h-8 w-8" style={{ color: theme.accentText }} />
                      )}
                      <div>
                        <p className="text-sm font-bold">
                          {it.name} <span className="font-mono-tabular text-xs">x{it.quantity}</span>
                        </p>
                        <p className="text-[11px]" style={{ color: theme.textMuted }}>{it.description}</p>
                      </div>
                    </div>
                    {(it.category === 'medical' || it.category === 'battery') && (
                      <button
                        onClick={() => onUseItem(it.id)}
                        className="theme-btn-primary shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold"
                      >
                        Use
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'weapons' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(['knife', 'revolver', 'shotgun', 'carbine'] as WeaponId[]).map((wid) => {
                const w = hud.weapons[wid];
                const equipped = hud.activeWeapon === wid;
                return (
                  <div key={wid} className="theme-card flex items-center justify-between gap-3 rounded-xl border p-3.5">
                    <div className="flex items-center gap-3">
                      <img src={w.icon} alt={w.name} className="h-12 w-16 rounded bg-black/40 p-1 object-contain" />
                      <div>
                        <p className="text-sm font-bold">{w.name}</p>
                        <p className="font-mono-tabular text-xs" style={{ color: theme.accentText }}>
                          {w.unlocked ? (w.isMelee ? 'Melee Unlimited' : `${w.magAmmo} / ${w.reserveAmmo}`) : 'Locked'}
                        </p>
                      </div>
                    </div>
                    {w.unlocked && (
                      <button
                        onClick={() => onSelectWeapon(wid)}
                        className="theme-btn-primary shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold"
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'equipment' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="theme-card rounded-xl border p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase" style={{ color: theme.accentText }}>
                  <Shield className="h-4 w-4" /> Body Armor Slot
                </div>
                <p className="mt-2 text-sm font-bold">{hud.equippedArmor || 'None Equipped'}</p>
                <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                  Current Armor Shield: <span className="font-mono-tabular font-bold">{hud.armor}</span> (Unlock vests in Armory Shop)
                </p>
              </div>
              <div className="theme-card rounded-xl border p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase" style={{ color: theme.accentText }}>
                  <Sparkles className="h-4 w-4" /> Relic Charm Slot
                </div>
                <p className="mt-2 text-sm font-bold">{hud.equippedCharm || 'None Equipped'}</p>
                <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                  Grants flashlight efficiency &amp; sprint stamina bonuses when purchased from Shop.
                </p>
              </div>
            </div>
          )}

          {tab === 'documents' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {hud.documents.length === 0 ? (
                <p className="col-span-2 py-8 text-center text-sm" style={{ color: theme.textMuted }}>
                  No documents collected yet.
                </p>
              ) : (
                hud.documents.map((id) => {
                  const doc = LORE_DOCUMENTS[id];
                  if (!doc) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => onSelectDoc(id)}
                      className="theme-card flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left hover:brightness-125"
                    >
                      <FileText className="h-5 w-5 shrink-0" style={{ color: theme.accentText }} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{doc.title}</p>
                        <p className="truncate text-[11px]" style={{ color: theme.textMuted }}>
                          {doc.author} · {doc.date}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 3. DOCUMENT MODAL
// =========================================================================
export const DocumentModal: React.FC<{
  docId: string;
  theme: ThemeConfig;
  onClose: () => void;
}> = ({ docId, theme, onClose }) => {
  const doc = LORE_DOCUMENTS[docId];
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4">
      <div className="theme-surface w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b pb-3" style={{ borderColor: theme.border }}>
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] uppercase" style={{ color: theme.accentText }}>
              Recovered Dossier {doc.isEvidence ? '· Project Soma Evidence' : ''}
            </p>
            <h3 className="mt-0.5 font-display text-xl font-bold">{doc.title}</h3>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              {doc.author} · {doc.date}
            </p>
          </div>
          <button onClick={onClose} className="theme-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="rounded-xl border bg-black/45 p-4 text-sm leading-relaxed" style={{ borderColor: theme.border }}>
          {doc.body}
        </p>

        <button onClick={onClose} className="theme-btn-primary min-h-11 w-full cursor-pointer rounded-xl text-xs font-bold uppercase tracking-wider">
          Store In Archive
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// 4. PUZZLE MODAL (Lunar Dial, Keypad 1984, School Lockers 629, Final Altar)
// =========================================================================
export const PuzzleModal: React.FC<{
  puzzle: PuzzleState;
  evidenceCount: number;
  theme: ThemeConfig;
  onSolve: (puzzleId: string, choice?: string) => void;
  onClose: () => void;
}> = ({ puzzle, evidenceCount, theme, onSolve, onClose }) => {
  const [digits, setDigits] = useState([1, 1, 1]);
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');

  const submitLunar = () => {
    if (digits[0] === 3 && digits[1] === 1 && digits[2] === 4) {
      onSolve(puzzle.id);
      onClose();
    } else {
      setError('Mechanism jams! Hint: Full (3), Crescent (1), Eclipse (4).');
    }
  };

  const submitKeypad = (target: string) => {
    if (codeInput.trim() === target) {
      onSolve(puzzle.id);
      onClose();
    } else {
      setError(`Access Denied! Check hint: ${puzzle.hint}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4">
      <div className="theme-surface w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold">{puzzle.title}</h3>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textMuted }}>{puzzle.prompt}</p>
          </div>
          <button onClick={onClose} className="theme-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg">
            <X className="h-4 w-4" />
          </button>
        </div>

        {puzzle.type === 'lunar_dial' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              {digits.map((val, idx) => (
                <div key={idx} className="theme-card rounded-xl border p-3">
                  <p className="text-[10px]" style={{ color: theme.textMuted }}>Dial {idx + 1}</p>
                  <p className="my-2 font-mono-tabular text-3xl font-black" style={{ color: theme.accentText }}>{val}</p>
                  <button
                    onClick={() => {
                      const next = [...digits];
                      next[idx] = (next[idx] % 6) + 1;
                      setDigits(next);
                      setError('');
                    }}
                    className="theme-btn-secondary w-full cursor-pointer rounded-lg py-1.5 text-xs font-bold"
                  >
                    Rotate
                  </button>
                </div>
              ))}
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button onClick={submitLunar} className="theme-btn-primary min-h-11 w-full cursor-pointer rounded-xl text-xs font-bold uppercase">
              Align Mechanism
            </button>
          </div>
        )}

        {(puzzle.type === 'keypad' || puzzle.type === 'school_lockers') && (
          <div className="space-y-4">
            <input
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setError('');
              }}
              placeholder={puzzle.type === 'keypad' ? 'Enter 4-digit year (e.g. 1984)' : 'Enter 3 digits (e.g. 629)'}
              className="w-full rounded-xl border bg-black/60 px-4 py-3 text-center font-mono-tabular text-xl tracking-[0.3em] outline-none"
              style={{ borderColor: theme.border }}
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              onClick={() => submitKeypad(puzzle.type === 'keypad' ? '1984' : '629')}
              className="theme-btn-primary min-h-11 w-full cursor-pointer rounded-xl text-xs font-bold uppercase"
            >
              Submit Code
            </button>
          </div>
        )}

        {puzzle.type === 'final_gateway' && (
          <div className="space-y-2.5">
            {(['ESCAPE', 'SACRIFICE', 'DARKNESS', 'SECRET'] as EndingId[]).map((eid) => {
              const info = ENDINGS[eid];
              const lockedSecret = eid === 'SECRET' && evidenceCount < 4;
              return (
                <button
                  key={eid}
                  disabled={lockedSecret}
                  onClick={() => {
                    onSolve('final_gateway', eid);
                    onClose();
                  }}
                  className="theme-card flex w-full cursor-pointer flex-col rounded-xl border p-3 text-left transition-all hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="font-display text-sm font-bold" style={{ color: theme.accentText }}>
                    {info.title} {lockedSecret ? `(Need 4+ Evidence — Have ${evidenceCount})` : ''}
                  </span>
                  <span className="text-[11px]" style={{ color: theme.textMuted }}>{info.subtitle}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// 5. DEATH / RESPAWN / VICTORY / STORY ENDING MODAL
// =========================================================================
export const DeathOrEndingModal: React.FC<{
  mode: 'death' | EndingId | { type: 'victory'; title: string };
  stats: { kills: number; score: number; shards: number; seconds: number };
  theme: ThemeConfig;
  onRespawn: () => void;
  onRetry: () => void;
  onMainMenu: () => void;
}> = ({ mode, stats, theme, onRespawn, onRetry, onMainMenu }) => {
  const isDeath = mode === 'death';
  const isVictory = typeof mode === 'object' && mode.type === 'victory';
  const endingInfo = typeof mode === 'string' && mode !== 'death' ? ENDINGS[mode] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
      <div className="theme-surface w-full max-w-lg space-y-4 rounded-2xl border p-6 text-center shadow-2xl">
        {isDeath ? (
          <>
            <Skull className="mx-auto h-12 w-12" style={{ color: theme.accentHover }} />
            <h2 className="font-display text-3xl font-black uppercase">You Have Fallen</h2>
            <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
              The crimson moon claims another soul in Devgarh. Respawn immediately at the sector entry or reload your last checkpoint.
            </p>
          </>
        ) : isVictory ? (
          <>
            <Trophy className="mx-auto h-12 w-12" style={{ color: theme.accentText }} />
            <p className="text-[11px] font-bold tracking-[0.2em] uppercase" style={{ color: theme.accentText }}>
              Mission Accomplished
            </p>
            <h2 className="font-display text-2xl font-black">{mode.title}</h2>
          </>
        ) : (
          endingInfo && (
            <>
              <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: theme.accentText }} />
              <p className="font-hindi text-xs font-bold" style={{ color: theme.accentText }}>{endingInfo.hindiTitle}</p>
              <h2 className="font-display text-2xl font-black">{endingInfo.title}</h2>
              <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>{endingInfo.description}</p>
            </>
          )
        )}

        <div className="grid grid-cols-3 gap-2 rounded-xl border p-3 font-mono-tabular theme-card">
          <div>
            <p className="text-[10px]" style={{ color: theme.textMuted }}>KILLS</p>
            <p className="text-base font-bold">{stats.kills}</p>
          </div>
          <div>
            <p className="text-[10px]" style={{ color: theme.textMuted }}>SCORE</p>
            <p className="text-base font-bold">{stats.score}</p>
          </div>
          <div>
            <p className="text-[10px]" style={{ color: theme.textMuted }}>SHARDS</p>
            <p className="text-base font-bold" style={{ color: theme.accentText }}>+{stats.shards}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {isDeath && (
            <button onClick={onRespawn} className="theme-btn-primary min-h-11 flex-1 cursor-pointer rounded-xl text-xs font-bold uppercase">
              Respawn Now
            </button>
          )}
          <button
            onClick={onRetry}
            className={`${isDeath ? 'theme-btn-secondary' : 'theme-btn-primary'} flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-bold uppercase`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isDeath ? 'Load Checkpoint' : 'Play Again'}
          </button>
          <button onClick={onMainMenu} className="theme-btn-secondary min-h-11 flex-1 cursor-pointer rounded-xl text-xs font-bold uppercase">
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
