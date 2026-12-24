import { Capacitor } from '@capacitor/core'

export const VR_YOUTUBE_BRIDGE_ORIGIN = 'https://aragon-platform.vercel.app'
export const VR_YOUTUBE_BRIDGE_PATH = '/vr-youtube.html'

const YOUTUBE_ID_RE = /^[\w-]{11}$/

export function isYoutubeVideoId(youtubeId) {
  return YOUTUBE_ID_RE.test(String(youtubeId || ''))
}

export function youtubeDirectEmbedSrc(youtubeId) {
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    fs: '1',
    controls: '1',
    origin: window.location.origin,
  })
  return `https://www.youtube.com/embed/${youtubeId}?${params.toString()}`
}

export function youtubeBridgeEmbedSrc(youtubeId) {
  const params = new URLSearchParams({
    v: youtubeId,
    autoplay: '1',
  })
  return `${VR_YOUTUBE_BRIDGE_ORIGIN}${VR_YOUTUBE_BRIDGE_PATH}?${params.toString()}`
}

export function shouldUseYoutubeBridge() {
  if (Capacitor.isNativePlatform()) return true
  const protocol = window.location.protocol
  return protocol !== 'https:' && protocol !== 'http:'
}

export function youtubePlayerSrc(youtubeId) {
  if (!isYoutubeVideoId(youtubeId)) return ''
  if (shouldUseYoutubeBridge()) return youtubeBridgeEmbedSrc(youtubeId)
  return youtubeDirectEmbedSrc(youtubeId)
}
