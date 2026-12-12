import type { SiteCopy } from "../i18n/translations";
import { Glyph, Ic, RollText } from "./bits";

/** Act 1 (#top): 460svh pinned obsidian hero with sweeping left cyan-cobalt studio beam (.home-glow),
 *  Satoshi Bold + Cormorant Garamond Italic lockup, infinite system marquee, and the interactive
 *  Blender-sculpted 3D mirror-chrome "B" orbiting across 4 editorial chapters. */
export function Hero({ copy, agentPrompt }: { copy: SiteCopy["hero"]; agentPrompt: string }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-h" data-hero-root>
      <div className="hero-stage">
        {/* Sweeping left cyan-cobalt architectural light beam */}
        <div className="home-glow" data-home-glow aria-hidden="true" />
        {/* Centered radial cobalt-cyan light aura that swells behind the 3D chrome B */}
        <div className="story-light" data-story-light aria-hidden="true" />

        {/* Subtle 12-column hairline grid inside sticky stage */}
        <div className="story-grid" aria-hidden="true">
          {Array.from({ length: 13 }).map((_, i) => (
            <i key={i} />
          ))}
        </div>

        {/* Opening Hero Lockup (visible immediately at scrollY = 0) */}
        <div className="hero-copy-anchor" data-hero-copy>
          <div className="hero-copy">
            <h1 id="hero-h">
              <span className="hero-line">
                <span>{copy.h1Line1}</span>
              </span>
              <span className="hero-line">
                <span>
                  {copy.h1Pre} <em>{copy.h1Em}</em>
                </span>
              </span>
            </h1>
            <p>{copy.sub}</p>
            <div className="hero-actions">
              <a className="button button-blue" href="#kurulum" data-hero-download>
                <span data-download-label>
                  <RollText text={copy.ctaPrimary} />
                </span>
              </a>
              <a className="button" href="#ozellikler">
                <RollText text={copy.ctaSecondary} />
              </a>
            </div>
            {/* One-line paste-to-agent install prompt (full text and copy; details in #kurulum) */}
            <div className="hero-prompt">
              <p className="hero-prompt-note">
                <span className="hero-prompt-signed">{copy.noteSigned}</span>
                <span className="hero-prompt-agent">
                  <Ic name="claude" size={13} />
                  {copy.noteAgent}
                </span>
              </p>
              <div className="hero-prompt-bar">
                <code className="hero-prompt-text" title={agentPrompt}>
                  {agentPrompt}
                </code>
                <button type="button" className="hero-prompt-copy" data-copy={agentPrompt}>
                  {copy.promptCopy}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom infinite campus systems & local stack marquee */}
        <div className="clients hero-clients" role="region" aria-label={copy.marqueeLabel} data-hero-marquee>
          <div className="clients-track">
            {[0, 1].map((dup) => (
              <ul className="clients-list" key={dup} aria-hidden={dup === 1 ? "true" : undefined}>
                {copy.marquee.map((item) => (
                  <li className="client-logo" key={item.label}>
                    {"icon" in item && item.icon ? (
                      <Ic name={item.icon} size={18} className={item.icon === "ollama" ? "ic--invert" : "ic--mono"} />
                    ) : (
                      <Glyph name={"glyph" in item && item.glyph ? item.glyph : "database"} size={18} />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {/* Interactive Blender 3D Liquid-Chrome "B" Stage (with Cycles PNG fallback) */}
        <div className="hero-chrome" data-chrome-wrap>
          <div className="chrome-crop">
            <img
              className="chrome-poster"
              src="/media/bilkent-chrome-poster.png"
              alt=""
              width="720"
              height="720"
              loading="eager"
              decoding="async"
            />
          </div>
          <div className="chrome-model" data-chrome-mount aria-hidden="true" />
          <button
            type="button"
            className="chrome-orbit-control"
            data-chrome-orbit
            aria-label={copy.orbitAria}
            title={copy.orbitHint}
          />
        </div>

        {/* Four Choreographed Editorial Story Chapters orbiting around the 3D Chrome B */}
        <div className="story-chapters">
          {copy.chapters.map((ch) => (
            <article key={ch.id} className={`story-chapter story-${ch.id}`} data-story-chapter>
              <h2>
                <span className="hero-line">
                  <span>{ch.line1}</span>
                </span>
                <span className="hero-line">
                  <span>
                    <em>{ch.em}</em>
                  </span>
                </span>
              </h2>
              <p>{ch.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
