// Act 5, "ways in": every card arrives, not only the one that pans in from off screen. The rail is
// short on a wide screen (it overflows by ~0.7 of a viewport at 1440), so the first cards are already
// on screen when the pin starts; settling them on a fixed slice of --sc-p made them sit half there
// and finish unseen. Here each card gets its own start: the moment its left edge crosses 88% of the
// viewport, but never before its turn in the sequence, so cards already on screen still arrive one
// after another. The result is written as --v (0..1) on the card; the page CSS turns it into the
// card's rise and its mock's inner motion. Bespoke JS reading --sc-p, like the fold; the engine is
// never edited. Reduced motion and no-JS keep the prerendered, fully visible cards.

type ScrollCraftApi = { layout: () => void };

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
// must match data-sc-pan on the rail (src/components/Ways.tsx)
const PAN_EXTRA = 0.06;
const ENTER_AT = 0.88;
const FIRST = 0.03;
const STEP = 0.09;
const SETTLE = 0.2;

export function initWays(): ((api: ScrollCraftApi) => void) | null {
  const sec = document.querySelector<HTMLElement>("#kullan");
  const rail = sec?.querySelector<HTMLElement>(".ways__rail");
  if (!sec || !rail) return null;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  // On a phone the rail overflows by ~3 viewports, so at the desktop span the cards (and the text on
  // them) slide across faster than they can be read. Give the pan more scroll there; set before the
  // engine mounts, so it measures the act at this span.
  if (matchMedia("(max-width: 860px)").matches) sec.setAttribute("data-sc-span", "5");

  const cards = [...rail.querySelectorAll<HTMLElement>(".ways__item:not(.ways__intro)")];
  let starts: number[] = [];
  const measure = () => {
    const vw = document.documentElement.clientWidth;
    const travel = Math.max((rail.scrollWidth - vw) * (1 + PAN_EXTRA), 1);
    // a card that only enters at the very end of the pan still has to finish before the pin lets go
    starts = cards.map((c, k) => Math.min(Math.max((c.offsetLeft - ENTER_AT * vw) / travel, FIRST + k * STEP), 1 - SETTLE - 0.02));
    last = -1;
  };

  let last = -1;
  const apply = (p: number) => {
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    cards.forEach((c, k) => c.style.setProperty("--v", ease(clamp((p - starts[k]) / SETTLE)).toFixed(4)));
  };

  return () => {
    sec.classList.add("ways--live");
    measure();
    new ResizeObserver(measure).observe(document.body);
    void document.fonts.ready.then(measure);
    const tick = () => {
      const p = parseFloat(sec.style.getPropertyValue("--sc-p"));
      apply(Number.isNaN(p) ? 0 : p);
      requestAnimationFrame(tick);
    };
    tick();
  };
}
