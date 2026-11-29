import type { SiteCopy } from "../i18n/translations";
import { Eyebrow, Ground } from "./bits";

/** Act 6, trust: `flow` + `in` + `count`. Reads like a document on purpose: what Claude may call, what
 *  it must ask for, what does not exist. The counts are the real figures from interfaces/mcp_server.py
 *  (26 read tools, 3 save tools behind an approval prompt); outside a pinned act the engine ticks them
 *  up once on entry. The chat beside them is a still mock of the approval prompt. */
export function Claude({ copy }: { copy: SiteCopy["claude"] }) {
  const c = copy.chat;
  return (
    <section id="claude" className="sc-section claude" aria-labelledby="claude-h">
      <Ground src="/media/09-close.jpg" pos="50% 70%" />
      <div className="sc-wrap claude__grid">
        <div className="claude__ledger" data-sc-in data-sc-stagger="90">
          <Eyebrow>{copy.label}</Eyebrow>
          <h2 id="claude-h" className="sc-display sc-display--md">{copy.h2}</h2>
          <p className="sc-lede claude__sub">{copy.h2Muted}</p>
          {copy.groups.map((g) => (
            <div className="claude__group" key={g.t}>
              <p className="claude__n">
                {g.n === "0" ? <span>0</span> : <span data-sc-count={`0 ${g.n}`}>{g.n}</span>}
              </p>
              <div>
                <h3>{g.t}</h3>
                <p className="sc-body">{g.d}</p>
                {g.tools.length ? (
                  <details className="claude__tools">
                    <summary>{copy.toolsLabel}</summary>
                    <p><code>{g.tools.join(" · ")}</code>{"more" in g && g.more ? <span> · {g.more}</span> : null}</p>
                  </details>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="claude__chat" data-sc-in role="img" aria-label={copy.chatLabel}>
          <div className="chat" aria-hidden="true">
            <div className="chat__bar">
              <img src="/assets/icons/claude.svg" alt="" width="18" height="18" />
              <b>{c.app}</b>
              <span className="chat__server"><i />{c.server}</span>
            </div>
            <div className="chat__body">
              <p className="chat__me">{c.q1}</p>
              <p className="chat__calls">{c.calls.map((x) => <code key={x}>✓ {x}</code>)}</p>
              <p className="chat__bot" dangerouslySetInnerHTML={{ __html: c.a1 }} />
              <p className="chat__me">{c.q2}</p>
              <div className="chat__ask">
                <b className="chat__ask-t"><span className="mark mark--sm"><i /><i /><i /><i /></span>{c.ask.title}</b>
                <code>{c.ask.tool}</code>
                <ul>{c.ask.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                <span className="chat__btns"><span>{c.ask.deny}</span><span className="is-ok">{c.ask.ok}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
