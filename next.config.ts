import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lightgreen-crab-324738.hostingersite.com",
      },
    ],
  },
  allowedDevOrigins: [
    "https://*.replit.dev",
    "https://*.replit.app",
    "https://*.repl.co",
    "https://*.sisko.replit.dev",
    "http://127.0.0.1:*",
    "http://localhost:*",
  ],
  experimental: {
    optimizeCss: true,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
};

export default nextConfig;
