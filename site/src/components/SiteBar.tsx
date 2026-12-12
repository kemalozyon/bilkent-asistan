import type { Lang, SiteCopy } from "../i18n/translations";
import { BrandMark, Down, Ic, RELEASES_URL, REPO_URL, RollText } from "./bits";

/** 3-column sticky architectural header (brand left, frosted-glass nav centered, cyan-cobalt CTA right)
 *  plus Aeruk-style fixed left vertical 52x52 square glass utility rail cleanly positioned in column 1. */
/** base: "" on the home page; on a sub-page the home path ("/" or "/en/"), so "#kurulum" points home.
 *  altHref: the same page in the other language. current: marks the active sub-page link. */
export function SiteBar({
  copy,
  skip,
  lang,
  base = "",
  altHref,
  current,
}: {
  copy: SiteCopy["nav"];
  skip: string;
  lang: Lang;
  base?: string;
  altHref?: string;
  current?: "story";
}) {
  const alt = altHref ?? (lang === "tr" ? "/en/" : "/");
  const altLang = lang === "tr" ? "en" : "tr";
  const to = (href: string) => (href.startsWith("#") ? base + href : href);

  return (
    <>
      <a className="skip-link" href="#main">
        {skip}
      </a>

      <header className="site-header">
        <a className="brand" href={base || "#top"} aria-label="Bilkent Asistan">
          <BrandMark size={30} />
        </a>

        <button
          type="button"
          className="menu-toggle"
          data-menu-toggle
          aria-expanded="false"
          aria-controls="main-navigation"
          aria-label={copy.menuOpen}
        >
          <svg className="menu-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
          </svg>
        </button>

        <nav id="main-navigation" className="main-nav" aria-label={lang === "tr" ? "Ana gezinme" : "Main navigation"}>
          {copy.links.map(([label, href]) => (
            <a key={href} href={to(href)} data-nav-link={base ? undefined : href}>
              <RollText text={label} />
            </a>
          ))}
          <a href={copy.story[1]} aria-current={current === "story" ? "page" : undefined}>
            <RollText text={copy.story[0]} />
          </a>

          <div className="menu-socials">
            <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label={copy.railGithub}>
              <Ic name="github" size={20} className="ic--invert" />
            </a>
            <a href={RELEASES_URL} target="_blank" rel="noreferrer" aria-label={copy.railDownload}>
              <Down />
            </a>
            <a href={alt} hrefLang={altLang} aria-label={copy.langSwitchAria} data-lang-switch={altLang}>
              <span>{copy.langSwitch}</span>
            </a>
          </div>
        </nav>

        <a className="button button-blue header-cta" href={to("#kurulum")}>
          <RollText text={copy.download} />
        </a>
      </header>

      <aside className="social-rail" aria-label={lang === "tr" ? "Hızlı bağlantılar" : "Quick links"}>
        <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label={copy.railGithub} title="GitHub">
          <Ic name="github" size={20} className="ic--invert" />
        </a>
        <a href={RELEASES_URL} target="_blank" rel="noreferrer" aria-label={copy.railDownload} title={copy.railDownload}>
          <Down />
        </a>
        <a
          className="language-switch"
          href={alt}
          hrefLang={altLang}
          aria-label={copy.langSwitchAria}
          title={copy.langSwitchAria}
          data-lang-switch={altLang}
        >
          <span>{copy.langSwitch}</span>
        </a>
      </aside>
    </>
  );
}
