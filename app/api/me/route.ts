import { route } from "@/lib/api";
import { overallScore } from "@/lib/economy";
import { enforceStanding } from "@/lib/suspension";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  if (user.role !== "user") return { user: { ...user, suspended: false }, points: 0, standing: null };
  const standing = await enforceStanding(user.id);
  return {
    user: { ...user, suspended: standing.suspended },
    // "points" = the user's Overall Score (main balance)
    points: await overallScore(user.id),
    standing, // Account Score: 100 − 10 per bad day (see lib/suspension.ts)
  };
});
