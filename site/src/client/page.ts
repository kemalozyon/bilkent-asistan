// Page behaviour: active chapter tracking in the header, OS-detected GitHub release links,
// language preference persistence, and copy-to-clipboard buttons.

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
    /* private window */
  }
}

function initLang() {
  document.querySelectorAll<HTMLAnchorElement>("[data-lang-switch]").forEach((a) =>
    a.addEventListener("click", (e) => {
      store("lang", a.dataset.langSwitch!);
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
  const primaries = [...document.querySelectorAll<HTMLAnchorElement>("[data-hero-download]")];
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
      /* offline or unpublished: fallback remains clean releases link */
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
        /* clipboard refused */
      }
    });
  });
}

function initActiveNav() {
  const header = document.querySelector<HTMLElement>(".site-header");
  const hero = document.getElementById("top");
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav-link]")];
  const targets = links
    .map((link) => {
      const id = link.dataset.navLink?.slice(1) ?? "";
      const el = id ? document.getElementById(id) : null;
      return el ? { link, el } : null;
    })
    .filter((x): x is { link: HTMLAnchorElement; el: HTMLElement } => Boolean(x));

  let activeHref = "";
  let scrolled = false;
  const check = () => {
    const y = window.scrollY;
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - 120 : 600;
    const nextScrolled = y > heroEnd;
    if (header && nextScrolled !== scrolled) {
      scrolled = nextScrolled;
      header.classList.toggle("is-scrolled", scrolled);
    }

    const probe = y + window.innerHeight * 0.35;
    let cur = "";
    for (const t of targets) {
      const top = t.el.getBoundingClientRect().top + y;
      if (probe >= top) cur = t.link.dataset.navLink ?? "";
    }
    if (cur !== activeHref) {
      activeHref = cur;
      links.forEach((l) => {
        const on = l.dataset.navLink === cur;
        if (on) l.setAttribute("aria-current", "page");
        else l.removeAttribute("aria-current");
      });
    }
  };

  check();
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check, { passive: true });
}

export function initPage() {
  initActiveNav();
  initLang();
  initDownloads();
  initCopy();
}
