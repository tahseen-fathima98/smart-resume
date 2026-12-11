// Plain `import './file.css'` has no exports, but TypeScript 6 wants a declaration for it
// (error 2882). Next.js bundles the CSS itself; this only tells the editor the import is fine.
declare module '*.css'
