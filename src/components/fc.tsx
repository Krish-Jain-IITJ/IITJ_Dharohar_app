import { ReactNode } from "react";
import { Dimensions, Image, ImageBackground, ImageSourcePropType, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// Blue "flashcard" shell shared by every popup (like .fc-card on the website)
export function FcShell({ title, onClose, banner, children }: { title: string; onClose: () => void; banner?: ReactNode; children: ReactNode }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={f.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView style={f.center} pointerEvents="box-none">
          <ImageBackground source={require("../../assets/club/blue_texture.png")} style={f.card} imageStyle={{ borderRadius: 20 }}>
            <View style={f.top}>
              <Text style={f.title} numberOfLines={1}>{title}</Text>
              <Pressable onPress={onClose} style={f.close} hitSlop={10}><Text style={f.closeX}>✕</Text></Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 14, paddingTop: 4, gap: 14 }}>
              {banner}
              {children}
            </ScrollView>
          </ImageBackground>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// The grid-textured panel (.fc-updates)
export function FcPanel({ children, auto = false }: { children: ReactNode; auto?: boolean }) {
  return (
    <ImageBackground
      source={require("../../assets/club/grid-bg.jpg")}
      style={[f.panel, auto ? { minHeight: Dimensions.get("window").height * 0.51 } : { height: Dimensions.get("window").height * 0.51 }]}
      imageStyle={{ borderRadius: 16 }}
    >
      <View style={f.panelTint} />
      <Image source={require("../../assets/club/logo-watermark.png")} style={f.mark} resizeMode="contain" pointerEvents="none" />
      <View style={{ padding: 14 , flex: 1}}>{children}</View>
    </ImageBackground>
  );
}

export const C = { text: "#eaf4ff", soft: "#dcecff", mute: "#b9d8f5", tag: "#9fd4ff", line: "rgba(120,190,255,0.3)" };

const f = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 24 },
  card: { maxHeight: "93%", borderRadius: 20, overflow: "hidden", backgroundColor: "#06182e", borderWidth: 1, borderColor: "rgba(10,60,107,0.4)", elevation: 24, shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 20 } },
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(4,15,31,0.15)" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  title: { flex: 1, color: C.text, fontSize: 24, fontWeight: "700" },
  close: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: "#4cc2ff", backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  closeX: { color: "#fff", fontSize: 18 },
  panel: { borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  mark: { position: "absolute", top: "8%", bottom: "8%", left: 0, right: 0, width: "100%", height: "84%", opacity: 0.6 },
  panelTint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(4,15,31,0.25)" },
});
export function Tex({ source, style, outerStyle, children, radius = 0 }: { source: ImageSourcePropType; style?: StyleProp<ViewStyle>; outerStyle?: StyleProp<ViewStyle>; children?: ReactNode; radius?: number }) {
  return (
    <View style={[{ overflow: "hidden", borderRadius: radius }, outerStyle]}>
      <Image source={source} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <View style={style}>{children}</View>
    </View>
  );
}