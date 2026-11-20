import { useEffect, useRef, useState } from "react";
import type { ViewProps } from "../mount";
import { useTool } from "../useTool";
import { type Freshness, Header, Stale, Status } from "../ui";

type Component = {
  index: number; untrusted_name: string; category?: string; count: number; weight: number;
  score: number | null; done_fraction: number; points: number; untrusted_source?: string | null;
};
type Plan = {
  target: number; needed_avg_rest: number | null; needed_final_if_rest_at_avg: number | null;
  already_secured?: boolean; unreachable?: boolean; final_above_100?: boolean;
};
type PointsRule = {
  kind: "points" | "min_average"; threshold: number; out_of: number; components: string[];
  before: "final" | "final_assignment"; rule_source: string; status: string;
  current_points?: number; remaining_before_deadline?: number; current_average?: number | null;
};
type Grade = {
  grade: {
    course: string; weights_source?: string; components: Component[]; weights_total: number;
    earned: number; graded_weight: number; remaining_weight: number; average_so_far: number | null;
    final_weight?: number | null; plans: Plan[];
    fz?: {
      untrusted_rule?: string; prefinal_points: number; points_needed?: number; points_out_of?: number;
      points_ok?: boolean; points_rules?: PointsRule[];
    };
    warnings?: string[];
    note?: string;
  };
  freshness?: Freshness;
};
type WriteResult = { outcome?: "saved" | "cancelled"; message?: string; error?: { message: string } };

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(Math.round(n * 10) / 10));

// Sunucu değerleri 0–100'e keser; durum bayraklardan okunur.
function verdict(p: Plan, final = false): string {
  if (p.already_secured) return "garantide";
  if (final ? p.final_above_100 : p.unreachable) return "ulaşılamaz";
  return "";
}

function ruleText(r: PointsRule): string {
  const when = r.before === "final_assignment" ? "Final ödevinden önce" : "Finalden önce";
  if (r.kind === "min_average") return `${when} ortalama en az %${r.threshold}: şu an ${fmt(r.current_average)}`;
  const comps = r.components.length ? ` (${r.components.join(", ")})` : "";
  return `${when} ${r.threshold}/${r.out_of}${comps}: şu an ${fmt(r.current_points)}, kalan en çok ${fmt(r.remaining_before_deadline)}`;
}

