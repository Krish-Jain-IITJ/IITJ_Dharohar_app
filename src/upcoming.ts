import { fetchJson } from "./cache";
import { API_BASE } from "./config";


export type Upcoming = {
  id: number; title: string; summary: string; category: string; venue: string;
  when: string; deadline_at: string | null; event_at: string | null;
  club: { slug: string; name: string };
};

// Deadlines and events that are still ahead, from every club plus campus-wide mail. Empty = nothing to show.
export async function fetchUpcoming(): Promise<Upcoming[]> {
  // 
   try {
    const d = await fetchJson<{ results?: Upcoming[] }>(`${API_BASE}/api/campus/upcoming/`, { ttl: 120_000 });
    return d.results || [];
  } catch {
    return [];
  }
}
