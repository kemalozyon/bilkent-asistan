import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Bridge } from "../bridge";
import { Api, type Confirmation, httpBridge } from "../httpBridge";
import { ChangesView } from "../views/Changes";
import { GpaView } from "../views/Gpa";
import { GradeView } from "../views/Grade";
import { WeekView } from "../views/Week";

type Tab = "week" | "grade" | "gpa" | "changes" | "settings";
const TABS: Array<[Tab, string]> = [
  ["week", "Hafta"],
  ["grade", "Not hesabı"],
  ["gpa", "GPA"],
  ["changes", "Değişiklikler"],
  ["settings", "Kurulum"],
];

interface SetupStatus {
  moodle: boolean;
  mail: boolean;
  stars_session: boolean;
}
interface Course {
  id: number;
  label: string;
  name: string;
}
interface SyncResult {
  ok: boolean;
  runs: Array<{ command: string; ok: boolean; output: string }>;
}

function useConfirmDialog() {
  const [pending, setPending] = useState<Confirmation | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const ask = useCallback((c: Confirmation) => new Promise<boolean>((resolve) => {
    resolver.current = resolve;
    setPending(c);
  }), []);
  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setPending(null);
  };
  const dialog = pending && (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <p>{pending.summary}</p>
        <div className="row end">
          <button onClick={() => answer(false)}>Vazgeç</button>
          <button className="primary" onClick={() => answer(true)} autoFocus>Kaydet</button>
        </div>
      </div>
    </div>
  );
  return { ask, dialog };
}

function CredentialForm({ title, userLabel, onSubmit, note }: {
  title: string; userLabel: string; note?: string;
  onSubmit: (user: string, password: string) => Promise<{ ok: boolean; message: string }>;
}) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await onSubmit(user, password);
      setMsg(r);
      if (r.ok) setPassword("");
    } catch (err) {
      setMsg({ ok: false, message: String(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="card" onSubmit={submit}>
      <h3>{title}</h3>
      {note && <p className="muted">{note}</p>}
      <label>{userLabel}<input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" required /></label>
      <label>Şifre<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      <div className="row">
        <button className="primary" disabled={busy}>{busy ? "Deneniyor…" : "Kaydet"}</button>
        {msg && <span className={msg.ok ? "ok" : "error"}>{msg.message}</span>}
      </div>
    </form>
  );
}

function Settings({ api, status, refresh }: { api: Api; status: SetupStatus | null; refresh: () => void }) {
  const [starsMsg, setStarsMsg] = useState<string | null>(null);
  const post = (path: string) => async (username: string, password: string) => {
    const r = await api.request<{ ok: boolean; message: string }>("POST", path, { username, password });
    refresh();
    return r;
  };
  const stars = async () => {
    setStarsMsg("Tarayıcı açılıyor; şifreni ve doğrulama kodunu pencereye gir (en çok 5 dk)…");
    const r = await api.request<{ ok: boolean; message: string }>("POST", "/setup/stars");
    setStarsMsg(r.message);
    refresh();
  };
  return (
    <main>
      <p className="muted">Veriler yalnızca bu bilgisayarda tutulur; şifreler işletim sisteminin keychain'ine gider.</p>
      <CredentialForm title={`Moodle ${status?.moodle ? "✓" : ""}`} userLabel="Moodle kullanıcı adı"
                      note="Şifre saklanmaz; yalnızca Moodle'ın verdiği token keychain'e yazılır."
                      onSubmit={post("/setup/moodle")} />
      <CredentialForm title={`Okul maili ${status?.mail ? "✓" : ""}`} userLabel="Bilkent mail adresi"
                      note="Salt okunur: okundu işareti bile değişmez, mail gönderilmez."
                      onSubmit={post("/setup/mail")} />
      <div className="card">
        <h3>STARS {status?.stars_session ? "✓" : ""}</h3>
        <p className="muted">Giriş her seferinde sende: görünür bir tarayıcı açılır, araç hiçbir alana yazmaz.</p>
        <div className="row"><button onClick={stars}>STARS'a giriş yap</button>{starsMsg && <span>{starsMsg}</span>}</div>
      </div>
    </main>
  );
}

function GradeTab({ api, bridge }: { api: Api; bridge: (defaults: Record<string, Record<string, unknown>>) => Bridge }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState("");
  useEffect(() => {
    void api.request<{ courses: Course[] }>("GET", "/courses").then((r) => {
      setCourses(r.courses);
      if (r.courses.length) setCourse((c) => c || r.courses[0].label);
    });
  }, [api]);
  const b = useMemo(() => bridge({ calc_needed_grade: { course } }), [bridge, course]);
  return (
    <>
      <div className="toolbar">
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Ders">
          {courses.map((c) => <option key={c.id} value={c.label}>{c.label} · {c.name}</option>)}
        </select>
      </div>
      {course && <GradeView key={course} bridge={b} />}
    </>
  );
}

export function App({ api }: { api: Api }) {
  const [tab, setTab] = useState<Tab>("week");
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0); // sync sonrası görünümler yeniden yüklensin
  const { ask, dialog } = useConfirmDialog();

  const refresh = useCallback(() => {
    void api.request<SetupStatus>("GET", "/setup/status").then((s) => {
      setStatus(s);
      if (!s.moodle) setTab("settings");
    });
  }, [api]);
  useEffect(refresh, [refresh]);

  const bridgeWith = useCallback((defaults: Record<string, Record<string, unknown>>) => httpBridge(api, ask, defaults), [api, ask]);
  const bridge = useMemo(() => bridgeWith({}), [bridgeWith]);

  const sync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const r = await api.request<SyncResult>("POST", "/sync", { source: "all" });
      setSyncMsg(r.ok ? "Güncellendi." : r.runs.filter((x) => !x.ok).map((x) => x.output.split("\n").pop()).join(" · "));
      setGeneration((g) => g + 1);
    } catch (e) {
      setSyncMsg(String(e));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="app">
      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "active" : ""}
                  onClick={() => { setTab(id); window.scrollTo(0, 0); }}>{label}</button>
        ))}
        <span className="spacer" />
        {syncMsg && <span className="muted small">{syncMsg}</span>}
        <button onClick={sync} disabled={syncing || !status?.moodle}>{syncing ? "Sync…" : "Sync"}</button>
      </nav>
      <div key={generation}>
        {tab === "week" && <WeekView bridge={bridge} />}
        {tab === "grade" && <GradeTab api={api} bridge={bridgeWith} />}
        {tab === "gpa" && <GpaView bridge={bridge} />}
        {tab === "changes" && <ChangesView bridge={bridge} />}
        {tab === "settings" && <Settings api={api} status={status} refresh={refresh} />}
      </div>
      {dialog}
    </div>
  );
}
