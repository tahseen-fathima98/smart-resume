// Starts the Next.js dev server with NODE_ENV forced to "development".
// Some machines export NODE_ENV=production globally, which breaks the Tailwind/PostCSS
// pipeline in dev mode. Extra CLI flags (for example `-p 3001`) are passed through.
process.env.NODE_ENV = 'development'
process.argv.splice(2, 0, 'dev')
require('next/dist/bin/next')
