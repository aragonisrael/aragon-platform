const THEME = {
  background: '#110026',
  border:
    'linear-gradient(90deg, rgba(140, 68, 36, 0.5) 0%, rgba(245, 62, 2, 0.4) 25%, rgba(255, 182, 0, 0.3) 50%, rgba(255, 255, 255, 0.6) 100%)',
}

function formatBalance(balance) {
  const value = Number(balance)
  if (!Number.isFinite(value)) return '0'
  return Math.trunc(value).toLocaleString('he-IL')
}

function CardChip() {
  return (
    <svg width="18" height="13" viewBox="0 0 22 16" aria-hidden>
      <defs>
        <linearGradient id="aragon-card-chip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6d2" />
          <stop offset="40%" stopColor="#f0c45a" />
          <stop offset="100%" stopColor="#b8862f" />
        </linearGradient>
      </defs>
      <rect x="0.7" y="0.7" width="20.6" height="14.6" rx="2.4" fill="url(#aragon-card-chip)" stroke="#fff8dc" strokeWidth="0.7" />
      <rect x="4.2" y="2.4" width="13.6" height="11.2" rx="1.1" fill="none" stroke="#8a5a16" strokeWidth="0.6" />
      <path d="M4.2 6.1h13.6M4.2 9.9h13.6M8.6 2.4v11.2M13.4 2.4v11.2" stroke="#8a5a16" strokeWidth="0.5" />
    </svg>
  )
}

export function AuroraCard({ balance = 0 }) {
  const amount = formatBalance(balance)
  const numberSize = amount.length > 5 ? 16 : amount.length > 3 ? 20 : 24

  return (
    <div
      dir="ltr"
      aria-label={`יתרה ${amount} אראגונים`}
      className="h-[68px] w-[106px] shrink-0 rounded-[14px] p-[1.5px]"
      style={{ background: THEME.border, fontFamily: 'Heebo, sans-serif' }}
    >
      <div
        className="relative h-full w-full overflow-hidden rounded-[12.5px]"
        style={{
          background: `radial-gradient(120% 100% at 100% 0%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 58%), ${THEME.background}`,
        }}
      >
        <div className="absolute left-2 top-2">
          <CardChip />
        </div>
        <div className="absolute bottom-2 right-2 flex">
          <div className="h-[11px] w-[11px] rounded-full bg-[#FF4F38]" />
          <div className="-ml-[5px] h-[11px] w-[11px] rounded-full bg-[#FFB600]" />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-[11px] font-bold leading-none text-white/80">יתרה</div>
          <div
            className="mt-0.5 bg-clip-text font-bold leading-none tracking-wide text-transparent"
            style={{
              fontSize: numberSize,
              backgroundImage: 'linear-gradient(135deg, #fde68a 0%, #fbbf24 38%, #f59e0b 62%, #fff4c4 100%)',
            }}
          >
            {amount}
          </div>
        </div>
      </div>
    </div>
  )
}
