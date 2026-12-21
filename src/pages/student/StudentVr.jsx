import React, { useEffect, useRef, useState } from 'react'
import aragonLogo from '../../assets/aragonlogo.png'
import { supabase } from '../../supabaseClient'
import { getLoggedUser } from '../../utils/authStorage'
import { AuroraCard } from '../../components/ui/aurora-card'
import { MorphingText } from '../../components/ui/liquid-text'
import { StudentTopFade } from '../../components/student/StudentTopFade'

const VR_TITLE_TEXTS = [
  'הדור הבא של המציאות',
  'אצלך בידיים',
  'VRAGON',
  'חווייה לימודית אחרת',
]

const VR_WORLDS = [
  {
    id: 'space',
    title: 'מסע לחלל',
    youtubeId: 'LAWUnFhSzHY',
    preview: 'https://i.ytimg.com/vi/LAWUnFhSzHY/sddefault.jpg',
  },
  {
    id: 'ocean',
    title: 'מתחת לים',
    youtubeId: 'gCjH2d6STUE',
    preview: 'https://i.ytimg.com/vi/gCjH2d6STUE/sddefault.jpg',
  },
  {
    id: 'safari',
    title: 'ספארי',
    youtubeId: '3oNSE9zKolY',
    preview: 'https://i.ytimg.com/vi/3oNSE9zKolY/sddefault.jpg',
  },
  {
    id: 'dinosaurs',
    title: 'עולם הדינוזאורים',
    youtubeId: 'bOOr2Fg3fiM',
    preview: 'https://i.ytimg.com/vi/bOOr2Fg3fiM/sddefault.jpg',
  },
]

function youtubeEmbedSrc(youtubeId) {
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    fs: '1',
    controls: '1',
  })
  return `https://www.youtube.com/embed/${youtubeId}?${params.toString()}`
}

function pauseHqRadio() {
  const globalAudio = document.getElementById('hq-cyber-radio')
  if (globalAudio && !globalAudio.paused) {
    globalAudio.pause()
  }
}

async function enterVrFullscreen(node) {
  if (!node) return
  try {
    if (node.requestFullscreen) await node.requestFullscreen()
    else if (node.webkitRequestFullscreen) node.webkitRequestFullscreen()
  } catch {
    // Overlay already covers the screen when native fullscreen is blocked.
  }

  try {
    await screen.orientation?.lock?.('landscape')
  } catch {
    // Orientation lock is unavailable on some browsers.
  }
}

function exitVrFullscreen() {
  try {
    screen.orientation?.unlock?.()
  } catch {
    // Ignore unlock failures.
  }

  const active = document.fullscreenElement || document.webkitFullscreenElement
  if (!active) return
  const exit = document.exitFullscreen || document.webkitExitFullscreen
  exit?.call(document)?.catch?.(() => {})
}

