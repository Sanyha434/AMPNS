"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api, setToken } from "./api";

export type Role = "admin" | "alumni" | "student" | "viewer";

export type User = {
  userId: number;
  email: string;
  role: Role;
  fullName: string;
  isVerified: boolean;
  department: string | null;
  universityId?: string;
};

type Ctx = {
  user: User | null;
  profile: any;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>({
  user: null,
  profile: null,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const data = await api<{ user: User; profile: any }>("/api/auth/me");
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setToken(null);
    setUser(null);
    setProfile(null);
    window.location.href = "/";
  }

  return <AuthCtx.Provider value={{ user, profile, loading, refresh, logout }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}
