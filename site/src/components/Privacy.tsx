import type { SiteCopy } from "../i18n/translations";
import { Eyebrow, Glyph, Ic } from "./bits";

/** Act 7, safety: `scrub` (the second and last clip on the page). A slow lateral slide along a closed
 *  laptop's edge: the data stays on this machine. The statement holds for the act; the three facts land
 *  together as one row along the foot of the frame (v3: taking turns made a long act out of three short
 *  lines) and hold to the end. */
export function Privacy({ copy }: { copy: SiteCopy["privacy"] }) {
  return (
    <section id="gizlilik" className="privacy" data-sc-act="scrub" data-sc-span="2.8" data-sc-dwell="0.25" data-sc-drift="#08090b" aria-labelledby="gizlilik-h">
      <div data-sc-stage>
        <picture>
          <source media="(max-width: 860px)" srcSet="/media/07-local-m-poster.jpg" />
          <img className="sc-stage__poster" src="/media/07-local-poster.jpg" alt="" width="1920" height="1080" loading="lazy" />
        </picture>
        <video data-sc-scrub data-sc-src="/media/07-local.mp4" data-sc-src-mobile="/media/07-local-m.mp4" muted playsInline preload="none" />
        <div className="scrim scrim--privacy" aria-hidden="true" />

        <div className="privacy__copy" data-sc-cue="0.02 1 0.12 0">
          <Eyebrow>{copy.label}</Eyebrow>
          <h2 id="gizlilik-h" className="sc-display sc-display--lg" data-sc-cue="0.02 1 0.12 0" data-sc-kinetic="lines">{copy.h2}</h2>
          <p className="sc-lede">{copy.lead}</p>
        </div>
        <div className="privacy__facts" data-sc-cue="0.22 1 0.18 0">
          {copy.facts.map((f, i) => (
            <div className="privacy__fact" key={f.t}>
              <h3><Glyph name={f.icon} size={18} />{f.t}</h3>
              <p className="sc-body">{f.d}</p>
              {i === 2 ? (
                <p className="privacy__models" aria-label={copy.providers}>
                  {["ollama", "claude", "openai", "gemini", "openrouter"].map((n, k) => (
                    <span className="privacy__model" key={n} style={{ ["--m" as string]: k }}><Ic name={n} size={20} /></span>
                  ))}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
