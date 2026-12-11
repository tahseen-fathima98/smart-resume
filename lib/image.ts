/**
 * Crops an image file to a centered square and returns it as a small JPEG data URL.
 * Keeping photos tiny (about 10-30 KB) means they save, share and print without any file storage.
 */
export async function toSquareJpeg(file: File, size = 240, quality = 0.85): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please choose a JPEG, PNG or WebP image.')

  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not process that image.')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, size, size)
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', quality)
}
