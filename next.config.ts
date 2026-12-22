import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No Next.js badge in the corner during development. Compile and runtime
  // errors still show.
  devIndicators: false,
  turbopack: {
    rules: {
      // The engine and the motion as text, for what people take away.
      "engine.ts": {
        condition: { query: "?source" },
        loaders: ["./loaders/engine-source.mjs"],
        as: "*.js",
      },
      "motion.ts": {
        condition: { query: "?source" },
        loaders: ["./loaders/engine-source.mjs"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
