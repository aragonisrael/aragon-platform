import { useId } from 'react'

/*
From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/pretty-treefrog-77
MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)
Adapted to spell ARAGON for Aragon Platform.
*/

const LETTERS = [
  {
    key: 'A1',
    type: 'dash',
    gradient: 'purple',
    d: 'M 14 58 L 32 10 L 50 58 M 21 38 H 43',
    strokeWidth: 7,
  },
  {
    key: 'R',
    type: 'dash',
    gradient: 'gold',
    d: 'M 14 58 V 10 H 36 C 48 10 50 18 50 24 C 50 34 44 38 36 38 H 14 M 36 38 L 52 58',
    strokeWidth: 7,
  },
  {
    key: 'A2',
    type: 'dash',
    gradient: 'cyan',
    d: 'M 14 58 L 32 10 L 50 58 M 21 38 H 43',
    strokeWidth: 7,
  },
  {
    key: 'G',
    type: 'dash',
    gradient: 'purple',
    d: 'M 48 22 C 44 12 38 8 28 8 C 14 8 8 20 8 32 C 8 46 16 56 30 56 C 40 56 48 50 50 40 H 34 V 32',
    strokeWidth: 7,
  },
  {
    key: 'O',
    type: 'spin',
    gradient: 'gold',
    d: 'M 32 32 m 0 -24 a 24 24 0 1 1 0 48 a 24 24 0 1 1 0 -48',
    strokeWidth: 9,
  },
  {
    key: 'N',
    type: 'dash',
    gradient: 'cyan',
    d: 'M 12 58 V 10 L 52 58 V 10',
    strokeWidth: 7,
  },
]

const BUILD_MS = 280
const STAGGER_MS = 85
const LOOP_DELAY_S = ((LETTERS.length - 1) * STAGGER_MS + BUILD_MS) / 1000

