import { Image, StyleSheet, Text, View } from "react-native";
import { API_BASE } from "../config";
import { useSession } from "../auth/session";

export type AdminAuthor = {
  designation: string;
  photo_url: string;
  custom_photo: boolean;
};

export default function AdminByline({
  author,
  clubName,
  postedAt,
  compact = false,
}: {
  author?: AdminAuthor;
  clubName?: string;
  postedAt?: string;
  compact?: boolean;
}) {
  const { token } = useSession();
  const photoUrl = author?.photo_url || "/api/auth/default/admin/";
  const headers = author?.custom_photo && token ? { Authorization: `Token ${token}` } : undefined;
  const time = postedAt
    ? new Date(postedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";

  return (
    <View style={[s.row, compact && s.compactRow]}>
      <Image source={{ uri: API_BASE + photoUrl, headers }} style={[s.avatar, compact && s.compactAvatar]} />
      <View style={s.labels}>
        <Text style={s.designation} numberOfLines={1}>{author?.designation || "CLUB ADMIN"}</Text>
        {clubName ? <Text style={s.club} numberOfLines={1}>{clubName}</Text> : null}
      </View>
      {time ? <Text style={s.time} numberOfLines={1}>{time}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 42 },
  compactRow: { minHeight: 32, gap: 7 },
  compactAvatar: { width: 30, height: 30, borderRadius: 15 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#16436a" },
  labels: { flex: 1, minWidth: 0 },
  designation: { color: "#f5d886", fontSize: 13, fontWeight: "800", letterSpacing: 0.35 },
  club: { color: "#a9c4dc", fontSize: 11, marginTop: 1 },
  time: { color: "#9bb6d3", fontSize: 11, maxWidth: 100, textAlign: "right" },
});
