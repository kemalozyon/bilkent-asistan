import type { ReactNode } from "react";

export const REPO = "kemalozyon/bilkent-asistan";
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const UV_URL = "https://docs.astral.sh/uv/getting-started/installation/";

/** A real icon file in public/assets/icons. */
export function Ic({ name, size = 20, alt = "", className = "" }: { name: string; size?: number; alt?: string; className?: string }) {
  return (
    <img
      className={`ic${className ? " " + className : ""}`}
      src={`/assets/icons/${name}.svg`}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  );
}

/** A lucide glyph fetched as a local SVG file; drawn in currentColor through a mask. */
export function Glyph({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <span
      className="glyph"
      style={{ ["--g" as string]: `url(/assets/icons/ui-${name}.svg)`, ["--gs" as string]: `${size}px` }}
      aria-hidden="true"
    />
  );
}

export function SourceIcon({ src, size = 16 }: { src: "moodle" | "stars" | "mail"; size?: number }) {
  if (src === "moodle") return <Ic name="moodle" size={size} />;
  if (src === "stars") return <Glyph name="graduation-cap" size={size} />;
  return <Glyph name="mail" size={size} />;
}

/** Sharp architectural geometric "B" brand mark echoing the Blender 3D sculptural emblem. */
export function BrandMark({ size = 34 }: { size?: number }) {
  const h = Math.round(size * 1.25);
  return (
    <svg className="brand-svg" width={size} height={h} viewBox="0 0 36 45" fill="none" aria-hidden="true">
      {/* Left chamfered spine */}
      <path d="M2 7.5L7.5 2H13.5V43H2V7.5Z" fill="currentColor" />
      {/* Precision cyan core seam */}
      <rect x="14.5" y="4" width="2" height="37" fill="#17c1fe" />
      {/* Upper bowl */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.5 2H24.5C30.3 2 34 6.2 34 11.8C34 17.4 30.3 21.5 24.5 21.5H17.5V2ZM21.8 7.5V16H24.2C26.9 16 28.6 14.3 28.6 11.8C28.6 9.3 26.9 7.5 24.2 7.5H21.8Z"
        fill="currentColor"
      />
      {/* Lower bowl (optically wider) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.5 23.2H25.2C31.5 23.2 35.5 27.6 35.5 33.1C35.5 38.6 31.5 43 25.2 43H17.5V23.2ZM21.8 28.7V37.5H24.9C27.8 37.5 29.8 35.7 29.8 33.1C29.8 30.5 27.8 28.7 24.9 28.7H21.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Crisp northeast arrow icon matching aerukart.com. */
export function ArrowNE({ className = "arrow-icon" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M7 17L17 7M17 7H8M17 7V16" strokeLinecap="square" />
    </svg>
  );
}

export function Check() {
  return (
    <svg className="tick" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.2 8.4 3 3 6.6-6.8" />
    </svg>
  );
}

export function Down() {
  return (
    <svg className="down" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.2h10" />
    </svg>
  );
}

/** Rolling vertical split-character hover label (exact aerukart.com micro-interaction, accessible to screen readers). */
export function RollText({ text, children }: { text: string; children?: ReactNode }) {
  const chars = [...text];
  return (
    <span className="roll-text">
      <span className="sr-only">{text}</span>
      <span className="roll-track" aria-hidden="true">
        {chars.map((ch, idx) => (
          <span
            key={idx}
            className="roll-char"
            style={{ ["--i" as string]: idx }}
          >
            <span>{ch === " " ? "\u00A0" : ch}</span>
            <span>{ch === " " ? "\u00A0" : ch}</span>
          </span>
        ))}
      </span>
      {children}
    </span>
  );
}
