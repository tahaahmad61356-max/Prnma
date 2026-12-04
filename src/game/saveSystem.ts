import {
  EndingId,
  GameModeId,
  GameSettings,
  LeaderboardEntry,
  LevelId,
  MetaProgress,
  SaveData,
  SurvivorCustomization,
  SurvivorId,
  WeaponId,
} from './types';

const SAVE_KEY_V2 = 'the_purnima_save_v2';
const SAVE_KEY_V1 = 'the_purnima_save_v1';
const SETTINGS_KEY_V2 = 'the_purnima_settings_v2';
const SETTINGS_KEY_V1 = 'the_purnima_settings_v1';
const META_KEY_V2 = 'the_purnima_meta_v2';
const META_KEY_V1 = 'the_purnima_meta_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'HIGH',
  resolutionScale: 1.0,
  shadowQuality: 'HIGH',
  textureQuality: 'HIGH',
  particleQuality: 'HIGH',
  fpsCap: 60,
  autoAdaptGraphics: true,

  masterVolume: 0.85,
  musicVolume: 0.62,
  ambientVolume: 0.72,
  monsterVolume: 0.88,
  sfxVolume: 0.9,

  cameraMode: 'FPS',
  fov: 74,
  sensitivity: 1.0,
  joystickSensitivity: 1.0,
  buttonScale: 1.0,
  buttonLayout: 'standard',
  vibration: true,
  touchControls: 'auto',
  invertY: false,

  difficulty: 'normal',
  subtitles: true,
  language: 'en',
  reducedMotion: false,

  theme: 'blood_moon',
  uiScale: 1.0,
  visualEffects: true,
  cinematicIntro: true,
};

export const DEFAULT_CUSTOMIZATION: SurvivorCustomization = {
  outfitVariant: 'classic',
  headgear: 'default',
  lanternColor: 'amber',
};

export function createDefaultMeta(): MetaProgress {
  return {
    playerName: 'Aarav Sen',
    level: 1,
    xp: 0,
    soulShards: 120,
    totalKills: 0,
    totalPlaySeconds: 0,
    missionsCompleted: 0,
    unlockedChapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    unlockedEndings: [],
    unlockedSurvivors: ['aarav', 'meera'],
    unlockedWeapons: ['knife', 'revolver'],
    purchasedEquipment: [],
    selectedSurvivor: 'aarav',
    survivorCustomization: { ...DEFAULT_CUSTOMIZATION },
    unlockedAchievements: [],
    claimedRewards: [],
    leaderboard: [],
  };
}

