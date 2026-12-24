import * as THREE from 'three'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { ScreenOrientation } from '@capacitor/screen-orientation'

const SAFETY_KEY = 'aragon_vr360_safety_seen'
const VrOrientation = registerPlugin('VrOrientation')

let cachedNativeType = ''
let trackingStarted = false

export function hasSeenVr360Safety() {
  try {
    return window.localStorage.getItem(SAFETY_KEY) === '1'
  } catch {
    return false
  }
}

export function markVr360SafetySeen() {
  try {
    window.localStorage.setItem(SAFETY_KEY, '1')
  } catch {
    // Ignore storage failures.
  }
}

export async function requestVr360MotionPermission() {
  const OrientationEvent = window.DeviceOrientationEvent
  if (!OrientationEvent) {
    return { granted: false, neededPrompt: false }
  }

  if (typeof OrientationEvent.requestPermission !== 'function') {
    return { granted: true, neededPrompt: false }
  }

  try {
    const state = await OrientationEvent.requestPermission()
    return { granted: state === 'granted', neededPrompt: true }
  } catch {
    return { granted: false, neededPrompt: true }
  }
}

export function normalizeOrientationAngle(angle) {
  const value = Number(angle)
  if (!Number.isFinite(value)) return 0
  return ((Math.round(value) % 360) + 360) % 360
}

export function angleFromOrientationType(type) {
  switch (type) {
    case 'landscape-primary':
      return 90
    case 'landscape-secondary':
      return 270
    case 'portrait-secondary':
      return 180
    case 'portrait-primary':
    case 'portrait':
      return 0
    default:
      return null
  }
}

export function resolveScreenOrientationAngle({
  reportedAngle,
  windowOrientation,
  orientationType,
  nativeType,
  width,
  height,
} = {}) {
  const landscapeViewport = Number(width) > Number(height)
  const nativeAngle = angleFromOrientationType(nativeType)
  if (nativeAngle != null && !(landscapeViewport && (nativeAngle === 0 || nativeAngle === 180))) {
    return nativeAngle
  }

  const typeAngle = angleFromOrientationType(orientationType)
  const reported = reportedAngle == null ? null : normalizeOrientationAngle(reportedAngle)
  const windowAngle = windowOrientation == null || windowOrientation === ''
    ? null
    : normalizeOrientationAngle(windowOrientation)

  const consistent = (angle) => {
    if (angle == null) return false
    const angleLandscape = angle === 90 || angle === 270
    return angleLandscape === landscapeViewport
  }

  if (consistent(reported)) return reported
  if (consistent(typeAngle)) return typeAngle
  if (consistent(windowAngle)) return windowAngle
  if (consistent(nativeAngle)) return nativeAngle

  if (landscapeViewport) {
    if (typeAngle === 270 || windowAngle === 270 || nativeAngle === 270) return 270
    return 90
  }

  if (reported === 180 || typeAngle === 180 || windowAngle === 180) return 180
  return 0
}

function readWebOrientationSnapshot() {
  return {
    reportedAngle: screen.orientation && typeof screen.orientation.angle === 'number'
      ? screen.orientation.angle
      : null,
    windowOrientation: typeof window.orientation === 'number' ? window.orientation : null,
    orientationType: screen.orientation?.type || '',
    nativeType: cachedNativeType,
    width: window.innerWidth,
    height: window.innerHeight,
  }
}

export function getScreenOrientationAngle() {
  return resolveScreenOrientationAngle(readWebOrientationSnapshot())
}

async function refreshNativeOrientationType() {
  if (!Capacitor.isNativePlatform()) {
    cachedNativeType = ''
    return
  }

  try {
    const result = await ScreenOrientation.orientation()
    cachedNativeType = result?.type || ''
  } catch {
    cachedNativeType = ''
  }
}

export function startScreenOrientationTracking() {
  if (trackingStarted || typeof window === 'undefined') return () => {}
  trackingStarted = true

  const refresh = () => {
    refreshNativeOrientationType()
  }

  refresh()
  window.addEventListener('orientationchange', refresh)
  window.addEventListener('resize', refresh)
  screen.orientation?.addEventListener?.('change', refresh)

  let listenerHandle = null
  if (Capacitor.isNativePlatform()) {
    ScreenOrientation.addListener('screenOrientationChange', (info) => {
      cachedNativeType = info?.type || cachedNativeType
    }).then((handle) => {
      listenerHandle = handle
    }).catch(() => {})
  }

  return () => {
    trackingStarted = false
    window.removeEventListener('orientationchange', refresh)
    window.removeEventListener('resize', refresh)
    screen.orientation?.removeEventListener?.('change', refresh)
    listenerHandle?.remove?.()
  }
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export async function waitForLandscapeViewport(timeoutMs = 1800) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (window.innerWidth > window.innerHeight) return true
    await wait(50)
  }
  return window.innerWidth > window.innerHeight
}

export async function waitForPortraitViewport(timeoutMs = 1800) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (window.innerHeight >= window.innerWidth) return true
    await wait(50)
  }
  return window.innerHeight >= window.innerWidth
}

export async function lockVrLandscape() {
  if (Capacitor.isNativePlatform()) {
    try {
      await ScreenOrientation.lock({ orientation: 'landscape' })
    } catch {
      // Official plugin lock can fail if the activity is not ready.
    }
    try {
      await VrOrientation.lockLandscape()
    } catch {
      // Native both-sides lock is best-effort after the official plugin call.
    }
  } else {
    try {
      await screen.orientation?.lock?.('landscape')
    } catch {
      // Browser orientation lock is unavailable on iOS Safari / WKWebView.
    }
  }

  await refreshNativeOrientationType()
  await waitForLandscapeViewport()
}

export async function unlockVrOrientation() {
  if (Capacitor.isNativePlatform()) {
    try {
      await VrOrientation.lockPortrait()
    } catch {
      // Ignore missing native helper.
    }
    try {
      await ScreenOrientation.lock({ orientation: 'portrait' })
    } catch {
      // Ignore portrait lock failures.
    }
    try {
      await ScreenOrientation.unlock()
    } catch {
      // Ignore unlock failures.
    }
    try {
      await VrOrientation.unlock()
    } catch {
      // Ignore native unlock failures.
    }
  } else {
    try {
      screen.orientation?.unlock?.()
    } catch {
      // Ignore unlock failures.
    }
  }

  await refreshNativeOrientationType()
}

const zee = new THREE.Vector3(0, 0, 1)
const euler = new THREE.Euler()
const q0 = new THREE.Quaternion()
const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5))

export function setQuaternionFromDeviceOrientation(out, alpha, beta, gamma, orientDeg) {
  const alphaRad = THREE.MathUtils.degToRad(alpha || 0)
  const betaRad = THREE.MathUtils.degToRad(beta || 0)
  const gammaRad = THREE.MathUtils.degToRad(gamma || 0)
  const orientRad = THREE.MathUtils.degToRad(orientDeg || 0)

  euler.set(betaRad, alphaRad, -gammaRad, 'YXZ')
  out.setFromEuler(euler)
  out.multiply(q1)
  out.multiply(q0.setFromAxisAngle(zee, -orientRad))
  return out
}

export function horizonRecenterQuaternion(out, currentQuat) {
  const currentEuler = new THREE.Euler().setFromQuaternion(currentQuat, 'YXZ')
  const yawOnly = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0, currentEuler.y, 0, 'YXZ'),
  )
  out.copy(yawOnly).multiply(currentQuat.clone().invert())
  return out
}
