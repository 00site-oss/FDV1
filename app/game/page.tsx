import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { access } from "@/lib/game";
import GameClient from "./GameClient";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

/**
 * The game page only exists for a signed-in member who has FlyDollar Credits (or a game in progress).
 * Everyone else (signed out, admins, users without credits, banned users) gets a plain 404,
 * so typing /game in the address bar shows nothing.
 */
export default async function GamePage() {
  const user = await currentUser();
  if (!user || user.role !== "user") notFound();
  const a = await access(user.id);
  if (!a.open) notFound();
  return <GameClient />;
}
