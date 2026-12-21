import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const GAME_PORTAL_STYLES = `
  .game-portals {
    position: relative;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 4px 14px 10px;
    direction: rtl;
  }

  .game-portal {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    border-radius: 20px;
    padding: 14px 14px 14px 12px;
    cursor: pointer;
    overflow: visible;
    isolation: isolate;
    transition: transform 0.22s ease, box-shadow 0.22s ease, filter 0.22s ease;
  }
  .game-portal:active { transform: scale(0.985); }

  .game-portal-shell {
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: 20px;
    overflow: hidden;
    pointer-events: none;
  }

  .game-portal-bg {
    position: absolute;
    inset: 0;
    opacity: 1;
  }
  .game-portal-glow {
    position: absolute;
    inset: -20%;
    pointer-events: none;
    opacity: 0.55;
    filter: blur(18px);
  }
  .game-portal-grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.14;
    background-image:
      linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px);
    background-size: 16px 16px;
    mask-image: linear-gradient(to bottom, black 30%, transparent 100%);
  }
  .game-portal-sheen {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(120deg, rgba(255,255,255,0.18) 0%, transparent 28%, transparent 72%, rgba(255,255,255,0.06) 100%);
  }
  .game-portal-scan {
    position: absolute;
    left: 0; right: 0;
    height: 42%;
    pointer-events: none;
    background: linear-gradient(to bottom, transparent, rgba(255,255,255,0.08), transparent);
    animation: portalScan 3.6s ease-in-out infinite;
  }
  @keyframes portalScan {
    0%, 100% { top: -42%; opacity: 0; }
    15% { opacity: 1; }
    50% { top: 100%; opacity: 1; }
    85% { opacity: 0; }
  }

  .game-portal-corner {
    position: absolute;
    width: 16px;
    height: 16px;
    z-index: 3;
    pointer-events: none;
  }
  .game-portal-corner.tl { top: 8px; left: 8px; border-top: 2px solid; border-left: 2px solid; border-radius: 4px 0 0 0; }
  .game-portal-corner.tr { top: 8px; right: 8px; border-top: 2px solid; border-right: 2px solid; border-radius: 0 4px 0 0; }
  .game-portal-corner.bl { bottom: 8px; left: 8px; border-bottom: 2px solid; border-left: 2px solid; border-radius: 0 0 0 4px; }
  .game-portal-corner.br { bottom: 8px; right: 8px; border-bottom: 2px solid; border-right: 2px solid; border-radius: 0 0 4px 0; }

  .game-portal-content {
    position: relative;
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
    min-height: 92px;
  }

  .game-portal-art {
    position: relative;
    width: 92px;
    height: 92px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-inline-start: -4px;
    filter: drop-shadow(0 10px 18px rgba(0,0,0,0.45));
    animation: artFloat 3.4s ease-in-out infinite;
  }
  .game-portal-art img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
    user-select: none;
    transform: scale(1.08);
  }
  .game-portal-voltage .game-portal-art img {
    transform: scale(1.85);
  }
  @keyframes artFloat {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }

  .game-portal-info { flex: 1; min-width: 0; text-align: right; padding-inline-end: 2px; }
  .game-portal-tag {
    display: inline-block;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 0.3px;
    padding: 5px 11px;
    border-radius: 999px;
    margin-bottom: 6px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .game-portal-sub {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 2px;
    opacity: 0.8;
  }

  .game-portal-cta {
    position: relative;
    z-index: 4;
    flex-shrink: 0;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 11px 16px;
    border-radius: 14px;
    border: 1px solid rgba(255,255,255,0.18);
    cursor: pointer;
    font-family: 'Orbitron', sans-serif;
    font-size: 10px;
    font-weight: 900;
    letter-spacing: 0.5px;
    color: #fff;
    overflow: hidden;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .game-portal-cta::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.35) 50%, transparent 65%);
    transform: translateX(-120%);
    animation: ctaShine 2.8s ease-in-out infinite;
  }
  @keyframes ctaShine {
    0%, 70% { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
  }
  .game-portal-cta i { font-size: 13px; position: relative; z-index: 1; }
  .game-portal-cta span { position: relative; z-index: 1; }
  .game-portal-cta:active { transform: scale(0.96); }

  .game-portal-cyber {
    border: 1px solid rgba(0, 200, 255, 0.5);
    box-shadow:
      0 0 0 1px rgba(99, 102, 241, 0.18),
      0 12px 28px rgba(0, 0, 0, 0.35),
      0 0 28px rgba(0, 200, 255, 0.16);
  }
  .game-portal-cyber:hover {
    box-shadow:
      0 0 0 1px rgba(99, 102, 241, 0.28),
      0 14px 34px rgba(0, 0, 0, 0.4),
      0 0 36px rgba(0, 200, 255, 0.28);
  }
  .game-portal-cyber .game-portal-bg {
    background:
      radial-gradient(120% 90% at 15% 20%, rgba(0, 200, 255, 0.28) 0%, transparent 55%),
      linear-gradient(145deg, rgba(0, 34, 72, 0.96) 0%, rgba(28, 12, 68, 0.96) 52%, rgba(5, 6, 22, 0.98) 100%);
  }
  .game-portal-cyber .game-portal-glow {
    background: radial-gradient(circle at 20% 40%, rgba(0, 200, 255, 0.55), transparent 60%);
  }
  .game-portal-cyber .game-portal-corner { border-color: rgba(0, 220, 255, 0.85); }
  .game-portal-cyber .game-portal-tag {
    color: #7df3ff;
    background: rgba(0, 200, 255, 0.14);
    border: 1px solid rgba(0, 200, 255, 0.4);
    box-shadow: 0 0 12px rgba(0, 200, 255, 0.2);
  }
  .game-portal-cyber .game-portal-sub { color: #67e8f9; }
  .game-portal-cyber .game-portal-stat span {
    color: #00e676;
    text-shadow: 0 0 8px rgba(0, 230, 118, 0.4);
  }
  .game-portal-cyber .game-portal-cta {
    background: linear-gradient(135deg, #00c8ff 0%, #6366f1 52%, #7c3aed 100%);
    box-shadow: 0 0 18px rgba(0, 200, 255, 0.45), 0 6px 16px rgba(0, 0, 0, 0.35);
  }

  .game-portal-voltage {
    border: 1px solid rgba(255, 196, 70, 0.42);
    box-shadow:
      0 0 0 1px rgba(0, 229, 160, 0.12),
      0 12px 28px rgba(0, 0, 0, 0.35),
      0 0 28px rgba(255, 180, 40, 0.12);
  }
  .game-portal-voltage:hover {
    box-shadow:
      0 0 0 1px rgba(0, 229, 160, 0.2),
      0 14px 34px rgba(0, 0, 0, 0.4),
      0 0 36px rgba(255, 196, 70, 0.22);
  }
  .game-portal-voltage .game-portal-bg {
    background:
      radial-gradient(120% 90% at 15% 25%, rgba(255, 196, 70, 0.22) 0%, transparent 55%),
      linear-gradient(145deg, rgba(28, 18, 4, 0.96) 0%, rgba(4, 34, 28, 0.96) 52%, rgba(3, 10, 12, 0.98) 100%);
  }
  .game-portal-voltage .game-portal-glow {
    background: radial-gradient(circle at 22% 45%, rgba(255, 196, 70, 0.45), transparent 62%);
  }
  .game-portal-voltage .game-portal-corner { border-color: rgba(255, 210, 90, 0.85); }
  .game-portal-voltage .game-portal-tag {
    color: #ffe08a;
    background: rgba(255, 196, 70, 0.12);
    border: 1px solid rgba(255, 196, 70, 0.4);
    box-shadow: 0 0 12px rgba(255, 196, 70, 0.18);
  }
  .game-portal-voltage .game-portal-sub { color: #86efac; }
  .game-portal-voltage .game-portal-stat span {
    color: #00e5a0;
    text-shadow: 0 0 8px rgba(0, 229, 160, 0.45);
  }
  .game-portal-voltage .game-portal-cta {
    background: linear-gradient(135deg, #fbbf24 0%, #10b981 55%, #047857 100%);
    box-shadow: 0 0 18px rgba(251, 191, 36, 0.35), 0 6px 16px rgba(0, 0, 0, 0.35);
  }

  .game-portal-vr {
    border: 1px solid rgba(244, 114, 182, 0.5);
    box-shadow:
      0 0 0 1px rgba(192, 132, 252, 0.2),
      0 12px 28px rgba(0, 0, 0, 0.35),
      0 0 28px rgba(236, 72, 153, 0.18);
  }
  .game-portal-vr:hover {
    box-shadow:
      0 0 0 1px rgba(232, 121, 249, 0.32),
      0 14px 34px rgba(0, 0, 0, 0.4),
      0 0 36px rgba(244, 114, 182, 0.3);
  }
  .game-portal-vr .game-portal-bg {
    background:
      radial-gradient(120% 90% at 15% 20%, rgba(244, 114, 182, 0.3) 0%, transparent 55%),
      linear-gradient(145deg, rgba(76, 12, 64, 0.96) 0%, rgba(68, 18, 92, 0.96) 52%, rgba(18, 6, 32, 0.98) 100%);
  }
  .game-portal-vr .game-portal-glow {
    background: radial-gradient(circle at 20% 40%, rgba(232, 121, 249, 0.55), transparent 60%);
  }
  .game-portal-vr .game-portal-corner { border-color: rgba(244, 114, 182, 0.9); }
  .game-portal-vr .game-portal-tag {
    color: #fbcfe8;
    background: rgba(236, 72, 153, 0.16);
    border: 1px solid rgba(244, 114, 182, 0.45);
    box-shadow: 0 0 12px rgba(236, 72, 153, 0.22);
  }
  .game-portal-vr .game-portal-sub {
    color: #e9d5ff;
    letter-spacing: 0;
    font-size: 10px;
    line-height: 1.35;
  }
  .game-portal-vr .game-portal-cta {
    background: linear-gradient(135deg, #f472b6 0%, #c026d3 52%, #7c3aed 100%);
    box-shadow: 0 0 18px rgba(236, 72, 153, 0.45), 0 6px 16px rgba(0, 0, 0, 0.35);
  }
  .game-portal-vr .game-portal-art img {
    transform: scale(1.18);
  }
  .game-portal-vr-fallback {
    width: 78px;
    height: 78px;
    color: #f9a8d4;
    filter: drop-shadow(0 0 12px rgba(236, 72, 153, 0.55));
  }

  .game-portals.game-portals-compact {
    margin: 0 20px 18px;
    gap: 12px;
  }
  .game-portals-compact .game-portal {
    min-height: 76px;
    padding: 8px 12px;
    border-radius: 16px;
    box-sizing: border-box;
    overflow: hidden;
  }
  .game-portals-compact .game-portal-shell { border-radius: 16px; }
  .game-portals-compact .game-portal-content {
    min-height: 0;
    gap: 8px;
  }
  .game-portals-compact .game-portal-art {
    width: 58px;
    height: 58px;
    margin-inline-start: 0;
    animation: none;
  }
  .game-portals-compact .game-portal-art img { transform: scale(1.04); }
  .game-portals-compact .game-portal-voltage .game-portal-art img { transform: scale(1.65); }
  .game-portals-compact .game-portal-tag {
    font-size: 12px;
    padding: 3px 8px;
    margin-bottom: 3px;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .game-portals-compact .game-portal-sub {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .game-portals-compact .game-portal-cta {
    padding: 8px 12px;
    font-size: 11px;
    border-radius: 12px;
  }
  .game-portals-compact .game-portal-corner { width: 10px; height: 10px; }
  .game-portals-compact .game-portal-corner.tl { top: 6px; left: 6px; }
  .game-portals-compact .game-portal-corner.tr { top: 6px; right: 6px; }
  .game-portals-compact .game-portal-corner.bl { bottom: 6px; left: 6px; }
  .game-portals-compact .game-portal-corner.br { bottom: 6px; right: 6px; }
`;

