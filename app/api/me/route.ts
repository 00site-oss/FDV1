import { route } from "@/lib/api";
import { balance } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => ({
  user,
  points: await balance(user.id),
}));
