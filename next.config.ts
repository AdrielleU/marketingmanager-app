import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // pg-boss and Prisma are server-only Node packages
  serverExternalPackages: ['pg-boss', '@prisma/client', '@prisma/adapter-pg', 'pg'],
  experimental: {
    serverActions: { bodySizeLimit: '20mb' },
  },
};

export default nextConfig;
