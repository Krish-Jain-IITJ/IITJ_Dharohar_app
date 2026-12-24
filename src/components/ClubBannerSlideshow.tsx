import { useEffect, useState } from "react";
import { DeviceEventEmitter, ImageBackground, type ImageSourcePropType, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { API_BASE } from "../config";

type BannerItem = { id: number; url: string; position: number };

export default function ClubBannerSlideshow({
  slug,
  fallback,
  style,
}: {
  slug: string;
  fallback: ImageSourcePropType;
  style: StyleProp<ViewStyle>;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch(`${API_BASE}/api/clubs/${slug}/banners/`)
        .then(async (response) => {
          if (!response.ok) throw new Error("Could not load club banners");
          return response.json();
        })
        .then((data: { results?: BannerItem[] }) => {
          if (alive) setImages((data.results || []).map((item) => `${API_BASE}${item.url}`));
        })
        .catch(() => {
          if (alive) setImages([]);
        });
    };
    load();
    const subscription = DeviceEventEmitter.addListener("club-banners-changed", (changedSlug: string) => {
      if (changedSlug === slug) load();
    });
    return () => { alive = false; subscription.remove(); };
  }, [slug]);

  useEffect(() => {
    if (images.length < 2) return;
    const timer = setInterval(() => setActive((current) => (current + 1) % images.length), 4500);
    return () => clearInterval(timer);
  }, [images]);

  const activeIndex = images.length ? active % images.length : 0;
  const source: ImageSourcePropType = images.length ? { uri: images[activeIndex] } : fallback;
  return (
    <View style={[style, s.wrap]}>
      <ImageBackground source={source} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {images.length > 1 ? (
        <View pointerEvents="none" style={s.dots}>
          {images.map((_, index) => <View key={index} style={[s.dot, index === activeIndex && s.dotOn]} />)}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { overflow: "hidden" },
  dots: { position: "absolute", right: 8, bottom: 7, flexDirection: "row", gap: 4, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 4, backgroundColor: "rgba(0,0,0,0.28)" },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.58)" },
  dotOn: { width: 12, backgroundColor: "#fff" },
});
