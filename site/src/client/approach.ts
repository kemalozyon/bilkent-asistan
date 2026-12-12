// Interactive numbered Approach / Live Sync switcher (modeled on aerukart.com's 01 / 02 / 03 tablist)
// plus accessible mobile full-screen navigation drawer.

export function initApproachAndNav() {
  // 1. Approach / Live Sync 01 / 02 / 03 tablist switcher
  const root = document.querySelector<HTMLElement>("[data-approach-root]");
  if (root) {
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const panels = [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
    const stage = root.querySelector<HTMLElement>("[data-sync-stage]");

    const select = (idx: number) => {
      const phase = String(idx + 1);
      root.dataset.phase = phase;
      if (stage) stage.dataset.phase = phase;
      tabs.forEach((btn, i) => {
        const active = i === idx;
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      panels.forEach((p, i) => {
        p.hidden = i !== idx;
      });
    };

    tabs.forEach((btn, idx) => {
      btn.addEventListener("click", () => select(idx));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          const next = (idx + 1) % tabs.length;
          select(next);
          tabs[next].focus();
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          const prev = (idx - 1 + tabs.length) % tabs.length;
          select(prev);
          tabs[prev].focus();
        }
      });
    });
  }

  // 2. Mobile navigation drawer toggle
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const nav = document.getElementById("main-navigation");
  if (toggle && nav) {
    const closeMenu = () => {
      document.documentElement.classList.remove("mobile-menu-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    toggle.addEventListener("click", () => {
      const open = document.documentElement.classList.toggle("mobile-menu-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 800) closeMenu();
    });
  }
}
