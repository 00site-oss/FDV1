"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client";

export type User = { id: number; email: string; name: string | null; role: "user" | "admin"; country?: string };

type Ctx = {
  user: User | null;
  points: number; // spendable balance
  earned: number; // lifetime points from offers and surveys
  banned: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [points, setPoints] = useState(0);
  const [earned, setEarned] = useState(0);
  const [banned, setBanned] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const d = await api<{ user: User; points: number; earned: number; banned: boolean }>("/api/me");
      setUser(d.user);
      setPoints(d.points);
      setEarned(d.earned);
      setBanned(d.banned);
    } catch {
      setUser(null);
      setPoints(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST", body: {} }).catch(() => {});
    setUser(null);
    setPoints(0);
  }, []);

  return (
    <AuthContext.Provider value={{ user, points, earned, banned, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
