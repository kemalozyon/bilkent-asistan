import { useCallback, useEffect, useRef, useState } from "react";
import type { Bridge, ToolResult } from "./bridge";

export type ToolError = { code: string; message: string } & Record<string, unknown>;
type WithError = { error?: ToolError };

export interface ToolState<T> {
  data: T | null;
  error: string | null;
  /** Tool'un döndürdüğü hata nesnesi (ör. letters_needed'daki ders listesi). */
  errorInfo: ToolError | null;
  loading: boolean;
  /** Tool'u (yeni argümanlarla) yeniden çağırır. */
  run: (args?: Record<string, unknown>) => Promise<void>;
}

function errorOf(r: ToolResult<WithError>): string | null {
  if (r.data?.error) return r.data.error.message;
  if (r.isError) return r.text || "araç hata döndürdü";
  return null;
}

/** Görünümün ana tool'u: ilk veri host'tan gelir (MCP Apps) ya da görünüm kendisi çağırır (Tauri). */
export function useTool<T extends object>(bridge: Bridge, name: string, initialArgs: Record<string, unknown> = {}): ToolState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<ToolError | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  const accept = useCallback((r: ToolResult) => {
    const res = r as ToolResult<T & WithError>;
    const err = errorOf(res);
    setError(err);
    setErrorInfo(res.data?.error ?? null);
    if (!err && res.data) setData(res.data);
    setLoading(false);
  }, []);

  const run = useCallback(async (args: Record<string, unknown> = initialArgs) => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const r = await bridge.callTool(name, args);
      if (mine === seq.current) accept(r);
    } catch (e) {
      if (mine === seq.current) {
        setError(String(e));
        setLoading(false);
      }
    }
  }, [bridge, name, accept]);

  useEffect(() => {
    if (bridge.hostProvidesResult) bridge.onToolResult(accept);
    else void run();
  }, [bridge, accept, run]);

  return { data, error, errorInfo, loading, run };
}
