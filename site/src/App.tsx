import { COPY } from "./i18n/translations";
import type { Lang } from "./i18n/translations";
import { SiteBar } from "./components/SiteBar";
import { Hero } from "./components/Hero";
import { Problem } from "./components/Problem";
import { Turn } from "./components/Turn";
import { Fold } from "./components/Fold";
import { Ways } from "./components/Ways";
import { Claude } from "./components/Claude";
import { Privacy } from "./components/Privacy";
import { Install } from "./components/Install";
import { Close } from "./components/Close";

/*
  scroll-craft build "bilkent-asistan" v2 (scrollcraft/builds/bilkent-asistan/BRIEF.md)
  grammar: filmic one-shot (chaptered acts, a fixed minimal bar, one CTA label)
  score:   1 hero      pin + parallax (3 planes)      span 3.0
           2 problem   pin + reveal (3 wipes)          span 4.4
           3 turn      scrub (03-turn.mp4)             span 2.8
           4 fold      pin, bespoke --sc-p (the peak)   span 4.2 (wide screens)
           5 ways      pan                             span 3.4 (5 on phones)
           6 claude    flow + in + count
           7 privacy   scrub (07-local.mp4)            span 4.4
           8 install   flow + in
           9 close     pin + parallax, holds            span 1.9
  The page is rendered to static HTML at build time (scripts/prerender.mjs), once per language; the
  engine (public/scrollcraft) then reads its data-sc-* attributes. React never runs in the browser.
*/
export function App({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <>
      <SiteBar copy={c.nav} skip={c.skip} lang={lang} />
      <main id="main">
        <Hero copy={c.hero} />
        <Problem copy={c.problem} />
        <Turn copy={c.turn} />
        <Fold copy={c.fold} />
        <Ways copy={c.surfaces} />
        <Claude copy={c.claude} />
        <Privacy copy={c.privacy} />
        <Install copy={c.install} faq={c.faq} />
        <Close copy={c.close} lang={lang} />
      </main>
    </>
  );
}
