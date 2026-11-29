import type { ReactNode } from "react";

export const REPO = "kemalozyon/bilkent-asistan";
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const UV_URL = "https://docs.astral.sh/uv/getting-started/installation/";

/** A real icon file in public/assets/icons. */
export function Ic({ name, size = 24, alt = "", className = "" }: { name: string; size?: number; alt?: string; className?: string }) {
  return (
    <img className={`ic${className ? " " + className : ""}`} src={`/assets/icons/${name}.svg`} alt={alt} width={size} height={size} loading="lazy" decoding="async" />
  );
}

/** A lucide glyph fetched as a file; drawn in the text colour through a mask. */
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

/** The download glyph on every download button (the app ships for three systems, so no logo). */
export function Down() {
  return (
    <svg className="down" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.2h10" />
    </svg>
  );
}

/** The product's mark: the app's own green "B" tile, the same one its sidebar shows. */
export function Mark({ size = 28 }: { size?: number }) {
  return <span className="mark" style={{ ["--m" as string]: `${size}px` }} aria-hidden="true">B</span>;
}

/** A framed stage: a real photograph as the ground, the product placed on it. One per section at most. */
export function Stage({ src, pos = "50% 50%", tint, className = "", label, children }: {
  src?: string; pos?: string; tint?: boolean; className?: string; label?: string; children: ReactNode;
}) {
  return (
    <div className={`stage${tint ? " stage--tint" : ""}${className ? " " + className : ""}`} role={label ? "img" : undefined} aria-label={label}>
      {src ? <img className="stage__bg" src={src} alt="" width="1376" height="768" loading="lazy" decoding="async" style={{ objectPosition: pos }} aria-hidden="true" /> : null}
      {children}
    </div>
  );
}

/** One window chrome for every app screenshot on the page. */
export function Window({ title, className = "", src, alt, w = 2360, h = 1520, eager }: {
  title?: ReactNode; className?: string; src: string; alt: string; w?: number; h?: number; eager?: boolean;
}) {
  return (
    <figure className={`win${className ? " " + className : ""}`}>
      <div className="win__bar" aria-hidden="true">
        <span className="win__dots"><i /><i /><i /></span>
        {title ? <span className="win__title">{title}</span> : null}
      </div>
      <img src={src} alt={alt} width={w} height={h} loading={eager ? "eager" : "lazy"} decoding="async" />
    </figure>
  );
}

/** A notification as macOS shows it. */
export function Toast({ t, time, b, className = "" }: { t: string; time: string; b: string; className?: string }) {
  return (
    <div className={`toast${className ? " " + className : ""}`}>
      <Mark size={34} />
      <div className="toast__text">
        <b>{t}<time>{time}</time></b>
        <span>{b}</span>
      </div>
    </div>
  );
}
