import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  decideUpdateMode,
  fetchAppVersionConfig,
  getInstalledAppVersion,
  openStoreUrl,
  resolveStoreUrl,
} from '../utils/appVersion';

const DEFAULT_MESSAGE = 'יש עדכון חדש לאפליקציה. נא לעדכן לגרסה העדכנית.';

export default function AppUpdateGate() {
  const [mode, setMode] = useState(null);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [storeUrl, setStoreUrl] = useState('');
  const [latestVersion, setLatestVersion] = useState('');

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let cancelled = false;

    (async () => {
      try {
        const [installed, config] = await Promise.all([
          getInstalledAppVersion(),
          fetchAppVersionConfig(),
        ]);
        if (cancelled || !config) return;

        const nextMode = decideUpdateMode(installed, config);
        if (!nextMode) return;

        setMode(nextMode);
        setMessage(config.message?.trim() || DEFAULT_MESSAGE);
        setStoreUrl(resolveStoreUrl(config));
        setLatestVersion(config.latest_version || '');
      } catch (err) {
        console.error('AppUpdateGate', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!Capacitor.isNativePlatform() || !mode) return null;

  const isForce = mode === 'force';

  return (
    <div
      className="app-update-ov"
      onClick={(e) => {
        if (isForce) return;
        if (e.target === e.currentTarget) setMode(null);
      }}
      role="presentation"
    >
      <div
        className="app-update-box"
        role="dialog"
        aria-modal="true"
        aria-label="עדכון אפליקציה"
      >
        <div className="app-update-header">
          <div className="app-update-title">
            {isForce ? 'עדכון חובה' : 'עדכון חדש זמין'}
          </div>
          {latestVersion ? (
            <div className="app-update-ver">גרסה {latestVersion}</div>
          ) : null}
        </div>
        <p className="app-update-msg">{message}</p>
        <div className="app-update-actions">
          {!isForce ? (
            <button
              type="button"
              className="app-update-later"
              onClick={() => setMode(null)}
            >
              אחר כך
            </button>
          ) : null}
          <button
            type="button"
            className="app-update-go"
            onClick={() => openStoreUrl(storeUrl)}
            disabled={!storeUrl}
          >
            עדכן עכשיו
          </button>
        </div>
      </div>

      <style>{`
        .app-update-ov {
          position: fixed;
          inset: 0;
          z-index: 4000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(5, 1, 15, 0.72);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          animation: appUpdateFade 0.22s ease forwards;
        }
        @keyframes appUpdateFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .app-update-box {
          position: relative;
          width: 100%;
          max-width: 320px;
          overflow: hidden;
          border-radius: 22px;
          border: 1px solid rgba(167, 139, 250, 0.38);
          background: rgba(12, 6, 32, 0.78);
          box-shadow:
            inset 0 0 0 0.5px rgba(255,255,255,0.07),
            0 18px 40px rgba(0,0,0,0.45),
            0 0 28px rgba(124, 58, 237, 0.18);
          backdrop-filter: blur(18px) saturate(1.3);
          -webkit-backdrop-filter: blur(18px) saturate(1.3);
          padding: 20px 18px 18px;
          direction: rtl;
          text-align: right;
          animation: appUpdatePop 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .app-update-box::before {
          content: '';
          position: absolute;
          inset: 0 auto auto 0;
          width: 100%;
          height: 90px;
          pointer-events: none;
          background: radial-gradient(ellipse at 70% 0%, rgba(124,58,237,0.28), transparent 70%);
        }
        @keyframes appUpdatePop {
          from { transform: translateY(10px) scale(0.96); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }
        .app-update-header {
          position: relative;
          z-index: 1;
          margin-bottom: 10px;
        }
        .app-update-title {
          font-family: 'Exo 2', sans-serif;
          font-size: 17px;
          font-weight: 800;
          color: #f5f0ff;
          margin: 0 0 4px;
        }
        .app-update-ver {
          font-family: 'Exo 2', sans-serif;
          font-size: 12px;
          font-weight: 600;
          color: rgba(196,181,253,0.75);
        }
        .app-update-msg {
          position: relative;
          z-index: 1;
          margin: 0 0 18px;
          font-family: 'Exo 2', sans-serif;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.55;
          color: rgba(229, 222, 255, 0.88);
        }
        .app-update-actions {
          position: relative;
          z-index: 1;
          display: flex;
          gap: 10px;
        }
        .app-update-later,
        .app-update-go {
          flex: 1;
          min-height: 44px;
          border-radius: 14px;
          font-family: 'Exo 2', sans-serif;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s, border-color 0.2s, opacity 0.2s;
        }
        .app-update-later {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(167,139,250,0.28);
          color: #c4b5fd;
        }
        .app-update-later:hover {
          background: rgba(124,58,237,0.18);
          color: #fff;
        }
        .app-update-go {
          background: linear-gradient(135deg, rgba(124,58,237,0.95), rgba(79,70,229,0.92));
          border: 1px solid rgba(167,139,250,0.45);
          color: #f5f0ff;
          box-shadow: 0 8px 20px rgba(124,58,237,0.25);
        }
        .app-update-go:hover {
          filter: brightness(1.06);
        }
        .app-update-go:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
