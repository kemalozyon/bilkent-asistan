import type { SiteCopy } from "../i18n/translations";
import { BRIEF_ORDER, runFold } from "../lib/fold";
import { Eyebrow, Glyph, Ground, Ic } from "./bits";

/** Act 4, the peak and the signature move ("the fold"): a live surface whose scroll progress IS the
 *  sync. Prerendered finished (every record read and marked, the brief complete), so phones, reduced
 *  motion and no-JS read the whole thing. On a wide screen src/client/fold.ts makes it the page's
 *  longest pinned act (span 4.2) before the engine mounts, and drives it from --sc-p: read, compare,
 *  then a packet carries each row that matters into its line of the brief. Its ground (the panel and
 *  every source row) is there from the first frame, so the stage is never empty before the pin. */
export function Fold({ copy }: { copy: SiteCopy["fold"] }) {
  const result = runFold(copy.sources, copy.cancelled);
  const bySection = BRIEF_ORDER.map((s) => ({ s, lines: result.brief.filter((l) => l.section === s) })).filter((g) => g.lines.length);
  const travels = new Set(result.brief.map((l) => l.from));
  const icon = { moodle: <Ic name="moodle" size={18} />, stars: <Glyph name="graduation-cap" size={16} />, mail: <Glyph name="mail" size={16} /> };

  return (
    <section id="nasil" className="fold" aria-labelledby="nasil-h" data-fold>
      <div className="fold__stage">
        <Ground src="/media/03-turn-poster.jpg" />
        <div className="sc-wrap fold__wrap">
          <div className="fold__head" data-sc-in data-sc-stagger="90">
            <Eyebrow>{copy.label}</Eyebrow>
            <h2 id="nasil-h" className="sc-display sc-display--md">{copy.h2}</h2>
            <p className="sc-body">{copy.lead}</p>
          </div>

          <div className="fold__surface" role="img" aria-label={copy.surfaceLabel}>
            <ol className="fold__steps" data-sc-in data-sc-stagger="90">
              {copy.steps.map((s, i) => (
                <li key={s.t} data-fold-step={i}>
                  <span className="fold__n">{i + 1}</span>
                  <b>{s.t}</b>
                  <span>{s.d}</span>
                </li>
              ))}
            </ol>
            <div className="fold__status">
              <span className="fold__live"><i />{copy.status.sync}</span>
              <span><b data-fold-count="read">{result.counts.read}</b> {copy.status.read}</span>
              <span><b data-fold-count="changes">{result.counts.changes}</b> {copy.status.changes}</span>
              <span><b data-fold-count="filtered">{result.counts.filtered}</b> {copy.status.filtered}</span>
              <span className="fold__sample">{copy.status.sample}</span>
            </div>
            <div className="fold__body" data-sc-in data-sc-stagger="80">
              {copy.sources.map((src) => (
                <div className="fold__src" key={src.key}>
                  <div className="fold__src-head">
                    {icon[src.key]}
                    <b>{src.name}</b>
                    <span>{src.how}</span>
                  </div>
                  <ul>
                    {result.records.filter((r) => r.source === src.key).map((r) => (
                      <li className={r.mark === "same" && !travels.has(r.id) ? "fold__rec is-quiet" : "fold__rec"} key={r.id} data-rec={r.id} data-mark={r.mark}>
                        <span className="fold__rec-t">{r.title}</span>
                        <span className="fold__mark">{copy.marks[r.mark]}</span>
                        <span className="fold__rec-v">
                          {r.prev !== undefined && r.prev !== r.now && r.type !== "mail" ? <s>{r.prev}</s> : null}
                          {r.now}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="fold__brief">
                <div className="fold__brief-head">
                  <Glyph name="bell-ring" size={16} />
                  <b>{copy.briefTitle}</b>
                  <span className="fold__brief-n"><b>{result.counts.lines}</b> {copy.status.lines}</span>
                </div>
                {bySection.map((g) => (
                  <div className="fold__bsec" key={g.s} data-bsec>
                    <p className="fold__bsec-label">{copy.briefSections[g.s]}</p>
                    <ul>
                      {g.lines.map((l) => (
                        <li className="fold__line" key={l.from + l.section} data-from={l.from}>
                          {l.sign ? <span className={l.sign === "+" ? "fold__sign is-new" : "fold__sign is-moved"}>{l.sign}</span> : null}
                          <span className="fold__line-t">{l.text}</span>
                          {l.flag ? <em>{l.flag}</em> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
