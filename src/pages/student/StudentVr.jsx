import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import aragonLogo from '../../assets/aragonlogo.png'
import { supabase } from '../../supabaseClient'
import { getLoggedUser } from '../../utils/authStorage'
import {
  campusReturnUrl,
  claimStudentWorld,
  deleteStudentWorld,
  filterWorldTitle,
  isClaimCode,
  listStudentWorlds,
  normalizeClaimCode,
  openStudentWorldPlay,
  renameStudentWorld,
  studentWorldViewUrl,
} from '../../utils/studentWorlds'
import { AuroraCard } from '../../components/ui/aurora-card'
import { MorphingText } from '../../components/ui/liquid-text'
import { StudentTopFade } from '../../components/student/StudentTopFade'
const Vr360Player = lazy(() => import('../../components/student/Vr360Player'))
import { VR360_TOURS, vr360ThumbUrl } from '../../data/vr360Tours'
import {
  hasSeenVr360Safety,
  lockVrLandscape,
  markVr360SafetySeen,
  requestVr360MotionPermission,
  unlockVrOrientation,
} from '../../utils/vr360Orientation'
import { youtubePlayerSrc } from '../../utils/vrYoutubeEmbed'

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

function pauseHqRadio() {
  const globalAudio = document.getElementById('hq-cyber-radio')
  if (globalAudio && !globalAudio.paused) {
    globalAudio.pause()
  }
}

async function enterVrFullscreen(node) {
  await lockVrLandscape()
  if (!node) return
  try {
    if (node.requestFullscreen) await node.requestFullscreen()
    else if (node.webkitRequestFullscreen) node.webkitRequestFullscreen()
  } catch {
    // Overlay already covers the screen when native fullscreen is blocked.
  }
  await lockVrLandscape()
}

