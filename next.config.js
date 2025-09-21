/** @type {import('next').NextConfig} */
const isExport = process.env.NEXT_EXPORT === 'true';

const nextConfig = {
  // Do not enable export mode unless explicitly requested
  ...(isExport ? { output: 'export' } : {}),
  // any other settings
};

module.exports = nextConfig;
