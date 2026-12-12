// After `vite build` (client) and `vite build --ssr src/render.tsx --outDir .ssr`: writes the page as
// static HTML, Turkish at /index.html and English at /en/index.html. The kit's scripts run on this
// markup in the browser; React is not shipped to the client.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const { render } = await import(pathToFileURL(path.join(root, ".ssr", "render.js")).href);

// Public address: canonical, og:url, og:image and hreflang must be absolute.
const SITE = "https://bilkent-asistan.kemalozyon.com";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Each page in both languages: [lang, page, output file, path]. TR and EN twins point at each other.
const PAGES = [
  ["tr", "home", "index.html", "/"],
  ["en", "home", "en/index.html", "/en/"],
  ["tr", "story", "hikaye/index.html", "/hikaye/"],
  ["en", "story", "en/story/index.html", "/en/story/"],
];
const pathOf = (page, lang) => PAGES.find((p) => p[0] === lang && p[1] === page)[3];

for (const [lang, page, out, urlPath] of PAGES) {
  const r = render(lang, page);
  const other = lang === "tr" ? "en" : "tr";
  if (!template.includes('<div id="root"></div>')) throw new Error("prerender: the template has no empty #root");
  const html = template
    .replace(/__LANG__/g, lang)
    .replace(/__TITLE__/g, esc(r.title))
    .replace(/__DESCRIPTION__/g, esc(r.description))
    .replace(/__OG_DESCRIPTION__/g, esc(r.ogDescription))
    .replace(/__OG_LOCALE__/g, lang === "tr" ? "tr_TR" : "en_US")
    .replace(/__URL__/g, `${SITE}${urlPath}`)
    .replace(/__ALT_HREF__/g, `${SITE}${pathOf(page, other)}`)
    .replace(/__XDEFAULT__/g, `${SITE}${pathOf(page, "tr")}`)
    .replace(/__SITE__/g, SITE)
    .replace(/__ALT_LANG__/g, other)
    .replace('<div id="root"></div>', r.html);
  const file = path.join(dist, out);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`prerender: ${out} (${lang}, ${(html.length / 1024).toFixed(1)} KB)`);
}
fs.rmSync(path.join(root, ".ssr"), { recursive: true, force: true });
