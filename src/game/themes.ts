import { ThemeId } from './types';

export interface ThemeConfig {
  id: ThemeId;
  number: string;
  name: string;
  subtitle: string;
  previewCard: string;
  backdropArt: string;
  iconAsset: string;
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  textPrimary: string;
  textMuted: string;
  glowColor: string;
  fogTintHex: number;
  moonTintHex: number;
  hemiSkyHex: number;
  particleHex: number;
  vignetteColor: string;
}

export const HORROR_THEMES: Record<ThemeId, ThemeConfig> = {
  blood_moon: {
    id: 'blood_moon',
    number: '01',
    name: 'Blood Moon Horror',
    subtitle: 'Crimson eclipse mist, deep arterial borders, cinematic dread',
    previewCard: '/assets/sliced/themes/theme_01.png',
    backdropArt: '/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png',
    iconAsset: '/assets/sliced/fx/portal_red.png',
    bg: '#090406',
    bgElevated: '#12070b',
    surface: 'rgba(20, 8, 12, 0.9)',
    surfaceAlt: 'rgba(34, 12, 18, 0.85)',
    border: 'rgba(220, 38, 38, 0.42)',
    accent: '#b91c1c',
    accentHover: '#dc2626',
    accentSoft: 'rgba(185, 28, 28, 0.22)',
    accentText: '#fca5a5',
    textPrimary: '#fef2f2',
    textMuted: '#cbb5b8',
    glowColor: 'rgba(220, 38, 38, 0.35)',
    fogTintHex: 0x160508,
    moonTintHex: 0xff4040,
    hemiSkyHex: 0x6b2833,
    particleHex: 0xff6b6b,
    vignetteColor: 'rgba(135, 18, 24, 0.8)',
  },
  haunted_mansion: {
    id: 'haunted_mansion',
    number: '02',
    name: 'Haunted Mansion',
    subtitle: 'Antique colonial gold, aged teakwood, warm candlelight',
    previewCard: '/assets/sliced/themes/theme_02.png',
    backdropArt: '/assets/sliced/environments/env_haveli_corridor.png',
    iconAsset: '/assets/sliced/weapons/lantern.png',
    bg: '#0a0806',
    bgElevated: '#16110c',
    surface: 'rgba(24, 18, 12, 0.92)',
    surfaceAlt: 'rgba(38, 28, 18, 0.86)',
    border: 'rgba(217, 119, 6, 0.44)',
    accent: '#b45309',
    accentHover: '#d97706',
    accentSoft: 'rgba(217, 119, 6, 0.2)',
    accentText: '#fde68a',
    textPrimary: '#fefce8',
    textMuted: '#c7b8a3',
    glowColor: 'rgba(245, 158, 11, 0.32)',
    fogTintHex: 0x110c07,
    moonTintHex: 0xffd28a,
    hemiSkyHex: 0x5c4b34,
    particleHex: 0xfbbf24,
    vignetteColor: 'rgba(92, 52, 12, 0.78)',
  },
  ghost_blue: {
    id: 'ghost_blue',
    number: '03',
    name: 'Ghost Blue',
    subtitle: 'Midnight spectral coldness, glowing ether borders, phantom haze',
    previewCard: '/assets/sliced/themes/theme_03.png',
    backdropArt: '/assets/sliced/environments/env_cemetery_mansion.png',
    iconAsset: '/assets/sliced/fx/portal_blue.png',
    bg: '#040812',
    bgElevated: '#081224',
    surface: 'rgba(10, 20, 42, 0.9)',
    surfaceAlt: 'rgba(15, 32, 66, 0.84)',
    border: 'rgba(56, 189, 248, 0.42)',
    accent: '#0284c7',
    accentHover: '#0ea5e9',
    accentSoft: 'rgba(14, 165, 233, 0.2)',
    accentText: '#bae6fd',
    textPrimary: '#f0f9ff',
    textMuted: '#a5bdd6',
    glowColor: 'rgba(56, 189, 248, 0.34)',
    fogTintHex: 0x061024,
    moonTintHex: 0x93c5fd,
    hemiSkyHex: 0x3b6599,
    particleHex: 0x7dd3fc,
    vignetteColor: 'rgba(12, 48, 96, 0.78)',
  },
  dark_crimson: {
    id: 'dark_crimson',
    number: '04',
    name: 'Dark Crimson',
    subtitle: 'Obsidian panels, sharp scarlet highlights, aggressive dread',
    previewCard: '/assets/sliced/themes/theme_04.png',
    backdropArt: '/assets/sliced/environments/env_blood_castle.png',
    iconAsset: '/assets/sliced/fx/rune_red.png',
    bg: '#050304',
    bgElevated: '#100507',
    surface: 'rgba(16, 6, 9, 0.94)',
    surfaceAlt: 'rgba(28, 8, 13, 0.88)',
    border: 'rgba(244, 63, 94, 0.45)',
    accent: '#e11d48',
    accentHover: '#f43f5e',
    accentSoft: 'rgba(225, 29, 72, 0.22)',
    accentText: '#fecdd3',
    textPrimary: '#fff1f2',
    textMuted: '#bfa7ad',
    glowColor: 'rgba(244, 63, 94, 0.36)',
    fogTintHex: 0x100407,
    moonTintHex: 0xfb7185,
    hemiSkyHex: 0x6b1d2e,
    particleHex: 0xf43f5e,
    vignetteColor: 'rgba(136, 19, 55, 0.82)',
  },
  nightmare_purple: {
    id: 'nightmare_purple',
    number: '05',
    name: 'Nightmare Purple',
    subtitle: 'Occult violet energy, mystical eclipse runes, dimensional rift',
    previewCard: '/assets/sliced/themes/theme_05.png',
    backdropArt: '/assets/images/chapter_other_side_lab_1796199114047.jpg',
    iconAsset: '/assets/sliced/fx/gem_purple.png',
    bg: '#070410',
    bgElevated: '#120822',
    surface: 'rgba(22, 10, 42, 0.92)',
    surfaceAlt: 'rgba(36, 16, 68, 0.86)',
    border: 'rgba(168, 85, 247, 0.44)',
    accent: '#7e22ce',
    accentHover: '#9333ea',
    accentSoft: 'rgba(168, 85, 247, 0.22)',
    accentText: '#e9d5ff',
    textPrimary: '#faf5ff',
    textMuted: '#bfb0d6',
    glowColor: 'rgba(168, 85, 247, 0.36)',
    fogTintHex: 0x120624,
    moonTintHex: 0xd8b4fe,
    hemiSkyHex: 0x5c3688,
    particleHex: 0xc084fc,
    vignetteColor: 'rgba(88, 28, 135, 0.8)',
  },
  zombie_apocalypse: {
    id: 'zombie_apocalypse',
    number: '06',
    name: 'Zombie Apocalypse',
    subtitle: 'Biohazard amber-green, decayed urban steel, quarantine alert',
    previewCard: '/assets/sliced/themes/theme_06.png',
    backdropArt: '/assets/sliced/environments/env_abandoned_village.png',
    iconAsset: '/assets/sliced/fx/vortex_green.png',
    bg: '#060906',
    bgElevated: '#0d140c',
    surface: 'rgba(14, 24, 14, 0.92)',
    surfaceAlt: 'rgba(23, 38, 22, 0.86)',
    border: 'rgba(132, 204, 22, 0.4)',
    accent: '#65a30d',
    accentHover: '#84cc16',
    accentSoft: 'rgba(132, 204, 22, 0.2)',
    accentText: '#d9f99d',
    textPrimary: '#f7fee7',
    textMuted: '#aebca7',
    glowColor: 'rgba(132, 204, 22, 0.3)',
    fogTintHex: 0x0b1409,
    moonTintHex: 0xbef264,
    hemiSkyHex: 0x455c33,
    particleHex: 0xa3e635,
    vignetteColor: 'rgba(54, 83, 20, 0.78)',
  },
  abandoned_hospital: {
    id: 'abandoned_hospital',
    number: '07',
    name: 'Abandoned Hospital',
    subtitle: 'Sterile steel teal, flickering ward lights, surgical chill',
    previewCard: '/assets/sliced/themes/theme_07.png',
    backdropArt: '/assets/sliced/environments/env_hospital_ward.png',
    iconAsset: '/assets/sliced/weapons/medkit.png',
    bg: '#050a0d',
    bgElevated: '#0b161c',
    surface: 'rgba(12, 24, 30, 0.92)',
    surfaceAlt: 'rgba(18, 36, 44, 0.86)',
    border: 'rgba(45, 212, 191, 0.38)',
    accent: '#0d9488',
    accentHover: '#14b8a6',
    accentSoft: 'rgba(20, 184, 166, 0.2)',
    accentText: '#99f6e4',
    textPrimary: '#f0fdfa',
    textMuted: '#9db8b9',
    glowColor: 'rgba(45, 212, 191, 0.3)',
    fogTintHex: 0x07151a,
    moonTintHex: 0x99f6e4,
    hemiSkyHex: 0x3b6c73,
    particleHex: 0x5eead4,
    vignetteColor: 'rgba(17, 68, 72, 0.78)',
  },
  shadow_black: {
    id: 'shadow_black',
    number: '08',
    name: 'Shadow Black',
    subtitle: 'Pure monochrome charcoal, silver hairlines, stealth void',
    previewCard: '/assets/sliced/themes/theme_08.png',
    backdropArt: '/assets/sliced/environments/env_hanging_forest.png',
    iconAsset: '/assets/sliced/fx/smoke_puff.png',
    bg: '#040406',
    bgElevated: '#0b0b0f',
    surface: 'rgba(15, 15, 20, 0.94)',
    surfaceAlt: 'rgba(24, 24, 32, 0.88)',
    border: 'rgba(161, 161, 170, 0.35)',
    accent: '#52525b',
    accentHover: '#71717a',
    accentSoft: 'rgba(161, 161, 170, 0.18)',
    accentText: '#e4e4e7',
    textPrimary: '#fafafa',
    textMuted: '#a1a1aa',
    glowColor: 'rgba(212, 212, 216, 0.22)',
    fogTintHex: 0x050508,
    moonTintHex: 0xd4d4d8,
    hemiSkyHex: 0x404048,
    particleHex: 0xa1a1aa,
    vignetteColor: 'rgba(10, 10, 15, 0.88)',
  },
  inferno_red: {
    id: 'inferno_red',
    number: '09',
    name: 'Inferno Red',
    subtitle: 'Molten embers, hellfire orange, demonically forged surfaces',
    previewCard: '/assets/sliced/themes/theme_09.png',
    backdropArt: '/assets/images/chapter_temple_sanctum_1796199112781.jpg',
    iconAsset: '/assets/sliced/fx/vortex_fire.png',
    bg: '#0c0402',
    bgElevated: '#1a0804',
    surface: 'rgba(30, 10, 5, 0.92)',
    surfaceAlt: 'rgba(48, 16, 8, 0.86)',
    border: 'rgba(249, 115, 22, 0.45)',
    accent: '#ea580c',
    accentHover: '#f97316',
    accentSoft: 'rgba(249, 115, 22, 0.22)',
    accentText: '#fed7aa',
    textPrimary: '#fff7ed',
    textMuted: '#d6b4a3',
    glowColor: 'rgba(249, 115, 22, 0.36)',
    fogTintHex: 0x1c0703,
    moonTintHex: 0xfb923c,
    hemiSkyHex: 0x7c3418,
    particleHex: 0xfb923c,
    vignetteColor: 'rgba(154, 52, 18, 0.8)',
  },
  frozen_horror: {
    id: 'frozen_horror',
    number: '10',
    name: 'Frozen Horror',
    subtitle: 'Glacial blizzard frost, crystal cyan highlights, subzero dread',
    previewCard: '/assets/sliced/themes/theme_10.png',
    backdropArt: '/assets/images/menu_purnima_haveli_1796199111088.jpg',
    iconAsset: '/assets/sliced/fx/vortex_ice.png',
    bg: '#040914',
    bgElevated: '#081428',
    surface: 'rgba(10, 22, 46, 0.9)',
    surfaceAlt: 'rgba(16, 36, 72, 0.85)',
    border: 'rgba(103, 232, 249, 0.44)',
    accent: '#0891b2',
    accentHover: '#06b6d4',
    accentSoft: 'rgba(6, 182, 212, 0.22)',
    accentText: '#cffafe',
    textPrimary: '#ecfeff',
    textMuted: '#a6c6d4',
    glowColor: 'rgba(103, 232, 249, 0.34)',
    fogTintHex: 0x09162e,
    moonTintHex: 0xe0f2fe,
    hemiSkyHex: 0x5282b8,
    particleHex: 0xe0f2fe,
    vignetteColor: 'rgba(14, 65, 108, 0.78)',
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(HORROR_THEMES);

export function applyGlobalTheme(themeId: ThemeId, uiScale = 1): ThemeConfig {
  const theme = HORROR_THEMES[themeId] || HORROR_THEMES.blood_moon;
  const root = document.documentElement;
  root.style.setProperty('--theme-bg', theme.bg);
  root.style.setProperty('--theme-bg-elevated', theme.bgElevated);
  root.style.setProperty('--theme-surface', theme.surface);
  root.style.setProperty('--theme-surface-alt', theme.surfaceAlt);
  root.style.setProperty('--theme-border', theme.border);
  root.style.setProperty('--theme-accent', theme.accent);
  root.style.setProperty('--theme-accent-hover', theme.accentHover);
  root.style.setProperty('--theme-accent-soft', theme.accentSoft);
  root.style.setProperty('--theme-accent-text', theme.accentText);
  root.style.setProperty('--theme-text', theme.textPrimary);
  root.style.setProperty('--theme-text-muted', theme.textMuted);
  root.style.setProperty('--theme-glow', theme.glowColor);
  root.style.fontSize = `${Math.round(16 * Math.max(0.88, Math.min(1.15, uiScale)))}px`;

  document.body.style.backgroundColor = theme.bg;
  document.body.style.color = theme.textPrimary;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.bg);
  }
  return theme;
}
