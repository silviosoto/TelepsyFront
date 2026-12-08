import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5002',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/session/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self "https://*.daily.co"), microphone=(self "https://*.daily.co"), fullscreen=(self "https://*.daily.co"), display-capture=(self "https://*.daily.co")',
          },
          {
            key: 'Content-Security-Policy',
            value: "frame-src 'self' https://*.daily.co;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
