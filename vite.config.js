import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * WhatsApp and similar apps only show a link's preview picture if its address
 * is absolute. Netlify provides the site's address as URL while building.
 */
function absolutePreviewImage(siteUrl) {
  return {
    name: "absolute-preview-image",
    transformIndexHtml: {
      order: "post",
      handler: (html) =>
        siteUrl ? html.replace(/content="[^"]*og-image\.jpg"/, `content="${new URL("og-image.jpg", siteUrl)}"`) : html,
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), absolutePreviewImage(process.env.URL)],
  // Relative asset paths, so the built site works at a domain root *and* in a
  // sub-folder such as https://<user>.github.io/nostalgia-player/.
  base: "./",
  build: {
    target: "es2022",
    sourcemap: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.js"],
  },
});
