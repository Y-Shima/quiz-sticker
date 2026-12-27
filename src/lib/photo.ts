/** Scales a canvas source down (longest side `maxSide`) and returns it as a JPEG, base64 without the data: prefix. */
function toJpeg(source: CanvasImageSource, w: number, h: number, maxSide: number): { base64: string; url: string } {
  const scale = Math.min(1, maxSide / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  const url = canvas.toDataURL('image/jpeg', 0.85)
  return { base64: url.slice(url.indexOf(',') + 1), url }
}

/** A frame of the live camera (not mirrored: the mirror effect is only CSS on the preview). */
export const frameToJpeg = (video: HTMLVideoElement, maxSide = 640) => toJpeg(video, video.videoWidth, video.videoHeight, maxSide)

/** A photo file (the phone's own camera or the gallery), with its EXIF orientation applied. */
export async function fileToJpeg(file: File, maxSide = 640): Promise<{ base64: string; url: string }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const r = toJpeg(bitmap, bitmap.width, bitmap.height, maxSide)
  bitmap.close()
  return r
}
