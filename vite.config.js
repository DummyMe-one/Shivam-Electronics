import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Keep assets relative so the app works from the project root and static subpaths.
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/@supabase/")) return "supabase-vendor";
          if (id.includes("/node_modules/framer-motion/")) return "motion-vendor";
          if (/\/node_modules\/(react|react-dom|react-router-dom|@remix-run\/router)\//.test(id)) {
            return "framework-vendor";
          }
        },
      },
    },
  },
});
// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";
// import tailwindcss from "@tailwindcss/vite";

// export default defineConfig({
//   plugins: [react(), tailwindcss()],
//   server: {
//     host: "0.0.0.0",
//     port: 3000,
//     strictPort: true,
//     hmr: {
//       port: 3000,
//     },
//   },
// });
