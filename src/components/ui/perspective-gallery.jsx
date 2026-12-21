import { useEffect, useRef, useState } from 'react';

function cn(...inputs) {
  return inputs.filter(Boolean).join(' ');
}

export const galleryDefaults = [
  { title: 'Dawn', subtitle: 'Warm light, long shadows', hue: 40 },
  { title: 'Tide', subtitle: 'Slow blues and greens', hue: 200 },
  { title: 'Ember', subtitle: 'Low glow, high contrast', hue: 20 },
  { title: 'Moss', subtitle: 'Soft, quiet, organic', hue: 140 },
  { title: 'Dusk', subtitle: 'Rose into charcoal', hue: 350 },
  { title: 'Sand', subtitle: 'Dry, bright, minimal', hue: 85 },
];

function shekel(value) {
  return new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 }).format(Number(value) || 0);
}

export function PerspectiveGallery({
  title = 'Your work, front and centre.',
  description = 'גררו את השורה לצדדים, או השתמשו בחיצים.',
  items = galleryDefaults,
  className,
  compact = false,
}) {
  const [active, setActive] = useState(Math.floor(items.length / 2));
  const stage = useRef(null);
  const pos = useRef(active);
  const target = useRef(active);
  const cards = useRef([]);
  const drag = useRef(null);

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const loop = () => {
      const delta = target.current - pos.current;
      pos.current = Math.abs(delta) < 0.002 ? target.current : pos.current + delta * (reduce ? 1 : 0.12);
      const w = Math.min(280, (stage.current?.clientWidth ?? 800) * 0.46);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos.current;
        const a = Math.min(Math.abs(d), 3);
        el.style.transform = `translate3d(${d * w * 0.74}px,0,${-a * 110}px) rotateY(${Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38}deg) scale(${1 - a * 0.04})`;
        el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.pointerEvents = a < 0.45 ? 'auto' : 'none';
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [items.length]);

  const clamp = (n) => Math.max(0, Math.min(items.length - 1, n));

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, button')) return;
    drag.current = { id: e.pointerId, x: e.clientX, start: active };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    const current = drag.current;
    if (!current || current.id !== e.pointerId) return;
    const travel = e.clientX - current.x;
    const w = Math.min(280, (stage.current?.clientWidth ?? 800) * 0.46);
    const step = Math.max(88, w * 0.74);
    const next = clamp(current.start + Math.round(-travel / step));
    setActive((value) => (value === next ? value : next));
  };

  const endDrag = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
  };

  return (
    <section
      dir="ltr"
      aria-roledescription="carousel"
      aria-label={title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof Element && e.target.closest('input, textarea')) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setActive((a) => clamp(a + 1));
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setActive((a) => clamp(a - 1));
        }
      }}
      className={cn(
        'relative flex w-full flex-col items-center justify-center overflow-hidden text-white outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-inset',
        compact ? 'min-h-0 bg-transparent px-0 py-1' : 'min-h-[600px] bg-transparent px-6 py-20',
        className,
      )}
    >
      <h2 dir="rtl" className={cn('max-w-2xl text-balance text-center font-semibold leading-tight tracking-tight', compact ? 'text-lg' : 'text-4xl sm:text-6xl')}>{title}</h2>
      <p dir="rtl" className="mt-2 text-center text-sm text-white/65">{description}</p>

      <div
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn('relative w-full cursor-grab touch-pan-y [perspective:1400px] [transform-style:preserve-3d] active:cursor-grabbing', compact ? 'mt-4 h-96' : 'mt-12 h-80 max-w-5xl')}
      >
        {items.map((it, i) => {
          const Mark = it.Icon;
          const gradId = `us-buy-grad-${it.id || i}`;
          return (
            <div
              key={it.id || it.title}
              ref={(el) => { cards.current[i] = el; }}
              className="absolute left-1/2 top-0 h-full w-[min(15rem,52vw)] -ml-[min(7.5rem,26vw)] will-change-transform"
            >
              <div
                dir="rtl"
                aria-label={it.price != null ? `${it.title}, ${it.subtitle}, $${shekel(it.price)}` : `${it.title}, ${it.subtitle}`}
                aria-current={i === active}
                className="relative block size-full overflow-hidden rounded-3xl border-2 border-white/80 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.28),0_18px_40px_rgba(0,0,0,0.4)]"
                style={it.image ? undefined : { background: `radial-gradient(120% 90% at 25% 15%, oklch(0.88 0.13 ${it.hue}), transparent 55%), radial-gradient(100% 80% at 85% 90%, oklch(0.55 0.17 ${it.hue + 40}), transparent 60%), oklch(0.28 0.05 ${it.hue + 20})` }}
              >
                {it.image ? <img src={it.image} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" /> : null}
                {it.image ? <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.94) 0%, rgba(0,0,0,0.82) 34%, rgba(0,0,0,0.28) 62%, transparent 100%)' }} /> : (
                  <>
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay [background-image:repeating-linear-gradient(115deg,transparent_0_14px,rgba(255,255,255,.35)_14px_15px)]" />
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/20 to-transparent" />
                  </>
                )}
                <span aria-hidden="true" className="pointer-events-none absolute inset-1.5 z-20 rounded-[1.15rem] border border-white/35" />
                <div className={cn('relative z-10 flex h-full flex-col px-4 text-white', it.image ? 'justify-end py-4' : 'py-5')}>
                  {it.image ? null : (
                  <div className="flex items-end justify-center pb-2">
                    {Mark ? (
                      <span className="relative grid size-16 place-items-center">
                        <svg className="absolute h-0 w-0" aria-hidden="true">
                          <defs>
                            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor={`oklch(0.97 0.05 ${it.hue})`} />
                              <stop offset="48%" stopColor={`oklch(0.78 0.16 ${it.hue + 16})`} />
                              <stop offset="100%" stopColor={`oklch(0.62 0.2 ${it.hue + 42})`} />
                            </linearGradient>
                          </defs>
                        </svg>
                        <span
                          aria-hidden="true"
                          className="absolute size-14 rounded-full opacity-70 blur-md"
                          style={{ background: `linear-gradient(135deg, oklch(0.86 0.14 ${it.hue}), oklch(0.55 0.18 ${it.hue + 40}))` }}
                        />
                        <Mark
                          className="relative size-11"
                          strokeWidth={1.7}
                          aria-hidden="true"
                          style={{ stroke: `url(#${gradId})`, filter: `drop-shadow(0 0 8px oklch(0.74 0.16 ${it.hue} / 0.8))` }}
                        />
                      </span>
                    ) : null}
                  </div>
                  )}
                  <div>
                    <span className="block text-lg font-semibold leading-tight tracking-tight">{it.title}</span>
                    <span className="mt-1.5 block text-xs leading-snug text-white/80">{it.subtitle}</span>
                    {it.editor ? (
                      <div onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
                        {it.editor}
                      </div>
                    ) : null}
                    {it.onAbout ? (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                        }}
                        onPointerUp={(e) => {
                          e.stopPropagation();
                          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                          it.onAbout();
                        }}
                        className="relative z-20 mt-2 rounded-full border border-white/45 bg-black/25 px-3 py-1 text-xs font-bold"
                      >
                        הסבר
                      </button>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-center justify-end gap-2">
                    {it.price != null ? (
                      <span className="text-sm font-bold text-[#fde68a]">
                        <span dir="ltr">${shekel(it.price)}</span>
                        <span className="ms-1 text-xs font-semibold text-white/75">לשנה</span>
                      </span>
                    ) : null}
                    <button
                      type="button"
                      disabled={Boolean(it.buyDisabled)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!it.buyDisabled) it.onBuy?.();
                      }}
                      className={cn(
                        'rounded-full border px-5 py-2 text-sm font-bold',
                        it.buyDisabled
                          ? 'cursor-not-allowed border-white/30 bg-white/10 text-white/75'
                          : 'cursor-pointer border-white/70 bg-white/20 text-white',
                      )}
                    >
                      {it.buyLabel || 'לרכישה'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={cn('flex items-center gap-4', compact ? 'mt-4' : 'mt-10')}>
        <button type="button" aria-label="הכרטיס הקודם" onClick={() => setActive((a) => clamp(a - 1))} disabled={active === 0} className="grid size-10 place-items-center rounded-full border border-white/30 text-white outline-none transition-[background-color,transform,opacity] hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70 active:scale-90 disabled:opacity-30">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
        </button>
        <p className="w-16 text-center text-sm tabular-nums text-white/65" dir="ltr" aria-live="polite">{active + 1} / {items.length}</p>
        <button type="button" aria-label="הכרטיס הבא" onClick={() => setActive((a) => clamp(a + 1))} disabled={active === items.length - 1} className="grid size-10 place-items-center rounded-full border border-white/30 text-white outline-none transition-[background-color,transform,opacity] hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70 active:scale-90 disabled:opacity-30">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </section>
  );
}
