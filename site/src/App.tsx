import { COPY } from "./i18n/translations";
import type { Lang } from "./i18n/translations";
import { SiteBar } from "./components/SiteBar";
import { Hero } from "./components/Hero";
import { Tidy } from "./components/Tidy";
import { Academic, Changes, Notify } from "./components/Features";
import { Claude } from "./components/Claude";
import { Privacy } from "./components/Privacy";
import { Install, Students } from "./components/Install";
import { Close, Faq } from "./components/Close";

/*
  v4 (scrollcraft/builds/bilkent-asistan/BRIEF.md, "v4: the product page").
  Reference: Tirus (Awwwards Site of the Day, November 2026), the closest product to ours: a personal
  tool that turns scattered input into one sorted list and keeps the data on the device.
  grammar: editorial product page. A floating pill nav with a facts ribbon, a centred hero over the
  product on a framed photograph, then one idea per screen, flow only (no pins, no scrubs).
     1 hero       entrance once + two-plane parallax inside the frame
     2 tidy       the signature move: "Sort it" (src/client/tidy.ts)
     3 changes    split, real screen on a photograph
     4 notify     split flipped, notifications on a photograph
     5 academic   bento of four real screens
     6 claude     split, numbers count up, the approval prompt
     7 privacy    claim + checked facts
     8 students   full-frame photograph
     9 install    two plans
    10 faq        accordion
    11 close      promise + button, footer, the name set large
  Rendered to static HTML at build time (scripts/prerender.mjs); React never runs in the browser.
*/
export function App({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <>
      <SiteBar copy={c.nav} skip={c.skip} lang={lang} />
      <main id="main">
        <Hero copy={c.hero} />
        <Tidy copy={c.tidy} />
        <Changes copy={c.changes} />
        <Notify copy={c.notify} />
        <Academic copy={c.academic} />
        <Claude copy={c.claude} />
        <Privacy copy={c.privacy} />
        <Students copy={c.students} />
        <Install copy={c.install} />
        <Faq copy={c.faq} />
      </main>
      <Close copy={c.close} lang={lang} />
    </>
  );
}
