import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/bots.txt',
        destination: '/robots.txt',
      },
    ];
  },
};

export default nextConfig;
