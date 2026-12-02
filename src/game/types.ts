export type QualityPreset = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type CameraMode = 'FPS' | 'TPS';
export type WeaponId = 'revolver' | 'shotgun';
export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;
export type EndingId = 'ESCAPE' | 'SACRIFICE' | 'DARKNESS' | 'SECRET';

export type CreatureType =
  | 'shadow_entity'
  | 'cursed_resident'
  | 'hospital_experiment'
  | 'temple_guardian'
  | 'purnima_demon'
  | 'mahapurnima_boss';

export interface InventoryItem {
  id: string;
  name: string;
  category: 'key' | 'medical' | 'ammo' | 'battery' | 'relic';
  description: string;
  quantity: number;
}

export interface LoreDocument {
  id: string;
  chapter: ChapterId;
  title: string;
  author: string;
  date: string;
  body: string;
  isEvidence?: boolean;
}

export interface GameSettings {
  quality: QualityPreset;
  cameraMode: CameraMode;
  fov: number;
  sensitivity: number;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  touchControls: 'auto' | 'always' | 'off';
  invertY: boolean;
}

export interface WeaponState {
  id: WeaponId;
  name: string;
  unlocked: boolean;
  magAmmo: number;
  magSize: number;
  reserveAmmo: number;
  damage: number;
  fireRate: number;
  range: number;
  pellets: number;
  spread: number;
}

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  hindiTitle: string;
  location: string;
  summary: string;
  image: string;
  initialObjective: string;
}

export interface PuzzleState {
  id: string;
  title: string;
  type: 'lunar_dial' | 'keypad' | 'nakshatra_pillars' | 'resonance_nodes' | 'lab_fuses' | 'final_gateway';
  prompt: string;
  hint: string;
  solved: boolean;
}

export interface CutsceneBanner {
  speaker: string;
  text: string;
  duration: number;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  battery: number;
  maxBattery: number;
  flashlightOn: boolean;
  isCrouching: boolean;
  activeWeapon: WeaponId;
  weapons: Record<WeaponId, WeaponState>;
  isReloading: boolean;
  objective: string;
  chapter: ChapterId;
  chapterTitle: string;
  interactPrompt: string | null;
  interactType: string | null;
  nearbyEnemyDanger: number; // 0..1
  bossName: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  subtitle: CutsceneBanner | null;
  inventory: InventoryItem[];
  documents: string[];
  evidenceCount: number;
  solvedPuzzles: string[];
  checkpointTime: string;
  fps: number;
}

export interface SaveData {
  version: number;
  chapter: ChapterId;
  playerPos: [number, number, number];
  playerYaw: number;
  health: number;
  stamina: number;
  battery: number;
  activeWeapon: WeaponId;
  weapons: Record<WeaponId, { unlocked: boolean; magAmmo: number; reserveAmmo: number }>;
  inventory: InventoryItem[];
  documents: string[];
  solvedPuzzles: string[];
  unlockedChapters: ChapterId[];
  unlockedEndings: EndingId[];
  timestamp: string;
}
