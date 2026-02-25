import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "widget-dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: "./ui/index.html",
      output: {
        entryFileNames: "widget.js",
        chunkFileNames: "widget.js",
        assetFileNames: assetInfo => {
          if (assetInfo.name && assetInfo.name.endsWith(".css")) {
            return "widget.css";
          }
          return "widget.[ext]";
        }
      }
    }
  }
});
