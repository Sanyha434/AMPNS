/** Same-origin; Next.js rewrites /api/* to Express. */
export const API = "";

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) sessionStorage.setItem("ampns_token", token);
  else sessionStorage.removeItem("ampns_token");
}

function bearer(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const t = sessionStorage.getItem("ampns_token");
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...bearer(),
      ...((opts.headers as Record<string, string> | undefined) || {}),
    } as HeadersInit,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(res.status >= 500 ? "The server is unavailable. Try signing in again." : `Request failed (${res.status})`);
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function downloadFile(path: string, filename: string) {
  const headers: Record<string, string> = { ...bearer() };
  const res = await fetch(`${API}${path}`, { credentials: "include", headers });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
