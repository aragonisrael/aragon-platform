import * as THREE from 'three'

const SAFETY_KEY = 'aragon_vr360_safety_seen'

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

export function getScreenOrientationAngle() {
  if (screen.orientation && typeof screen.orientation.angle === 'number') {
    return screen.orientation.angle
  }
  if (typeof window.orientation === 'number') {
    return window.orientation
  }
  return 0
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
