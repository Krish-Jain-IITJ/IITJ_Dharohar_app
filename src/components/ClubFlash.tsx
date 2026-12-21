import { useEffect, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { clubUpdates } from "../api";
import { Club, dateLabel, POR_NAMES } from "../data";
import FeedbackPanel from "../feedback/FeedbackPanel";
import EventsPanel from "./EventsPanel";
import GrungeCard, { INK, SHADE, SHADE_LIGHT } from "./GrungeCard";
import { C, FcPanel, FcShell, Tex } from "./fc";

type U = { id: number; title: string; summary?: string; category?: string; date: string };

export default function ClubFlash({ club, onClose }: { club: Club; onClose: () => void }) {
  const [ups, setUps] = useState<U[] | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"updates" | "events" | "help" | "feedback">("updates");
  const [porOpen, setPorOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    clubUpdates(club.slug)
      .then((r) => setUps(r as U[]))
      .catch((e) => {
        setErr(String(e));
        setUps([]);
      });
  }, [club.slug]);

  const tabs = [["updates", "Updates"], ["events", "Events"], ["help", "Help"], ["feedback", "Feedback"]] as const;

  return (
    <FcShell title={club.title} onClose={onClose} banner={<Image source={club.banner} style={s.banner} />}>
      <FcPanel auto={tab === "feedback"}>
        <View style={s.head}>
          <View style={s.tabs}>
            {tabs.map(([k, label]) => (
              <Pressable key={k} onPress={() => setTab(k)} style={[s.tab, tab === k && s.tabOn]}>
                <Text style={[s.tabText, tab === k && s.tabTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {tab === "events" ? (
          <EventsPanel slug={club.slug} />
        ) : tab === "updates" ? (
          <View style={{ flex: 1 }}>
            {ups && ups.length > 0 ? <Text style={s.badge}>{ups.length} NEW</Text> : null}
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 4 }}>
              {err ? <Text style={s.err}>{err}</Text> : null}
              {ups === null ? <Text style={s.note}>Loading…</Text> : null}
              {ups && !ups.length && !err ? <Text style={s.note}>No updates yet.</Text> : null}
              {(ups || []).map((u) => {
                const on = (active ?? ups![0].id) === u.id;
                return (
                  <GrungeCard key={u.id} onPress={() => setActive(u.id)} style={[s.item, on && s.itemOn]} shade={on ? SHADE_LIGHT : SHADE}>
                    <View style={s.row}>
                      <Text style={s.tag}>{(u.category || "announcement").toUpperCase()}</Text>
                      <Text style={s.time}>{dateLabel(u.date)}</Text>
                    </View>
                    <Text style={s.itTitle}>{u.title}</Text>
                    {u.summary ? <Text style={s.itText}>{u.summary}</Text> : null}
                  </GrungeCard>
                );
              })}
            </ScrollView>
            <View style={s.ask}>
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder={`Ask a question about ${club.title}...`}
                placeholderTextColor="#9bb6d3"
                style={s.askInput}
              />
              <View style={s.send}>
                <Text style={{ color: "#fff", fontSize: 16 }}>↑</Text>
              </View>
            </View>
          </View>
         ) : tab === "feedback" ? (
          <FeedbackPanel slug={club.slug} />
        ) : (
          <GrungeCard style={s.helpCard}>
            <Text style={s.helpText}>
              Help needs you to sign in. Sign-in for the app is coming soon; for now use the website for this.
            </Text>
          </GrungeCard>
        )}
      </FcPanel>

      <Text style={s.label}>Quick Links ⬇</Text>
      <Pressable onPress={() => setPorOpen((v) => !v)}>
        <Tex source={require("../../assets/club/grid-bg.jpg")} radius={14} outerStyle={s.boxOuter} style={s.box}>
          <View style={{ flex: 1 }}>
            <Text style={s.linkT}>POR list</Text>
            <Text style={s.linkS}>See the people in charge</Text>
          </View>
          <Text style={s.linkT}>{porOpen ? "↗" : "↗"}</Text>
        </Tex>
      </Pressable>
      <Pressable onPress={() => Linking.openURL("https://www.iitj.ac.in")}>
        <Tex source={require("../../assets/club/grid-bg.jpg")} radius={14} outerStyle={s.boxOuter} style={s.box}>
          <View style={{ flex: 1 }}>
            <Text style={s.linkT}>Website</Text>
            <Text style={s.linkS}>Visit official site</Text>
          </View>
          <Text style={s.linkT}>↗</Text>
        </Tex>
      </Pressable>

      <Tex source={require("../../assets/club/grid-bg.jpg")} radius={14} outerStyle={s.boxOuter} style={s.box}>
        <View style={[s.avatar, { backgroundColor: club.logo ? "#fff" : club.color }]}>
          {club.logo ? (
            <Image source={club.logo} style={{ width: "100%", height: "100%" }} resizeMode={club.contain ? "contain" : "cover"} />
          ) : (
            <Text style={s.avLetter}>{club.title[0]}</Text>
          )}
        </View>
        <Text style={s.personName}>{club.title}</Text>
      </Tex>

      {porOpen && (
        <Tex source={require("../../assets/club/grid-bg.jpg")} radius={14} outerStyle={s.boxOuter} style={s.porBox}>
          <Text style={s.porHead}>POR LIST</Text>
          {POR_NAMES.map((p, i) => (
            <View key={p.name} style={s.porRow}>
              <Text style={s.porNum}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.porName}>{p.name}</Text>
                <Text style={s.porRole}>{p.role}</Text>
              </View>
            </View>
          ))}
        </Tex>
      )}
    </FcShell>
  );
}

const s = StyleSheet.create({
  banner: { width: "100%", height: 150, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  head: { marginBottom: 10 },
  body: { paddingHorizontal: 16, paddingTop: 34, paddingBottom: 10, minHeight: 150, backgroundColor: "#fff" },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.08)" },
  tabOn: { backgroundColor: "#4cc2ff" },
  tabText: { color: C.soft, fontWeight: "600", fontSize: 13 },
  tabTextOn: { color: "#04152a" },
  badge: { alignSelf: "flex-end", color: "#04152a", backgroundColor: "#9fd4ff", fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: "hidden", marginBottom: 6 },
  item: { borderRadius: 10, borderLeftWidth: 3, borderLeftColor: "rgba(4,21,42,0.35)", marginBottom: 8, borderWidth: 1, borderColor: "#1d5f9e" },
  itemOn: { borderLeftColor: INK, borderColor: INK },
  helpCard: { borderRadius: 10, borderWidth: 1, borderColor: "#1d5f9e", marginTop: 4 },
  helpText: { color: INK, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  tag: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: INK },
  time: { fontSize: 12, color: INK },
  itTitle: { color: INK, fontSize: 16, fontWeight: "700", marginTop: 4 },
  itText: { color: INK, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  more: { alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.12)", marginTop: 2 },
  moreText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  note: { color: C.mute, fontSize: 14, lineHeight: 20, paddingVertical: 6 },
  err: { color: "#ffb4b4", marginBottom: 6 },
  ask: { flexDirection: "row", alignItems: "center", marginTop: 10, backgroundColor: "rgba(2,14,34,0.7)", borderRadius: 24, borderWidth: 1, borderColor: C.line, paddingLeft: 14, paddingRight: 6 },
  askInput: { flex: 1, color: "#fff", fontSize: 14, paddingVertical: 10 },
  send: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#2f8fe0", alignItems: "center", justifyContent: "center" },
  label: { color: "#eaf4ff", fontSize: 18, fontWeight: "900", letterSpacing: 0.5 },
  boxOuter: { marginTop: 0, borderWidth: 1, borderColor: C.line },
  box: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  porBox: { padding: 14 },
  porHead: { color: C.tag, fontSize: 12, fontWeight: "800", letterSpacing: 1.2, marginBottom: 8 },
  porRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(120,190,255,0.18)" },
  porNum: { width: 26, height: 26, borderRadius: 13, textAlign: "center", lineHeight: 26, color: "#04152a", backgroundColor: "#9fd4ff", fontWeight: "800", fontSize: 12, overflow: "hidden" },
  porName: { color: C.text, fontSize: 15, fontWeight: "600" },
  porRole: { color: C.mute, fontSize: 12 },
  linkT: { color: C.text, fontWeight: "700", fontSize: 15 },
  linkS: { color: C.mute, fontSize: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  avLetter: { color: "#fff", fontSize: 20, fontWeight: "700" },
  personName: { color: C.text, fontWeight: "700", fontSize: 15 },
});