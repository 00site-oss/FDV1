"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { pointsMoney } from "@/lib/money";
import type { CardInfo } from "@/lib/vgc";

export type User = { id: number; email: string; name: string | null; role: "user" | "admin"; country?: string };

type Ctx = {
  user: User | null;
  points: number; // spendable balance
  earned: number; // lifetime points from offers and surveys
  banned: boolean; // suspended: can't earn, chat or cash out
  flag: string; // why, when an automatic check did it: 'vpn' | 'household'
  completion: number; // Completion rate in %, for the warning
  credits: number; // FlyDollar Credits (game)
  gameOpen: boolean; // the game button shows only when this is true
  card: CardInfo | null; // Virtual Game Card, null = not needed to cash out
  money: (points: number, price?: boolean) => string; // points in the currency of the member's country
  currency: string;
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
  const [flag, setFlag] = useState("");
  const [completion, setCompletion] = useState(100);
  const [credits, setCredits] = useState(0);
  const [gameOpen, setGameOpen] = useState(false);
  const [card, setCard] = useState<CardInfo | null>(null);
  const [fx, setFx] = useState({ currency: "USD", rate: 1 });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const d = await api<{ user: User; points: number; earned: number; banned: boolean; flag?: string; completion?: number; credits?: number; gameOpen?: boolean; card?: CardInfo | null; fx?: typeof fx }>("/api/me");
      setUser(d.user);
      setPoints(d.points);
      setEarned(d.earned);
      setBanned(d.banned);
      setFlag(d.flag ?? "");
      setCompletion(d.completion ?? 100);
      setCredits(d.credits ?? 0);
      setGameOpen(!!d.gameOpen);
      setCard(d.card ?? null);
      if (d.fx) setFx(d.fx);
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

  const money = useCallback((n: number, price = false) => pointsMoney(n, fx, price), [fx]);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST", body: {} }).catch(() => {});
    setUser(null);
    setPoints(0);
  }, []);

  return (
    <AuthContext.Provider value={{ user, points, earned, banned, flag, completion, credits, gameOpen, card, money, currency: fx.currency, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
