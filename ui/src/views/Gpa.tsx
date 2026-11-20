import { useState } from "react";
import type { ViewProps } from "../mount";
import { useTool } from "../useTool";
import { type Freshness, Header, Stale, Status } from "../ui";

const LETTERS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];

type Course = { course: string; credits: number; letter: string; points: number; replaces?: unknown };
type Projection = {
  projection: {
    semester: string;
    base: { after_semester?: string; credits: number; cgpa: number | null; stars_cgpa?: number | null };
    courses: Course[]; remaining?: unknown[];
    semester_gpa: number | null; cgpa: number | null; total_credits: number;
    credits_assumed?: unknown; excluded_no_gpa?: unknown; note?: string;
  };
  freshness?: Freshness;
};

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n.toFixed(2));

export function GpaView({ bridge }: ViewProps) {
  const gpa = useTool<Projection>(bridge, "project_gpa");
  const [letters, setLetters] = useState<Record<string, string>>({});
  const [remaining, setRemaining] = useState(false);
  const p = gpa.data?.projection;

  // Ders listesi: sonuçtan, ya da harf eksik hatasından (letters_needed → courses).
  const fromError = Array.isArray(gpa.errorInfo?.courses) ? (gpa.errorInfo!.courses as string[]) : [];
  const courses = p?.courses.map((c) => c.course) ?? fromError;
  const current = (code: string) => letters[code] ?? p?.courses.find((c) => c.course === code)?.letter ?? "";

  function recalc(next: Record<string, string>, withRemaining = remaining) {
    const all = Object.fromEntries(courses.map((c) => [c, next[c] ?? current(c)]).filter(([, l]) => l));
    setLetters(all);
    if (courses.some((c) => !all[c])) return; // hepsi seçilince hesaplanır
    void gpa.run({ letters: all, include_remaining: withRemaining });
  }

  const missingLetters = !p && gpa.errorInfo?.code === "letters_needed";
  return (
    <main>
      <div>
        <Header title="GPA senaryosu" sub={p?.semester}>
          <label className="check">
            <input type="checkbox" checked={remaining} disabled={!p}
                   onChange={(e) => { setRemaining(e.target.checked); recalc(letters, e.target.checked); }} />
            Kalan müfredat da
          </label>
        </Header>
        {!missingLetters && <Status loading={gpa.loading && !p} error={gpa.error} />}
        {missingLetters && <p className="muted">Her ders için bir harf seç.</p>}
        {p && (
          <>
            <Stale freshness={gpa.data?.freshness} />
            <section className="stats">
              <div><span className="big">{fmt(p.semester_gpa)}</span><span className="muted">dönem GPA</span></div>
              <div><span className="big">{fmt(p.cgpa)}</span><span className="muted">CGPA ({fmt(p.base.cgpa)} idi)</span></div>
              <div><span className="big">{p.total_credits}</span><span className="muted">toplam kredi</span></div>
            </section>
          </>
        )}
        {courses.length > 0 && (
          <section className="card">
            <div className="row">
              <h2 className="grow">Dersler</h2>
              <select aria-label="Hepsine" value="" onChange={(e) => recalc(Object.fromEntries(courses.map((c) => [c, e.target.value])))}>
                <option value="">Hepsine…</option>
                {LETTERS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <table>
              <thead><tr><th>Ders</th><th className="num">Kredi</th><th>Harf</th><th className="num">Puan</th></tr></thead>
              <tbody>
                {courses.map((code) => {
                  const c = p?.courses.find((x) => x.course === code);
                  return (
                    <tr key={code}>
                      <td>{code}{c?.replaces ? <span className="muted small"> (tekrar)</span> : null}</td>
                      <td className="num">{c?.credits ?? "—"}</td>
                      <td>
                        <select aria-label={`${code} harfi`} value={current(code)}
                                onChange={(e) => recalc({ ...letters, [code]: e.target.value })}>
                          <option value="" disabled>—</option>
                          {LETTERS.map((l) => <option key={l}>{l}</option>)}
                        </select>
                      </td>
                      <td className="num">{c ? c.points.toFixed(1) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {gpa.loading && p && <p className="muted small">Hesaplanıyor…</p>}
          </section>
        )}
        {p?.note && <p className="muted small">{p.note}</p>}
      </div>
    </main>
  );
}
