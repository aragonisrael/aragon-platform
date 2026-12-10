import React, { useEffect, useRef, useState } from 'react'
import { Headphones, Keyboard, Monitor, Mouse, Sparkles, Volume2 } from 'lucide-react'
import aragonLogo from '../../assets/aragonlogo.png'
import { supabase } from '../../supabaseClient'
import { getLoggedUser } from '../../utils/authStorage'
import { AuroraCard } from '../../components/ui/aurora-card'
import { AragonCoinIcon } from '../../components/ui/aragon-coin-icon'
import { ShopHeroPromoCard } from '../../components/ui/shop-hero-promo-card'
import { ShopProductImage } from '../../components/ui/shop-product-image'
import { StudentTopFade } from '../../components/student/StudentTopFade'

const CATEGORIES = [
  { id: 'all', label: 'הכל', Icon: Sparkles, keywords: [] },
  { id: 'mouse', label: 'עכבר', Icon: Mouse, keywords: ['עכבר', 'mouse'] },
  { id: 'headset', label: 'אוזניות', Icon: Headphones, keywords: ['אוזנ', 'headset', 'headphone'] },
  { id: 'keyboard', label: 'מקלדת', Icon: Keyboard, keywords: ['מקלד', 'keyboard'] },
  { id: 'screen', label: 'מסך', Icon: Monitor, keywords: ['מסך', 'monitor', 'screen'] },
  { id: 'speaker', label: 'רמקול', Icon: Volume2, keywords: ['רמקול', 'speaker'] },
]

/** שים את הקבצים בתיקיית public בשמות האלה (png או jpg) */
const HERO_SLIDES = [
  {
    id: 'headset',
    title: 'אוזניות גיימינג',
    subtitle: 'סאונד חד ונוחות לכל משחק ארוך',
    img: '/shop-hero-headset-ui.png',
    icon: '🎧',
    visualScale: 1,
  },
  {
    id: 'gamer-set',
    title: 'ערכות גיימינג',
    subtitle: 'חבילת ציוד מושלמת לזירה',
    img: '/shop-hero-gamer-set-ui.png',
    icon: '🎮',
    visualScale: 1.12,
  },
  {
    id: 'gear',
    title: 'ציוד גיימינג',
    subtitle: 'המר אראגונים לפרסים אמיתיים מהחנות',
    img: '/shop-hero-gear-ui.png',
    icon: '🏆',
    visualScale: 0.9,
  },
]

const HERO_PEEK = 64
const HERO_GAP = 12

function matchesCategory(item, category) {
  if (!category || category.id === 'all') return true
  const hay = `${item.name || ''}`.toLowerCase()
  return category.keywords.some((keyword) => hay.includes(keyword.toLowerCase()))
}

