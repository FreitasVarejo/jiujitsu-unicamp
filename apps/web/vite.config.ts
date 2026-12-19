import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import tsconfigPaths from "vite-tsconfig-paths";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // SITE_API_PROXY_TARGET é do servidor de dev (não vai para o bundle): sem
  // ela, `/api/site/` não passa por proxy. Em produção, o Traefik faz esse papel.
  const { SITE_API_PROXY_TARGET } = loadEnv(mode, process.cwd(), "SITE_API_");
  const siteApiProxy = SITE_API_PROXY_TARGET
    ? {
        "^/api/site/": { target: SITE_API_PROXY_TARGET, changeOrigin: true },
      }
    : undefined;

  return {
    plugins: [react(), tsconfigPaths(), svgr()],
    base: "/",
    server: { proxy: siteApiProxy },
    preview: { proxy: siteApiProxy },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            "schedule-x": [
              "@schedule-x/react",
              "@schedule-x/calendar",
              "@schedule-x/theme-default",
              "@schedule-x/events-service",
              "@schedule-x/calendar-controls",
              "@schedule-x/current-time",
              "temporal-polyfill",
            ],
          },
        },
      },
    },
  };
});
