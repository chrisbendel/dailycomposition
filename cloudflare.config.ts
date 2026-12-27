import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };
import { BUCKET_NAME, PREVIEW_BUCKET_NAME } from "./shared/bucket-name.ts";
import { DATABASE_ID, PREVIEW_DATABASE_ID } from "./shared/database-id.ts";

// isPreview is true for the copy of the site that every pull request gets. It has its own
// database and images.
export default defineConfig(({ isPreview }) => ({
  // Chris has access to more than one account. This makes sure we always use the right one.
  accountId: "fb47e4777cbfbeed669ab89135ee3539",
  worker: {
    name: "dailycomposition",
    entrypoint,
    compatibilityDate: "2026-12-15",
    domains: ["dailycomposition.com", "www.dailycomposition.com"],
    // Gives previews an address on workers.dev.
    previewUrls: true,
    // Keeps error logs, so we can see what went wrong on the live site.
    observability: { enabled: true },
    assets: {
      // Any page URL (like /practice) serves index.html, and React picks the page.
      notFoundHandling: "single-page-application",
      // Only these paths run the Worker. Everything else is a free static file.
      runWorkerFirst: ["/api/*", "/photos/*"],
    },
    // Picks the new photo of the day at midnight UTC. Runs only once deployed.
    // Previews can't have a schedule. There, the first visit of the day picks the photo.
    triggers: isPreview ? undefined : [triggers.scheduled({ schedule: "0 0 * * *" })],
    env: {
      DB: isPreview
        ? bindings.d1({ name: "dailycomposition-preview", id: PREVIEW_DATABASE_ID })
        : bindings.d1({ name: "dailycomposition", id: DATABASE_ID }),
      IMAGES: bindings.r2({ name: isPreview ? PREVIEW_BUCKET_NAME : BUCKET_NAME }),
      // 60 answers a minute per internet connection: plenty for people, even a few in one
      // house, but it stops a script from filling the database. The number is just a name.
      ANSWER_LIMIT: bindings.rateLimit({ namespace: "1001", simple: { limit: 60, period: 60 } }),
    },
  },
}));
