import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev only: serve /api/* from the same handler Vercel runs (worker/index.ts), with keys from .env.
function api(): Plugin {
  return {
    name: "local-api",
    configureServer(server) {
      const env = loadEnv("development", process.cwd(), "");
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        try {
          const { default: worker } = await server.ssrLoadModule("/worker/index.ts");
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const r: Response = await worker.fetch(
            new Request(`http://${req.headers.host}${req.url}`, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              body: chunks.length ? Buffer.concat(chunks) : undefined,
            }),
            env,
          );
          res.statusCode = r.status;
          r.headers.forEach((v, k) => k !== "set-cookie" && res.setHeader(k, v));
          const cookies = r.headers.getSetCookie();
          if (cookies.length) res.setHeader("set-cookie", cookies);
          res.end(Buffer.from(await r.arrayBuffer()));
        } catch (e) {
          next(e);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), api()],
});
