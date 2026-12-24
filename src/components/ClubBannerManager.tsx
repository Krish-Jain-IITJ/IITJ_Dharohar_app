import { useCallback, useEffect, useState } from "react";
import { Alert, DeviceEventEmitter, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { API_BASE } from "../config";
import { useSession } from "../auth/session";

type BannerItem = { id: number; name: string; position: number; url: string };

export default function ClubBannerManager({ slug }: { slug: string }) {
  const { api } = useSession();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<BannerItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const data = await api(`/clubs/${slug}/banners/`);
    setItems(data.results || []);
  }, [api, slug]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      try {
        const data = await api(`/clubs/${slug}/banners/`);
        if (alive) setItems(data.results || []);
      } catch (error: any) {
        if (alive) setMessage(error?.message || "Could not load banners");
      }
    })();
    return () => { alive = false; };
  }, [open, api, slug]);

  const addImages = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, 10 - items.length),
      quality: 0.82,
    });
    if (picked.canceled || !picked.assets.length) return;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      for (const [index, image] of picked.assets.entries()) {
        form.append("images", {
          uri: image.uri,
          name: image.fileName || `club-banner-${Date.now()}-${index}.jpg`,
          type: image.mimeType || "image/jpeg",
        } as any);
      }
      await api(`/clubs/${slug}/banners/`, { method: "POST", body: form });
      await load();
      DeviceEventEmitter.emit("club-banners-changed", slug);
    } catch (error: any) {
      setMessage(error?.message || "Could not upload images");
    } finally {
      setBusy(false);
    }
  };

  const move = async (item: BannerItem, position: number) => {
    setBusy(true);
    setMessage("");
    try {
      const data = await api(`/clubs/${slug}/banners/${item.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position }),
      });
      setItems(data.results || []);
      DeviceEventEmitter.emit("club-banners-changed", slug);
    } catch (error: any) {
      setMessage(error?.message || "Could not change image order");
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: BannerItem) => Alert.alert("Remove banner image?", "This image will be removed from the club slideshow.", [
    { text: "Cancel", style: "cancel" },
    { text: "Remove", style: "destructive", onPress: async () => {
      setBusy(true);
      setMessage("");
      try {
        await api(`/clubs/${slug}/banners/${item.id}/`, { method: "DELETE" });
        await load();
        DeviceEventEmitter.emit("club-banners-changed", slug);
      } catch (error: any) {
        setMessage(error?.message || "Could not remove image");
      } finally {
        setBusy(false);
      }
    } },
  ]);

  return (
    <>
      <Pressable onPress={() => { setMessage(""); setOpen(true); }} style={s.openButton}>
        <Text style={s.openText}>Manage banner images</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={s.backdrop}>
          <View style={s.card}>
            <Text style={s.title}>Club banner slideshow</Text>
            <Text style={s.note}>Add up to 10 JPG, PNG, or WebP images. They rotate automatically.</Text>
            <Pressable onPress={addImages} style={[s.add, (busy || items.length >= 10) && s.disabled]} disabled={busy || items.length >= 10}>
              <Text style={s.addText}>{busy ? "Please wait…" : `+ Add images (${items.length}/10)`}</Text>
            </Pressable>
            {message ? <Text style={s.error}>{message}</Text> : null}
            <ScrollView style={s.list} contentContainerStyle={{ gap: 8 }}>
              {items.length === 0 ? <Text style={s.empty}>No uploaded banner images. The built-in club banner will be shown.</Text> : null}
              {items.map((item, index) => (
                <View key={item.id} style={s.row}>
                  <Image source={{ uri: `${API_BASE}${item.url}` }} style={s.preview} resizeMode="cover" />
                  <Text style={s.number}>{index + 1}</Text>
                  <View style={s.actions}>
                    <Pressable disabled={busy || index === 0} onPress={() => move(item, index - 1)} style={s.action}><Text style={s.actionText}>↑</Text></Pressable>
                    <Pressable disabled={busy || index === items.length - 1} onPress={() => move(item, index + 1)} style={s.action}><Text style={s.actionText}>↓</Text></Pressable>
                    <Pressable disabled={busy} onPress={() => remove(item)} style={[s.action, s.remove]}><Text style={s.removeText}>Remove</Text></Pressable>
                  </View>
                </View>
              ))}
            </ScrollView>
            <Pressable onPress={() => setOpen(false)} style={s.done}><Text style={s.doneText}>Done</Text></Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  openButton: { alignSelf: "flex-start", borderWidth: 1, borderColor: "#7fb9e8", borderRadius: 15, paddingHorizontal: 12, paddingVertical: 7, marginTop: 8 },
  openText: { color: "#c8e6ff", fontSize: 12, fontWeight: "700" },
  backdrop: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.65)", padding: 16 },
  card: { width: "100%", maxWidth: 560, maxHeight: "85%", backgroundColor: "#d9edff", borderRadius: 16, padding: 16, gap: 10 },
  title: { color: "#04152a", fontSize: 19, fontWeight: "800" },
  note: { color: "#365c7b", fontSize: 13, lineHeight: 18 },
  add: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: "#2f8fe0" },
  addText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.5 },
  list: { minHeight: 70 },
  empty: { color: "#365c7b", fontSize: 13, paddingVertical: 10 },
  error: { color: "#a51e2c", fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, padding: 6, borderWidth: 1, borderColor: "#a8c9e4", borderRadius: 10, backgroundColor: "#eef7ff" },
  preview: { width: 86, height: 50, borderRadius: 6, backgroundColor: "#c8d9e8" },
  number: { width: 18, textAlign: "center", color: "#365c7b", fontWeight: "800" },
  actions: { flex: 1, flexDirection: "row", justifyContent: "flex-end", gap: 5 },
  action: { minWidth: 34, height: 32, paddingHorizontal: 7, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: "#d5eafa" },
  actionText: { color: "#075eaa", fontWeight: "800", fontSize: 16 },
  remove: { backgroundColor: "#ffe0e0" },
  removeText: { color: "#a51e2c", fontSize: 11, fontWeight: "800" },
  done: { alignSelf: "flex-end", backgroundColor: "#2f8fe0", borderRadius: 16, paddingHorizontal: 16, paddingVertical: 9 },
  doneText: { color: "#fff", fontWeight: "800" },
});
