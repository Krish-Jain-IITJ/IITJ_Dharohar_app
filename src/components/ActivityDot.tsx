import { StyleSheet, View } from "react-native";

export default function ActivityDot() {
  return <View accessible accessibilityLabel="New activity" style={s.dot} />;
}

const s = StyleSheet.create({
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#ff7043", borderWidth: 1, borderColor: "#fff" },
});
