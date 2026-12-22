import { handlePostback } from "@/lib/offerwalls";

export const dynamic = "force-dynamic";

/**
 * Server-to-server postback from an offerwall: /api/postback/<slug>?...
 * Works with GET (query string) and POST (form or JSON body). Answers in plain text.
 */
async function handle(req: Request, ctx: { params: { slug: string } }) {
  const url = new URL(req.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((v, k) => (params[k] = v));
  if (req.method === "POST") {
    const type = req.headers.get("content-type") ?? "";
    try {
      if (type.includes("application/json")) {
        const j = await req.json();
        for (const [k, v] of Object.entries(j ?? {})) params[k] = String(v);
      } else {
        const f = new URLSearchParams(await req.text());
        f.forEach((v, k) => (params[k] = v));
      }
    } catch {
      /* ignore unreadable bodies */
    }
  }
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "";
  try {
    const r = await handlePostback(ctx.params.slug, params, ip, url.search);
    return new Response(r.body, { status: r.status, headers: { "content-type": "text/plain" } });
  } catch (e) {
    console.error(e);
    return new Response("ERROR: server error", { status: 500, headers: { "content-type": "text/plain" } });
  }
}

export const GET = handle;
export const POST = handle;
