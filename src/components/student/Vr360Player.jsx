import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { vr360PlaylistUrl } from '../../data/vr360Tours'
import {
  getScreenOrientationAngle,
  horizonRecenterQuaternion,
  lockVrLandscape,
  setQuaternionFromDeviceOrientation,
  startScreenOrientationTracking,
  unlockVrOrientation,
} from '../../utils/vr360Orientation'

const EYE_FOV = 90
const EYE_OFFSET = 0.012
const STEREO_GAP_RATIO = 0.045
const LOOK_SMOOTH = 0.18
const DRAG_SENS = 0.12
const TAP_MAX_PX = 12

function EyeHud({ status, paused, gyroGranted, showHint, showGyroHint, onExit, onRecenter }) {
  return (
    <div className="vr360-eye">
      <button type="button" className="vr360-btn vr360-exit" onClick={onExit}>
        יציאה
      </button>
      <button type="button" className="vr360-btn vr360-recenter" onClick={onRecenter}>
        מרכז מבט
      </button>

      {status === 'loading' && (
        <div className="vr360-banner">
          <div className="vr360-loader" />
          טוען…
        </div>
      )}

      {status === 'error' && (
        <div className="vr360-banner interactive">
          לא הצלחנו לטעון את הסרטון
          <button type="button" className="vr360-btn vr360-error-btn" onClick={onExit}>
            חזרה למתחם
          </button>
        </div>
      )}

      {status === 'ready' && !gyroGranted && showGyroHint && (
        <div className="vr360-banner vr360-banner-mid">
          אפשר להזיז את המבט בגרירה עם האצבע
        </div>
      )}

      {status === 'ready' && showHint && (
        <div className="vr360-banner vr360-banner-low">
          סובבו את הטלפון לרוחב והכניסו אותו למשקפת
        </div>
      )}

      {paused && status === 'ready' && <div className="vr360-paused">השהיה</div>}
    </div>
  )
}

function isNearlyBlack(data, index) {
  return data[index] + data[index + 1] + data[index + 2] < 40
}

function measureLetterboxCrop(video) {
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) return null

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  try {
    ctx.drawImage(video, 0, 0, width, height)
  } catch {
    return null
  }

  let pixels
  try {
    pixels = ctx.getImageData(0, 0, width, height).data
  } catch {
    return null
  }

  const rowIsBar = (y) => {
    let dark = 0
    let samples = 0
    for (let x = 0; x < width; x += 4) {
      if (isNearlyBlack(pixels, (y * width + x) * 4)) dark += 1
      samples += 1
    }
    return samples > 0 && dark / samples >= 0.9
  }

  let top = 0
  while (top < height && rowIsBar(top)) top += 1
  let bottom = height - 1
  while (bottom > top && rowIsBar(bottom)) bottom -= 1

  const contentHeight = bottom - top + 1
  if (top < 4 && height - 1 - bottom < 4) return null
  if (contentHeight < height * 0.55) return null

  return {
    offsetY: top / height,
    repeatY: contentHeight / height,
  }
}

function fallbackLetterboxCrop(video) {
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) return null
  const frameAspect = width / height
  if (frameAspect < 1.7 || frameAspect > 1.85) return null
  const contentHeight = width / 2
  if (contentHeight >= height - 2) return null
  const bar = (height - contentHeight) / 2
  return {
    offsetY: bar / height,
    repeatY: contentHeight / height,
  }
}

function applyLetterboxCrop(texture, crop) {
  if (!texture || !crop) return
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.repeat.set(1, crop.repeatY)
  // VideoTexture.flipY ברירת המחדל: ראש התמונה נמצא ב-v=1
  texture.offset.set(0, texture.flipY ? 1 - crop.offsetY - crop.repeatY : crop.offsetY)
  texture.needsUpdate = true
}

function isAppleMobile() {
  const ua = navigator.userAgent || ''
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return iOS
}

