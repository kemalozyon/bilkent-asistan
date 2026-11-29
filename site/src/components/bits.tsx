import type { ReactNode } from "react";

export const REPO = "kemalozyon/bilkent-asistan";
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const UV_URL = "https://docs.astral.sh/uv/getting-started/installation/";

/** The kit's drawn arrow for the primary button (motion.js draws it on hover). */
export function Arrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

/** A real icon file fetched by icons.mjs into public/assets/icons. */
export function Ic({ name, size = 24, alt = "", className = "" }: { name: string; size?: number; alt?: string; className?: string }) {
  const ink = ["openai", "ollama", "apple", "github"].includes(name) ? " ic-ink" : "";
  return (
    <img
      className={`ic${ink}${className ? " " + className : ""}`}
      src={`/assets/icons/${name}.svg`}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  );
}

/** A lucide glyph fetched as a file; drawn in the text colour through a mask (page CSS). */
export function Glyph({ name, size = 20 }: { name: string; size?: number }) {
  return <span className="glyph" style={{ ["--g" as string]: `url(/assets/icons/ui-${name}.svg)`, ["--gs" as string]: `${size}px` }} aria-hidden="true" />;
}

export function Check() {
  return (
    <svg className="tick" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
    </svg>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="muted">{children}</span>;
}

/** The act's number and name, the same small line above every heading on the page. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="sc-label eyebrow">{children}</p>;
}

/** The photographic ground under a UI act: one of the page's own frames, darkened and blurred, so the
 *  product surfaces sit in the same world as the filmed acts instead of on a flat black page. */
export function Ground({ src, pos = "50% 50%" }: { src: string; pos?: string }) {
  return (
    <div className="ground" aria-hidden="true">
      <img src={src} alt="" width="1376" height="768" loading="lazy" decoding="async" style={{ objectPosition: pos }} />
    </div>
  );
}

/** One window chrome for every piece of product UI on the page (real screenshots and drawn mocks). */
export function Window({ title, className = "", children }: { title?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`win${className ? " " + className : ""}`}>
      <div className="win__bar" aria-hidden="true">
        <span className="win__dots"><i /><i /><i /></span>
        {title ? <span className="win__title">{title}</span> : null}
      </div>
      <div className="win__body">{children}</div>
    </div>
  );
}
