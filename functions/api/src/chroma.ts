/**
 * Makes the magenta (255,0,255) background of an RGBA buffer transparent, in place.
 * Pixels close to magenta are removed; the stricter second rule also removes the pink/purple
 * fringe that the model leaves on the edge of the character.
 */
export function keyMagenta(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const distance = 255 - r + g + (255 - b)
    const fringe = r > 170 && b > 170 && g < 100 && Math.abs(r - b) < 70
    if (distance < 150 || fringe) data[i + 3] = 0
  }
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
