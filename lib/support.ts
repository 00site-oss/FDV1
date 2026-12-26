import { HttpError, body } from "./api";
import { one, query, tx } from "./db";
import { FILE_MAX, SUPPORT_MAX } from "./supportLimits";

export const SUPPORT_PER_HOUR = 30; // messages a member can send per hour
export const FILES_PER_DAY = 10; // files a member can send per day (they are kept in the database)
const TYPING_FOR = "5 seconds"; // how long "is typing" shows after the last key press (the page repeats it every 2.5 s)

type Upload = { name: string; mime: string; data: Buffer };

/** The conversation after message `after`, and whether the other side is typing. `staff` = asked by the site team. */
export async function supportThread(userId: number, after: number, staff: boolean) {
  const [messages, typing] = await Promise.all([
    query(
      `SELECT * FROM (
         SELECT m.id, m.from_staff, m.body, m.created_at,
                CASE WHEN f.id IS NOT NULL THEN json_build_object('id', f.id, 'name', f.name, 'mime', f.mime, 'size', f.size) END AS file
         FROM support_messages m LEFT JOIN support_files f ON f.message_id = m.id
         WHERE m.user_id = $1 AND m.id > $2 ORDER BY m.id DESC LIMIT 200
       ) x ORDER BY id`,
      [userId, after]
    ),
    one(`SELECT 1 FROM support_typing WHERE user_id = $1 AND from_staff = $2 AND at > now() - interval '${TYPING_FOR}'`, [userId, !staff]),
  ]);
  return { messages, typing: !!typing };
}

export const afterOf = (req: Request) => Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;

export const setTyping = (userId: number, staff: boolean) =>
  query("INSERT INTO support_typing (user_id, from_staff) VALUES ($1,$2) ON CONFLICT (user_id, from_staff) DO UPDATE SET at = now()", [userId, staff]);

/** Reads a new message: JSON { body }, or a form with `body` and `file`. Line breaks are kept. */
export async function readMessage(req: Request): Promise<{ text: string; file: Upload | null }> {
  let raw: unknown, file: Upload | null = null;
  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    if (Number(req.headers.get("content-length") ?? 0) > FILE_MAX + 20_000) throw tooBig();
    const form = await req.formData().catch(() => { throw new HttpError(400, "The file didn't arrive. Please try again."); });
    raw = form.get("body");
    const f = form.get("file");
    if (f && typeof f !== "string") file = await readFile(f);
  } else raw = (await body<{ body?: unknown }>(req)).body;
  const text = String(raw ?? "").trim();
  if (!text && !file) throw new HttpError(400, "Write a message first.");
  if (text.length > SUPPORT_MAX) throw new HttpError(400, `Messages can be up to ${SUPPORT_MAX.toLocaleString()} characters.`);
  return { text, file };
}

const tooBig = () => new HttpError(413, `Files can be up to ${FILE_MAX / 1024 / 1024} MB.`);

async function readFile(f: File): Promise<Upload> {
  if (f.size > FILE_MAX) throw tooBig();
  const data = Buffer.from(await f.arrayBuffer());
  const mime = kindOf(data); // by its content: names and types sent by a browser can be wrong
  if (!mime) throw new HttpError(400, "You can send pictures (JPG, PNG, WebP, GIF) and PDF files.");
  const name = f.name.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069/\\"<>|:*?]/g, "").trim().slice(-80) || "file";
  return { name, mime, data };
}

function kindOf(d: Buffer) {
  const head = d.toString("latin1", 0, 12);
  if (head.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (/^GIF8[79]a/.test(head)) return "image/gif";
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") return "image/webp";
  if (head.startsWith("%PDF-")) return "application/pdf";
  return null;
}

export const saveMessage = (userId: number, staff: boolean, { text, file }: { text: string; file: Upload | null }) =>
  tx(async (q) => {
    const [m] = await q("INSERT INTO support_messages (user_id, from_staff, body) VALUES ($1,$2,$3) RETURNING id", [userId, staff, text]);
    if (file) await q("INSERT INTO support_files (message_id, name, mime, size, data) VALUES ($1,$2,$3,$4,$5)", [m.id, file.name, file.mime, file.data.length, file.data]);
    await q("DELETE FROM support_typing WHERE user_id = $1 AND from_staff = $2", [userId, staff]);
    return { id: m.id as number };
  });
