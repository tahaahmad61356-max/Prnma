export type QualityPreset = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type CameraMode = 'FPS' | 'TPS';
export type WeaponId = 'knife' | 'revolver' | 'shotgun' | 'carbine';
export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type ChapterId = LevelId;
export type EndingId = 'ESCAPE' | 'SACRIFICE' | 'DARKNESS' | 'SECRET';
export type GameModeId = 'story' | 'survival' | 'nightmare' | 'endless' | 'boss_challenge' | 'exploration';
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'nightmare';
export type LanguageId = 'en' | 'hi';
export type ButtonLayoutPreset = 'standard' | 'compact' | 'thumb_arc';

export type ThemeId =
  | 'blood_moon'
  | 'haunted_mansion'
  | 'ghost_blue'
  | 'dark_crimson'
  | 'nightmare_purple'
  | 'zombie_apocalypse'
  | 'abandoned_hospital'
  | 'shadow_black'
  | 'inferno_red'
  | 'frozen_horror';

export type SurvivorId =
  | 'aarav'
  | 'meera'
  | 'kabir'
  | 'arjun'
  | 'ananya'
  | 'rudranath'
  | 'vikramaditya';

export type CreatureType =
  | 'ghost_girl'
  | 'ghost_woman'
  | 'dark_phantom'
  | 'reaper'
  | 'shadow_creature'
  | 'possessed_character'
  | 'zombie'
  | 'zombie_boss'
  | 'demonic_monster'
  | 'werewolf'
  | 'giant_spider'
  | 'clown_monster'
  | 'horned_demon'
  | 'mutated_creature'
  | 'haunted_nurse'
  | 'mahapurnima_boss';

export interface SurvivorCustomization {
  outfitVariant: 'classic' | 'tactical' | 'ritual' | 'stealth';
  headgear: 'default' | 'hood' | 'cap' | 'turban';
  lanternColor: 'amber' | 'crimson' | 'ghost_blue' | 'emerald';
}

export interface SurvivorDef {
  id: SurvivorId;
  name: string;
  role: string;
  bio: string;
  portrait: string;
  animSpritePrefix?: 'male' | 'female';
  perk: string;
  unlockCost: number;
  baseHealth: number;
  baseStamina: number;
  speedBonus: number;
  damageBonus: number;
  batteryBonus: number;
  outfitColor: number;
  accentColor: number;
  skinColor: number;
  hairColor: number;
  hasCoat?: boolean;
  hasTurban?: boolean;
  isFemale?: boolean;
}

export interface MonsterDef {
  id: CreatureType;
  name: string;
  category: 'Supernatural' | 'Monster' | 'Boss';
  threat: 'Low' | 'Medium' | 'High' | 'Extreme' | 'Apex';
  hp: number;
  speed: number;
  damage: number;
  portrait: string;
  abilities: string[];
  description: string;
  behaviorProfile: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'key' | 'medical' | 'ammo' | 'battery' | 'relic' | 'tool' | 'armor';
  description: string;
  quantity: number;
  icon?: string;
}

export interface LoreDocument {
  id: string;
  chapter: LevelId;
  title: string;
  author: string;
  date: string;
  body: string;
  isEvidence?: boolean;
}

export interface GameSettings {
  // Graphics
  quality: QualityPreset;
  resolutionScale: number; // 0.6..1.25
  shadowQuality: QualityPreset;
  textureQuality: QualityPreset;
  particleQuality: QualityPreset;
  fpsCap: 30 | 45 | 60 | 0; // 0 = uncapped
  autoAdaptGraphics: boolean;
  // Audio
  masterVolume: number;
  musicVolume: number;
  ambientVolume: number;
  monsterVolume: number;
  sfxVolume: number;
  // Controls
  cameraMode: CameraMode;
  fov: number;
  sensitivity: number; // camera sensitivity
  joystickSensitivity: number;
  buttonScale: number; // 0.8..1.35
  buttonLayout: ButtonLayoutPreset;
  vibration: boolean;
  touchControls: 'auto' | 'always' | 'off';
  invertY: boolean;
  // Gameplay
  difficulty: DifficultyId;
  subtitles: boolean;
  language: LanguageId;
  reducedMotion: boolean;
  // Appearance
  theme: ThemeId;
  uiScale: number; // 0.9..1.15
  visualEffects: boolean;
  cinematicIntro: boolean;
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
  isMelee?: boolean;
  icon: string;
}

