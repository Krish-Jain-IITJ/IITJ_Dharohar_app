import { ReactNode } from "react";
import { Image, Pressable, StyleProp, View, ViewStyle } from "react-native";

const GRUNGE = require("../../assets/images/grunge-background-photo.jpg");

// The photo is shown as it is (no dark layer). Text on it is dark navy (INK). Tints are only used to tell cards apart.
export const INK = "#04152a";
// How solid the photo is. Below 1 lets a little of the panel's grid show through. Raise toward 1 for a solid photo.
export const PHOTO_OPACITY = 0.82;
export const SHADE = "transparent";
export const SHADE_LIGHT = "rgba(255,255,255,0.28)";   // a selected card
export const SHADE_BLUE = "rgba(0,35,100,0.22)";       // admin messages
export const SHADE_PAST = "rgba(235,240,246,0.55)";    // finished things, washed out

// A message card with the grunge photo as its background. Pass onPress to make it tappable.
export default function GrungeCard({ children, style, pad = 12, shade = SHADE, onPress }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number; shade?: string; onPress?: () => void;
}) {
  const body = (
    <>
      <Image source={GRUNGE} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%", opacity: PHOTO_OPACITY }} />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: shade }} />
      <View style={{ padding: pad }}>{children}</View>
    </>
  );
  const outer: StyleProp<ViewStyle> = [{ overflow: "hidden" }, style];
  return onPress ? <Pressable style={outer} onPress={onPress}>{body}</Pressable> : <View style={outer}>{body}</View>;
}
