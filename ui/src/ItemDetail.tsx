import { useEffect, useState } from "react";
import type { Bridge } from "./bridge";

type Item = {
  id: number; course?: string; kind?: string; module?: string; untrusted_title?: string;
  untrusted_folder?: string; untrusted_location?: string; untrusted_body?: string | null;
  body_truncated?: boolean; due_local?: string; ends_local?: string; remaining?: string; url?: string;
};

/** get_item ayrıntısı. untrusted_* alanlar düz metin olarak basılır (HTML yorumlanmaz). */
export function ItemDetail({ bridge, id, onClose }: { bridge: Bridge; id: number; onClose: () => void }) {
  const [item, setItem] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setItem(null);
    setError(null);
    bridge.callTool<{ item?: Item; error?: { message: string } }>("get_item", { id }).then(
      (r) => {
        if (!live) return;
        if (r.data?.item) setItem(r.data.item);
        else setError(r.data?.error?.message ?? (r.text || "kayıt okunamadı"));
      },
      (e: unknown) => live && setError(String(e)),
    );
    return () => { live = false; };
  }, [bridge, id]);

  return (
    <aside className="detail" aria-live="polite">
      <div className="detail-head">
        <strong>{item?.untrusted_title ?? `#${id}`}</strong>
        <button className="ghost" onClick={onClose} aria-label="Kapat">✕</button>
      </div>
      {error && <p className="error">{error}</p>}
      {!item && !error && <p className="muted">Yükleniyor…</p>}
      {item && (
        <>
          <p className="muted">
            {[item.course, item.module ?? item.kind, item.untrusted_folder, item.untrusted_location].filter(Boolean).join(" · ")}
          </p>
          {item.due_local && (
            <p>
              {item.due_local.slice(0, 16).replace("T", " ")}
              {item.ends_local && `–${item.ends_local.slice(11, 16)}`}
              {item.remaining && <span className="muted"> ({item.remaining})</span>}
            </p>
          )}
          {item.untrusted_body && <p className="body">{item.untrusted_body}</p>}
          {item.body_truncated && <p className="muted">Metin kısaltıldı.</p>}
          {item.url && (
            <button className="link" onClick={() => void bridge.openLink(item.url!)}>Kaynağında aç ↗</button>
          )}
        </>
      )}
    </aside>
  );
}
