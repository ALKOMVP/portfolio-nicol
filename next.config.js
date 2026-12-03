/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';

const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // Solo en desarrollo: reenviar /api/drive/* a scripts/local-drive-api.mjs
  ...(isDev
    ? {
        async rewrites() {
          const driveApi = process.env.LOCAL_DRIVE_API_URL || 'http://127.0.0.1:3470';
          return [
            {
              source: '/api/drive/:path*',
              destination: `${driveApi}/api/drive/:path*`,
            },
          ];
        },
      }
    : {}),
  async generateBuildId() {
    return 'build-' + Date.now();
  },
};

module.exports = nextConfig;

