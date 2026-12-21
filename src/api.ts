import { fetchJson } from "./cache";
import { API_BASE } from "./config";
import type { Upd } from "./data";

export async function clubUpdates(slug: string): Promise<Upd[]> {
  const d = await fetchJson<{ results?: Upd[] }>(
    `${API_BASE}/api/clubs/${slug}/updates/?days=60&keep_latest=1`,
    { ttl: 60_000 }
  );
  return d.results || [];
}