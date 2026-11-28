import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

function readSavedTheme(): Theme | null {
  try {
    const val = localStorage.getItem("theme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function getSystemDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme | null>(readSavedTheme);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const isDark = theme ? theme === "dark" : systemDark;

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const currentlyDark = prev ? prev === "dark" : getSystemDark();
      return currentlyDark ? "light" : "dark";
    });
  }, []);

  return { theme, isDark, toggleTheme };
}
