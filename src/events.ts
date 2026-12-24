import { fetchJson } from "./cache";
import { API_BASE } from "./config";
import type { AdminAuthor } from "./components/AdminByline";

export type Ev = { id: number; title: string; description: string; starts_at: string; created_at?: string; updated_at?: string; venue: string; map_url: string; author?: AdminAuthor };

// Editors pass includePast so an event they just saved never seems to vanish; everyone else sees what is still ahead.
export async function clubEvents(slug: string, includePast = false): Promise<Ev[]> {
  const d = await fetchJson<{ results?: Ev[] }>(`${API_BASE}/api/clubs/${slug}/events/${includePast ? "?past=1" : ""}`, { ttl: 30_000 });
  return d.results || [];
}

// Campus runs on IST, so show and edit times in IST whatever the phone's own zone is.
const IST_MS = 330 * 60_000;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ist = (iso: string) => new Date(new Date(iso).getTime() + IST_MS);

// "Sat, 20 Dec · 6:30 PM"
export function eventWhen(iso: string): string {
  const d = ist(iso);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

// "2026-12-20 18:30", the format the admin form uses.
export const toFormTime = (iso: string) => ist(iso).toISOString().slice(0, 16).replace("T", " ");

// True once the day of the event is over (IST), matching what the server hides from ordinary users.
export const isPast = (iso: string) => ist(iso).toISOString().slice(0, 10) < ist(new Date().toISOString()).toISOString().slice(0, 10);
