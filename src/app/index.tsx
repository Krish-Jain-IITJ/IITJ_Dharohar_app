import { useEffect, useRef, useState } from "react";
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ClubFlash from "../components/ClubFlash";
import FoundXFlash from "../components/FoundXFlash";
import { CLUBS, Club, dateLabel } from "../data";
import { clubUpdates } from "../api";
import LoginFlash from "../components/LoginFlash";
import ProfileFlash from "../components/ProfileFlash";
import MainUpdatesFlash from "../components/MainUpdatesFlash";
import { useSession } from "../auth/session";
import { fetchUpcoming, Upcoming } from "../upcoming";

function ClubCard({ club, onOpen }: { club: Club; onOpen: () => void }) {
  const [ups, setUps] = useState<{ id: number; title: string; date: string }[] | null>(null);
  useEffect(() => {
    clubUpdates(club.slug).then(setUps).catch(() => setUps([]));
  }, [club.slug]);
  const shown = ups || [];

  return (
    <Pressable style={s.card} onPress={onOpen}>
      <ImageBackground source={club.banner} style={s.banner} resizeMode="cover" />
      <View style={[s.avatar, { backgroundColor: club.logo ? "#fff" : club.color }]}>
        {club.logo ? (
          <Image source={club.logo} style={s.avatarImg} resizeMode={club.contain ? "contain" : "cover"} />
        ) : (
          <Text style={s.avatarLetter}>{club.title[0]}</Text>
        )}
      </View>

      <ImageBackground source={require("../../assets/club/placeholder-texture.jpg")} style={s.body} imageStyle={{ opacity: 0.55 }}>
        <View style={s.updHead}>
          <View style={s.updHeading}>
            <View style={[s.dot, { backgroundColor: club.color }]} />
            <Text style={s.updHeadText}>LATEST UPDATES</Text>
          </View>
          <Text style={s.count}>{ups ? ups.length : 0} updates</Text>
        </View>
        {ups === null ? (
          <Text style={s.muted}>Loading…</Text>
        ) : shown.length === 0 ? (
          <Text style={s.muted}>No updates yet.</Text>
        ) : (
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator style={{ flex: 1 }}>
            {shown.map((u) => (
              <View key={u.id} style={s.updRow}>
                <View style={[s.bullet, { backgroundColor: club.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.updText} numberOfLines={2}>{u.title}</Text>
                  <Text style={s.updTime}>{dateLabel(u.date)}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </ImageBackground>

      <ImageBackground source={require("../../assets/club/name-marble-texture.jpg")} style={s.footer}>
        <Text style={s.footTitle} numberOfLines={1}>{club.title}</Text>
        <Text style={[s.footOpen, { color: club.color }]}>View all ›</Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function Home() {
  const { ready, me, photoSource } = useSession();
  const [open, setOpen] = useState<Club | null>(null);
  const [fx, setFx] = useState(false);
  const [profile, setProfile] = useState(false);
  const [firstTime, setFirstTime] = useState(false);
  const [welcomeItems, setWelcomeItems] = useState<Upcoming[] | null>(null);
  const started = useRef(false);

  // On a new login with an incomplete profile, open the profile panel (adjusting state during render, not in an effect).
  const [prevMe, setPrevMe] = useState<typeof me>(null);
  if (me !== prevMe) {
    setPrevMe(me);
    if (!prevMe && me && (me.needs_name || me.needs_designation)) { setFirstTime(true); setProfile(true); }
  }

  // The gold card opens only when a deadline or event is still ahead; otherwise nothing.
  const startWelcome = () => {
    fetchUpcoming().then((r) => { if (r.length) setWelcomeItems(r); }).catch(() => {});
  };

  useEffect(() => {
    if (!me) { started.current = false; return; }
    if (started.current) return;
    started.current = true;
    if (!(me.needs_name || me.needs_designation)) startWelcome();
  }, [me]);

  const closeProfile = () => {
    setProfile(false);
    if (firstTime) { setFirstTime(false); startWelcome(); }
  };

  if (!ready) return <View style={s.screen} />;

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <View style={s.header}>
        <Image source={require("../../assets/club/iitj-dharohar-logo-v2.jpg")} style={s.logo} resizeMode="contain" />
        <Text style={s.title}>IITJ Dharohar</Text>
        <Pressable style={s.foundx} onPress={() => setFx(true)}>
          <Text style={s.foundxText}>🧭 FoundX</Text>
        </Pressable>
        <Pressable onPress={() => me && setProfile(true)} hitSlop={8}>
          {me ? <Image source={photoSource()} style={s.meImg} /> : <View style={s.me} />}
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.list}>
        {CLUBS.map((c) => <ClubCard key={c.slug} club={c} onOpen={() => setOpen(c)} />)}
      </ScrollView>
      {open && <ClubFlash club={open} onClose={() => setOpen(null)} />}
      {fx && <FoundXFlash onClose={() => setFx(false)} />}
      {welcomeItems && <MainUpdatesFlash items={welcomeItems} onClose={() => setWelcomeItems(null)} />}
      {profile && <ProfileFlash firstTime={firstTime} onClose={closeProfile} />}
      {!me && <LoginFlash />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  header: { height: 52, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#dadce0", backgroundColor: "#fff" },
  logo: { width: 34, height: 34, marginRight: 8 },
  title: { flex: 1, fontSize: 18, color: "#5f6368", letterSpacing: -0.2 },
  foundx: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: "#e8f0fe", marginRight: 8 },
  foundxText: { color: "#1967d2", fontWeight: "600", fontSize: 14 },
  me: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#1967d2", alignItems: "center", justifyContent: "center" },
  meImg: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#dadce0" },
  meText: { color: "#fff", fontWeight: "600" },
  list: { padding: 14, gap: 16 },
  card: { width: "90%", alignSelf: "center", borderWidth: 1, borderColor: "#dadce0", borderRadius: 8, overflow: "hidden", backgroundColor: "#fff" },
  banner: { height: 104 },
  avatar: { position: "absolute", top: 74, right: 14, width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "#fff", overflow: "hidden", alignItems: "center", justifyContent: "center", zIndex: 5, elevation: 3 },
  avatarImg: { width: "100%", height: "100%" },
  avatarLetter: { color: "#fff", fontSize: 24, fontWeight: "600" },
  body: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6, height: 190, backgroundColor: "#fff" },
  updHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6, paddingRight: 60 },
  updHeading: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  updHeadText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, color: "#5f6368" },
  count: { fontSize: 11, color: "#5f6368" },
  muted: { color: "#80868b", fontSize: 13, paddingVertical: 6 },
  updRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  bullet: { width: 5, height: 5, borderRadius: 3, marginTop: 7 },
  updText: { fontSize: 13.5, color: "#202124", lineHeight: 18 },
  updTime: { fontSize: 11, color: "#80868b", marginTop: 1 },
  footer: { minHeight: 54, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#dadce0" },
  footTitle: { flex: 1, fontSize: 15, fontWeight: "600", color: "#202124" },
  footOpen: { fontSize: 13, fontWeight: "600" },
});