function PortalArt({ src, alt, fallback = null }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="game-portal-art" aria-hidden>
      {failed && fallback ? fallback : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function VrHeadsetFallback() {
  return (
    <svg className="game-portal-vr-fallback" viewBox="0 0 64 64" fill="none" aria-hidden>
      <path
        d="M10 26c0-5.5 4.5-10 10-10h24c5.5 0 10 4.5 10 10v12c0 5.5-4.5 10-10 10h-6.2c-2.2 0-4.2-1.2-5.3-3.1L32 42.2l-1.5 2.7A6 6 0 0 1 25.2 48H20c-5.5 0-10-4.5-10-10V26Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="23" cy="32" r="5.2" stroke="currentColor" strokeWidth="3" />
      <circle cx="41" cy="32" r="5.2" stroke="currentColor" strokeWidth="3" />
      <path d="M32 16v-4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function GamePortals({
  playerXp = 0,
  cyberGamePath = '/student/game',
  lightsGamePath = '/student/games/lights',
  vrPath = '/student/vr',
  showVrPortal = false,
  compact = false,
}) {
  const navigate = useNavigate();

  return (
    <>
      <style>{GAME_PORTAL_STYLES}</style>
      <div className={`game-portals${compact ? ' game-portals-compact' : ''}`}>
        <div className="game-portal game-portal-cyber" onClick={() => navigate(cyberGamePath)}>
          <div className="game-portal-shell">
            <div className="game-portal-bg" />
            <div className="game-portal-glow" />
            <div className="game-portal-grid" />
            <div className="game-portal-sheen" />
            <div className="game-portal-scan" />
            <div className="game-portal-corner tl" />
            <div className="game-portal-corner br" />
          </div>

          <div className="game-portal-content">
            <PortalArt src="/game-matrix-ui.png" alt="" />
            <div className="game-portal-info">
              <div className="game-portal-tag">זירת הסייבר</div>
              <div className="game-portal-sub">MATRIX RUNNER</div>
            </div>
          </div>

          <button
            className="game-portal-cta"
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate(cyberGamePath); }}
          >
            <span>כנס למשחק</span>
            <i className="ti ti-player-play-filled" />
          </button>
        </div>

        <div
          className="game-portal game-portal-voltage"
          onClick={() => navigate(lightsGamePath)}
        >
          <div className="game-portal-shell">
            <div className="game-portal-bg" />
            <div className="game-portal-glow" />
            <div className="game-portal-grid" />
            <div className="game-portal-sheen" />
            <div className="game-portal-scan" />
            <div className="game-portal-corner tl" />
            <div className="game-portal-corner br" />
          </div>

          <div className="game-portal-content">
            <PortalArt src="/game-circuit-ui.png" alt="" />
            <div className="game-portal-info">
              <div className="game-portal-tag">סייבוט מתח גבוה</div>
              <div className="game-portal-sub">CIRCUIT CHALLENGE</div>
            </div>
          </div>

          <button
            className="game-portal-cta"
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate(lightsGamePath); }}
          >
            <span>כנס למשחק</span>
            <i className="ti ti-player-play-filled" />
          </button>
        </div>

        {showVrPortal && (
          <div
            className="game-portal game-portal-vr"
            onClick={() => navigate(vrPath)}
          >
            <div className="game-portal-shell">
              <div className="game-portal-bg" />
              <div className="game-portal-glow" />
              <div className="game-portal-grid" />
              <div className="game-portal-sheen" />
              <div className="game-portal-scan" />
              <div className="game-portal-corner tl" />
              <div className="game-portal-corner br" />
            </div>

            <div className="game-portal-content">
              <PortalArt
                src="/vr-headset-ui.png"
                alt=""
                fallback={<VrHeadsetFallback />}
              />
              <div className="game-portal-info">
                <div className="game-portal-tag">מציאות מדומה</div>
                <div className="game-portal-sub">משקפת המציאות המדומה של אראגון</div>
              </div>
            </div>

            <button
              className="game-portal-cta"
              type="button"
              onClick={(e) => { e.stopPropagation(); navigate(vrPath); }}
            >
              <span>כנס למתחם</span>
              <i className="ti ti-player-play-filled" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