export default function StudentShop() {
  const [balance, setBalance] = useState(0)
  const [purchases, setPurchases] = useState({})
  const [items, setItems] = useState([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [modal, setModal] = useState(null)
  const [activeCategory, setActiveCategory] = useState('all')
  const [heroIndex, setHeroIndex] = useState(0)
  const [heroViewportW, setHeroViewportW] = useState(0)
  const [heroDragPx, setHeroDragPx] = useState(0)
  const [heroDragging, setHeroDragging] = useState(false)
  const heroViewportRef = useRef(null)
  const heroIndexRef = useRef(0)
  const heroStepRef = useRef(0)
  const heroDragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastT: 0,
    offset: 0,
    velocity: 0,
  })

  const loggedUser = getLoggedUser() || ''
  const heroCardW = heroViewportW > 0 ? Math.max(heroViewportW - HERO_PEEK, 0) : 0
  const heroStep = heroCardW > 0 ? heroCardW + HERO_GAP : 0
  heroIndexRef.current = heroIndex
  heroStepRef.current = heroStep

  const goToHero = (index) => {
    const len = HERO_SLIDES.length
    const next = ((index % len) + len) % len
    setHeroIndex(next)
  }

  useEffect(() => {
    const fetchShopDataContext = async () => {
      try {
        const { data: coinData, error: coinErr } = await supabase
          .from('users')
          .select('coins')
          .eq('username', loggedUser)
          .single()

        if (coinData && !coinErr) {
          setBalance(coinData.coins)
        }

        const { data: dbProducts, error: prodErr } = await supabase
          .from('products')
          .select('*')
          .order('id', { ascending: true })

        if (dbProducts && !prodErr) {
          const mappedItems = dbProducts.map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            icon: p.emoji || '🎁',
            img: p.img,
          }))
          setItems(mappedItems)
        }
      } catch (err) {
        console.error('Error fetching live shop context:', err)
      }
    }

    fetchShopDataContext()
  }, [loggedUser])

  useEffect(() => {
    const globalAudio = document.getElementById('hq-cyber-radio')
    if (globalAudio) {
      setIsPlaying(!globalAudio.paused)
    }
  }, [])

  useEffect(() => {
    const el = heroViewportRef.current
    if (!el) return undefined
    const update = () => setHeroViewportW(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (heroDragging) return undefined
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 5200)
    return () => clearInterval(timer)
  }, [heroDragging])

  useEffect(() => {
    const finishDrag = () => {
      const drag = heroDragRef.current
      if (!drag.active) return
      drag.active = false
      drag.pointerId = null
      const step = heroStepRef.current || 1
      const offset = drag.offset
      const flick = drag.velocity
      const threshold = step * 0.18
      let next = heroIndexRef.current
      if (offset < -threshold || flick < -0.35) next += 1
      else if (offset > threshold || flick > 0.35) next -= 1
      const len = HERO_SLIDES.length
      next = ((next % len) + len) % len
      setHeroIndex(next)
      setHeroDragPx(0)
      setHeroDragging(false)
      drag.offset = 0
      drag.velocity = 0
    }

    const onPointerMove = (event) => {
      const drag = heroDragRef.current
      if (!drag.active || drag.pointerId !== event.pointerId) return
      const x = event.clientX
      const now = performance.now()
      const dt = Math.max(now - drag.lastT, 1)
      drag.velocity = (x - drag.lastX) / dt
      drag.lastX = x
      drag.lastT = now
      drag.offset = x - drag.startX
      setHeroDragPx(drag.offset)
    }

    const onPointerUp = (event) => {
      const drag = heroDragRef.current
      if (!drag.active || drag.pointerId !== event.pointerId) return
      finishDrag()
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [])

  useEffect(() => {
    let raf = 0
    let lastAxis = 0
    let coolUntil = 0

    const poll = () => {
      const pads = navigator.getGamepads?.() || []
      const pad = [...pads].find(Boolean)
      if (pad) {
        const axis = pad.axes?.[0] || 0
        const left = pad.buttons?.[14]?.pressed || axis < -0.55
        const right = pad.buttons?.[15]?.pressed || axis > 0.55
        const now = performance.now()
        if (now > coolUntil) {
          if (right && lastAxis <= 0.55) {
            goToHero(heroIndexRef.current + 1)
            coolUntil = now + 420
          } else if (left && lastAxis >= -0.55) {
            goToHero(heroIndexRef.current - 1)
            coolUntil = now + 420
          }
        }
        lastAxis = axis
      }
      raf = requestAnimationFrame(poll)
    }

    raf = requestAnimationFrame(poll)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onHeroPointerDown = (event) => {
    if (event.button != null && event.button !== 0) return
    const drag = heroDragRef.current
    drag.active = true
    drag.pointerId = event.pointerId
    drag.startX = event.clientX
    drag.lastX = event.clientX
    drag.lastT = performance.now()
    drag.offset = 0
    drag.velocity = 0
    setHeroDragging(true)
    setHeroDragPx(0)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const selectedCategory = CATEGORIES.find((cat) => cat.id === activeCategory) || CATEGORIES[0]
  const filteredItems = items.filter((item) => matchesCategory(item, selectedCategory))

  const toggleRadioPlay = () => {
    const globalAudio = document.getElementById('hq-cyber-radio')
    if (!globalAudio) return
    if (globalAudio.paused) {
      globalAudio.play().catch((err) => console.log('Audio play blocked', err))
    } else {
      globalAudio.pause()
    }
    setIsPlaying(!globalAudio.paused)
  }

  const handleBuyClick = (item) => {
    if (purchases[item.id]) return
    setModal({ type: 'confirm', item })
  }

  const closeModal = () => {
    setModal(null)
  }

  const confirmPurchase = async (item) => {
    const deficit = item.price - balance
    if (deficit > 0) {
      setModal({ type: 'error', item, deficit })
    } else {
      const newBalance = balance - item.price

      try {
        const { data: userData, error: userContextErr } = await supabase
          .from('users')
          .select('full_name, group_id, username')
          .eq('username', loggedUser)
          .single()

        if (userContextErr || !userData) {
          alert('תקלה בזיהוי המשתמש הנוכחי בקלאוד.')
          return
        }

        const studentFullName = userData.full_name || userData.username
        let groupNameStr = 'חנות כללית'
        let instructorNameStr = 'ממתין לשיוך'

        if (userData.group_id) {
          const { data: groupData } = await supabase
            .from('groups')
            .select('name, venue, instructor')
            .eq('id', userData.group_id)
            .single()

          if (groupData) {
            groupNameStr = `${groupData.venue} — ${groupData.name}`
            instructorNameStr = groupData.instructor || 'ממתין לשיוך'
          }
        }

        const { error: orderError } = await supabase.from('orders').insert([
          {
            student: studentFullName,
            product: item.name,
            group_name: groupNameStr,
            instructor: instructorNameStr,
            price: item.price,
            emoji: item.img ? '🖼️' : item.icon,
            status: 'ordered',
          },
        ])

        if (orderError) {
          alert(`תקלה ברישום הפריט: ${orderError.message}`)
          return
        }

        await supabase.from('users').update({ coins: newBalance }).eq('username', loggedUser)

        setBalance(newBalance)
        setPurchases((prev) => ({ ...prev, [item.id]: true }))
        setModal({ type: 'success', item })
      } catch (err) {
        console.error('Unexpected purchase error:', err)
      }
    }
  }

  return (
    <div className="shop-main-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Exo+2:wght@300;400;500;600;700&display=swap');

        .shop-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; }

        .app {
          width: 380px;
          background-color: #05010f;
          background-image: linear-gradient(180deg, rgba(5, 1, 15, 0.62) 0%, rgba(5, 1, 15, 0.28) 42%, rgba(5, 1, 15, 0.08) 100%), url('/student-bg.jpg');
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          font-family: 'Orbitron', sans-serif;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          border-radius: 24px;
          min-height: 700px;
          height: 100vh;
          height: 100dvh;
          max-height: 100dvh;
          box-shadow: 0 20px 50px rgba(0,0,0,0.8);
        }

        .shop-scroll-wrap {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          padding-top: calc(72px + max(env(safe-area-inset-top, 0px), 10px));
          padding-bottom: 96px;
          position: relative;
          z-index: 5;
          scrollbar-width: none;
        }
        .shop-scroll-wrap::-webkit-scrollbar { display: none; }

        .neon-border { position:absolute; inset:0; border-radius:24px; pointer-events:none; z-index:20; box-shadow:inset 0 0 30px rgba(124,58,237,0.1), 0 0 0 1px rgba(124,58,237,0.3); }

        .top-banner {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          z-index: 100;
          background: transparent;
          border-bottom: none;
          padding: max(env(safe-area-inset-top, 0px), 10px) 16px 12px;
          overflow: visible;
          box-shadow: none;
        }
        .top-banner-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          direction: ltr;
          min-height: 58px;
        }

        .banner-logo {
          width: 56px;
          height: 56px;
          position: relative;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border: none;
          background: transparent;
          padding: 0;
          transition: transform 0.15s ease;
        }
        .banner-logo:active { transform: scale(0.94); }
        .banner-logo.playing .neon-ring {
          border-color: rgba(56, 189, 248, 0.9);
          box-shadow: 0 0 10px 3px rgba(56, 189, 248, 0.5), 0 0 24px 8px rgba(56, 189, 248, 0.25), inset 0 0 16px rgba(56, 189, 248, 0.2);
        }
        .banner-logo.playing .neon-ring2 { border-color: rgba(56, 189, 248, 0.55); }
        .banner-logo.playing .ring2-dot { background: #38bdf8; box-shadow: 0 0 10px #38bdf8; }
        .banner-logo.playing .logo-halo {
          background: radial-gradient(ellipse, rgba(56, 189, 248, 0.35) 0%, rgba(99, 102, 241, 0.2) 45%, transparent 70%);
        }

        .neon-ring { position:absolute; inset:-7px; border-radius:50%; border:2px solid rgba(99,102,241,0.7); box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2),inset 0 0 12px rgba(124,58,237,0.3); animation:ringPulse 2.5s ease-in-out infinite; }
        @keyframes ringPulse { 0%,100%{box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2),inset 0 0 12px rgba(124,58,237,0.3);} 50%{box-shadow:0 0 14px 4px rgba(99,102,241,1),0 0 32px 10px rgba(124,58,237,0.7),0 0 52px 14px rgba(56,189,248,0.4),inset 0 0 24px rgba(124,58,237,0.6);} }
        .neon-ring2 { position:absolute; inset:-13px; border-radius:50%; border:1px dashed rgba(56,189,248,0.4); animation:ringRotate 10s linear infinite; }
        @keyframes ringRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .ring2-dot { position:absolute; width:5px; height:5px; background:#38bdf8; border-radius:50%; top:-2.5px; left:50%; transform:translateX(-50%); box-shadow:0 0 6px #38bdf8; }
        .logo-halo { position:absolute; inset:-18px; border-radius:50%; background:radial-gradient(ellipse,rgba(99,102,241,0.35) 0%,rgba(124,58,237,0.2) 40%,transparent 70%); animation:haloPulse 2.5s ease-in-out infinite; z-index:1; }
        @keyframes haloPulse { 0%,100%{transform:scale(1);opacity:0.7;} 50%{transform:scale(1.15);opacity:1;} }
        .logo-img { width:56px; height:56px; border-radius:50%; position:relative; z-index:2; object-fit:cover; background:rgba(255,255,255,0.9); padding:3px; pointer-events:none; }

        .shop-body {
          position: relative;
          z-index: 10;
          padding: 4px 14px 12px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .shop-hero-shell {
          position: relative;
          z-index: 2;
          margin: 28px 0 6px;
          padding: 0;
          direction: ltr;
        }
        .shop-hero-viewport {
          overflow: hidden;
          /* מקום ליציאה של המוצר מעל צורת ה־SVG */
          padding-top: 28px;
          padding-bottom: 2px;
          margin-top: 0;
          direction: ltr;
          cursor: grab;
          touch-action: pan-y;
          user-select: none;
        }
        .shop-hero-viewport.is-dragging {
          cursor: grabbing;
        }
        .shop-hero-track {
          display: flex;
          gap: 12px;
          direction: ltr;
          transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }
        .shop-hero-track.is-dragging {
          transition: none;
        }
        .shop-hero-track .shop-hero-promo {
          flex: 0 0 calc(100% - 64px);
          width: calc(100% - 64px);
          pointer-events: none;
        }
        .shop-hero-dots {
          position: relative;
          z-index: 2;
          display: flex;
          justify-content: center;
          gap: 7px;
          margin-top: 12px;
          direction: ltr;
        }
        .shop-hero-dot {
          width: 16px;
          height: 4px;
          border-radius: 999px;
          border: none;
          padding: 0;
          background: #4c1d95;
          cursor: pointer;
        }
        .shop-hero-dot.active {
          background: #22d3ee;
          box-shadow: 0 0 10px rgba(34, 211, 238, 0.8);
        }

        .cat-slider-wrap {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .cat-slider {
          display: flex;
          gap: 10px;
          overflow-x: auto;
          overflow-y: visible;
          padding: 10px 2px 8px;
          direction: rtl;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
        }
        .cat-slider::-webkit-scrollbar { display: none; }
        .cat-tile {
          flex: 0 0 auto;
          width: 72px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          border: none;
          background: transparent;
          padding: 0;
          cursor: pointer;
        }
        .cat-tile-icon {
          width: 58px;
          height: 58px;
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          border: 1px solid rgba(255,255,255,0.14);
          box-shadow: 0 10px 18px rgba(0,0,0,0.22);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .cat-tile-icon svg {
          width: 24px;
          height: 24px;
          stroke: #fff;
          fill: none;
          stroke-width: 2;
        }
        .cat-tile:nth-child(1) .cat-tile-icon { background: linear-gradient(145deg, #8b5cf6, #6366f1); }
        .cat-tile:nth-child(2) .cat-tile-icon { background: linear-gradient(145deg, #f472b6, #fb7185); }
        .cat-tile:nth-child(3) .cat-tile-icon { background: linear-gradient(145deg, #38bdf8, #6366f1); }
        .cat-tile:nth-child(4) .cat-tile-icon { background: linear-gradient(145deg, #a78bfa, #c084fc); }
        .cat-tile:nth-child(5) .cat-tile-icon { background: linear-gradient(145deg, #22d3ee, #818cf8); }
        .cat-tile:nth-child(6) .cat-tile-icon { background: linear-gradient(145deg, #f59e0b, #f97316); }
        .cat-tile.active .cat-tile-icon {
          transform: scale(1.04);
          box-shadow: 0 0 0 2px rgba(224, 242, 254, 0.55), 0 12px 22px rgba(124, 58, 237, 0.35);
        }
        .cat-tile-label {
          font-family: 'Exo 2', sans-serif;
          font-size: 11px;
          font-weight: 600;
          color: rgba(226, 232, 255, 0.72);
        }
        .cat-tile.active .cat-tile-label { color: #fff; }

        .products-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          direction: rtl;
          padding: 0 2px;
        }
        .products-head h3 {
          margin: 0;
          font-family: 'Exo 2', sans-serif;
          font-size: 14px;
          font-weight: 700;
          color: #f3e8ff;
        }
        .products-head span {
          font-family: 'Exo 2', sans-serif;
          font-size: 11px;
          color: rgba(196, 181, 253, 0.75);
        }

        .shop-scroll {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .item-card {
          position: relative;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border-radius: 20px;
          background: rgba(12, 6, 32, 0.42);
          border: 1px solid rgba(167, 139, 250, 0.38);
          box-shadow:
            inset 0 0 0 0.5px rgba(255,255,255,0.06),
            0 10px 24px rgba(0, 0, 0, 0.28);
          backdrop-filter: blur(14px) saturate(1.25);
          -webkit-backdrop-filter: blur(14px) saturate(1.25);
          transition: border-color 0.25s, box-shadow 0.25s, transform 0.25s;
        }
        .item-card:hover {
          border-color: rgba(244, 114, 182, 0.55);
          box-shadow:
            inset 0 0 0 0.5px rgba(255,255,255,0.08),
            0 0 20px rgba(167, 139, 250, 0.22),
            0 12px 28px rgba(0, 0, 0, 0.34);
          transform: translateY(-1px);
        }
        .item-card.purchased {
          border-color: rgba(52, 211, 153, 0.55);
        }

        .item-img {
          position: relative;
          z-index: 0;
          width: 100%;
          aspect-ratio: 1.05;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 48px;
          overflow: hidden;
          padding: 14px;
          background: transparent;
        }
        .item-img img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 0;
          background: transparent;
          filter: drop-shadow(0 8px 14px rgba(0,0,0,0.28));
        }

        .item-info {
          position: relative;
          z-index: 2;
          padding: 10px 10px 11px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
          direction: rtl;
          font-family: 'Exo 2', sans-serif;
          background: rgba(0, 0, 0, 0.22);
          border-top: 1px solid rgba(167, 139, 250, 0.22);
          backdrop-filter: blur(16px) saturate(1.35);
          -webkit-backdrop-filter: blur(16px) saturate(1.35);
        }
        .item-name {
          font-size: 12px;
          font-weight: 700;
          color: #f5f0ff;
          letter-spacing: 0;
          text-align: right;
          min-height: 32px;
          display: flex;
          align-items: center;
          justify-content: flex-start;
          line-height: 1.25;
        }
        .item-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .item-price {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #fbbf24;
        }
        .price-coin {
          flex-shrink: 0;
          display: block;
          filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35));
        }
        .price-num {
          font-size: 14px;
          font-weight: 800;
          font-family: 'Orbitron', sans-serif;
        }
        .buy-btn {
          flex-shrink: 0;
          min-width: 44px;
          height: 34px;
          padding: 0 10px;
          border-radius: 12px;
          border: 1px solid rgba(251, 113, 133, 0.45);
          background: linear-gradient(135deg, #a855f7 0%, #ec4899 55%, #f97316 100%);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 16px rgba(236, 72, 153, 0.28);
        }
        .buy-btn.bought {
          min-width: auto;
          background: linear-gradient(135deg, rgba(22,163,74,0.7), rgba(16,185,129,0.7));
          border-color: rgba(34,197,94,0.45);
          color: #bbf7d0;
          box-shadow: none;
          font-size: 9px;
          cursor: default;
        }

        .shop-empty {
          grid-column: 1 / -1;
          text-align: center;
          color: #8b7eb8;
          font-size: 12px;
          padding: 36px 10px;
          font-family: 'Exo 2', sans-serif;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgba(5,1,15,0.92);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        .modal-box {
          background: linear-gradient(135deg,#0f0328,#1a0545);
          border: 1px solid rgba(124,58,237,0.6);
          border-radius: 20px;
          padding: 24px 20px 20px;
          width: 340px;
          max-width: 90%;
          box-shadow: 0 0 50px rgba(124,58,237,0.5);
          text-align: center;
          direction: rtl;
          font-family: 'Exo 2',sans-serif;
        }
        .modal-icon { font-size:44px; margin-bottom:10px; display:flex; align-items:center; justify-content:center; }
        .modal-icon img { width:64px; height:64px; border-radius:10px; object-fit:cover; }
        .modal-title { font-size:14px; font-weight:700; color:#e0d7ff; margin-bottom:8px; }
        .modal-btns { display:flex; gap:10px; margin-top:14px; }
        .modal-btn { flex:1; padding:10px; border-radius:12px; font-size:12px; font-weight:700; cursor:pointer; border:none; font-family:'Exo 2',sans-serif; }
        .modal-btn.confirm { background:linear-gradient(135deg,#7c3aed,#4f46e5); color:white; }
        .modal-btn.cancel { background:rgba(255,255,255,0.05); color:#6b7280; border:1px solid rgba(107,114,128,0.3); }
        .modal-btn.close-btn { background:linear-gradient(135deg,rgba(124,58,237,0.6),rgba(79,70,229,0.6)); color:#e0d7ff; }
      `}</style>

      <div className="app" id="shopApp">
        <div className="neon-border"></div>
        <StudentTopFade />

        <div className="top-banner">
          <div className="top-banner-row">
            <button
              type="button"
              className={`banner-logo ${isPlaying ? 'playing' : ''}`}
              onClick={toggleRadioPlay}
              aria-label={isPlaying ? 'השהה רדיו HQ' : 'הפעל רדיו HQ'}
            >
              <div className="logo-halo" />
              <div className="neon-ring" />
              <img className="logo-img" src={aragonLogo} alt="Aragon" />
            </button>

            <AuroraCard balance={balance} />
          </div>
        </div>

        <div className="shop-scroll-wrap">
          <div className="shop-body">
            <section className="shop-hero-shell" aria-label="פרומו חנות">
              <div
                className={`shop-hero-viewport${heroDragging ? ' is-dragging' : ''}`}
                ref={heroViewportRef}
                onPointerDown={onHeroPointerDown}
              >
                <div
                  className={`shop-hero-track${heroDragging ? ' is-dragging' : ''}`}
                  style={{
                    transform: heroStep > 0
                      ? `translateX(${-(heroIndex * heroStep) + heroDragPx}px)`
                      : undefined,
                  }}
                >
                  {HERO_SLIDES.map((slide) => (
                    <ShopHeroPromoCard
                      key={slide.id}
                      title={slide.title}
                      subtitle={slide.subtitle}
                      img={slide.img}
                      icon={slide.icon}
                      visualScale={slide.visualScale}
                      gradientId={`shop-hero-promo-grad-${slide.id}`}
                      style={heroCardW > 0 ? { flex: `0 0 ${heroCardW}px`, width: heroCardW } : undefined}
                    />
                  ))}
                </div>
              </div>
              <div className="shop-hero-dots">
                {HERO_SLIDES.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    className={`shop-hero-dot ${index === heroIndex ? 'active' : ''}`}
                    aria-label={`שקף ${index + 1}`}
                    onClick={() => goToHero(index)}
                  />
                ))}
              </div>
            </section>

            <section className="cat-slider-wrap" aria-label="קטגוריות">
              <div className="cat-slider">
                {CATEGORIES.map((category) => {
                  const Icon = category.Icon
                  return (
                    <button
                      key={category.id}
                      type="button"
                      className={`cat-tile ${activeCategory === category.id ? 'active' : ''}`}
                      onClick={() => setActiveCategory(category.id)}
                    >
                      <span className="cat-tile-icon">
                        <Icon aria-hidden />
                      </span>
                      <span className="cat-tile-label">{category.label}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <div className="products-head">
              <h3>מוצרים</h3>
              <span>{filteredItems.length} פריטים</span>
            </div>

            <div className="shop-scroll">
              {items.length === 0 ? (
                <div className="shop-empty">טוען מוצרים מהקלאוד...</div>
              ) : filteredItems.length === 0 ? (
                <div className="shop-empty">אין מוצרים בקטגוריה הזו כרגע</div>
              ) : (
                filteredItems.map((item) => {
                  const bought = purchases[item.id]
                  return (
                    <div key={item.id} className={`item-card ${bought ? 'purchased' : ''}`}>
                      <div className="item-img">
                        {item.img ? <ShopProductImage src={item.img} alt={item.name} /> : item.icon}
                      </div>
                      <div className="item-info">
                        <div className="item-name">{item.name}</div>
                        <div className="item-meta">
                          <div className="item-price">
                            <AragonCoinIcon size={15} className="price-coin" />
                            <span className="price-num">{item.price}</span>
                          </div>
                          <button
                            className={`buy-btn ${bought ? 'bought' : ''}`}
                            type="button"
                            onClick={() => handleBuyClick(item)}
                          >
                            {bought ? 'נרכש' : 'רכישה'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {modal && (
          <div className="modal-overlay">
            {modal.type === 'confirm' && (
              <div className="modal-box">
                <div className="modal-icon">
                  {modal.item.img ? <img src={modal.item.img} alt={modal.item.name} /> : modal.item.icon}
                </div>
                <div className="modal-title">אישור רכישה</div>
                <div className="modal-product" style={{ color: '#fbbf24', fontSize: '13px', fontWeight: 'bold' }}>
                  {modal.item.name}
                </div>
                <div className="modal-price" style={{ color: '#a78bfa', fontSize: '11px', marginTop: '4px' }}>
                  🪙 {modal.item.price} מטבעות
                </div>
                <div className="modal-btns">
                  <button className="modal-btn cancel" type="button" onClick={closeModal}>
                    ביטול
                  </button>
                  <button className="modal-btn confirm" type="button" onClick={() => confirmPurchase(modal.item)}>
                    אישור ✓
                  </button>
                </div>
              </div>
            )}
            {modal.type === 'error' && (
              <div className="modal-box">
                <div className="modal-icon">❌</div>
                <div className="modal-title">יתרה לא מספיקה</div>
                <div className="modal-deficit" style={{ color: '#ff5555', fontSize: '12px' }}>
                  חסרים לך {modal.deficit} מטבעות 🪙
                </div>
                <button className="modal-btn close-btn" type="button" onClick={closeModal}>
                  אישור
                </button>
              </div>
            )}
            {modal.type === 'success' && (
              <div className="modal-box">
                <div className="modal-icon">🎉</div>
                <div className="modal-title">נרכש בהצלחה!</div>
                <div className="modal-success" style={{ color: '#00e676', fontSize: '12px' }}>
                  המוצר ממתין לשילוח במערכת 📦
                </div>
                <button className="modal-btn close-btn" type="button" onClick={closeModal}>
                  סגור
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
