import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    setupFiles: ["./tests/setupEnv.js"],
    hookTimeout: 60000,
    testTimeout: 30000,
    // Run test files one by one so in-memory MongoDB instances stay fast and deterministic
    fileParallelism: false,
  },
});
