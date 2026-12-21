import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "../auth/session";
import { C } from "../components/fc";
import GrungeCard, { INK, SHADE, SHADE_BLUE } from "../components/GrungeCard";
import { Chip, jsonReq, PRIORITIES, STATUS_LABEL, STATUSES, Ticket, when } from "./ui";

type Msg = { id: number; kind: string; author: string; author_is_admin: boolean; author_designation?: string; body: string; created_at: string };
type Detail = Ticket & { description: string; messages: Msg[] };

export default function TicketDetail({ slug, id, onBack }: { slug: string; id: number; onBack: () => void }) {
  const { api } = useSession();
  const [t, setT] = useState<Detail | null>(null);
  const [admin, setAdmin] = useState(false);
  const [admins, setAdmins] = useState<{ id: number; name: string }[]>([]);
  const [reply, setReply] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api(`/clubs/${slug}/tickets/${id}/`);
      setT(d.ticket);
      setAdmin(d.is_admin);
      setErr("");
    } catch (e: any) {
      setErr(e?.message || "Could not load");
    }
  }, [api, slug, id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api(`/clubs/${slug}/admins/`).then(setAdmins).catch(() => {}); }, [api, slug]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setErr("");
    try { await fn(); await load(); } catch (e: any) { setErr(e?.message || "Something went wrong"); }
    setBusy(false);
  };
  const patch = (data: object) => run(() => api(`/clubs/${slug}/tickets/${id}/`, jsonReq("PATCH", data)));
  const send = () => run(async () => {
    await api(`/clubs/${slug}/tickets/${id}/reply/`, jsonReq("POST", { body: reply }));
    setReply("");
  });

  if (!t) return <View><Pressable onPress={onBack}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.note}>{err || "Loading…"}</Text></View>;

  const closed = !admin && (t.status === "closed" || t.status === "rejected");
  const assigned = t.assignees.map((a) => a.id);
  const toggleAssignee = (aid: number) =>
    patch({ assignees: assigned.includes(aid) ? assigned.filter((x) => x !== aid) : [...assigned, aid] });

  return (
    <View style={{ gap: 8 }}>
      <Pressable onPress={onBack} hitSlop={8}><Text style={s.back}>‹ Back</Text></Pressable>
      <Text style={s.meta}>#{t.id} · {t.category.toUpperCase()} · {t.priority.toUpperCase()}{t.overdue ? " · OVERDUE" : ""}</Text>
      <Text style={s.title}>{t.title}</Text>
      <Text style={s.status}>{STATUS_LABEL[t.status] || t.status}</Text>
      <Text style={s.small}>Raised by {t.creator} · {when(t.created_at)}</Text>
      {t.assignees.length ? <Text style={s.small}>Tagged: {t.assignees.map((a) => a.name).join(", ")}</Text> : null}
      <Text style={s.desc}>{t.description}</Text>

      {admin ? (
        <View style={s.box}>
          <Text style={s.label}>STATUS</Text>
          <View style={s.wrap}>{STATUSES.map(([k, l]) => <Chip key={k} label={l} small on={t.status === k} onPress={() => !busy && patch({ status: k })} />)}</View>
          <Text style={s.label}>PRIORITY</Text>
          <View style={s.wrap}>{PRIORITIES.map(([k, l]) => <Chip key={k} label={l} small on={t.priority === k} onPress={() => !busy && patch({ priority: k })} />)}</View>
          <Text style={s.label}>ASSIGNED TO</Text>
          <View style={s.wrap}>{admins.map((a) => <Chip key={a.id} label={a.name} small on={assigned.includes(a.id)} onPress={() => !busy && toggleAssignee(a.id)} />)}</View>
        </View>
      ) : (
        <View style={s.wrap}>
          {t.status === "resolved" ? <Chip label="Close ticket" small onPress={() => !busy && patch({ status: "closed" })} /> : null}
          {t.status === "resolved" || t.status === "closed" ? <Chip label="Reopen" small onPress={() => !busy && patch({ status: "reopened" })} /> : null}
        </View>
      )}

      <Text style={s.label}>CONVERSATION</Text>
      {t.messages.length === 0 ? <Text style={s.note}>No replies yet.</Text> : null}
      {t.messages.map((m) =>
        m.kind === "event" ? (
          <Text key={m.id} style={s.event}>{m.body} · {when(m.created_at)}</Text>
        ) : (
          <GrungeCard key={m.id} pad={10} style={[s.msg, m.author_is_admin && s.msgAdmin]} shade={m.author_is_admin ? SHADE_BLUE : SHADE}>
            <View style={s.msgHead}>
              <Text style={s.author}>{m.author}</Text>
              {m.author_is_admin ? <Text style={s.tag}>{(m.author_designation || "ADMIN").toUpperCase()}</Text> : null}
              <Text style={s.time}>{when(m.created_at)}</Text>
            </View>
            <Text style={s.body}>{m.body}</Text>
          </GrungeCard>
        )
      )}

      {err ? <Text style={s.err}>{err}</Text> : null}
      {closed ? (
        <Text style={s.note}>This ticket is closed. Reopen it from the buttons above if you need to reply.</Text>
      ) : (
        <View style={s.replyRow}>
          <TextInput value={reply} onChangeText={setReply} placeholder="Write a reply…" placeholderTextColor="#9bb6d3" style={s.replyInput} multiline maxLength={4000} />
          <Pressable style={[s.send, (busy || !reply.trim()) && { opacity: 0.5 }]} disabled={busy || !reply.trim()} onPress={send}><Text style={s.sendText}>Send</Text></Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  back: { color: "#9fd4ff", fontSize: 14, fontWeight: "600" },
  meta: { color: C.tag, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  status: { alignSelf: "flex-start", color: "#04152a", backgroundColor: "#9fd4ff", fontSize: 12, fontWeight: "800", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: "hidden" },
  small: { color: C.mute, fontSize: 12 },
  desc: { color: C.soft, fontSize: 14, lineHeight: 20, marginTop: 4 },
  box: { padding: 10, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.line, gap: 6 },
  label: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginTop: 4 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  msg: { borderRadius: 10, borderWidth: 1, borderColor: "#1d5f9e" },
  msgAdmin: { borderColor: INK, borderWidth: 2 },
  msgHead: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  author: { color: INK, fontWeight: "800", fontSize: 13 },
  tag: { color: "#fff", backgroundColor: INK, fontSize: 10, fontWeight: "800", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: "hidden" },
  time: { color: INK, fontSize: 11 },
  body: { color: INK, fontSize: 14, lineHeight: 19, marginTop: 4 },
  event: { color: C.mute, fontSize: 12, fontStyle: "italic" },
  note: { color: C.mute, fontSize: 14 },
  err: { color: "#ffb4b4", fontWeight: "600" },
  replyRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 4 },
  replyInput: { flex: 1, minHeight: 44, maxHeight: 110, backgroundColor: "rgba(2,14,34,0.7)", borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 14 },
  send: { backgroundColor: "#2f8fe0", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  sendText: { color: "#fff", fontWeight: "800" },
});
