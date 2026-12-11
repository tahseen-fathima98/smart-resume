// The package only ships types for its index entry. We import the inner module on purpose (see resumeParser.ts).
declare module 'pdf-parse/lib/pdf-parse.js' {
  import pdfParse from 'pdf-parse'
  export default pdfParse
}
