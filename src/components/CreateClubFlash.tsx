import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSession } from "../auth/session";
import { C, FcPanel, FcShell } from "./fc";

type Picture = ImagePicker.ImagePickerAsset;

export default function CreateClubFlash({ onClose }: { onClose: () => void }) {
  const { api, refreshProfile } = useSession();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [logo, setLogo] = useState<Picture | null>(null);
  const [banner, setBanner] = useState<Picture | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (kind: "logo" | "banner") => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (!result.canceled && result.assets[0]) (kind === "logo" ? setLogo : setBanner)(result.assets[0]);
  };

  const publish = async () => {
    if (!logo || !banner || !name.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const form = new FormData();
      form.append("name", name.trim());
      form.append("website", website.trim());
      for (const [kind, image] of [["logo", logo], ["banner", banner]] as const) {
        form.append(kind, { uri: image.uri, name: image.fileName || `${kind}.jpg`,
          type: image.mimeType || "image/jpeg" } as any);
      }
      await api("/clubs/create/", { method: "POST", body: form });
      await refreshProfile().catch(() => {});
      onClose();
    } catch (e: any) {
      setError(e.message || "Could not create club");
    } finally { setBusy(false); }
  };

  return <FcShell title="Add a club" onClose={onClose}>
    <FcPanel auto>
      <View style={s.form}>
        <Text style={s.label}>Club name</Text>
        <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Enter club name"
          placeholderTextColor={C.mute} maxLength={100} />
        <TextInput style={s.input} value={website} onChangeText={setWebsite} placeholder="Website URL (optional)"
          placeholderTextColor={C.mute} autoCapitalize="none" keyboardType="url" maxLength={200} />
        {([["logo", logo], ["banner", banner]] as const).map(([kind, image]) => (
          <View key={kind} style={s.field}>
            <Pressable style={s.pick} onPress={() => void pick(kind)} disabled={busy}>
              <Text style={s.pickText}>Select {kind} from gallery</Text>
            </Pressable>
            {image && <Image source={{ uri: image.uri }} style={kind === "logo" ? s.logo : s.banner} resizeMode="contain" />}
          </View>
        ))}
        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable style={[s.pick, (busy || !logo || !banner || name.trim().length < 2) && { opacity: 0.5 }]}
          onPress={publish} disabled={busy || !logo || !banner || name.trim().length < 2}>
          <Text style={s.pickText}>{busy ? "Creating…" : "Create club"}</Text>
        </Pressable>
      </View>
    </FcPanel>
  </FcShell>;
}
const s = StyleSheet.create({
  form: { gap: 12 }, field: { gap: 6 }, label: { color: C.text, fontWeight: "700" },
  input: { color: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, backgroundColor: "#0b2a4a" },
  pick: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: "#4cc2ff" },
  pickText: { color: "#04152a", fontWeight: "800" },
  logo: { width: 70, height: 70 }, banner: { width: "100%", height: 100 },
  error: { color: "#ffb4b4" },
});
