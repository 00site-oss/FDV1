import { NextResponse, type NextRequest } from "next/server";
import { COPIERS, errorPage } from "@/lib/copyError";

/** Website copying programs get an error instead of the page. */
export function middleware(req: NextRequest) {
  if (!COPIERS.test(req.headers.get("user-agent") ?? "")) return NextResponse.next();
  return new NextResponse(`<!DOCTYPE html>${errorPage("Error 403: Forbidden", "Copying this website is not allowed.")}`, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// pages only: never /api (partners send their postbacks there), nor pictures and scripts
export const config = { matcher: ["/((?!api/|_next/|.*\\.(?!cgi$)[a-z0-9]+$).*)"] };
