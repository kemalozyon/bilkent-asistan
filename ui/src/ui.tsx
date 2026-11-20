import type { ReactNode } from "react";

export type Freshness = Record<string, { last_sync_local: string | null; stale: boolean; note?: string }>;

export function Header({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="head-actions">{children}</div>}
    </header>
  );
}

export function Status({ loading, error }: { loading: boolean; error: string | null }) {
  if (error) return <p className="error" role="alert">{error}</p>;
  if (loading) return <p className="muted">Yükleniyor…</p>;
  return null;
}

export function Stale({ freshness }: { freshness?: Freshness }) {
  const stale = Object.entries(freshness ?? {}).filter(([, f]) => f.stale);
  if (!stale.length) return null;
  return (
    <p className="warn">
      {stale.map(([src, f]) => f.note ?? `${src} verisi eski`).join(" · ")}
    </p>
  );
}

/** "2026-11-13T17:30+03:00" → "17:30" ve gün anahtarı "2026-11-13" (yerel saat metninden, çevirmeden). */
export const timeOf = (local?: string | null) => (local ? local.slice(11, 16) : "");
export const dayOf = (local?: string | null) => (local ? local.slice(0, 10) : "");

const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function dayLabel(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${d} ${MONTHS[m - 1]} ${DAYS[wd]}`;
}

/** Pazartesi=0 (STARS ders programındaki weekday). */
export function weekdayOf(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