export function loadSettings(): GameSettings {
  try {
    const rawV2 = localStorage.getItem(SETTINGS_KEY_V2);
    if (rawV2) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(rawV2) };
    }
    const rawV1 = localStorage.getItem(SETTINGS_KEY_V1);
    if (rawV1) {
      const migrated = { ...DEFAULT_SETTINGS, ...JSON.parse(rawV1) };
      saveSettings(migrated);
      return migrated;
    }
    return { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY_V2, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMetaProgress(): MetaProgress {
  const defaults = createDefaultMeta();
  try {
    const rawV2 = localStorage.getItem(META_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<MetaProgress>;
      return {
        ...defaults,
        ...parsed,
        unlockedChapters:
          Array.isArray(parsed.unlockedChapters) && parsed.unlockedChapters.length
            ? (parsed.unlockedChapters as LevelId[])
            : defaults.unlockedChapters,
        unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
        unlockedSurvivors:
          Array.isArray(parsed.unlockedSurvivors) && parsed.unlockedSurvivors.length
            ? parsed.unlockedSurvivors
            : defaults.unlockedSurvivors,
        unlockedWeapons:
          Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length
            ? parsed.unlockedWeapons
            : defaults.unlockedWeapons,
        purchasedEquipment: Array.isArray(parsed.purchasedEquipment) ? parsed.purchasedEquipment : [],
        survivorCustomization: { ...DEFAULT_CUSTOMIZATION, ...(parsed.survivorCustomization || {}) },
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
        claimedRewards: Array.isArray(parsed.claimedRewards) ? parsed.claimedRewards : [],
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      };
    }

    // Migrate v1 meta if present
    const rawV1 = localStorage.getItem(META_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as { unlockedChapters?: number[]; unlockedEndings?: EndingId[] };
      const migrated: MetaProgress = {
        ...defaults,
        unlockedChapters: Array.from(new Set([...(v1.unlockedChapters || [1]), 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]))
          .sort((a, b) => a - b) as LevelId[],
        unlockedEndings: Array.isArray(v1.unlockedEndings) ? v1.unlockedEndings : [],
      };
      saveMetaProgress(migrated);
      return migrated;
    }

    saveMetaProgress(defaults);
    return defaults;
  } catch {
    return defaults;
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    localStorage.setItem(META_KEY_V2, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

export function unlockChapterProgress(chapter: LevelId): MetaProgress {
  const meta = loadMetaProgress();
  if (!meta.unlockedChapters.includes(chapter)) {
    meta.unlockedChapters.push(chapter);
    meta.unlockedChapters.sort((a, b) => a - b);
    saveMetaProgress(meta);
  }
  return meta;
}

export function recordEndingProgress(ending: EndingId): MetaProgress {
  const meta = loadMetaProgress();
  if (!meta.unlockedEndings.includes(ending)) {
    meta.unlockedEndings.push(ending);
  }
  meta.missionsCompleted += 1;
  meta.soulShards += 100;
  meta.xp += 250;
  meta.level = 1 + Math.floor(meta.xp / 300);
  saveMetaProgress(meta);
  return meta;
}

export function recordRunStats(params: {
  kills: number;
  shards: number;
  seconds: number;
  score: number;
  mode: GameModeId;
  levelId: LevelId;
  survivor: SurvivorId;
  completed?: boolean;
}): MetaProgress {
  const meta = loadMetaProgress();
  meta.totalKills += Math.max(0, params.kills);
  meta.soulShards += Math.max(0, params.shards);
  meta.totalPlaySeconds += Math.max(0, Math.round(params.seconds));
  meta.xp += Math.max(20, params.kills * 15 + Math.round(params.seconds * 0.5));
  meta.level = 1 + Math.floor(meta.xp / 300);
  if (params.completed) {
    meta.missionsCompleted += 1;
  }

  if (params.score > 0 || params.kills > 0) {
    const entry: LeaderboardEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      survivor: params.survivor,
      mode: params.mode,
      levelId: params.levelId,
      score: Math.round(params.score),
      kills: params.kills,
      secondsSurvived: Math.round(params.seconds),
      date: new Date().toLocaleDateString(),
    };
    meta.leaderboard = [entry, ...meta.leaderboard]
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);
  }

  saveMetaProgress(meta);
  return meta;
}

export function loadSaveData(): SaveData | null {
  try {
    const rawV2 = localStorage.getItem(SAVE_KEY_V2);
    if (rawV2) {
      return JSON.parse(rawV2) as SaveData;
    }
    const rawV1 = localStorage.getItem(SAVE_KEY_V1);
    if (rawV1) {
      const old = JSON.parse(rawV1) as Partial<SaveData> & {
        weapons?: {
          revolver?: { unlocked: boolean; magAmmo: number; reserveAmmo: number };
          shotgun?: { unlocked: boolean; magAmmo: number; reserveAmmo: number };
        };
      };
      const migrated: SaveData = {
        version: 2,
        chapter: (old.chapter || 1) as LevelId,
        mode: 'story',
        survivor: 'aarav',
        playerPos: old.playerPos || [0, 0, 0],
        playerYaw: old.playerYaw || 0,
        health: old.health ?? 100,
        armor: 0,
        stamina: old.stamina ?? 100,
        battery: old.battery ?? 100,
        activeWeapon: (old.activeWeapon as WeaponId) || 'revolver',
        weapons: {
          knife: { unlocked: true, magAmmo: 1, reserveAmmo: 0 },
          revolver: old.weapons?.revolver || { unlocked: true, magAmmo: 6, reserveAmmo: 18 },
          shotgun: old.weapons?.shotgun || { unlocked: false, magAmmo: 0, reserveAmmo: 0 },
          carbine: { unlocked: false, magAmmo: 0, reserveAmmo: 0 },
        },
        inventory: Array.isArray(old.inventory) ? old.inventory : [],
        equippedArmor: null,
        equippedCharm: null,
        documents: Array.isArray(old.documents) ? old.documents : ['doc_fathers_letter'],
        solvedPuzzles: Array.isArray(old.solvedPuzzles) ? old.solvedPuzzles : [],
        kills: 0,
        score: 0,
        unlockedChapters: old.unlockedChapters || [1],
        unlockedEndings: old.unlockedEndings || [],
        timestamp: old.timestamp || new Date().toLocaleString(),
      };
      writeSaveData(migrated);
      return migrated;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY_V2, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function clearSaveData(): void {
  try {
    localStorage.removeItem(SAVE_KEY_V2);
  } catch {
    // ignore
  }
}

export function createNewGameSave(
  startLevel: LevelId = 1,
  mode: GameModeId = 'story',
  meta?: MetaProgress
): SaveData {
  const m = meta || loadMetaProgress();
  const survivor = m.selectedSurvivor || 'aarav';
  const hasShotgun =
    m.unlockedWeapons.includes('shotgun') ||
    startLevel >= 2 ||
    mode === 'boss_challenge' ||
    mode === 'survival';
  const hasCarbine =
    m.unlockedWeapons.includes('carbine') ||
    startLevel >= 6 ||
    mode === 'boss_challenge';
  const hasVest = m.purchasedEquipment.includes('equip_kevlar_vest');
  const hasCharm = m.purchasedEquipment.includes('equip_lunar_charm');

  return {
    version: 2,
    chapter: startLevel,
    mode,
    survivor,
    playerPos: [0, 0, 0],
    playerYaw: 0,
    health: 100,
    armor: hasVest ? 50 : 0,
    stamina: 100,
    battery: 100,
    activeWeapon: hasCarbine && mode === 'boss_challenge' ? 'carbine' : 'revolver',
    weapons: {
      knife: { unlocked: true, magAmmo: 1, reserveAmmo: 0 },
      revolver: { unlocked: true, magAmmo: 6, reserveAmmo: startLevel === 1 ? 18 : 30 },
      shotgun: {
        unlocked: hasShotgun,
        magAmmo: hasShotgun ? 2 : 0,
        reserveAmmo: hasShotgun ? (mode === 'boss_challenge' ? 24 : 10) : 0,
      },
      carbine: {
        unlocked: hasCarbine,
        magAmmo: hasCarbine ? 24 : 0,
        reserveAmmo: hasCarbine ? (mode === 'boss_challenge' ? 96 : 48) : 0,
      },
    },
    inventory: [
      {
        id: 'medkit',
        name: 'Herbal First-Aid Kit',
        category: 'medical',
        description: 'Ayurvedic antiseptic & bandages. Restores 55 Health.',
        quantity: mode === 'nightmare' ? 1 : 2,
        icon: '/assets/sliced/weapons/medkit.png',
      },
      {
        id: 'battery',
        name: 'Dry-Cell Battery',
        category: 'battery',
        description: 'Restores 70% flashlight battery.',
        quantity: 2,
        icon: '/assets/sliced/weapons/potion_blue.png',
      },
    ],
    equippedArmor: hasVest ? 'Sanatorium Tactical Vest' : null,
    equippedCharm: hasCharm ? 'Silver Purnima Amulet' : null,
    documents: startLevel === 1 ? ['doc_fathers_letter'] : [],
    solvedPuzzles: [],
    kills: 0,
    score: 0,
    unlockedChapters: m.unlockedChapters,
    unlockedEndings: m.unlockedEndings,
    timestamp: new Date().toLocaleString(),
  };
}
