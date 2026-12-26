import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };
import { BUCKET_NAME } from "./shared/bucket-name.ts";
import { DATABASE_ID } from "./shared/database-id.ts";

export default defineConfig({
  // Chris has access to more than one account. This makes sure we always use the right one.
  accountId: "fb47e4777cbfbeed669ab89135ee3539",
  worker: {
    name: "dailycomposition",
    entrypoint,
    compatibilityDate: "2026-12-15",
    domains: ["dailycomposition.com"],
    // Keeps error logs, so we can see what went wrong on the live site.
    observability: { enabled: true },
    assets: {
      // Any page URL (like /practice) serves index.html, and React picks the page.
      notFoundHandling: "single-page-application",
      // Only these paths run the Worker. Everything else is a free static file.
      runWorkerFirst: ["/api/*", "/photos/*"],
    },
    // Picks the new photo of the day at midnight UTC. Runs only once deployed.
    triggers: [triggers.scheduled({ schedule: "0 0 * * *" })],
    env: {
      DB: bindings.d1({ name: "dailycomposition", id: DATABASE_ID }),
      IMAGES: bindings.r2({ name: BUCKET_NAME }),
    },
  },
});
