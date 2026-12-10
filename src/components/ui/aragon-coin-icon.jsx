import { useId } from 'react'

/** צורת מטבע אראגון קלה (SVG) — בלי WebGL */
export function AragonCoinIcon({ size = 16, className = '' }) {
  const uid = useId().replace(/:/g, '')
  const faceId = `aragon-coin-face-${uid}`
  const rimId = `aragon-coin-rim-${uid}`
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id={faceId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f8e7a8" />
          <stop offset="45%" stopColor="#e0b34a" />
          <stop offset="100%" stopColor="#8f6a1e" />
        </radialGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff4cf" />
          <stop offset="40%" stopColor="#f4d27a" />
          <stop offset="100%" stopColor="#b8862f" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="15" fill={`url(#${rimId})`} />
      <circle cx="16" cy="16" r="12.2" fill={`url(#${faceId})`} />
      <circle cx="16" cy="16" r="12.2" fill="none" stroke="rgba(255,244,207,0.45)" strokeWidth="0.8" />
      <path
        d="M11.2 22.2 L16 8.6 L20.8 22.2 H17.9 L16 17.4 L14.1 22.2 Z"
        fill="#fff4cf"
        stroke="#b8862f"
        strokeWidth="0.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default AragonCoinIcon
