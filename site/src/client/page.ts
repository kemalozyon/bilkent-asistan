// Page behaviour the kit does not cover: the theme toggle, the language switch remembering its choice,
// download links resolved from the latest GitHub release, copy buttons, and links that pick an
// install tab. Everything works without it: links fall back to the releases page.

const REPO = "kemalozyon/bilkent-asistan";

type AssetKey = "mac-arm" | "mac-intel" | "win" | "linux" | "linux-deb" | "mcpb";
const MATCHERS: Record<AssetKey, RegExp> = {
  "mac-arm": /aarch64\.dmg$/i,
  "mac-intel": /x64\.dmg$/i,
  win: /setup\.exe$/i,
  linux: /\.AppImage$/i,
  "linux-deb": /\.deb$/i,
  mcpb: /\.mcpb$/i,
};

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private window: the choice lasts this page only */
  }
}

function initLang() {
  document.querySelectorAll<HTMLAnchorElement>("[data-lang-switch]").forEach((a) =>
    a.addEventListener("click", (e) => {
      store("lang", a.dataset.langSwitch!);
      // keep the visitor's place on the page
      if (location.hash) {
        e.preventDefault();
        location.href = a.getAttribute("href")! + location.hash;
      }
    }),
  );
}

function detectOs(): { key: AssetKey; label: string } | null {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return { key: "win", label: "Windows" };
  if (/Mac OS X|Macintosh/i.test(ua)) return { key: "mac-arm", label: "macOS" };
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return { key: "linux", label: "Linux" };
  return null;
}

function initDownloads() {
  const os = detectOs();
  // the hero's button and the install section's primary button: both name the visitor's system
  const primaries = [...document.querySelectorAll<HTMLAnchorElement>("[data-hero-download]")];
  primaries.forEach((btn) => {
    const label = btn.querySelector<HTMLElement>("[data-download-label]");
    if (!os || !label || label.dataset.os) return;
    label.dataset.os = os.label;
    const suffix = document.createElement("span");
    suffix.className = "os-suffix";
    suffix.textContent = ` · ${os.label}`;
    label.appendChild(suffix);
  });
  document.querySelectorAll<HTMLAnchorElement>(`[data-asset="${os?.key}"]`).forEach((a) => a.classList.add("is-rec"));

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
    signal: controller.signal,
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel: { assets?: Array<{ name: string; browser_download_url: string }> } | null) => {
      if (!rel?.assets) return;
      const urls: Partial<Record<AssetKey, string>> = {};
      (Object.keys(MATCHERS) as AssetKey[]).forEach((k) => {
        const hit = rel.assets!.find((a) => MATCHERS[k].test(a.name));
        if (hit) urls[k] = hit.browser_download_url;
      });
      document.querySelectorAll<HTMLAnchorElement>("[data-asset]").forEach((a) => {
        const url = urls[a.dataset.asset as AssetKey];
        if (url) a.href = url;
      });
      if (os && urls[os.key]) primaries.forEach((btn) => (btn.href = urls[os.key]!));
    })
    .catch(() => {
      /* offline or rate-limited: links stay on the releases page */
    })
    .finally(() => window.clearTimeout(timer));
}

function initCopy() {
  const lang = document.documentElement.lang;
  document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((b) => {
    const idle = b.textContent;
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy!);
        b.textContent = lang === "en" ? "Copied" : "Kopyalandı";
        window.setTimeout(() => (b.textContent = idle), 1400);
      } catch {
        /* clipboard refused: the command stays selectable */
      }
    });
  });
}

/** the install tabs: arrow keys move between them, the chosen one shows its panel */
function initTabs() {
  document.querySelectorAll<HTMLElement>('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const select = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls") || "");
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
  });
}

/** a link that opens an install tab (the hero's "Add to Claude") selects it on the way */
function initTabLinks() {
  document.querySelectorAll<HTMLAnchorElement>("[data-select-tab]").forEach((a) =>
    a.addEventListener("click", () => document.getElementById(a.dataset.selectTab!)?.click()),
  );
}

/** the bar turns into a solid, blurred strip once the page has left the hero's first frame */
function initBar() {
  const bar = document.querySelector<HTMLElement>(".bar");
  if (!bar) return;
  let on = false;
  const check = () => {
    const next = window.scrollY > 24;
    if (next !== on) bar.classList.toggle("bar--solid", (on = next));
  };
  check();
  window.addEventListener("scroll", check, { passive: true });
}

export function initPage() {
  initBar();
  initTabs();
  initLang();
  initDownloads();
  initCopy();
  initTabLinks();
}
