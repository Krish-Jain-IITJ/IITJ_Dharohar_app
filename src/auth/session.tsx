import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import { API_BASE } from "../config";
import { registerPushToken } from "../notify";

export type Me = {
  email: string; name: string; designation: string; role: "user" | "admin"; admin_of: string[]; is_editor: boolean;
  photo_url: string; custom_photo: boolean; needs_name: boolean; needs_designation: boolean;
  feed_clubs: string[]; feed_configured: boolean; feed_available: { slug: string; name: string; logo_url?: string | null; website?: string }[];
};

type Ctx = {
  ready: boolean; me: Me | null; token: string | null;
  signInDev: (email: string, as: "user" | "admin", passkey?: string) => Promise<void>;
  signInGoogle: (idToken: string, as: "user" | "admin", passkey?: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (p: { display_name?: string; designation?: string }) => Promise<void>;
  redeemPasskey: (passkey: string) => Promise<void>;
  setPhoto: (uri: string | null) => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveFeedClubs: (slugs: string[]) => Promise<void>;
  api: (path: string, init?:RequestInit) => Promise<any>;
  photoSource: () => { uri: string; headers?: Record<string, string> };
};

const KEY = "dharohar.token";
const Session = createContext<Ctx>(null as unknown as Ctx);
export const useSession = () => useContext(Session);

async function call(path: string, token: string | null, init: RequestInit = {}) {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (token) headers.Authorization = `Token ${token}`;
  const r = await fetch(API_BASE + "/api" + path, { ...init, headers });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = body.detail || (Array.isArray(body) ? body[0] : "") || `Error ${r.status}`;
    throw Object.assign(new Error(String(msg)), { status: r.status });
  }
  return body;
}
const json = (data: object): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const registerDevice = useCallback(async (authToken: string) => {
    const deviceToken = await registerPushToken();
    if (!deviceToken) return;
    try {
      await call("/auth/push-token/", authToken, json({ token: deviceToken, platform: Platform.OS }));
      setPushToken(deviceToken);
    } catch (error) {
      console.warn("Could not register this device for notifications.", error);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(KEY);
        if (saved) {
          setMe(await call("/auth/profile/", saved));
          setToken(saved);
          void registerDevice(saved);
        }
      } catch {
        await SecureStore.deleteItemAsync(KEY).catch(() => {});
      }
      setReady(true);
    })();
  }, [registerDevice]);

  const accept = useCallback(async (d: Me & { token: string }) => {
    const { token: t, ...rest } = d;
    await SecureStore.setItemAsync(KEY, t);
    setToken(t);
    setMe(rest);
    void registerDevice(t);
  }, [registerDevice]);

  const value: Ctx = {
    ready, me, token,
    signInDev: async (email, as, passkey) => accept(await call("/auth/dev/", null, json({ email, as, passkey }))),
    signInGoogle: async (idToken, as, passkey) => accept(await call("/auth/google/", null, json({ id_token: idToken, as, passkey }))),
    signOut: async () => {
      if (token && pushToken) {
        await call("/auth/push-token/", token, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: pushToken }) }).catch(() => {});
      }
      try { await call("/auth/logout/", token, { method: "POST" }); } catch {}
      await SecureStore.deleteItemAsync(KEY).catch(() => {});
      setToken(null); setMe(null); setPushToken(null);
    },
    saveProfile: async (p) => setMe(await call("/auth/profile/", token, { ...json(p), method: "PATCH" })),
    redeemPasskey: async (passkey) => setMe(await call("/auth/editor/", token, json({ passkey }))),
    setPhoto: async (uri) => {
      if (!uri) return setMe(await call("/auth/profile/photo/", token, { method: "DELETE" }));
      const fd = new FormData();
      fd.append("photo", { uri, name: "photo.jpg", type: "image/jpeg" } as any);
      setMe(await call("/auth/profile/photo/", token, { method: "POST", body: fd }));
    },
    refreshProfile: async () => { if (token) setMe(await call("/auth/profile/", token)); },
    saveFeedClubs: async (slugs) => {
      const result = await call("/auth/feed-clubs/", token, { ...json({ selected: slugs }), method: "PUT" });
      setMe((current) => current ? { ...current, feed_clubs: result.selected, feed_configured: result.configured } : current);
    },
    api: (path, init) => call(path, token, init),
    photoSource: () => ({
      uri: API_BASE + (me?.photo_url || "/api/auth/default/user/"),
      headers: me?.custom_photo && token ? { Authorization: `Token ${token}` } : undefined,
    }),
  };
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
