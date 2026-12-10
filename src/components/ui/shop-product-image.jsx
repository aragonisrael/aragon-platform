import { useEffect, useState } from 'react'

const CACHE_VERSION = 'v2'
const transparentCache = new Map()

function cacheKey(sourceUrl) {
  return `${CACHE_VERSION}:${sourceUrl}`
}

function knockOutWhiteBackground(sourceUrl) {
  return new Promise((resolve) => {
    if (!sourceUrl) {
      resolve('')
      return
    }
    const key = cacheKey(sourceUrl)
    if (transparentCache.has(key)) {
      resolve(transparentCache.get(key))
      return
    }

    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const width = image.naturalWidth || image.width
        const height = image.naturalHeight || image.height
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx || !width || !height) {
          resolve(sourceUrl)
          return
        }
        ctx.drawImage(image, 0, 0)
        const frame = ctx.getImageData(0, 0, width, height)
        const pixels = frame.data
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i]
          const g = pixels[i + 1]
          const b = pixels[i + 2]
          const min = Math.min(r, g, b)
          const max = Math.max(r, g, b)
          const average = (r + g + b) / 3
          const chroma = max - min
          // רקע לבן / אפור סטודיו בהיר → שקוף (לא נוגע בצבעי מוצר)
          if (average >= 238 && chroma <= 26) {
            pixels[i + 3] = 0
          } else if (average >= 210 && chroma <= 30) {
            const fade = Math.round(((238 - average) / 28) * 255)
            pixels[i + 3] = Math.min(pixels[i + 3], Math.max(0, fade))
          }
        }
        ctx.putImageData(frame, 0, 0)
        const cleaned = canvas.toDataURL('image/png')
        transparentCache.set(key, cleaned)
        resolve(cleaned)
      } catch {
        resolve(sourceUrl)
      }
    }
    image.onerror = () => resolve(sourceUrl)
    image.src = sourceUrl
  })
}

export function ShopProductImage({ src, alt = '' }) {
  const [cleanSrc, setCleanSrc] = useState(() => (src ? transparentCache.get(cacheKey(src)) || '' : ''))

  useEffect(() => {
    let alive = true
    if (!src) {
      setCleanSrc('')
      return undefined
    }
    const key = cacheKey(src)
    if (transparentCache.has(key)) {
      setCleanSrc(transparentCache.get(key))
      return undefined
    }
    knockOutWhiteBackground(src).then((next) => {
      if (alive) setCleanSrc(next)
    })
    return () => {
      alive = false
    }
  }, [src])

  if (!src) return null
  return <img src={cleanSrc || src} alt={alt} />
}

export default ShopProductImage
