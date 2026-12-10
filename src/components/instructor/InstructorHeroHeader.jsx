import React, { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, UserCircle } from 'lucide-react';
import aragonLogo from '../../assets/aragonlogo.png';
import { useInstructorRadio } from '../../hooks/useInstructorRadio';
import { InstructorUpdatesSheet } from './InstructorUpdatesPanel';

export const INSTRUCTOR_HERO_STYLES = `
  .ins-sticky-header {
    --ins-safe-top: max(env(safe-area-inset-top, 0px), 10px);
    --ins-logo-size: 96px;
    --ins-logo-top: calc(var(--ins-safe-top) + 14px);
    --ins-logo-center: calc(var(--ins-logo-top) + var(--ins-logo-size) / 2);
    --ins-header-height: calc(var(--ins-logo-top) + var(--ins-logo-size));

    position: sticky;
    top: 0;
    z-index: 30;
    flex-shrink: 0;
    width: 100%;
    height: var(--ins-header-height);
    pointer-events: none;
  }

  .ins-header-top-bg {
    position: absolute;
    inset: 0 0 auto 0;
    height: var(--ins-logo-center);
    background: #060610;
    overflow: hidden;
    border-radius: 36px 36px 0 0;
    pointer-events: auto;
  }

  .ins-header-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(80,60,255,.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(80,60,255,.05) 1px, transparent 1px);
    background-size: 28px 28px;
  }

  .ins-header-scanline {
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 3px,
      rgba(60,80,255,.015) 3px,
      rgba(60,80,255,.015) 4px
    );
  }

  .ins-header-glow-l,
  .ins-header-glow-r {
    position: absolute;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    top: 50%;
    transform: translateY(-50%);
  }

  .ins-header-glow-l {
    left: -36px;
    background: radial-gradient(circle, rgba(60,40,220,.25) 0%, transparent 70%);
  }

  .ins-header-glow-r {
    right: -36px;
    background: radial-gradient(circle, rgba(40,80,255,.2) 0%, transparent 70%);
  }

  .ins-header-line {
    position: absolute;
    top: var(--ins-logo-center);
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, #4060ff, #9040ff, #4060ff, transparent);
    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(50% - 58px), transparent calc(50% - 34px), transparent calc(50% + 34px), #000 calc(50% + 58px), #000 100%);
    mask-image: linear-gradient(90deg, #000 0%, #000 calc(50% - 58px), transparent calc(50% - 34px), transparent calc(50% + 34px), #000 calc(50% + 58px), #000 100%);
    z-index: 8;
    pointer-events: none;
  }

  .ins-logo-stage {
    position: absolute;
    top: var(--ins-logo-top);
    left: 50%;
    transform: translateX(-50%);
    width: var(--ins-logo-size);
    height: var(--ins-logo-size);
    z-index: 9;
    pointer-events: none;
  }

  .ins-logo-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .ins-logo-flame {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 90px;
    height: 90px;
    border-radius: 50%;
    z-index: 1;
    pointer-events: none;
    filter: blur(6px);
    background: conic-gradient(from 0deg, #1d4ed8, #3b82f6, #6366f1, #7c3aed, #6d28d9, #2563eb, #1d4ed8);
    -webkit-mask-image: radial-gradient(circle, transparent 30%, rgba(0,0,0,0.9) 46%, rgba(0,0,0,0.18) 60%, transparent 74%);
    mask-image: radial-gradient(circle, transparent 30%, rgba(0,0,0,0.9) 46%, rgba(0,0,0,0.18) 60%, transparent 74%);
    animation: insFlameSpin 26s linear infinite;
  }

  .ins-logo-flame-b {
    width: 90px;
    height: 90px;
    opacity: 0.55;
    background: conic-gradient(from 150deg, #60a5fa, #818cf8, #5b21b6, #2563eb, #60a5fa);
    -webkit-mask-image: radial-gradient(circle, transparent 28%, rgba(0,0,0,0.4) 48%, transparent 70%);
    mask-image: radial-gradient(circle, transparent 28%, rgba(0,0,0,0.4) 48%, transparent 70%);
    animation: insFlameSpin 36s linear infinite reverse, insHueShift 18s ease-in-out infinite alternate;
  }

  .ins-logo-img {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    position: relative;
    z-index: 5;
    object-fit: cover;
    background: rgba(255,255,255,.9);
    padding: 2px;
    box-shadow: none;
  }

  .ins-page-label {
    position: absolute;
    top: calc(var(--ins-logo-center) + 12px);
    right: 16px;
    left: 16px;
    text-align: right;
    direction: rtl;
    font-family: 'Heebo', sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.4px;
    line-height: 1.3;
    z-index: 7;
    pointer-events: none;
    background: linear-gradient(135deg, #7dd3fc 0%, #38bdf8 48%, #60a5fa 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    -webkit-text-fill-color: transparent;
  }

  .ins-radio-capsule {
    position: absolute;
    top: calc(var(--ins-safe-top) + 8px);
    left: 14px;
    z-index: 12;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 7px;
    width: auto;
    height: 40px;
    padding: 0 12px 0 10px;
    box-sizing: border-box;
    background: linear-gradient(#080814, #080814) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
    border: 1px solid transparent;
    border-radius: 20px;
    cursor: pointer;
    pointer-events: auto;
    user-select: none;
    box-shadow: 0 0 10px rgba(0, 212, 255, 0.18);
    transition: box-shadow 0.2s ease, transform 0.2s ease;
    direction: ltr;
  }

  .ins-radio-capsule:hover {
    box-shadow: 0 0 14px rgba(0, 212, 255, 0.32);
    transform: scale(1.02);
  }

  .ins-radio-play-btn {
    width: 14px;
    height: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: none;
    border: none;
    box-shadow: none;
  }

  .ins-radio-capsule-text {
    font-family: 'Rubik', sans-serif;
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    display: flex;
    align-items: center;
    background: linear-gradient(135deg, #38bdf8 0%, #60a5fa 55%, #8b5cf6 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    -webkit-text-fill-color: transparent;
  }

  .ins-radio-wave {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
    height: 12px;
    flex-shrink: 0;
  }

  .ins-radio-wave-bar {
    width: 2.5px;
    height: 3px;
    border-radius: 2px;
    background: rgba(0, 212, 255, 0.35);
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar {
    animation: insRadioWave 0.6s ease-in-out infinite alternate;
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar:nth-child(1) {
    background: #00d4ff;
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar:nth-child(2) {
    background: #67e8f9;
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar:nth-child(3) {
    background: #8b5cf6;
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar:nth-child(2) {
    animation-delay: 0.15s;
  }

  .ins-radio-capsule.playing .ins-radio-wave-bar:nth-child(3) {
    animation-delay: 0.3s;
  }

  @keyframes insRadioWave {
    0% { height: 3px; }
    100% { height: 10px; }
  }

  .ins-header-shortcuts {
    position: absolute;
    top: calc(var(--ins-safe-top) + 8px);
    right: 14px;
    z-index: 12;
    display: flex;
    align-items: center;
    gap: 8px;
    direction: rtl;
    pointer-events: auto;
  }

  .ins-header-shortcut {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: linear-gradient(#080814, #080814) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
    border: 1px solid transparent;
    box-shadow: 0 0 10px rgba(0, 212, 255, 0.18);
    color: rgba(255, 255, 255, 0.72);
    cursor: pointer;
    transition: box-shadow 0.2s ease, transform 0.2s ease, color 0.2s ease;
  }

  .ins-header-shortcut:hover {
    box-shadow: 0 0 14px rgba(0, 212, 255, 0.32);
    transform: scale(1.02);
  }

  .ins-header-shortcut.active {
    color: #ffffff;
    box-shadow: 0 0 14px rgba(0, 212, 255, 0.32);
  }

  @keyframes insFlameSpin {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to { transform: translate(-50%, -50%) rotate(360deg); }
  }

  @keyframes insHueShift {
    from { filter: blur(9px) hue-rotate(-8deg); }
    to { filter: blur(10px) hue-rotate(12deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .ins-logo-flame { animation: none; }
  }
`;

