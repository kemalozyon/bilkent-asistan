import type { SiteCopy } from "../i18n/translations";
import { ArrowNE, Glyph, Ic, REPO_URL } from "./bits";

/** Act 6 (#gizlilik): Aeruk-inspired deep left ocean radial glow 3/7 security manifesto
 *  followed by the crisp open-source GitHub verification bar (.awards layout). */
export function Privacy({ copy }: { copy: SiteCopy["privacy"] }) {
  return (
    <>
      <section id="gizlilik" className="privacy-band section-pad" aria-labelledby="priv-h">
        <div className="privacy-heading">
          <h2 id="priv-h">
            {copy.h2Line1}
            <br />
            <em>{copy.h2Em}</em>
          </h2>
          <div className="privacy-db-tag">
            <Glyph name="database" size={16} />
            <code>~/.bilkent-asistan/data.db</code>
            <span>chmod 600</span>
          </div>
        </div>

        <div className="privacy-content" data-reveal>
          <p className="privacy-statement">{copy.statement}</p>
          <dl className="privacy-facts">
            {copy.facts.map((f) => (
              <div className="privacy-fact" key={f.k}>
                <dt>{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="awards section-pad" aria-label={copy.ossLabel}>
        <h2 className="awards-label">{copy.ossLabel}</h2>
        <a className="award-link" href={REPO_URL} target="_blank" rel="noreferrer">
          <span className="award-icon" aria-hidden="true">
            <Ic name="github" size={22} className="ic--invert" />
          </span>
          <span className="award-copy">
            <span className="award-platform">{copy.ossPlatform}</span>
            <span className="award-name">
              {copy.ossTitle} <ArrowNE />
            </span>
          </span>
        </a>
      </section>
    </>
  );
}