export function AragonWordLoader({ className = '', size = 44 }) {
  const uid = useId().replace(/:/g, '')
  const purpleId = `aragon-loader-purple-${uid}`
  const goldId = `aragon-loader-gold-${uid}`
  const cyanId = `aragon-loader-cyan-${uid}`
  const gradientMap = {
    purple: purpleId,
    gold: goldId,
    cyan: cyanId,
  }

  return (
    <div className={`aragon-word-loader ${className}`.trim()} role="status" aria-label="טוען ARAGON">
      <svg height="0" width="0" viewBox="0 0 64 64" className="aragon-word-loader__defs" aria-hidden>
        <defs>
          <linearGradient gradientUnits="userSpaceOnUse" y2="2" x2="0" y1="62" x1="0" id={purpleId}>
            <stop stopColor="#973BED" />
            <stop stopColor="#007CFF" offset="1" />
          </linearGradient>
          <linearGradient gradientUnits="userSpaceOnUse" y2="0" x2="0" y1="64" x1="0" id={goldId}>
            <stop stopColor="#FFC800" />
            <stop stopColor="#F0F" offset="1" />
            <animateTransform
              repeatCount="indefinite"
              keySplines=".42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1"
              keyTimes="0; 0.125; 0.25; 0.375; 0.5; 0.625; 0.75; 0.875; 1"
              dur="8s"
              values="0 32 32;-270 32 32;-270 32 32;-540 32 32;-540 32 32;-810 32 32;-810 32 32;-1080 32 32;-1080 32 32"
              type="rotate"
              attributeName="gradientTransform"
            />
          </linearGradient>
          <linearGradient gradientUnits="userSpaceOnUse" y2="2" x2="0" y1="62" x1="0" id={cyanId}>
            <stop stopColor="#00E0ED" />
            <stop stopColor="#00DA72" offset="1" />
          </linearGradient>
        </defs>
      </svg>

      {LETTERS.map((letter, index) => (
        <svg
          key={letter.key}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 64 64"
          height={size}
          width={size}
          className="aragon-word-loader__glyph"
          style={{ ['--letter-index']: index }}
        >
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth={letter.strokeWidth}
            stroke={`url(#${gradientMap[letter.gradient]})`}
            d={letter.d}
            className={
              letter.type === 'spin'
                ? 'aragon-word-loader__path aragon-word-loader__spin'
                : 'aragon-word-loader__path aragon-word-loader__dash'
            }
            pathLength="360"
          />
        </svg>
      ))}

      <style>{`
        .aragon-word-loader {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0;
          margin: 0.25em 0;
          direction: ltr;
        }
        .aragon-word-loader__defs {
          position: absolute;
        }
        .aragon-word-loader__glyph {
          display: inline-block;
          flex-shrink: 0;
          margin-inline: -6px;
          opacity: 0;
          animation: aragonLoaderLetterIn 0.18s ease forwards;
          animation-delay: calc(var(--letter-index) * ${STAGGER_MS}ms);
        }
        .aragon-word-loader__path {
          stroke-dasharray: 360;
          stroke-dashoffset: 360;
        }
        .aragon-word-loader__dash {
          animation:
            aragonLoaderBuild ${BUILD_MS}ms ease forwards,
            aragonLoaderDashArray 2s ease-in-out infinite,
            aragonLoaderDashOffset 2s linear infinite;
          animation-delay:
            calc(var(--letter-index) * ${STAGGER_MS}ms),
            ${LOOP_DELAY_S}s,
            ${LOOP_DELAY_S}s;
        }
        .aragon-word-loader__spin {
          transform-origin: center;
          animation:
            aragonLoaderBuild ${BUILD_MS}ms ease forwards,
            aragonLoaderSpinDashArray 2s ease-in-out infinite,
            aragonLoaderSpin 8s ease-in-out infinite,
            aragonLoaderDashOffset 2s linear infinite;
          animation-delay:
            calc(var(--letter-index) * ${STAGGER_MS}ms),
            ${LOOP_DELAY_S}s,
            ${LOOP_DELAY_S}s,
            ${LOOP_DELAY_S}s;
        }
        @keyframes aragonLoaderLetterIn {
          from { opacity: 0; transform: translateY(6px) scale(0.92); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes aragonLoaderBuild {
          from { stroke-dasharray: 360; stroke-dashoffset: 360; }
          to { stroke-dasharray: 360; stroke-dashoffset: 0; }
        }
        @keyframes aragonLoaderDashArray {
          0% { stroke-dasharray: 0 1 359 0; }
          50% { stroke-dasharray: 0 359 1 0; }
          100% { stroke-dasharray: 359 1 0 0; }
        }
        @keyframes aragonLoaderSpinDashArray {
          0% { stroke-dasharray: 270 90; }
          50% { stroke-dasharray: 0 360; }
          100% { stroke-dasharray: 270 90; }
        }
        @keyframes aragonLoaderDashOffset {
          0% { stroke-dashoffset: 365; }
          100% { stroke-dashoffset: 5; }
        }
        @keyframes aragonLoaderSpin {
          0% { rotate: 0deg; }
          12.5%, 25% { rotate: 270deg; }
          37.5%, 50% { rotate: 540deg; }
          62.5%, 75% { rotate: 810deg; }
          87.5%, 100% { rotate: 1080deg; }
        }
      `}</style>
    </div>
  )
}

export function AragonLoaderOverlay({ visible = true }) {
  if (!visible) return null
  return (
    <div className="aragon-loader-overlay" aria-live="polite" aria-busy="true">
      <AragonWordLoader key={visible ? 'show' : 'hide'} size={42} />
      <style>{`
        .aragon-loader-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          background:
            radial-gradient(ellipse at center, rgba(18, 6, 48, 0.55) 0%, rgba(5, 1, 15, 0.92) 62%, #05010f 100%);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
        }
      `}</style>
    </div>
  )
}

export default AragonWordLoader
