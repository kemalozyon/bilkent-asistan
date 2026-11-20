import { useEffect, useMemo, useState } from "react";
import type { ViewProps } from "../mount";
import { useTool } from "../useTool";
import { ItemDetail } from "../ItemDetail";
import { dayLabel, dayOf, type Freshness, Header, Stale, Status, timeOf, weekdayOf } from "../ui";

type Due = {
  id: number; course: string; kind: string; module?: string; untrusted_title: string;
  due_local: string; ends_local?: string; remaining?: string; overdue?: boolean;
  untrusted_location?: string; submitted?: boolean;
};
type Added = { course: string; count: number; more: number; items: Array<{ id: number; untrusted_title: string; added_local?: string }> };
type Week = {
  now_local: string;
  window: { days: number; since_local: string; until_local: string };
  upcoming: Due[]; overdue_unsubmitted: Due[];
  new_grades: Array<{ id?: number; course?: string; untrusted_title?: string; untrusted_name?: string; grade?: string | number }>;
  announcements: Array<{ id: number; course?: string; untrusted_title: string }>;
  added: Added[]; notes?: string[]; freshness?: Freshness;
  from_mail?: MailItem[];
};
// Hoca maillerinden kuralla çıkarılan görev/iptal (source: mail). untrusted_text dış içerik.
type MailItem = {
  kind: "task" | "cancellation"; course: string; scope: "lecture" | "lab" | "all";
  date_from: string; date_to: string; mail_id: number; untrusted_text: string;
};
type Block = { weekday: number; start: string; end: string; course: string; untrusted_room?: string | null; kind?: string };
type Schedule = { blocks: Block[] };

