import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
// ייבוא צינור התקשורת ל-Supabase
import { supabase } from '../../supabaseClient';
import InstructorHeroHeader, { INSTRUCTOR_HERO_STYLES } from '../../components/instructor/InstructorHeroHeader';
import { INSTRUCTOR_LAYOUT_STYLES } from '../../components/instructor/instructorLayoutStyles';
import { useAuth } from '../../context/AuthContext';
import { getLoggedUser } from '../../utils/authStorage';
import { getPushPermissionStatus, registerForPushNotifications } from '../../hooks/usePushNotifications';
import { authEmailFromUsername } from '../../utils/authEmail';

export default function InstructorProfile() {
  const navigate = useNavigate();
  const { logoutContext } = useAuth();

  // Modal Open/Close States
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  // States לטעינה דינמית מהשרת בענן
  const [instructorName, setInstructorName] = useState('מדריך אראגון');
  const [ilsBalance, setIlsBalance] = useState(0);
  const [stats, setStats] = useState({ groupsCount: 0, studentsCount: 0 });

  // 🟢 סטייט חדש לניהול היסטוריית הפעולות האמיתיות מהענן
  const [recentActions, setRecentActions] = useState([]);

  // 🛠️ סטייט ייעודי לניהול מודאל והיסטוריית תקלות חומרה בשטח של המדריך
  const [isFaultModalOpen, setIsFaultModalOpen] = useState(false);
  const [faultDescription, setFaultDescription] = useState('');
  const [myFaults, setMyFaults] = useState([]);
  const [loadingFaults, setLoadingFaults] = useState(true);
  const [faultGear, setFaultGear] = useState({ laptops: 0, tablets: 0, chargers: 0, mice: 0, routers: 0, suitcases: 0 });

  // 💻 סטייט ייעודי לארנק הציוד האישי של המדריך - מסונכרן אונליין מול Supabase!
  const [myGear, setMyGear] = useState({ laptops: 10, tablets: 0, chargers: 10, mice: 10, routers: 1, robots: 0 });

  // Password Validation Field States
  const [instructorUserId, setInstructorUserId] = useState(null);
  const [instructorAuthUserId, setInstructorAuthUserId] = useState(null);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');

  // Toast System State
  const [toast, setToast] = useState({ show: false, message: '' });
  const [pushStatus, setPushStatus] = useState('loading');
  const [pushBusy, setPushBusy] = useState(false);
  const [gearOpen, setGearOpen] = useState(false);
  const [faultsOpen, setFaultsOpen] = useState(false);

  const loggedUser = getLoggedUser() || '';

  const GEAR_ITEMS = [
    { key: 'laptops', label: 'מחשבים', icon: '💻' },
    { key: 'tablets', label: 'טאבלטים', icon: '📱' },
    { key: 'chargers', label: 'מטענים', icon: '🔌' },
    { key: 'mice', label: 'עכברים', icon: '🖱' },
    { key: 'routers', label: 'ראוטר', icon: '📶' },
    { key: 'suitcases', label: 'מזוודה', icon: '🧳' },
  ];

  // פונקציה לשליפת היסטוריית התקלות של המדריך הנוכחי מתוך Supabase
  const fetchMyFaultsData = async (fullName) => {
    try {
      if (!supabase) return;
      const { data, error } = await supabase
        .from('faults')
        .select('*')
        .order('id', { ascending: false });

      if (error) throw error;
      if (data) {
        const filtered = data.filter(f => f.reporter === fullName || f.reporter === loggedUser);
        setMyFaults(filtered);
      }
    } catch (err) {
      console.error("Error loading instructor faults history:", err);
    } finally {
      setLoadingFaults(false);
    }
  };

  // 🟢 פונקציה משודרגת: משיכת ארנק הציוד החי של המדריך משרתי הענן של Supabase
  const fetchMyGearFromCloud = async () => {
    try {
      if (!supabase) return;
      const { data, error } = await supabase
        .from('instructor_gear')
        .select('*')
        .eq('username', loggedUser)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // מתעלם משגיאת רשומה לא קיימת

      if (data) {
        setMyGear({
          laptops: data.laptops ?? 10,
          tablets: data.tablets ?? 0,
          chargers: data.chargers ?? 10,
          mice: data.mice ?? 10,
          routers: data.routers ?? 1,
          robots: data.robots ?? 0
        });
      }
    } catch (err) {
      console.error("Error fetching live gear from cloud table:", err);
    }
  };

  // פונקציה מורחבת לטעינת נתוני הפרופיל, הסטטיסטיקות ולוג הפעולות החי מהענן
  const fetchProfileData = async () => {
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('id, full_name, ils_balance, auth_user_id')
        .eq('username', loggedUser)
        .single();

      if (userData) {
        const fullName = userData.full_name || 'מדריך אראגון';
        setInstructorName(fullName);
        setIlsBalance(userData.ils_balance || 0);
        setInstructorUserId(userData.id);
        setInstructorAuthUserId(userData.auth_user_id || null);

        fetchMyFaultsData(fullName);

        // 2. חישוב דינמי ממוקד: שליפת הקבוצות שמשויכות למדריך זה בלבד
        const { data: dbGroups } = await supabase
          .from('groups')
          .select('id')
          .eq('instructor', fullName)
          .neq('is_active', false);

        if (dbGroups) {
          const groupsCount = dbGroups.length;
          const groupIds = dbGroups.map(g => g.id);

          if (groupIds.length > 0) {
            const { data: dbStudents } = await supabase
              .from('users')
              .select('id')
              .eq('role', 'student')
              .in('group_id', groupIds);

            setStats({
              groupsCount: groupsCount,
              studentsCount: dbStudents ? dbStudents.length : 0
            });
          } else {
            setStats({ groupsCount: 0, studentsCount: 0 });
          }
        }

        // 3. מנוע הלוג הדינמי
        const actionsPool = [];
        const timeOptions = { hour: '2-digit', minute: '2-digit' };

        const { data: recentOrders } = await supabase
          .from('orders')
          .select('*')
          .eq('instructor', fullName)
          .order('id', { ascending: false })
          .limit(4);

        if (recentOrders) {
          recentOrders.forEach(o => {
            let statusLabel = 'עודכן במערכת';
            let dotType = 'delivery';
            if (o.status === 'with_coach') { statusLabel = "התקבל אצלך לחלוקה 📦"; dotType = 'delivery'; }
            if (o.status === 'completed') { statusLabel = "נמסר לחניך בהצלחה 🎁"; dotType = 'gift'; }

            actionsPool.push({
              id: `order-${o.id}`,
              dateObj: new Date(o.created_at || Date.now()),
              dotClass: dotType,
              text: `פריט חנות: ${statusLabel} — ${o.student} (${o.product})`,
              time: o.created_at ? `היום, ${new Date(o.created_at).toLocaleTimeString('he-IL', timeOptions)}` : 'לאחרונה'
            });
          });
        }

        const { data: recentTasks } = await supabase
          .from('admin_tasks')
          .select('*')
          .or(`category.eq.student_mission,category.eq.student_broadcast`)
          .order('id', { ascending: false });

        if (recentTasks) {
          const myDispatchedTasks = recentTasks.filter(t => t.description?.includes(fullName)).slice(0, 4);
          
          myDispatchedTasks.forEach(t => {
            const isBroadcast = t.category === 'student_broadcast';
            actionsPool.push({
              id: `task-${t.id}`,
              dateObj: new Date(t.created_at || Date.now()),
              dotClass: isBroadcast ? 'coin' : 'task',
              text: isBroadcast ? `שידור הודעה לקבוצה: "${t.title}"` : `הענקת קווסט ומטבעות לחניך: "${t.title}"`,
              time: t.created_at ? `היום, ${new Date(t.created_at).toLocaleTimeString('he-IL', timeOptions)}` : 'לאחרונה'
            });
          });
        }

        actionsPool.sort((a, b) => b.dateObj - a.dateObj);
        setRecentActions(actionsPool.slice(0, 4));
      }
    } catch (err) {
      console.error("Error loading profile details and live actions log:", err);
    }
  };

  // 🟢 טעינה ועדכון של נתוני הפרופיל והתקציבים מענן Supabase
  useEffect(() => {
    fetchProfileData();
    fetchMyGearFromCloud(); // 🟢 שליפת הציוד מהענן מיד עם טעינת הדף
  }, [loggedUser]);

  const refreshPushStatus = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      setPushStatus('unsupported');
      return;
    }
    setPushStatus(await getPushPermissionStatus());
  }, []);

  useEffect(() => {
    refreshPushStatus();
  }, [refreshPushStatus]);

  const handleEnablePush = async () => {
    if (!loggedUser) {
      triggerToast('⚠️ לא מחובר למערכת');
      return;
    }
    setPushBusy(true);
    try {
      const result = await registerForPushNotifications(loggedUser);
      await refreshPushStatus();
      triggerToast(result.ok ? `✅ ${result.message}` : `⚠️ ${result.message}`);
    } finally {
      setPushBusy(false);
    }
  };

  const pushStatusLabel = {
    granted: 'פעיל — התראות מהאפליקציה מופעלות',
    denied: 'חסום — הפעל בהגדרות האייפון',
    prompt: 'לחץ להפעלת התראות מהאפליקציה',
    unavailable: 'הרץ מחדש את האפליקציה מ-Xcode',
    loading: 'בודק...',
    unsupported: 'זמין רק באפליקציה המותקנת',
  }[pushStatus] || pushStatus;

  // פונקציית שליחת תקלה חדשה לחמ"ל הלוגיסטי מתוך הפרופיל
  const handleFaultSubmit = async (e) => {
    e.preventDefault();

    const formattedGear = Object.entries(faultGear)
      .filter(([_, val]) => val > 0)
      .map(([key, val]) => `${GEAR_ITEMS.find(g => g.key === key)?.icon} ${GEAR_ITEMS.find(g => g.key === key)?.label} × ${val}`)
      .join(' | ');

    if (!formattedGear) {
      alert('⚠️ נא להזין לפחות פריט חומרה תקול אחד בספירה הידנית');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('faults')
        .insert([{
          reporter: instructorName,
          summary: formattedGear,
          description: faultDescription.trim() ? faultDescription.trim() : 'לא פורט',
          archived: false,
          is_task: false
        }])
        .select();

      if (error) throw error;

      if (data) {
        setMyFaults(prev => [data[0], ...prev]);
        setFaultDescription('');
        setFaultGear({ laptops: 0, tablets: 0, chargers: 0, mice: 0, routers: 0, suitcases: 0 });
        setIsFaultModalOpen(false);
        triggerToast('✅ התקלה שוגרה בהצלחה לחמ"ל לוגיסטיקה!');
      }
    } catch (err) {
      console.error(err);
      triggerToast('❌ שגיאה בשמירת התקלה בשרת');
    }
  };

  // Trigger Action Toast Feedback Alert
  const triggerToast = (msg) => {
    setToast({ show: true, message: msg });
    setTimeout(() => setToast({ show: false, message: '' }), 2800);
  };

  // 🔥 עדכון סיסמה אמיתי ומאובטח ישירות בתוך ה-Database בענן!
  const handleSavePass = async () => {
    const current = curPass.trim();
    const next = newPass.trim();
    const confirm = confPass.trim();

    if (!current || !next || !confirm) {
      triggerToast('⚠️ יש למלא את כל השדות');
      return;
    }
    if (next.length < 8) {
      triggerToast('⚠️ הסיסמה חייבת להכיל לפחות 8 תווים');
      return;
    }
    if (next !== confirm) {
      triggerToast('⚠️ הסיסמאות אינן תואמות');
      return;
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const authUser = authData?.user;
      if (!authUser || (instructorAuthUserId && authUser.id !== instructorAuthUserId)) {
        triggerToast('❌ אין חיבור מאובטח פעיל. התחבר מחדש ונסה שוב');
        return;
      }

      const authEmail = authUser.email
        || authEmailFromUsername(loggedUser, { userId: instructorUserId });
      if (!authEmail) {
        triggerToast('❌ לא ניתן לאמת את החשבון. פנה למנהל המערכת');
        return;
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: current,
      });
      if (verifyError) {
        triggerToast('❌ הסיסמה הנוכחית שגויה');
        return;
      }

      const { error: authUpdateError } = await supabase.auth.updateUser({ password: next });
      if (authUpdateError) {
        triggerToast('❌ עדכון סיסמת הכניסה נכשל');
        return;
      }

      setIsPassModalOpen(false);
      setCurPass('');
      setNewPass('');
      setConfPass('');
      triggerToast('✅ הסיסמה עודכנה בהצלחה!');
      
      await fetchProfileData();
    } catch (err) {
      console.error(err);
      triggerToast('❌ שגיאת תקשורת חריגה');
    }
  };

  const handleExecuteLogout = async () => {
    setIsLogoutModalOpen(false);
    await logoutContext();
    setIsLoggedOut(true);
  };

  if (isLoggedOut) {
    return (
      <div className="profile-main-container">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap');
          .profile-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; font-family: 'Orbitron', sans-serif; }
          .app-logout-screen { width: 390px; min-height: 860px; background: #05010f; border-radius: 24px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; box-shadow: 0 20px 50px rgba(0,0,0,0.8); border: 1.5px solid #1c1c30; }
        `}</style>
        <div className="app-logout-screen">
          <div style={{ fontSize: '48px' }}>👋</div>
          <div style={{ fontSize: '14px', color: '#a78bfa', letterSpacing: '2px' }}>להתראות!</div>
          <div style={{ fontSize: '10px', color: 'rgba(167,139,250,.5)', letterSpacing: '1px' }}>יצאת מחשבון המדריך בהצלחה</div>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{ marginTop: '12px', padding: '10px 24px', borderRadius: '12px', background: 'linear-gradient(135deg,#7c3aed,#4f46e5)', border: '1px solid rgba(167,139,250,.4)', color: '#e0d7ff', fontFamily: 'Orbitron,sans-serif', fontSize: '11px', cursor: 'pointer' }}
          >
            חזרה לעמוד הלוגין
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-main-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Heebo:wght@300;400;500;600;700;800;900&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');

        ${INSTRUCTOR_HERO_STYLES}
        ${INSTRUCTOR_LAYOUT_STYLES}
        
        .profile-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; }

        .avatar-section { display: flex; flex-direction: column; align-items: center; padding: 8px 0 4px; }
        .avatar-wrap { position: relative; width: 108px; height: 108px; margin-bottom: 12px; }
        .avatar-photo { width: 108px; height: 108px; border-radius: 50%; display: block; object-fit: cover; }
        .edit-btn { position: absolute; bottom: 2px; right: 2px; width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(#1a1840, #1a1840) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 2; color: #e9e4ff; box-shadow: 0 0 8px rgba(0,212,255,0.35); }
        .prof-name { font-size: 20px; font-weight: 800; color: #f7f4ff; margin-bottom: 3px; text-align: center; }
        .prof-role { font-size: 13px; font-weight: 600; color: #d4c6ff; text-align: center; }
        .prof-username { display: inline-flex; margin-top: 8px; padding: 3px 10px; border-radius: 7px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); color: #d4c6ff; font-size: 12px; font-weight: 700; letter-spacing: 0; direction: ltr; }

        .profile-hero { margin: 14px 16px 0; direction: rtl; background: none; border: 0; box-shadow: none; }
        .stats-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0; padding: 14px 0 0; background: transparent; border: 0; direction: rtl; }
        .stat-box { background: linear-gradient(#0c1020, #0c1020) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 14px; padding: 10px 6px; text-align: center; }
        .stat-val { font-size: 18px; font-weight: 800; color: #f7f4ff; margin-bottom: 2px; }
        .stat-lbl { font-size: 12px; font-weight: 700; color: #d4c6ff; }

        .divider { height: 1px; background: linear-gradient(90deg,transparent,#1e1e38,transparent); margin: 16px; }

        /* ─── 🟢 סגנונות סקשן ארנק הציוד האישי (עותק מנצח מעמוד חוגים) ─── */
        .gear-wallet-section, .fault-section { padding: 0 16px; margin-top: 12px; }
        .profile-fold { width: 100%; display: flex; align-items: center; gap: 12px; direction: rtl; text-align: right; cursor: pointer; border: 1px solid transparent; border-radius: 16px; padding: 12px 14px; background: linear-gradient(to left, #2563eb 0%, #5b21b6 24%, #140c28 52%, #050508 70%, #050508 100%) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; }
        .profile-fold-icon { width: 36px; height: 36px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.14); color: #d4c6ff; font-size: 18px; }
        .profile-fold-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .profile-fold-title { font-size: 15px; font-weight: 800; color: #f7f4ff; }
        .profile-fold-sub { margin-top: 2px; font-size: 12px; font-weight: 600; color: #d4c6ff; }
        .profile-fold-arrow { width: 22px; height: 22px; flex-shrink: 0; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); filter: drop-shadow(0 0 5px rgba(0, 212, 255, 0.55)); }
        .profile-fold.open .profile-fold-arrow { transform: rotate(180deg); }
        .profile-reveal { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.95s cubic-bezier(0.22, 1, 0.36, 1); }
        .profile-reveal.open { grid-template-rows: 1fr; }
        .profile-reveal-inner { min-height: 0; overflow: hidden; }
        .profile-panel { padding-top: 8px; transform: translateY(-8px); opacity: 0; transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease; }
        .profile-reveal.open .profile-panel { transform: translateY(0); opacity: 1; }
        .profile-reveal:not(.open) .profile-reveal-inner { pointer-events: none; }
        @media (prefers-reduced-motion: reduce) {
          .profile-reveal, .profile-panel, .profile-fold-arrow { transition: none; }
        }
        .ins-gear-compact { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; width: 100%; }
        .ins-gc-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px 4px; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; gap: 3px; }
        .ins-gc-lbl-wrap { display: flex; align-items: center; gap: 3px; font-size: 11px; color: #d4c6ff; font-weight: 700; }
        .ins-gc-val { font-size: 16px; font-weight: 800; color: #f7f4ff; }

        /* סגנונות סקשן תקלות ציוד מורחב למדריכים */
        .fast-fault-btn { width: 100%; padding: 10px; background: rgba(251,113,133,0.16); border: 1px solid rgba(251,113,133,0.55); border-radius: 12px; color: #ffe4ea; font-size: 13px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
        .fault-history-title { font-size: 12px; color: #d4c6ff; text-align: right; margin-top: 12px; margin-bottom: 8px; font-weight: 800; }
        .fault-history-list { display: flex; flex-direction: column; gap: 6px; max-height: 140px; overflow-y: auto; }
        .fault-history-item { display: flex; align-items: center; justify-content: space-between; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.1); padding: 8px 10px; border-radius: 10px; direction: rtl; }
        .fault-history-main { text-align: right; min-width: 0; flex: 1; margin-left: 8px; }
        .fault-history-summary { font-size: 12px; color: #f7f4ff; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .fault-history-desc { font-size: 11px; color: #d4c6ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
        .status-badge { font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 5px; white-space: nowrap; }
        .status-badge.wait { background: rgba(255,140,66,0.08); color: #ff8c42; border: 1px solid rgba(255,140,66,0.25); }
        .status-badge.done { background: rgba(0,229,160,0.08); color: #00e5a0; border: 1px solid rgba(0,229,160,0.25); }

        /* מודאל פתיחת תקלה למובייל */
        .ins-modal-ov { position: fixed; inset: 0; background: rgba(4,11,24,0.92); z-index: 9999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px); padding: 16px; }
        .ins-mbox { background: linear-gradient(155deg, #3b1d4a 0%, #24184f 60%, #1a3578 100%) padding-box, linear-gradient(135deg, #fb7185 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 18px; padding: 20px; width: 100%; max-width: 350px; direction: rtl; text-align: right; position: relative; }
        .ins-mbox::after { content: none; }
        .ins-modal-close { position: absolute; left: 14px; top: 14px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); border-radius: 8px; width: 26px; height: 26px; cursor: pointer; color: #f7f4ff; font-size: 14px; display: flex; align-items: center; justify-content: center; }
        .ins-mfl { font-size: 12px; color: #d4c6ff; font-weight: 700; }
        .ins-mfi, .ins-mfs { width: 100%; background: rgba(8,8,20,0.35); border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; color: #f7f4ff; padding: 8px 11px; font-size: 13px; outline: none; }
        .ins-mg-box { background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 6px; display: flex; flex-direction: column; gap: 2px; align-items: center; }
        .ins-mg-lbl { font-size: 11px; color: #d4c6ff; font-weight: 700; }
        .ins-mg-input { width: 100%; background: transparent; border: none; color: #f7f4ff; font-size: 15px; font-weight: 800; text-align: center; outline: none; }
        .ins-update-btn { width: 100%; padding: 10px; background: rgba(251,113,133,0.16); border: 1px solid rgba(251,113,133,0.55); border-radius: 12px; color: #ffe4ea; font-weight: 800; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
        .ins-mfr { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
        .ins-mini-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 14px; }

        .settings-list { padding: 12px 16px 0; direction: rtl; display: flex; flex-direction: column; gap: 8px; }
        .setting-row { position: relative; overflow: hidden; display: flex; align-items: center; gap: 12px; background: linear-gradient(to left, #2563eb 0%, #5b21b6 24%, #140c28 52%, #050508 70%, #050508 100%) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 16px; padding: 12px 14px; cursor: pointer; text-align: right; }
        .setting-row > * { position: relative; z-index: 1; }
        .setting-icon { width: 36px; height: 36px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.14); }
        .setting-body { flex: 1; min-width: 0; }
        .setting-title { font-size: 14px; color: #f7f4ff; font-weight: 800; margin-bottom: 2px; }
        .setting-sub { font-size: 12px; font-weight: 600; color: #d4c6ff; }
        .setting-arrow { width: 22px; height: 22px; flex-shrink: 0; filter: drop-shadow(0 0 5px rgba(0, 212, 255, 0.55)); }

        .logout-row .setting-title { color: #ffe4ea; }

        .activity-card { margin: 12px 16px 0; padding: 14px; direction: rtl; border: 1px solid transparent; border-radius: 18px; background: radial-gradient(80% 80% at 100% 0%, rgba(125,211,252,0.22) 0%, transparent 55%), linear-gradient(155deg, #1a3578 0%, #24184f 52%, #431d86 100%) padding-box, linear-gradient(135deg, #7dd3fc 0%, #8b5cf6 100%) border-box; box-shadow: inset 0 1px 0 rgba(255,255,255,0.14); }
        .act-header { padding: 0 0 8px; font-size: 15px; font-weight: 800; color: #f7f4ff; direction: rtl; text-align: right; }
        .act-list { direction: rtl; }
        .act-row { display: flex; align-items: flex-start; gap: 10px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right; }
        .act-row:last-child { border-bottom: none; }
        .act-text { font-size: 13px; font-weight: 700; color: #f7f4ff; line-height: 1.4; margin-bottom: 2px; }
        .act-time { font-size: 11px; font-weight: 600; color: #d4c6ff; }
        .act-line { width: 1px; flex: 1; background: rgba(255,255,255,0.14); margin-top: 4px; }
        .act-dot-wrap { display: flex; flex-direction: column; align-items: center; padding-top: 4px; }
        .act-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: #a78bfa; }
        .act-dot.coin { background: #fbbf24; }
        .act-dot.gift { background: #34d399; }
        .act-dot.task { background: #a78bfa; }
        .act-dot.delivery { background: #38bdf8; }
        .act-dot.security { background: #fb7185; }
        .act-body { flex: 1; min-width: 0; }
        .mactions { display: flex; gap: 8px; margin-top: 16px; }

        .modal-ov { position: fixed; inset: 0; background: rgba(0,0,10,.85); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; border-radius: 0; opacity: 0; pointer-events: none; transition: opacity .25s; }
        .modal-ov.open { opacity: 1; pointer-events: all; }
        
        .modal-sheet { background: linear-gradient(155deg, #1a3578 0%, #24184f 52%, #431d86 100%) padding-box, linear-gradient(135deg, #7dd3fc 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 20px; width: 350px; max-width: 100%; padding: 24px 20px; transform: scale(0.85); transition: transform .25s cubic-bezier(0.175, 0.885, 0.32, 1.275); direction: rtl; text-align: right; box-shadow: 0 20px 60px rgba(0,0,0,0.55); }
        .modal-ov.open .modal-sheet { transform: scale(1); }
        .mtitle { font-size: 16px; font-weight: 800; color: #f7f4ff; margin-bottom: 16px; display: flex; align-items: center; gap: 7px; }
        .mtitle i { font-size: 16px; color: #d4c6ff; }
        .mlabel { font-size: 12px; font-weight: 700; color: #d4c6ff; margin-bottom: 5px; margin-top: 12px; }
        .minput { width: 100%; background: rgba(8,8,20,0.35); border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 9px 12px; color: #f7f4ff; font-size: 13px; outline: none; text-align: left; direction: ltr; }
        .minput:focus { border-color: #a78bfa; }
        .mbtn-cancel { flex: 1; padding: 10px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.18); background: rgba(8,8,20,0.28); color: #d4c6ff; font-size: 13px; font-weight: 700; cursor: pointer; }
        .mbtn-save { flex: 1; padding: 10px; border-radius: 12px; border: 1px solid transparent; background: linear-gradient(135deg, #2563eb, #7c3aed) padding-box, linear-gradient(135deg, #7dd3fc, #c4b5fd) border-box; color: #f7f4ff; font-size: 13px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }

        .logout-modal .mtitle { color: #e05050; }
        .logout-modal .mtitle i { color: #c04040; }
        .logout-warning { font-size: 13px; color: #8080a0; line-height: 1.6; text-align: center; margin-bottom: 4px; }
        .mbtn-logout { flex: 1; padding: 10px; border-radius: 9px; border: 1px solid rgba(180,50,40,.4); background: rgba(160,40,30,.12); color: #d04040; font-family: 'Heebo', sans-serif; font-size: 13px; cursor: pointer; transition: all .2s; }
        .mbtn-logout:hover { background: rgba(160,40,30,.2); border-color: #c04040; }

        .toast { position: absolute; top: 200px; left: 50%; transform: translateX(-50%) translateY(-14px); background: linear-gradient(135deg,#1a2a18,#102010); border: 1px solid #20a060; border-radius: 12px; padding: 9px 16px; color: #30d090; font-size: 12px; font-family: 'Heebo', sans-serif; white-space: nowrap; z-index: 50; opacity: 0; pointer-events: none; transition: all .3s; display: flex; align-items: center; gap: 6px; direction: rtl; }
        .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

        .navbar { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 390px; max-width: 100%; background: #060610; border-top: 1px solid #14142a; padding: 9px 0 22px; display: flex; justify-content: space-around; align-items: center; z-index: 100; border-radius: 0 0 36px 36px; direction: rtl; box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.7); }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; padding: 4px 5px; border-radius: 9px; transition: all .15s; min-width: 40px; }
        .nav-item.active { background: rgba(80,48,170,.12); }
        .nav-item i { font-size: 19px; color: #2e2e4e; transition: color .15s; }
        .nav-item.active i { color: #8050ff; }
        .nav-label { font-size: 9px; color: #2e2e4e; letter-spacing: .4px; transition: color .15s; }
        .nav-item.active .nav-label { color: #8050ff; }
        @keyframes avatarSpin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
      `}</style>

      <div className="app" role="main">
        <h2 style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Profile Screen</h2>

        <InstructorHeroHeader pageLabel="פרופיל" />

        {/* PROFILE SCROLL ELEMENT */}
        <div className="scroll">
          <div className="profile-hero">
          <div className="avatar-section">
            <div className="avatar-wrap">
              <img className="avatar-photo" src="/instructor-avatar.png" alt="תמונת פרופיל" />
              <div className="edit-btn" onClick={() => triggerToast('📷 עריכת תמונת פרופיל פתוחה בפיתוח')}>
                <i className="ti ti-pencil" style={{ fontSize: '12px' }}></i>
              </div>
            </div>
            <div className="prof-name">{instructorName}</div>
            <div className="prof-role">מדריך בכיר · אראגון</div>
            <div className="prof-username">{loggedUser}</div>
          </div>

          <div className="stats-row">
            <div className="stat-box">
              <div className="stat-val">{stats.groupsCount}</div>
              <div className="stat-lbl">קבוצות</div>
            </div>
            <div className="stat-box">
              <div className="stat-val">{stats.studentsCount}</div>
              <div className="stat-lbl">תלמידים</div>
            </div>
            <div className="stat-box">
              <div className="stat-val">{ilsBalance}₪</div>
              <div className="stat-lbl">בונוס</div>
            </div>
          </div>
          </div>

          <div className="gear-wallet-section">
            <button className={`profile-fold${gearOpen ? ' open' : ''}`} type="button" aria-expanded={gearOpen} onClick={() => setGearOpen((open) => !open)}>
              <span className="profile-fold-icon" aria-hidden="true"><i className="ti ti-briefcase"></i></span>
              <span className="profile-fold-copy">
                <span className="profile-fold-title">הציוד שלי</span>
                <span className="profile-fold-sub">רשימת הציוד שיש ברשותי</span>
              </span>
              <svg className="profile-fold-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8.5 L12 15.5 L19 8.5" fill="none" stroke="url(#insProfileArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className={`profile-reveal${gearOpen ? ' open' : ''}`}>
              <div className="profile-reveal-inner" inert={!gearOpen}>
                <div className="profile-panel">
                  <div className="ins-gear-compact">
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>💻</span><span>מחשבים</span></div><span className="ins-gc-val">{myGear.laptops}</span></div>
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>📱</span><span>טאבלטים</span></div><span className="ins-gc-val">{myGear.tablets}</span></div>
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>🔌</span><span>מטענים</span></div><span className="ins-gc-val">{myGear.chargers}</span></div>
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>🖱️</span><span>עכברים</span></div><span className="ins-gc-val">{myGear.mice}</span></div>
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>📶</span><span>ראוטר</span></div><span className="ins-gc-val">{myGear.routers}</span></div>
                    <div className="ins-gc-cell"><div className="ins-gc-lbl-wrap"><span>🤖</span><span>רובוטים</span></div><span className="ins-gc-val">{myGear.robots || 0}</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="fault-section">
            <button className={`profile-fold${faultsOpen ? ' open' : ''}`} type="button" aria-expanded={faultsOpen} onClick={() => setFaultsOpen((open) => !open)}>
              <span className="profile-fold-icon" aria-hidden="true"><i className="ti ti-tool"></i></span>
              <span className="profile-fold-copy">
                <span className="profile-fold-title">התקלות שלי</span>
                <span className="profile-fold-sub">יש לך תקלה בציוד? אנחנו כאן כדי לפתור</span>
              </span>
              <svg className="profile-fold-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8.5 L12 15.5 L19 8.5" fill="none" stroke="url(#insProfileArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className={`profile-reveal${faultsOpen ? ' open' : ''}`}>
              <div className="profile-reveal-inner" inert={!faultsOpen}>
                <div className="profile-panel">
                  <button type="button" className="fast-fault-btn" onClick={() => setIsFaultModalOpen(true)}>
                    <i className="ti ti-tool"></i> פתיחת תקלה במערכת
                  </button>
                  <div className="fault-history-title">היסטוריית תקלות</div>
                  <div className="fault-history-list">
                    {loadingFaults ? (
                      <div style={{ fontSize: '12px', color: '#d4c6ff', padding: '6px 0', textAlign: 'right' }}>טוען היסטוריית דיווחים...</div>
                    ) : myFaults.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#d4c6ff', padding: '6px 0', textAlign: 'right' }}>טרם דיווחת על חומרה תקולה</div>
                    ) : (
                      myFaults.map(f => (
                        <div key={f.id} className="fault-history-item">
                          <div className="fault-history-main">
                            <div className="fault-history-summary">{f.summary}</div>
                            <div className="fault-history-desc">{f.description}</div>
                          </div>
                          <span className={`status-badge ${f.archived ? 'done' : 'wait'}`}>
                            {f.archived ? '✓ בוצע' : '⏳ ממתין'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="settings-list">
            <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
              <defs>
                <linearGradient id="insProfileArrowGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="setting-row" onClick={() => setIsPassModalOpen(true)}>
              <div className="setting-icon purple"><i className="ti ti-lock" style={{ color: '#9060cc', fontSize: '17px' }}></i></div>
              <div className="setting-body">
                <div className="setting-title">🔒 אבטחה ושינוי סיסמה</div>
                <div className="setting-sub">עדכון סיסמת כניסה בענן</div>
              </div>
              <svg className="setting-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="url(#insProfileArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div
              className="setting-row"
              onClick={handleEnablePush}
              style={{
                opacity: pushStatus === 'unsupported' || pushStatus === 'granted' ? 0.75 : 1,
                pointerEvents: pushBusy || pushStatus === 'unsupported' || pushStatus === 'granted' ? 'none' : 'auto',
              }}
            >
              <div className="setting-icon blue"><i className="ti ti-bell" style={{ color: '#5080cc', fontSize: '17px' }}></i></div>
              <div className="setting-body">
                <div className="setting-title">התראות והתאמות</div>
                <div className="setting-sub">{pushBusy ? 'מפעיל...' : pushStatusLabel}</div>
              </div>
              <svg className="setting-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="url(#insProfileArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="setting-row logout-row" onClick={() => setIsLogoutModalOpen(true)}>
              <div className="setting-icon red"><i className="ti ti-door-exit" style={{ color: '#c04040', fontSize: '17px' }}></i></div>
              <div className="setting-body">
                <div className="setting-title">🚪 התנתקות מהחשבון</div>
                <div className="setting-sub">יציאה מהמערכת בצורה בטוחה</div>
              </div>
              <svg className="setting-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="url(#insProfileArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <div className="activity-card">
          <div className="act-header">היסטוריית פעולות אחרונות</div>
          <div className="act-list">
            {recentActions.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: '#3a3a5a', textAlign: 'center', padding: '10px 0' }}>אין פעולות אחרונות להצגה</div>
            ) : (
              recentActions.map(act => (
                <div key={act.id} className="act-row">
                  <div className="act-dot-wrap">
                    <div className={`act-dot ${act.dotClass}`}></div>
                    <div className="act-line"></div>
                  </div>
                  <div className="act-body">
                    <div className="act-text">{act.text}</div>
                    <div className="act-time">{act.time}</div>
                  </div>
                </div>
              ))
            )}
          </div>
          </div>

          <div style={{ height: '12px' }}></div>
        </div>

        {/* MODAL SHEET: SECURITY CONTROL PASSWORD */}
        <div className={`modal-ov ${isPassModalOpen ? 'open' : ''}`} onClick={(e) => e.target.className === 'modal-ov open' && setIsPassModalOpen(false)}>
          <div className="modal-sheet">
            <div className="mtitle"><i className="ti ti-lock"></i>אבטחה ושינוי סיסמה בשרת</div>
            <div className="mlabel">סיסמה נוכחית</div>
            <input className="minput" type="password" placeholder="הכנס סיסמה נוכחית" value={curPass} onChange={(e) => setCurPass(e.target.value)}/>
            <div className="mlabel">סיסמה חדשה</div>
            <input className="minput" type="password" placeholder="סיסמה חדשה (מינימום 8 תווים)" value={newPass} onChange={(e) => setNewPass(e.target.value)}/>
            <div className="mlabel">אישור סיסמה חדשה</div>
            <input className="minput" type="password" placeholder="חזור על הסיסמה החדשה" value={confPass} onChange={(e) => setConfPass(e.target.value)}/>
            <div className="mactions">
              <button className="mbtn-cancel" type="button" onClick={() => setIsPassModalOpen(false)}>ביטול</button>
              <button className="mbtn-save" type="button" onClick={handleSavePass}><i className="ti ti-shield-check" style={{ fontSize: '13px' }}></i>שמור סיסמה</button>
            </div>
          </div>
        </div>

        {/* MODAL SHEET: LOGOUT RE-CONFIRMATION SHEET */}
        <div className={`modal-ov ${isLogoutModalOpen ? 'open' : ''}`} onClick={(e) => e.target.className === 'modal-ov open' && setIsLogoutModalOpen(false)}>
          <div className="modal-sheet logout-modal">
            <div className="mtitle"><i className="ti ti-door-exit"></i>התנתקות מהחשבון</div>
            <div className="logout-warning">האם אתה בטוח שברצונך להתנתק?<br />תצטרך להתחבר מחדש בפעם הבאה.</div>
            <div className="mactions" style={{ marginTop: '18px' }}>
              <button className="mbtn-cancel" type="button" onClick={() => setIsLogoutModalOpen(false)}>בטל</button>
              <button className="mbtn-logout" type="button" onClick={handleExecuteLogout}>🚪 כן, התנתק</button>
            </div>
          </div>
        </div>

        {/* ─── 🟢 מודאל פתיחת תקלה מהיר למובייל ─── */}
        {isFaultModalOpen && (
          <div className="ins-modal-ov" onClick={(e) => e.target.className === 'ins-modal-ov' && setIsFaultModalOpen(false)}>
            <div className="ins-mbox">
              <button type="button" className="ins-modal-close" onClick={() => setIsFaultModalOpen(false)}>×</button>
              
              <div className="modal-head" style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '10px', marginBottom: '14px' }}>
                <div className="modal-title-text" style={{ fontSize: '16px', color: '#ffe4ea', fontWeight: '800' }}>🛠️ דיווח חומרה תקולה לחמ"ל</div>
                <div className="modal-subtitle-text" style={{ fontSize: '12px', color: '#d4c6ff', marginTop: '2px' }}>הגורם המדווח: {instructorName}</div>
              </div>

              <form onSubmit={handleFaultSubmit}>
                <div className="ins-mfr">
                  <label className="ins-mfl" style={{ color: 'rgba(255,255,255,0.6)' }}>פרט מה התקלה (מלל חופשי)</label>
                  <textarea 
                    className="ins-mfi" 
                    rows="3"
                    required
                    style={{ height: '70px', resize: 'none', padding: '8px', background: 'rgba(8,8,20,0.35)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '10px', color: '#f7f4ff', fontSize: '13px' }}
                    placeholder="למשל: ספק כוח שבור, מסך לא נדלק..."
                    value={faultDescription}
                    onChange={(e) => setFaultDescription(e.target.value)}
                  />
                </div>

                <div style={{ fontSize: '11px', color: '#ff4560', fontWeight: '700', marginBottom: '6px', textTransform: 'uppercase' }}>כמויות חומרה תקולה בספירה ידנית</div>
                
                <div className="ins-mini-grid">
                  {GEAR_ITEMS.map(g => (
                    <div key={g.key} className="ins-mg-box">
                      <span className="ins-mg-lbl">{g.icon} {g.label}</span>
                      <input 
                        className="ins-mg-input" 
                        type="number" 
                        min="0" 
                        value={faultGear[g.key]} 
                        onChange={(e) => setFaultGear({ ...faultGear, [g.key]: parseInt(e.target.value, 10) || 0 })} 
                      />
                    </div>
                  ))}
                </div>

                <div className="mf2" style={{ marginTop: '14px', gap: '8px' }}>
                  <button type="button" className="mbtn-cancel" style={{ padding: '8px 16px', fontSize: '12.5px', borderRadius: '6px' }} onClick={() => setIsFaultModalOpen(false)}>ביטול</button>
                  <button className="ins-update-btn" type="submit" style={{ flex: 1, padding: '8px 16px' }}>
                    <i className="ti ti-tool"></i> שגר תקלה לחמ"ל
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* FEEDBACK APP ACTION TOAST WINDOW */}
        <div className={`toast ${toast.show ? 'show' : ''}`} id="toast">
          <i className="ti ti-check" style={{ color: '#20c080' }}></i>
          <span id="toastTxt">{toast.message}</span>
        </div>

        {/* BOTTOM GLOBAL NAVBAR SYSTEM CONTROL */}
      </div>
    </div>
  );
}