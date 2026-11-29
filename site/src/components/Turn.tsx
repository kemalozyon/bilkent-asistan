import type { SiteCopy } from "../i18n/translations";
import { Eyebrow, Window } from "./bits";

/** Act 3, the turn: `scrub`. The camera dollies in on the laptop until its screen's glow fills the
 *  frame, under the reader's hand; the next act (the fold) opens on that light. The poster is the
 *  encoded clip's own first frame; phones get the native 9:16 clip and its own poster. */
export function Turn({ copy }: { copy: SiteCopy["turn"] }) {
  return (
    <section id="okur" className="turn" data-sc-act="scrub" data-sc-span="2.4" data-sc-dwell="0.3" data-sc-drift="#0b0d10" aria-labelledby="turn-h">
      <div data-sc-stage>
        <picture>
          <source media="(max-width: 860px)" srcSet="/media/03-turn-m-poster.jpg" />
          <img className="sc-stage__poster" src="/media/03-turn-poster.jpg" alt="" width="1920" height="1080" loading="lazy" />
        </picture>
        <video data-sc-scrub data-sc-src="/media/03-turn.mp4" data-sc-src-mobile="/media/03-turn-m.mp4" muted playsInline preload="none" />
        <div className="scrim scrim--turn" aria-hidden="true" />
        <div className="scrim scrim--band-m" aria-hidden="true" />
        <div className="turn__screen" role="img" aria-label={copy.appAlt}>
          <Window title="Bilkent Asistan"><img src="/media/app-changes.jpg" alt="" width="1120" height="840" loading="lazy" /></Window>
        </div>
        <div className="sc-copy sc-copy--trail" data-sc-cue="0.06 0.62 0.3 0.3">
          <Eyebrow>{copy.label}</Eyebrow>
          <h2 id="turn-h" className="sc-display sc-display--lg" data-sc-cue="0.06 0.62 0.3 0" data-sc-kinetic="lines">{copy.h2}</h2>
          <p className="sc-lede">{copy.d}</p>
        </div>
      </div>
    </section>
  );
}
