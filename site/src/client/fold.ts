// The signature move, "the fold" (scrollcraft BRIEF.md): the act's scroll progress IS the sync.
// The prerendered markup is the finished state (every record read and marked, the brief complete).
// On a wide screen with motion allowed, initFold() turns the section into the page's longest pinned
// act BEFORE the engine mounts (so the engine measures it as one), and returns a hook that starts the
// drive once the engine is up. Bespoke JS reading --sc-p, which the engine publishes on the act; the
// engine itself is never edited.
//   q 0.00-0.30  read:     each source's rows tick as read, the counter climbs to its total
//   q 0.32-0.58  compare:  the marks appear (new, moved, grade), mass mail is struck through
//   q 0.60-1.00  brief:    a packet (a small bar, no text) carries each row that matters from its
//                          source to its line in the brief; the line appears when it lands
// The act's ground (the panel, every source row, the brief's frame) is there from the first frame,
// so the stage is never empty before the pin (devices.md, "ground or greet").

type ScrollCraftApi = { layout: () => void };

const LIVE_MQ = "(min-width: 1024px) and (min-height: 700px)";
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
// q runs over the pinned travel, with a short held start and a held finish for the copy to land
const Q_FROM = 0.04;
const Q_TO = 0.88;

export function initFold(): ((api: ScrollCraftApi) => void) | null {
  const sec = document.querySelector<HTMLElement>("[data-fold]");
  if (!sec) return null;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia(LIVE_MQ).matches) return null;

  sec.setAttribute("data-sc-act", "pin");
  sec.setAttribute("data-sc-span", "3.6");
  sec.setAttribute("data-sc-drift", "#0b0d10");
  sec.querySelector(".fold__stage")?.setAttribute("data-sc-stage", "");
  sec.classList.add("fold--live");
  // the narrow, static fold reveals its parts on entry; the live one is the ground from the first frame
  sec.querySelectorAll("[data-sc-in], [data-sc-stagger]").forEach((el) => { el.removeAttribute("data-sc-in"); el.removeAttribute("data-sc-stagger"); });

  const recs = [...sec.querySelectorAll<HTMLElement>(".fold__rec")];
  const lines = [...sec.querySelectorAll<HTMLElement>(".fold__line")];
  const steps = [...sec.querySelectorAll<HTMLElement>("[data-fold-step]")];
  const bsecs = [...sec.querySelectorAll<HTMLElement>("[data-bsec]")];
  const counts = new Map([...sec.querySelectorAll<HTMLElement>("[data-fold-count]")].map((el) => [el, Number(el.textContent)] as const));
  const briefN = sec.querySelector<HTMLElement>(".fold__brief-n b");
  const byId = new Map(recs.map((r) => [r.dataset.rec!, r]));
  const surface = sec.querySelector<HTMLElement>(".fold__surface")!;

  // one packet per brief line, in the panel's own coordinates
  const packets = lines.map(() => {
    const p = document.createElement("i");
    p.className = "fold__packet";
    p.setAttribute("aria-hidden", "true");
    surface.appendChild(p);
    return p;
  });
  let paths: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const measure = () => {
    const s = surface.getBoundingClientRect();
    paths = lines.map((l) => {
      const src = byId.get(l.dataset.from!);
      const b = l.getBoundingClientRect();
      const a = src ? src.getBoundingClientRect() : b;
      return { x0: a.left - s.left + 10, y0: a.top - s.top + 14, x1: b.left - s.left, y1: b.top - s.top + b.height / 2 };
    });
  };

  let last = -1;
  const apply = (p: number) => {
    const q = span(p, Q_FROM, Q_TO);
    if (Math.abs(q - last) < 0.0005) return;
    last = q;
    const t1 = span(q, 0, 0.3);
    const t2 = span(q, 0.32, 0.58);
    const t3 = span(q, 0.6, 1);
    const step = q < 0.31 ? 0 : q < 0.6 ? 1 : 2;
    steps.forEach((s, i) => {
      s.classList.toggle("is-on", i === step);
      s.classList.toggle("is-done", i < step || q >= 1);
    });

    const n = recs.length;
    recs.forEach((r, i) => {
      r.classList.toggle("is-read", t1 * n > i + 0.5);
      r.classList.toggle("is-marked", t2 * n > i + 0.5);
    });
    counts.forEach((total, el) => {
      el.textContent = String(Math.round(total * (el.dataset.foldCount === "read" ? t1 : t2)));
    });

    lines.forEach((l, i) => {
      const e = ease(span(t3, i * 0.07, i * 0.07 + 0.5));
      const pth = paths[i];
      const pk = packets[i];
      if (pth && e > 0 && e < 1) {
        pk.style.opacity = "1";
        pk.style.transform = `translate(${(pth.x0 + (pth.x1 - pth.x0) * e).toFixed(1)}px, ${(pth.y0 + (pth.y1 - pth.y0) * e).toFixed(1)}px)`;
      } else pk.style.opacity = "0";
      l.style.opacity = e >= 0.92 ? "1" : "0";
    });
    bsecs.forEach((b, i) => b.classList.toggle("is-shown", t3 > i * 0.07));
    if (briefN) briefN.textContent = String(Math.round(lines.length * t3));
  };

  return (api) => {
    const ready = () => {
      api.layout();
      measure();
      last = -1;
    };
    new ResizeObserver(ready).observe(document.body);
    void document.fonts.ready.then(ready);
    ready();
    const tick = () => {
      const p = parseFloat(sec.style.getPropertyValue("--sc-p"));
      if (!Number.isNaN(p)) apply(p);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
}
