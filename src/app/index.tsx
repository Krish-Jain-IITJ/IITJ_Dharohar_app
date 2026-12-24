import { useEffect, useState } from "react";
import { Image, ImageBackground, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ClubFlash from "../components/ClubFlash";
import ClubPickerFlash from "../components/ClubPickerFlash";
import FoundXFlash from "../components/FoundXFlash";
import { Club, dateLabel } from "../data";
import { clubFromListing } from "../clubCatalog";
import { invalidate } from "../cache";
import CreateClubFlash from "../components/CreateClubFlash";
import { clubUpdates } from "../api";
import LoginFlash from "../components/LoginFlash";
import ProfileFlash from "../components/ProfileFlash";
import ClubBannerSlideshow from "../components/ClubBannerSlideshow";
import { useSession } from "../auth/session";
import { Section, useClubActivity } from "../activity";
import ActivityDot from "../components/ActivityDot";

function ClubCard({ club, onOpen, unread, updateStamp }: {
  club: Club; onOpen: () => void; unread: boolean; updateStamp?: string | null;
}) {
  const [ups, setUps] = useState<{ id: number; title: string; date: string }[] | null>(null);
  useEffect(() => {
    let alive = true;
    invalidate(`/clubs/${club.slug}/updates/`);
    clubUpdates(club.slug).then((rows) => { if (alive) setUps(rows); }).catch(() => { if (alive) setUps([]); });
    return () => { alive = false; };
  }, [club.slug, updateStamp]);
  return (
    <View style={s.card}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${club.title}`}>
        <ClubBannerSlideshow slug={club.slug} fallback={club.banner} style={s.banner} />
      </Pressable>
      <View pointerEvents="none" style={[s.avatar, { backgroundColor: club.logo ? "#fff" : club.color }]}>
        {club.logo ? <Image source={club.logo} style={s.avatarImg} resizeMode={club.contain ? "contain" : "cover"} />
          : <Text style={s.avatarLetter}>{club.title[0]}</Text>}
      </View>
      <ImageBackground source={require("../../assets/club/placeholder-texture.jpg")} style={s.body} imageStyle={{ opacity: 0.55 }}>
        <View style={s.updHead}>
          <View style={s.updHeading}>
            <View style={[s.dot, { backgroundColor: club.color }]} />
            <Text style={s.updHeadText}>LATEST UPDATES</Text>
          </View>
          <Text style={s.count}>{ups ? ups.length : 0} updates</Text>
        </View>
        {ups === null ? <Text style={s.muted}>Loading…</Text> : ups.length === 0 ? <Text style={s.muted}>No updates yet.</Text> : (
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator style={{ flex: 1 }}>
            {ups.map((u) => (
              <Pressable key={u.id} style={s.updRow} onPress={onOpen} accessibilityRole="button">
                <View style={[s.bullet, { backgroundColor: club.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.updText} numberOfLines={2}>{u.title}</Text>
                  <Text style={s.updTime}>{dateLabel(u.date)}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </ImageBackground>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`View all ${club.title}`}>
        <ImageBackground source={require("../../assets/club/name-marble-texture.jpg")} style={s.footer}>
          <Text style={s.footTitle} numberOfLines={1}>{club.title}</Text>
          {unread && <ActivityDot />}
          <Text style={[s.footOpen, { color: club.color }]}>View all ›</Text>
        </ImageBackground>
      </Pressable>
    </View>
  );
}



export default function Home() {
  const { ready, me, token, photoSource, refreshProfile } = useSession();
  const [open, setOpen] = useState<Club | null>(null);
  const [fx, setFx] = useState(false);
  const [menu, setMenu] = useState(false);
  const [creating, setCreating] = useState(false);
  const [profile, setProfile] = useState(false);
  const [showClubPicker, setShowClubPicker] = useState(false);
  const [dismissedPickerFor, setDismissedPickerFor] = useState("");
  const [firstTime, setFirstTime] = useState(false);

  // On a new login with an incomplete profile, open the profile panel (adjusting state during render, not in an effect).
  const [prevMe, setPrevMe] = useState<typeof me>(null);
  if (me !== prevMe) {
    setPrevMe(me);
    if (!prevMe && me && (me.needs_name || me.needs_designation)) { setFirstTime(true); setProfile(true); }
  }

  const closeProfile = () => {
    setProfile(false);
    if (firstTime) setFirstTime(false);
  };

  const visibleClubs = (me?.feed_available || [])
    .filter((club) => (me?.feed_clubs || []).includes(club.slug)).map(clubFromListing);
  const openPicker = () => { void refreshProfile().catch(() => {}); setShowClubPicker(true); };
  const { activity, isUnread, markRead, refresh } = useClubActivity(me?.email, token, visibleClubs.map((c) => c.slug));
  const promptForClubs = !!me && me.role === "user" && !me.feed_configured &&
    !(me.needs_name || me.needs_designation) && dismissedPickerFor !== me.email;
  if (!ready) return <View style={s.screen} />;

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <View style={s.header}>
        <Image source={require("../../assets/club/iitj-dharohar-logo-v2.jpg")} style={s.logo} resizeMode="contain" />
        <Text style={s.title}>IITJ Dharohar</Text>
        <Pressable style={s.menuButton} onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Open menu">
          <Text style={s.menuDots}>⋮</Text>
        </Pressable>
        <Pressable onPress={() => me && setProfile(true)} hitSlop={8}>
          {me ? <Image source={photoSource()} style={s.meImg} /> : <View style={s.me} />}
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.list}>
        {me?.role === "user" && visibleClubs.length === 0 ? (
          <View style={s.emptyWrap}>
            <Text style={s.empty}>Choose clubs to see their events and updates on your home feed.</Text>
            <Pressable style={s.chooseButton} onPress={openPicker}>
              <Text style={s.chooseButtonText}>Choose clubs</Text>
            </Pressable>
          </View>
        ) : null}
        {me && visibleClubs.map((c) => <ClubCard key={c.slug} club={c} onOpen={() => setOpen(c)} updateStamp={activity[c.slug]?.updates} unread={(["updates", "events", "help", "feedback"] as Section[]).some((section) => isUnread(c.slug, section))} />)}
      </ScrollView>
      {open && <ClubFlash key={open.slug} club={open} activity={activity[open.slug]} isUnread={(section) => isUnread(open.slug, section)} onRead={(section) => markRead(open.slug, section)} onActivityChanged={refresh} onClose={() => { setOpen(null); refresh(); }} />}
      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <View style={s.menuBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} />
          <SafeAreaView style={s.menuArea} pointerEvents="box-none">
            <View style={s.menuPanel}>
              <Pressable style={s.menuItem} onPress={() => { setMenu(false); setFx(true); }}><Text style={s.menuText}>🧭 FoundX</Text></Pressable>
              {me?.is_editor && <Pressable style={s.menuItem} onPress={() => { setMenu(false); setCreating(true); }}><Text style={s.menuText}>＋ Add club</Text></Pressable>}
            </View>
          </SafeAreaView>
        </View>
      </Modal>
      {creating && <CreateClubFlash onClose={() => setCreating(false)} />}
      {fx && <FoundXFlash onClose={() => setFx(false)} />}
      {profile && <ProfileFlash firstTime={firstTime} onClose={closeProfile} onChooseClubs={() => { setProfile(false); openPicker(); }} />}
      {(showClubPicker || promptForClubs) && me?.role === "user" ? (
        <ClubPickerFlash onClose={() => { setShowClubPicker(false); setDismissedPickerFor(me.email); }} />
      ) : null}
      {!me && <LoginFlash />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  header: { height: 52, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#dadce0", backgroundColor: "#fff" },
  logo: { width: 34, height: 34, marginRight: 8 },
  title: { flex: 1, fontSize: 18, color: "#5f6368", letterSpacing: -0.2 },
  menuButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center", marginRight: 4 },
  menuDots: { fontSize: 27, color: "#5f6368", fontWeight: "700" },
  menuBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.12)" },
  menuArea: { flex: 1, alignItems: "flex-end", paddingTop: 48, paddingRight: 12 },
  menuPanel: { backgroundColor: "#fff", borderRadius: 12, padding: 4, elevation: 6, minWidth: 155 },
  menuItem: { paddingHorizontal: 16, paddingVertical: 12 },
  menuText: { color: "#202124", fontSize: 15, fontWeight: "600" },
  me: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#1967d2", alignItems: "center", justifyContent: "center" },
  meImg: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#dadce0" },
  meText: { color: "#fff", fontWeight: "600" },
  list: { padding: 14, gap: 16 },
  emptyWrap: { alignItems: "center", gap: 8, paddingVertical: 14 },
  empty: { color: "#80868b", fontSize: 13, textAlign: "center" },
  chooseButton: { borderRadius: 16, backgroundColor: "#1967d2", paddingHorizontal: 15, paddingVertical: 8 },
  chooseButtonText: { color: "#fff", fontSize: 13, fontWeight: "700" },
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
