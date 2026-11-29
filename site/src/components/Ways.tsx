import type { SiteCopy } from "../i18n/translations";
import { Eyebrow, Ground } from "./bits";

/** Act 5, range: `pan`. Three ways into the same core read as breadth, so they travel sideways. The
 *  rail carries the act's heading as its first item and a closing note as its last (devices.md: more
 *  rail, not wider cards), so the overflow is well past half a viewport. Card headings stay one or
 *  two words: they are read while cropped by the screen edge. Each card arrives on its own cue as the
 *  rail brings it in (src/client/ways.ts), and its mock plays in after it. */
export function Ways({ copy }: { copy: SiteCopy["surfaces"] }) {
  const { app, notify, cli } = copy;
  return (
    <section id="kullan" className="ways" data-sc-act="pan" data-sc-span="3" data-sc-drift="#0e1115" aria-labelledby="kullan-h">
      <div data-sc-stage className="ways__stage">
        <Ground src="/media/01-hero-plate.jpg" pos="40% 50%" />
        <div className="ways__rail" data-sc-pan="0.06">
          <div className="ways__item ways__intro">
            <Eyebrow>{copy.label}</Eyebrow>
            <h2 id="kullan-h" className="sc-display sc-display--lg">{copy.h2}</h2>
            <p className="sc-lede">{copy.h2Muted}</p>
          </div>

          <article className="ways__item" style={{ ["--i" as string]: 1 }}>
            <h3 className="ways__t">{app.t}</h3>
            <p className="sc-body">{app.d}</p>
            <div className="ui ui--calc" role="img" aria-label={app.label}>
              <div className="ui__head"><b>{app.head}</b><span className="ui__chip">{app.chip}</span></div>
              {app.rows.map((r, i) => (
                <div className="ui__row" key={r.k} aria-hidden="true" style={{ ["--r" as string]: i }}><span>{r.k}</span><b className={r.v === "?" ? "is-open" : undefined}>{r.v}</b></div>
              ))}
              <div className="ui__out" aria-hidden="true"><span>{app.result}</span><b>{app.resultValue}</b></div>
            </div>
          </article>

          <article className="ways__item" style={{ ["--i" as string]: 2 }}>
            <h3 className="ways__t">{notify.t}</h3>
            <p className="sc-body">{notify.d}</p>
            <ul className="ui ui--notes" role="img" aria-label={notify.label}>
              {notify.items.map((n, i) => (
                <li className="ui__note" key={i} aria-hidden="true" style={{ ["--r" as string]: i }}>
                  <span className="mark mark--sm"><i /><i /><i /><i /></span>
                  <span className="ui__note-text"><b>{n.t}<time>{n.time}</time></b><span>{n.b}</span></span>
                </li>
              ))}
            </ul>
          </article>

          <article className="ways__item" style={{ ["--i" as string]: 3 }}>
            <h3 className="ways__t">{cli.t}</h3>
            <p className="sc-body">{cli.d}</p>
            <div className="ui ui--term" role="img" aria-label={cli.label}>
              <div className="ui__bar" aria-hidden="true"><span className="ui__dots"><i /><i /><i /></span>zsh</div>
              {/* one span per line (display: block, no newlines between them) so each line can type in on its own */}
              <pre aria-hidden="true">
                <span className="ui__ln" style={{ ["--l" as string]: 0 }}><span className="ui__dim">~ $</span> {cli.cmd}</span>
                {cli.lines.map((l, i) => (
                  <span className="ui__ln" key={l.k} style={{ ["--l" as string]: i + 1 }}>{`${l.k.padEnd(12)} ${l.v}`}</span>
                ))}
                <span className="ui__ln ui__ok" style={{ ["--l" as string]: cli.lines.length + 1 }}>✓ {cli.done}</span>
              </pre>
            </div>
          </article>

          <div className="ways__item ways__note" style={{ ["--i" as string]: 4 }}>
            <p className="sc-label">bilkent</p>
            <p className="ways__cmds"><code>brief</code> <code>week</code> <code>changes</code> <code>exams</code> <code>gpa</code> <code>ask</code></p>
          </div>
        </div>
      </div>
    </section>
  );
}
