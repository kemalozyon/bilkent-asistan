import "./styles.css";
import { initPage } from "./client/page";
import { initSmooth } from "./client/smooth";
import { initHeroChrome } from "./client/chrome3d";
import { initApproachAndNav } from "./client/approach";
import { initShowcase } from "./client/showcase";
import { initContact } from "./client/contact";
import { initStoryFilm } from "./client/storyfilm";

type ScrollCraftApi = { layout: () => void };
declare global {
  interface Window {
    ScrollCraft?: { mount: (root?: Element) => ScrollCraftApi };
  }
}

// Production arrives prerendered (scripts/prerender.mjs). Dev mode renders #root once.
async function boot() {
  if (import.meta.env.DEV) {
    const { renderDev } = await import("./dev");
    renderDev();
  }
  initHeroChrome();
  initShowcase();
  initApproachAndNav();
  initPage();
  initContact();

  const sc = window.ScrollCraft;
  const api = sc ? sc.mount(document.body) : null;
  const smooth = initSmooth();
  initStoryFilm(smooth);
  const relayout = () => {
    api?.layout();
    smooth?.resize();
  };
  window.addEventListener("load", relayout, { once: true });
  void document.fonts.ready.then(relayout);
}

void boot();
