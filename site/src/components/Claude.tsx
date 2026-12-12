import type { SiteCopy } from "../i18n/translations";
import { BrandMark, Ic } from "./bits";

const PROVIDER_ICONS = ["ollama", "gemini", "openai", "claude", "openrouter"] as const;

/** Act 5 (#arayuzler): Verified 32-tool Claude MCP boundary ledger, approval prompt preview,
 *  and 25+ command Terminal CLI with Ollama & BYOK providers. */
export function Interfaces({ copy }: { copy: SiteCopy["interfaces"] }) {
  const ch = copy.chat;

  return (
    <section id="arayuzler" className="interfaces section-pad" aria-labelledby="if-h">
      <div className="if-head">
        <h2 id="if-h">
          {copy.h2Line1}
          <br />
          <em>{copy.h2Em}</em>
        </h2>
        <p className="if-lede">{copy.lede}</p>
      </div>

      {/* Verified tool counts in hairline 4-column architectural strip */}
      <dl className="if-stats">
        {copy.stats.map((s) => (
          <div className="if-stat" key={s.t}>
            <dt>{s.n}</dt>
            <dd>
              <b>{s.t}</b>
              <span>{s.d}</span>
            </dd>
          </div>
        ))}
      </dl>

      {/* Side-by-side architectural obsidian surfaces: Claude MCP + Terminal CLI */}
      <div className="if-grid" data-reveal>
        <div className="if-panel">
          <div className="chat" role="img" aria-label={copy.chatLabel}>
            <div className="chat-bar">
              <Ic name="claude" size={16} />
              <b>Claude Desktop</b>
              <span className="chat-server">
                <i />
                mcp: bilkent-asistan
              </span>
            </div>
            <div className="chat-body" aria-hidden="true">
              <p className="chat-me">{ch.q1}</p>
              <p className="chat-calls">
                {ch.calls.map((x) => (
                  <code key={x}>✓ {x}</code>
                ))}
              </p>
              <p className="chat-bot" dangerouslySetInnerHTML={{ __html: ch.a1 }} />
              <p className="chat-me">{ch.q2}</p>
              <div className="chat-ask">
                <b className="chat-ask-t">
                  <BrandMark size={16} />
                  {ch.ask.title}
                </b>
                <code>save_grade_weights</code>
                <ul>
                  {ch.ask.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                <span className="chat-btns">
                  <span>{ch.ask.deny}</span>
                  <span className="is-ok">{ch.ask.ok}</span>
                </span>
              </div>
            </div>
          </div>

          <details className="tools-drawer">
            <summary>{copy.allToolsSummary}</summary>
            <p>{copy.allTools}</p>
          </details>
        </div>

        <div className="if-panel">
          <div className="term">
            <div className="term-bar" aria-hidden="true">
              <span>zsh · bilkent</span>
              <span className="term-badge">CLI</span>
            </div>
            <div className="term-body">
              <h3>{copy.cli.title}</h3>
              <p className="term-sub">{copy.cli.sub}</p>
              <dl className="term-cmds">
                {copy.cli.lines.map(([cmd, desc]) => (
                  <div key={cmd}>
                    <dt>
                      <code>$ {cmd}</code>
                    </dt>
                    <dd>{desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="providers">
            <p>{copy.cli.providersLabel}</p>
            <div className="providers-list">
              {copy.cli.providers.map((p, i) => (
                <span className="provider-chip" key={p}>
                  <Ic name={PROVIDER_ICONS[i]} size={15} className={PROVIDER_ICONS[i] === "ollama" || PROVIDER_ICONS[i] === "openai" || PROVIDER_ICONS[i] === "openrouter" ? "ic--invert" : ""} />
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
