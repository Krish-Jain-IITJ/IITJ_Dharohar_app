import { Pressable, StyleSheet, Text } from "react-native";
import { C } from "../components/fc";

export const STATUSES: [string, string][] = [
  ["open", "Open"], ["in_review", "In review"], ["in_progress", "In progress"],
  ["resolved", "Resolved"], ["closed", "Closed"], ["rejected", "Rejected"], ["reopened", "Reopened"],
];
export const STATUS_LABEL: Record<string, string> = Object.fromEntries(STATUSES);
export const CATEGORIES: [string, string][] = [
  ["bug", "Bug"], ["suggestion", "Suggestion"], ["event", "Event issue"], ["membership", "Membership"], ["other", "Other"],
];
export const PRIORITIES: [string, string][] = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["urgent", "Urgent"]];

export type Ticket = {
  id: number; title: string; category: string; priority: string; status: string;
  creator: string; creator_id: number; assignees: { id: number; name: string }[];
  tags: string[]; created_at: string; updated_at: string; due_at: string | null; overdue: boolean;
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const jsonReq = (method: string, data: object): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export function Chip({ label, on, onPress, small }: { label: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[u.chip, small && u.small, on && u.on]}>
      <Text style={[u.text, small && { fontSize: 12 }, on && u.textOn]}>{label}</Text>
    </Pressable>
  );
}

const u = StyleSheet.create({
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.08)" },
  small: { paddingHorizontal: 10, paddingVertical: 4 },
  on: { backgroundColor: "#4cc2ff" },
  text: { color: C.soft, fontWeight: "600", fontSize: 13 },
  textOn: { color: "#04152a" },
});
