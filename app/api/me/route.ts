import { route } from "@/lib/api";
import { overallScore } from "@/lib/economy";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const extra = await one<{ suspended: boolean }>(
    "SELECT suspended FROM users WHERE id = $1",
    [user.id]
  );
  return {
    user: { ...user, suspended: !!extra?.suspended },
    // "points" = the user's Overall Score (main balance)
    points: user.role === "user" ? await overallScore(user.id) : 0,
  };
});
