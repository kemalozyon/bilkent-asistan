// Build-time entry (vite build --ssr): the page as static HTML, one string per language.
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "./App";
import type { Page } from "./App";
import { COPY } from "./i18n/translations";
import type { Lang } from "./i18n/translations";

export function render(lang: Lang, page: Page = "home") {
  const m = page === "story" ? COPY[lang].storyPage.meta : COPY[lang].meta;
  return { html: renderToStaticMarkup(<App lang={lang} page={page} />), title: m.title, description: m.description, ogDescription: m.ogDescription };
}
