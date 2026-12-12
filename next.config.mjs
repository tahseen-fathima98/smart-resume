/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The app uses plain <img>, so the image optimizer (a past source of serious Next.js bugs) is switched off.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' }
        ]
      },
      // Shared resumes and API answers contain personal data and must not be stored by shared caches.
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] }
    ]
  },
  // Lets a second dev server (for example a test run) use its own build folder instead of fighting over .next.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // pdfjs-dist has an optional require('canvas') for Node only; the browser OCR path never uses it,
  // and it is not installed on Vercel, so resolve it to an empty module.
  webpack: config => {
    config.resolve.alias = { ...config.resolve.alias, canvas: false }
    return config
  },
  experimental: {
    // These packages read files and use Node internals, so they must not be bundled by webpack.
    serverComponentsExternalPackages: ['pdf-parse', 'mammoth', 'sql.js', 'docx']
  }
}

export default nextConfig
