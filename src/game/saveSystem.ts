import { ChapterId, EndingId, GameSettings, SaveData } from './types';

const SAVE_KEY = 'the_purnima_save_v1';
const SETTINGS_KEY = 'the_purnima_settings_v1';
const PROGRESS_KEY = 'the_purnima_meta_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'HIGH',
  cameraMode: 'FPS',
  fov: 72,
  sensitivity: 1.0,
  masterVolume: 0.85,
  sfxVolume: 0.9,
  musicVolume: 0.65,
  touchControls: 'auto',
  invertY: false,
};

export interface MetaProgress {
  unlockedChapters: ChapterId[];
  unlockedEndings: EndingId[];
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMetaProgress(): MetaProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      return { unlockedChapters: [1], unlockedEndings: [] };
    }
    const parsed = JSON.parse(raw) as MetaProgress;
    return {
      unlockedChapters: Array.isArray(parsed.unlockedChapters) && parsed.unlockedChapters.length
        ? parsed.unlockedChapters
        : [1],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
    };
  } catch {
    return { unlockedChapters: [1], unlockedEndings: [] };
  }
}

export function unlockChapterProgress(chapter: ChapterId): MetaProgress {
  const meta = loadMetaProgress();
  if (!meta.unlockedChapters.includes(chapter)) {
    meta.unlockedChapters.push(chapter);
    meta.unlockedChapters.sort((a, b) => a - b);
  }
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
  return meta;
}

export function recordEndingProgress(ending: EndingId): MetaProgress {
  const meta = loadMetaProgress();
  if (!meta.unlockedEndings.includes(ending)) {
    meta.unlockedEndings.push(ending);
  }
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
  return meta;
}

export function loadSaveData(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveData;
  } catch {
    return null;
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function clearSaveData(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function createNewGameSave(startChapter: ChapterId = 1): SaveData {
  const hasShotgun = startChapter >= 2;
  const hasRevolver = startChapter >= 1;
  return {
    version: 1,
    chapter: startChapter,
    playerPos: [0, 0, 0],
    playerYaw: 0,
    health: 100,
    stamina: 100,
    battery: 100,
    activeWeapon: 'revolver',
    weapons: {
      revolver: {
        unlocked: hasRevolver,
        magAmmo: 6,
        reserveAmmo: startChapter === 1 ? 12 : 24,
      },
      shotgun: {
        unlocked: hasShotgun,
        magAmmo: hasShotgun ? 4 : 0,
        reserveAmmo: hasShotgun ? 12 : 0,
      },
    },
    inventory: [
      {
        id: 'medkit',
        name: 'Herbal First-Aid Kit',
        category: 'medical',
        description: 'Ayurvedic antiseptic & bandages. Restores 50 Health.',
        quantity: 2,
      },
      {
        id: 'battery',
        name: 'Dry-Cell Battery',
        category: 'battery',
        description: 'Restores 65% flashlight charge.',
        quantity: 1,
      },
    ],
    documents: startChapter === 1 ? ['doc_fathers_letter'] : [],
    solvedPuzzles: [],
    unlockedChapters: [1],
    unlockedEndings: [],
    timestamp: new Date().toLocaleString(),
  };
}