export default function StudentVr() {
  const playerRef = useRef(null)
  const [balance, setBalance] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [activeWorld, setActiveWorld] = useState(null)
  const [showVrHint, setShowVrHint] = useState(false)

  const loggedUser = getLoggedUser() || ''

  useEffect(() => {
    const fetchBalance = async () => {
      if (!loggedUser) return
      try {
        const { data, error } = await supabase
          .from('users')
          .select('coins')
          .eq('username', loggedUser)
          .single()
        if (data && !error) setBalance(data.coins || 0)
      } catch (err) {
        console.error('Error fetching VR page balance:', err)
      }
    }

    fetchBalance()
  }, [loggedUser])

  useEffect(() => {
    const globalAudio = document.getElementById('hq-cyber-radio')
    if (globalAudio) setIsPlaying(!globalAudio.paused)
  }, [])

  useEffect(() => {
    if (!activeWorld) return undefined

    pauseHqRadio()
    enterVrFullscreen(playerRef.current)
    setShowVrHint(true)
    const hintTimer = window.setTimeout(() => setShowVrHint(false), 4500)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeWorld()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(hintTimer)
      window.removeEventListener('keydown', onKeyDown)
      exitVrFullscreen()
    }
  }, [activeWorld])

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

  const openWorld = (world) => {
    pauseHqRadio()
    setActiveWorld(world)
  }

  const closeWorld = () => {
    exitVrFullscreen()
    setActiveWorld(null)
  }

  return (
    <div className="vr-main-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Exo+2:wght@300;400;500;600;700&display=swap');

        .vr-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; }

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

        .vr-scroll-wrap {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          padding-top: calc(72px + max(env(safe-area-inset-top, 0px), 10px));
          padding-bottom: 120px;
          position: relative;
          z-index: 5;
          scrollbar-width: none;
        }
        .vr-scroll-wrap::-webkit-scrollbar { display: none; }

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

        .neon-ring { position:absolute; inset:-7px; border-radius:50%; border:2px solid rgba(99,102,241,0.7); box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2),inset 0 0 12px rgba(124,58,237,0.3); animation:ringPulse 2.5s ease-in-out infinite; }
        @keyframes ringPulse { 0%,100%{box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2),inset 0 0 12px rgba(124,58,237,0.3);} 50%{box-shadow:0 0 14px 4px rgba(99,102,241,1),0 0 32px 10px rgba(124,58,237,0.7),0 0 52px 14px rgba(56,189,248,0.4),inset 0 0 24px rgba(124,58,237,0.6);} }
        .logo-halo { position:absolute; inset:-18px; border-radius:50%; background:radial-gradient(ellipse,rgba(99,102,241,0.35) 0%,rgba(124,58,237,0.2) 40%,transparent 70%); animation:haloPulse 2.5s ease-in-out infinite; z-index:1; }
        @keyframes haloPulse { 0%,100%{transform:scale(1);opacity:0.7;} 50%{transform:scale(1.15);opacity:1;} }
        .logo-img { width:56px; height:56px; border-radius:50%; position:relative; z-index:2; object-fit:cover; background:rgba(255,255,255,0.9); padding:3px; pointer-events:none; }

        .vr-body {
          position: relative;
          z-index: 10;
          padding: 42px 14px 12px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
        .vr-title-wrap {
          margin-top: 58px;
          margin-bottom: 40px;
          min-height: 92px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .vr-morph-title {
          height: 92px;
          direction: rtl;
          font-family: 'Exo 2', sans-serif;
          font-size: 29px;
          font-weight: 800;
          color: #fce7f3;
          text-shadow: 0 0 18px rgba(236, 72, 153, 0.45);
        }
        .vr-morph-title span {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 92px;
          padding: 0 6px;
        }

        .vr-grid {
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
          border: 1px solid rgba(244, 114, 182, 0.38);
          box-shadow:
            inset 0 0 0 0.5px rgba(255,255,255,0.06),
            0 10px 24px rgba(0, 0, 0, 0.28);
          backdrop-filter: blur(14px) saturate(1.25);
          -webkit-backdrop-filter: blur(14px) saturate(1.25);
          transition: border-color 0.25s, box-shadow 0.25s, transform 0.25s;
        }
        .item-card:hover {
          border-color: rgba(232, 121, 249, 0.6);
          box-shadow:
            inset 0 0 0 0.5px rgba(255,255,255,0.08),
            0 0 20px rgba(236, 72, 153, 0.22),
            0 12px 28px rgba(0, 0, 0, 0.34);
          transform: translateY(-1px);
        }

        .item-img {
          position: relative;
          z-index: 0;
          width: 100%;
          aspect-ratio: 1.05;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: #12061f;
        }
        .item-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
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
          border-top: 1px solid rgba(244, 114, 182, 0.22);
          backdrop-filter: blur(16px) saturate(1.35);
          -webkit-backdrop-filter: blur(16px) saturate(1.35);
        }
        .item-name {
          font-size: 16px;
          font-weight: 800;
          color: #f5f0ff;
          text-align: center;
          min-height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1.25;
        }
        .enter-btn {
          width: 100%;
          height: 42px;
          padding: 0 12px;
          border-radius: 12px;
          border: 1px solid rgba(251, 113, 133, 0.45);
          background: linear-gradient(135deg, #a855f7 0%, #ec4899 55%, #f97316 100%);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 8px 16px rgba(236, 72, 153, 0.28);
        }

        .vr-player {
          position: fixed;
          inset: 0;
          z-index: 400;
          background: #000;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .vr-player iframe {
          width: 100%;
          height: 100%;
          border: 0;
          background: #000;
        }
        .vr-player-close {
          position: absolute;
          top: max(12px, env(safe-area-inset-top));
          left: max(12px, env(safe-area-inset-left));
          z-index: 2;
          border: 1px solid rgba(255,255,255,0.28);
          background: rgba(8, 4, 18, 0.72);
          color: #fff;
          border-radius: 999px;
          padding: 8px 14px;
          font-family: 'Exo 2', sans-serif;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          backdrop-filter: blur(8px);
        }
        .vr-player-hint {
          position: absolute;
          bottom: max(16px, env(safe-area-inset-bottom));
          left: 50%;
          transform: translateX(-50%);
          z-index: 2;
          direction: rtl;
          background: rgba(8, 4, 18, 0.7);
          color: #fce7f3;
          border: 1px solid rgba(244, 114, 182, 0.35);
          border-radius: 999px;
          padding: 8px 14px;
          font-family: 'Exo 2', sans-serif;
          font-size: 12px;
          font-weight: 700;
          pointer-events: none;
        }
      `}</style>

      <div className="app" id="vrApp">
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

        <div className="vr-scroll-wrap">
          <div className="vr-body">
            <div className="vr-title-wrap">
              <h1 className="sr-only">ברוכים הבאים למתחם מציאות מדומה של אראגון</h1>
              <MorphingText texts={VR_TITLE_TEXTS} className="vr-morph-title" />
            </div>

            <div className="vr-grid">
              {VR_WORLDS.map((world) => (
                <div key={world.id} className="item-card">
                  <div className="item-img">
                    <img src={world.preview} alt={world.title} />
                  </div>
                  <div className="item-info">
                    <div className="item-name">{world.title}</div>
                    <button
                      className="enter-btn"
                      type="button"
                      onClick={() => openWorld(world)}
                    >
                      כנס לסביבה
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {activeWorld && (
        <div className="vr-player" ref={playerRef} role="dialog" aria-modal="true" aria-label={activeWorld.title}>
          <button
            type="button"
            className="vr-player-close"
            onClick={closeWorld}
          >
            יציאה
          </button>
          <iframe
            src={youtubeEmbedSrc(activeWorld.youtubeId)}
            title={activeWorld.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          {showVrHint && (
            <div className="vr-player-hint">סובבו לרוחב והכניסו את הטלפון למשקפת</div>
          )}
        </div>
      )}
    </div>
  )
}
