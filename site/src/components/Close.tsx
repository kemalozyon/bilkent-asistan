import type { Lang, SiteCopy } from "../i18n/translations";
import { ISSUES_URL, RELEASES_URL, REPO_URL } from "./bits";

const EXTERNAL: Record<string, string> = { repo: REPO_URL, releases: RELEASES_URL, issues: ISSUES_URL };

/** Act 9, resolve: the LAST element on the page, a short `pin` with a ground (the campus at sunrise on
 *  a slow parallax bed) and one-value cues that hold, so the last screen resolves instead of fading.
 *  The CTA repeats the bar's label word for word; the footer lives inside the stage so there is no
 *  dead tail after it. */
export function Close({ copy, lang }: { copy: SiteCopy["close"]; lang: Lang }) {
  return (
    <section id="indir" className="close" data-sc-act="pin" data-sc-span="1.6" data-sc-drift="#090b0e" aria-labelledby="close-h">
      <div data-sc-stage className="close__stage" data-sc-spotlight>
        <div className="close__bed" data-sc-parallax="-1.4" aria-hidden="true">
          <picture>
            <source media="(max-width: 860px)" srcSet="/media/09-close-m.jpg" />
            <img src="/media/09-close.jpg" alt="" width="1376" height="768" loading="lazy" />
          </picture>
        </div>
        <div className="scrim scrim--close" aria-hidden="true" />
        <div className="scrim scrim--band-m" aria-hidden="true" />

        <div className="close__inner">
          <h2 id="close-h" className="sc-display sc-display--xl" data-sc-cue="0.02 1 0.45 0" data-sc-kinetic="lines">{copy.h2}</h2>
          <p className="sc-lede" data-sc-cue="0.1 1 0.45 0">{copy.line}</p>
          <a className="cta" href="#kurulum" data-sc-cue="0.18 1 0.45 0" data-sc-rise="0" data-sc-magnet="0.22">{copy.button}</a>
        </div>

        <footer className="close__foot">
          <div className="close__brand">
            <a className="bar__mark" href="#top"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>Bilkent Asistan</a>
            <p>{copy.lede}</p>
            <a className="close__lang" href={lang === "tr" ? "/en/" : "/"} hrefLang={lang === "tr" ? "en" : "tr"} data-lang-switch={lang === "tr" ? "en" : "tr"}>{copy.langLink}</a>
          </div>
          <nav className="close__cols" aria-label={lang === "tr" ? "Alt menü" : "Footer"}>
            {copy.cols.map((col) => (
              <div key={col.h}>
                <p className="close__h">{col.h}</p>
                {col.links.map(([label, href]) => <a key={label} href={EXTERNAL[href] ?? href}>{label}</a>)}
              </div>
            ))}
          </nav>
          <p className="close__legal">© 2026 Bilkent Asistan. {copy.disclaimer}</p>
        </footer>
      </div>
    </section>
  );
}
