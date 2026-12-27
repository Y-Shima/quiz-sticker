/** Reads a photo file, scales it down (longest side 768 px) and returns a JPEG as base64 (no data: prefix). */
export async function photoToJpegBase64(file: File, maxSide = 768): Promise<{ base64: string; url: string }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const url = canvas.toDataURL('image/jpeg', 0.85)
  return { base64: url.slice(url.indexOf(',') + 1), url }
}
