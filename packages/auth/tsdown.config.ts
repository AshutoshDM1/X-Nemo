import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["./src/index.ts", "./src/lib/auth.ts", "./src/lib/origins.ts"],
  format: "esm",
  platform: "node",
  dts: true,
  clean: true,
});
