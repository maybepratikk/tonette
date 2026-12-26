import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No Next.js badge in the corner during development. Compile and runtime
  // errors still show.
  devIndicators: false,
  // Pages with a live count are made again on the server, and read this then.
  outputFileTracingIncludes: { "/*": ["./CHANGELOG.md"] },
  async redirects() {
    return [
      {
        source: "/library/keyboard-sounds",
        destination: "/library/keys",
        permanent: true,
      },
    ];
  },
  // A chat with an agent plays the sounds from its own page, and apps and
  // people come back to the same files.
  async headers() {
    return [
      {
        source: "/library/:set/:file(.+\\.mp3)",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Cache-Control",
            // While working on a sound, what's heard is always the last one.
            value:
              process.env.NODE_ENV === "production"
                ? "public, max-age=86400, stale-while-revalidate=604800"
                : "no-cache",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