function exitVrFullscreen() {
  unlockVrOrientation()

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
  const [popupTour, setPopupTour] = useState(null)
  const [pendingTour, setPendingTour] = useState(null)
  const [activeTour, setActiveTour] = useState(null)
  const [gyroGranted, setGyroGranted] = useState(true)
  const [showSafety, setShowSafety] = useState(false)
  const [enteringTour, setEnteringTour] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [myWorlds, setMyWorlds] = useState([])
  const [worldsLoading, setWorldsLoading] = useState(true)
  const [worldsError, setWorldsError] = useState('')
  const [popupWorld, setPopupWorld] = useState(null)
  const [pendingWorld, setPendingWorld] = useState(null)
  const [enteringWorld, setEnteringWorld] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [worldActionError, setWorldActionError] = useState('')
  const [confirmDeleteWorld, setConfirmDeleteWorld] = useState(null)
  const [showClaimPopup, setShowClaimPopup] = useState(false)
  const [claimCodeInput, setClaimCodeInput] = useState('')
  const [claimBusy, setClaimBusy] = useState(false)
  const [claimError, setClaimError] = useState('')
  const [limitWorlds, setLimitWorlds] = useState(null)
  const [pendingClaimCode, setPendingClaimCode] = useState('')
  const claimedFromUrl = useRef('')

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

  const openTourPopup = (tour) => {
    setPopupTour(tour)
  }

  const closeTourPopup = () => {
    if (enteringTour) return
    setPopupTour(null)
  }

  const startTourPlayback = (tour) => {
    pauseHqRadio()
    setShowSafety(false)
    setPendingTour(null)
    setActiveTour(tour)
  }

  const enterHeadset = async () => {
    if (!popupTour || enteringTour) return
    setEnteringTour(true)
    const permission = await requestVr360MotionPermission()
    setGyroGranted(permission.granted)
    await lockVrLandscape()
    const tour = popupTour
    setPopupTour(null)
    setEnteringTour(false)

    if (!hasSeenVr360Safety()) {
      setPendingTour(tour)
      setShowSafety(true)
      return
    }

    startTourPlayback(tour)
  }

  const refreshMyWorlds = async () => {
    setWorldsLoading(true)
    setWorldsError('')
    const result = await listStudentWorlds()
    if (!result?.ok) {
      setMyWorlds([])
      setWorldsError(result?.message || 'לא הצלחנו לטעון את העולמות.')
      setWorldsLoading(false)
      return []
    }
    const worlds = Array.isArray(result.worlds) ? result.worlds.slice(0, 3) : []
    setMyWorlds(worlds)
    setWorldsLoading(false)
    return worlds
  }

  const applyClaimResult = async (result, code) => {
    if (result?.ok) {
      setShowClaimPopup(false)
      setLimitWorlds(null)
      setPendingClaimCode('')
      setClaimError('')
      setClaimCodeInput('')
      await refreshMyWorlds()
      return true
    }

    if (result?.error === 'limit') {
      setPendingClaimCode(code)
      setLimitWorlds(Array.isArray(result.worlds) ? result.worlds : myWorlds)
      setShowClaimPopup(false)
      setClaimError('')
      return false
    }

    setClaimError(result?.message || 'הקוד שגוי או שפג תוקפו.')
    return false
  }

  const submitClaimCode = async (rawCode) => {
    const code = normalizeClaimCode(rawCode)
    if (!isClaimCode(code) || claimBusy) {
      setClaimError('הקוד צריך להיות בן 6 תווים.')
      return
    }
    setClaimBusy(true)
    setClaimError('')
    const result = await claimStudentWorld(code)
    setClaimBusy(false)
    await applyClaimResult(result, code)
  }

  const openWorldView = async (world) => {
    if (!world?.id) return
    setWorldActionError('')
    const result = await openStudentWorldPlay(world.id)
    if (!result?.ok || !result.play || !result.workId) {
      setWorldActionError(result?.message || 'לא הצלחנו לפתוח את העולם.')
      setPopupWorld(world)
      return
    }
    pauseHqRadio()
    window.location.assign(studentWorldViewUrl({
      workId: result.workId,
      playToken: result.play,
      returnUrl: campusReturnUrl(),
    }))
  }

  const openMyWorldPopup = (world) => {
    setPopupWorld(world)
    setRenameValue(world.title || '')
    setWorldActionError('')
    setConfirmDeleteWorld(null)
  }

  const closeMyWorldPopup = () => {
    if (enteringWorld) return
    setPopupWorld(null)
    setWorldActionError('')
    setConfirmDeleteWorld(null)
  }

  const enterWorldHeadset = async () => {
    if (!popupWorld || enteringWorld) return
    setEnteringWorld(true)
    const permission = await requestVr360MotionPermission()
    setGyroGranted(permission.granted)
    await lockVrLandscape()
    const world = popupWorld
    setPopupWorld(null)
    setEnteringWorld(false)

    if (!hasSeenVr360Safety()) {
      setPendingWorld(world)
      setShowSafety(true)
      return
    }

    await openWorldView(world)
  }

  const saveWorldRename = async () => {
    if (!popupWorld) return
    const filtered = filterWorldTitle(renameValue)
    if (!filtered.ok) {
      setWorldActionError(filtered.message)
      return
    }
    const result = await renameStudentWorld(popupWorld.id, filtered.title)
    if (!result?.ok) {
      setWorldActionError(result?.message || 'השם לא תקין.')
      return
    }
    const nextWorld = result.world || { ...popupWorld, title: filtered.title }
    setPopupWorld(nextWorld)
    setRenameValue(nextWorld.title || filtered.title)
    setWorldActionError('')
    await refreshMyWorlds()
  }

  const deleteWorldNow = async (world, { retryClaim = false } = {}) => {
    if (!world?.id) return
    const result = await deleteStudentWorld(world.id)
    if (!result?.ok) {
      const message = result?.message || 'לא הצלחנו למחוק את העולם.'
      if (retryClaim) setClaimError(message)
      else setWorldActionError(message)
      return
    }
    setConfirmDeleteWorld(null)
    setPopupWorld(null)
    const worlds = await refreshMyWorlds()
    if (retryClaim && pendingClaimCode && worlds.length < 3) {
      setLimitWorlds(null)
      await submitClaimCode(pendingClaimCode)
    } else if (retryClaim) {
      setLimitWorlds(worlds)
    }
  }

  const confirmSafety = async () => {
    markVr360SafetySeen()
    await lockVrLandscape()
    if (pendingWorld) {
      const world = pendingWorld
      setPendingWorld(null)
      setShowSafety(false)
      await openWorldView(world)
      return
    }
    if (pendingTour) startTourPlayback(pendingTour)
    else setShowSafety(false)
  }

  const closeTourPlayer = () => {
    unlockVrOrientation()
    setActiveTour(null)
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const result = await listStudentWorlds()
      if (cancelled) return
      if (!result?.ok) {
        setMyWorlds([])
        setWorldsError(result?.message || 'לא הצלחנו לטעון את העולמות.')
        setWorldsLoading(false)
        return
      }
      setMyWorlds(Array.isArray(result.worlds) ? result.worlds.slice(0, 3) : [])
      setWorldsError('')
      setWorldsLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const code = normalizeClaimCode(searchParams.get('claim') || '')
    if (!isClaimCode(code) || claimedFromUrl.current === code) return undefined
    claimedFromUrl.current = code
    ;(async () => {
      setClaimCodeInput(code)
      const result = await claimStudentWorld(code)
      if (result?.ok) {
        setShowClaimPopup(false)
        setLimitWorlds(null)
        setPendingClaimCode('')
        setClaimError('')
        setClaimCodeInput('')
        const listed = await listStudentWorlds()
        if (listed?.ok) setMyWorlds(Array.isArray(listed.worlds) ? listed.worlds.slice(0, 3) : [])
      } else if (result?.error === 'limit') {
        setPendingClaimCode(code)
        setLimitWorlds(Array.isArray(result.worlds) ? result.worlds : [])
        setShowClaimPopup(false)
        setClaimError('')
      } else {
        setShowClaimPopup(true)
        setClaimError(result?.message || 'הקוד שגוי או שפג תוקפו.')
      }
      const next = new URLSearchParams(searchParams)
      next.delete('claim')
      setSearchParams(next, { replace: true })
    })()
    return undefined
  }, [searchParams, setSearchParams])

  return (
    <div className="vr-main-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Exo+2:wght@300;400;500;600;700&display=swap');

        .vr-main-container {
          --vr-safe-top: env(safe-area-inset-top, 0px);
          --vr-safe-bottom: env(safe-area-inset-bottom, 0px);
          --vr-safe-left: env(safe-area-inset-left, 0px);
          --vr-safe-right: env(safe-area-inset-right, 0px);
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: #050a14;
          width: 100%;
        }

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
          min-height: min(700px, 100dvh);
          height: 100vh;
          height: 100dvh;
          max-height: 100dvh;
          padding-bottom: calc(96px + max(var(--vr-safe-bottom), 12px));
          box-shadow: 0 20px 50px rgba(0,0,0,0.8);
        }

        .vr-scroll-wrap {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          padding-top: calc(96px + max(var(--vr-safe-top), 8px));
          padding-bottom: 20px;
          padding-left: max(var(--vr-safe-left), 0px);
          padding-right: max(var(--vr-safe-right), 0px);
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
          padding: max(var(--vr-safe-top), 10px) max(16px, var(--vr-safe-right)) 12px max(16px, var(--vr-safe-left));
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
          padding: 10px 14px 12px;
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
          margin-top: 6px;
          margin-bottom: 12px;
          min-height: 72px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .vr-morph-title {
          height: 72px;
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
          min-height: 72px;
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
          aspect-ratio: 1.38;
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
          min-height: 46px;
          height: 46px;
          padding: 0 12px;
          border-radius: 12px;
          border: 1px solid rgba(251, 113, 133, 0.45);
          background: linear-gradient(135deg, #a855f7 0%, #ec4899 55%, #f97316 100%);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 8px 16px rgba(236, 72, 153, 0.28);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .item-tag {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 24px;
          padding: 3px 8px;
          border-radius: 999px;
          background: rgba(15, 8, 32, 0.72);
          border: 1px solid rgba(244, 114, 182, 0.35);
          color: #fce7f3;
          font-size: 11px;
          font-weight: 800;
          line-height: 1.2;
          text-align: center;
        }
        .item-tag-360 {
          border-color: rgba(56, 189, 248, 0.45);
          color: #e0f2fe;
        }
        .vr-section-title {
          margin: 10px 0 0;
          direction: rtl;
          text-align: center;
          font-family: 'Exo 2', sans-serif;
          font-size: 22px;
          font-weight: 800;
          color: #fce7f3;
        }
        .item-card-btn {
          display: flex;
          flex-direction: column;
          width: 100%;
          padding: 0;
          border: 0;
          background: transparent;
          color: inherit;
          cursor: pointer;
          text-align: inherit;
        }
        .my-worlds-empty,
        .my-worlds-status {
          direction: rtl;
          border-radius: 20px;
          background: rgba(12, 6, 32, 0.42);
          border: 1px solid rgba(244, 114, 182, 0.38);
          padding: 16px 14px;
          color: #f5f0ff;
          font-family: 'Exo 2', sans-serif;
          text-align: center;
        }
        .my-worlds-empty p,
        .my-worlds-status p {
          margin: 0;
          font-size: 15px;
          line-height: 1.55;
        }
        .my-worlds-actions {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .my-worlds-add {
          width: 100%;
          min-height: 48px;
          border-radius: 14px;
          border: 1px solid rgba(56, 189, 248, 0.45);
          background: rgba(8, 20, 40, 0.72);
          color: #e0f2fe;
          font-family: 'Exo 2', sans-serif;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
        }
        .my-world-thumb-fallback {
          width: 100%;
          height: 100%;
          background:
            radial-gradient(circle at 30% 20%, rgba(236, 72, 153, 0.45), transparent 42%),
            radial-gradient(circle at 80% 80%, rgba(56, 189, 248, 0.35), transparent 46%),
            #12061f;
        }
        .vr-popup-field {
          width: 100%;
          min-height: 46px;
          margin: 12px 0 10px;
          border-radius: 12px;
          border: 1px solid rgba(244, 114, 182, 0.35);
          background: rgba(255,255,255,0.06);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 16px;
          padding: 0 12px;
          direction: rtl;
        }
        .vr-popup-error {
          margin: 0 0 10px;
          color: #fda4af;
          font-size: 14px;
          font-weight: 700;
        }
        .vr-popup-danger {
          width: 100%;
          min-height: 48px;
          margin-top: 10px;
          border-radius: 14px;
          border: 1px solid rgba(251, 113, 133, 0.55);
          background: rgba(127, 29, 29, 0.45);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
        }
        .limit-world-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 8px;
        }
        .limit-world-row span {
          font-weight: 800;
        }
        .limit-world-row button {
          min-height: 40px;
          border-radius: 12px;
          border: 1px solid rgba(251, 113, 133, 0.55);
          background: rgba(127, 29, 29, 0.45);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-weight: 800;
          padding: 0 12px;
          cursor: pointer;
        }
        .vr-credits {
          direction: rtl;
          color: rgba(245, 240, 255, 0.72);
          font-family: 'Exo 2', sans-serif;
          font-size: 11px;
          line-height: 1.55;
          padding: 4px 4px 8px;
        }
        .vr-credits a { color: #f9a8d4; }
        .vr-popup-backdrop {
          position: fixed;
          inset: 0;
          z-index: 450;
          background: rgba(5, 1, 15, 0.72);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: max(18px, var(--vr-safe-top)) max(18px, var(--vr-safe-right)) max(18px, var(--vr-safe-bottom)) max(18px, var(--vr-safe-left));
        }
        .vr-popup {
          width: min(360px, 100%);
          max-height: min(86dvh, 640px);
          overflow: auto;
          direction: rtl;
          background: #12061f;
          border: 1px solid rgba(244, 114, 182, 0.4);
          border-radius: 22px;
          padding: 18px 16px 16px;
          color: #f5f0ff;
          font-family: 'Exo 2', sans-serif;
          box-shadow: 0 18px 40px rgba(0,0,0,0.45);
        }
        .vr-popup h2 {
          margin: 0 0 10px;
          font-size: 22px;
          line-height: 1.3;
          text-align: center;
        }
        .vr-popup p {
          margin: 0 0 14px;
          font-size: 16px;
          line-height: 1.55;
        }
        .vr-popup-enter {
          width: 100%;
          min-height: 56px;
          border: 0;
          border-radius: 16px;
          background: linear-gradient(135deg, #a855f7 0%, #ec4899 55%, #f97316 100%);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 20px;
          font-weight: 800;
          cursor: pointer;
        }
        .vr-popup-close {
          width: 100%;
          min-height: 48px;
          margin-top: 10px;
          border-radius: 14px;
          border: 1px solid rgba(255,255,255,0.22);
          background: rgba(255,255,255,0.06);
          color: #fff;
          font-family: 'Exo 2', sans-serif;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
        }
        .vr-popup-credit {
          margin-top: 12px;
          font-size: 11px;
          line-height: 1.5;
          color: rgba(245, 240, 255, 0.7);
        }
        .vr-popup-credit a { color: #f9a8d4; }
        .vr-safety {
          position: fixed;
          inset: 0;
          z-index: 480;
          background: rgba(5, 1, 15, 0.92);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: max(18px, var(--vr-safe-top)) max(18px, var(--vr-safe-right)) max(18px, var(--vr-safe-bottom)) max(18px, var(--vr-safe-left));
        }
        .vr-safety-card {
          width: min(360px, 100%);
          direction: rtl;
          background: #12061f;
          border: 1px solid rgba(244, 114, 182, 0.4);
          border-radius: 22px;
          padding: 20px 16px 16px;
          color: #f5f0ff;
          font-family: 'Exo 2', sans-serif;
        }
        .vr-safety-card h2 {
          margin: 0 0 12px;
          text-align: center;
          font-size: 22px;
        }
        .vr-safety-card ul {
          margin: 0 0 14px;
          padding: 0 18px 0 0;
          font-size: 16px;
          line-height: 1.7;
        }
        .vr-safety-rotate {
          margin: 0 0 14px;
          font-size: 17px;
          font-weight: 800;
          text-align: center;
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
          top: max(12px, var(--vr-safe-top));
          left: max(12px, var(--vr-safe-left));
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
        @media (orientation: landscape) and (max-height: 540px) {
          .vr-scroll-wrap {
            padding-top: calc(84px + max(var(--vr-safe-top), 6px));
            padding-bottom: 16px;
          }
          .top-banner {
            padding-top: max(var(--vr-safe-top), 8px);
            padding-bottom: 8px;
          }
          .vr-title-wrap {
            margin-top: 0;
            margin-bottom: 8px;
            min-height: 56px;
          }
          .vr-morph-title,
          .vr-morph-title span {
            height: 56px;
            min-height: 56px;
            font-size: 24px;
          }
          .vr-grid {
            gap: 8px;
          }
          .item-img {
            aspect-ratio: 1.7;
          }
          .item-info {
            padding: 8px;
            gap: 6px;
          }
          .item-name {
            min-height: 28px;
            font-size: 14px;
          }
          .enter-btn {
            min-height: 40px;
            height: 40px;
            font-size: 14px;
          }
        }
        @media (orientation: landscape) and (max-height: 540px) and (min-width: 700px) {
          html.native-app .vr-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        .vr-player-hint {
          position: absolute;
          bottom: max(16px, var(--vr-safe-bottom));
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
                    <div className="item-tag">תמונה קבועה</div>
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

            <h2 className="vr-section-title">העולמות שלי</h2>
            {worldsLoading ? (
              <div className="my-worlds-status">
                <p>טוען את העולמות שלכם…</p>
              </div>
            ) : worldsError ? (
              <div className="my-worlds-status">
                <p>{worldsError}</p>
              </div>
            ) : myWorlds.length === 0 ? (
              <div className="my-worlds-empty">
                <p>עדיין אין לכם עולמות שמורים. במחשב בונים עולם, שולחים אותו למשקפת, ואז מזינים כאן את הקוד או סורקים את ה־QR.</p>
              </div>
            ) : (
              <div className="vr-grid">
                {myWorlds.map((world) => (
                  <div key={world.id} className="item-card">
                    <button
                      type="button"
                      className="item-card-btn"
                      onClick={() => openMyWorldPopup(world)}
                    >
                      <div className="item-img">
                        {world.thumbnail ? (
                          <img src={world.thumbnail} alt={world.title} />
                        ) : (
                          <div className="my-world-thumb-fallback" aria-hidden="true" />
                        )}
                      </div>
                      <div className="item-info">
                        <div className="item-name">{world.title}</div>
                        <div className="item-tag item-tag-360">360° ↻ זזים עם הראש</div>
                        <span className="enter-btn">לפרטים</span>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="my-worlds-actions">
              <button
                type="button"
                className="my-worlds-add"
                onClick={() => {
                  setShowClaimPopup(true)
                  setClaimError('')
                }}
              >
                הוסף עולם בקוד
              </button>
            </div>

            <h2 className="vr-section-title">סיורי 360° לימודיים</h2>
            <div className="vr-grid">
              {VR360_TOURS.map((tour) => (
                <div key={tour.id} className="item-card">
                  <button
                    type="button"
                    className="item-card-btn"
                    onClick={() => openTourPopup(tour)}
                  >
                    <div className="item-img">
                      <img src={vr360ThumbUrl(tour.guid)} alt={tour.title} />
                    </div>
                    <div className="item-info">
                      <div className="item-name">{tour.title}</div>
                      <div className="item-tag item-tag-360">360° ↻ זזים עם הראש</div>
                      <span className="enter-btn">לפרטים</span>
                    </div>
                  </button>
                </div>
              ))}
            </div>

            <div className="vr-credits">
              קרדיטים: סרטוני החלל והקרחונים — NASA Goddard / NASA SVS / NASA-ESA-STScI.
              אין בכך אישור של NASA למוצר זה.
              הכוכבים זזים — ESA/Gaia תחת{' '}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/igo/" target="_blank" rel="noreferrer">CC BY-SA 3.0 IGO</a>.
              ליקוי חמה — Alejandro Sanchez,{' '}
              <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY</a>.
              תא צמח — Plant Energy Biology,{' '}
              <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>.
              שאר הסרטונים מ־Wikimedia Commons תחת{' '}
              <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY</a>
              {' / '}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA</a>
              {' '}כמצוין במקור.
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
            src={youtubePlayerSrc(activeWorld.youtubeId)}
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

      {popupWorld && (
        <div className="vr-popup-backdrop" onClick={closeMyWorldPopup}>
          <div
            className="vr-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vr-my-world-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="vr-my-world-title">{popupWorld.title}</h2>
            <p>זה העולם שבנית!</p>
            {worldActionError && <p className="vr-popup-error">{worldActionError}</p>}
            <button
              type="button"
              className="vr-popup-enter"
              onClick={enterWorldHeadset}
              disabled={enteringWorld}
            >
              כניסה למשקפת
            </button>
            <input
              className="vr-popup-field"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              maxLength={40}
              aria-label="שם העולם"
            />
            <button type="button" className="vr-popup-close" onClick={saveWorldRename}>
              שמירת שם
            </button>
            {confirmDeleteWorld?.id === popupWorld.id ? (
              <>
                <p>למחוק את העולם הזה? אי אפשר לשחזר אותו.</p>
                <button
                  type="button"
                  className="vr-popup-danger"
                  onClick={() => deleteWorldNow(popupWorld)}
                >
                  כן, למחוק
                </button>
                <button
                  type="button"
                  className="vr-popup-close"
                  onClick={() => setConfirmDeleteWorld(null)}
                >
                  ביטול
                </button>
              </>
            ) : (
              <button
                type="button"
                className="vr-popup-danger"
                onClick={() => setConfirmDeleteWorld(popupWorld)}
              >
                מחיקה
              </button>
            )}
            <button type="button" className="vr-popup-close" onClick={closeMyWorldPopup}>
              סגירה
            </button>
          </div>
        </div>
      )}

      {showClaimPopup && (
        <div className="vr-popup-backdrop" onClick={() => !claimBusy && setShowClaimPopup(false)}>
          <div
            className="vr-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vr-claim-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="vr-claim-title">הוסף עולם בקוד</h2>
            <p>רשמו את הקוד בן 6 התווים שקיבלתם במחשב.</p>
            <input
              className="vr-popup-field"
              value={claimCodeInput}
              onChange={(event) => setClaimCodeInput(normalizeClaimCode(event.target.value))}
              maxLength={6}
              autoCapitalize="characters"
              aria-label="קוד העולם"
            />
            {claimError && <p className="vr-popup-error">{claimError}</p>}
            <button
              type="button"
              className="vr-popup-enter"
              onClick={() => submitClaimCode(claimCodeInput)}
              disabled={claimBusy}
            >
              הוספה
            </button>
            <button
              type="button"
              className="vr-popup-close"
              onClick={() => setShowClaimPopup(false)}
              disabled={claimBusy}
            >
              סגירה
            </button>
          </div>
        </div>
      )}

      {limitWorlds && (
        <div className="vr-popup-backdrop" onClick={() => setLimitWorlds(null)}>
          <div
            className="vr-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vr-limit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="vr-limit-title">יש לך 3 עולמות שמורים</h2>
            <p>בחרו עולם למחיקה, ואז נוסיף את העולם החדש.</p>
            {claimError && <p className="vr-popup-error">{claimError}</p>}
            {limitWorlds.map((world) => (
              <div key={world.id} className="limit-world-row">
                <span>{world.title}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmDeleteWorld?.id === world.id) {
                      deleteWorldNow(world, { retryClaim: true })
                    } else {
                      setConfirmDeleteWorld(world)
                    }
                  }}
                >
                  {confirmDeleteWorld?.id === world.id ? 'כן, למחוק' : 'מחיקה'}
                </button>
              </div>
            ))}
            {confirmDeleteWorld && limitWorlds.some((world) => world.id === confirmDeleteWorld.id) && (
              <p>למחוק את העולם הזה? אי אפשר לשחזר אותו.</p>
            )}
            <button type="button" className="vr-popup-close" onClick={() => setLimitWorlds(null)}>
              סגירה
            </button>
          </div>
        </div>
      )}

      {popupTour && (
        <div className="vr-popup-backdrop" onClick={closeTourPopup}>
          <div
            className="vr-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vr-tour-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="vr-tour-title">{popupTour.title}</h2>
            <p>{popupTour.blurb}</p>
            <button
              type="button"
              className="vr-popup-enter"
              onClick={enterHeadset}
              disabled={enteringTour}
            >
              כניסה למשקפת
            </button>
            <button type="button" className="vr-popup-close" onClick={closeTourPopup}>
              סגירה
            </button>
            <div className="vr-popup-credit">
              {popupTour.credit.text}
              {popupTour.credit.license && (
                <>
                  {' · '}
                  <a href={popupTour.credit.license.href} target="_blank" rel="noreferrer">
                    {popupTour.credit.license.label}
                  </a>
                </>
              )}
              {popupTour.credit.sourceHref && (
                <>
                  {' · '}
                  <a href={popupTour.credit.sourceHref} target="_blank" rel="noreferrer">
                    מקור
                  </a>
                </>
              )}
              {popupTour.credit.note ? ` · ${popupTour.credit.note}` : ''}
            </div>
          </div>
        </div>
      )}

      {showSafety && (
        <div className="vr-safety">
          <div className="vr-safety-card" role="dialog" aria-modal="true" aria-labelledby="vr-safety-title">
            <h2 id="vr-safety-title">לפני שנכנסים למשקפת</h2>
            <ul>
              <li>שבו על כיסא.</li>
              <li>מבוגר נמצא לידכם.</li>
              <li>צופים 5–10 דקות.</li>
              <li>אם מסוחררים — עוצרים מיד.</li>
            </ul>
            <p className="vr-safety-rotate">סובבו את הטלפון לרוחב והכניסו אותו למשקפת</p>
            <button type="button" className="vr-popup-enter" onClick={confirmSafety}>
              הבנתי, ממשיכים
            </button>
          </div>
        </div>
      )}

      {activeTour && (
        <Suspense
          fallback={(
            <div
              className="vr-player"
              role="status"
              aria-live="polite"
              style={{
                flexDirection: 'column',
                gap: 12,
                color: '#fce7f3',
                fontFamily: "'Exo 2', sans-serif",
                fontWeight: 800,
                fontSize: 20,
                background: '#12061f',
              }}
            >
              טוען…
            </div>
          )}
        >
          <Vr360Player
            tour={activeTour}
            gyroGranted={gyroGranted}
            onExit={closeTourPlayer}
          />
        </Suspense>
      )}
    </div>
  )
}
