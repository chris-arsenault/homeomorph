import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { validateCampaign } from "./src/content/validateEncounters";

export default defineConfig({
  base: "./",
  build: { assetsInlineLimit: () => true },
  server: {
    host: "0.0.0.0",
    port: 26003,
    strictPort: true,
  },
  plugins: [
    react(),
    {
      // A file:// page cannot import sibling modules in many browsers.
      name: "standalone-game",
      apply: "build",
      enforce: "post",
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const page = bundle["index.html"];
          if (page?.type !== "asset") throw new Error("Missing game page");
          let html = String(page.source);
          for (const asset of Object.values(bundle)) {
            if (asset === page) continue;
            const script = asset.type === "chunk";
            const tag = script
              ? /<script [^>]*src="[^"]+"><\/script>/
              : /<link [^>]*rel="stylesheet"[^>]*>/;
            const match = html.match(tag)?.[0];
            if (!match?.includes(`"./${asset.fileName}"`))
              throw new Error(`Cannot embed ${asset.fileName} in the standalone game`);
            const inline = script
              ? `<script type="module">${asset.code.replace(/<\/script/gi, "<\\/script")}</script>`
              : `<style>${asset.source}</style>`;
            html = html.replace(match, () => inline);
            delete bundle[asset.fileName];
          }
          page.source = html;
        },
      },
    },
    {
      name: "validate-authored-campaign",
      buildStart() {
        const errors = validateCampaign();
        if (errors.length) throw new Error(errors.join("\n"));
      },
    },
  ],
  test: {
    environment: "happy-dom",
  },
});
