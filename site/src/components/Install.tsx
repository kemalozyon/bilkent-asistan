import type { ReactNode } from "react";
import type { SiteCopy } from "../i18n/translations";
import { Eyebrow, Ground, Ic, ISSUES_URL, RELEASES_URL, REPO_URL, UV_URL } from "./bits";

export type AssetKey = "mac-arm" | "mac-intel" | "win" | "linux" | "linux-deb" | "mcpb";

const APP_DOWNLOADS: Array<{ key: AssetKey; label: string; detail: string; icon: string }> = [
  { key: "mac-arm", label: "macOS", detail: "Apple Silicon · .dmg", icon: "apple" },
  { key: "mac-intel", label: "macOS", detail: "Intel · .dmg", icon: "apple" },
  { key: "win", label: "Windows", detail: "Windows 10, 11 · .exe", icon: "windows" },
  { key: "linux", label: "Linux", detail: ".AppImage", icon: "linux-tux" },
  { key: "linux-deb", label: "Linux", detail: "Debian, Ubuntu · .deb", icon: "linux-tux" },
];

function Code({ text, copyLabel, children }: { text: string; copyLabel: string; children: ReactNode }) {
  return (
    <div className="term">
      <div className="term__head"><span className="ui__dots" aria-hidden="true"><i /><i /><i /></span><button type="button" className="term__copy" data-copy={text}>{copyLabel}</button></div>
      <pre>{children}</pre>
    </div>
  );
}

function Steps({ steps }: { steps: Array<{ t: string; d: string }> }) {
  return (
    <ol className="steps" data-sc-in data-sc-stagger="80">
      {steps.map((s) => <li key={s.t}><b>{s.t}</b><span>{s.d}</span></li>)}
    </ol>
  );
}

/** Act 8, readiness: `flow` + `in`. The only act that reads like a document, which is why it sits here,
 *  after the argument. Download links start on the releases page and are swapped for the exact asset
 *  once GitHub's API answers (src/client/page.ts); the tabs are plain buttons the page script runs. */
export function Install({ copy, faq }: { copy: SiteCopy["install"]; faq: SiteCopy["faq"] }) {
  const tabs = [["app", "tab-app", "panel-app"], ["claude", "tab-claude", "panel-claude"], ["cli", "tab-cli", "panel-cli"]] as const;
  return (
    <section id="kurulum" className="sc-section install" aria-labelledby="kurulum-h">
      <Ground src="/media/09-close.jpg" pos="50% 30%" />
      <div className="sc-wrap">
        <div className="install__head" data-sc-in>
          <Eyebrow>{copy.label}</Eyebrow>
          <h2 id="kurulum-h" className="sc-display sc-display--md">{copy.h2}</h2>
          <p className="sc-lede">{copy.h2Muted}</p>
          <a className="cta cta--lg install__primary" href={RELEASES_URL} data-hero-download><span data-download-label>{copy.primary}</span></a>
        </div>

        <div className="tabs" role="tablist" aria-label={copy.h2} data-sc-in>
          {tabs.map(([k, id, panel], i) => (
            <button key={k} id={id} type="button" role="tab" aria-selected={i === 0} aria-controls={panel} tabIndex={i === 0 ? 0 : -1}>{copy.tabs[k]}</button>
          ))}
        </div>

        <div className="install__panel" role="tabpanel" id="panel-app" aria-labelledby="tab-app">
          <Steps steps={copy.app.steps} />
          <div>
            <p className="install__others">{copy.others}</p>
            <ul className="dl" data-sc-in data-sc-stagger="50">
              {APP_DOWNLOADS.map((d) => (
                <li key={d.key}>
                  <a href={RELEASES_URL} data-asset={d.key}>
                    <Ic name={d.icon} size={22} />
                    <span className="dl__t"><b>{d.label}</b><span>{d.detail}</span></span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="install__note">{copy.app.note}</p>
          </div>
        </div>

        <div className="install__panel" role="tabpanel" id="panel-claude" aria-labelledby="tab-claude" hidden>
          <Steps steps={copy.claude.steps} />
          <div>
            <ul className="dl dl--one"><li><a href={RELEASES_URL} data-asset="mcpb"><Ic name="claude" size={22} /><span className="dl__t"><b>{copy.claude.dl}</b><span>.mcpb</span></span></a></li></ul>
            <Code text="uvx bilkent-asistan init" copyLabel={copy.copy}><span className="ui__dim"># {copy.claude.cmt}</span>{"\n"}uvx bilkent-asistan init</Code>
            <p className="install__note"><a href={UV_URL}>{copy.uvLink}</a></p>
          </div>
        </div>

        <div className="install__panel" role="tabpanel" id="panel-cli" aria-labelledby="tab-cli" hidden>
          <Steps steps={copy.cli.steps} />
          <div>
            <Code text="uv tool install bilkent-asistan && bilkent init" copyLabel={copy.copy}>
              {"uv tool install bilkent-asistan\nbilkent init\n\n"}
              {"bilkent brief        "}<span className="ui__dim"># {copy.cli.comments[0]}</span>
              {"\nbilkent week         "}<span className="ui__dim"># {copy.cli.comments[1]}</span>
              {"\nbilkent gpa --if A   "}<span className="ui__dim"># {copy.cli.comments[2]}</span>
              {`\nbilkent ask "${copy.cli.ask}"`}
            </Code>
            <p className="install__note"><a href={UV_URL}>{copy.uvLink}</a></p>
          </div>
        </div>

        <div id="sss" className="faq" aria-labelledby="sss-h">
          <h2 id="sss-h" className="sc-display sc-display--md" data-sc-in>{faq.h2}</h2>
          <div className="faq__list" data-sc-in data-sc-stagger="60">
            {faq.items.map((it) => (
              <details className="faq__item" key={it.q}><summary><h3>{it.q}</h3></summary><p className="sc-body">{it.a}</p></details>
            ))}
          </div>
          <p className="faq__repo" data-sc-in>
            <img src="/assets/icons/github.svg" alt="" width="20" height="20" className="ic-ink" />
            <a href={REPO_URL}>{faq.repo.t}</a> · <a href={ISSUES_URL}>{faq.repo.issues}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
