import type { SiteCopy } from "../i18n/translations";
import { Window } from "./bits";

/** Act 1, recognition: `pin` + `parallax` (hero-depth.md).
 *  Planes, back to front: the plate (window and desk), the laptop and mug (alpha cutout), the copy,
 *  the plant (alpha cutout, nearest the lens). The plate and the laptop share ONE translation
 *  (data-sc-parallax on their wrapper) so the laptop never slides on the desk; the laptop then scales a
 *  little more than the plate around its contact point (CSS on --sc-p). The plant moves at its own,
 *  faster rate: that overtaking is the depth. Second beat from p 0.44, holding to the end; the two
 *  never share the screen. Phones get one composed portrait
 *  frame instead of the planes (art-directed, not shrunk). */
export function Hero({ copy }: { copy: SiteCopy["hero"] }) {
  return (
    <section id="top" className="hero" data-sc-act="pin" data-sc-span="2.2" data-sc-drift="#090b0e" aria-labelledby="hero-h">
      <div data-sc-stage className="hero__stage">
        <div className="hero__world" data-sc-parallax="-0.9">
          <img className="hero__plate" src="/media/01-hero-plate.jpg" alt={copy.alt} width="1376" height="768" fetchPriority="high" />
          <span className="hero__contact" aria-hidden="true" />
          <img className="hero__subject" src="/media/01-hero-subject.png" alt="" width="1376" height="768" />
        </div>
        <img className="hero__phone" src="/media/01-hero-m.jpg" alt={copy.alt} width="768" height="1376" />
        <div className="scrim scrim--hero" aria-hidden="true" />
        <div className="scrim scrim--band-m" aria-hidden="true" />

        <div className="hero__app" data-sc-parallax="-1.5" role="img" aria-label={copy.appAlt}>
          <Window title={copy.appTitle} className="win--glass">
            <img src="/media/app-week.jpg" alt="" width="1120" height="840" fetchPriority="high" />
          </Window>
          <div className="toast">
            <span className="mark mark--sm"><i /><i /><i /><i /></span>
            <span className="toast__text"><b>{copy.toast.t}<time>{copy.toast.time}</time></b><span>{copy.toast.b}</span></span>
          </div>
        </div>

        <div className="sc-copy sc-copy--lead hero__copy" data-sc-cue="0 1 0 0.3">
          <h1 id="hero-h" className="sc-display sc-display--xl">{copy.h1}</h1>
          <p className="sc-lede">{copy.lead}</p>
          <div className="hero__ctas">
            <a className="cta" href="#kurulum" data-hero-download><span data-download-label>{copy.cta}</span></a>
            <a className="hero__alt" href="#kurulum" data-select-tab="tab-claude">{copy.claude}</a>
          </div>
          <p className="hero__proof">{copy.proof}</p>
        </div>

        <div className="hero__fore" data-sc-parallax="-2.2" aria-hidden="true">
          <img src="/media/01-hero-fore.png" alt="" width="1376" height="768" />
        </div>
      </div>
    </section>
  );
}
