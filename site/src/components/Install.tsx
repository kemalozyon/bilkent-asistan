import type { SiteCopy } from "../i18n/translations";
import { ArrowNE, Check, Down, Glyph, Ic, RELEASES_URL, RollText, UV_URL } from "./bits";

const OSES = [
  { key: "mac-arm", icon: "apple", label: "macOS · Apple Silicon" },
  { key: "mac-intel", icon: "apple", label: "macOS · Intel" },
  { key: "win", icon: "windows", label: "Windows (.exe)" },
  { key: "linux", icon: "linux-tux", label: "Linux · AppImage" },
  { key: "linux-deb", icon: "linux-tux", label: "Linux · .deb" },
];

const MCP_CLIENTS = [
  { icon: "claude", label: "Claude", icClass: "" },
  { icon: "cursor", label: "Cursor", icClass: "ic--invert" },
  { icon: "openai", label: "Codex", icClass: "ic--invert" },
  { icon: "gemini", label: "Gemini", icClass: "" },
  { icon: "windsurf", label: "Windsurf", icClass: "ic--invert" },
  { icon: "visual-studio-code", label: "VS Code", icClass: "" },
  { icon: "github-copilot", label: "Copilot", icClass: "ic--invert" },
  { icon: "zedindustries", label: "Zed", icClass: "ic--lift" },
];

/** Act 7a (#kurulum): Architectural installation layout — featuring a full-width
 *  Recommended AI Agent / MCP Server paste-to-install band above the Desktop & CLI pair. */
export function Install({ copy, faq }: { copy: SiteCopy["install"]; faq: SiteCopy["faq"] }) {
  const m = copy.mcp;
  const a = copy.app;
  const cli = copy.cli;

  return (
    <section id="kurulum" className="install section-pad" aria-labelledby="install-h">
      <div className="install-head">
        <div>
          <h2 id="install-h">
            {copy.h2Line1}
            <br />
            <em>{copy.h2Em}</em>
          </h2>
        </div>
        <p className="install-lede">{copy.lede}</p>
      </div>

      <div className="plans-grid">
        {/* Path 1 (PRIMARY RECOMMENDED): Full-width Direct AI Agent / MCP Server Setup */}
        <article className="plan-card plan-card--primary plan-card--mcp">
          <div className="mcp-split">
            <div className="mcp-split-info">
              <span className="plan-badge plan-badge--rec">{m.badge}</span>
              <h3>{m.t}</h3>
              <p className="plan-big">{m.big}</p>
              <p className="plan-sub">{m.sub}</p>

              {/* Multi-AI MCP Client Brand Strip */}
              <div className="mcp-clients-wrap">
                <p className="plan-label">{m.clientsLabel}</p>
                <div className="mcp-clients" role="list">
                  {MCP_CLIENTS.map((client) => (
                    <span className="mcp-client-chip" role="listitem" key={client.label}>
                      <Ic name={client.icon} size={15} className={client.icClass} />
                      <span>{client.label}</span>
                    </span>
                  ))}
                </div>
              </div>

              <ul className="plan-list">
                {m.items.map((item) => (
                  <li key={item}>
                    <Check />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mcp-split-action">
              {/* Direct Paste-Into-Agent Prompt Block */}
              <div className="agent-prompt">
                <div className="agent-prompt-head">
                  <span>{m.promptLabel}</span>
                  <code>MCP · STDIO</code>
                </div>
                <pre className="agent-prompt-code">
                  <code>{m.agentPrompt}</code>
                </pre>
                <button
                  type="button"
                  className="button button-blue plan-cta agent-copy-btn"
                  data-copy={m.agentPrompt}
                >
                  {m.copyPromptCta}
                </button>
              </div>

              {/* Manual mcpServers JSON Config Drawer + .mcpb Download */}
              <details className="mcp-json-drawer">
                <summary>{m.jsonSummary}</summary>
                <div className="mcp-json-body">
                  <pre>
                    <code>{m.mcpJson}</code>
                  </pre>
                  <button type="button" className="mcp-json-copy" data-copy={m.mcpJson}>
                    {m.copyJson}
                  </button>
                </div>
              </details>

              <a className="text-link plan-uv" href={RELEASES_URL} data-asset="mcpb">
                <Ic name="claude" size={14} />
                <span>{m.mcpbCta}</span>
                <ArrowNE />
              </a>
            </div>
          </div>
        </article>

        {/* Path 2: Native Desktop Application */}
        <article className="plan-card">
          <span className="plan-badge">{a.badge}</span>
          <h3>{a.t}</h3>
          <p className="plan-big">{a.big}</p>
          <p className="plan-sub">{a.sub}</p>
          <ul className="plan-list">
            {a.items.map((item) => (
              <li key={item}>
                <Check />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <a className="button plan-cta" href={RELEASES_URL} data-hero-download>
            <Down />
            <span data-download-label>
              <RollText text={a.cta} />
            </span>
          </a>
          <p className="plan-label">{a.others}</p>
          <div className="oses">
            {OSES.map((o) => (
              <a key={o.key} href={RELEASES_URL} data-asset={o.key}>
                <Ic name={o.icon} size={14} className={o.icon === "apple" ? "ic--invert" : ""} />
                <span>{o.label}</span>
              </a>
            ))}
          </div>
        </article>

        {/* Path 3: Terminal CLI via uv */}
        <article className="plan-card">
          <span className="plan-badge">{cli.badge}</span>
          <h3>{cli.t}</h3>
          <p className="plan-big">{cli.big}</p>
          <p className="plan-sub">{cli.sub}</p>
          <ul className="plan-list">
            {cli.items.map((item) => (
              <li key={item}>
                <Check />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="cmd-stack">
            <div className="cmd-box">
              <code>{cli.cmd1}</code>
              <button type="button" data-copy={cli.cmd1}>
                {cli.copy}
              </button>
            </div>
            <div className="cmd-box">
              <code>{cli.cmd2}</code>
              <button type="button" data-copy={cli.cmd2}>
                {cli.copy}
              </button>
            </div>
          </div>
          <a className="text-link plan-uv" href={UV_URL} target="_blank" rel="noreferrer">
            <Glyph name="terminal" size={14} />
            <span>{cli.uv}</span>
            <ArrowNE />
          </a>
        </article>
      </div>

      <p className="install-note">{copy.note}</p>

      {/* FAQ integrated as a crisp 3/7 architectural ledger */}
      <div id="sss" className="faq-grid">
        <div className="faq-heading">
          <h2>
            {faq.h2Line1}
            <br />
            <em>{faq.h2Em}</em>
          </h2>
        </div>
        <div className="faq-list">
          {faq.items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