export function GradeView({ bridge }: ViewProps) {
  const calc = useTool<Grade>(bridge, "calc_needed_grade");
  const g = calc.data?.grade;
  const [target, setTarget] = useState(70);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  // Hedef kaydırıcısı: hesabı tool yapar (targets=[hedef]); kısa gecikmeyle çağrılır.
  useEffect(() => {
    if (!g) return;
    const fromTable = g.plans.find((p) => p.target === target);
    if (fromTable) { setPlan(fromTable); return; }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      bridge.callTool<Grade>("calc_needed_grade", { course: g.course, targets: [target] })
        .then((r) => setPlan(r.data?.grade?.plans?.[0] ?? null), () => setPlan(null));
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [bridge, g, target]);

  async function save(c: Component) {
    if (!g) return;
    const score = Number((edits[c.index] ?? "").replace(",", "."));
    if (!Number.isFinite(score) || score < 0 || score > 100) { setMsg("Puan 0–100 arası olmalı."); return; }
    setSaving(c.index);
    setMsg(null);
    try {
      // Onayı sunucu sorar (elicitation); kullanıcı reddederse outcome=cancelled döner.
      const r = await bridge.callTool<WriteResult>("set_grade_score", { course: g.course, component_index: c.index, score });
      if (r.data?.outcome === "saved") {
        setEdits(({ [c.index]: _, ...rest }) => rest);
        setMsg(`${c.untrusted_name}: ${score} kaydedildi.`);
        await calc.run({ course: g.course });
      } else {
        setMsg(r.data?.error?.message ?? r.data?.message ?? (r.text || "kaydedilmedi"));
      }
    } catch (e) {
      setMsg(String(e));
    } finally {
      setSaving(null);
    }
  }

  return (
    <main>
      <div>
        <Header title={g ? `${g.course} not hesabı` : "Not hesabı"} sub={g?.weights_source && `Ağırlıklar: ${g.weights_source}`} />
        <Status loading={calc.loading && !g} error={calc.error} />
        {g && (
          <>
            <Stale freshness={calc.data?.freshness} />
            <section className="stats">
              <div><span className="big">{fmt(g.earned)}</span><span className="muted">kazanılan puan</span></div>
              <div><span className="big">{fmt(g.average_so_far)}</span><span className="muted">şimdiye kadar ort.</span></div>
              <div><span className="big">{fmt(g.remaining_weight)}</span><span className="muted">kalan ağırlık</span></div>
            </section>

            <section className="card">
              <h2>Bileşenler</h2>
              <table>
                <thead>
                  <tr><th>#</th><th>Kalem</th><th className="num">Ağırlık</th><th className="num">Puan</th><th className="num">Katkı</th><th /></tr>
                </thead>
                <tbody>
                  {g.components.map((c) => (
                    <tr key={c.index}>
                      <td className="muted">{c.index}</td>
                      <td>
                        {c.untrusted_name}
                        {c.count > 1 && <span className="muted"> ×{c.count}</span>}
                        {c.untrusted_source && <div className="muted small">{c.untrusted_source}</div>}
                      </td>
                      <td className="num">%{fmt(c.weight)}</td>
                      <td className="num">
                        <input
                          className="score"
                          inputMode="decimal"
                          aria-label={`${c.untrusted_name} puanı`}
                          placeholder={c.score === null ? "—" : fmt(c.score)}
                          value={edits[c.index] ?? ""}
                          onChange={(e) => setEdits({ ...edits, [c.index]: e.target.value })}
                        />
                      </td>
                      <td className="num">{fmt(c.points)}</td>
                      <td>
                        {edits[c.index] !== undefined && edits[c.index] !== "" && (
                          <button disabled={saving !== null} onClick={() => void save(c)}>
                            {saving === c.index ? "…" : "Kaydet"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {g.weights_total !== 100 && <p className="warn">Ağırlıkların toplamı %{fmt(g.weights_total)}.</p>}
              {msg && <p className="muted" role="status">{msg}</p>}
            </section>

            <section className="card">
              <h2>Hedef</h2>
              <label className="slider">
                <input type="range" min={40} max={100} step={1} value={target}
                       onChange={(e) => setTarget(Number(e.target.value))} aria-label="Hedef toplam" />
                <span className="big">{target}</span>
              </label>
              {plan && (
                <p>
                  Kalan kalemlerden ortalama <strong>{fmt(plan.needed_avg_rest)}</strong> gerekiyor
                  {verdict(plan) && <span className="muted"> ({verdict(plan)})</span>}.
                  {plan.needed_final_if_rest_at_avg !== null && g.final_weight ? (
                    <> Diğerleri şimdiki ortalamada kalırsa finalden <strong>{fmt(plan.needed_final_if_rest_at_avg)}</strong>
                      {verdict(plan, true) && <span className="muted"> ({verdict(plan, true)})</span>}.</>
                  ) : null}
                </p>
              )}
              <table className="compact">
                <thead><tr><th>Hedef</th><th className="num">Kalan ort.</th><th className="num">Final</th></tr></thead>
                <tbody>
                  {g.plans.map((p) => (
                    <tr key={p.target} className={p.target === target ? "sel" : ""} onClick={() => setTarget(p.target)}>
                      <td>{p.target}</td><td className="num">{fmt(p.needed_avg_rest)}</td><td className="num">{fmt(p.needed_final_if_rest_at_avg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {g.warnings?.map((w) => <p key={w} className="warn">{w}</p>)}
            {g.fz && (g.fz.points_rules?.length || g.fz.untrusted_rule) ? (
              <section className={`card ${g.fz.points_rules?.every((r) => r.status === "met") ? "" : "danger"}`}>
                <h2>FZ sınırı</h2>
                {g.fz.points_rules?.map((r) => (
                  <p key={`${r.kind}${r.threshold}`}>{ruleText(r)} <span className="muted small">[{r.rule_source}]</span></p>
                ))}
                {g.fz.untrusted_rule && <p className="muted small body">{g.fz.untrusted_rule}</p>}
              </section>
            ) : null}
            {g.note && <p className="muted small">{g.note}</p>}
          </>
        )}
      </div>
    </main>
  );
}
