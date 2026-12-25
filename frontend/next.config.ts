import type { NextConfig } from 'next';

const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:4000/media';
let parsed: URL | null = null;
try {
  parsed = new URL(mediaUrl);
} catch {
  parsed = null;
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: process.env.NODE_ENV === 'development',
    remotePatterns: parsed
      ? [
          {
            protocol: parsed.protocol.replace(':', '') as 'http' | 'https',
            hostname: parsed.hostname,
            port: parsed.port || undefined,
            pathname: '/**',
          },
        ]
      : [],
  },
};

export default nextConfig;
