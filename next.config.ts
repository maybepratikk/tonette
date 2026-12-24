import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No Next.js badge in the corner during development. Compile and runtime
  // errors still show.
  devIndicators: false,
  // Pages with a live count are made again on the server, and read this then.
  outputFileTracingIncludes: { "/*": ["./CHANGELOG.md", "./README.md"] },
};

export default nextConfig;
