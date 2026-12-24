import { API_BASE } from "./config";
import { CLUBS, type Club } from "./data";

export type ClubListing = { slug: string; name: string; logo_url?: string | null; website?: string };

export function clubFromListing(item: ClubListing): Club {
  const existing = CLUBS.find((club) => club.slug === item.slug);
  const artwork: Club = existing || {
    slug: item.slug, title: item.name, color: "#1967d2",
    banner: require("../assets/club/placeholder-texture.jpg"),
  };
  return { ...artwork, website: item.website || undefined, ...(item.logo_url ? { logo: { uri: API_BASE + item.logo_url }, contain: true } : {}) };
}
