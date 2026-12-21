import { useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { dateLabel } from "../data";
import type { Upcoming } from "../upcoming";
import { Tex } from "./fc";

const INK = "#2b1b00";

// Gold welcome card shown right after the app opens.
export default function MainUpdatesFlash({ items, onClose }: { items: Upcoming[]; onClose: () => void }) {
  const [active, setActive] = useState<number>(items[0]?.id ?? 0);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.backdrop}>
        <Pressable style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} onPress={onClose} />
        <SafeAreaView style={s.center} pointerEvents="box-none">
          <Tex source={require("../../assets/club/fc-card-gold-bg.jpg")} radius={20} outerStyle={s.card} style={s.cardIn}>
            <View style={s.top}>
              <Text style={s.title} numberOfLines={2}>IITJ Dharohar: coming up</Text>
              <Pressable onPress={onClose} style={s.close} hitSlop={10}><Text style={s.closeX}>✕</Text></Pressable>
            </View>

            <Tex source={require("../../assets/club/grid-gold-bg.jpg")} radius={16} outerStyle={s.panel} style={{ flex: 1 }}>
              <View style={s.tint} />
              <Image source={require("../../assets/club/logo-watermark-gold.png")} resizeMode="contain" pointerEvents="none" style={s.mark} />
              <View style={s.panelIn}>
                <View style={s.head}>
                  <Text style={s.h3}>Deadlines and events ahead</Text>
                  <Text style={s.badge}>{items.length} UPCOMING</Text>
                </View>
                <ScrollView nestedScrollEnabled style={{ flex: 1 }} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
                  {items.map((u) => {
                    const due = u.deadline_at === u.when;
                    return (
                      <Pressable key={u.id} onPress={() => setActive(u.id)} style={[s.item, active === u.id && s.itemOn]}>
                        <View style={s.row}>
                          <Text style={s.tag}>{u.category.toUpperCase()}</Text>
                          <Text style={s.time}>{due ? "Due" : "On"} {dateLabel(u.when)}</Text>
                        </View>
                        <Text style={s.itTitle}>{u.title}</Text>
                        <Text style={s.itText}>{u.summary}</Text>
                        <Text style={s.from}>{u.club.name}{u.venue ? ` · ${u.venue}` : ""}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </Tex>

            <View style={s.foot}>
              <Pressable onPress={onClose} style={s.go}><Text style={s.goText}>Continue to my clubs  →</Text></Pressable>
            </View>
          </Tex>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 16 },
  card: { height: "94%", borderWidth: 1, borderColor: "rgba(255,233,160,0.55)", backgroundColor: "#b8860b", elevation: 24, shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 20 } },
  cardIn: { flex: 1, padding: 16, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { flex: 1, color: INK, fontSize: 21, fontWeight: "800" },
  close: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: "#5a3c00", backgroundColor: "rgba(255,244,204,0.55)", alignItems: "center", justifyContent: "center" },
  closeX: { color: INK, fontSize: 18 },
  panel: { flex: 1, borderWidth: 1, borderColor: "rgba(90,60,0,0.45)", backgroundColor: "#d9a520" },
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,246,210,0.38)" },
  mark: { position: "absolute", top: "8%", left: 0, width: "100%", height: "84%", opacity: 0.32 },
  panelIn: { flex: 1, padding: 12 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 },
  h3: { flex: 1, color: INK, fontSize: 16, fontWeight: "700" },
  badge: { color: "#ffe9a8", backgroundColor: INK, fontSize: 11, fontWeight: "800", letterSpacing: 0.6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, overflow: "hidden" },
  item: { padding: 10, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: "transparent", backgroundColor: "rgba(255,248,220,0.5)" },
  itemOn: { backgroundColor: "rgba(255,252,235,0.88)", borderLeftColor: "#7a4b00" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  tag: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: "#7a4b00" },
  time: { fontSize: 12, color: "#4a3200" },
  itTitle: { color: INK, fontSize: 15, fontWeight: "700", marginTop: 3 },
  itText: { color: "#3d2a05", fontSize: 13, lineHeight: 18, marginTop: 2 },
  from: { color: "#7a4b00", fontSize: 12, fontWeight: "700", marginTop: 4 },
  foot: { alignItems: "flex-end" },
  go: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, backgroundColor: INK, borderWidth: 1, borderColor: "#5a3c00" },
  goText: { color: "#ffe9a8", fontWeight: "700", fontSize: 14 },
});
