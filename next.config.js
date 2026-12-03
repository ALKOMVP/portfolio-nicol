/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // En producción, Cloudflare Pages usa functions/api/
  // En desarrollo local, reenviamos /api/drive/* al script scripts/local-drive-api.mjs
  async rewrites() {
    if (process.env.NODE_ENV === 'production') return [];
    const driveApi = process.env.LOCAL_DRIVE_API_URL || 'http://127.0.0.1:3470';
    return [
      {
        source: '/api/drive/:path*',
        destination: `${driveApi}/api/drive/:path*`,
      },
    ];
  },
  async generateBuildId() {
    return 'build-' + Date.now();
  },
}

module.exports = nextConfig

