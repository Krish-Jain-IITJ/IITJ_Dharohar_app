import { useEffect, useRef, useState } from "react";
import { Alert, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { clubUpdates } from "../api";
import { invalidate } from "../cache";
import { API_BASE } from "../config";
import { Club } from "../data";
import { useSession } from "../auth/session";
import AdminByline from "./AdminByline";
import type { AdminAuthor } from "./AdminByline";
import FeedbackPanel from "../feedback/FeedbackPanel";
import HelpPanel from "./HelpPanel";
import ActivityDot from "./ActivityDot";
import type { Activity, Section } from "../activity";
import EventsPanel from "./EventsPanel";
import ClubBannerSlideshow from "./ClubBannerSlideshow";
import ClubBannerManager from "./ClubBannerManager";
import GrungeCard, { INK, SHADE, SHADE_LIGHT } from "./GrungeCard";
import { C, FcPanel, FcShell, Tex } from "./fc";

type U = {
  id: number; title: string; summary?: string; category?: string; date: string; link_url?: string;
  created_at?: string; published_at?: string; updated_at?: string; author?: AdminAuthor;
  attachments?: { id: number; name: string; size?: number; url: string }[];
};

export default function ClubFlash({ club, onClose, activity, isUnread, onRead, onActivityChanged }: {
  club: Club; onClose: () => void; activity?: Activity; isUnread: (section: Section) => boolean;
  onRead: (section: Section) => void; onActivityChanged: () => void;
}) {
  const { me, token, api } = useSession();
  const [ups, setUps] = useState<U[] | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"updates" | "events" | "help" | "feedback">("updates");
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [reload, setReload] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [expandedSummary, setExpandedSummary] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [link, setLink] = useState("");
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const canManage = !!me?.is_editor || !!me?.admin_of?.includes(club.slug);
  const initialRead = useRef(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (activity && !initialRead.current) {
      initialRead.current = true;
      onRead(tab);
    }
  }, [activity, tab, onRead]);
  const selectTab = (next: Section) => {
    if (isUnread(next)) {
      onRead(next);
      setRevision((value) => value + 1);
      if (next === "events") invalidate(`/clubs/${club.slug}/events/`);
    }
    setTab(next);
  };

  useEffect(() => {
    let alive = true;
    invalidate(`/clubs/${club.slug}/updates/`);
    const request = canManage
      ? api(`/clubs/${club.slug}/updates/?history=1`)
      : clubUpdates(club.slug).then((results) => ({ results, next_page: null }));
    request.then((data) => {
      if (alive) { setUps(data.results); setNextPage(data.next_page); setErr(""); }
    }).catch((e) => {
      if (alive) { setErr(String(e)); setUps([]); }
    });
    return () => { alive = false; };
  }, [api, canManage, club.slug, activity?.updates, reload]);

  const loadOlder = async () => {
    if (!nextPage || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await api(`/clubs/${club.slug}/updates/?history=1&page=${nextPage}`);
      setUps((current) => {
        const ids = new Set((current || []).map((u) => u.id));
        return [...(current || []), ...data.results.filter((u: U) => !ids.has(u.id))];
      });
      setNextPage(data.next_page);
    } catch (e: any) { setErr(e.message || "Could not load older updates"); }
    finally { setLoadingOlder(false); }
  };

  const removeUpdate = (id: number) => {
    const remove = async () => {
      setDeleting(id); setErr("");
      try {
        await api(`/clubs/${club.slug}/updates/${id}/`, { method: "DELETE" });
        setUps((current) => (current || []).filter((u) => u.id !== id));
        invalidate(`/clubs/${club.slug}/updates/`);
        setReload((value) => value + 1);
        onActivityChanged();
      } catch (e: any) { setErr(e.message || "Could not delete update"); }
      finally { setDeleting(null); }
    };
    if (Platform.OS === "web") {
      if (window.confirm("Delete this update permanently?")) void remove();
    } else {
      Alert.alert("Delete update?", "This permanently removes the update.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => void remove() },
      ]);
    }
  };

  const pickFiles = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: true, copyToCacheDirectory: true });
    if (!result.canceled) setFiles((current) => [...current, ...result.assets].slice(0, 5));
  };

  const saveUpdate = async () => {
    setSaveError("");
    setSaving(true);
    try {
      const form = new FormData();
      form.append("title", title.trim());
      form.append("summary", summary.trim());
      form.append("category", "announcement");
      form.append("audience", "public");
      form.append("status", "published");
      form.append("link_url", link.trim());
      for (const file of files) {
        form.append("attachments", { uri: file.uri, name: file.name, type: file.mimeType || "application/octet-stream" } as any);
      }
      const created = await api(`/clubs/${club.slug}/updates/`, { method: "POST", body: form });
      setUps((current) => [created, ...(current || [])]);
      setActive(created.id);
      setShowAdd(false);
      invalidate(`/clubs/${club.slug}/updates/`);
      onActivityChanged();
      setTitle(""); setSummary(""); setLink(""); setFiles([]);
    } catch (e: any) {
      setSaveError(e?.message || "Could not add update");
    } finally {
      setSaving(false);
    }
  };

  const openAttachment = async (attachment: NonNullable<U["attachments"]>[number]) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Token ${token}`;
      const response = await expoFetch(API_BASE + attachment.url, { headers });
      if (!response.ok) throw new Error(`Download failed (${response.status})`);
      const name = attachment.name.replace(/[\\/:*?"<>|]/g, "_") || "attachment";
      const file = new File(Paths.cache, `${attachment.id}-${name}`);
      await file.write(await response.bytes());
      if (await File.canPreview(file)) await File.preview(file, { title: attachment.name });
      else Alert.alert("Preview unavailable", "This file type is not supported by the apps on this device.");
    } catch (e: any) {
      Alert.alert("Could not open attachment", e?.message || "Please try again.");
    }
  };

  const tabs = [["updates", "Updates"], ["events", "Events"], ["help", "Help"], ["feedback", "Grievance"]] as const;

  return (
    <FcShell title={club.title} onClose={onClose} banner={<ClubBannerSlideshow slug={club.slug} fallback={club.banner} style={s.banner} />}>
      <FcPanel auto={tab === "feedback"}>
        <View style={s.head}>
          <View style={s.tabs}>
            {tabs.map(([k, label]) => (
              <Pressable key={k} onPress={() => selectTab(k)} style={[s.tab, tab === k && s.tabOn]}>
                <Text style={[s.tabText, tab === k && s.tabTextOn]}>{label}</Text>
                {isUnread(k) && <ActivityDot />}
              </Pressable>
            ))}
          </View>
          {canManage ? <ClubBannerManager slug={club.slug} /> : null}
        </View>

        {tab === "help" ? (
          <HelpPanel key={revision} slug={club.slug} canManage={canManage} onChanged={onActivityChanged} />
        ) : tab === "events" ? (
          <EventsPanel key={revision} slug={club.slug} />
        ) : tab === "updates" ? (
          <View style={{ flex: 1 }}>
            {canManage && !showAdd ? <Pressable onPress={() => { setSaveError(""); setShowAdd(true); }} style={s.addUpdate}><Text style={s.addUpdateText}>+ Add update</Text></Pressable> : null}
            {ups && ups.length > 0 ? <Text style={s.badge}>{ups.length} updates</Text> : null}
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 4 }}>
              {canManage && showAdd && (
                <View style={s.form}>
                  <Text style={s.formTitle}>New update</Text>
                  <TextInput value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor="#9bb6d3" style={s.formInput} maxLength={150} />
                  <TextInput value={summary} onChangeText={setSummary} placeholder="What should everyone know?" placeholderTextColor="#9bb6d3" style={[s.formInput, s.summaryInput]} multiline maxLength={1000} />
                  <TextInput value={link} onChangeText={setLink} placeholder="Link (optional)" placeholderTextColor="#9bb6d3" style={s.formInput} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
                  <Pressable onPress={pickFiles} style={s.addFile} disabled={saving}>
                    <Text style={s.addFileText}>Attach files (up to 5)</Text>
                  </Pressable>
                  {files.map((file, i) => (
                    <Pressable key={`${file.uri}-${i}`} onPress={() => setFiles((current) => current.filter((_, j) => j !== i))}>
                      <Text style={s.fileName}>× {file.name} (tap to remove)</Text>
                    </Pressable>
                  ))}
                  {saveError ? <Text style={s.err}>{saveError}</Text> : null}
                  <View style={s.formActions}>
                    <Pressable onPress={() => { setShowAdd(false); setSaveError(""); setTitle(""); setSummary(""); setLink(""); setFiles([]); }} style={s.cancelButton} disabled={saving}>
                      <Text style={s.cancelText}>Cancel</Text>
                    </Pressable>
                    <Pressable onPress={saveUpdate} style={s.saveButton} disabled={saving || !title.trim() || !summary.trim()}>
                      <Text style={s.saveText}>{saving ? "Publishing…" : "Publish update"}</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {err ? <Text style={s.err}>{err}</Text> : null}
              {ups === null ? <Text style={s.note}>Loading…</Text> : null}
              {ups && !ups.length && !err ? <Text style={s.note}>No updates yet.</Text> : null}
              {(ups || []).map((u) => {
                const on = (active ?? ups![0].id) === u.id;
                return (
                  <GrungeCard key={u.id} pad={8} onPress={() => setActive(u.id)} style={[s.item, on && s.itemOn]} shade={on ? SHADE_LIGHT : SHADE}>
                    <AdminByline compact author={u.author} postedAt={u.updated_at || u.published_at || u.created_at || u.date} />
                    <Text style={s.itTitle}>{u.title}</Text>
                    {u.summary ? <>
                      <Text style={s.itText} numberOfLines={expandedSummary === u.id || u.summary.length <= 100 ? undefined : 3}>{u.summary}</Text>
                      {u.summary.length > 100 && <Pressable onPress={() => setExpandedSummary(expandedSummary === u.id ? null : u.id)}>
                        <Text style={s.readMore}>{expandedSummary === u.id ? "Read less" : "Read more"}</Text>
                      </Pressable>}
                    </> : null}
                    {u.link_url ? <Pressable onPress={() => Linking.openURL(u.link_url!)}><Text style={s.attachmentLink}>Open update link</Text></Pressable> : null}
                    {(u.attachments || []).map((attachment) => (
                      <Pressable key={attachment.id} onPress={() => openAttachment(attachment)}><Text style={s.attachmentLink}>📎 {attachment.name}</Text></Pressable>
                    ))}
                    {canManage && <Pressable onPress={() => removeUpdate(u.id)} disabled={deleting !== null} style={s.deleteButton}>
                      <Text style={s.deleteText}>{deleting === u.id ? "Deleting…" : "Delete update"}</Text>
                    </Pressable>}
                  </GrungeCard>
                );
              })}
              {canManage && nextPage && <Pressable onPress={loadOlder} disabled={loadingOlder} style={s.more}>
                <Text style={s.moreText}>{loadingOlder ? "Loading…" : "Load older updates"}</Text>
              </Pressable>}
            </ScrollView>

          </View>
         ) : tab === "feedback" ? (
          <FeedbackPanel key={revision} slug={club.slug} />
        ) : (
          <GrungeCard style={s.helpCard}>
            <Text style={s.helpText}>
              Help needs you to sign in. Sign-in for the app is coming soon; for now use the website for this.
            </Text>
          </GrungeCard>
        )}
      </FcPanel>

      <Text style={s.label}>Quick Links</Text>
      <Pressable accessibilityRole="link" onPress={() => {
        const url = club.website || "https://www.iitj.ac.in";
        void Linking.openURL(url).catch(() => Alert.alert("Could not open website"));
      }}>
        <Tex source={require("../../assets/club/grid-bg.jpg")} radius={14} outerStyle={s.boxOuter} style={s.box}>
          <View style={[s.avatar, { backgroundColor: club.logo ? "#fff" : club.color }]}>
            {club.logo ? (
              <Image source={club.logo} style={{ width: "100%", height: "100%" }} resizeMode={club.contain ? "contain" : "cover"} />
            ) : <Text style={s.avLetter}>{club.title[0]}</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.linkT}>{club.title}</Text>
            <Text style={s.linkS}>{club.website ? "Website" : "IITJ website"}</Text>
          </View>
        </Tex>
      </Pressable>


    </FcShell>
  );
}

const s = StyleSheet.create({
  banner: { width: "100%", height: 150, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  head: { marginBottom: 10 },
  body: { paddingHorizontal: 16, paddingTop: 34, paddingBottom: 10, minHeight: 150, backgroundColor: "#fff" },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.08)" },
  tabOn: { backgroundColor: "#4cc2ff" },
  tabText: { color: C.soft, fontWeight: "600", fontSize: 13 },
  tabTextOn: { color: "#04152a" },
  badge: { alignSelf: "flex-end", color: "#04152a", backgroundColor: "#9fd4ff", fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: "hidden", marginBottom: 6 },
  item: { borderRadius: 10, borderLeftWidth: 3, borderLeftColor: "rgba(4,21,42,0.35)", marginBottom: 5, borderWidth: 1, borderColor: "#1d5f9e" },
  itemOn: { borderLeftColor: INK, borderColor: INK },
  addUpdate: { alignSelf: "flex-end", backgroundColor: "#2f8fe0", borderRadius: 15, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 6 },
  addUpdateText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  form: { padding: 12, borderRadius: 10, marginBottom: 10, gap: 8, backgroundColor: "#0b2a4a", borderWidth: 1, borderColor: "#2f6ea8" },
  formTitle: { color: C.tag, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  formInput: { backgroundColor: "rgba(2,14,34,0.82)", borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 14 },
  summaryInput: { minHeight: 96, textAlignVertical: "top" },
  addFile: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: "rgba(47,143,224,0.18)" },
  addFileText: { color: "#075eaa", fontWeight: "700", fontSize: 13 },
  fileName: { color: C.text, fontSize: 12, paddingVertical: 2 },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 4 },
  cancelButton: { borderWidth: 1, borderColor: "#4d82b3", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  cancelText: { color: C.text, fontWeight: "700" },
  saveButton: { backgroundColor: "#2f8fe0", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  saveText: { color: "#fff", fontWeight: "800" },
  attachmentLink: { color: "#075eaa", textDecorationLine: "underline", marginTop: 6, fontSize: 13, fontWeight: "600" },
  helpCard: { borderRadius: 10, borderWidth: 1, borderColor: "#1d5f9e", marginTop: 4 },
  helpText: { color: INK, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  tag: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: INK },
  time: { fontSize: 12, color: INK },
  itTitle: { color: INK, fontSize: 15, fontWeight: "700", marginTop: 2 },
  itText: { color: INK, fontSize: 13, lineHeight: 17, marginTop: 2 },
  readMore: { color: "#075eaa", fontSize: 12, fontWeight: "700", marginTop: 2 },
  deleteButton: { alignSelf: "flex-end", paddingVertical: 6, paddingHorizontal: 10, marginTop: 4 },
  deleteText: { color: "#a31212", fontWeight: "700", fontSize: 13 },
  more: { alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.12)", marginTop: 2 },
  moreText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  note: { color: C.mute, fontSize: 14, lineHeight: 20, paddingVertical: 6 },
  err: { color: "#ffb4b4", marginBottom: 6 },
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
