// Dev server only (npm run dev): render the page into #root, in place of the prerendered markup.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { COPY } from "./i18n/translations";

export function renderDev() {
  const el = document.getElementById("root");
  if (!el || el.childElementCount) return;
  const lang = location.pathname.startsWith("/en") ? "en" : "tr";
  document.documentElement.lang = lang;
  document.title = COPY[lang].meta.title;
  const root = createRoot(el);
  flushSync(() => root.render(<App lang={lang} />));
}
