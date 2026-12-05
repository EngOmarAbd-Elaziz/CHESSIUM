import { StudioThemePreset } from '@/types/studio';

export const BUILTIN_THEME_PRESETS: StudioThemePreset[] = [
  {
    id: 'warm-ivory',
    name: 'Warm Ivory Paper',
    isDark: false,
    colors: {
      paper: '#f4f1ea',
      surface: '#fffdf8',
      surfaceMuted: '#faf8f3',
      text: '#1c221e',
      textMuted: '#5a635d',
      border: '#e2dccf',
      accent: '#c59b43',
      secondary: '#355e4b',
      canvasDesk: '#e6e0d4',
    },
  },
  {
    id: 'midnight-charcoal',
    name: 'Midnight Charcoal',
    isDark: true,
    colors: {
      paper: '#121614',
      surface: '#1b211e',
      surfaceMuted: '#161b18',
      text: '#f3efe6',
      textMuted: '#aeb5af',
      border: '#2d3631',
      accent: '#d4af61',
      secondary: '#4b7d65',
      canvasDesk: '#0d100e',
    },
  },
  {
    id: 'royal-parchment',
    name: 'Royal Parchment',
    isDark: false,
    colors: {
      paper: '#efe7d6',
      surface: '#fbf6ea',
      surfaceMuted: '#f4ecdb',
      text: '#261e16',
      textMuted: '#695c4e',
      border: '#dccfb7',
      accent: '#b4832e',
      secondary: '#524032',
      canvasDesk: '#dfd5c0',
    },
  },
  {
    id: 'oxford-forest',
    name: 'Oxford Forest',
    isDark: true,
    colors: {
      paper: '#101a15',
      surface: '#17251e',
      surfaceMuted: '#131f19',
      text: '#eef3ef',
      textMuted: '#a2b5aa',
      border: '#263b30',
      accent: '#d9b566',
      secondary: '#4a8566',
      canvasDesk: '#0b120e',
    },
  },
  {
    id: 'obsidian-slate',
    name: 'Obsidian Slate',
    isDark: true,
    colors: {
      paper: '#14161a',
      surface: '#1d2026',
      surfaceMuted: '#181b20',
      text: '#eef0f4',
      textMuted: '#9ea6b3',
      border: '#2d323b',
      accent: '#d4af61',
      secondary: '#4f7a94',
      canvasDesk: '#0e1013',
    },
  },
];

export function applyThemeToDocument(preset: StudioThemePreset): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = preset.isDark ? 'dark' : 'light';
  const { colors } = preset;
  root.style.setProperty('--studio-paper', colors.paper);
  root.style.setProperty('--studio-surface', colors.surface);
  root.style.setProperty('--studio-surface-muted', colors.surfaceMuted);
  root.style.setProperty('--studio-charcoal', colors.text);
  root.style.setProperty('--studio-charcoal-soft', colors.textMuted);
  root.style.setProperty('--studio-border', colors.border);
  root.style.setProperty('--studio-gold', colors.accent);
  root.style.setProperty('--studio-green', colors.secondary);
  root.style.setProperty('--studio-canvas-desk', colors.canvasDesk);
}
