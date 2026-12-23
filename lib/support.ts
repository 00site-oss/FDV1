import { HttpError } from "./api";
import { query } from "./db";

export const SUPPORT_MAX = 1000; // characters per message
export const SUPPORT_PER_HOUR = 30; // messages a member can send per hour

export type SupportMsg = { id: number; from_staff: boolean; body: string; created_at: string };

export const supportThread = (userId: number, after = 0) =>
  query<SupportMsg>(
    `SELECT * FROM (
       SELECT id, from_staff, body, created_at FROM support_messages WHERE user_id = $1 AND id > $2 ORDER BY id DESC LIMIT 200
     ) x ORDER BY id`,
    [userId, after]
  );

/** Trims a message and checks its length. Line breaks are kept. */
export function supportText(v: unknown) {
  const text = String(v ?? "").trim();
  if (!text) throw new HttpError(400, "Write a message first.");
  if (text.length > SUPPORT_MAX) throw new HttpError(400, `Messages can be up to ${SUPPORT_MAX.toLocaleString()} characters.`);
  return text;
}
