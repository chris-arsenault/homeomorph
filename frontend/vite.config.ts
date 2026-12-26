import { yarnCampaign } from "@yarnomancy/campaign/vite";
import { validateBindings } from "./src/content/bindings";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { validateCampaign } from "./src/content/validateEncounters";

const standalone: Plugin = {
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
};

const storefront: Plugin = {
  name: "frontier-arcana-card",
  apply: "build",
  transformIndexHtml(_, { bundle }) {
    const image = Object.values(bundle ?? {}).find(
      (file) => file.type === "asset" && file.names.includes("homeomorph.webp")
    );
    if (!image) throw new Error("Missing Homeomorph sharing image");
    const page = "https://frontierarcana.com/homeomorph/";
    const url = new URL(image.fileName, page).href;
    // Main-Town reads og:image into its listing. Use the Open Graph URL alias
    // for sharing until Main-Town can lay out pictures inside its slanted text.
    return [
      { tag: "meta", attrs: { property: "og:title", content: "Homeomorph" } },
      { tag: "meta", attrs: { property: "og:type", content: "website" } },
      { tag: "meta", attrs: { property: "og:url", content: page } },
      { tag: "meta", attrs: { property: "og:image:url", content: url } },
      { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      { tag: "meta", attrs: { name: "twitter:image", content: url } },
      {
        tag: "meta",
        attrs: {
          property: "og:image:alt",
          content: "Mara watches a rescue boat enter Whorl beneath a suspended tram.",
        },
      },
    ];
  },
};

export default defineConfig(({ mode }) => {
  const offline = mode === "offline";
  return {
    base: "./",
    publicDir: false,
    build: offline
      ? { outDir: "dist", assetsInlineLimit: () => true }
      : { outDir: "dist-web", assetsInlineLimit: 0 },
    server: {
      host: "0.0.0.0",
      port: 26003,
      strictPort: true,
    },
    plugins: [
      react(),
      yarnCampaign(validateBindings),
      offline ? standalone : storefront,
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
  };
});
