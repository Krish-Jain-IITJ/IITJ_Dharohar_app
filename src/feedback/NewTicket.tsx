import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "../auth/session";
import { C } from "../components/fc";
import { CATEGORIES, Chip, jsonReq, PRIORITIES } from "./ui";

type Admin = { id: number; name: string };

export default function NewTicket({ slug, onBack, onDone }: { slug: string; onBack: () => void; onDone: () => void }) {
  const { api } = useSession();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("other");
  const [priority, setPriority] = useState("medium");
  const [admins, setAdmins] = useState<Admin[] | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/clubs/${slug}/admins/`).then(setAdmins).catch(() => setAdmins([]));
  }, [api, slug]);

  const toggle = (id: number) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : p));

  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      await api(`/clubs/${slug}/tickets/`, jsonReq("POST", { title, description: desc, category, priority, assignees: picked }));
      onDone();
    } catch (e: any) {
      setErr(e?.message || "Could not send");
    }
    setBusy(false);
  };

  return (
    <View style={{ gap: 8 }}>
      <Pressable onPress={onBack} hitSlop={8}><Text style={s.back}>‹ Back</Text></Pressable>
      <Text style={s.head}>NEW TICKET</Text>
      <Text style={s.hint}>Only you and the club admins you tag can see this.</Text>

      <Text style={s.label}>TITLE</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder="Short summary" placeholderTextColor="#9bb6d3" style={s.input} maxLength={150} />

      <Text style={s.label}>DETAILS</Text>
      <TextInput value={desc} onChangeText={setDesc} placeholder="What happened? (at least 10 characters)" placeholderTextColor="#9bb6d3" style={[s.input, s.area]} multiline maxLength={4000} />

      <Text style={s.label}>CATEGORY</Text>
      <View style={s.wrap}>{CATEGORIES.map(([k, l]) => <Chip key={k} label={l} small on={category === k} onPress={() => setCategory(k)} />)}</View>

      <Text style={s.label}>PRIORITY</Text>
      <View style={s.wrap}>{PRIORITIES.map(([k, l]) => <Chip key={k} label={l} small on={priority === k} onPress={() => setPriority(k)} />)}</View>

      <Text style={s.label}>TAG 1 OR 2 CLUB ADMINS</Text>
      {admins === null ? <Text style={s.hint}>Loading…</Text> : null}
      {admins && !admins.length ? <Text style={s.hint}>This club has no admins yet. Your ticket will wait for them.</Text> : null}
      <View style={s.wrap}>{(admins || []).map((a) => <Chip key={a.id} label={a.name} small on={picked.includes(a.id)} onPress={() => toggle(a.id)} />)}</View>

      {err ? <Text style={s.err}>{err}</Text> : null}
      <Pressable style={[s.send, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}><Text style={s.sendText}>Send ticket</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  back: { color: "#9fd4ff", fontSize: 14, fontWeight: "600" },
  head: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  hint: { color: C.mute, fontSize: 12 },
  label: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginTop: 4 },
  input: { backgroundColor: "rgba(2,14,34,0.7)", borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 15 },
  area: { minHeight: 90, textAlignVertical: "top" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  err: { color: "#ffb4b4", fontWeight: "600" },
  send: { marginTop: 6, backgroundColor: "#2f8fe0", borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  sendText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
