import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests de lógica pura (sin base de datos ni red). Ver docs/MAPA.md → "Tests".
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
