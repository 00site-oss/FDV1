import { NextResponse } from "next/server";
import { currentUser, type SessionUser } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Ctx = { params: Record<string, string> };
type Handler = (req: Request, ctx: Ctx, user: SessionUser) => Promise<unknown>;

/** Wraps a route: auth check, JSON output, uniform errors. */
export function route(h: Handler, opts: { admin?: boolean; public?: boolean } = {}) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const user = await currentUser();
      if (!opts.public && !user) throw new HttpError(401, "Please sign in.");
      if (opts.admin && user?.role !== "admin") throw new HttpError(403, "Admins only.");
      const data = await h(req, ctx, user as SessionUser);
      return data instanceof Response ? data : NextResponse.json(data ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError)
        return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
    }
  };
}

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}

export const toId = (v: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "Bad id.");
  return n;
};
