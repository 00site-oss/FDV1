import { route } from "@/lib/api";
import { balance } from "@/lib/stats";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const extra = await one<{ suspended: boolean }>(
    "SELECT suspended FROM users WHERE id = $1",
    [user.id]
  );
  return {
    user: { ...user, suspended: !!extra?.suspended },
    points: await balance(user.id),
  };
});
