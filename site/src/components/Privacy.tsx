import type { Lang, SiteCopy } from "../i18n/translations";
import { useReveal } from "../hooks/useReveal";
import { CheckIcon } from "./Icons";
import { PrivacyVault3D } from "./PrivacyVault3D";

interface PrivacyProps {
  lang: Lang;
  copy: SiteCopy["privacy"];
}

export function Privacy({ lang, copy }: PrivacyProps) {
  const { ref, visible } = useReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`section-reveal ${visible ? "is-visible" : ""}`}
      id="gizlilik"
    >
      <div className="wrap split">
        <div className="privacy-intro">
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2>{copy.title}</h2>
          <p className="lead">{copy.lead}</p>
          <PrivacyVault3D lang={lang} />
        </div>
        <ul className="checks">
          {copy.items.map((item, idx) => (
            <li
              key={item.title}
              className="reveal-item"
              style={{ transitionDelay: `${idx * 75}ms` }}
            >
              <span className="check-badge">
                <CheckIcon />
              </span>
              <div>
                <b>{item.title}</b>
                <span>{item.description}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
