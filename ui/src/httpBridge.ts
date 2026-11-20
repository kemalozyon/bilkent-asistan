import { type Bridge, type ToolResult, toToolResult } from "./bridge";

/** Tauri'nin `withGlobalTauri` ile verdiği küçük yüzey (ek npm paketi gerekmez). */
interface TauriGlobal {
  core: { invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> };
}
declare global {
  interface Window {
    __TAURI__?: TauriGlobal;
  }
}

export interface ApiInfo {
  port: number;
  token: string;
}

export interface Confirmation {
  summary: string;
  preview: unknown;
  state: string;
}

/** Yazan tool'un onayını kullanıcıya soran fonksiyon (uygulama kabuğu kendi diyaloğunu verir). */
export type Confirm = (c: Confirmation) => Promise<boolean>;

export function tauri(): TauriGlobal {
  if (!window.__TAURI__) throw new Error("Tauri dışında çalışıyor");
  return window.__TAURI__;
}

/** Sidecar'ın (bilkent api) portu ve tek seferlik token'ı; Rust tarafı sidecar'ı başlatıp bekler. */
export async function apiInfo(): Promise<ApiInfo> {
  return tauri().core.invoke<ApiInfo>("api_info");
}

export class Api {
  constructor(private readonly info: ApiInfo) {}

  async request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const r = await fetch(`http://127.0.0.1:${this.info.port}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.info.token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    return (await r.json()) as T;
  }
}

type RawToolResponse = Parameters<typeof toToolResult>[0] & { confirmation?: Confirmation };

/** Masaüstü köprüsü: aynı görünümler, veri `bilkent api` üzerinden. Yazmalar önce kullanıcıya sorulur. */
export function httpBridge(api: Api, confirm: Confirm, defaults: Record<string, Record<string, unknown>> = {}): Bridge {
  return {
    hostProvidesResult: false,
    async callTool<T>(name: string, args: Record<string, unknown> = {}): Promise<ToolResult<T>> {
      const merged = { ...(defaults[name] ?? {}), ...args };
      let res = await api.request<RawToolResponse>("POST", `/tools/${name}`, { arguments: merged });
      if (res.confirmation) {
        const ok = await confirm(res.confirmation);
        if (!ok) {
          const body = { outcome: "cancelled", message: "kullanıcı onaylamadı; hiçbir şey yazılmadı" };
          return { data: body as T, text: JSON.stringify(body), isError: false };
        }
        res = await api.request<RawToolResponse>("POST", `/tools/${name}`, {
          arguments: merged,
          confirm: res.confirmation.state,
        });
        if (res.confirmation) {
          // Onaylanan özet bu arada değişti: yeni haliyle bir kez daha sorulur.
          return this.callTool<T>(name, args);
        }
      }
      return toToolResult<T>(res);
    },
    onToolResult() {
      /* masaüstünde host sonucu yok: görünüm tool'u kendisi çağırır */
    },
    async openLink(url: string) {
      await tauri().core.invoke("open_link", { url });
    },
  };
}
