// Dev server only (npm run dev): render the page into #root, in place of the prerendered markup.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { COPY } from "./i18n/translations";

export function renderDev() {
  const el = document.getElementById("root");
  if (!el || el.childElementCount) return;
  const path = location.pathname;
  const lang = path.startsWith("/en") ? "en" : "tr";
  // Same routes as scripts/prerender.mjs: /hikaye/ and /en/story/ are the story page.
  const page = /^\/(hikaye|en\/story)\/?$/.test(path) ? "story" : "home";
  document.documentElement.lang = lang;
  document.title = page === "story" ? COPY[lang].storyPage.meta.title : COPY[lang].meta.title;
  const root = createRoot(el);
  flushSync(() => root.render(<App lang={lang} page={page} />));
}
