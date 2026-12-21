import React, { useState, useEffect } from 'react';
import aragonLogo from '../../assets/aragonlogo.png';
// ייבוא צינור התקשורת ל-Supabase
import { supabase } from '../../supabaseClient';
import { getLoggedUser } from '../../utils/authStorage';
import GamePortals from '../../components/shared/GamePortals';
import AragonCoin from '../../components/ui/aragon-coin';
import { AuroraCard } from '../../components/ui/aurora-card';
import { StudentTopFade } from '../../components/student/StudentTopFade';
import {
  buildGroupIdentifier,
  STUDENT_TASK_CATEGORIES,
  taskAppliesToStudent,
} from '../../utils/studentTasks';

export default function StudentHome() {
  
  // States דינמיים עבור נתוני התלמיד האמיתיים מהענן
  const [balance, setBalance] = useState(0);
  const [playerXp, setPlayerXp] = useState(0); // 🟢 סטייט חדש לשמירת השיא האישי
  const [studentName, setStudentName] = useState('תלמיד אראגון');
  const [statsCount, setStatsCount] = useState({ missions: 0, orders: 0 });
  const [subscriptionStatus, setSubscriptionStatus] = useState('active');
  
  // State למעקב אחרי השמעת הרדיו המרכזי
  const [isPlaying, setIsPlaying] = useState(false);

  // משיכת כמות המטבעות, השם והסטטיסטיקות האמיתיות של התלמיד מהענן בריאל-טיים
  useEffect(() => {
    const fetchStudentCoinsAndStats = async () => {
      // זיהוי המשתמש המחובר מהסשן
      const loggedUser = getLoggedUser();
      if (!loggedUser) return;

      try {
        // 1. שליפת רשומת התלמיד מהענן (כולל עמודת ה-XP החדשה)
        const { data: userData, error } = await supabase
          .from('users')
          .select('full_name, coins, group_id, username, xp, subscription_status')
          .eq('username', loggedUser)
          .single();

        if (userData && !error) {
          const currentName = userData.full_name || userData.username;
          setStudentName(currentName);
          setBalance(userData.coins || 0);
          setPlayerXp(userData.xp || 0); // 🟢 השמת ערך ה-XP מהענן
          setSubscriptionStatus(userData.subscription_status || 'inactive');

          let groupStr = '';
          if (userData.group_id) {
            const { data: groupData } = await supabase
              .from('groups')
              .select('name, venue')
              .eq('id', userData.group_id)
              .single();

            if (groupData) {
              groupStr = buildGroupIdentifier(groupData);
            }
          }

          const { data: tasksData } = await supabase
            .from('admin_tasks')
            .select('*')
            .in('category', STUDENT_TASK_CATEGORIES);

          let activeMissionsCount = 0;
          if (tasksData) {
            activeMissionsCount = tasksData.filter(t =>
              taskAppliesToStudent(t, currentName, groupStr)
            ).length;
          }

          // 4. ספירה דינמית של כמות ההזמנות שהתלמיד ביצע בחנות שלו
          const { data: ordersData } = await supabase
            .from('orders')
            .select('id')
            .eq('student', currentName);

          setStatsCount({
            missions: activeMissionsCount,
            orders: ordersData ? ordersData.length : 0
          });
        }
      } catch (err) {
        console.error("Error fetching coins and stats in Student Home:", err);
      }
    };

    fetchStudentCoinsAndStats();
  }, []);

  // מסנכרן את מצב כפתור הנגן מול האודיו הגלובלי ב-App.jsx בעת מעבר דפים
  useEffect(() => {
    const globalAudio = document.getElementById('hq-cyber-radio');
    if (globalAudio) {
      setIsPlaying(!globalAudio.paused);
    }
  }, []);

  // שליטה בנגן הרדיו הגלובלי המשותף ברקע
  const toggleRadioPlay = () => {
    const globalAudio = document.getElementById('hq-cyber-radio');
    if (!globalAudio) return;

    if (globalAudio.paused) {
      globalAudio.play().catch(err => console.log("Audio play blocked", err));
    } else {
      globalAudio.pause();
    }
    setIsPlaying(!globalAudio.paused);
  };

  return (
    <div className="student-home-container">
      {/* Injecting 100% of original raw cyber styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
        
        .student-home-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: #050a14;
          width: 100%;
        }

        .app {
          width: 380px;
          min-height: 720px;
          height: 100vh;
          height: 100dvh;
          max-height: 100dvh;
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
          box-shadow: 0 20px 50px rgba(0,0,0,0.8);
        }

        .home-scroll {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          padding-top: calc(72px + max(env(safe-area-inset-top, 0px), 10px));
          padding-bottom: 96px;
          position: relative;
          z-index: 5;
        }

        .stars { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
        .star { position: absolute; border-radius: 50%; background: white; animation: twinkle var(--d) ease-in-out infinite alternate; }
        @keyframes twinkle { from { opacity: 0.1; } to { opacity: 0.9; } }

        .grid-lines {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          opacity: 0.06;
          background-image: linear-gradient(rgba(120,80,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(120,80,255,0.6) 1px, transparent 1px);
          background-size: 40px 40px;
          animation: gridMove 8s linear infinite;
        }
        @keyframes gridMove { from { background-position: 0 0; } to { background-position: 40px 40px; } }

        .floating-icons { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
        .float-icon { position: absolute; font-size: 26px; opacity: 0.15; animation: floatAround var(--fd) ease-in-out infinite; }
        @keyframes floatAround { 0%,100% { transform: translateY(0px) rotate(0deg) opacity: 0.15; } 50% { transform: translateY(-16px) rotate(8deg) opacity: 0.25; } }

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

        .banner-scan {
          position: absolute;
          left: 0; right: 0; height: 1px;
          background: linear-gradient(90deg, transparent, rgba(124,58,237,0.8) 40%, rgba(56,189,248,1) 50%, rgba(124,58,237,0.8) 60%, transparent);
          animation: bannerScan 3s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }
        @keyframes bannerScan { 0% { top: 0; opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { top: 100%; opacity: 0; } }

        .balance-chip-banner {
          flex-shrink: 0;
          background: rgba(251,191,36,0.12);
          border: 1px solid rgba(251,191,36,0.4);
          border-radius: 20px;
          padding: 7px 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          direction: rtl;
        }
        .bal-num {
          font-size: 17px; font-weight: 900; line-height: 1; background: linear-gradient(135deg, #fbbf24, #fde68a);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; animation: numGlow 2s ease-in-out infinite;
        }
        @keyframes numGlow { 0%,100%{filter:drop-shadow(0 0 4px rgba(251,191,36,0.3));} 50%{filter:drop-shadow(0 0 12px rgba(251,191,36,0.8));} }
        .bal-label { font-size: 9px; color: rgba(251,191,36,0.7); letter-spacing: 0; font-weight: 700; }
        .subscription-alert {
          margin: 10px 16px 0;
          border-radius: 10px;
          border: 1px solid rgba(255, 85, 85, 0.4);
          background: rgba(55, 15, 25, 0.85);
          color: #ffd5dc;
          font-size: 12px;
          line-height: 1.5;
          padding: 8px 10px;
          text-align: center;
          direction: rtl;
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
        
        .neon-ring {
          position: absolute; inset: -7px; border-radius: 50%; border: 2px solid rgba(99,102,241,0.7);
          box-shadow: 0 0 6px 2px rgba(99,102,241,0.6), 0 0 16px 4px rgba(124,58,237,0.4), 0 0 30px 6px rgba(56,189,248,0.2), inset 0 0 12px rgba(124,58,237,0.3);
          animation: ringPulse 2.5s ease-in-out infinite;
        }
        @keyframes ringPulse {
          0%,100% { box-shadow: 0 0 6px 2px rgba(99,102,241,0.6), 0 0 16px 4px rgba(124,58,237,0.4), 0 0 30px 6px rgba(56,189,248,0.2), inset 0 0 12px rgba(124,58,237,0.3); }
          50% { box-shadow: 0 0 14px 4px rgba(99,102,241,1), 0 0 32px 10px rgba(124,58,237,0.7), 0 0 52px 14px rgba(56,189,248,0.4), inset 0 0 24px rgba(124,58,237,0.6); }
        }

        .neon-ring2 { position: absolute; inset: -13px; border-radius: 50%; border: 1px dashed rgba(56,189,248,0.4); animation: ringRotate 10s linear infinite; }
        @keyframes ringRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .ring2-dot { position: absolute; width: 5px; height: 5px; background: #38bdf8; border-radius: 50%; top: -2.5px; left: 50%; transform: translateX(-50%); box-shadow: 0 0 6px #38bdf8; }

        .logo-halo {
          position: absolute; inset: -18px; border-radius: 50%;
          background: radial-gradient(ellipse, rgba(99,102,241,0.35) 0%, rgba(124,58,237,0.2) 40%, transparent 70%);
          animation: haloPulse 2.5s ease-in-out infinite; z-index: 1;
        }
        @keyframes haloPulse { 0%,100% { transform: scale(1); opacity: 0.7; } 50% { transform: scale(1.15); opacity: 1; } }

        .logo-img { width: 56px; height: 56px; border-radius: 50%; position: relative; z-index: 2; object-fit: cover; background: rgba(255,255,255,0.9); padding: 3px; pointer-events: none; }
        
        .header { position: relative; z-index: 10; text-align: center; margin-top: 42px; padding: 4px 28px 0; direction: rtl; }

        .welcome-text { font-size: 15px; color: #a78bfa; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 2px; font-weight: 700; animation: pulse-text 3s ease-in-out infinite; }
        @keyframes pulse-text { 0%,100% { opacity: 0.85; } 50% { opacity: 1; text-shadow: 0 0 18px #a78bfa, 0 0 35px #7c3aed; } }
        
        .student-name { font-size: 24px; font-weight: 900; color: #e0d7ff; text-shadow: 0 0 24px #7c3aed, 0 0 50px #4f46e5; letter-spacing: 1px; line-height: 1.15; }

        .balance-section { position: relative; z-index: 10; display: flex; justify-content: center; padding: 8px 0 0; }
        .balance-figure { display: flex; flex-direction: column; align-items: center; }
        .balance-label { position: absolute; left: calc(100% + 12px); top: 46%; transform: translateY(-50%); font-size: 15px; color: #a78bfa; letter-spacing: 1px; font-weight: 700; white-space: nowrap; text-shadow: 0 0 10px rgba(167,139,250,0.5); }
        .balance-number { position: relative; font-size: 40px; font-weight: 900; background: linear-gradient(135deg, #fbbf24, #f59e0b, #fde68a, #f59e0b); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; line-height: 1; animation: numberGlow 2s ease-in-out infinite; }
        @keyframes numberGlow { 0%,100% { filter: drop-shadow(0 0 10px rgba(251,191,36,0.4)); } 50% { filter: drop-shadow(0 0 28px rgba(251,191,36,0.9)); } }
        .balance-unit { font-size: 12px; color: #a78bfa; letter-spacing: 3px; margin-top: 2px; }

        .coin-stage { position: relative; z-index: 10; display: flex; justify-content: center; align-items: center; margin-top: -10px; padding: 0 0 8px; overflow: visible; }
        .aragon-coin-mount { position: relative; z-index: 1; width: min(100%, 280px); height: 220px; cursor: pointer; }
        .home-games { margin-top: 36px; }

        .mini-stats { position: relative; z-index: 10; display: flex; gap: 8px; margin: 0 16px 8px; direction: rtl; }
        .stat-pill { flex: 1; background: rgba(124,58,237,0.12); border: 1px solid rgba(124,58,237,0.25); border-radius: 10px; padding: 6px 8px; text-align: center; }
        .stat-pill var { font-style: normal; }
        .stat-val { font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700; color: #fbbf24; }
        .stat-lbl { font-family: 'Orbitron', sans-serif; font-size: 8px; color: #6b7280; letter-spacing: 1px; margin-top: 2px; }

        .nav-bar { 
          position: absolute; 
          bottom: 0; 
          left: 0;
          right: 0;
          width: 100%;
          z-index: 100; 
          background: rgba(10,3,28,0.98); 
          border-top: 1px solid rgba(124,58,237,0.5); 
          padding: 10px 0 18px; 
          box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.7);
        }
        
        .nav-items { display: flex; justify-content: space-around; align-items: center; }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 5px; cursor: pointer; padding: 6px 8px; border-radius: 14px; transition: all 0.25s; border: 1px solid transparent; background: transparent; }
        .nav-item.active { background: linear-gradient(160deg, rgba(124,58,237,0.25), rgba(79,70,229,0.15)); border: 1px solid rgba(167,139,250,0.55); box-shadow: 0 0 14px rgba(124,58,237,0.3); }
        .nav-item:hover { background: rgba(124,58,237,0.15); }
        .nav-icon-3d { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; }
        .nav-label { font-family: 'Orbitron', sans-serif; font-size: 8px; color: #6b7280; letter-spacing: 1px; text-transform: uppercase; }
        .nav-item.active .nav-label { color: #c4b5fd; }

        .scan-line { position: absolute; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, transparent, rgba(124,58,237,0.6), rgba(167,139,250,0.9), rgba(124,58,237,0.6), transparent); animation: scanMove 4s linear infinite; z-index: 2; pointer-events: none; }
        @keyframes scanMove { from { top: 0; opacity: 0; } 5% { opacity: 1; } 95% { opacity: 1; } to { top: 100%; opacity: 0; } }
        
        .neon-border { position: absolute; inset: 0; border-radius: 24px; pointer-events: none; z-index: 20; box-shadow: inset 0 0 30px rgba(124,58,237,0.1), 0 0 0 1px rgba(124,58,237,0.3); }
        .fu { animation: fuAnim 0.4s ease forwards; opacity: 0; }
        @keyframes fuAnim { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <div className="app" id="app">
        <div className="neon-border"></div>
        <StudentTopFade />

        {/* TOP BAR — קבוע למעלה: לוגו = רדיו, מונה אראגונים */}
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

        <div className="home-scroll">
        {subscriptionStatus !== 'active' && (
          <div className="subscription-alert">
            המנוי שלך לא בתוקף, פנה למנהל או לשירות לקוחות במספר 03-5254144
          </div>
        )}
        {/* WELCOME HEADER */}
        <div className="header">
          <div className="welcome-text">ברוך הבא</div>
          <div className="student-name">{studentName}</div>
        </div>

        {/* BALANCE DISPLAY */}
        <div className="balance-section">
          <div className="balance-figure">
            <div className="balance-number">
              <span className="balance-label">יתרה</span>
              {balance}
            </div>
            <div className="balance-unit">אראגונים</div>
          </div>
        </div>

        <div className="coin-stage">
          <AragonCoin />
        </div>

        <div className="home-games">
          <GamePortals playerXp={playerXp} showVrPortal />
        </div>

        {/* MINI STATS PILLS */}
        <div className="mini-stats">
          <div className="stat-pill"><div className="stat-val">+{balance}</div><div className="stat-lbl">סך הכל</div></div>
          <div className="stat-pill"><div className="stat-val">{statsCount.missions}</div><div className="stat-lbl">Missions</div></div>
          <div className="stat-pill"><div className="stat-val">{statsCount.orders}</div><div className="stat-lbl">הזמנות</div></div>
        </div>
        </div>

      </div>
    </div>
  );
}