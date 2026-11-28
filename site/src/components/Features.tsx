import type { SiteCopy } from "../i18n/translations";
import { useReveal } from "../hooks/useReveal";
import { Tilt3D } from "./Tilt3D";
import {
  BellIcon,
  CalculatorIcon,
  CalendarIcon,
  ChatIcon,
  ClockIcon,
  MailIcon,
} from "./Icons";

const FEATURE_ICONS = [
  ClockIcon,
  BellIcon,
  CalculatorIcon,
  CalendarIcon,
  MailIcon,
  ChatIcon,
];

interface FeaturesProps {
  copy: SiteCopy["features"];
}

export function Features({ copy }: FeaturesProps) {
  const { ref, visible } = useReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`alt section-reveal ${visible ? "is-visible" : ""}`}
      id="ozellikler"
    >
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2>{copy.title}</h2>
          <p className="lead">{copy.lead}</p>
        </div>
        <div className="grid">
          {copy.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[idx];
            return (
              <Tilt3D
                key={item.title}
                className={`card reveal-item ${item.warm ? "warm" : ""}`}
                maxTilt={4}
                style={{ transitionDelay: `${idx * 50}ms` }}
              >
                <div className="card-3d-inner">
                  <div className="ico">
                    <Icon />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {item.tags && (
                    <div className="tags">
                      {item.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </Tilt3D>
            );
          })}
        </div>
      </div>
    </section>
  );
}
