import type { Lang, SiteCopy } from "../i18n/translations";
import type { SectionId } from "../hooks/useScrollState";
import { REPO_URL } from "../hooks/useLatestRelease";
import { GitHubIcon, MoonIcon, SunIcon } from "./Icons";

interface HeaderProps {
  copy: SiteCopy["nav"];
  lang: Lang;
  isDark: boolean;
  progress: number;
  activeSection: SectionId | null;
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

export function Header({
  copy,
  lang,
  isDark,
  progress,
  activeSection,
  onToggleLang,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="nav">
      <div className="wrap">
        <a className="brand" href="#">
          <img src="/icon.png" alt="" width={30} height={30} />
          <span>Bilkent Asistan</span>
        </a>
        <nav>
          <a
            href="#ozellikler"
            className={activeSection === "ozellikler" ? "active" : undefined}
          >
            {copy.features}
          </a>
          <a
            href="#gizlilik"
            className={activeSection === "gizlilik" ? "active" : undefined}
          >
            {copy.privacy}
          </a>
          <a
            href="#kurulum"
            className={activeSection === "kurulum" ? "active" : undefined}
          >
            {copy.install}
          </a>
          <a
            href="#sss"
            className={activeSection === "sss" ? "active" : undefined}
          >
            {copy.faq}
          </a>
        </nav>
        <div className="tools">
          <button
            className="chip"
            type="button"
            aria-label={copy.langAria}
            onClick={onToggleLang}
          >
            {lang === "en" ? "TR" : "EN"}
          </button>
          <button
            className="chip"
            type="button"
            aria-label={copy.themeAria}
            onClick={onToggleTheme}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
          <a className="chip" href={REPO_URL} aria-label="GitHub">
            <GitHubIcon />
          </a>
        </div>
      </div>
      <div
        className="scroll-bar"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
    </header>
  );
}
