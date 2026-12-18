import type { NextConfig } from "next";

// cacheComponents / partialPrefetching are off on purpose: all data is read
// client-side through Convex, and Clerk needs request cookies.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
