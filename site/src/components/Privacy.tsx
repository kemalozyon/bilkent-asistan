import type { SiteCopy } from "../i18n/translations";
import { Check, Glyph, Ic, REPO_URL } from "./bits";

const ROW_ICON = [<Ic key="m" name="moodle" size={18} />, <Glyph key="s" name="graduation-cap" size={17} />, <Glyph key="e" name="mail" size={17} />];

/** Privacy: the claim and a link to the code on the left with the one local file it all lives in;
 *  the plain facts as a checked list on the right. */
export function Privacy({ copy }: { copy: SiteCopy["privacy"] }) {
  return (
    <section id="gizlilik" className="section privacy" aria-labelledby="privacy-h">
      <div className="wrap privacy__grid">
        <div className="privacy__lead" data-sc-in data-sc-stagger="90">
          <h2 id="privacy-h" className="display display--lg">{copy.h2}</h2>
          <p className="lede">{copy.lede}</p>
          <a className="btn btn--line" href={REPO_URL}>{copy.button}</a>
          <div className="file">
            <p className="file__head"><span className="file__ic"><Glyph name="database" size={18} /></span><b>{copy.file.t}</b><span>{copy.file.d}</span></p>
            <ul>
              {copy.file.rows.map(([k, v], i) => <li key={k}>{ROW_ICON[i]}<b>{k}</b><span>{v}</span></li>)}
            </ul>
          </div>
        </div>
        <ul className="facts" data-sc-in data-sc-stagger="80">
          {copy.facts.map((f) => <li key={f}><span className="facts__ic"><Check /></span>{f}</li>)}
        </ul>
      </div>
    </section>
  );
}
