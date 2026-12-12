// Kinetic compact 6-screen dark-mode UI showcase controller (#ozellikler).
// Drives directional clip-path curtain wipes + electric-cyan edge sweep between real desktop views,
// synchronized with the 6-module hairline accordion rail and 6-thumbnail filmstrip dock.
// Also provides subtle fine-pointer ambient cobalt rim tracking and gentle scroll-arrival depth.

export function initShowcase() {
  const root = document.querySelector<HTMLElement>("[data-showcase-root]");
  if (!root) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = root.querySelector<HTMLElement>("[data-showcase-stage]");
  const slides = [...root.querySelectorAll<HTMLElement>("[data-sc-slide]")];
  const rows = [...root.querySelectorAll<HTMLButtonElement>("[data-sc-tab]")];
  const thumbs = [...root.querySelectorAll<HTMLButtonElement>("[data-sc-thumb]")];
  const prevBtn = root.querySelector<HTMLButtonElement>("[data-sc-prev]");
  const nextBtn = root.querySelector<HTMLButtonElement>("[data-sc-next]");
  const sweep = root.querySelector<HTMLElement>("[data-sc-sweep]");
  const captionEl = root.querySelector<HTMLElement>("[data-sc-caption]");

  if (!slides.length) return;

  let current = 0;
  let animTimer = 0;

  const activate = (nextIdx: number, dirHint?: 1 | -1) => {
    const total = slides.length;
    const idx = ((nextIdx % total) + total) % total;
    if (idx === current) return;

    const prevIdx = current;
    const dir: 1 | -1 = dirHint ?? (idx > prevIdx ? 1 : -1);
    current = idx;

    root.dataset.active = String(idx);
    root.dataset.dir = dir > 0 ? "next" : "prev";

    if (captionEl) {
      const nextTitle = slides[idx]?.dataset.scTitle;
      if (nextTitle) captionEl.textContent = nextTitle;
    }

    // Update slide states so incoming curtain-wipes cleanly over outgoing
    slides.forEach((sl, i) => {
      sl.classList.remove("is-active", "is-leaving", "is-entering");
      if (i === prevIdx && !reduce) {
        sl.classList.add("is-leaving");
      }
      if (i === idx) {
        sl.classList.add("is-active");
        if (!reduce) {
          // Force reflow so clip-path curtain animation restarts cleanly even on rapid clicks
          void sl.offsetWidth;
          sl.classList.add("is-entering");
        }
      }
    });

    // Trigger razor-thin cyan leading edge sweep across the viewport
    if (sweep && !reduce) {
      sweep.classList.remove("is-sweeping");
      void sweep.offsetWidth;
      sweep.classList.add("is-sweeping");
    }

    window.clearTimeout(animTimer);
    animTimer = window.setTimeout(() => {
      slides.forEach((sl, i) => {
        if (i !== current) sl.classList.remove("is-leaving");
        sl.classList.remove("is-entering");
      });
      sweep?.classList.remove("is-sweeping");
    }, 680);

    // Sync right-hand hairline accordion rail & bottom 6-thumbnail dock
    rows.forEach((btn, i) => {
      const on = i === idx;
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
      btn.closest<HTMLElement>("[data-sc-row]")?.classList.toggle("is-active", on);
    });

    thumbs.forEach((btn, i) => {
      const on = i === idx;
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("is-active", on);
    });
  };

  rows.forEach((btn, idx) => {
    btn.addEventListener("click", () => activate(idx));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        const next = (idx + 1) % rows.length;
        activate(next, 1);
        rows[next].focus();
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = (idx - 1 + rows.length) % rows.length;
        activate(prev, -1);
        rows[prev].focus();
      }
    });
  });

  thumbs.forEach((btn, idx) => {
    btn.addEventListener("click", () => activate(idx));
  });

  prevBtn?.addEventListener("click", () => activate(current - 1, -1));
  nextBtn?.addEventListener("click", () => activate(current + 1, 1));

  // Subtle fine-pointer ambient cobalt rim glow + micro-depth shift inside the viewport frame
  if (stage && !reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let tx = 0.5;
    let ty = 0.5;
    let cx = 0.5;
    let cy = 0.5;
    let raf = 0;

    const tick = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      stage.style.setProperty("--mx", `${(cx * 100).toFixed(1)}%`);
      stage.style.setProperty("--my", `${(cy * 100).toFixed(1)}%`);
      stage.style.setProperty("--rx", `${((0.5 - cy) * 2.2).toFixed(2)}deg`);
      stage.style.setProperty("--ry", `${((cx - 0.5) * 2.6).toFixed(2)}deg`);
      if (Math.abs(tx - cx) > 0.003 || Math.abs(ty - cy) > 0.003) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    stage.addEventListener(
      "pointermove",
      (e) => {
        const r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        if (!raf) raf = requestAnimationFrame(tick);
      },
      { passive: true },
    );

    stage.addEventListener("pointerleave", () => {
      tx = 0.5;
      ty = 0.5;
      if (!raf) raf = requestAnimationFrame(tick);
    });
  }

  // Gentle scroll-arrival lift on the showcase stage (always stays visible; never hides content)
  if (stage && !reduce) {
    let active = false;
    const io = new IntersectionObserver(
      (entries) => {
        active = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(root);

    const onScroll = () => {
      if (!active) return;
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const progress = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
      const y = (1 - progress) * 18;
      const sc = 0.975 + progress * 0.025;
      stage.style.setProperty("--enter-y", `${y.toFixed(1)}px`);
      stage.style.setProperty("--enter-s", sc.toFixed(4));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }
}
