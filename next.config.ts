import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  transpilePackages: ["three"],
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
