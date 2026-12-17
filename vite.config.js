import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset paths, so the site works from a subpath such as
  // https://<user>.github.io/dulcetrax/ as well as from the root.
  base: "./",
});
