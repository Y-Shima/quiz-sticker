/**
 * Makes the magenta (255,0,255) background of an RGBA buffer transparent, in place.
 * Pixels close to magenta are removed; the stricter second rule also removes the pink/purple
 * fringe that the model leaves on the edge of the character.
 */
export function keyMagenta(data: Uint8ClampedArray, width = 0): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const distance = 255 - r + g + (255 - b)
    if (distance < 150 || isFringe(r, g, b)) data[i + 3] = 0
  }
  if (width > 0) removeTintedEdge(data, width)
}

/** Pink/purple tint left on the character's edge by the background. */
const isFringe = (r: number, g: number, b: number) => r > 170 && b > 170 && g < 100 && Math.abs(r - b) < 70
/** A softer test used only for pixels that touch the removed background. */
const isTinted = (r: number, g: number, b: number) => r > 140 && b > 140 && g < r - 50 && g < b - 50

/** Removes one ring of pixels next to the transparent background when they are still pink-tinted (never white or dark outline pixels). */
function removeTintedEdge(data: Uint8ClampedArray, width: number): void {
  const height = data.length / 4 / width
  const kill: number[] = []
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (data[i + 3] === 0 || !isTinted(data[i], data[i + 1], data[i + 2])) continue
      const touches =
        (x > 0 && data[i - 4 + 3] === 0) || (x < width - 1 && data[i + 4 + 3] === 0) ||
        (y > 0 && data[i - width * 4 + 3] === 0) || (y < height - 1 && data[i + width * 4 + 3] === 0)
      if (touches) kill.push(i)
    }
  for (const i of kill) data[i + 3] = 0
}

/** Bounding box of non-transparent pixels, or null when the image is empty. */
export function opaqueBounds(data: Uint8ClampedArray, width: number, height: number) {
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/** True when the image already has a real alpha channel (a transparent cut-out), so no background needs to be keyed out. */
export function hasTransparency(data: Uint8ClampedArray): boolean {
  let transparent = 0
  const pixels = data.length / 4
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) transparent++
  return transparent > pixels * 0.05
}

/**
 * A model cut-out can carry faint stray alpha values (1 to 15) over the whole frame, which would make the
 * bounding box as large as the picture. Alpha values below `min` are set to 0.
 */
export function cleanAlpha(data: Uint8ClampedArray, min = 64): void {
  for (let i = 3; i < data.length; i += 4) if (data[i] < min) data[i] = 0
}
