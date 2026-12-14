/** Tile up to four item images into one square PNG. Null where no canvas exists. */
export async function tileThumbnail(blobs: Blob[], size = 400): Promise<Blob | null> {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  if (!g || blobs.length === 0) return null
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, size, size)
  const list = blobs.slice(0, 4)
  const cols = list.length === 1 ? 1 : 2
  const rows = list.length <= 2 ? 1 : 2
  const cw = size / cols
  const ch = size / rows
  for (let i = 0; i < list.length; i++) {
    const bmp = await createImageBitmap(list[i])
    const k = Math.min((cw * 0.9) / bmp.width, (ch * 0.9) / bmp.height)
    const w = bmp.width * k
    const h = bmp.height * k
    g.drawImage(bmp, (i % cols) * cw + (cw - w) / 2, Math.floor(i / cols) * ch + (ch - h) / 2, w, h)
    bmp.close()
  }
  return new Promise((r) => c.toBlob((b) => r(b), 'image/png'))
}
