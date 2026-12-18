import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { URL, fileURLToPath } from "node:url";

// https://vite.dev/config/
export default defineConfig({
  define: { "import.meta.env.CATEGORY_DEPLOYMENT": JSON.stringify(process.env.VERCEL_ENV || "local") },
  plugins: [
    react({
      jsxRuntime: "automatic",
      strictMode: false,
      fastRefresh: true,
      babel: {
        plugins: [],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  //   server: {
  //   proxy: {
  //     '/api': {
  //       target: 'https://api.promodata.com.au',
  //       changeOrigin: true,
  //       rewrite: (path) => path.replace(/^\/api/, ''),
  //       secure: true,
  //     },
  //   },
  // },
});
//akash
