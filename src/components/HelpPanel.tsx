import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "../auth/session";
import { jsonReq } from "../feedback/ui";
import { dateLabel } from "../data";
import GrungeCard, { INK } from "./GrungeCard";
import { C } from "./fc";

type Message = { id: number; title: string; body: string; created_at: string };

export default function HelpPanel({ slug, canManage, onChanged }: {
  slug: string; canManage: boolean; onChanged: () => void;
}) {
  const { api } = useSession();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api(`/clubs/${slug}/help/`).then((data) => setMessages(data.results || []))
      .catch((e) => { setError(e.message || "Could not load help"); setMessages([]); });
  }, [api, slug]);
  useEffect(() => { load(); }, [load]);

  const publish = async () => {
    setBusy(true); setError("");
    try {
      const message = await api(`/clubs/${slug}/help/`, jsonReq("POST", { title, body }));
      setMessages((current) => [message, ...(current || [])]);
      setTitle(""); setBody(""); setEditing(false); onChanged();
    } catch (e: any) {
      setError(e.message || "Could not publish help message");
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1 }}>
      {canManage && !editing && <Pressable style={s.add} onPress={() => setEditing(true)}><Text style={s.addText}>+ Add help message</Text></Pressable>}
      {editing && <View style={s.form}>
        <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Title" maxLength={150} placeholderTextColor="#9bb6d3" />
        <TextInput style={[s.input, { minHeight: 72, textAlignVertical: "top" }]} value={body} onChangeText={setBody} placeholder="Help message" maxLength={4000} multiline placeholderTextColor="#9bb6d3" />
        <View style={s.actions}>
          <Pressable onPress={() => setEditing(false)} disabled={busy}><Text style={s.cancel}>Cancel</Text></Pressable>
          <Pressable style={s.add} onPress={publish} disabled={busy || title.trim().length < 3 || !body.trim()}><Text style={s.addText}>{busy ? "Publishing…" : "Publish"}</Text></Pressable>
        </View>
      </View>}
      <ScrollView nestedScrollEnabled style={{ flex: 1 }}>
        {!!error && <Text style={s.error}>{error}</Text>}
        {messages === null && <Text style={s.note}>Loading…</Text>}
        {messages?.length === 0 && !error && <Text style={s.note}>No help messages yet.</Text>}
        {(messages || []).map((message) => <GrungeCard key={message.id} style={s.card}>
          <Text style={s.date}>{dateLabel(message.created_at)}</Text>
          <Text style={s.title}>{message.title}</Text>
          <Text style={s.body}>{message.body}</Text>
        </GrungeCard>)}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  add: { alignSelf: "flex-end", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: "#4cc2ff", marginBottom: 6 },
  addText: { color: "#04152a", fontWeight: "800", fontSize: 13 },
  form: { gap: 8, marginBottom: 8 },
  input: { color: "#fff", padding: 9, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: "#0b2a4a" },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 12 },
  cancel: { color: C.text },
  card: { marginBottom: 8, borderRadius: 10, borderWidth: 1, borderColor: "#1d5f9e" },
  date: { color: INK, fontSize: 12 }, title: { color: INK, fontSize: 16, fontWeight: "700", marginTop: 4 },
  body: { color: INK, fontSize: 14, lineHeight: 20, marginTop: 3 },
  note: { color: C.mute, fontSize: 14 }, error: { color: "#ffb4b4" },
});
