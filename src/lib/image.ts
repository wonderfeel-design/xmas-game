// Resize + centre-crop a photo to 4:5 (matches the cards) and re-encode as a small JPEG.
const W = 480, H = 600, MAX_BYTES = 500_000

export async function fileToJpegDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) }
  catch { throw new Error('This image format is not supported. Try a JPG or PNG.') }
  const scale = Math.max(W / bmp.width, H / bmp.height)
  const sw = W / scale, sh = H / scale
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  g.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, W, H)
  bmp.close()
  for (const q of [0.85, 0.75, 0.65, 0.5]) {
    const url = c.toDataURL('image/jpeg', q)
    if (url.length * 0.75 < MAX_BYTES) return url
  }
  throw new Error('This photo is too large even after resizing.')
}
