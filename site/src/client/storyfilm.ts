// The story page (/hikaye/, /en/story/). The engine scrubs the captionless film from scroll; this file
// adds what is bespoke to the page:
// - subtitles as real page text, read off the clip's own clock every frame, so they can never drift
//   from the picture whatever the engine's scroll-to-time mapping or lerp does;
// - the peak scene (campus) slowed in the scroll cut; the clock is mapped back to film time (filmTime)
//   and the subtitle switches to display type while it plays;
// - a chapter rail that jumps the scroll to a scene, using the engine's full-life clip mapping;
// - a <dialog> player for watching with sound (the trigger is a plain link to the file without JS).
import type Lenis from "lenis";
import { filmTime, PEAK, SCENES } from "../story/cues";

export function initStoryFilm(smooth: Lenis | null) {
  initDialog();
  const stage = document.querySelector<HTMLElement>("[data-ps-film]");
  const act = stage?.closest<HTMLElement>("section");
  const video = stage?.querySelector<HTMLVideoElement>("video[data-sc-scrub]");
  const sub = stage?.querySelector<HTMLElement>("[data-ps-subtitle] span");
  const chapter = stage?.querySelector<HTMLElement>("[data-ps-chapter]");
  if (!stage || !act || !video || !sub || !chapter) return;

  const lang = document.documentElement.lang === "en" ? "en" : "tr";
  const buttons = [...stage.querySelectorAll<HTMLButtonElement>("[data-ps-jump]")];
  const names = buttons.map((b) => b.querySelector(".ps-rail-name")?.textContent ?? "");
  const cues = SCENES.flatMap((s) => s.cues);
  let lastCue = -2;
  let lastScene = -1;
  let live = false;

  const cueAt = (t: number) => {
    for (let i = cues.length - 1; i >= 0; i--) {
      if (t >= cues[i].start) {
        const until = i < cues.length - 1 ? cues[i + 1].start : cues[i].end + 1.2;
        return t < until ? i : -1;
      }
    }
    return -1;
  };
  const sceneAt = (t: number) => {
    let idx = 0;
    SCENES.forEach((s, i) => {
      if (t >= s.start + 0.3) idx = i;
    });
    return idx;
  };

  const frame = () => {
    if (!live) return;
    const t = filmTime(video.currentTime || 0);
    const ci = cueAt(t);
    if (ci !== lastCue) {
      lastCue = ci;
      sub.textContent = ci >= 0 ? cues[ci][lang] : "";
      sub.parentElement!.classList.toggle("is-empty", ci < 0);
    }
    stage.classList.toggle("is-peak", t >= PEAK.start && t < PEAK.end);
    const si = sceneAt(t);
    if (si !== lastScene) {
      lastScene = si;
      chapter.textContent = names[si];
      buttons.forEach((b, i) => b.toggleAttribute("aria-current", i === si));
    }
    requestAnimationFrame(frame);
  };

  new IntersectionObserver(
    ([entry]) => {
      const was = live;
      live = entry.isIntersecting;
      if (live && !was) requestAnimationFrame(frame);
    },
    { rootMargin: "100px 0px" },
  ).observe(act);

  // The engine maps the clip across the stage's whole visible life (scrollcraft.js tick(): from one
  // viewport before the pin to its end, clamped to real scroll). Invert that to land on a clip time.
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      const clip = Number(b.dataset.psJump);
      const duration = video.duration || 156.97;
      const vh = innerHeight;
      const top = act.getBoundingClientRect().top + scrollY;
      const maxY = document.documentElement.scrollHeight - vh;
      const startY = top - Math.min(vh, top);
      const endY = Math.min(top + act.offsetHeight, maxY);
      const y = startY + (clip / duration) * (endY - startY);
      if (smooth) smooth.scrollTo(y, { duration: 1.1 });
      else scrollTo({ top: y, behavior: "auto" });
    }),
  );
}

function initDialog() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-ps-dialog]");
  const video = dialog?.querySelector("video");
  if (!dialog || !video || typeof dialog.showModal !== "function") return;
  document.querySelectorAll<HTMLAnchorElement>("[data-ps-watch]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      dialog.showModal();
      void video.play().catch(() => undefined);
    }),
  );
  dialog.querySelector("[data-ps-dialog-close]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => video.pause());
}
