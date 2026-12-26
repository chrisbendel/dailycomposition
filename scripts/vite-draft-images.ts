import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

/**
 * Lets the local dev server show images of photos that are still drafts.
 *
 * Approved images live in public/photos and get deployed. Draft images live in
 * catalog/drafts, which is never deployed, so /photos/... looks there too, but
 * only in development ("apply: serve").
 */
export function draftImages(): Plugin {
  return {
    name: "draft-images",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = /^\/photos\/([a-z0-9-]+\.webp)(\?.*)?$/.exec(req.url ?? "");
        if (!match) return next();

        const file = path.join(server.config.root, "catalog/drafts", match[1]);
        if (!existsSync(file)) return next();

        res.setHeader("Content-Type", "image/webp");
        res.end(readFileSync(file));
      });
    },
  };
}