async function attachHlsSource(video, url, onFatal) {
  const HlsModule = await import('hls.js')
  const Hls = HlsModule.default
  const canNative = Boolean(video.canPlayType('application/vnd.apple.mpegurl'))

  if (isAppleMobile() && canNative) {
    video.src = url
    return { destroy() {} }
  }

  if (!Hls?.isSupported()) {
    if (canNative) {
      video.src = url
      return { destroy() {} }
    }
    throw new Error('hls-unsupported')
  }

  const hls = new Hls({
    enableWorker: true,
    lowLatencyMode: false,
    maxBufferLength: 12,
    maxMaxBufferLength: 20,
    capLevelToPlayerSize: false,
    startLevel: -1,
  })

  hls.loadSource(url)
  hls.attachMedia(video)
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    const levels = hls.levels || []
    let cap = levels.length - 1
    for (let i = 0; i < levels.length; i += 1) {
      const height = levels[i].height || 0
      if (height > 0 && height <= 720) cap = i
    }
    hls.autoLevelCapping = cap
  })
  hls.on(Hls.Events.ERROR, (_event, data) => {
    if (data?.fatal) onFatal()
  })

  return {
    destroy() {
      hls.destroy()
    },
  }
}

async function enterVrFullscreen(node) {
  await lockVrLandscape()
  if (!node) return
  try {
    if (node.requestFullscreen) await node.requestFullscreen()
    else if (node.webkitRequestFullscreen) node.webkitRequestFullscreen()
  } catch {
    // Overlay already covers the screen when native fullscreen is blocked.
  }
  await lockVrLandscape()
}

function exitVrFullscreen() {
  unlockVrOrientation()

  const active = document.fullscreenElement || document.webkitFullscreenElement
  if (!active) return
  const exit = document.exitFullscreen || document.webkitExitFullscreen
  exit?.call(document)?.catch?.(() => {})
}

