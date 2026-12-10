import { useEffect, useRef, useState } from 'react'

const GLIDE = '1400ms cubic-bezier(0.4, 0, 0.2, 1)'

function measureSpot(nav, activeIndex) {
  const button = nav.querySelector(`[data-spotlight-index="${activeIndex}"]`)
  if (!button) return null
  const navRect = nav.getBoundingClientRect()
  const rect = button.getBoundingClientRect()
  const width = Math.min(42, Math.max(28, rect.width * 0.78))
  const center = rect.left - navRect.left + rect.width / 2
  return {
    left: center - width / 2,
    width,
    center,
  }
}

function NavItem({ icon: Icon, label, isActive, onClick, position, badge }) {
  return (
    <button
      type="button"
      data-spotlight-index={position}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      onClick={onClick}
      className="relative z-[1] flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2"
    >
      <span className="relative inline-flex">
      <Icon
        className={`h-[18px] w-[18px] ${isActive ? 'text-white' : 'text-gray-500'}`}
        style={{
          transform: isActive ? 'translateY(-1px) scale(1.08)' : 'none',
          transition: `color ${GLIDE}, transform ${GLIDE}`,
          filter: isActive ? 'drop-shadow(0 4px 5px rgba(167,139,250,0.35))' : 'none',
        }}
        strokeWidth={isActive ? 2.5 : 2}
        aria-hidden
      />
      {badge}
      </span>
      <span
        className={`max-w-full truncate text-[9px] leading-none tracking-wide ${
          isActive ? 'text-white' : 'text-gray-500'
        }`}
        style={{ transition: `color ${GLIDE}` }}
      >
        {label}
      </span>
    </button>
  )
}

export function SpotlightNav({ items, activeIndex, onChange, label = 'תפריט מדריך' }) {
  const navRef = useRef(null)
  const placed = useRef(false)
  const [spot, setSpot] = useState(null)
  const [glide, setGlide] = useState(false)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const move = () => {
      if (activeIndex < 0) {
        setSpot(null)
        return
      }
      const next = measureSpot(nav, activeIndex)
      if (!next) return
      if (!placed.current) {
        placed.current = true
        setGlide(false)
        setSpot(next)
        requestAnimationFrame(() => setGlide(true))
        return
      }
      setSpot(next)
    }

    const frame = requestAnimationFrame(move)
    const observer = new ResizeObserver(() => {
      if (activeIndex < 0) return
      const next = measureSpot(nav, activeIndex)
      if (!next) return
      setSpot(next)
    })
    observer.observe(nav)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [activeIndex, items.length])

  const motion = glide ? `left ${GLIDE}, width ${GLIDE}` : 'none'

  return (
    <nav
      ref={navRef}
      dir="rtl"
      aria-label={label}
      className="relative flex w-full items-center overflow-hidden rounded-2xl px-1 py-3 shadow-lg"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.22)',
        border: '1px solid rgba(90, 170, 255, 0.7)',
        boxShadow:
          'inset 0 0 0 0.5px rgba(139, 92, 246, 0.35), 0 0 12px rgba(0, 212, 255, 0.16), 0 10px 28px rgba(0,0,0,0.28)',
        backdropFilter: 'blur(16px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.4)',
      }}
    >
      {spot && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 h-full"
            style={{
              left: spot.center,
              width: Math.round(spot.width * 2.35),
              transform: 'translateX(-50%)',
              background:
                'linear-gradient(to bottom, rgba(96,165,250,0.72) 0%, rgba(59,130,246,0.5) 30%, rgba(99,102,241,0.38) 56%, rgba(109,40,217,0.26) 78%, transparent 100%)',
              WebkitMaskImage: `url("data:image/svg+xml,${encodeURIComponent(
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><filter id="s" x="-20%" y="-8%" width="140%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter></defs><polygon points="31,0 69,0 86,100 14,100" fill="white" filter="url(#s)"/></svg>`,
              )}")`,
              maskImage: `url("data:image/svg+xml,${encodeURIComponent(
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><filter id="s" x="-20%" y="-8%" width="140%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter></defs><polygon points="31,0 69,0 86,100 14,100" fill="white" filter="url(#s)"/></svg>`,
              )}")`,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              transition: motion,
            }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 z-[3] h-[2px] rounded-full"
            style={{
              left: spot.left,
              width: spot.width,
              background: '#f7fdff',
              boxShadow: '0 0 10px rgba(247,253,255,0.85), 0 8px 14px rgba(99,102,241,0.5)',
              transition: motion,
            }}
          />
        </>
      )}
      {items.map((item, index) => (
        <NavItem
          key={item.id}
          icon={item.icon}
          label={item.label}
          isActive={activeIndex === index}
          onClick={() => onChange(index)}
          position={index}
          badge={item.badge}
        />
      ))}
    </nav>
  )
}
