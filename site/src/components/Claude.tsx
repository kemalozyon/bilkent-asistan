import type { SiteCopy } from "../i18n/translations";
import { Mark, Stage } from "./bits";

/** Claude: what it may do, as three plain numbers (26 read tools, 3 save tools behind an approval
 *  prompt, 0 submit or send tools; interfaces/mcp_server.py), beside a still of the approval prompt. */
export function Claude({ copy }: { copy: SiteCopy["claude"] }) {
  const c = copy.chat;
  return (
    <section id="claude" className="section split" aria-labelledby="claude-h">
      <div className="wrap split__grid">
        <div className="split__copy" data-sc-in data-sc-stagger="90">
          <h2 id="claude-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
          <dl className="nums">
            {copy.groups.map((g) => (
              <div key={g.t}>
                <dt>{g.n === "0" ? "0" : <span data-sc-count={`0 ${g.n}`}>{g.n}</span>}</dt>
                <dd><b>{g.t}</b><span>{g.d}</span></dd>
              </div>
            ))}
          </dl>
        </div>
        <Stage tint className="split__stage claude__stage" label={copy.label}>
          <div className="chat" aria-hidden="true" data-sc-in>
            <div className="chat__bar">
              <img src="/assets/icons/claude.svg" alt="" width="18" height="18" />
              <b>Claude</b>
              <span className="chat__server"><i />bilkent-asistan</span>
            </div>
            <div className="chat__body">
              <p className="chat__me">{c.q1}</p>
              <p className="chat__calls">{c.calls.map((x) => <code key={x}>✓ {x}</code>)}</p>
              <p className="chat__bot" dangerouslySetInnerHTML={{ __html: c.a1 }} />
              <p className="chat__me">{c.q2}</p>
              <div className="chat__ask">
                <b className="chat__ask-t"><Mark size={20} />{c.ask.title}</b>
                <code>save_grade_weights</code>
                <ul>{c.ask.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                <span className="chat__btns"><span>{c.ask.deny}</span><span className="is-ok">{c.ask.ok}</span></span>
              </div>
            </div>
          </div>
        </Stage>
      </div>
    </section>
  );
}
