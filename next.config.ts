import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Beget VPS (node .next/standalone/server.js).
  // Copy `public/` and `.next/static/` next to it when deploying.
  output: 'standalone',
  reactStrictMode: true,
};

export default nextConfig;
