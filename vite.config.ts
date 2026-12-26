import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { draftImages } from "./scripts/vite-draft-images.ts";

export default defineConfig({
  plugins: [draftImages(), react(), cloudflare()],
});