export default function InstructorHeroHeader({ pageLabel }) {
  const { isPlaying, toggleRadioPlay } = useInstructorRadio();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const updatesBtnRef = useRef(null);

  const openShortcut = (path) => {
    if (pathname === path) return;
    navigate(path);
  };

  return (
    <header className="ins-sticky-header" aria-label="כותרת מדריך">
      <div className="ins-header-top-bg">
        <div className="ins-header-grid" />
        <div className="ins-header-scanline" />
        <div className="ins-header-glow-l" />
        <div className="ins-header-glow-r" />

        <button
          type="button"
          className={`ins-radio-capsule ${isPlaying ? 'playing' : ''}`}
          onClick={toggleRadioPlay}
          aria-label={isPlaying ? 'השהה רדיו אראגון' : 'נגן רדיו אראגון'}
        >
          <span className="ins-radio-play-btn" aria-hidden="true">
            <svg width="13" height="14" viewBox="0 0 13 14">
              <defs>
                <linearGradient id="insRadioPlayGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="55%" stopColor="#60a5fa" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              {isPlaying ? (
                <>
                  <rect x="1" y="1" width="3.4" height="12" rx="0.8" fill="url(#insRadioPlayGrad)" />
                  <rect x="8.2" y="1" width="3.4" height="12" rx="0.8" fill="url(#insRadioPlayGrad)" />
                </>
              ) : (
                <polygon points="1.2,0.6 12.2,7 1.2,13.4" fill="url(#insRadioPlayGrad)" />
              )}
            </svg>
          </span>
          <div className="ins-radio-wave" aria-hidden="true">
            <div className="ins-radio-wave-bar" />
            <div className="ins-radio-wave-bar" />
            <div className="ins-radio-wave-bar" />
          </div>
          <span className="ins-radio-capsule-text">רדיו אראגון</span>
        </button>

        <div className="ins-header-shortcuts">
          <button
            type="button"
            className={`ins-header-shortcut ${pathname === '/instructor/profile' ? 'active' : ''}`}
            onClick={() => openShortcut('/instructor/profile')}
            aria-label="פרופיל"
            aria-current={pathname === '/instructor/profile' ? 'page' : undefined}
          >
            <UserCircle size={18} strokeWidth={pathname === '/instructor/profile' ? 2.5 : 2} />
          </button>
          <button
            ref={updatesBtnRef}
            type="button"
            className={`ins-header-shortcut ${updatesOpen ? 'active' : ''}`}
            onClick={() => setUpdatesOpen((open) => !open)}
            aria-label="עדכונים"
            aria-expanded={updatesOpen}
          >
            <Bell size={18} strokeWidth={updatesOpen ? 2.5 : 2} />
          </button>
        </div>
      </div>

      <div className="ins-header-line" />

      <div className="ins-logo-stage">
        <div className="ins-logo-wrap">
          <div className="ins-logo-flame" aria-hidden="true" />
          <div className="ins-logo-flame ins-logo-flame-b" aria-hidden="true" />
          <img className="ins-logo-img" src={aragonLogo} alt="Aragon" />
        </div>
      </div>

      {pageLabel ? <div className="ins-page-label">{pageLabel}</div> : null}
      {updatesOpen ? <InstructorUpdatesSheet anchorRef={updatesBtnRef} onClose={() => setUpdatesOpen(false)} /> : null}
    </header>
  );
}
