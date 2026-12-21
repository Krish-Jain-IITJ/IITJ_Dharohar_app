type Entry = { data: unknown; at: number };
const store = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

type Opts = { ttl?: number; timeout?: number; retries?: number };

export async function fetchJson<T>(url: string, opts: Opts = {}): Promise<T> {
  const { ttl = 60_000, timeout = 10_000, retries = 2 } = opts;

  // 1. fresh cache hit
  const hit = store.get(url);
  if (hit && Date.now() - hit.at < ttl) return hit.data as T;

  // 2. same request already running: share it
  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  // 3. real network call, with timeout and retry
  const p = (async () => {
    let lastErr: any;
    for (let i = 0; i <= retries; i++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        const r = await fetch(url, { signal: ctrl.signal });
        if (r.status >= 500) throw new Error("HTTP " + r.status);
        if (!r.ok) throw Object.assign(new Error("HTTP " + r.status), { noRetry: true });
        const data = await r.json();
        store.set(url, { data, at: Date.now() });
        return data as T;
      } catch (e: any) {
        lastErr = e;
        if (e?.noRetry) break;
        if (i < retries) await new Promise((res) => setTimeout(res, 500 * 2 ** i + Math.random() * 300));
      } finally {
        clearTimeout(timer);
      }
    }
    if (hit) return hit.data as T; // server down: show old data rather than nothing
    throw lastErr;
  })().finally(() => inflight.delete(url));

  inflight.set(url, p);
  return p;
}

// Call after the user changes something, so the next read is fresh.
export function invalidate(prefix = "") {
  for (const k of store.keys()) if (k.includes(prefix)) store.delete(k);
}