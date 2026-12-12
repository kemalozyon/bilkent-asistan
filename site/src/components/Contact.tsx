import type { Lang, SiteCopy } from "../i18n/translations";
import { Check, RollText } from "./bits";

/** Act 7b (#iletisim): Aeruk-inspired sharp 10-column dark contact section posting to /api/contact (Resend). */
export function Contact({ copy, lang }: { copy: SiteCopy["contact"]; lang: Lang }) {
  return (
    <section id="iletisim" className="contact-section section-pad" aria-labelledby="contact-h">
      <div className="contact-details">
        <div className="contact-other">
          <h2 id="contact-h">
            {copy.h2Line1}
            <br />
            <em>{copy.h2Em}</em>
          </h2>
          <p className="contact-lede">{copy.lede}</p>
          <p className="contact-anon">{copy.anon}</p>
          <ul className="contact-reasons">
            {copy.reasons.map((r) => (
              <li key={r}>
                <Check />
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <p className="contact-form-note">{copy.fine}</p>
        </div>

        <form
          className="contact-form"
          action="/api/contact"
          method="post"
          data-contact-form
          data-msg-sending={copy.sending}
          data-msg-ok={copy.ok}
          data-msg-err={copy.err}
          data-msg-rate={copy.rate}
          data-reveal
        >
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="t" value="" data-contact-t />

          <div className="contact-honeypot" aria-hidden="true">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="contact-form-row">
            <div className="contact-field">
              <label htmlFor="c-name">
                {copy.name} <span className="contact-optional">{copy.optional}</span>
              </label>
              <input id="c-name" type="text" name="name" maxLength={100} autoComplete="name" />
            </div>
            <div className="contact-field">
              <label htmlFor="c-email">
                {copy.email} <span className="contact-optional">{copy.optional}</span>
              </label>
              <input id="c-email" type="email" name="email" maxLength={200} autoComplete="email" inputMode="email" />
            </div>
          </div>

          <div className="contact-field">
            <label htmlFor="c-msg">{copy.message}</label>
            <textarea
              id="c-msg"
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              placeholder={copy.messagePh}
            />
          </div>

          <div className="contact-form-submit">
            <button type="submit" className="button button-blue">
              <RollText text={copy.submit} />
            </button>
          </div>
          <p className="contact-form-status" role="status" aria-live="polite" data-contact-status />
        </form>
      </div>
    </section>
  );
}
