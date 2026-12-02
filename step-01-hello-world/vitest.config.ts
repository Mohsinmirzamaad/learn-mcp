import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Runs the tests inside the Workers runtime (workerd), using the same
// wrangler.jsonc as `wrangler dev`, so the tests exercise the real Worker.
export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  // The first run starts the Workers runtime and bundles the Worker, which can
  // take several seconds on Windows, so allow more than Vitest's default 5 s.
  test: { testTimeout: 30_000 },
});
