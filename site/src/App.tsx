import { COPY } from "./i18n/translations";
import type { Lang } from "./i18n/translations";
import { SiteBar } from "./components/SiteBar";
import { Hero } from "./components/Hero";
import { ProjectStory } from "./components/ProjectStory";
import { DailyFeatures } from "./components/Features";
import { ApproachSync, Architecture } from "./components/Story";
import { Interfaces } from "./components/Claude";
import { Privacy } from "./components/Privacy";
import { Install } from "./components/Install";
import { Contact } from "./components/Contact";
import { Close } from "./components/Close";

/*
  v6 (site/scrollcraft/builds/bilkent-asistan/BRIEF.md & design-dna.json):
  Aeruk Architectural Obsidian + Blender 3D Chrome Monograph.
  12-column obsidian hairline grid (#000 / #010307, --line rgba(255,255,255,.048)),
  sweeping electric cyan (#17c1fe) to deep cobalt (#0c477f) light washes, strict 0px geometry,
  Satoshi Bold + Cormorant Garamond Italic display contrast, and interactive Blender 3D chrome B.
  Prerendered to static HTML per language at build time (scripts/prerender.mjs).
*/
export type Page = "home" | "story";

/** The other-language twin of each page, and each page's home path for "#…" links. */
export const PAGE_PATHS: Record<Page, Record<Lang, string>> = {
  home: { tr: "/", en: "/en/" },
  story: { tr: "/hikaye/", en: "/en/story/" },
};

export function App({ lang, page = "home" }: { lang: Lang; page?: Page }) {
  const c = COPY[lang];
  const other: Lang = lang === "tr" ? "en" : "tr";
  if (page === "story") {
    const home = PAGE_PATHS.home[lang];
    return (
      <div className="site-shell site-shell--story">
        <div className="site-grid" aria-hidden="true">
          {Array.from({ length: 13 }).map((_, i) => (
            <i key={i} />
          ))}
        </div>
        <SiteBar copy={c.nav} skip={c.skip} lang={lang} base={home} altHref={PAGE_PATHS.story[other]} current="story" />
        <main id="main">
          <ProjectStory copy={c.storyPage} lang={lang} home={home} />
        </main>
        <Close copy={c.close} lang={lang} base={home} altHref={PAGE_PATHS.story[other]} />
      </div>
    );
  }
  return (
    <div className="site-shell">
      <div className="site-grid" aria-hidden="true">
        {Array.from({ length: 13 }).map((_, i) => (
          <i key={i} />
        ))}
      </div>

      <SiteBar copy={c.nav} skip={c.skip} lang={lang} />

      <main id="main">
        <Hero copy={c.hero} agentPrompt={c.install.mcp.agentPrompt} />
        <DailyFeatures copy={c.showcase} />
        <Architecture copy={c.architecture} />
        <ApproachSync copy={c.approach} />
        <Interfaces copy={c.interfaces} />
        <Privacy copy={c.privacy} />
        <Install copy={c.install} faq={c.faq} />
        <Contact copy={c.contact} lang={lang} />
      </main>

      <Close copy={c.close} lang={lang} />
    </div>
  );
}
