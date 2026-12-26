import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@smart-clinic/shared"],
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/{patient,doctor}/prescriptions/*": ["./src/assets/fonts/*.ttf"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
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
