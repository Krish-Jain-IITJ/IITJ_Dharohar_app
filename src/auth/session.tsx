import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { API_BASE } from "../config";

export type Me = {
  email: string; name: string; designation: string; role: "user" | "admin"; admin_of: string[]; is_editor: boolean;
  photo_url: string; custom_photo: boolean; needs_name: boolean; needs_designation: boolean;
};

type Ctx = {
  ready: boolean; me: Me | null; token: string | null;
  signInDev: (email: string, as: "user" | "admin") => Promise<void>;
  signInGoogle: (idToken: string, as: "user" | "admin") => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (p: { display_name?: string; designation?: string }) => Promise<void>;
  redeemPasskey: (passkey: string) => Promise<void>;
  setPhoto: (uri: string | null) => Promise<void>;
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
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(KEY);
        if (saved) {
          setMe(await call("/auth/profile/", saved));
          setToken(saved);
        }
      } catch {
        await SecureStore.deleteItemAsync(KEY).catch(() => {});
      }
      setReady(true);
    })();
  }, []);

  const accept = useCallback(async (d: Me & { token: string }) => {
    const { token: t, ...rest } = d;
    await SecureStore.setItemAsync(KEY, t);
    setToken(t);
    setMe(rest);
  }, []);

  const value: Ctx = {
    ready, me, token,
    signInDev: async (email, as) => accept(await call("/auth/dev/", null, json({ email, as }))),
    signInGoogle: async (idToken, as) => accept(await call("/auth/google/", null, json({ id_token: idToken, as }))),
    signOut: async () => {
      try { await call("/auth/logout/", token, { method: "POST" }); } catch {}
      await SecureStore.deleteItemAsync(KEY).catch(() => {});
      setToken(null); setMe(null);
    },
    saveProfile: async (p) => setMe(await call("/auth/profile/", token, { ...json(p), method: "PATCH" })),
    redeemPasskey: async (passkey) => setMe(await call("/auth/editor/", token, json({ passkey }))),
    setPhoto: async (uri) => {
      if (!uri) return setMe(await call("/auth/profile/photo/", token, { method: "DELETE" }));
      const fd = new FormData();
      fd.append("photo", { uri, name: "photo.jpg", type: "image/jpeg" } as any);
      setMe(await call("/auth/profile/photo/", token, { method: "POST", body: fd }));
    },
    api: (path, init) => call(path, token, init),
    photoSource: () => ({
      uri: API_BASE + (me?.photo_url || "/api/auth/default/user/"),
      headers: me?.custom_photo && token ? { Authorization: `Token ${token}` } : undefined,
    }),
  };
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
