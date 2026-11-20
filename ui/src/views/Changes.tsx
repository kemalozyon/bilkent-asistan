import { useState } from "react";
import type { ViewProps } from "../mount";
import { useTool } from "../useTool";
import { ItemDetail } from "../ItemDetail";
import { type Freshness, Header, Stale, Status } from "../ui";

type Change = {
  id: number; at_local: string; source: string; course: string; change: string; entity: string;
  entity_id?: number; important: boolean; untrusted_title?: string; item_kind?: string; module?: string;
  due_local?: string; due_old_local?: string | null; due_new_local?: string | null; fields?: string[];
  seen?: boolean; grade?: unknown; grade_old?: unknown; letter?: string; letter_old?: string | null;
  semester?: string; gpa?: string; cumgpa?: string; date?: string;
  untrusted_line?: string; untrusted_header?: string; untrusted_file?: string;
};
type Changes = {
  window: { days: number }; unseen_only: boolean; total: number; important: number;
  groups: Array<{ course: string | null; count: number; important: number; items: Change[]; more: number }>;
  freshness?: Freshness;
};

const LABEL: Record<string, string> = {
  new: "Yeni", updated: "Güncellendi", removed: "Kaldırıldı", restored: "Geri geldi", due_changed: "Tarih değişti",
  grade_posted: "Not girildi", grade_changed: "Not değişti", absence_added: "Devamsızlık",
  letter_posted: "Harf notu", gpa_posted: "GPA açıklandı", mentions_me: "Senin satırın", syllabus_changed: "Syllabus değişti",
};
const short = (local?: string | null) => (local ? local.slice(5, 16).replace("T", " ") : "?");
const text = (v: unknown) => (v === null || v === undefined ? "—" : String(v));

function detail(c: Change): string {
  switch (c.change) {
    case "due_changed": return `${short(c.due_old_local)} → ${short(c.due_new_local)}`;
    case "grade_posted": return text(c.grade);
    case "grade_changed": return `${text(c.grade_old)} → ${text(c.grade)}`;
    case "letter_posted": return [c.semester, c.letter_old ? `${c.letter_old} → ${c.letter}` : c.letter].filter(Boolean).join(" · ");
    case "gpa_posted": return `${c.semester ?? ""} GPA ${text(c.gpa)}, CGPA ${text(c.cumgpa)}`;
    case "absence_added": return text(c.date);
    case "mentions_me": return [c.untrusted_header, c.untrusted_line].filter(Boolean).join(" → ").replaceAll("\t", " | ");
    case "syllabus_changed": return text(c.untrusted_file);
    case "updated": return c.fields?.join(", ") ?? "";
    default: return c.due_local ? `son tarih ${short(c.due_local)}` : "";
  }
}

export function ChangesView({ bridge }: ViewProps) {
  const ch = useTool<Changes>(bridge, "list_changes");
  const [open, setOpen] = useState<number | null>(null);
  const d = ch.data;
  const args = (over: Record<string, unknown>) => ({ days: d?.window.days ?? 7, unseen_only: d?.unseen_only ?? false, ...over });

  return (
    <main className={open ? "with-detail" : ""}>
      <div>
        <Header title="Değişiklikler" sub={d && `${d.total} değişiklik, ${d.important} önemli`}>
          <label className="check">
            <input type="checkbox" checked={d?.unseen_only ?? false}
                   onChange={(e) => void ch.run(args({ unseen_only: e.target.checked }))} />
            Görülmeyenler
          </label>
          <select aria-label="Gün sayısı" value={d?.window.days ?? 7} onChange={(e) => void ch.run(args({ days: Number(e.target.value) }))}>
            {[1, 3, 7, 14, 30].map((n) => <option key={n} value={n}>{n} gün</option>)}
          </select>
        </Header>
        <Status loading={ch.loading && !d} error={ch.error} />
        {d && (
          <>
            <Stale freshness={d.freshness} />
            {d.groups.length === 0 && <p className="muted">Bu pencerede değişiklik yok.</p>}
            {d.groups.map((g) => (
              <section key={g.course ?? "-"} className="card">
                <h2>{g.course ?? "Genel"} <span className="muted">({g.count})</span></h2>
                {g.items.map((c) => {
                  const canOpen = c.entity === "item" && c.entity_id;
                  return (
                    <button key={c.id} disabled={!canOpen}
                            className={`row ${canOpen ? "clickable" : ""} ${c.important ? "important" : ""} ${c.seen ? "" : "unseen"}`}
                            onClick={() => canOpen && setOpen(c.entity_id!)}>
                      <span className="tag">{LABEL[c.change] ?? c.change}</span>
                      <span className="grow">
                        {c.untrusted_title ?? `${c.entity} #${c.entity_id ?? ""}`}
                        {detail(c) && <span className="muted"> · {detail(c)}</span>}
                      </span>
                      <span className="muted small">{short(c.at_local)}</span>
                    </button>
                  );
                })}
                {g.more > 0 && <p className="muted">+{g.more} daha</p>}
              </section>
            ))}
          </>
        )}
      </div>
      {open !== null && <ItemDetail bridge={bridge} id={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
