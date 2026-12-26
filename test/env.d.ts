declare namespace Cloudflare {
  interface Env {
    // Added in vitest.config.ts, for tests only.
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
