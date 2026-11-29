import type { Lang, SiteCopy } from "../i18n/translations";
import { Down, ISSUES_URL, Mark, RELEASES_URL, REPO_URL } from "./bits";

const EXTERNAL: Record<string, string> = { repo: REPO_URL, releases: RELEASES_URL, issues: ISSUES_URL };

/** Questions as a plain accordion, no script. */
export function Faq({ copy }: { copy: SiteCopy["faq"] }) {
  return (
    <section id="sss" className="section faq" aria-labelledby="faq-h">
      <div className="wrap faq__grid">
        <h2 id="faq-h" className="display display--lg" data-sc-in>{copy.h2}</h2>
        <div className="faq__list" data-sc-in data-sc-stagger="60">
          {copy.items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}<span className="faq__plus" aria-hidden="true" /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The close: the last promise and the one button, the footer, and the name set across the page. */
export function Close({ copy, lang }: { copy: SiteCopy["close"]; lang: Lang }) {
  return (
    <>
      <section id="indir" className="section close" aria-labelledby="close-h">
        <div className="wrap close__copy" data-sc-in data-sc-stagger="90">
          <h2 id="close-h" className="display display--xl">{copy.h2}</h2>
          <p className="lede">{copy.line}</p>
          <a className="btn btn--ink btn--lg" href="#kurulum" data-hero-download><Down /><span data-download-label>{copy.button}</span></a>
        </div>
      </section>
      <footer className="foot">
        <div className="wrap foot__grid">
          <div className="foot__brand">
            <a className="bar__brand" href="#top"><Mark />Bilkent Asistan</a>
            <p>{copy.disclaimer}</p>
          </div>
          <nav className="foot__cols" aria-label={lang === "tr" ? "Alt menü" : "Footer"}>
            {copy.cols.map((col) => (
              <div key={col.h}>
                <p className="foot__h">{col.h}</p>
                {col.links.map(([label, href]) => <a key={label} href={EXTERNAL[href] ?? href}>{label}</a>)}
              </div>
            ))}
            <div>
              <p className="foot__h">{lang === "tr" ? "Dil" : "Language"}</p>
              <a href={lang === "tr" ? "/en/" : "/"} hrefLang={lang === "tr" ? "en" : "tr"} data-lang-switch={lang === "tr" ? "en" : "tr"}>{copy.langLink}</a>
            </div>
          </nav>
        </div>
        <div className="wrap foot__legal"><span>© 2026 Bilkent Asistan</span></div>
        <p className="foot__word" aria-hidden="true">Bilkent Asistan</p>
      </footer>
    </>
  );
}
