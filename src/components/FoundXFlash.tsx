import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { fetchJson } from "../cache";
import { API_BASE } from "../config";
import { dateLabel } from "../data";
import { C, FcPanel, FcShell } from "./fc";
type Item = { id: number; kind: "found" | "lost"; title: string; description: string; image_url: string | null; claim_count: number; date: string };

export default function FoundXFlash({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [tab, setTab] = useState<"all" | "found" | "lost">("all");
  const [err, setErr] = useState("");
  useEffect(() => {
    fetchJson<{ results: Item[] }>(`${API_BASE}/api/foundx/items/?days=60`, { ttl: 30_000 })
  .then((d) => setItems(d.results))
  .catch((e) => { setErr(String(e)); setItems([]); });
  }, []);
  const data = (items || []).filter((i) => tab === "all" || i.kind === tab);

  return (
    <FcShell title="FoundX" onClose={onClose}>
      <FcPanel auto>
        <View style={s.tabs}>
          {(["all", "found", "lost"] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]}>
              <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t[0].toUpperCase() + t.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
        {err ? <Text style={s.err}>{err}</Text> : null}
        {items === null ? <Text style={s.note}>Loading…</Text> : null}
        {items && !data.length && !err ? <Text style={s.note}>Nothing listed yet.</Text> : null}
        {data.map((it) => (
          <View key={it.id} style={s.card}>
            {it.image_url ? <Image source={{ uri: API_BASE + it.image_url }} style={s.photo} /> : null}
            <View style={{ padding: 12 }}>
              <Text style={[s.kind, it.kind === "lost" ? { color: "#ff9a9a" } : { color: "#6ee7a0" }]}>{it.kind === "lost" ? "LOST" : "FOUND"}</Text>
              <Text style={s.title}>{it.title}</Text>
              {it.description ? <Text style={s.desc} numberOfLines={4}>{it.description}</Text> : null}
              <Text style={s.meta}>{dateLabel(it.date)} · {it.claim_count} response{it.claim_count === 1 ? "" : "s"}</Text>
            </View>
          </View>
        ))}
      </FcPanel>
    </FcShell>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: "row", gap: 6, marginBottom: 12 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.08)" },
  tabOn: { backgroundColor: "#4cc2ff" },
  tabText: { color: C.soft, fontWeight: "600" },
  tabTextOn: { color: "#04152a" },
  card: { borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: C.line, overflow: "hidden", marginBottom: 12 },
  photo: { width: "100%", height: 180, backgroundColor: "#0b2a4a" },
  kind: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8 },
  title: { color: C.text, fontSize: 16, fontWeight: "700", marginTop: 2 },
  desc: { color: C.soft, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  meta: { color: C.mute, fontSize: 12, marginTop: 8 },
  note: { color: C.mute, paddingVertical: 6 },
  err: { color: "#ffb4b4", marginBottom: 6 },
});
