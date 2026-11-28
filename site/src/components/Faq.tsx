import type { SiteCopy } from "../i18n/translations";
import { useReveal } from "../hooks/useReveal";

interface FaqProps {
  copy: SiteCopy["faq"];
}

export function Faq({ copy }: FaqProps) {
  const { ref, visible } = useReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`section-reveal ${visible ? "is-visible" : ""}`}
      id="sss"
    >
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2>{copy.title}</h2>
        </div>
        <div className="faq">
          {copy.items.map((item, idx) => (
            <details
              key={item.question}
              className="reveal-item"
              style={{ transitionDelay: `${idx * 55}ms` }}
            >
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
