import { useCallback, useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "../auth/session";
import { invalidate } from "../cache";
import { clubEvents, eventWhen, Ev, isPast, toFormTime } from "../events";
import { jsonReq } from "../feedback/ui";
import AdminByline from "./AdminByline";
import { C } from "./fc";
import GrungeCard, { INK, SHADE, SHADE_PAST } from "./GrungeCard";

type Form = { id?: number; title: string; description: string; when: string; venue: string; map: string };
const EMPTY: Form = { title: "", description: "", when: "", venue: "", map: "" };

function confirm(msg: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(msg));
  return new Promise((res) =>
    Alert.alert("Are you sure?", msg, [
      { text: "Cancel", style: "cancel", onPress: () => res(false) },
      { text: "Delete", style: "destructive", onPress: () => res(true) },
    ])
  );
}

export default function EventsPanel({ slug }: { slug: string }) {
  const { me, api } = useSession();
  const isAdmin = !!me?.is_editor || !!me?.admin_of?.includes(slug);
  const [events, setEvents] = useState<Ev[] | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    clubEvents(slug, isAdmin)
      .then((all) => {
        setEvents([...all].sort((a, b) => Date.parse(b.updated_at || b.created_at || b.starts_at) - Date.parse(a.updated_at || a.created_at || a.starts_at)));
      })
      .catch((e) => { setErr(String(e)); setEvents([]); });
  }, [slug, isAdmin]);
  useEffect(() => { load(); }, [load]);

  const refresh = () => { invalidate(`/clubs/${slug}/events`); load(); };

  const save = async () => {
    if (!form) return;
    setFormErr(""); setBusy(true);
    const payload = {
      title: form.title, description: form.description, venue: form.venue, map_url: form.map,
      starts_at: form.when.trim(),
    };
    try {
      if (form.id) await api(`/clubs/${slug}/events/${form.id}/`, jsonReq("PATCH", payload));
      else await api(`/clubs/${slug}/events/`, jsonReq("POST", payload));
      setForm(null);
      refresh();
    } catch (e: any) {
      setFormErr(e.message || "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (ev: Ev) => {
    if (!(await confirm(`Delete "${ev.title}"?`))) return;
    try {
      await api(`/clubs/${slug}/events/${ev.id}/`, { method: "DELETE" });
      refresh();
    } catch (e: any) {
      setErr(e.message || "Could not delete");
    }
  };

  const openMap = (url: string) => Linking.openURL(url).catch(() => setErr("Could not open the map link"));
  const set = (k: keyof Form) => (v: string) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <View style={{ flex: 1 }}>
      {isAdmin && !form ? (
        <Pressable style={s.add} onPress={() => { setFormErr(""); setForm(EMPTY); }}>
          <Text style={s.addText}>+ Add event</Text>
        </Pressable>
      ) : null}

      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 4 }}>
        {form ? (
          <View style={s.form}>
            <Text style={s.formHead}>{form.id ? "Edit event" : "New event"}</Text>
            <TextInput style={s.input} placeholder="Title" placeholderTextColor="#9bb6d3" value={form.title} onChangeText={set("title")} />
            <TextInput style={[s.input, s.multi]} placeholder="Description (optional)" placeholderTextColor="#9bb6d3" value={form.description} onChangeText={set("description")} multiline />
            <TextInput style={s.input} placeholder="Date and time, e.g. 25 Dec 2026, 6:30 PM" placeholderTextColor="#9bb6d3" value={form.when} onChangeText={set("when")} autoCapitalize="none" />
            <TextInput style={s.input} placeholder="Venue (optional)" placeholderTextColor="#9bb6d3" value={form.venue} onChangeText={set("venue")} />
            <TextInput style={s.input} placeholder="Map link (optional): Google Maps or your own map" placeholderTextColor="#9bb6d3" value={form.map} onChangeText={set("map")} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
            {formErr ? <Text style={s.err}>{formErr}</Text> : null}
            <View style={s.formBtns}>
              <Pressable style={[s.btn, s.btnGhost]} onPress={() => setForm(null)} disabled={busy}><Text style={s.btnGhostText}>Cancel</Text></Pressable>
              <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}><Text style={s.btnText}>{busy ? "Saving…" : "Save"}</Text></Pressable>
            </View>
          </View>
        ) : null}

        {err ? <Text style={s.err}>{err}</Text> : null}
        {events === null ? <Text style={s.note}>Loading…</Text> : null}
        {events && !events.length && !err ? <Text style={s.note}>{isAdmin ? "No events yet." : "No upcoming events."}</Text> : null}
        {(events || []).map((ev) => (
          <GrungeCard key={ev.id} style={[s.item, isPast(ev.starts_at) && s.itemPast]} shade={isPast(ev.starts_at) ? SHADE_PAST : SHADE}>
            <AdminByline author={ev.author} postedAt={ev.updated_at || ev.created_at} />
            <Text style={s.when}>{eventWhen(ev.starts_at)}{isPast(ev.starts_at) ? "  ·  PAST (only editors see this)" : ""}</Text>
            <Text style={s.itTitle}>{ev.title}</Text>
            {ev.description ? <>
              <Text style={s.itText} numberOfLines={expanded === ev.id ? undefined : 2}>{ev.description}</Text>
              {ev.description.length > 65 && <Pressable onPress={() => setExpanded(expanded === ev.id ? null : ev.id)}>
                <Text style={s.readMore}>{expanded === ev.id ? "Read less" : "Read more"}</Text>
              </Pressable>}
            </> : null}
            {ev.venue ? <Text style={s.venue}>📍 {ev.venue}</Text> : null}
            <View style={s.actions}>
              {ev.map_url ? (
                <Pressable style={s.mapBtn} onPress={() => openMap(ev.map_url)} hitSlop={6}>
                  <Text style={s.mapText}>Open in Maps ↗</Text>
                </Pressable>
              ) : null}
              {isAdmin ? (
                <>
                  <Pressable style={s.small} onPress={() => { setFormErr(""); setForm({ id: ev.id, title: ev.title, description: ev.description, when: toFormTime(ev.starts_at), venue: ev.venue, map: ev.map_url }); }} hitSlop={6}>
                    <Text style={s.smallText}>Edit</Text>
                  </Pressable>
                  <Pressable style={s.small} onPress={() => remove(ev)} hitSlop={6}>
                    <Text style={[s.smallText, { color: "#8a0f0f" }]}>Delete</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </GrungeCard>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  add: { alignSelf: "flex-end", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: "#4cc2ff", marginBottom: 8 },
  addText: { color: "#04152a", fontWeight: "800", fontSize: 13 },
  form: { padding: 12, borderRadius: 10, marginBottom: 10, gap: 8, backgroundColor: "#0b2a4a", borderWidth: 1, borderColor: "#2f6ea8" },
  formHead: { color: C.tag, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  input: { color: "#fff", fontSize: 14, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(2,14,34,0.7)" },
  multi: { minHeight: 64, textAlignVertical: "top" },
  formBtns: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  btn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10, backgroundColor: "#4cc2ff" },
  btnText: { color: "#04152a", fontWeight: "800" },
  btnGhost: { backgroundColor: "rgba(255,255,255,0.1)" },
  btnGhostText: { color: "#fff", fontWeight: "700" },
  item: { borderRadius: 10, borderLeftWidth: 3, borderLeftColor: INK, marginBottom: 8, borderWidth: 1, borderColor: "#1d5f9e" },
  itemPast: { borderLeftColor: "#5d7288", borderColor: "#5d7288" },
  when: { fontSize: 12.5, fontWeight: "800", letterSpacing: 0.5, color: INK },
  itTitle: { color: INK, fontSize: 17, fontWeight: "700", marginTop: 4 },
  itText: { color: INK, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  readMore: { color: INK, fontWeight: "700", fontSize: 12, marginTop: 4 },
  venue: { color: INK, fontSize: 13, marginTop: 6 },
  actions: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 8 },
  mapBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: INK },
  mapText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  small: { paddingHorizontal: 10, paddingVertical: 6 },
  smallText: { color: INK, fontWeight: "700", fontSize: 13 },
  note: { color: C.mute, fontSize: 14, lineHeight: 20, paddingVertical: 6 },
  err: { color: "#ffb4b4", marginBottom: 6 },
});
