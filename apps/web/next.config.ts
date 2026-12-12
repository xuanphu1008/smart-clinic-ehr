import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@smart-clinic/shared"],
  cacheComponents: true,
  partialPrefetching: true,
  logging: {
    incomingRequests: { ignore: [/^\/auth\/confirm/] },
    serverFunctions: false,
  },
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
