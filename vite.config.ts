import { defineConfig } from "vite";
import { page } from "./src/render";

// BASE_PATH is set by the GitHub Pages workflow (/itzzzme/). Locally and on a custom domain it is "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  build: { chunkSizeWarningLimit: 900, modulePreload: false },
  plugins: [{ name: "static-page", transformIndexHtml: { order: "pre", handler: (html) => html.replace("<!--page-->", page()) } }],
});
