import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSession } from "../auth/session";
import { C } from "../components/fc";
import GrungeCard, { INK } from "../components/GrungeCard";
import NewTicket from "./NewTicket";
import TicketDetail from "./TicketDetail";
import { Chip, STATUS_LABEL, Ticket, when } from "./ui";

type Stats = { open: number; resolved: number; overdue: number; total: number };
const FILTERS: [string, string][] = [["", "All"], ["open", "Open"], ["in_review", "In review"], ["in_progress", "In progress"], ["resolved", "Resolved"]];

export default function FeedbackPanel({ slug }: { slug: string }) {
  const { api } = useSession();
  const [view, setView] = useState<"list" | "new" | number>("list");
  const [rows, setRows] = useState<Ticket[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api(`/clubs/${slug}/tickets/${filter ? `?status=${filter}` : ""}`);
      setRows(d.results);
      setAdmin(d.is_admin);
      setErr("");
      if (d.is_admin) setStats(await api(`/clubs/${slug}/tickets/stats/`));
    } catch (e: any) {
      setErr(e?.message || "Could not load tickets");
      setRows([]);
    }
  }, [api, slug, filter]);

  useEffect(() => { if (view === "list") load(); }, [view, load]);

  if (view === "new") return <NewTicket slug={slug} onBack={() => setView("list")} onDone={() => setView("list")} />;
  if (typeof view === "number") return <TicketDetail slug={slug} id={view} onBack={() => setView("list")} />;

  return (
    <View style={{ gap: 10 }}>
      <View style={s.top}>
        <Text style={s.head}>{admin ? "ALL FEEDBACK" : "MY FEEDBACK"}</Text>
        <Pressable style={s.new} onPress={() => setView("new")}><Text style={s.newText}>＋ New ticket</Text></Pressable>
      </View>

      {admin && stats ? (
        <View style={s.stats}>
          {([["Open", stats.open], ["Resolved", stats.resolved], ["Overdue", stats.overdue], ["Total", stats.total]] as const).map(([k, v]) => (
            <View key={k} style={s.stat}>
              <Text style={[s.statN, k === "Overdue" && v > 0 && { color: "#ff9a9a" }]}>{v}</Text>
              <Text style={s.statK}>{k}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {admin ? (
        <View style={s.filters}>
          {FILTERS.map(([k, label]) => <Chip key={k || "all"} label={label} small on={filter === k} onPress={() => setFilter(k)} />)}
        </View>
      ) : null}

      {err ? <Text style={s.err}>{err}</Text> : null}
      {rows === null ? <Text style={s.note}>Loading…</Text> : null}
      {rows && !rows.length && !err ? (
        <Text style={s.note}>{admin ? "No tickets here." : "You have not raised any feedback yet. Tap “New ticket” to tell the admins something privately."}</Text>
      ) : null}

      {(rows || []).map((t) => (
        <GrungeCard key={t.id} style={s.card} onPress={() => setView(t.id)}>
          <View style={s.row}>
            <Text style={s.meta}>#{t.id} · {t.category.toUpperCase()} · {t.priority.toUpperCase()}</Text>
            <Text style={[s.pill, t.overdue && s.pillRed]}>{t.overdue ? "OVERDUE" : STATUS_LABEL[t.status] || t.status}</Text>
          </View>
          <Text style={s.title}>{t.title}</Text>
          <Text style={s.foot}>{admin ? `${t.creator} · ` : ""}{when(t.updated_at)}</Text>
        </GrungeCard>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  head: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  new: { backgroundColor: "#2f8fe0", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  newText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  stats: { flexDirection: "row", gap: 6 },
  stat: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: C.line },
  statN: { color: C.text, fontSize: 18, fontWeight: "800" },
  statK: { color: C.mute, fontSize: 11 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#1d5f9e" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  meta: { color: INK, fontSize: 11, fontWeight: "800", letterSpacing: 0.6, flexShrink: 1 },
  pill: { color: "#fff", backgroundColor: INK, fontSize: 10, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: "hidden" },
  pillRed: { backgroundColor: "#a31212" },
  title: { color: INK, fontSize: 15, fontWeight: "700", marginTop: 4 },
  foot: { color: INK, fontSize: 12, marginTop: 4 },
  note: { color: C.mute, fontSize: 14, lineHeight: 20 },
  err: { color: "#ffb4b4" },
});
