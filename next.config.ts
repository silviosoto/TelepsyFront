import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5002",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "salumiaapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.salumiaapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "api.salumiaapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.blob.core.windows.net",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/session/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value:
              'camera=(self "https://*.daily.co"), microphone=(self "https://*.daily.co"), fullscreen=(self "https://*.daily.co"), display-capture=(self "https://*.daily.co")',
          },
          {
            key: "Content-Security-Policy",
            value: "frame-src 'self' https://*.daily.co;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
