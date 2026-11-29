import type { SiteCopy } from "../i18n/translations";
import { Check, Stage, Toast, Window } from "./bits";

/** Changes: copy on the left, the real Changes screen on a photograph on the right. */
export function Changes({ copy }: { copy: SiteCopy["changes"] }) {
  return (
    <section id="degisiklikler" className="section split" aria-labelledby="changes-h" data-sc-act="flow">
      <div className="wrap split__grid">
        <div className="split__copy" data-sc-in data-sc-stagger="90">
          <h2 id="changes-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
          <ul className="points">
            {copy.points.map((p) => (
              <li key={p.t}><span className="points__ic"><Check /></span><b>{p.t}</b><span>{p.d}</span></li>
            ))}
          </ul>
        </div>
        <Stage src="/media/02-moodle.jpg" pos="70% 50%" className="split__stage">
          <div className="split__win" data-sc-parallax="-0.05">
            <Window title={copy.appTitle} src="/media/ui-changes.jpg" alt={copy.appAlt} />
          </div>
        </Stage>
      </div>
    </section>
  );
}

/** Notifications: three of them stacked on the phone-and-desk photograph, copy on the right. */
export function Notify({ copy }: { copy: SiteCopy["notify"] }) {
  return (
    <section id="bildirim" className="section split split--flip" aria-labelledby="notify-h" data-sc-act="flow">
      <div className="wrap split__grid">
        <div className="split__copy" data-sc-in data-sc-stagger="90">
          <h2 id="notify-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
        </div>
        <Stage src="/media/02-stars.jpg" pos="40% 60%" className="split__stage notify__stage" label={copy.label}>
          <div className="notify__stack" data-sc-in data-sc-stagger="140">
            {copy.items.map((t) => <Toast key={t.b} {...t} />)}
          </div>
        </Stage>
      </div>
    </section>
  );
}

/** Grades, attendance, exams, GPA: four cards, each a real screen cropped to its content. */
export function Academic({ copy }: { copy: SiteCopy["academic"] }) {
  return (
    <section id="notlar" className="section academic" aria-labelledby="academic-h">
      <div className="wrap">
        <div className="head head--center" data-sc-in data-sc-stagger="90">
          <h2 id="academic-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
        </div>
        <div className="bento" data-sc-in data-sc-stagger="90">
          {copy.cards.map((c) => (
            <article className={`card card--${c.id}`} key={c.id}>
              <div className="card__copy">
                <h3>{c.t}</h3>
                <p>{c.d}</p>
              </div>
              <div className="shot">
                <img src={`/media/ui-${c.id}.jpg`} alt={c.alt} width="2360" height="1520" loading="lazy" decoding="async" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
