import { route } from "@/lib/api";
import { walletFor } from "@/lib/economy";

export const dynamic = "force-dynamic";

/** Overall Score, cash, conversion options, $1 gift card progress, live giveaways. */
export const GET = route(async (_req, _ctx, user) => walletFor(user.id));
