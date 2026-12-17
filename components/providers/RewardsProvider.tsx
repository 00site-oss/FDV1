"use client";

import React, { createContext, useContext, useMemo, useState } from "react";

type Role = "user" | "admin";

type Ctx = {
  points: number;
  role: Role | null;
  userEmail: string | null;
  completedOffers: string[];
  completedSurveys: string[];
  login: (email: string, role: Role) => void;
  logout: () => void;
  completeOffer: (id: string, pts: number) => void;
  completeSurvey: (id: string, pts: number) => void;
  redeem: (cost: number) => boolean;
};

const RewardsContext = createContext<Ctx | null>(null);

export function RewardsProvider({ children }: { children: React.ReactNode }) {
  const [points, setPoints] = useState(100);
  const [role, setRole] = useState<Role | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [completedOffers, setCompletedOffers] = useState<string[]>([]);
  const [completedSurveys, setCompletedSurveys] = useState<string[]>([]);

  const value = useMemo<Ctx>(
    () => ({
      points,
      role,
      userEmail,
      completedOffers,
      completedSurveys,
      login: (email, r) => {
        setUserEmail(email);
        setRole(r);
      },
      logout: () => {
        setRole(null);
        setUserEmail(null);
      },
      completeOffer: (id, pts) => {
        if (completedOffers.includes(id)) return;
        setCompletedOffers((prev) => [...prev, id]);
        setPoints((p) => p + pts);
      },
      completeSurvey: (id, pts) => {
        if (completedSurveys.includes(id)) return;
        setCompletedSurveys((prev) => [...prev, id]);
        setPoints((p) => p + pts);
      },
      redeem: (cost) => {
        if (points < cost) return false;
        setPoints((p) => p - cost);
        return true;
      },
    }),
    [points, role, userEmail, completedOffers, completedSurveys]
  );

  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}

export function useRewards() {
  const ctx = useContext(RewardsContext);
  if (!ctx) throw new Error("useRewards must be used inside RewardsProvider");
  return ctx;
}