export default function Vr360Player({ tour, gyroGranted, onExit }) {
  const rootRef = useRef(null)
  const videoRef = useRef(null)
  const recenterRef = useRef(() => {})
  const [status, setStatus] = useState('loading')
  const [paused, setPaused] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [showGyroHint, setShowGyroHint] = useState(!gyroGranted)

  useEffect(() => {
    const hintTimer = window.setTimeout(() => setShowHint(false), 5200)
    const gyroTimer = window.setTimeout(() => setShowGyroHint(false), 5200)
    return () => {
      window.clearTimeout(hintTimer)
      window.clearTimeout(gyroTimer)
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const video = videoRef.current
    if (!root || !video || !tour?.guid) return undefined

    const canvas = document.createElement('canvas')
    canvas.className = 'vr360-canvas'
    root.insertBefore(canvas, root.firstChild)

    let disposed = false
    let frameId = 0
    let hlsHandle = { destroy() {} }
    let wakeLock = null
    let texture = null
    let geometry = null
    let material = null
    let renderer = null
    let loadTimer = 0

    const scene = new THREE.Scene()
    const leftCamera = new THREE.PerspectiveCamera(EYE_FOV, 1, 0.1, 1100)
    const rightCamera = new THREE.PerspectiveCamera(EYE_FOV, 1, 0.1, 1100)
    leftCamera.position.set(0, 0, 0)
    rightCamera.position.set(0, 0, 0)

    const deviceQuat = new THREE.Quaternion()
    const smoothQuat = new THREE.Quaternion()
    const recenterQuat = new THREE.Quaternion()
    const lookQuat = new THREE.Quaternion()
    const dragEuler = new THREE.Euler(0, 0, 0, 'YXZ')
    const dragQuat = new THREE.Quaternion()
    const offset = new THREE.Vector3()

    let gyroActive = Boolean(gyroGranted)
    let hasGyroSample = false
    let dragging = false
    let pointerId = null
    let lastX = 0
    let lastY = 0
    let moved = 0
    let dragYaw = 0
    let dragPitch = 0
    let lastOrientAngle = getScreenOrientationAngle()
    let resizeTimers = []
    let stopOrientationTracking = () => {}

    const fail = () => {
      if (!disposed) setStatus('error')
    }

    const viewportSize = () => {
      const width = Math.max(
        1,
        root.clientWidth || window.visualViewport?.width || window.innerWidth,
      )
      const height = Math.max(
        1,
        root.clientHeight || window.visualViewport?.height || window.innerHeight,
      )
      return { width, height }
    }

    const resize = () => {
      if (!renderer) return
      const { width, height } = viewportSize()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.setSize(width, height, false)
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      const gap = Math.max(18, Math.round(width * STEREO_GAP_RATIO))
      const eyeWidth = Math.max(1, (width - gap) / 2)
      leftCamera.aspect = eyeWidth / Math.max(1, height)
      rightCamera.aspect = eyeWidth / Math.max(1, height)
      leftCamera.updateProjectionMatrix()
      rightCamera.updateProjectionMatrix()
    }

    const scheduleResize = () => {
      resize()
      resizeTimers.forEach((timer) => window.clearTimeout(timer))
      resizeTimers = [50, 150, 350, 700].map((delay) => window.setTimeout(resize, delay))
    }

    const onViewportChange = () => {
      const nextAngle = getScreenOrientationAngle()
      if (nextAngle !== lastOrientAngle) {
        lastOrientAngle = nextAngle
        hasGyroSample = false
        recenterQuat.identity()
        dragYaw = 0
        dragPitch = 0
      }
      scheduleResize()
    }

    const applyLook = () => {
      dragEuler.set(dragPitch, dragYaw, 0)
      dragQuat.setFromEuler(dragEuler)

      if (gyroActive && hasGyroSample) {
        lookQuat.copy(recenterQuat).multiply(smoothQuat).multiply(dragQuat)
      } else {
        lookQuat.copy(recenterQuat).multiply(dragQuat)
      }

      leftCamera.quaternion.copy(lookQuat)
      rightCamera.quaternion.copy(lookQuat)
      offset.set(-EYE_OFFSET, 0, 0).applyQuaternion(lookQuat)
      leftCamera.position.copy(offset)
      offset.set(EYE_OFFSET, 0, 0).applyQuaternion(lookQuat)
      rightCamera.position.copy(offset)
    }

    const renderFrame = () => {
      if (!renderer) return
      const { width, height } = viewportSize()
      const gap = Math.max(18, Math.round(width * STEREO_GAP_RATIO))
      const eyeWidth = Math.max(1, (width - gap) / 2)

      renderer.setScissorTest(true)
      renderer.setClearColor(0x000000, 1)
      renderer.clear()

      renderer.setViewport(0, 0, eyeWidth, height)
      renderer.setScissor(0, 0, eyeWidth, height)
      renderer.render(scene, leftCamera)

      renderer.setViewport(eyeWidth + gap, 0, eyeWidth, height)
      renderer.setScissor(eyeWidth + gap, 0, eyeWidth, height)
      renderer.render(scene, rightCamera)
    }

    const tick = () => {
      if (disposed) return
      applyLook()
      renderFrame()
      frameId = window.requestAnimationFrame(tick)
    }

    const onOrientation = (event) => {
      if (!gyroActive) return
      if (event.alpha == null && event.beta == null && event.gamma == null) return
      setQuaternionFromDeviceOrientation(
        deviceQuat,
        event.alpha,
        event.beta,
        event.gamma,
        getScreenOrientationAngle(),
      )
      if (!hasGyroSample) {
        smoothQuat.copy(deviceQuat)
        hasGyroSample = true
      } else {
        smoothQuat.slerp(deviceQuat, LOOK_SMOOTH)
      }
    }

    const recenter = () => {
      if (gyroActive && hasGyroSample) {
        horizonRecenterQuaternion(recenterQuat, smoothQuat)
      } else {
        recenterQuat.identity()
      }
      dragYaw = 0
      dragPitch = 0
    }
    recenterRef.current = recenter

    const onPointerDown = (event) => {
      if (event.target.closest('button')) return
      dragging = true
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
      moved = 0
      try {
        canvas.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic or already-released pointers cannot be captured.
      }
    }

    const onPointerMove = (event) => {
      if (!dragging || event.pointerId !== pointerId) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      moved += Math.abs(dx) + Math.abs(dy)
      dragYaw -= dx * DRAG_SENS * 0.01 * 8
      dragPitch -= dy * DRAG_SENS * 0.01 * 8
      const limit = Math.PI / 2 - 0.05
      dragPitch = Math.max(-limit, Math.min(limit, dragPitch))
    }

    const togglePaused = () => {
      if (video.paused) {
        video.play().catch(() => {})
        setPaused(false)
      } else {
        video.pause()
        setPaused(true)
      }
    }

    const onPointerUp = (event) => {
      if (!dragging || (pointerId != null && event.pointerId !== pointerId)) return
      dragging = false
      pointerId = null
      if (moved <= TAP_MAX_PX) togglePaused()
    }

    const requestWakeLock = async () => {
      try {
        wakeLock = await navigator.wakeLock?.request?.('screen')
      } catch {
        wakeLock = null
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') requestWakeLock()
    }

    const start = async () => {
      try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: 'low-power',
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      leftCamera.up.set(0, 1, 0)
      rightCamera.up.set(0, 1, 0)

      geometry = new THREE.SphereGeometry(500, 48, 32)
      geometry.scale(-1, 1, 1)

      video.crossOrigin = 'anonymous'
      video.playsInline = true
      video.muted = true
      video.defaultMuted = true
      video.loop = true
      video.preload = 'auto'
      video.setAttribute('playsinline', '')
      video.setAttribute('webkit-playsinline', '')
      video.setAttribute('muted', '')
      video.referrerPolicy = 'origin'
      video.disableRemotePlayback = true

      texture = new THREE.VideoTexture(video)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.minFilter = THREE.LinearFilter
      texture.magFilter = THREE.LinearFilter
      texture.generateMipmaps = false

      material = new THREE.MeshBasicMaterial({ map: texture })
      scene.add(new THREE.Mesh(geometry, material))

      stopOrientationTracking = startScreenOrientationTracking()
      await enterVrFullscreen(root)
      if (disposed) {
        stopOrientationTracking()
        return
      }
      resize()
      scheduleResize()
      requestWakeLock()

      const url = vr360PlaylistUrl(tour.guid)
      try {
        hlsHandle = await attachHlsSource(video, url, fail)
      } catch {
        fail()
        return
      }
      if (disposed) return

      const applyTourCrop = () => {
        if (!tour.cropLetterbox || !texture) return
        const measured = measureLetterboxCrop(video)
        const measuredAspect = measured
          ? video.videoWidth / (video.videoHeight * measured.repeatY)
          : 0
        const crop = measured && measuredAspect >= 1.9 && measuredAspect <= 2.15
          ? measured
          : fallbackLetterboxCrop(video)
        applyLetterboxCrop(texture, crop)
      }

      const onReady = () => {
        if (disposed) return
        window.clearTimeout(loadTimer)
        applyTourCrop()
        setStatus('ready')
        video.play().then(() => {
          if (!disposed) applyTourCrop()
        }).catch(() => {})
      }

      video.addEventListener('loadeddata', onReady)
      video.addEventListener('canplay', onReady)
      video.addEventListener('error', fail)
      loadTimer = window.setTimeout(() => {
        if (!disposed && video.readyState < 2) fail()
      }, 20000)

      window.addEventListener('deviceorientation', onOrientation)
      window.addEventListener('resize', onViewportChange)
      window.addEventListener('orientationchange', onViewportChange)
      window.visualViewport?.addEventListener('resize', onViewportChange)
      document.addEventListener('fullscreenchange', onViewportChange)
      document.addEventListener('webkitfullscreenchange', onViewportChange)
      screen.orientation?.addEventListener?.('change', onViewportChange)
      document.addEventListener('visibilitychange', onVisibility)
      canvas.addEventListener('pointerdown', onPointerDown)
      canvas.addEventListener('pointermove', onPointerMove)
      canvas.addEventListener('pointerup', onPointerUp)
      canvas.addEventListener('pointercancel', onPointerUp)

      const resizeObserver = typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => onViewportChange())
        : null
      resizeObserver?.observe(root)

      tick()

      return () => {
        stopOrientationTracking()
        resizeObserver?.disconnect()
        video.removeEventListener('loadeddata', onReady)
        video.removeEventListener('canplay', onReady)
        video.removeEventListener('error', fail)
      }
      } catch {
        fail()
      }
    }

    let detachVideo = () => {}
    start().then((cleanupVideo) => {
      if (typeof cleanupVideo === 'function') detachVideo = cleanupVideo
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameId)
      window.clearTimeout(loadTimer)
      detachVideo()
      stopOrientationTracking()
      resizeTimers.forEach((timer) => window.clearTimeout(timer))
      window.removeEventListener('deviceorientation', onOrientation)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('orientationchange', onViewportChange)
      window.visualViewport?.removeEventListener('resize', onViewportChange)
      document.removeEventListener('fullscreenchange', onViewportChange)
      document.removeEventListener('webkitfullscreenchange', onViewportChange)
      screen.orientation?.removeEventListener?.('change', onViewportChange)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      try {
        wakeLock?.release?.()
      } catch {
        // Ignore wake lock release failures.
      }
      hlsHandle.destroy()
      video.pause()
      video.removeAttribute('src')
      video.load()
      texture?.dispose()
      material?.dispose()
      geometry?.dispose()
      renderer?.dispose()
      scene.clear()
      canvas.remove()
      exitVrFullscreen()
    }
  }, [tour, gyroGranted])

  const handleExit = () => {
    exitVrFullscreen()
    onExit()
  }

  return (
    <div className="vr360-player" ref={rootRef} role="dialog" aria-modal="true" aria-label={tour.title}>
      <style>{`
        .vr360-player {
          position: fixed;
          inset: 0;
          z-index: 500;
          background: #000;
          overflow: hidden;
          touch-action: none;
          user-select: none;
        }
        .vr360-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          background: #000;
        }
        .vr360-video {
          position: absolute;
          width: 1px;
          height: 1px;
          opacity: 0;
          pointer-events: none;
        }
        .vr360-hud {
          position: absolute;
          inset: 0;
          display: flex;
          pointer-events: none;
          z-index: 2;
        }
        .vr360-eye {
          flex: 1;
          position: relative;
          pointer-events: none;
        }
        .vr360-gap {
          width: 4.5%;
          min-width: 18px;
          background: #000;
        }
        .vr360-btn {
          pointer-events: auto;
          min-width: 118px;
          min-height: 52px;
          padding: 10px 14px;
          border-radius: 16px;
          border: 2px solid rgba(255,255,255,0.55);
          background: rgba(8, 4, 18, 0.78);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 18px;
          font-weight: 800;
          cursor: pointer;
        }
        .vr360-exit {
          position: absolute;
          top: max(14px, var(--vr-safe-top, env(safe-area-inset-top, 0px)));
          left: 50%;
          transform: translateX(-50%);
        }
        .vr360-recenter {
          position: absolute;
          bottom: max(16px, var(--vr-safe-bottom, env(safe-area-inset-bottom, 0px)));
          left: 50%;
          transform: translateX(-50%);
        }
        .vr360-banner {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: min(86%, 280px);
          direction: rtl;
          text-align: center;
          color: #fce7f3;
          font-family: 'Exo 2', sans-serif;
          font-weight: 800;
          background: rgba(8, 4, 18, 0.78);
          border: 1px solid rgba(244, 114, 182, 0.4);
          border-radius: 18px;
          padding: 16px 14px;
          pointer-events: none;
        }
        .vr360-banner.interactive { pointer-events: auto; }
        .vr360-banner-mid { top: 42%; }
        .vr360-banner-low { top: 68%; }
        .vr360-loader {
          width: 42px;
          height: 42px;
          margin: 0 auto 10px;
          border-radius: 50%;
          border: 4px solid rgba(255,255,255,0.18);
          border-top-color: #f472b6;
          animation: vr360spin 0.8s linear infinite;
        }
        @keyframes vr360spin { to { transform: rotate(360deg); } }
        .vr360-error-btn {
          margin-top: 12px;
          pointer-events: auto;
        }
        .vr360-paused {
          position: absolute;
          left: 50%;
          bottom: 84px;
          transform: translateX(-50%);
          direction: rtl;
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 16px;
          font-weight: 800;
          background: rgba(8,4,18,0.7);
          border-radius: 999px;
          padding: 8px 14px;
          pointer-events: none;
        }
      `}</style>

      <video className="vr360-video" ref={videoRef} playsInline muted />

      <div className="vr360-hud">
        <EyeHud
          status={status}
          paused={paused}
          gyroGranted={gyroGranted}
          showHint={showHint}
          showGyroHint={showGyroHint}
          onExit={handleExit}
          onRecenter={() => recenterRef.current()}
        />
        <div className="vr360-gap" />
        <EyeHud
          status={status}
          paused={paused}
          gyroGranted={gyroGranted}
          showHint={showHint}
          showGyroHint={showGyroHint}
          onExit={handleExit}
          onRecenter={() => recenterRef.current()}
        />
      </div>
    </div>
  )
}
