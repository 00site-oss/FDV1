import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

/** A file from a support conversation: only for the member it belongs to and the site team. */
export const GET = route(async (_req, ctx, user) => {
  const f = await one(
    `SELECT f.name, f.mime, f.data FROM support_files f JOIN support_messages m ON m.id = f.message_id
     WHERE f.id = $1 AND ($2 OR m.user_id = $3)`,
    [toId(ctx.params.id), user.role === "admin", user.id]
  );
  if (!f) throw new HttpError(404, "File not found.");
  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.mime,
      // PDFs are downloaded, never opened as a page of this site
      "Content-Disposition": `${f.mime.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; sandbox",
      "Cache-Control": "private, max-age=3600",
      Vary: "Cookie",
    },
  });
});
