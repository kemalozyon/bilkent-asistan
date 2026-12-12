import type { Lang, SiteCopy } from "../i18n/translations";
import { ArrowNE, Down, Ic, ISSUES_URL, RELEASES_URL, REPO_URL, RollText } from "./bits";

const EXTERNAL: Record<string, string> = { repo: REPO_URL, releases: RELEASES_URL, issues: ISSUES_URL };

/** Act 8 (#indir): Monumental editorial obsidian footer modeled on aerukart.com with bottom-left
 *  cyan-cobalt light wash, giant northeast arrow CTA, colossal italic Cormorant wordmark,
 *  and clean --content-inset padding so the fixed left utility rail never overlaps footer text. */
export function Close({ copy, lang, base = "", altHref }: { copy: SiteCopy["close"]; lang: Lang; base?: string; altHref?: string }) {
  const alt = altHref ?? (lang === "tr" ? "/en/" : "/");
  const to = (href: string) => (href.startsWith("#") ? base + href : href);
  const altLang = lang === "tr" ? "en" : "tr";

  return (
    <footer id="indir" className="footer section-pad" aria-labelledby="close-h">
      <div className="footer-invitation" data-reveal>
        <div>
          <h2 id="close-h">
            {copy.h2Line1}
            <br />
            <em>{copy.h2Em}</em>
          </h2>
          <p className="footer-description">{copy.line}</p>
          <div className="footer-actions">
            <a className="button button-blue" href={to("#kurulum")} data-hero-download>
              <Down />
              <span data-download-label>
                <RollText text={copy.button} />
              </span>
            </a>
            <a className="button" href={REPO_URL} target="_blank" rel="noreferrer">
              <Ic name="github" size={16} className="ic--invert" />
              <RollText text={copy.github} />
            </a>
          </div>
        </div>
        <a className="footer-big-arrow" href={to("#kurulum")} aria-label={copy.button} data-hero-download>
          <ArrowNE className="footer-arrow-svg" />
        </a>
      </div>

      <p className="footer-signature" aria-hidden="true">
        <span>{copy.signature}</span>
      </p>

      <div className="footer-bottom">
        <p className="footer-disclaimer">{copy.disclaimer}</p>
        <nav aria-label={lang === "tr" ? "Alt bağlantılar" : "Footer links"}>
          {copy.links.map(([label, href]) => (
            <a key={label} href={EXTERNAL[href] ?? to(href)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="footer-legal">
          <a href={alt} hrefLang={altLang} data-lang-switch={altLang}>
            {copy.langLink}
          </a>
        </div>
      </div>
    </footer>
  );
}
