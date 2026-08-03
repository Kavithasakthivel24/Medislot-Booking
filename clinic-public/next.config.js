const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async rewrites() {
    // Same job as the old vite.config.js proxy: forwards '/api/*' calls from the
    // browser to the Express backend during `npm run dev`, so no CORS setup is
    // needed locally. In production, set NEXT_PUBLIC_API_URL instead (see api/client.js)
    // and point it straight at your deployed backend.
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:2501/api/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
