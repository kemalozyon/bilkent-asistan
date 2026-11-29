import type { SiteCopy } from "../i18n/translations";
import { Eyebrow } from "./bits";

/** Act 2, tension: `pin` + `reveal`. Three full-bleed frames, each one wiped over the last (a change of
 *  state, edge to edge), while three copy windows take turns: each leaves before the next arrives (they share one spot,
 *  so any overlap is text over text), and each holds for ~3/4 of a viewport of scroll. The first frame is
 *  the ground that is already there (no empty stage before the pin), the last cue ends at 1. The
 *  later headings carry their own kinetic cue on the same window (entry only, rOut 0: the block's own
 *  cue fades them out), so their lines rise as they cross. */
export function Problem({ copy }: { copy: SiteCopy["problem"] }) {
  const [a, b, c] = copy.items;
  return (
    <section id="sorun" className="problem" data-sc-act="pin" data-sc-span="3.2" data-sc-drift="#08090b" aria-label={a.t}>
      <div data-sc-stage className="problem__stage">
        <img className="problem__img" src="/media/02-moodle.jpg" alt={a.alt} width="1376" height="768" loading="lazy" />
        <img className="problem__img" src="/media/02-stars.jpg" alt={b.alt} width="1376" height="768" loading="lazy" data-sc-reveal="up" data-sc-reveal-at="0.3 0.4" />
        <img className="problem__img" src="/media/02-mail.jpg" alt={c.alt} width="1376" height="768" loading="lazy" data-sc-reveal="left" data-sc-reveal-at="0.64 0.74" />
        <div className="sc-scrim sc-scrim--lead" aria-hidden="true" />
        <div className="scrim scrim--band-m" aria-hidden="true" />

        <div className="sc-copy sc-copy--lead" data-sc-cue="0 0.33 0 0.22">
          <Eyebrow>{copy.label}</Eyebrow>
          <h2 className="sc-display sc-display--lg">{a.t}</h2>
          <p className="sc-lede">{a.d}</p>
        </div>
        <div className="sc-copy sc-copy--lead" data-sc-cue="0.33 0.67 0.2 0.2">
          <h2 className="sc-display sc-display--lg" data-sc-cue="0.33 0.67 0.2 0" data-sc-kinetic="lines">{b.t}</h2>
          <p className="sc-lede">{b.d}</p>
        </div>
        <div className="sc-copy sc-copy--lead" data-sc-cue="0.67 1 0.2 0">
          <h2 className="sc-display sc-display--lg" data-sc-cue="0.67 1 0.2 0" data-sc-kinetic="lines">{c.t}</h2>
          <p className="sc-lede">{c.d}</p>
        </div>
      </div>
    </section>
  );
}
