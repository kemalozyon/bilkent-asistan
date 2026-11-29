// Build-time entry (vite build --ssr): the page as static HTML, one string per language.
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "./App";
import { COPY } from "./i18n/translations";
import type { Lang } from "./i18n/translations";

export function render(lang: Lang) {
  const m = COPY[lang].meta;
  return { html: renderToStaticMarkup(<App lang={lang} />), title: m.title, description: m.description, ogDescription: m.ogDescription };
}
