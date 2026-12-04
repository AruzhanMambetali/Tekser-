import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Mode = 'light' | 'dark';
export type Accent = 'blue' | 'red';
type Ctx = { mode: Mode; accent: Accent; setMode: (m: Mode) => void; setAccent: (a: Accent) => void };
const ThemeCtx = createContext<Ctx>(null!);

const read = <T extends string>(k: string, fallback: T): T => {
  try { return (localStorage.getItem(k) as T) || fallback; } catch { return fallback; }
};

/** Each user picks light/dark mode and blue/red accent; the choice is saved in the browser. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const [mode, setMode] = useState<Mode>(() => read('theme.mode', prefersDark ? 'dark' : 'light'));
  const [accent, setAccent] = useState<Accent>(() => read('theme.accent', 'blue'));
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.accent = accent;
    try { localStorage.setItem('theme.mode', mode); localStorage.setItem('theme.accent', accent); } catch { /* private mode */ }
  }, [mode, accent]);
  return <ThemeCtx.Provider value={{ mode, accent, setMode, setAccent }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
