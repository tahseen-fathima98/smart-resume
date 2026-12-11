/**
 * Reads text out of pictures of a resume: scanned PDFs, PDFs saved as images, and photos or
 * screenshots (PNG, JPG). It runs in the browser with the open-source Tesseract engine, so the
 * file never has to be sent anywhere for this step. The first run downloads the engine and the
 * English language data, so it needs an internet connection and takes a little while.
 */

import type { Worker } from 'tesseract.js'

const MAX_PAGES = 3
const PAGE_SCALE = 2.5

export type OcrProgress = (info: { page: number; pages: number; percent: number }) => void

export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp']

export const isImageFile = (file: File) => file.type.startsWith('image/') || IMAGE_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? '')

/** Draws each page of a PDF onto a canvas (the first few pages are enough for a resume). */
async function renderPdfPages(file: File): Promise<HTMLCanvasElement[]> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString()

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise
  const canvases: HTMLCanvasElement[] = []
  for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES); number++) {
    const page = await pdf.getPage(number)
    const viewport = page.getViewport({ scale: PAGE_SCALE })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot draw the pages of the PDF.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: context, viewport }).promise
    canvases.push(canvas)
  }
  return canvases
}

/** Loads a picture file onto a canvas (large photos are shrunk; Tesseract does not need more than this). */
async function imageToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 2600 / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(bitmap.width * scale)
  canvas.height = Math.floor(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw the picture.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** The top of the first page, optionally shrunk to `width` pixels (null when the canvas cannot be used). */
function headerBand(page: HTMLCanvasElement, fraction: number, width: number): HTMLCanvasElement | null {
  const scale = Math.min(1, width / page.width)
  const band = document.createElement('canvas')
  band.width = Math.max(1, Math.floor(page.width * scale))
  band.height = Math.max(1, Math.floor(page.height * fraction * scale))
  const context = band.getContext('2d')
  if (!context) return null
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, band.width, band.height)
  context.drawImage(page, 0, 0, page.width, page.height * fraction, 0, 0, band.width, band.height)
  return band
}

const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
const NAME_WORD = /^\p{L}[\p{L}'.-]*$/u
const SECTION_WORD = /\b(summary|experience|skills?|education|profile|contact|objective|projects?|certifications?)\b/i

/** The topmost line when it looks like a person's name: two to four plain words, not a section heading. */
function nameLine(text: string): string | null {
  const line = text.split(/\r?\n/).map(row => row.trim()).find(Boolean) ?? ''
  const words = line.split(/\s+/)
  const plain = line.length >= 5 && line.length <= 40 && words.length >= 2 && words.length <= 4 && words.every(word => NAME_WORD.test(word))
  return plain && !SECTION_WORD.test(line) ? line : null
}

/**
 * A name set in big type is often skipped by the normal pass. The top of the page is read again with settings that
 * handle it (sparse text at full size first, then a tight crop read as one block), and a name found there is added.
 */
async function readMissingName(worker: Worker, firstPage: HTMLCanvasElement, body: string): Promise<string | null> {
  const passes = [
    { fraction: 0.2, width: firstPage.width, mode: '11' },
    { fraction: 0.12, width: 900, mode: '6' }
  ]
  for (const pass of passes) {
    const band = headerBand(firstPage, pass.fraction, pass.width)
    if (!band) continue
    await worker.setParameters({ tessedit_pageseg_mode: pass.mode as never })
    const name = nameLine((await worker.recognize(band)).data.text)
    // null when the main pass already has it as a line of its own (a LinkedIn address that spells the name does not count).
    if (name) return body.split('\n').some(row => squash(row) === squash(name)) ? null : name
  }
  return null
}

/** Recognises the text in a PDF (scanned) or image file. Rejects with a message that is safe to show. */
export async function recognizeFile(file: File, onProgress?: OcrProgress): Promise<string> {
  let sources: HTMLCanvasElement[]
  try {
    sources = isImageFile(file) ? [await imageToCanvas(file)] : await renderPdfPages(file)
  } catch {
    throw new Error('We could not open that file to read its pages. Try another copy of it.')
  }

  try {
    const { createWorker } = await import('tesseract.js')
    let page = 1
    const worker = await createWorker('eng', 1, {
      logger: message => {
        if (message.status === 'recognizing text') onProgress?.({ page, pages: sources.length, percent: Math.round(message.progress * 100) })
      }
    })

    try {
      const texts: string[] = []
      for (page = 1; page <= sources.length; page++) {
        onProgress?.({ page, pages: sources.length, percent: 0 })
        const { data } = await worker.recognize(sources[page - 1])
        texts.push(data.text)
      }
      const body = texts.join('\n')
      const name = await readMissingName(worker, sources[0], body)
      return name ? `${name}\n${body}` : body
    } finally {
      await worker.terminate()
    }
  } catch {
    throw new Error('Reading the picture failed. This needs an internet connection the first time (it downloads the text-reading engine). Check your connection and try again, or upload a DOCX or a text-based PDF.')
  }
}
