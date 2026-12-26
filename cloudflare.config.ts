import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };
import { DATABASE_ID } from "./shared/database-id.ts";

export default defineConfig({
  worker: {
    name: "dailycomposition",
    entrypoint,
    compatibilityDate: "2026-12-15",
    assets: {
      // Any page URL (like /practice) serves index.html, and React picks the page.
      notFoundHandling: "single-page-application",
      // Only these paths run the Worker. Everything else is a free static file.
      runWorkerFirst: ["/api/*"],
    },
    env: {
      DB: bindings.d1({ name: "dailycomposition", id: DATABASE_ID }),
    },
  },
});
