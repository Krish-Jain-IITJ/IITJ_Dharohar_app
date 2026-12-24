import { Image } from "react-native";

export type Club = {
  slug: string; title: string; color: string; website?: string;
  banner: any; logo?: any; contain?: boolean; bannerPos?: "top" | "center" | "bottom";
};

export const CLUBS: Club[] = [
  { slug: "gymkhana", title: "Gymkhana", color: "#1967d2", banner: require("../assets/club/gymkhana-concert.png") },
  { slug: "ignus", title: "Ignus Dharohar", color: "#e52592", banner: require("../assets/club/ignus-2027-banner.jpg"), logo: require("../assets/club/ignus-logo.jpg"), contain: true },
  { slug: "prometeo", title: "Prometeo Dharohar", color: "#1e8e3e", banner: require("../assets/club/prometeo-2027-banner.jpg"), logo: require("../assets/club/prometeo-logo.png"), contain: true },
  { slug: "tedx", title: "TEDx Dharohar", color: "#e8710a", banner: require("../assets/club/tedx-iitj-banner.jpg"), logo: require("../assets/club/tedx-logo.png"), contain: true },
  { slug: "raid", title: "RAID", color: "#129eaf", banner: require("../assets/club/raid-banner.png"), logo: require("../assets/club/raid-logo.jpg") },
  { slug: "devlup", title: "DevlUp Labs", color: "#9334e6", banner: require("../assets/club/devlup-banner.png"), logo: require("../assets/club/devlup-logo.png") },
  { slug: "swc", title: "SWC Dharohar", color: "#5f6368", banner: require("../assets/club/swc-banner.jpg"), logo: require("../assets/club/swc-logo.jpg") },
  { slug: "robotics", title: "Robotics Society", color: "#d93025", banner: require("../assets/club/robotics-banner.jpg"), logo: require("../assets/club/robotics-logo.png"), contain: true },
];

export type Upd = { id: number; title: string; summary?: string; date: string };

export const dateLabel = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

export const POR_NAMES = [
  { name: "Aarav Sharma", role: "Secretary" },
  { name: "Diya Patel", role: "Joint Secretary" },
  { name: "Rohan Mehta", role: "Technical Head" },
  { name: "Ananya Iyer", role: "Design Head" },
  { name: "Kabir Singh", role: "Events Head" },
  { name: "Meera Nair", role: "Outreach Head" },
  { name: "Vihaan Gupta", role: "Finance Head" },
  { name: "Ishita Verma", role: "Content Head" },
  { name: "Arjun Rao", role: "Operations Head" },
  { name: "Saanvi Joshi", role: "Media Head" },
];

// width / height of a bundled image, so banners can show whole instead of cropped
export const ratio = (src: any): number => {
  const a = Image.resolveAssetSource(src);
  return a && a.width && a.height ? a.width / a.height : 2;
};
