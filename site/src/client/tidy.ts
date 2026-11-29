// The signature move. The section is prerendered sorted (data-state="sorted": every note lit, every
// row in the day's list), so without this script, or under reduced motion, it reads finished.
// Here it is reset to "messy" (notes scattered, list empty) and played once when half of it is on
// screen; the Sort button replays it. Each step lights one note's marked words and drops its row
// into the list in the same colour, in the order the notes sit on the desk.

const STEP = 620;

export function initTidy() {
  const root = document.querySelector<HTMLElement>("[data-tidy]");
  if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const btn = root.querySelector<HTMLButtonElement>("[data-tidy-run]");
  const label = btn?.querySelector("span");
  const notes = [...root.querySelectorAll<HTMLElement>(".note")];
  const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")];
  const idle = label?.textContent ?? "";
  let timers: number[] = [];
  let played = false;

  const reset = () => {
    timers.forEach(clearTimeout);
    timers = [];
    root.dataset.state = "messy";
    notes.forEach((n) => n.classList.remove("is-lit"));
    rows.forEach((r) => r.classList.remove("is-in"));
  };

  const play = () => {
    played = true;
    reset();
    if (btn) btn.disabled = true;
    // one frame in the messy state so the transitions run from it
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.dataset.state = "sorting";
      notes.forEach((n, i) => {
        timers.push(window.setTimeout(() => {
          n.classList.add("is-lit");
          rows.find((r) => r.dataset.row === n.dataset.to)?.classList.add("is-in");
        }, 400 + i * STEP));
      });
      timers.push(window.setTimeout(() => {
        root.dataset.state = "sorted";
        if (btn) {
          btn.disabled = false;
          if (label) label.textContent = btn.dataset.again ?? idle;
        }
      }, 400 + notes.length * STEP + 300));
    }));
  };

  reset();
  if (btn) {
    btn.hidden = false;
    btn.addEventListener("click", play);
  }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting) && !played) {
      io.disconnect();
      window.setTimeout(play, 350);
    }
  }, { threshold: 0.45 });
  io.observe(root.querySelector(".tidy__grid") ?? root);
}
