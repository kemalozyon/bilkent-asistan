import type { Lang, SiteCopy } from "../i18n/translations";

/** Filmic grammar: a fixed minimal bar, the mark and ONE call to action, the same label everywhere.
 *  The language switch is the only other control. The progress hairline is the engine's. */
export function SiteBar({ copy, skip, lang }: { copy: SiteCopy["nav"]; skip: string; lang: Lang }) {
  return (
    <>
      <span data-sc-progress />
      <div className="sc-grain" aria-hidden="true" />
      <header className="bar">
        <a className="bar__skip" href="#main">{skip}</a>
        <a className="bar__mark" href="#top">
          <span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>
          Bilkent Asistan
        </a>
        <nav className="bar__end" aria-label={lang === "tr" ? "Site" : "Site"}>
          <a className="bar__lang" href={lang === "tr" ? "/en/" : "/"} hrefLang={lang === "tr" ? "en" : "tr"} aria-label={copy.langSwitchAria} data-lang-switch={lang === "tr" ? "en" : "tr"}>
            {copy.langSwitch}
          </a>
          <a className="cta cta--sm" href="#kurulum">{copy.download}</a>
        </nav>
      </header>
    </>
  );
}
