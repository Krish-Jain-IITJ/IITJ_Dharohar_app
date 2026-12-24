import { useState } from "react";
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSession } from "../auth/session";
import { clubFromListing } from "../clubCatalog";
import { INK } from "./GrungeCard";
import { C, FcPanel, FcShell } from "./fc";

export default function ClubPickerFlash({ onClose }: { onClose: () => void }) {
  const { me, saveFeedClubs } = useSession();
  const [selected, setSelected] = useState<string[]>(me?.feed_clubs || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!me || me.role !== "user") return null;

  const toggle = (slug: string) => {
    setSelected((current) => current.includes(slug)
      ? current.filter((entry) => entry !== slug)
      : [...current, slug]);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await saveFeedClubs(selected);
      onClose();
    } catch (e: any) {
      setError(e.message || "Could not save your clubs");
    } finally {
      setBusy(false);
    }
  };

  const choices = (me.feed_available || []).map((option) => ({
    ...option,
    artwork: clubFromListing(option),
  }));

  return (
    <FcShell title="Choose your clubs" onClose={onClose}>
      <FcPanel auto>
        <Text style={s.intro}>Select the clubs whose events and updates you want to see on your home feed.</Text>
        <Text style={s.hint}>This changes your feed only. It does not enroll you or open members-only content.</Text>
        <ScrollView contentContainerStyle={s.grid}>
          {choices.length ? choices.map((club) => {
            const checked = selected.includes(club.slug);
            return (
              <Pressable
                key={club.slug}
                onPress={() => toggle(club.slug)}
                style={[s.choice, checked && s.choiceOn]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
              >
                {club.artwork ? (
                  <ImageBackground source={club.artwork.banner} style={s.banner} imageStyle={s.bannerImage}>
                    <View style={[s.selectionMark, checked && s.selectionMarkOn]}>
                      <Text style={s.checkText}>{checked ? "✓" : ""}</Text>
                    </View>
                    <View style={[s.avatar, { backgroundColor: club.artwork.logo ? "#fff" : club.artwork.color }]}>
                      {club.artwork.logo ? (
                        <Image source={club.artwork.logo} style={s.logo} resizeMode={club.artwork.contain ? "contain" : "cover"} />
                      ) : <Text style={s.letterText}>{club.name[0]}</Text>}
                    </View>
                  </ImageBackground>
                ) : (
                  <View style={[s.banner, s.fallbackBanner]}>
                    <View style={[s.selectionMark, checked && s.selectionMarkOn]}>
                      <Text style={s.checkText}>{checked ? "✓" : ""}</Text>
                    </View>
                    <View style={[s.avatar, s.fallbackAvatar]}>
                      <Text style={s.letterText}>{club.name[0]}</Text>
                    </View>
                  </View>
                )}
                <ImageBackground source={require("../../assets/club/name-marble-texture.jpg")} style={s.footer}>
                  <Text style={s.name} numberOfLines={2}>{club.name}</Text>
                </ImageBackground>
              </Pressable>
            );
          }) : <Text style={s.empty}>No clubs are available yet.</Text>}
        </ScrollView>
        {error ? <Text style={s.error}>{error}</Text> : null}
        <View style={s.actions}>
          <Pressable style={s.cancel} onPress={onClose} disabled={busy}><Text style={s.cancelText}>Later</Text></Pressable>
          <Pressable style={[s.save, busy && s.disabled]} onPress={save} disabled={busy}>
            <Text style={s.saveText}>{busy ? "Saving…" : "Show " + selected.length + " clubs"}</Text>
          </Pressable>
        </View>
      </FcPanel>
    </FcShell>
  );
}

const s = StyleSheet.create({
  intro: { color: INK, fontSize: 15, lineHeight: 21, fontWeight: "700" },
  hint: { color: C.mute, fontSize: 12, lineHeight: 17, marginTop: 4, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingBottom: 8 },
  choice: { width: "48%", marginBottom: 10, borderWidth: 2, borderColor: "transparent", borderRadius: 9, backgroundColor: "#fff", overflow: "hidden" },
  choiceOn: { borderColor: "#4cc2ff" },
  banner: { height: 92, justifyContent: "flex-start", padding: 7, overflow: "visible" },
  bannerImage: { borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  fallbackBanner: { position: "relative", backgroundColor: "#1d5f9e" },
  selectionMark: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: "#fff", backgroundColor: "rgba(0,0,0,0.42)", alignItems: "center", justifyContent: "center" },
  selectionMarkOn: { backgroundColor: "#4cc2ff", borderColor: "#4cc2ff" },
  checkText: { color: "#05213b", fontWeight: "900", fontSize: 15 },
  avatar: { position: "absolute", width: 44, height: 44, right: 8, bottom: -12, borderRadius: 22, borderWidth: 2, borderColor: "#fff", overflow: "hidden", alignItems: "center", justifyContent: "center", zIndex: 2 },
  fallbackAvatar: { backgroundColor: "#1d5f9e" },
  logo: { width: "100%", height: "100%" },
  letterText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  footer: { minHeight: 52, justifyContent: "center", paddingHorizontal: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#dadce0" },
  name: { color: INK, fontWeight: "800", fontSize: 13, paddingRight: 43 },
  empty: { color: C.mute, paddingVertical: 16 },
  error: { color: "#ffb4b4", marginTop: 6 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, paddingTop: 8 },
  cancel: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: "rgba(255,255,255,0.12)" },
  cancelText: { color: "#fff", fontWeight: "700" },
  save: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: "#4cc2ff" },
  saveText: { color: "#04152a", fontWeight: "900" },
  disabled: { opacity: 0.6 },
});
