// Cloudflare Worker: serves the static site (dist/) and handles one endpoint, POST /api/contact,
// which forwards the contact form to Kemal's inbox through Resend's email API.
// The Resend key and the addresses live in Worker secrets, never in the repo or the browser:
//   npx wrangler secret put RESEND_API_KEY  (resend.com/api-keys)
//   npx wrangler secret put CONTACT_TO      (where messages arrive)
//   npx wrangler secret put CONTACT_FROM    (a verified Resend sender, or onboarding@resend.dev)
// Works with JS (fetch, JSON) and without JS (plain form POST, answered with a 303 redirect).

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
}

const RESEND_URL = "https://api.resend.com/emails";
const MIN_FILL_MS = 3000; // faster than this is a bot
const LIMITS = { name: 100, email: 200, message: 5000, minMessage: 10 };
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

type Fields = { name: string; email: string; message: string; lang: "tr" | "en"; website: string; t: number | null };
type Outcome = { ok: true } | { ok: false; status: number; error: "invalid" | "forbidden" | "config" | "upstream" | "method" };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") return handleContact(request, env, url);
    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request: Request, env: Env, url: URL): Promise<Response> {
  const isForm = (request.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded");
  let fields: Fields | null = null;
  let outcome: Outcome;

  if (request.method !== "POST") {
    outcome = { ok: false, status: 405, error: "method" };
  } else if (!sameOrigin(request, url)) {
    outcome = { ok: false, status: 403, error: "forbidden" };
  } else {
    fields = await readFields(request, isForm);
    outcome = fields ? await deliver(fields, env) : { ok: false, status: 400, error: "invalid" };
  }

  if (isForm) {
    const base = fields?.lang === "en" ? "/en/" : "/";
    const flag = outcome.ok ? "sent" : "error";
    return Response.redirect(`${url.origin}${base}?contact=${flag}#iletisim`, 303);
  }
  return Response.json(outcome.ok ? { ok: true } : { ok: false, error: outcome.error }, {
    status: outcome.ok ? 200 : outcome.status,
    headers: { "cache-control": "no-store" },
  });
}

function sameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // some browsers omit it on same-origin form posts
  try {
    return new URL(origin).host === url.host;
  } catch {
    return false;
  }
}

async function readFields(request: Request, isForm: boolean): Promise<Fields | null> {
  let raw: Record<string, unknown>;
  try {
    raw = isForm ? Object.fromEntries((await request.formData()).entries()) : await request.json();
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const str = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");
  const name = str("name").replace(/[\r\n]+/g, " ");
  const email = str("email");
  const message = str("message");
  const t = Number(str("t") || raw.t);
  if (!name || name.length > LIMITS.name) return null;
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) return null;
  if (message.length < LIMITS.minMessage || message.length > LIMITS.message) return null;
  return { name, email, message, lang: str("lang") === "en" ? "en" : "tr", website: str("website"), t: t > 0 ? t : null };
}

async function deliver(f: Fields, env: Env): Promise<Outcome> {
  // Honeypot filled or submitted inhumanly fast: answer "ok" so the bot learns nothing, send nothing.
  if (f.website || (f.t !== null && Date.now() - f.t < MIN_FILL_MS)) return { ok: true };
  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error("contact: missing RESEND_API_KEY / CONTACT_TO / CONTACT_FROM secret");
    return { ok: false, status: 500, error: "config" };
  }
  const body = {
    from: `Bilkent Asistan · Site <${env.CONTACT_FROM}>`,
    to: [env.CONTACT_TO],
    reply_to: [f.email],
    subject: `Bilkent Asistan iletişim: ${f.name}`,
    html: emailHtml(f),
  };
  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(`contact: Resend ${res.status} ${(await res.text()).slice(0, 300)}`);
    return { ok: false, status: 502, error: "upstream" };
  }
  return { ok: true };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function emailHtml(f: Fields): string {
  return `<!doctype html><html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
<p style="margin:0 0 4px"><b>${esc(f.name)}</b> &lt;${esc(f.email)}&gt;</p>
<p style="margin:0 0 16px;color:#666;font-size:13px">bilkent-asistan sitesi iletişim formu · dil: ${f.lang}</p>
<div style="white-space:pre-wrap;border-left:3px solid #2f6b47;padding-left:12px">${esc(f.message)}</div>
<p style="margin-top:20px;color:#666;font-size:13px">Yanıtla dediğinde doğrudan gönderene gider.</p>
</body></html>`;
}
