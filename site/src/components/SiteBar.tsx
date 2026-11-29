import type { Lang, SiteCopy } from "../i18n/translations";
import { Down, Mark, REPO_URL } from "./bits";

/** A floating pill: the mark, four anchors, the language and the one download button. Under it a slim
 *  ribbon that runs the product's plain facts on a loop (stops under reduced motion). */
export function SiteBar({ copy, skip, lang }: { copy: SiteCopy["nav"]; skip: string; lang: Lang }) {
  const run = [...copy.ribbon, ...copy.ribbon];
  return (
    <header className="bar">
      <a className="bar__skip" href="#main">{skip}</a>
      <div className="bar__pill">
        <a className="bar__brand" href="#top"><Mark />Bilkent Asistan</a>
        <nav className="bar__links" aria-label={lang === "tr" ? "Sayfa" : "Page"}>
          {copy.links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          <span className="bar__sep" aria-hidden="true" />
          <a href={REPO_URL}>GitHub</a>
        </nav>
        <div className="bar__end">
          <a className="bar__lang" href={lang === "tr" ? "/en/" : "/"} hrefLang={lang === "tr" ? "en" : "tr"} aria-label={copy.langSwitchAria} data-lang-switch={lang === "tr" ? "en" : "tr"}>{copy.langSwitch}</a>
          <a className="btn btn--ink btn--sm" href="#kurulum"><Down />{copy.download}</a>
        </div>
      </div>
      <div className="bar__ribbon" aria-hidden="true">
        <div className="bar__run">
          {run.map((t, i) => <span key={i}>{t}<Mark size={14} /></span>)}
        </div>
      </div>
    </header>
  );
}
