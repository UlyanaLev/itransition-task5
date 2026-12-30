import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const env = loadEnv(mode, root, "SERVER_URL");
  return {
    server: {
      proxy: {
        "/api": { target: env.SERVER_URL || "http://localhost:3000", changeOrigin: true },
      },
    },
  };
});
