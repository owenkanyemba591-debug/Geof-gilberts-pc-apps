/** @type {import('next').NextConfig} */
const configuredApiServer = process.env.API_SERVER_URL || 'http://localhost:8000';
const apiServerUrl = configuredApiServer.includes('://')
  ? configuredApiServer
  : `https://${configuredApiServer}`;
const apiServer = new URL(apiServerUrl).origin;
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiServer}/api/v1/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
