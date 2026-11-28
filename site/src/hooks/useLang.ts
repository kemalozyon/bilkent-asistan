import { useCallback, useEffect, useState } from "react";
import type { Lang } from "../i18n/translations";

function getStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function getInitialLang(): Lang {
  const saved = getStorage("lang");
  if (saved === "tr" || saved === "en") return saved;
  const browserLang = (typeof navigator !== "undefined" ? navigator.language : "") || "";
  return browserLang.toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function useLang() {
  const [lang, setLangState] = useState<Lang>(getInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    setStorage("lang", lang);
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === "en" ? "tr" : "en"));
  }, []);

  return { lang, toggleLang };
}