const KIND: Record<string, string> = { exam: "Sınav", assign: "Teslim", assignment: "Teslim", quiz: "Quiz" };
const kindLabel = (d: Due) => (d.module === "quiz" ? "Quiz" : KIND[d.kind] ?? d.kind);
const isLab = (b: Block) => (b.kind ?? "").toLowerCase().includes("lab");
const onDay = (m: MailItem, day: string) => m.date_from <= day && day <= m.date_to;
function cancelledBy(b: Block, day: string, mail: MailItem[]): MailItem | undefined {
  return mail.find((m) => m.kind === "cancellation" && m.course === b.course && onDay(m, day)
    && (m.scope === "all" || (m.scope === "lab") === isLab(b)));
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function WeekView({ bridge }: ViewProps) {
  const week = useTool<Week>(bridge, "get_week");
  const [schedule, setSchedule] = useState<Block[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  // Ders programı ayrı tool'dan (get_schedule); yoksa yalnızca teslim/sınavlar gösterilir.
  useEffect(() => {
    bridge.callTool<Schedule>("get_schedule", {}).then((r) => setSchedule(r.data?.blocks ?? []), () => setSchedule([]));
  }, [bridge]);

  const days = useMemo(() => {
    if (!week.data) return [];
    const today = dayOf(week.data.now_local);
    const last = dayOf(week.data.window.until_local);
    const out: string[] = [];
    for (let d = today; d <= last && out.length < 62; d = addDays(d, 1)) out.push(d);
    return out;
  }, [week.data]);

  const w = week.data;
  return (
    <main className={open ? "with-detail" : ""}>
      <div>
        <Header title="Bu hafta" sub={w ? `${dayLabel(dayOf(w.now_local))}, ${timeOf(w.now_local)}` : undefined}>
          <select
            aria-label="Gün sayısı"
            value={w?.window.days ?? 7}
            onChange={(e) => void week.run({ days: Number(e.target.value) })}
          >
            {[3, 7, 14, 30].map((n) => <option key={n} value={n}>{n} gün</option>)}
          </select>
        </Header>
        <Status loading={week.loading && !w} error={week.error} />
        {w && (
          <>
            <Stale freshness={w.freshness} />
            {w.overdue_unsubmitted.length > 0 && (
              <section className="card danger">
                <h2>Süresi geçmiş, teslim edilmemiş</h2>
                {w.overdue_unsubmitted.map((d) => <DueRow key={d.id} d={d} onOpen={setOpen} />)}
              </section>
            )}
            {days.map((day) => {
              const dues = w.upcoming.filter((d) => dayOf(d.due_local) === day);
              const lectures = schedule.filter((b) => b.weekday === weekdayOf(day));
              const mail = w.from_mail ?? [];
              const tasks = mail.filter((m) => m.kind === "task" && onDay(m, day));
              if (!dues.length && !lectures.length && !tasks.length) return null;
              return (
                <section key={day} className="card">
                  <h2>{dayLabel(day)}</h2>
                  {[
                    ...dues.map((d) => ({ at: timeOf(d.due_local), el: <DueRow key={`d${d.id}`} d={d} onOpen={setOpen} /> })),
                    ...lectures.map((b, i) => {
                      const cancel = cancelledBy(b, day, mail);
                      return {
                        at: b.start,
                        el: (
                          <div key={`l${i}`} className={`row lecture ${cancel ? "cancelled" : ""}`}
                            title={cancel?.untrusted_text}>
                            <span className="time">{b.start}–{b.end}</span>
                            <span className="tag">{isLab(b) ? "Lab" : "Ders"}</span>
                            <span className="grow">{b.course}{cancel && <span className="error"> · iptal (mail)</span>}</span>
                            {b.untrusted_room && <span className="muted">{b.untrusted_room}</span>}
                          </div>
                        ),
                      };
                    }),
                    ...tasks.map((m, i) => ({
                      at: "00:00",
                      el: (
                        <div key={`m${i}`} className="row due">
                          <span className="time">—</span>
                          <span className="tag">Mail</span>
                          <span className="grow"><span className="course">{m.course}</span> {m.untrusted_text}</span>
                        </div>
                      ),
                    })),
                  ].sort((x, y) => x.at.localeCompare(y.at)).map((x) => x.el)}
                </section>
              );
            })}
            {w.upcoming.length === 0 && <p className="muted">Bu pencerede teslim ya da sınav yok.</p>}
            {w.announcements.length > 0 && (
              <section className="card">
                <h2>Yeni duyurular</h2>
                {w.announcements.map((a) => (
                  <button key={a.id} className="row clickable" onClick={() => setOpen(a.id)}>
                    <span className="tag">{a.course}</span>
                    <span className="grow">{a.untrusted_title}</span>
                  </button>
                ))}
              </section>
            )}
            {w.added.length > 0 && (
              <section className="card">
                <h2>Derslere eklenenler</h2>
                {w.added.map((g) => (
                  <details key={g.course}>
                    <summary>{g.course} <span className="muted">({g.count})</span></summary>
                    {g.items.map((it) => (
                      <button key={it.id} className="row clickable" onClick={() => setOpen(it.id)}>
                        <span className="grow">{it.untrusted_title}</span>
                        <span className="muted">{it.added_local?.slice(5, 10)}</span>
                      </button>
                    ))}
                    {g.more > 0 && <p className="muted">+{g.more} daha</p>}
                  </details>
                ))}
              </section>
            )}
            {w.notes?.map((n) => <p key={n} className="muted small">{n}</p>)}
          </>
        )}
      </div>
      {open !== null && <ItemDetail bridge={bridge} id={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

function DueRow({ d, onOpen }: { d: Due; onOpen: (id: number) => void }) {
  return (
    <button className={`row clickable ${d.kind === "exam" ? "exam" : "due"}`} onClick={() => onOpen(d.id)}>
      <span className="time">{timeOf(d.due_local)}</span>
      <span className="tag">{kindLabel(d)}</span>
      <span className="grow">
        <span className="course">{d.course}</span> {d.untrusted_title}
        {d.untrusted_location && <span className="muted"> · {d.untrusted_location}</span>}
      </span>
      {d.remaining && <span className={d.overdue ? "error" : "muted"}>{d.remaining}</span>}
    </button>
  );
}
