import type { SiteCopy } from "../i18n/translations";
import { ArrowNE, Glyph, RollText, SourceIcon } from "./bits";

/** Act 3 (#amac): Aeruk-inspired 3/7 editorial manifesto explaining the local zero-server pipeline. */
export function Architecture({ copy }: { copy: SiteCopy["architecture"] }) {
  return (
    <section id="amac" className="about section-pad" aria-labelledby="arch-h">
      <p className="eyebrow">{copy.eyebrow}</p>
      <div className="about-body">
        <h2 id="arch-h">
          {copy.h2Line1}
          <br />
          <em>{copy.h2Em}</em>
        </h2>
        <p>{copy.lede}</p>

        <div className="arch-ledger">
          {copy.cols.map((col) => (
            <article className="arch-item" key={col.title}>
              <h3>{col.title}</h3>
              <p>{col.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Act 4 (#nasil): Aeruk's signature `.expertise` 10-column interactive switcher with right-side cyan-cobalt
 *  radial glow: clicking 01 / 02 / 03 transitions the live sync reconciliation workbench on the left. */
export function ApproachSync({ copy }: { copy: SiteCopy["approach"] }) {
  return (
    <section
      id="nasil"
      className="expertise section-pad"
      aria-labelledby="approach-h"
      data-approach-root
      data-phase="3"
    >
      <div className="expertise-glow" aria-hidden="true" />

      <p className="eyebrow">{copy.eyebrow}</p>

      <h2 id="approach-h" className="approach-title">
        {copy.h2Line1}
        <br />
        <em>{copy.h2Em}</em>
      </h2>

      <div className="expertise-content">
        <div className="expertise-intro">
          <p>{copy.intro}</p>

          {/* Left 5 columns: Live Sync Reconciliation Stage */}
          <div className="expertise-preview sync-stage-box" data-sync-stage data-phase="3" data-reveal>
            <div className="sync-stage-bar">
              <span className="sync-dot" aria-hidden="true" />
              <span className="sync-stage-title sync-stage-title--1">{copy.stageHeader[0]}</span>
              <span className="sync-stage-title sync-stage-title--2">{copy.stageHeader[1]}</span>
              <span className="sync-stage-title sync-stage-title--3">{copy.stageHeader[2]}</span>
              <span className="sync-stage-tag">data.db</span>
            </div>

            {/* Phase 1 & 2 View: 6 incoming records from Moodle, STARS, Mail with filter/cross-check states */}
            <ul className="sync-signals" aria-label={copy.stageHeader[0]}>
              {copy.signals.map((s) => (
                <li key={s.id} className={`sync-sig sync-sig--${s.kind}`}>
                  <div className="sync-sig-top">
                    <span className="sync-sig-from">
                      <SourceIcon src={s.src} size={14} />
                      {s.from}
                    </span>
                    <span className={`sync-sig-rule sync-sig-rule--${s.kind}`}>{s.rule}</span>
                  </div>
                  <p className="sync-sig-raw">{s.raw}</p>
                </li>
              ))}
            </ul>

            {/* Phase 3 View: Reconciled 4 Today rows + 08:30 deterministic morning brief */}
            <div className="sync-result">
              <ul className="sync-out-rows">
                {copy.rows.map((r) => (
                  <li key={r.id} className={`sync-out-row${r.struck ? " is-struck" : ""}`}>
                    <span className="sync-out-when">{r.when}</span>
                    <span className={`sync-tag sync-tag--${r.tone}`}>{r.tag}</span>
                    <b className="sync-out-title">{r.title}</b>
                    <span className="sync-out-proof">{r.proof}</span>
                  </li>
                ))}
              </ul>
              <div className="sync-brief">
                <div className="sync-brief-head">
                  <Glyph name="bell-ring" size={14} />
                  <b>{copy.briefTitle}</b>
                </div>
                <p>{copy.briefBody}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 columns: Aeruk's Numbered Hairline Tablist (01 / 02 / 03) */}
        <div className="expertise-list" data-reveal>
          <div role="tablist" aria-label={copy.eyebrow}>
            {copy.tabs.map((tab, idx) => (
              <button
                key={tab.num}
                type="button"
                role="tab"
                id={`sync-tab-${idx}`}
                aria-selected={idx === 2}
                aria-controls={`sync-panel-${idx}`}
                tabIndex={idx === 2 ? 0 : -1}
              >
                <span className="expertise-number">{tab.num}</span>
                <span>
                  {tab.labelPre} <em>{tab.labelEm}</em>
                </span>
              </button>
            ))}
          </div>

          {copy.tabs.map((tab, idx) => (
            <div
              key={tab.num}
              role="tabpanel"
              id={`sync-panel-${idx}`}
              aria-labelledby={`sync-tab-${idx}`}
              hidden={idx !== 2}
            >
              <p>{tab.desc}</p>
            </div>
          ))}

          <a className="button button-blue expertise-more" href="#arayuzler">
            <RollText text={copy.cta} />
            <ArrowNE />
          </a>
        </div>
      </div>
    </section>
  );
}
