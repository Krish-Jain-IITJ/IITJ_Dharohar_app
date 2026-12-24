import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as SecureStore from "expo-secure-store";
import { API_BASE } from "./config";

export const SECTIONS = ["updates", "events", "help", "feedback"] as const;
export type Section = typeof SECTIONS[number];
export type Activity = Record<Section, string | null>;
type ActivityMap = Record<string, Activity>;
type ReadMap = Record<string, Partial<Activity>>;

function storageKey(email: string, slug: string) {
  const encoded = Array.from(email.toLowerCase()).map((c) => c.charCodeAt(0).toString(16)).join("_");
  return `dharohar.read.${encoded}.${slug}`;
}

export function useClubActivity(email: string | undefined, token: string | null, slugs: string[]) {
  const slugKey = slugs.join(",");
  const identity = JSON.stringify([email, slugKey]);
  const [snapshot, setSnapshot] = useState<{ key: string; data: ActivityMap } | null>(null);
  const [readState, setReadState] = useState<{ key: string; data: ReadMap } | null>(null);
  const reads = useRef<{ key: string; data: ReadMap } | null>(null);
  const refreshRef = useRef<(() => Promise<void>) | null>(null);
  const writes = useRef<Record<string, Promise<void>>>({});

  const save = useCallback((user: string, slug: string, value: Partial<Activity>) => {
    const key = storageKey(user, slug);
    const previous = writes.current[key] || Promise.resolve();
    writes.current[key] = previous.catch(() => {}).then(() => SecureStore.setItemAsync(key, JSON.stringify(value))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!email || !token || !slugKey) return;
    let alive = true;
    let initialized = false;
    let pending = false;
    const clubs = slugKey.split(",");
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const query = clubs.map((slug) => `club=${encodeURIComponent(slug)}`).join("&");
        const response = await fetch(`${API_BASE}/api/club-activity/?${query}`, {
          headers: { Authorization: `Token ${token}` },
        });
        if (!response.ok) return;
        const data: ActivityMap = await response.json();
        if (!alive) return;
        if (!initialized) {
          const entries = await Promise.all(clubs.map(async (slug) => {
            try {
              const raw = await SecureStore.getItemAsync(storageKey(email, slug));
              return [slug, raw ? JSON.parse(raw) : null] as const;
            } catch { return [slug, null] as const; }
          }));
          if (!alive) return;
          const values: ReadMap = {};
          for (const [slug, saved] of entries) {
            // Existing content is the baseline for a device's first visit.
            values[slug] = saved || data[slug] || {};
            if (!saved && data[slug]) save(email, slug, values[slug]);
          }
          reads.current = { key: identity, data: values };
          setReadState(reads.current);
          initialized = true;
        }
        setSnapshot({ key: identity, data });
      } catch {
        // Retain the last successful snapshot while offline.
      } finally { pending = false; }
    };
    refreshRef.current = load;
    void load();
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, 60000);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void load(); });
    return () => { alive = false; refreshRef.current = null; clearInterval(timer); sub.remove(); };
  }, [email, token, slugKey, identity, save]);

  const markRead = useCallback((slug: string, section: Section) => {
    const stamp = snapshot?.key === identity ? snapshot.data[slug]?.[section] : null;
    const current = reads.current;
    if (!email || !stamp || !current || current.key !== identity) return;
    const old = current.data[slug]?.[section];
    if (old && Date.parse(old) >= Date.parse(stamp)) return;
    const value = { ...current.data[slug], [section]: stamp };
    const next = { key: identity, data: { ...current.data, [slug]: value } };
    reads.current = next;
    setReadState(next);
    save(email, slug, value);
  }, [snapshot, identity, email, save]);

  const activity = snapshot?.key === identity ? snapshot.data : {};
  const values = readState?.key === identity ? readState.data : {};
  function isUnread(slug: string, section: Section) {
    const stamp = activity[slug]?.[section];
    const read = values[slug]?.[section];
    return !!stamp && !!values[slug] && (!read || Date.parse(stamp) > Date.parse(read));
  }
  const refresh = useCallback(() => { void refreshRef.current?.(); }, []);
  return { activity, markRead, isUnread, refresh };
}
