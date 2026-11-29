// Wheel inertia. The engine drives cues, wipes, parallax and the pan rail straight from scrollY and
// smooths only its scrub clips (scrollcraft.js, tick()). A stepped mouse wheel jumps ~100px per notch,
// so without this every short transition lands in two or three hard steps. Lenis turns the wheel into
// a glide by animating window scroll itself; the engine keeps reading scrollY on its own scroll
// listener, so nothing in the engine changes. Touch keeps native scrolling (its momentum is already
// smooth), and reduced motion gets no smoothing at all.
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export function initSmooth(): Lenis | null {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return new Lenis({
    autoRaf: true,
    lerp: 0.085,
    wheelMultiplier: 0.9,
    anchors: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
}
