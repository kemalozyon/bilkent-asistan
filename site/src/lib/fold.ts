// The fold's logic, the product's sync in miniature: read every source, diff each record against the
// last sync, filter mass mail, then build the morning brief in the README's order (classes, exams,
// grades, attendance, deadlines, other changes). Pure and shared: the prerendered HTML and the
// browser both call it, so the brief on the page is always the one these arrays produce.
import type { Source, SourceRecord } from "../i18n/translations";

export type Mark = "new" | "changed" | "grade" | "same" | "noise" | "signal";

export interface MarkedRecord extends SourceRecord {
  source: Source["key"];
  mark: Mark;
}

export type BriefSection = "class" | "exam" | "grade" | "attendance" | "deadline" | "change";

export interface BriefLine {
  /** the record that travels into this line */
  from: string;
  section: BriefSection;
  text: string;
  /** a trailing note: "not submitted", "cancelled (instructor mail)" */
  flag?: string;
  /** + for new, ~ for changed */
  sign?: "+" | "~";
}

export interface FoldResult {
  records: MarkedRecord[];
  brief: BriefLine[];
  counts: { read: number; changes: number; filtered: number; lines: number };
}

const ORDER: BriefSection[] = ["class", "exam", "grade", "attendance", "deadline", "change"];

function markOf(r: SourceRecord): Mark {
  if (r.type === "mail") return r.mass ? "noise" : "signal";
  if (r.prev === undefined) return "new";
  if (r.prev === r.now) return "same";
  return r.type === "grade" ? "grade" : "changed";
}

export function runFold(sources: Source[], cancelledLabel: string): FoldResult {
  const records: MarkedRecord[] = sources.flatMap((s) =>
    s.records.map((r) => ({ ...r, source: s.key, mark: markOf(r) })),
  );
  const cancelled = new Set(records.filter((r) => r.mark === "signal" && r.cancels).map((r) => r.cancels!));

  const lines: BriefLine[] = [];
  for (const r of records) {
    const changed = r.mark === "new" || r.mark === "changed" || r.mark === "grade";
    let section: BriefSection | null = null;
    if (r.type === "class" && r.urgent) section = "class";
    else if (r.type === "exam" && r.urgent) section = "exam";
    else if (r.type === "grade" && changed) section = "grade";
    else if (r.type === "attendance" && r.urgent) section = "attendance";
    else if (r.type === "deadline" && r.urgent) section = "deadline";
    else if (changed) section = "change";
    if (!section) continue;

    // a cancelled class: the instructor's mail is the record that travels, it lands on the class line
    const cancel = section === "class" && cancelled.has(r.id);
    const mailId = cancel ? records.find((m) => m.cancels === r.id)!.id : null;
    const [main, flag] = r.now.split(" · ").length > 1 && r.type === "deadline" && r.urgent
      ? [r.title + " · " + r.now.split(" · ")[0], r.now.split(" · ")[1]]
      : [r.title + " · " + r.now, undefined];
    lines.push({
      from: mailId ?? r.id,
      section,
      text: section === "change" && r.type === "deadline" ? `${r.title} → ${r.now}` : main,
      flag: cancel ? cancelledLabel : flag,
      sign: section === "change" ? (r.mark === "new" ? "+" : "~") : section === "grade" ? "+" : undefined,
    });
  }
  lines.sort((a, b) => ORDER.indexOf(a.section) - ORDER.indexOf(b.section));

  return {
    records,
    brief: lines,
    counts: {
      read: records.length,
      changes: records.filter((r) => r.mark === "new" || r.mark === "changed" || r.mark === "grade").length,
      filtered: records.filter((r) => r.mark === "noise").length,
      lines: lines.length,
    },
  };
}

export { ORDER as BRIEF_ORDER };
