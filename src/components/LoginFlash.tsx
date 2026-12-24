import { useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "../auth/session";
import { getGoogleIdToken, GOOGLE_READY } from "../auth/google";
import { Tex } from "./fc";

const INK = "#2b1b00";
const SHOW_DEV = __DEV__;

// Gold sign-in card. Shown until someone is signed in; cannot be dismissed.
export default function LoginFlash() {
  const { signInDev, signInGoogle } = useSession();
  const [as, setAs] = useState<"user" | "admin">("user");
  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setErr(""); setBusy(true);
    try { await fn(); } catch (e: any) { setErr(e?.message || "Could not sign in"); }
    setBusy(false);
  };

  const google = () => run(async () => {
    const t = await getGoogleIdToken();
    if (!t) throw new Error("Google sign-in needs the development build of the app (see the README). Use the test sign-in below for now.");
    await signInGoogle(t, as, passkey);
    setPasskey("");
  });

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={s.backdrop}>
        <SafeAreaView style={s.center}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ width: "100%" }}>
            <Tex source={require("../../assets/club/fc-card-gold-bg.jpg")} radius={20} outerStyle={s.card} style={s.cardIn}>
              <View style={{ gap: 12 }}>
                <Image source={require("../../assets/club/iitj-dharohar-logo-v2.jpg")} style={s.logo} resizeMode="contain" />
                <Text style={s.title}>Welcome to IITJ Dharohar</Text>
                <Text style={s.sub}>Sign in with your @iitj.ac.in Google account.</Text>

                <View style={s.tabs}>
                  {(["user", "admin"] as const).map((k) => (
                    <Pressable key={k} onPress={() => setAs(k)} style={[s.tab, as === k && s.tabOn]}>
                      <Text style={[s.tabText, as === k && s.tabTextOn]}>{k === "user" ? "Student" : "Club admin"}</Text>
                    </Pressable>
                  ))}
                </View>
                {as === "admin" ? (
                  <>
                    <Text style={s.hint}>Enter the global admin passkey to unlock admin access across all clubs.</Text>
                    <TextInput value={passkey} onChangeText={setPasskey} placeholder="Global admin passkey" placeholderTextColor="#7a5a1a" autoCapitalize="none" autoCorrect={false} secureTextEntry style={s.input} />
                  </>
                ) : null}

                <Pressable style={[s.google, busy && { opacity: 0.6 }]} onPress={google} disabled={busy}>
                  <Text style={s.googleG}>G</Text>
                  <Text style={s.googleText}>Continue with Google</Text>
                </Pressable>
                {!GOOGLE_READY ? <Text style={s.hint}>Google sign-in is not switched on in this build yet.</Text> : null}

                {SHOW_DEV ? (
                  <View style={s.dev}>
                    <Text style={s.devHead}>TEST SIGN-IN (development only)</Text>
                    <TextInput value={email} onChangeText={setEmail} placeholder="you@iitj.ac.in" placeholderTextColor="#7a5a1a" autoCapitalize="none" keyboardType="email-address" style={s.input} />
                    <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => run(async () => { await signInDev(email, as, passkey); setPasskey(""); })}>
                      <Text style={s.goText}>Sign in</Text>
                    </Pressable>
                  </View>
                ) : null}

                {err ? <Text style={s.err}>{err}</Text> : null}
              </View>
            </Tex>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 24 },
  card: { borderWidth: 1, borderColor: "rgba(255,233,160,0.55)", backgroundColor: "#b8860b", elevation: 24 },
  cardIn: { padding: 18 },
  logo: { width: "100%", height: 80, backgroundColor: "rgba(255,248,220,0.7)", borderRadius: 12 },
  title: { color: INK, fontSize: 22, fontWeight: "800", textAlign: "center" },
  sub: { color: "#3d2a05", textAlign: "center", fontSize: 14 },
  tabs: { flexDirection: "row", gap: 8, justifyContent: "center" },
  tab: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 18, backgroundColor: "rgba(255,244,204,0.55)", borderWidth: 1, borderColor: "#5a3c00" },
  tabOn: { backgroundColor: INK },
  tabText: { color: INK, fontWeight: "700" },
  tabTextOn: { color: "#ffe9a8" },
  hint: { color: "#4a3200", fontSize: 12, textAlign: "center" },
  google: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 12, borderRadius: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: "#5a3c00" },
  googleG: { fontSize: 18, fontWeight: "900", color: "#4285f4" },
  googleText: { fontSize: 15, fontWeight: "700", color: "#202124" },
  dev: { padding: 12, borderRadius: 12, backgroundColor: "rgba(255,248,220,0.55)", borderWidth: 1, borderColor: "rgba(90,60,0,0.45)", gap: 8 },
  devHead: { color: "#7a4b00", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  input: { backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#202124" },
  go: { backgroundColor: INK, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  goText: { color: "#ffe9a8", fontWeight: "700" },
  err: { color: "#8b0000", fontWeight: "600", textAlign: "center" },
});
