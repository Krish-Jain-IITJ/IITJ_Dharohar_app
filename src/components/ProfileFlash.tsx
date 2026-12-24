import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSession } from "../auth/session";
import { C, FcPanel, FcShell } from "./fc";

export default function ProfileFlash({ onClose, firstTime = false, onChooseClubs }: { onClose: () => void; firstTime?: boolean; onChooseClubs?: () => void }) {
  const { me, saveProfile, redeemPasskey, setPhoto, signOut, photoSource } = useSession();
  const [name, setName] = useState(me?.name || "");
  const [des, setDes] = useState(me?.designation || "");
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!me) return null;
  const admin = me.role === "admin";

  const run = async (fn: () => Promise<void>, ok = "") => {
    setMsg(""); setBusy(true);
    try { await fn(); if (ok) setMsg(ok); } catch (e: any) { setMsg(e?.message || "Something went wrong"); }
    setBusy(false);
  };

  const pick = () => run(async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!r.canceled && r.assets[0]) await setPhoto(r.assets[0].uri);
  });

  const save = () => run(async () => {
    await saveProfile(admin ? { display_name: name, designation: des } : { display_name: name });
    if (firstTime) onClose();
  }, "Saved");

  return (
    <FcShell title="My profile" onClose={onClose}>
      <FcPanel auto>
        <View style={s.top}>
          <Image source={photoSource()} style={s.avatar} />
          <Text style={s.role}>{admin ? (me.admin_of.length ? "CLUB ADMIN" : "GLOBAL ADMIN") : "STUDENT"}</Text>
          <Text style={s.email}>{me.email}</Text>
          <View style={s.row}>
            <Pressable style={s.btn} onPress={pick} disabled={busy}><Text style={s.btnText}>Change photo</Text></Pressable>
            {me.custom_photo ? <Pressable style={s.btnGhost} onPress={() => run(() => setPhoto(null))} disabled={busy}><Text style={s.btnText}>Use default</Text></Pressable> : null}
          </View>
        </View>

        <Text style={s.label}>YOUR NAME</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#9bb6d3" style={s.input} maxLength={60} />

        {me.role === "user" && onChooseClubs ? (
          <Pressable style={[s.btn, s.chooseClubs]} onPress={onChooseClubs}>
            <Text style={s.btnText}>Choose clubs shown on home</Text>
          </Pressable>
        ) : null}

        {admin ? (
          <>
            <Text style={s.label}>YOUR DESIGNATION</Text>
            <TextInput value={des} onChangeText={setDes} placeholder="e.g. Secretary, Technical Head" placeholderTextColor="#9bb6d3" style={s.input} maxLength={60} />
            <Text style={s.hint}>This shows as a tag next to your name when you write in a club chat.</Text>
          </>
        ) : null}

        {me.is_editor ? (
          <Text style={s.hint}>Global admin access is on across all clubs.</Text>
        ) : (
          <>
            <Text style={s.label}>GLOBAL ADMIN PASSKEY</Text>
            <View style={s.keyRow}>
              <TextInput value={key} onChangeText={setKey} placeholder="Enter passkey" placeholderTextColor="#9bb6d3" style={[s.input, { flex: 1 }]} autoCapitalize="none" autoCorrect={false} secureTextEntry />
              <Pressable style={s.btn} disabled={busy || !key} onPress={() => run(async () => { await redeemPasskey(key); setKey(""); }, "Global admin access unlocked")}>
                <Text style={s.btnText}>Unlock</Text>
              </Pressable>
            </View>
          </>
        )}

        {msg ? <Text style={[s.msg, msg !== "Saved" && msg !== "Global admin access unlocked" && { color: "#ffb4b4" }]}>{msg}</Text> : null}
        <Pressable style={[s.save, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}><Text style={s.saveText}>Save</Text></Pressable>
      </FcPanel>

      <Pressable style={s.out} onPress={() => run(async () => { await signOut(); onClose(); })}>
        <Text style={s.outText}>Sign out</Text>
      </Pressable>
    </FcShell>
  );
}

const s = StyleSheet.create({
  top: { alignItems: "center", gap: 6, marginBottom: 12 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: "#4cc2ff", backgroundColor: "#0b2a4a" },
  role: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  email: { color: C.mute, fontSize: 13 },
  row: { flexDirection: "row", gap: 8, marginTop: 4 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: "#4cc2ff" },
  btnGhost: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.12)" },
  chooseClubs: { alignSelf: "flex-start", marginTop: 10 },
  btnText: { color: "#04152a", fontWeight: "700", fontSize: 13 },
  label: { color: C.tag, fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginTop: 8, marginBottom: 4 },
  input: { backgroundColor: "rgba(2,14,34,0.7)", borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 15 },
  keyRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  hint: { color: C.mute, fontSize: 12, marginTop: 4 },
  msg: { color: "#9be7b0", marginTop: 8, fontWeight: "600" },
  save: { marginTop: 14, backgroundColor: "#2f8fe0", borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  out: { alignSelf: "center", paddingVertical: 10, paddingHorizontal: 20 },
  outText: { color: "#ffb4b4", fontWeight: "700" },
});
