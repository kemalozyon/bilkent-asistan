import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The client bundle goes to /_app so it never mixes with the taste-skill kit in public/assets.
export default defineConfig({
  plugins: [react()],
  build: {
    assetsDir: "_app",
  },
});
