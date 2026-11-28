import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { SiteCopy } from "../i18n/translations";
import { useReveal } from "../hooks/useReveal";
import { UV_INSTALL_URL } from "../hooks/useLatestRelease";
import type { AssetKey, RecommendedOs } from "../hooks/useLatestRelease";

export type InstallTab = "app" | "claude" | "cli";

interface InstallProps {
  copy: SiteCopy["install"];
  activeTab: InstallTab;
  onSelectTab: (tab: InstallTab) => void;
  recOs: RecommendedOs;
  getDownloadUrl: (key: AssetKey) => string;
}

const APP_DOWNLOADS: Array<{ key: AssetKey; label: string; detail: string }> = [
  { key: "mac-arm", label: "macOS", detail: "Apple Silicon · .dmg" },
  { key: "mac-intel", label: "macOS", detail: "Intel · .dmg" },
  { key: "win", label: "Windows", detail: ".exe" },
  { key: "linux", label: "Linux", detail: ".AppImage" },
  { key: "linux-deb", label: "Linux", detail: "Debian/Ubuntu · .deb" },
];

interface CodeBlockProps {
  copyText: string;
  copyLabel: string;
  title?: string;
  className?: string;
  children: ReactNode;
}

function CodeBlock({
  copyText,
  copyLabel,
  title = "terminal",
  className,
  children,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // ignore clipboard errors
    }
  }, [copyText]);

  return (
    <div className={className ? `term-box ${className}` : "term-box"}>
      <div className="term-head">
        <span className="term-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="term-title">{title}</span>
        <button className="copy" type="button" onClick={handleCopy}>
          {copied ? "✓" : copyLabel}
        </button>
      </div>
      <pre className="term">{children}</pre>
    </div>
  );
}

export function Install({
  copy,
  activeTab,
  onSelectTab,
  recOs,
  getDownloadUrl,
}: InstallProps) {
  const { ref, visible } = useReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`alt section-reveal ${visible ? "is-visible" : ""}`}
      id="kurulum"
    >
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2>{copy.title}</h2>
          <p className="lead">{copy.lead}</p>
        </div>

        <div className="tabs" role="tablist">
          {(["app", "claude", "cli"] as InstallTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => onSelectTab(tab)}
            >
              {copy.tabs[tab]}
            </button>
          ))}
        </div>

        {activeTab === "app" && (
          <div className="panel panel-animate" role="tabpanel" key="app">
            <ol className="steps">
              <li>
                <div>
                  <b>{copy.app.s1}</b>
                  <p>{copy.app.s1d}</p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.app.s2}</b>
                  <p>{copy.app.s2d}</p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.app.s3}</b>
                  <p>{copy.app.s3d}</p>
                </div>
              </li>
            </ol>
            <div>
              <div className="dl-list">
                {APP_DOWNLOADS.map((item) => (
                  <a
                    key={item.key}
                    className={recOs === item.key ? "dl rec" : "dl"}
                    href={getDownloadUrl(item.key)}
                  >
                    <span>{item.label}</span>
                    <small>{item.detail}</small>
                  </a>
                ))}
              </div>
              <p className="note">
                <b>{copy.app.notePrefix}</b>
                {copy.app.noteBeforeOpen}
                <b>{copy.app.noteOpen}</b>
                {copy.app.noteAfterOpen}
              </p>
            </div>
          </div>
        )}

        {activeTab === "claude" && (
          <div className="panel panel-animate" role="tabpanel" key="claude">
            <ol className="steps">
              <li>
                <div>
                  <b>{copy.claude.s1}</b>
                  <p>{copy.claude.s1d}</p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.claude.s2}</b>
                  <p>
                    {copy.claude.s2dBeforeUv}
                    <a href={UV_INSTALL_URL}>uv</a>
                    {copy.claude.s2dAfterUv}
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.claude.s3}</b>
                  <p>{copy.claude.s3d}</p>
                </div>
              </li>
            </ol>
            <div>
              <div className="dl-list">
                <a className="dl rec" href={getDownloadUrl("mcpb")}>
                  <span>{copy.claude.dl}</span>
                  <small>.mcpb</small>
                </a>
              </div>
              <CodeBlock
                className="mt"
                title="init"
                copyText="uvx bilkent-asistan init"
                copyLabel={copy.copy}
              >
                <span className="d">#</span> {copy.claude.cmt}
                {"\nuvx bilkent-asistan init"}
              </CodeBlock>
            </div>
          </div>
        )}

        {activeTab === "cli" && (
          <div className="panel panel-animate" role="tabpanel" key="cli">
            <ol className="steps">
              <li>
                <div>
                  <b>
                    {copy.cli.s1BeforeUv}
                    <a href={UV_INSTALL_URL}>uv</a>
                    {copy.cli.s1AfterUv}
                  </b>
                  <p>{copy.cli.s1d}</p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.cli.s2}</b>
                  <p>
                    <code>init</code>
                    {copy.cli.s2dAfterInit}
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <b>{copy.cli.s3}</b>
                  <p>
                    {copy.cli.s3dBeforeCmd}
                    <code>bilkent features</code>
                    {copy.cli.s3dAfterCmd}
                  </p>
                </div>
              </li>
            </ol>
            <CodeBlock
              title="bilkent"
              copyText="uv tool install bilkent-asistan && bilkent init"
              copyLabel={copy.copy}
            >
              {"uv tool install bilkent-asistan\nbilkent init\n\n"}
              {"bilkent brief        "}
              <span className="d"># {copy.cli.c1}</span>
              {"\nbilkent week         "}
              <span className="d"># {copy.cli.c2}</span>
              {"\nbilkent grade CS202  "}
              <span className="d"># {copy.cli.c3}</span>
              {"\nbilkent gpa --if A   "}
              <span className="d"># {copy.cli.c4}</span>
              {'\nbilkent ask "'}
              {copy.cli.c5}
              {'"'}
            </CodeBlock>
          </div>
        )}
      </div>
    </section>
  );
}
