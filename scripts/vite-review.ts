import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import type { Plugin } from "vite";
import type { ReviewChange } from "../shared/types.ts";
import { readCatalog, reviewPhoto } from "./catalog.ts";

/**
 * What the /review page needs from the local dev server:
 *   GET  /dev/photos          every photo file, answers included
 *   POST /dev/photos/<id>     saves a review into the photo's file
 *   GET  /photos/<file>.webp  images, also of photos that aren't approved
 *
 * "apply: serve" means development only. None of this exists on the live site.
 */
export function review(): Plugin {
  return {
    name: "review",
    apply: "serve",
    configureServer(server) {
      const root = server.config.root;

      server.middlewares.use((req, res, next) => {
        const image = /^\/photos\/([a-z0-9-]+\.webp)(\?.*)?$/.exec(req.url ?? "");
        const file = ["public/photos", "catalog/drafts"]
          .map((folder) => path.join(root, folder, image?.[1] ?? ""))
          .find((candidate) => image && existsSync(candidate));
        if (!file) return next();
        res.setHeader("Content-Type", "image/webp");
        res.end(readFileSync(file));
      });

      server.middlewares.use("/dev/photos", async (req, res) => {
        try {
          if (req.method === "GET") return sendJson(res, 200, { photos: readCatalog(root) });

          // Browsers don't let other websites send JSON here, so they can't change photos.
          if (req.method !== "POST" || req.headers["content-type"] !== "application/json") {
            return sendJson(res, 400, { error: "Expected JSON" });
          }
          const id = (req.url ?? "").slice(1);
          const problems = reviewPhoto(root, id, (await readJson(req)) as ReviewChange);
          if (problems.length > 0) return sendJson(res, 400, { error: `Not saved: ${problems.join("; ")}.` });
          sendJson(res, 200, {});
        } catch (error) {
          sendJson(res, 500, { error: String(error) });
        }
      });
    },
  };
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
