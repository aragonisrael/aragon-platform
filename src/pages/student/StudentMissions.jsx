import React, { useState, useEffect } from 'react';
import aragonLogo from '../../assets/aragonlogo.png';
import { AuroraCard } from '../../components/ui/aurora-card';
import { StudentTopFade } from '../../components/student/StudentTopFade';
// ייבוא צינור התקשורת ל-Supabase
import { supabase } from '../../supabaseClient';
import {
  buildGroupIdentifier,
  isStudentChallenge,
  isStudentRegularMission,
  STUDENT_TASK_CATEGORIES,
  taskAppliesToStudent,
} from '../../utils/studentTasks';
import { getLoggedUser } from '../../utils/authStorage';

export default function StudentMissions() {
  
  // State דינמי עבור יתרת המטבעות האמיתית מהשרת
  const [balance, setBalance] = useState(0);

  // States לניהול רשימות משימות דינמיות מהענן
  const [regularMissions, setRegularMissions] = useState([]);
  const [specialMissions, setSpecialMissions] = useState([]);

  // State למעקב אחרי השמעת הרדיו המרכזי
  const [isPlaying, setIsPlaying] = useState(false);

  // משיכת כמות המטבעות והמשימות האמיתיות של התלמיד מהענן בריאל-טיים
  useEffect(() => {
    const fetchStudentCoinsAndMissions = async () => {
      const loggedUser = getLoggedUser();
      if (!loggedUser) return;
      
      try {
        // 1. שליפת פרטי החניך והארנק שלו
        const { data: userData, error: userErr } = await supabase
          .from('users')
          .select('full_name, coins, group_id, username')
          .eq('username', loggedUser)
          .single();

        if (userData && !userErr) {
          setBalance(userData.coins || 0);
          const currentFullName = userData.full_name || userData.username;

          let groupIdentifier = '';
          if (userData.group_id) {
            const { data: groupData } = await supabase
              .from('groups')
              .select('name, venue')
              .eq('id', userData.group_id)
              .single();
            if (groupData) {
              groupIdentifier = buildGroupIdentifier(groupData);
            }
          }

          const { data: tasksData } = await supabase
            .from('admin_tasks')
            .select('*')
            .in('category', STUDENT_TASK_CATEGORIES)
            .order('id', { ascending: false });

          if (tasksData) {
            const relevantTasks = tasksData.filter(t =>
              taskAppliesToStudent(t, currentFullName, groupIdentifier)
            );

            const regular = relevantTasks
              .filter(isStudentRegularMission)
              .map(t => ({
                id: t.id,
                title: t.title,
                desc: t.description || 'השלם את המשימה שניתנה על ידי המדריך בשיעור',
                reward: t.reward || 1,
              }));

            const special = relevantTasks
              .filter(isStudentChallenge)
              .map(t => ({
                id: t.id,
                title: t.title,
                desc: t.description || 'אתגר מיוחד מהנהלת אראגון — בהצלחה!',
                reward: t.reward || 1,
              }));

            setRegularMissions(regular);
            setSpecialMissions(special);
          }
        }
      } catch (err) {
        console.error("Error processing dynamic missions matrix:", err);
      }
    };

    fetchStudentCoinsAndMissions();
  }, []);

  // חישוב דינמי של אחוז מד ה-XP לפי כמות המטבעות האמיתית (מתוך יעד של 25)
  const xpPercentage = Math.min(100, Math.round((balance / 25) * 100));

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
    <div className="missions-main-container">
      {/* 100% Original Scoped Cyber Styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
        
        .missions-main-container {
          display: flex;
          justify-content: center;
          align-items: flex-start;
          width: 100%;
          height: 100dvh;
          min-height: 100dvh;
          background: #050a14;
        }

        .app {
          width: 100%;
          max-width: 380px;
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
          height: 100dvh;
          min-height: 100dvh;
          max-height: 100dvh;
          box-shadow: 0 20px 50px rgba(0,0,0,0.8);
        }

        .missions-scroll-wrap {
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
        .missions-scroll-wrap::-webkit-scrollbar { display: none; }

        .grid-lines {
          position: absolute; inset: 0; pointer-events: none; z-index: 0; opacity: 0.05;
          background-image: linear-gradient(rgba(120,80,255,0.6) 1px,transparent 1px), linear-gradient(90deg,rgba(120,80,255,0.6) 1px,transparent 1px);
          background-size: 40px 40px; animation: gridMove 8s linear infinite;
        }
        @keyframes gridMove { from { background-position:0 0; } to { background-position:40px 40px; } }

        .stars { position:absolute; inset:0; pointer-events:none; z-index:0; }
        .star { position:absolute; border-radius:50%; background:white; animation:twinkle var(--d) ease-in-out infinite alternate; }
        @keyframes twinkle { from{opacity:0.04;} to{opacity:0.55;} }

        .neon-border { position:absolute; inset:0; border-radius:24px; pointer-events:none; z-index:20; box-shadow:inset 0 0 30px rgba(124,58,237,0.1), 0 0 0 1px rgba(124,58,237,0.3); }
        .scan-line { position:absolute; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,rgba(124,58,237,0.6),rgba(167,139,250,0.9),rgba(124,58,237,0.6),transparent); animation:scanMove 4s linear infinite; z-index:2; pointer-events:none; }
        @keyframes scanMove { from{top:0;opacity:0;} 5%{opacity:1;} 95%{opacity:1;} to{top:100%;opacity:0;} }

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
          position:absolute; left:0; right:0; height:1px;
          background:linear-gradient(90deg,transparent,rgba(124,58,237,0.8) 40%,rgba(56,189,248,1) 50%,rgba(124,58,237,0.8) 60%,transparent);
          animation:bannerScan 3s ease-in-out infinite; pointer-events:none; z-index:2;
        }
        @keyframes bannerScan { 0%{top:0;opacity:0;} 10%{opacity:1;} 90%{opacity:1;} 100%{top:100%;opacity:0;} }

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
          font-size: 17px; font-weight: 900; line-height: 1; background: linear-gradient(135deg,#fbbf24,#fde68a);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; animation: numGlow 2s ease-in-out infinite;
        }
        @keyframes numGlow { 0%,100%{filter:drop-shadow(0 0 4px rgba(251,191,36,0.3));} 50%{filter:drop-shadow(0 0 12px rgba(251,191,36,0.8));} }
        .bal-label { font-size: 9px; color: rgba(251,191,36,0.7); letter-spacing: 0; font-weight: 700; }

        .banner-logo {
          width: 56px; height: 56px; position: relative; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; border: none; background: transparent; padding: 0;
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

        .neon-ring { position:absolute; inset:-7px; border-radius:50%; border:2px solid rgba(99,102,241,0.7); box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2); animation:ringPulse 2.5s ease-in-out infinite; }
        @keyframes ringPulse { 0%,100%{box-shadow:0 0 6px 2px rgba(99,102,241,0.6),0 0 16px 4px rgba(124,58,237,0.4),0 0 30px 6px rgba(56,189,248,0.2);} 50%{box-shadow:0 0 14px 4px rgba(99,102,241,1),0 0 32px 10px rgba(124,58,237,0.7),0 0 52px 14px rgba(56,189,248,0.4);} }
        .neon-ring2 { position:absolute; inset:-13px; border-radius:50%; border:1px dashed rgba(56,189,248,0.4); animation:ringRotate 10s linear infinite; }
        @keyframes ringRotate { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        .ring2-dot { position:absolute; width:5px; height:5px; background:#38bdf8; border-radius:50%; top:-2.5px; left:50%; transform:translateX(-50%); box-shadow:0 0 6px #38bdf8; }
        .logo-halo { position:absolute; inset:-18px; border-radius:50%; background:radial-gradient(ellipse,rgba(99,102,241,0.35) 0%,rgba(124,58,237,0.2) 40%,transparent 70%); animation:haloPulse 2.5s ease-in-out infinite; z-index:1; }
        @keyframes haloPulse { 0%,100%{transform:scale(1);opacity:0.7;} 50%{transform:scale(1.15);opacity:1;} }
        .logo-img { width:56px; height:56px; border-radius:50%; position:relative; z-index:2; object-fit:cover; background:rgba(255,255,255,0.9); padding:3px; pointer-events:none; }

        .xp-section {
          position:relative; z-index:10; background:linear-gradient(135deg,rgba(10,5,32,0.95),rgba(13,7,48,0.95));
          border-bottom:1px solid rgba(124,58,237,0.3); padding:10px 16px 12px; direction: rtl;
        }
        .xp-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
        .xp-title { font-size:9px; color:#a78bfa; letter-spacing:3px; text-transform:uppercase; }
        .xp-level {
          font-size:11px; font-weight:700; color:#fbbf24; background:rgba(251,191,36,0.1);
          border:1px solid rgba(251,191,36,0.3); border-radius:20px; padding:2px 10px; letter-spacing:1px;
        }
        .xp-bar-track { width:100%; height:14px; background:rgba(124,58,237,0.15); border:1px solid rgba(124,58,237,0.3); border-radius:7px; overflow:hidden; position:relative; }
        .xp-bar-fill {
          height:100%; border-radius:7px; background:linear-gradient(90deg,#4f46e5,#7c3aed,#a855f7,#fbbf24);
          background-size:200% 100%; animation:xpShimmer 3s linear infinite; transition:width 0.8s ease; position:relative;
        }
        @keyframes xpShimmer { 0%{background-position:0% 50%;} 100%{background-position:200% 50%;} }
        .xp-bar-fill::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg,transparent 60%,rgba(255,255,255,0.25)); border-radius:7px; }
        .xp-bar-glow {
          position:absolute; left:0; top:-2px; bottom:-2px; width:8px; background:rgba(251,191,36,0.8);
          border-radius:50%; box-shadow:0 0 10px 3px rgba(251,191,36,0.6); animation:glowBlink 1.5s ease-in-out infinite;
        }
        @keyframes glowBlink { 0%,100%{opacity:0.7;} 50%{opacity:1;} }
        .xp-footer { display:flex; justify-content:space-between; margin-top:5px; }
        .xp-coins-txt { font-size:9px; color:rgba(167,139,250,0.7); letter-spacing:1px; }

        .missions-scroll { position:relative; z-index:10; padding:12px 12px 8px; }

        .section-header { display:flex; align-items:center; gap:8px; margin-bottom:10px; margin-top:4px; direction: rtl; }
        .section-header:not(:first-child) { margin-top:18px; }
        .section-header .section-line { flex:1; height:1px; }
        .section-line.left { background:linear-gradient(90deg,transparent,rgba(124,58,237,0.6)); }
        .section-line.right { background:linear-gradient(270deg,transparent,rgba(124,58,237,0.6)); }
        .section-badge { font-size:9px; font-weight:700; letter-spacing:2px; padding:4px 12px; border-radius:20px; white-space:nowrap; }
        .section-badge.regular { background:rgba(79,70,229,0.2); border:1px solid rgba(99,102,241,0.5); color:#a5b4fc; }
        .section-badge.special { background:rgba(251,191,36,0.12); border:1px solid rgba(251,191,36,0.4); color:#fbbf24; }

        .mission-card {
          background:rgba(15,5,40,0.9); border:1px solid rgba(124,58,237,0.3); border-radius:14px;
          padding:12px 14px 12px 12px; margin-bottom:10px; display:flex; gap:12px; align-items:center;
          position:relative; overflow:hidden; transition:border-color 0.2s, box-shadow 0.2s; direction: rtl;
        }
        .mission-card:hover { border-color:rgba(167,139,250,0.6); box-shadow:0 0 14px rgba(124,58,237,0.25); }
        .mission-card.special-card { border-color:rgba(251,191,36,0.25); }
        .mission-card.special-card:hover { border-color:rgba(251,191,36,0.55); box-shadow:0 0 14px rgba(251,191,36,0.2); }
        .mission-card::before { content:''; position:absolute; top:-20px; right:-20px; width:60px; height:60px; border-radius:50%; background:radial-gradient(ellipse,rgba(124,58,237,0.2),transparent 70%); pointer-events:none; }
        .mission-card.special-card::before { background:radial-gradient(ellipse,rgba(251,191,36,0.15),transparent 70%); }

        .mission-icon-wrap { width:42px; height:42px; flex-shrink:0; border-radius:12px; background:rgba(124,58,237,0.15); border:1px solid rgba(124,58,237,0.35); display:flex; align-items:center; justify-content:center; }
        .mission-card.special-card .mission-icon-wrap { background:rgba(251,191,36,0.1); border-color:rgba(251,191,36,0.3); }
        .mission-icon-wrap svg { width:22px; height:22px; }

        .mission-body { flex:1; min-width:0; text-align: right; }
        .mission-title { font-size:11px; font-weight:700; color:#e0d7ff; letter-spacing:0.5px; margin-bottom:4px; line-height:1.3; }
        .mission-card.special-card .mission-title { color:#fde68a; }
        .mission-desc { font-size:9px; color:rgba(167,139,250,0.7); letter-spacing:0.5px; line-height:1.5; font-family:'Orbitron',sans-serif; }

        .reward-bubble {
          flex-shrink:0; display:flex; flex-direction:column; align-items:center; justify-content:center; width:52px; height:52px; border-radius:50%; background:radial-gradient(ellipse at 35% 30%,rgba(253,230,138,0.25),rgba(245,158,11,0.1)); border:2px solid rgba(251,191,36,0.45); box-shadow:0 0 12px rgba(251,191,36,0.2); animation:bubblePulse 3s ease-in-out infinite;
        }
        @keyframes bubblePulse { 0%,100%{box-shadow:0 0 12px rgba(251,191,36,0.2);} 50%{box-shadow:0 0 20px rgba(251,191,36,0.4);} }
        .reward-num { font-size:16px; font-weight:900; color:#fbbf24; line-height:1; }
        .reward-label { font-size:7px; color:rgba(251,191,36,0.6); letter-spacing:0.5px; }

        /* 🟢 שדרוג הבר לבר צף, קבוע וממורכז ברמת מובייל מקצועית */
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
          flex-shrink: 0; 
        }
        
        .nav-items { display:flex; justify-content:space-around; align-items:center; }
        .nav-item { display:flex; flex-direction:column; align-items:center; gap:5px; cursor:pointer; padding:6px 8px; border-radius:14px; transition:all 0.25s; border:1px solid transparent; background:transparent; }
        .nav-item.active { background:linear-gradient(160deg,rgba(124,58,237,0.25),rgba(79,70,229,0.15)); border:1px solid rgba(167,139,250,0.55); box-shadow:0 0 14px rgba(124,58,237,0.3); }
        .nav-item:hover { background:rgba(124,58,237,0.15); }
        .nav-icon-3d { width:30px; height:30px; display:flex; align-items:center; justify-content:center; }
        .nav-label { font-family:'Orbitron',sans-serif; font-size:7.5px; color:#6b7280; letter-spacing:1px; text-transform:uppercase; }
        .nav-item.active .nav-label { color:#c4b5fd; }

        /* 🔥 שחזור פקודות האנימציה האותנטיות של נקודות הניאון למסך משימות התלמיד */
        .cyber-dots-purple, .cyber-dots-blue { position: absolute; inset: -5px; border-radius: 50%; pointer-events: none; }
        .cyber-dots-purple { animation: cyberSpinPurple 3s linear infinite; z-index: 6; }
        .cyber-dots-blue { animation: cyberSpinBlue 5s linear infinite reverse; z-index: 6; }
        .cyber-dots-purple::before { content: ''; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 8px; height: 8px; background: #8050ff; border-radius: 50%; box-shadow: 0 0 15px #8050ff, 0 0 30px #8050ff; }
        .cyber-dots-blue::before { content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 8px; height: 8px; background: #4080ff; border-radius: 50%; box-shadow: 0 0 15px #4080ff, 0 0 30px #4080ff; }

        @keyframes cyberSpinPurple { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes cyberSpinBlue { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <div className="app" id="missionApp">
        <div className="neon-border"></div>
        <StudentTopFade />

        {/* TOP BAR — קבוע: לוגו = רדיו, מונה אראגונים */}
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

        <div className="missions-scroll-wrap">
        {/* XP BAR SECTION */}
        <div className="xp-section">
          <div className="xp-header">
            <span className="xp-title">⚡ ARAGON XP</span>
            <span className="xp-level">LEVEL 3 — CADET</span>
          </div>
          <div className="xp-bar-track">
            {/* אחוז רוחב המד משתנה אוטומטית לפי המטבעות */}
            <div className="xp-bar-fill" id="xpFill" style={{ width: `${xpPercentage}%` }}>
              <div className="xp-bar-glow"></div>
            </div>
          </div>
          <div className="xp-footer">
            <span className="xp-coins-txt">{balance} / 25 מטבעות לרמה הבאה</span>
            <span className="xp-coins-txt">LEVEL 4 — RANGER ➜</span>
          </div>
        </div>

        {/* MISSIONS SCROLL */}
        <div className="missions-scroll">
          {/* REGULAR MISSIONS */}
          <div className="section-header">
            <div className="section-line left"></div>
            <div className="section-badge regular">📋 משימות קבועות</div>
            <div className="section-line right"></div>
          </div>

          {regularMissions.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#4a4a7a', fontSize: '11px', direction: 'rtl' }}>אין משימות קבועות פתוחות כרגע</div>
          ) : (
            regularMissions.map((m, idx) => (
              <div className="mission-card" key={m.id || idx}>
                <div className="mission-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                </div>
                <div className="mission-body">
                  <div className="mission-title">{m.title}</div>
                  <div className="mission-desc">{m.desc}</div>
                </div>
                <div className="reward-bubble">
                  <span className="reward-num">+{m.reward}</span>
                  <span className="reward-label">🪙</span>
                </div>
              </div>
            ))
          )}

          {/* SPECIAL CHALLENGES */}
          <div className="section-header">
            <div className="section-line left"></div>
            <div className="section-badge special">⚡ אתגרים מיוחדים</div>
            <div className="section-line right"></div>
          </div>

          {specialMissions.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#7a6a4a', fontSize: '11px', direction: 'rtl' }}>אין אתגרים מיוחדים פתוחים כרגע</div>
          ) : (
            specialMissions.map((m, idx) => (
              <div className="mission-card special-card" key={m.id || idx}>
                <div className="mission-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                </div>
                <div className="mission-body">
                  <div className="mission-title">{m.title}</div>
                  <div className="mission-desc">{m.desc}</div>
                </div>
                <div className="reward-bubble" style={{ borderColor: 'rgba(251,191,36,0.7)', boxShadow: '0 0 18px rgba(251,191,36,0.35)' }}>
                  <span className="reward-num">+{m.reward}</span>
                  <span className="reward-label">🪙</span>
                </div>
              </div>
            ))
          )}

          <div style={{ height: '8px' }}></div>
        </div>
        </div>

      </div>
    </div>
  );
}