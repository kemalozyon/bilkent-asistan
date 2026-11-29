import type { SiteCopy } from "../i18n/translations";
import { Check, Down, Ic, RELEASES_URL, Stage, UV_URL } from "./bits";

const OSES = [
  { key: "mac-arm", icon: "apple", label: "macOS · Apple Silicon" },
  { key: "mac-intel", icon: "apple", label: "macOS · Intel" },
  { key: "win", icon: "windows", label: "Windows" },
  { key: "linux", icon: "linux-tux", label: "Linux · AppImage" },
  { key: "linux-deb", icon: "linux-tux", label: "Linux · .deb" },
];

/** Students: the campus at sunrise, full bleed inside its frame, one line and the download. */
export function Students({ copy }: { copy: SiteCopy["students"] }) {
  return (
    <section className="section students" aria-labelledby="students-h" data-sc-act="flow">
      <div className="wrap wrap--wide">
        <div className="students__frame">
          <img className="students__bg" src="/media/09-close.jpg" alt={copy.alt} width="1376" height="768" loading="lazy" decoding="async" data-sc-parallax="-0.08" />
          <div className="students__copy" data-sc-in data-sc-stagger="90">
            <h2 id="students-h" className="display display--lg">{copy.h2}</h2>
            <p>{copy.d}</p>
            <a className="btn btn--white" href="#kurulum">{copy.cta}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Install: two ways in, set like two plans side by side. Download links start on the releases page;
 *  src/client/page.ts swaps in the real files from the latest release and names the visitor's system. */
export function Install({ copy }: { copy: SiteCopy["install"] }) {
  const a = copy.app;
  const c = copy.claude;
  return (
    <section id="kurulum" className="section install" aria-labelledby="install-h">
      <div className="wrap">
        <div className="head head--center" data-sc-in data-sc-stagger="90">
          <h2 id="install-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
        </div>
        <div className="plans" data-sc-in data-sc-stagger="120">
          <article className="plan">
            <h3>{a.t}</h3>
            <p className="plan__big">{a.big}</p>
            <p className="plan__sub">{a.sub}</p>
            <ul className="plan__list">{a.items.map((i) => <li key={i}><Check />{i}</li>)}</ul>
            <a className="btn btn--ink btn--lg plan__cta" href={RELEASES_URL} data-hero-download><Down /><span data-download-label>{a.cta}</span></a>
            <p className="plan__label">{a.others}</p>
            <div className="oses">
              {OSES.map((o) => <a key={o.key} href={RELEASES_URL} data-asset={o.key}><Ic name={o.icon} size={16} />{o.label}</a>)}
            </div>
          </article>
          <Stage tint className="plan plan--tint">
            <h3>{c.t}</h3>
            <p className="plan__big">{c.big}</p>
            <p className="plan__sub">{c.sub}</p>
            <ol className="plan__list plan__list--n">{c.items.map((i, n) => <li key={i}><span>{n + 1}</span>{i}</li>)}</ol>
            <a className="btn btn--ink btn--lg plan__cta" href={RELEASES_URL} data-asset="mcpb"><Ic name="claude" size={18} />{c.cta}</a>
            <div className="cmd">
              <code>{c.cmd}</code>
              <button type="button" data-copy={c.cmd}>{c.copy}</button>
            </div>
            <a className="plan__uv" href={UV_URL}>{c.uv}</a>
          </Stage>
        </div>
        <p className="install__note">{copy.note}</p>
      </div>
    </section>
  );
}
