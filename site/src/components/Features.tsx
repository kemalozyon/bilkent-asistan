import type { SiteCopy } from "../i18n/translations";
import { ArrowNE, Glyph, RollText } from "./bits";

/** Act 2 (#ozellikler): Compact, kinetic dark-mode 6-screen showcase deck.
 *  Groups all 6 real Bilkent Asistan desktop views inside one architectural obsidian viewport
 *  with directional clip-path curtain wipes, an electric-cyan edge sweep, a 6-thumbnail filmstrip dock,
 *  and a synchronized hairline accordion index, followed by the compact Mail & FTS5 Search ledger. */
export function DailyFeatures({ copy }: { copy: SiteCopy["showcase"] }) {
  const items = copy.items;
  const mail = copy.mailCard;
  const search = copy.searchCard;

  return (
    <section
      id="ozellikler"
      className="projects section-pad"
      aria-labelledby="showcase-h"
      data-showcase-root
      data-active="0"
      data-dir="next"
    >
      <div className="section-heading">
        <h2 id="showcase-h">
          {copy.h2Line1}
          <br />
          <em>{copy.h2Em}</em>
        </h2>
        <div className="project-heading-actions">
          <a className="button button-blue" href="#kurulum">
            <RollText text={copy.cta} />
            <ArrowNE />
          </a>
        </div>
      </div>

      {/* Unified Kinetic 6-Screen Showcase Deck */}
      <div className="showcase-deck">
        {/* Left 7 columns: Animated layered viewport + 6-thumbnail filmstrip */}
        <div className="showcase-main">
          <div className="showcase-stage" data-showcase-stage>
            <div className="showcase-ambient" aria-hidden="true" />
            <div className="showcase-frame">
              {items.map((item, idx) => (
                <figure
                  key={item.id}
                  className={`showcase-slide${idx === 0 ? " is-active" : ""}`}
                  data-sc-slide={idx}
                  data-sc-title={item.title}
                >
                  <img
                    src={item.img}
                    alt={item.alt}
                    width="2360"
                    height="1520"
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                  <ul className="project-tags" aria-hidden="true">
                    {item.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </figure>
              ))}
              <div className="showcase-sweep" data-sc-sweep aria-hidden="true" />
            </div>

            {/* Compact bottom stage control bar */}
            <div className="showcase-bar">
              <span className="showcase-counter" data-sc-caption>
                {items[0].title}
              </span>
              <div className="showcase-arrows">
                <button
                  type="button"
                  className="showcase-arrow-btn"
                  data-sc-prev
                  aria-label="Previous"
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M10 3.5 5.5 8 10 12.5" strokeLinecap="square" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="showcase-arrow-btn"
                  data-sc-next
                  aria-label="Next"
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="square" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* 6-Thumbnail Dark UI Filmstrip Dock */}
          <div className="showcase-thumbs" role="group" aria-label={copy.h2Line1}>
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`showcase-thumb${idx === 0 ? " is-active" : ""}`}
                data-sc-thumb={idx}
                aria-pressed={idx === 0}
              >
                <span className="showcase-thumb-img">
                  <img
                    src={item.img}
                    alt=""
                    width="394"
                    height="254"
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="showcase-thumb-label">{item.title.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right 3 columns: Interactive hairline module accordion index */}
        <div className="showcase-rail" role="tablist" aria-label={copy.h2Line1}>
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`showcase-row${idx === 0 ? " is-active" : ""}`}
              data-sc-row={idx}
            >
              <button
                type="button"
                role="tab"
                id={`mod-tab-${item.id}`}
                aria-selected={idx === 0}
                aria-controls={`mod-panel-${item.id}`}
                tabIndex={idx === 0 ? 0 : -1}
                data-sc-tab={idx}
              >
                <span className="showcase-row-title">{item.title}</span>
                <span className="showcase-row-indicator" aria-hidden="true" />
              </button>
              <div
                className="showcase-row-panel"
                id={`mod-panel-${item.id}`}
                role="tabpanel"
                aria-labelledby={`mod-tab-${item.id}`}
              >
                <div className="showcase-row-inner">
                  <p>{item.summary}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hairline 2-column technical workbench: Read-Only IMAP Mail & SQLite FTS5 Search */}
      <div className="utility-pair">
        <article className="utility-panel">
          <span className="utility-tag">{mail.tag}</span>
          <h3>{mail.title}</h3>
          <p className="utility-body">{mail.body}</p>
          <ul className="utility-rows">
            {mail.rows.map((r) => (
              <li key={r.subj}>
                <div className="utility-rows-top">
                  <b>{r.from}</b>
                  <span className="u-pill">{r.course}</span>
                  <span className="u-pill u-pill--cyan">{r.badge}</span>
                  <time>{r.date}</time>
                </div>
                <p>{r.subj}</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="utility-panel">
          <span className="utility-tag">{search.tag}</span>
          <h3>{search.title}</h3>
          <p className="utility-body">{search.body}</p>
          <div className="utility-cmd">
            <Glyph name="terminal" size={14} />
            <code>{search.cmd}</code>
          </div>
          <ul className="utility-rows">
            {search.hits.map((h) => (
              <li key={h.title}>
                <div className="utility-rows-top">
                  <span className="u-pill u-pill--cyan">{h.kind}</span>
                  <span className="u-pill">{h.course}</span>
                </div>
                <p>{h.title}</p>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
