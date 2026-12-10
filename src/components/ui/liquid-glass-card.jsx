const TINTS = {
  blue: '96,165,250',
  purple: '167,139,250',
  green: '52,211,153',
}

export default function LiquidGlassCard({
  children,
  className = '',
  tint = 'blue',
  borderRadius = '22px',
}) {
  const rgb = TINTS[tint] || TINTS.blue

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        borderRadius,
        background: `rgba(${rgb}, 0.34)`,
        backdropFilter: 'blur(24px) saturate(1.7)',
        WebkitBackdropFilter: 'blur(24px) saturate(1.7)',
        boxShadow: [
          'inset 0 1px 0 rgba(255,255,255,0.72)',
          'inset 0 0 0 1px rgba(255,255,255,0.34)',
          'inset 0 -1px 0 rgba(255,255,255,0.16)',
          '0 10px 24px rgba(0,0,0,0.28)',
        ].join(', '),
        overflow: 'hidden',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.05) 46%, rgba(255,255,255,0.12) 100%)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  )
}
