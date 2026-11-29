import type { SiteCopy } from "../i18n/translations";
import { Down, Stage, Toast, Window } from "./bits";

/** The hero: the category and the promise set large and centred, one download, then the product itself
 *  on a framed photograph (the dawn desk) with the morning's two notifications beside it. Enters once. */
export function Hero({ copy }: { copy: SiteCopy["hero"] }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-h" data-sc-act="flow">
      <div className="wrap hero__copy">
        <h1 id="hero-h" className="display display--xl enter" style={{ ["--d" as string]: "0ms" }}>
          <span>{copy.h1a}</span> <span>{copy.h1b}</span>
        </h1>
        <p className="lede enter" style={{ ["--d" as string]: "120ms" }}>{copy.lede}</p>
        <div className="hero__ctas enter" style={{ ["--d" as string]: "220ms" }}>
          <a className="btn btn--ink btn--lg" href="#kurulum" data-hero-download><Down /><span data-download-label>{copy.cta}</span></a>
          <a className="btn btn--soft btn--lg" href="#claude">{copy.alt}</a>
        </div>
        <p className="fine enter" style={{ ["--d" as string]: "300ms" }}>{copy.fine}</p>
      </div>
      <div className="wrap wrap--wide">
        <Stage src="/media/01-hero-plate.jpg" pos="40% 60%" className="hero__stage enter" >
          <div className="hero__app" data-sc-parallax="-0.06">
            <Window title={copy.appTitle} src="/media/ui-today.jpg" alt={copy.appAlt} eager />
          </div>
          <div className="hero__toasts" data-sc-parallax="-0.14" aria-hidden="true">
            {copy.toasts.map((t) => <Toast key={t.t} {...t} />)}
          </div>
        </Stage>
      </div>
    </section>
  );
}
