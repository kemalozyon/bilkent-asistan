import type { Lang, SiteCopy } from "../i18n/translations";
import { clipTime, SCENES } from "../story/cues";
import { ArrowNE, RollText } from "./bits";

const FILM_VIDEO = "/media/bilkent-asistan-story.mp4";

/** /hikaye/ and /en/story/: the project's story film. Three acts:
 *  1. a pinned hero built from the film's own campus world as four alpha planes that part as you scroll,
 *  2. one long scrub of the captionless film with page-text subtitles read off the film's clock
 *     (client/storyfilm.ts) and a chapter rail that jumps the scroll to a scene,
 *  3. an end card that holds, with credits and the install CTA.
 *  "Watch with sound" opens a <dialog> player; without JS it is a plain link to the video file. */
export function ProjectStory({ copy, lang, home }: { copy: SiteCopy["storyPage"]; lang: Lang; home: string }) {
  return (
    <>
      <section id="top" className="ps-hero" data-sc-act="pin" data-sc-span="1.6" aria-labelledby="ps-h">
        <div className="ps-hero-stage" data-sc-stage>
          <img className="ps-layer ps-plate" src="/media/story/plate.jpg" alt="" width={1920} height={1080} />
          <div className="ps-hero-scrim" aria-hidden="true" />

          <div className="ps-hero-copy" data-sc-cue="0 0.62 0">
            <h1 id="ps-h">
              <span>{copy.h1Line1}</span> <em>{copy.h1Em}</em>
            </h1>
            <p>{copy.sub}</p>
            <div className="ps-actions">
              <a className="button button-blue" href={FILM_VIDEO} data-ps-watch>
                <PlayIcon />
                <RollText text={copy.watch} />
              </a>
              <a className="button" href="#film">
                <RollText text={copy.scroll} />
              </a>
            </div>
            <p className="ps-choice-note">{copy.choiceNote}</p>
          </div>

          <img className="ps-layer ps-mid" src="/media/story/mid.webp" alt="" width={1920} height={1080} />
          <img className="ps-layer ps-kemal" src="/media/story/kemal.webp" alt="" width={1920} height={1080} />
          <img className="ps-layer ps-fg" src="/media/story/fg.webp" alt="" width={1920} height={1080} />
          <div className="ps-hero-fade" aria-hidden="true" />
        </div>
      </section>

      <section id="film" className="ps-film" data-sc-act="scrub" data-sc-span="24" aria-label={copy.filmLabel}>
        <div className="ps-film-stage" data-sc-stage data-ps-film>
          <img className="sc-stage__poster" src="/media/story/film-poster.jpg" alt="" />
          <video
            data-sc-scrub
            data-sc-src="/media/story/film.mp4"
            data-sc-src-mobile="/media/story/film-m.mp4"
            playsInline
            muted
            aria-hidden="true"
          />
          <p className="ps-chapter" data-ps-chapter aria-hidden="true" />
          <p className="ps-subtitle" data-ps-subtitle aria-hidden="true">
            <span />
          </p>
          <nav className="ps-rail" aria-label={copy.chaptersLabel}>
            <ol>
              {SCENES.map((s, i) => (
                <li key={s.id}>
                  <button type="button" data-ps-jump={clipTime(s.start + 0.4).toFixed(2)} data-ps-scene={i}>
                    <span className="ps-rail-tick" aria-hidden="true" />
                    <span className="ps-rail-name">{copy.chapters[i]}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {/* The narration as text: read by screen readers, shown instead of the scrub under reduced motion. */}
        <div className="ps-transcript">
          <h2>{copy.transcriptTitle}</h2>
          {SCENES.map((s, i) => (
            <section key={s.id} aria-label={copy.chapters[i]}>
              <h3>{copy.chapters[i]}</h3>
              <p>{s.cues.map((c) => c[lang]).join(" ")}</p>
            </section>
          ))}
        </div>
      </section>

      <section className="ps-end section-pad" aria-labelledby="ps-end-h">
        <p className="ps-end-kicker" data-reveal>
          {copy.endKicker}
        </p>
        <h2 id="ps-end-h" data-reveal>
          {copy.endLine1}
          <br />
          <em>{copy.endEm}</em>
        </h2>
        <div className="ps-end-actions" data-reveal>
          <a className="button button-blue" href={`${home}#kurulum`}>
            <RollText text={copy.endCta} />
            <ArrowNE />
          </a>
          <a className="button" href={FILM_VIDEO} data-ps-watch>
            <PlayIcon />
            <RollText text={copy.endWatch} />
          </a>
        </div>
        <dl className="ps-credits" data-reveal>
          {copy.credits.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <dialog className="ps-dialog" data-ps-dialog aria-label={copy.dialogTitle}>
        <div className="ps-dialog-frame">
          <video controls preload="none" playsInline poster="/media/bilkent-asistan-story-poster.jpg" width={1920} height={1080}>
            <source src={FILM_VIDEO} type="video/mp4" />
          </video>
          <button type="button" className="ps-dialog-close" data-ps-dialog-close>
            {copy.close}
          </button>
        </div>
      </dialog>
    </>
  );
}

function PlayIcon() {
  return (
    <svg className="ps-play" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.8v10.4L13 8z" />
    </svg>
  );
}
