import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark' | 'black' | 'system';
export type EffectiveMode = 'light' | 'dark' | 'black';

export interface ThemeSnapshot {
  mode: ThemeMode;
  accent: string;
  effective: EffectiveMode;
}

const STORAGE_KEY = 'vigia_theme_v1';
export const DEFAULT_ACCENT = '#2563EB';

export const ACCENT_PRESETS = [
  { id: 'azul', label: 'Azul corporativo', hex: '#2563EB' },
  { id: 'esmeralda', label: 'Esmeralda', hex: '#059669' },
  { id: 'indigo', label: 'Índigo / Violeta', hex: '#6366F1' },
  { id: 'ambar', label: 'Ámbar', hex: '#D97706' },
  { id: 'grafito', label: 'Grafito', hex: '#475569' },
];

/** Color de la barra del navegador / PWA según el modo efectivo */
const META_THEME_COLOR: Record<EffectiveMode, string> = {
  light: '#FFFFFF',
  dark: '#1E293B',
  black: '#111111',
};

function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** Devuelve blanco o texto oscuro según cuál tenga mejor contraste sobre el acento */
export function getContrastColor(hex: string): string {
  const L = luminance(hex);
  const vsWhite = 1.05 / (L + 0.05);
  const vsDark = (L + 0.05) / (luminance('#0F172A') + 0.05);
  return vsWhite >= vsDark ? '#FFFFFF' : '#0F172A';
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveEffective(mode: ThemeMode): EffectiveMode {
  if (mode === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return mode;
}

function load(): { mode: ThemeMode; accent: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const mode: ThemeMode = ['light', 'dark', 'black', 'system'].includes(p.mode) ? p.mode : 'light';
      return { mode, accent: isHex(p.accent) ? p.accent : DEFAULT_ACCENT };
    }
  } catch {
    // ignorar
  }
  return { mode: 'light', accent: DEFAULT_ACCENT };
}

function apply(s: ThemeSnapshot): void {
  const root = document.documentElement;
  root.classList.toggle('dark', s.effective !== 'light');
  root.dataset.theme = s.effective;
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--accent-contrast', getContrastColor(s.accent));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META_THEME_COLOR[s.effective]);
}

function persist(s: ThemeSnapshot): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: s.mode, accent: s.accent, contrast: getContrastColor(s.accent) }),
    );
  } catch {
    // ignorar cuota
  }
}

const listeners = new Set<() => void>();
const initial = load();
let snapshot: ThemeSnapshot = {
  ...initial,
  effective: resolveEffective(initial.mode),
};
if (typeof window !== 'undefined') {
  apply(snapshot);
  // Reacciona si cambia el tema del sistema operativo (solo en modo "Sistema")
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (snapshot.mode !== 'system') return;
    set({ mode: 'system' }, false);
  });
}

function set(patch: Partial<Pick<ThemeSnapshot, 'mode' | 'accent'>>, save = true): void {
  const mode = patch.mode ?? snapshot.mode;
  const accent = patch.accent ?? snapshot.accent;
  snapshot = { mode, accent, effective: resolveEffective(mode) };
  apply(snapshot);
  if (save) persist(snapshot);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => snapshot);
  return {
    theme,
    setMode: (mode: ThemeMode) => set({ mode }),
    setAccent: (accent: string) => {
      if (isHex(accent)) set({ accent: accent.toUpperCase() });
    },
    reset: () => set({ mode: 'light', accent: DEFAULT_ACCENT }),
    /** Alterna rápido entre Claro y Oscuro según lo que se ve ahora */
    toggleQuick: () => set({ mode: snapshot.effective === 'light' ? 'dark' : 'light' }),
  };
}
