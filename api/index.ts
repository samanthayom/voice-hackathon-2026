// Vercel Function. vercel.json rewrites every /api/<path> here as /api?__path=<path>,
// and the request goes to the same handler used in dev (worker/index.ts).
import worker from "../worker/index.js";

declare const process: { env: Record<string, string | undefined> };

const handle = (req: Request) => {
  const path = new URL(req.url).searchParams.get("__path");
  return worker.fetch(req, process.env as never, path === null ? undefined : `/api/${path}`);
};

export const GET = handle;
export const POST = handle;
