import type { ReactNode } from "react";
import type { Note, SiteCopy } from "../i18n/translations";
import { Glyph, Ic, Stage } from "./bits";

const SRC_ICON: Record<Note["src"], ReactNode> = {
  moodle: <Ic name="moodle" size={16} />,
  stars: <Glyph name="graduation-cap" size={15} />,
  mail: <Glyph name="mail" size={15} />,
};

/** "[x]" in a note's text marks the part the assistant reads out of it. */
function marked(text: string, to: string) {
  return text.split(/(\[[^\]]+\])/).map((part, i) =>
    part.startsWith("[") ? <mark key={i} data-to={to}>{part.slice(1, -1)}</mark> : <span key={i}>{part}</span>,
  );
}

/** The signature move ("sort it"): four notes as Moodle, STARS and mail leave them, scattered on the
 *  desk; press Sort (or let it play once when it comes into view) and each note lights the part that
 *  matters while its row drops into the day's list in time order, in the same colour. Prerendered
 *  sorted, so no-JS and reduced motion read the finished list; src/client/tidy.ts plays it. */
export function Tidy({ copy }: { copy: SiteCopy["tidy"] }) {
  return (
    <section id="nasil" className="section tidy" aria-labelledby="tidy-h" data-tidy data-state="sorted">
      <div className="wrap">
        <div className="head" data-sc-in data-sc-stagger="90">
          <h2 id="tidy-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
        </div>
        <div className="tidy__grid" role="img" aria-label={copy.label}>
          <Stage src="/media/02-mail.jpg" pos="50% 40%" className="tidy__desk">
            <span className="chip chip--glass">{copy.left}</span>
            <div className="tidy__notes" aria-hidden="true">
              {copy.notes.map((n, i) => (
                <div className={`note note--${i}`} key={n.to} data-to={n.to}>
                  <p className="note__from">{SRC_ICON[n.src]}{n.from}</p>
                  <p className="note__text">{marked(n.text, n.to)}</p>
                </div>
              ))}
            </div>
            <button className="btn btn--glass tidy__run" type="button" data-tidy-run data-again={copy.again} hidden>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M3 8h7M3 12h4" /></svg>
              <span>{copy.run}</span>
            </button>
          </Stage>
          <Stage tint className="tidy__list">
            <span className="chip">{copy.right}</span>
            <div className="day" aria-hidden="true">
              <p className="day__h">{copy.today}</p>
              <ul>
                {copy.rows.map((r) => (
                  <li key={r.id} className="day__row" data-row={r.id}>
                    <span className="day__when">{r.when}</span>
                    <span className={`tag tag--${r.id}`}>{r.tag}</span>
                    <b>{r.title}</b>
                    <span className="day__meta">{r.meta}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Stage>
        </div>
      </div>
    </section>
  );
}
