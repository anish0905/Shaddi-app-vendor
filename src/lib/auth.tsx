import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { getApiEndpoints, setRuntimeServerHost } from "../config/env";
import { getServiceByRole, type VendorServiceKey } from "../config/services";
import { setApiAuthContext } from "./api";

const SESSION_KEY = "become_vendor_session_v1";
const HOST_KEY = "become_vendor_server_host_v1";
const SERVICE_KEY = "become_vendor_active_service_v1";

export interface VendorSession {
  userId: string;
  phone: string;
  role: number;
  roleName?: string;
  token: string;
}

interface AuthContextValue {
  session: VendorSession | null;
  activeService: VendorServiceKey;
  serverHost: string | null;
  bootstrapping: boolean;
  setActiveService: (key: VendorServiceKey) => Promise<void>;
  updateServerHost: (host: string | null) => Promise<void>;
  signInWithFirebaseIdToken: (idToken: string, role: number, phone?: string) => Promise<VendorSession>;
  signInWithTestLogin: (input: {
    role: number;
    phoneNumber?: string;
    userId?: string;
  }) => Promise<VendorSession>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function safeGetItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function safeSetItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    } catch {
      // ignore storage quota / privacy mode errors
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // unsupported fallback silently ignored
  }
}

async function safeDeleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<VendorSession | null>(null);
  const [activeService, setActiveServiceState] = useState<VendorServiceKey>("halwae");
  const [serverHost, setServerHost] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [rawSession, savedHost, savedService] = await Promise.all([
        safeGetItem(SESSION_KEY),
        safeGetItem(HOST_KEY),
        safeGetItem(SERVICE_KEY),
      ]);
      if (!mounted) return;
      if (savedHost) {
        setRuntimeServerHost(savedHost);
        setServerHost(savedHost);
      }
      if (savedService) {
        setActiveServiceState(savedService as VendorServiceKey);
      }
      if (rawSession) {
        try {
          const parsed = JSON.parse(rawSession) as VendorSession;
          if (parsed?.userId && parsed?.token) {
            setApiAuthContext({ userId: parsed.userId, token: parsed.token });
            setSession(parsed);
          }
        } catch {
          await safeDeleteItem(SESSION_KEY);
        }
      }
      setBootstrapping(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function setActiveService(key: VendorServiceKey) {
    setActiveServiceState(key);
    await safeSetItem(SERVICE_KEY, key);
  }

  async function updateServerHost(host: string | null) {
    const clean = (host ?? "").trim();
    setRuntimeServerHost(clean || null);
    setServerHost(clean || null);
    if (clean) await safeSetItem(HOST_KEY, clean);
    else await safeDeleteItem(HOST_KEY);
  }

  /**
   * Matches web-vender/src/lib/api/auth.ts firebaseLogin():
   *   POST {authUrl}/api/v1/auth/firebase  { idToken, role }
   * backend findOrCreate karta hai — register + login ek hi flow hai.
   */
  async function signInWithFirebaseIdToken(
    idToken: string,
    role: number,
    phone?: string,
  ): Promise<VendorSession> {
    const { authUrl } = getApiEndpoints();
    const res = await fetch(`${authUrl}/api/v1/auth/firebase`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ idToken, role }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      message?: string;
      user?: {
        id: string;
        user_id?: string;
        phone_number?: string;
        role?: number;
        role_name?: string;
      };
    };

    if (!res.ok || !json.user) {
      throw new Error(json.message || `Sign in failed (${res.status}). Check auth-service URL.`);
    }

    const nextSession: VendorSession = {
      userId: json.user.id || json.user.user_id || "",
      phone: json.user.phone_number || phone || "",
      role: Number(json.user.role ?? role),
      roleName: json.user.role_name,
      token: idToken,
    };

    setApiAuthContext({ userId: nextSession.userId, token: nextSession.token });
    setSession(nextSession);
    await safeSetItem(SESSION_KEY, JSON.stringify(nextSession));

    const svc = getServiceByRole(role);
    await setActiveService(svc.key);
    return nextSession;
  }

  async function signInWithTestLogin(input: {
    role: number;
    phoneNumber?: string;
    userId?: string;
  }): Promise<VendorSession> {
    const { authUrl } = getApiEndpoints();
    const isPandit = input.role === 18;
    const path = isPandit ? "/api/v1/auth/pandit/test-login" : "/api/v1/auth/test-login";
    const body = isPandit
      ? { phone_number: input.phoneNumber || undefined, user_id: input.userId || undefined }
      : {
          role: input.role,
          phone_number: input.phoneNumber || undefined,
          user_id: input.userId || undefined,
        };

    const res = await fetch(`${authUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });

    const json = (await res.json().catch(() => ({}))) as {
      message?: string;
      token?: string;
      user?: {
        id: string;
        user_id?: string;
        phone_number?: string;
        role?: number;
        role_name?: string;
      };
    };

    if (!res.ok || !json.user || !json.token) {
      throw new Error(json.message || `Sign in failed (${res.status}). Check auth-service URL.`);
    }

    const nextSession: VendorSession = {
      userId: json.user.id || json.user.user_id || "",
      phone: json.user.phone_number || input.phoneNumber || "",
      role: Number(json.user.role ?? input.role),
      roleName: json.user.role_name,
      token: json.token,
    };

    setApiAuthContext({ userId: nextSession.userId, token: nextSession.token });
    setSession(nextSession);
    await safeSetItem(SESSION_KEY, JSON.stringify(nextSession));

    const svc = getServiceByRole(nextSession.role);
    await setActiveService(svc.key);
    return nextSession;
  }

  async function signOut() {
    setApiAuthContext(null);
    setSession(null);
    await safeDeleteItem(SESSION_KEY);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        activeService,
        serverHost,
        bootstrapping,
        setActiveService,
        updateServerHost,
        signInWithFirebaseIdToken,
        signInWithTestLogin,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
