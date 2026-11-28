import type { SiteCopy } from "../i18n/translations";
import { DownloadIcon, SparkIcon } from "./Icons";
import { HeroScene3D } from "./HeroScene3D";
import { Tilt3D } from "./Tilt3D";

interface HeroProps {
  isDark: boolean;
  heroCopy: SiteCopy["hero"];
  mockCopy: SiteCopy["mock"];
  osLabel: string | null;
  heroHref: string;
  onSelectClaudeTab: () => void;
}

export function Hero({
  isDark,
  heroCopy,
  mockCopy,
  osLabel,
  heroHref,
  onSelectClaudeTab,
}: HeroProps) {
  const downloadLabel = osLabel ? `${heroCopy.download} · ${osLabel}` : heroCopy.download;

  return (
    <section className="hero">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-wash" />
        <HeroScene3D isDark={isDark} />
      </div>

      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="badge">
            <b>{heroCopy.badge1}</b>
            <span>{heroCopy.badge2}</span>
          </div>
          <h1>
            {heroCopy.titleBefore}
            <em>{heroCopy.titleAccent}</em>
          </h1>
          <p className="lead">{heroCopy.lead}</p>
          <div className="cta">
            <a className="btn btn-primary" href={heroHref}>
              <DownloadIcon />
              <span>{downloadLabel}</span>
            </a>
            <a
              className="btn btn-ghost"
              href="#kurulum"
              onClick={onSelectClaudeTab}
            >
              <SparkIcon />
              <span>{heroCopy.claude}</span>
            </a>
          </div>
          <p className="hint">{heroCopy.hint}</p>
        </div>

        <div className="hero-visual">
          <Tilt3D className="mock-stage" maxTilt={5}>
            <div className="mock" aria-label={heroCopy.mockAria} role="img">
              <div className="mock-bar">
                <i />
                <i />
                <i />
                <span>bilkent brief</span>
              </div>
              <div className="mock-body">
                <span className="p">$</span> bilkent brief{"\n"}
                <span className="h">{mockCopy.title}</span>
                {"\n\n"}
                <span className="d">{mockCopy.today}</span>
                {"\n"}
                {"  10:30  MATH 225  B-Z05\n"}
                {"  13:30  CS 202    EE-01 "}
                <span className="r">{mockCopy.cancel}</span>
                {"\n\n"}
                <span className="d">{mockCopy.exams}</span>
                {"\n  "}
                {mockCopy.exam1}
                {"\n\n"}
                <span className="d">{mockCopy.due}</span>
                {"\n  "}
                {mockCopy.due1}
                {"  "}
                <span className="r">{mockCopy.notsub}</span>
                {"\n\n"}
                <span className="d">{mockCopy.new}</span>
                {"\n  "}
                <span className="g">+</span> {mockCopy.new1}
                {"\n  "}
                <span className="g">~</span> {mockCopy.new2}
                {"\n\n"}
                <span className="d">{mockCopy.att}</span>
                {"\n  "}
                {mockCopy.att1}
              </div>
            </div>
          </Tilt3D>
        </div>
      </div>
    </section>
  );
}
