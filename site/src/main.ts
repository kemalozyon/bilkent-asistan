import "./styles.css";
import { initPage } from "./client/page";
import { initSmooth } from "./client/smooth";
import { initTidy } from "./client/tidy";

type ScrollCraftApi = { layout: () => void };
declare global {
  interface Window { ScrollCraft?: { mount: (root?: Element) => ScrollCraftApi } }
}

// In production the page arrives prerendered (scripts/prerender.mjs). The dev server serves the bare
// template, so there React renders it once, synchronously, first. Then page behaviour, the sort
// demo, then the engine, once.
async function boot() {
  if (import.meta.env.DEV) {
    const { renderDev } = await import("./dev");
    renderDev();
  }
  initPage();
  initTidy();
  const sc = window.ScrollCraft;
  if (!sc) return; // engine missing: every act stays in its static, readable state
  const api = sc.mount(document.body);
  const smooth = initSmooth();
  // images and fonts change the page's height after the engine measured it
  const relayout = () => { api.layout(); smooth?.resize(); };
  window.addEventListener("load", relayout, { once: true });
  void document.fonts.ready.then(relayout);
}

void boot();
