import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