export interface LevelMeta {
  id: LevelId;
  title: string;
  hindiTitle: string;
  location: string;
  difficultyLabel: string;
  recommendedPower: number;
  summary: string;
  briefing: string;
  image: string;
  slicedArt: string;
  initialObjective: string;
  mapPos: { x: number; y: number }; // % coordinates on interactive World Map
  featuredCreatures: CreatureType[];
  environmentType: 'indoor' | 'outdoor' | 'hybrid';
}

export interface GameModeMeta {
  id: GameModeId;
  title: string;
  subtitle: string;
  difficulty: string;
  description: string;
  image: string;
  rulesSummary: string;
  compatibleAllLevels: boolean;
}

export interface PuzzleState {
  id: string;
  title: string;
  type:
    | 'lunar_dial'
    | 'keypad'
    | 'nakshatra_pillars'
    | 'resonance_nodes'
    | 'lab_fuses'
    | 'final_gateway'
    | 'cemetery_sigils'
    | 'school_lockers';
  prompt: string;
  hint: string;
  solved: boolean;
}

export interface CutsceneBanner {
  speaker: string;
  text: string;
  duration: number;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'weapon' | 'supply' | 'equipment' | 'survivor';
  price: number;
  description: string;
  icon: string;
  survivorId?: SurvivorId;
  weaponId?: WeaponId;
  itemId?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardShards: number;
  icon: string;
}

export interface LeaderboardEntry {
  id: string;
  survivor: SurvivorId;
  mode: GameModeId;
  levelId: LevelId;
  score: number;
  kills: number;
  secondsSurvived: number;
  date: string;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  armor: number;
  stamina: number;
  maxStamina: number;
  battery: number;
  maxBattery: number;
  flashlightOn: boolean;
  isCrouching: boolean;
  isSneaking: boolean;
  activeWeapon: WeaponId;
  weapons: Record<WeaponId, WeaponState>;
  isReloading: boolean;
  objective: string;
  chapter: LevelId;
  chapterTitle: string;
  mode: GameModeId;
  survivorId: SurvivorId;
  interactPrompt: string | null;
  interactType: string | null;
  nearbyEnemyDanger: number; // 0..1
  bossName: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  subtitle: CutsceneBanner | null;
  inventory: InventoryItem[];
  equippedArmor: string | null;
  equippedCharm: string | null;
  documents: string[];
  evidenceCount: number;
  solvedPuzzles: string[];
  kills: number;
  score: number;
  wave: number;
  survivalTimer: number; // elapsed seconds in mission
  survivalTargetSeconds: number;
  shardsEarned: number;
  checkpointTime: string;
  fps: number;
  jumpScareActive: boolean;
}

export interface SaveData {
  version: number;
  chapter: LevelId;
  mode: GameModeId;
  survivor: SurvivorId;
  playerPos: [number, number, number];
  playerYaw: number;
  health: number;
  armor: number;
  stamina: number;
  battery: number;
  activeWeapon: WeaponId;
  weapons: Record<WeaponId, { unlocked: boolean; magAmmo: number; reserveAmmo: number }>;
  inventory: InventoryItem[];
  equippedArmor: string | null;
  equippedCharm: string | null;
  documents: string[];
  solvedPuzzles: string[];
  kills: number;
  score: number;
  unlockedChapters: LevelId[];
  unlockedEndings: EndingId[];
  timestamp: string;
}

export interface MetaProgress {
  playerName: string;
  level: number;
  xp: number;
  soulShards: number;
  totalKills: number;
  totalPlaySeconds: number;
  missionsCompleted: number;
  unlockedChapters: LevelId[];
  unlockedEndings: EndingId[];
  unlockedSurvivors: SurvivorId[];
  unlockedWeapons: WeaponId[];
  purchasedEquipment: string[];
  selectedSurvivor: SurvivorId;
  survivorCustomization: SurvivorCustomization;
  unlockedAchievements: string[];
  claimedRewards: string[];
  leaderboard: LeaderboardEntry[];
}
