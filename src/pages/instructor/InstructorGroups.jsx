import React, { useState, useEffect } from 'react';
import InstructorHeroHeader, { INSTRUCTOR_HERO_STYLES } from '../../components/instructor/InstructorHeroHeader';
import { INSTRUCTOR_LAYOUT_STYLES } from '../../components/instructor/instructorLayoutStyles';
import { useAuth } from '../../context/AuthContext';
import { getLoggedUser } from '../../utils/authStorage';
import { fetchInstructorGroups } from '../../utils/instructorGroups';
// ייבוא צינור התקשורת ל-Supabase
import { supabase } from '../../supabaseClient';
import { provisionAuthUsers } from '../../utils/provisionAuth';
import { hebrewUsernameFromFullName } from '../../utils/hebrewUsername';
import { isActiveTrialLead, registerTrialLead } from '../../utils/trialLeads';
import { LiquidGlass } from '../../components/ui/apple-tahoe-liquid-glass-button';
import {
  COIN_AWARD_PRESETS,
  DEFAULT_COIN_EARN_CAP,
  grantRequiresApproval,
} from '../../constants/coins';

const COIN_AWARD_ICONS = {
  'תלמיד מצטיין': 'ti-trophy',
  'חבר מביא חבר': 'ti-user-plus',
  'עזרה לזולת': 'ti-heart',
  'עזרה למדריך': 'ti-school',
};

const GLASS_TONES = {
  green: 'radial-gradient(circle at 28% 12%, rgba(255,255,255,0.48), transparent 40%), linear-gradient(165deg, #6ee7b7 0%, #10b981 55%, #047857 100%)',
  yellow: 'radial-gradient(circle at 28% 12%, rgba(255,255,255,0.62), transparent 40%), linear-gradient(165deg, #fef9c3 0%, #facc15 50%, #eab308 100%)',
};

function GlassButton({ tone = 'green', radius = 16, className = '', children, ...props }) {
  return (
    <LiquidGlass
      asChild
      material="clear"
      appearance="dark"
      refraction={16}
      bezel={10}
      blur={0}
      saturation={1.4}
      brightness={1.05}
      className={className}
      style={{ background: GLASS_TONES[tone] || GLASS_TONES.green, borderRadius: radius }}
    >
      <button type="button" {...props}>{children}</button>
    </LiquidGlass>
  );
}

export default function InstructorGroups() {
  const { user: authUser } = useAuth();
  const loggedUser = authUser || getLoggedUser();

  // Reactive Control States
  const [searchQuery, setSearchQuery] = useState('');
  const [openGroupId, setOpenGroupId] = useState(null);
  const [openTrialGroupId, setOpenTrialGroupId] = useState(null);
  const [manualTrialGroupId, setManualTrialGroupId] = useState(null);
  const [manualTrialRows, setManualTrialRows] = useState([{ studentName: '', grade: '', parentPhone: '', parentName: '', needsPickup: false }]);
  const [isModalOpen, setIsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState(''); // '' | 'coins' | 'task' | 'edit'
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [taskInputText, setTaskInputText] = useState('');
  const [editNameInput, setEditNameInput] = useState(''); // סטייט חדש לעריכת שם תצוגה
  
  // שם המדריך המחובר והשם המלא שלו מהענן
  const [instructorName, setInstructorName] = useState('');

  // States עבור מודאל יצירת תלמידים מרובה
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkTargetGroup, setBulkTargetGroup] = useState(null);
  const [bulkInputText, setBulkInputText] = useState('');
  const [generatedResults, setGeneratedResults] = useState(null); 

  // Toast Alert System State
  const [toast, setToast] = useState({ show: false, message: '' });

  // בסיס נתוני הקבוצות המרכזי - ייטען דינמית מהשרת בלייב!
  const [groupsData, setGroupsData] = useState([]);

  // סטייט לשמירת נתוני הקייטנות המשובצות למדריך מהענן
  const [campsData, setCampsData] = useState([]);

  // פונקציה מרכזית למשיכת כל התלמידים מהענן וחלוקתם לקבוצות שלהם בלייב
  const fetchLiveGroupsAndStudents = async () => {
    if (!loggedUser) return;

    try {
      const { userData, groups: dbGroups } = await fetchInstructorGroups(supabase, loggedUser);
      if (!userData) return;

      setInstructorName(userData.full_name || userData.username);

      const colorPresets = ['green', 'blue', 'purple', 'amber'];
      const DAYS_MAP = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];

      const minToHourStr = (m) => {
        const h = Math.floor(m / 60);
        const mm = m % 60;
        return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      };

      const liveGroups = (dbGroups || []).map((g, idx) => ({
        id: g.id,
        color: colorPresets[idx % colorPresets.length],
        name: g.name,
        school: g.venue,
        city: g.city,
        isActive: g.is_active !== false,
        day: DAYS_MAP[g.day] || 'ראשון',
        time: `${minToHourStr(g.start_min || 960)}–${minToHourStr((g.start_min || 960) + (g.dur || 60))}`,
        grades: g.grades || "ד'",
        count: 0,
        students: [],
        trialLeads: []
      }));

      if (liveGroups.length > 0) {
          const groupIds = liveGroups.map(lg => lg.id);
          const [{ data: dbStudents }, { data: pendingReqs, error: pendingErr }, { data: dbTrialLeads }] = await Promise.all([
            supabase
              .from('users')
              .select('id, username, password, full_name, coins, coin_earn_cap, group_id')
              .eq('role', 'student')
              .in('group_id', groupIds),
            supabase
              .from('coin_grant_requests')
              .select('student_id')
              .eq('status', 'pending'),
            supabase
              .from('trial_leads')
              .select('id, student_full_name, parent_name, parent_phone, student_grade, needs_pickup_from_after_school, status, attended_trial, attended_marked_at, group_id')
              .in('group_id', groupIds)
              .order('created_at', { ascending: false }),
          ]);

          const pendingStudentIds = pendingErr
            ? new Set()
            : new Set((pendingReqs || []).map((r) => r.student_id));

          if (dbStudents) {
            dbStudents.forEach(st => {
              const foundGroup = liveGroups.find(g => g.id === Number(st.group_id));
              if (foundGroup) {
                const parts = st.full_name?.trim().split(' ') || [];
                const initials = parts.length >= 2 ? parts[0][0] + parts[1][0] : st.username.slice(0, 2);

                foundGroup.students.push({
                  id: st.id,
                  name: st.full_name || st.username,
                  coins: st.coins || 0,
                  coinEarnCap: st.coin_earn_cap ?? DEFAULT_COIN_EARN_CAP,
                  groupName: `${foundGroup.school} — ${foundGroup.name}`,
                  hasPendingApproval: pendingStudentIds.has(st.id),
                  initials: initials,
                  username: st.username,
                  password: st.password || '12345678'
                });
              }
            });
          }

          (dbTrialLeads || []).forEach((lead) => {
            if (!isActiveTrialLead(lead)) return;
            const foundGroup = liveGroups.find((g) => g.id === Number(lead.group_id));
            if (foundGroup) {
              foundGroup.trialLeads.push(lead);
            }
          });
        }

      liveGroups.forEach(g => {
        g.count = g.students.length;
        g.students.sort((a, b) => a.name.localeCompare(b.name, 'he'));
      });

      setGroupsData(liveGroups);

      const { data: dbCamps } = await supabase
        .from('camp_compounds')
        .select('room_type, senior_instructor, temp_instructor, camps (*)');

      if (dbCamps) {
        const instructorFullName = userData.full_name || '';
        const mappedCamps = dbCamps
          .filter(c => c.camps && (c.senior_instructor === instructorFullName || c.temp_instructor === instructorFullName))
          .map(c => ({
            id: c.camps.id,
            title: c.camps.title,
            roomType: c.room_type,
            startDate: new Date(c.camps.start_date).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }),
            endDate: new Date(c.camps.end_date).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }),
            netHours: c.camps.net_hours,
            manager: c.camps.manager
          }));
        setCampsData(mappedCamps);
      } else {
        setCampsData([]);
      }

    } catch (err) {
      console.error("Unexpected sync error:", err);
    }
  };

  // הרצת המשיכה הראשונית כשהמסך עולה
  useEffect(() => {
    fetchLiveGroupsAndStudents();
  }, [loggedUser]);

  // מנהל יצירת שמות משתמש בעברית מלאה חסין כפילויות
  const generateUniqueUsername = (fullName, takenUsernames) => {
    const baseUsername = hebrewUsernameFromFullName(fullName);
    let finalUsername = baseUsername;
    let counter = 1;
    
    while (takenUsernames.includes(finalUsername)) {
      finalUsername = `${baseUsername}${counter}`; 
      counter++;
    }
    
    return finalUsername;
  };

  const handleOpenBulkModal = (group, e) => {
    e.stopPropagation();
    setBulkTargetGroup(group);
    setBulkInputText('');
    setGeneratedResults(null);
    setIsBulkModalOpen(true);
  };

  const handleCreateBulkStudents = async () => {
    if (!bulkInputText.trim()) return;

    const lines = bulkInputText.split('\n').filter(line => line.trim());
    
    const { data: allUsers } = await supabase.from('users').select('username');
    const allExistingUsernames = allUsers?.map(u => u.username) || [];

    // ── 🎯 תיקון סופי סגור לחלוטין ללא רווחים מיותרים! ──
    const newStudentsPoolForDB = [];
    const localResultsToShow = [];

    lines.forEach(fullName => {
      const currentTakenPool = [...allExistingUsernames, ...newStudentsPoolForDB.map(u => u.username)];
      const uniqueUsername = generateUniqueUsername(fullName, currentTakenPool);
      
      newStudentsPoolForDB.push({
        username: uniqueUsername,
        password: '12345678',
        role: 'student',
        coins: 0,
        group_id: bulkTargetGroup.id,
        full_name: fullName.trim(),
        subscription_status: bulkTargetGroup.isActive ? 'active' : 'inactive',
      });

      localResultsToShow.push({
        name: fullName.trim(),
        username: uniqueUsername,
        password: '12345678'
      });
    });

    const { data: createdStudents, error } = await supabase
      .from('users')
      .insert(newStudentsPoolForDB)
      .select('id');

    if (error) {
      console.error("Bulk insert failed:", error.message);
      alert("תקלה ברישום התלמידים לענן. נא לנסות שוב.");
      return;
    }

    try {
      await provisionAuthUsers((createdStudents || []).map((u) => u.id));
    } catch (authErr) {
      console.error(authErr);
      triggerToast('התלמידים נוצרו, אך חלק מסנכרון Auth נכשל');
    }

    await fetchLiveGroupsAndStudents();
    setGeneratedResults(localResultsToShow);
    triggerToast(`🎉 נוצרו ${localResultsToShow.length} תלמידים חדשים בעברית בענן!`);
  };

  const triggerToast = (msg) => {
    setToast({ show: true, message: msg });
    setTimeout(() => setToast({ show: false, message: '' }), 2800);
  };

  const handleToggleGroup = (id) => {
    setOpenGroupId(openGroupId === id ? null : id);
  };

  const handleToggleTrialList = (groupId, e) => {
    if (e) e.stopPropagation();
    setOpenTrialGroupId((prev) => {
      const next = prev === groupId ? null : groupId;
      if (next !== groupId) setManualTrialGroupId(null);
      return next;
    });
  };

  const handleToggleManualTrialCreate = (groupId, e) => {
    if (e) e.stopPropagation();
    setManualTrialGroupId((prev) => (prev === groupId ? null : groupId));
    setManualTrialRows([{ studentName: '', grade: '', parentPhone: '', parentName: '' }]);
  };

  const trialStatusLabel = (status) => {
    if (status === 'before_class') return 'לפני שיעור';
    if (status === 'after_class') return 'אחרי שיעור';
    if (status === 'thinking') return 'חושב';
    if (status === 'not_interested') return 'לא מעוניין';
    if (status === 'registered') return 'נרשם';
    return status || 'לא הוגדר';
  };

  const formatAttendanceDate = (isoDate) => {
    if (!isoDate) return '';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const handleMarkTrialAttendance = async (lead, attended) => {
    if (!lead?.id) return;

    if (lead.attended_trial && !attended) {
      const ok = window.confirm(
        'האם אתה בטוח שאתה רוצה להסיר את סימון הנוכחות ? פעולה זו תשנה את תאריך הנוכחות של התלמיד | תזכורת : לכל תלמיד יש אישור לנוכחות אחת בלבד'
      );
      if (!ok) return;
    }

    try {
      const { error } = await supabase
        .from('trial_leads')
        .update({
          attended_trial: attended,
          status: attended ? 'after_class' : 'before_class',
          updated_by: loggedUser || null,
        })
        .eq('id', lead.id);

      if (error) {
        console.error(error);
        alert('לא הצלחתי לעדכן נוכחות תלמיד ניסיון');
        return;
      }

      await fetchLiveGroupsAndStudents();
      triggerToast(attended ? '✅ נוכחות סומנה · אחרי שיעור' : 'הסימון הוסר · לפני שיעור');
    } catch (err) {
      console.error(err);
      alert('שגיאה בעדכון נוכחות');
    }
  };

  const handleManualTrialRowChange = (idx, field, value) => {
    setManualTrialRows((prev) => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const handleAddManualTrialRow = () => {
    setManualTrialRows((prev) => [...prev, { studentName: '', grade: '', parentPhone: '', parentName: '', needsPickup: false }]);
  };

  const handleRemoveManualTrialRow = (idx) => {
    setManualTrialRows((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev);
  };

  const handleCreateManualTrialLeads = async (group) => {
    const rows = manualTrialRows.filter((r) => r.studentName.trim());
    if (!rows.length) {
      alert('נא להזין לפחות שם תלמיד אחד');
      return;
    }

    let okCount = 0;
    const errors = [];
    for (const row of rows) {
      const result = await registerTrialLead({
        groupId: group.id,
        studentFullName: row.studentName,
        studentGrade: row.grade,
        parentName: row.parentName,
        parentPhone: row.parentPhone,
        needsPickup: Boolean(row.needsPickup),
        sourceChannel: 'phone',
        createdBy: loggedUser || null,
      });
      if (result.ok) okCount += 1;
      else errors.push(`${row.studentName.trim()}: ${result.error}`);
    }

    await fetchLiveGroupsAndStudents();
    setManualTrialRows([{ studentName: '', grade: '', parentPhone: '', parentName: '', needsPickup: false }]);
    setManualTrialGroupId(null);

    if (okCount && !errors.length) {
      triggerToast(`✅ נוספו ${okCount} שיעורי ניסיון`);
    } else if (okCount && errors.length) {
      triggerToast(`נוספו ${okCount}, חלק נכשלו: ${errors[0]}`, true);
    } else {
      alert(errors[0] || 'יצירת שיעורי ניסיון נכשלה');
    }
  };

  const handleOpenModal = (student) => {
    setSelectedStudent(student); 
    setEditNameInput(student.name); 
    setActivePanel('');
    setTaskInputText('');
    setIsOpen(true);
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    setActivePanel('');
  };

  const handleTogglePanel = (panelType) => {
    setActivePanel(activePanel === panelType ? '' : panelType);
  };

  const applyCoinGrant = async (newCoinsTotal) => {
    const { error } = await supabase
      .from('users')
      .update({ coins: newCoinsTotal })
      .eq('id', selectedStudent.id);

    if (error) throw error;
    await fetchLiveGroupsAndStudents();
    handleCloseModal();
  };

  const submitCoinApprovalRequest = async ({ amount, emoji, label, reasonType }) => {
    const { data: existing } = await supabase
      .from('coin_grant_requests')
      .select('id')
      .eq('student_id', selectedStudent.id)
      .eq('status', 'pending')
      .maybeSingle();

    if (existing) {
      triggerToast('⏳ כבר קיימת בקשה ממתינה לאישור עבור תלמיד זה');
      return;
    }

    const balanceBefore = selectedStudent.coins;
    const balanceAfter = balanceBefore + amount;
    const earnCap = selectedStudent.coinEarnCap ?? DEFAULT_COIN_EARN_CAP;
    const thresholdCrossed = reasonType === 'friend_referral'
      ? null
      : (balanceAfter > earnCap ? earnCap : null);

    const { error } = await supabase.from('coin_grant_requests').insert([{
      student_id: selectedStudent.id,
      student_username: selectedStudent.username,
      student_full_name: selectedStudent.name,
      group_name: selectedStudent.groupName || '—',
      instructor_username: loggedUser,
      instructor_name: instructorName,
      amount,
      reason_type: reasonType,
      reason_label: label,
      reason_emoji: emoji,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      threshold_crossed: thresholdCrossed,
      status: 'pending',
    }]);

    if (error) {
      console.error('Error submitting coin approval:', error.message);
      alert('תקלה בשליחת הבקשה לאישור הנהלה.');
      return;
    }

    await fetchLiveGroupsAndStudents();
    handleCloseModal();
    if (reasonType === 'friend_referral') {
      triggerToast(`🤝 בקשת חבר מביא חבר נשלחה לאישור הנהלה (${selectedStudent.name})`);
    } else {
      triggerToast(`⏳ המענק נשלח לאישור הנהלה — התלמיד הגיע לתקרת ${earnCap} מטבעות`);
    }
  };

  const handleGiveCoins = async ({ amount, emoji, label, reasonType }) => {
    const needsApproval = grantRequiresApproval({
      balance: selectedStudent.coins,
      amount,
      earnCap: selectedStudent.coinEarnCap,
      reasonType,
    });

    try {
      if (needsApproval) {
        await submitCoinApprovalRequest({ amount, emoji, label, reasonType });
        return;
      }

      await applyCoinGrant(selectedStudent.coins + amount);
      triggerToast(`${emoji} ${amount} מטבעות הוענקו ל-${selectedStudent.name}!`);
    } catch (err) {
      console.error(err);
      alert('תקלה בעדכון המטבעות.');
    }
  };

  const handleUpdateStudentName = async () => {
    if (!editNameInput.trim()) { alert('נא להזין שם תקין'); return; }
    
    try {
      const { error } = await supabase
        .from('users')
        .update({ full_name: editNameInput.trim() })
        .eq('id', selectedStudent.id);

      if (error) throw error;

      await fetchLiveGroupsAndStudents();
      handleCloseModal();
      triggerToast('✏️ שם התלמיד עודכן בריאל-טיים!');
    } catch (err) {
      console.error("Error updating name:", err);
      alert('תקלה בעדכון השם בענן.');
    }
  };

  const handleDeleteStudent = async () => {
    if (!window.confirm(`⚠️ אזהרה קריטית! האם למחוק לחלוטין את ${selectedStudent.name} מהחוג ומבסיס הנתונים? פעולה זו סופית ולא ניתנת לביטול!`)) return;

    try {
      const { data, error } = await supabase
        .from('users')
        .delete()
        .eq('id', selectedStudent.id)
        .eq('role', 'student')
        .select('id');

      if (error) throw error;
      if (!data?.length) {
        throw new Error('לא נמחקה אף שורה — ייתכן שאין הרשאה או שהתלמיד כבר לא קיים');
      }

      await fetchLiveGroupsAndStudents();
      handleCloseModal();
      triggerToast('🗑️ התלמיד נמחק בהצלחה מהמערכת!');
    } catch (err) {
      console.error("Error deleting user:", err);
      alert(err?.message || 'תקלה במחיקת התלמיד מהשרת.');
    }
  };

  const handleSendTask = async () => {
    if (!taskInputText.trim() || !selectedStudent) return;

    try {
      const { error } = await supabase
        .from('admin_tasks')
        .insert([{
          title: taskInputText.trim(),
          description: `נשלח ע"י המדריך ${instructorName || 'שלך'}`,
          category: 'student_mission', 
          target_type: 'student',      
          target_name: selectedStudent.name,
          reward: 1                    
        }]);

      if (error) {
        console.error("Error creating custom task:", error.message);
        alert(`שגיאת שרת: ${error.message}`);
        return;
      }

      handleCloseModal();
      triggerToast(`📋 משימה אישית שוגרה בהצלחה ל-${selectedStudent.name}!`);
      setTaskInputText('');
      await fetchLiveGroupsAndStudents();

    } catch (err) {
      console.error(err);
    }
  };

  const filteredGroups = groupsData.filter(g => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      g.name.toLowerCase().includes(query) ||
      g.school.toLowerCase().includes(query) ||
      g.city.toLowerCase().includes(query)
    );
  });

  return (
    <div className="groups-main-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Exo+2:wght@300;400;500;600;700&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');

        ${INSTRUCTOR_HERO_STYLES}
        ${INSTRUCTOR_LAYOUT_STYLES}
        
        .groups-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; font-family: 'Heebo', sans-serif; }
        .groups-main-container .app,
        .groups-main-container button,
        .groups-main-container input,
        .groups-main-container textarea,
        .groups-main-container select,
        .groups-main-container label { font-family: 'Heebo', sans-serif; }
        .search-wrap { padding: 12px 16px 8px; position: relative; direction: rtl; }
        .search-input { width: 100%; background: #0d0d1c; border: 1px solid #1e1e3a; border-radius: 12px; padding: 10px 14px 10px 38px; color: #e8e8f4; font-family: 'Heebo', sans-serif; font-size: 14px; font-weight: 500; outline: none; text-align: right; }
        .results-count { padding: 0 16px 6px; font-size: 13px; font-weight: 600; color: #8d8da8; direction: rtl; text-align: right; }

        .groups-main-container .ins-page-label { font-family: 'Heebo', sans-serif; letter-spacing: 0; font-weight: 700; }
        .groups-list { padding: 0 16px; direction: rtl; }
        .group-card {
          background:
            linear-gradient(to left, #2563eb 0%, #5b21b6 24%, #140c28 52%, #050508 70%, #050508 100%) padding-box,
            linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
          border: 1px solid transparent;
          border-radius: 18px;
          margin-bottom: 10px;
          overflow: hidden;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.16);
          transition: box-shadow 0.45s ease;
        }
        .group-card.open { box-shadow: inset 0 1px 0 rgba(255,255,255,0.22); }
        .group-reveal { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.95s cubic-bezier(0.22, 1, 0.36, 1); }
        .group-card.open .group-reveal { grid-template-rows: 1fr; }
        .group-reveal-inner { min-height: 0; overflow: hidden; }
        .group-reveal-inner > .students-list { transform: translateY(-10px); opacity: 0; transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease; }
        .group-card.open .group-reveal-inner > .students-list { transform: translateY(0); opacity: 1; }
        .group-card:not(.open) .group-reveal-inner { pointer-events: none; }
        @media (prefers-reduced-motion: reduce) {
          .group-reveal, .group-reveal-inner > .students-list,
          .trial-reveal, .trial-reveal.open .trial-panel,
          .trial-chevron, .group-toggle svg { transition: none; }
        }
        .trial-reveal { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.95s cubic-bezier(0.22, 1, 0.36, 1); }
        .trial-reveal.open { grid-template-rows: 1fr; }
        .trial-reveal-inner { min-height: 0; overflow: hidden; }
        .trial-reveal .trial-panel { transform: translateY(-10px); opacity: 0; transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease; }
        .trial-reveal.open .trial-panel { transform: translateY(0); opacity: 1; }
        .trial-reveal:not(.open) .trial-reveal-inner { pointer-events: none; }
        .trial-btn-label { text-align: center; }
        .trial-chevron { font-size: 16px; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
        .trial-chevron.open { transform: rotate(180deg); }
        .gc-header { padding: 13px 14px; display: flex; align-items: center; gap: 10px; direction: rtl; }
        .gc-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .group-head { position: relative; display: flex; flex-direction: column; gap: 7px; padding: 14px 36px 12px 14px; direction: rtl; }
        .group-toggle { position: absolute; left: 10px; bottom: 8px; width: 28px; height: 28px; padding: 0; border: 0; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .group-toggle svg { width: 22px; height: 22px; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); filter: drop-shadow(0 0 5px rgba(0, 212, 255, 0.55)); }
        .group-toggle.open svg { transform: rotate(180deg); }
        .group-head-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .group-head .gc-name { margin: 0; }
        .gc-name, .gc-count {
          display: inline-flex;
          align-items: center;
          width: fit-content;
          max-width: 100%;
          font-weight: 700;
          color: #d4c6ff;
          background: rgba(96,64,204,.12);
          border: 1px solid rgba(96,64,204,.2);
          border-radius: 7px;
          padding: 4px 10px;
          line-height: 1.2;
        }
        .gc-name { font-size: 15px; }
        .gc-count { font-size: 12px; flex-shrink: 0; }
        .group-head-meta { display: flex; align-items: center; gap: 6px; width: 100%; padding-left: 30px; font-size: 14px; font-weight: 500; color: #d4c6ff; white-space: nowrap; }
        .group-head-city { font-weight: 700; color: #d4c6ff; }
        .group-head-hub { font-weight: 500; color: #d4c6ff; }
        .group-head-sep { color: #d4c6ff; font-weight: 400; }
        .gc-dot { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); width: 11px; height: 11px; border-radius: 50%; flex-shrink: 0; }
        .gc-dot.green { background: #3dff8a; box-shadow: 0 0 6px #22c55e, 0 0 14px rgba(34,197,94,0.9); }
        .gc-dot.off { background: #3a3a4a; box-shadow: none; }
        .gc-dot.blue { background: #3080ff; box-shadow: 0 0 6px #3080ff; }
        .gc-dot.purple { background: #8050ff; box-shadow: 0 0 6px #8050ff; }
        .gc-dot.amber { background: #e09020; box-shadow: 0 0 6px #e09020; }
        .gc-info { flex: 1; min-width: 0; text-align: right; }
        .gc-name { font-size: 15px; font-weight: 700; color: #d4c6ff; margin: 0; line-height: 1.2; }
        .gc-meta { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-start; }
        .gc-meta .gc-tag { font-size: 11px; font-weight: 600; color: #b7b7d0; background: rgba(255,255,255,.03); border: 1px solid #1e1e32; border-radius: 5px; padding: 2px 6px; }
        .gc-count { font-size: 12px; flex-shrink: 0; }
        .gc-arrow { font-size: 16px; color: #3a3a5a; transition: transform .25s; }
        .group-card.open .gc-arrow { transform: rotate(180deg); color: #7050cc; }

        .students-list { border-top: 1px solid rgba(255,255,255,0.14); padding: 12px; cursor: default; }
        .group-actions { display: flex; gap: 8px; direction: rtl; }
        .group-action-btn { flex: 1 1 0; width: auto; min-width: 0; border: 0; background: transparent; color: #ffffff; padding: 10px 8px; border-radius: 16px; font-size: 13px; font-weight: 800; line-height: 1.25; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; overflow: hidden; letter-spacing: 0; text-align: center; }
        .group-action-btn.yellow { color: #3b2506; }
        .group-action-btn i { font-size: 18px; }
        .trial-panel { margin: 6px 0 14px; padding: 10px; border-radius: 16px; background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.32); }
        .trial-add-btn { width: 100%; border: 0; background: transparent; color: #3b2506; padding: 10px 12px; border-radius: 14px; font-size: 14px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; overflow: hidden; margin-bottom: 10px; }
        .roster-head { margin: 4px 2px 8px; direction: rtl; text-align: right; }
        .roster-title { font-size: 15px; font-weight: 800; color: #f4f4fb; }
        .roster-empty { font-size: 13px; font-weight: 600; color: #8d8da8; text-align: right; padding: 6px 2px 2px; }
        .trial-lead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px; border-radius: 12px; border: 1px solid rgba(245,158,11,0.22); margin-bottom: 6px; background: rgba(12,10,4,0.45); direction: rtl; }
        .trial-lead-main { flex: 1; text-align: right; min-width: 0; }
        .trial-lead-name { font-size: 14px; font-weight: 800; color: #fff7df; line-height: 1.35; }
        .trial-lead-meta { margin-top: 3px; font-size: 12px; font-weight: 600; color: #f3d48a; line-height: 1.45; overflow-wrap: anywhere; }
        .trial-lead-meta a { font-weight: 800; color: #fff; text-decoration: none; }
        .trial-pickup { margin-top: 3px; font-size: 12px; font-weight: 700; color: #fde68a; }
        .trial-date { margin-top: 2px; font-size: 12px; font-weight: 700; color: #bbf7d0; }
        .trial-check { display: flex; align-items: center; gap: 6px; color: #fff7df; font-size: 12px; font-weight: 800; cursor: pointer; white-space: nowrap; }
        .trial-manual-textarea { width: 100%; background: #0a0f1e; border: 1px solid #1a2a40; color: #d7e3ff; border-radius: 8px; padding: 8px; font-size: 12px; min-height: 88px; resize: vertical; }
        .trial-manual-input { width: 100%; background: #0a0f1e; border: 1px solid rgba(245,158,11,0.28); color: #fff7df; border-radius: 8px; padding: 8px; font-size: 13px; font-weight: 600; outline: none; text-align: right; }
        .trial-manual-input:focus { border-color: #f59e0b; }
        .trial-form-actions { display: flex; gap: 8px; margin-top: 6px; }
        .trial-form-btn { flex: 1; border: 1px solid rgba(245,158,11,0.35); background: rgba(245,158,11,0.12); color: #fde68a; border-radius: 10px; padding: 9px 8px; font-size: 13px; font-weight: 800; cursor: pointer; }
        .trial-form-btn.save { background: #b45309; color: #fff7df; border-color: transparent; }
        .student-row { display: flex; align-items: center; gap: 10px; padding: 9px 6px; border-radius: 12px; cursor: pointer; direction: rtl; }
        .student-row:hover { background: rgba(96,64,204,.08); }
        .student-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg,#1a1040,#0e1a40); border: 1px solid #2a2a4a; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #c4b5fd; font-weight: 800; }
        .student-name { flex: 1; font-size: 14px; font-weight: 700; color: #f4f4fb; text-align: right; }
        .student-coins { font-family: 'Heebo', sans-serif; font-size: 12px; font-weight: 700; color: #f0c060; display: flex; align-items: center; gap: 3px; }
        .pending-badge { font-size: 9px; color: #f0a820; background: rgba(240,168,32,0.12); border: 1px solid rgba(240,168,32,0.3); border-radius: 6px; padding: 2px 6px; margin-left: 4px; white-space: nowrap; }
        .coins-cap-note { margin-bottom: 10px; padding: 8px 10px; border-radius: 8px; background: rgba(240,168,32,0.08); border: 1px solid rgba(240,168,32,0.25); color: #f0c060; font-size: 11px; text-align: right; line-height: 1.4; }
        
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,10,.85); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; opacity: 0; pointer-events: none; transition: opacity .25s; }
        .modal-overlay.open { opacity: 1; pointer-events: all; }
        .modal-sheet { background: linear-gradient(180deg,#13132a,#0e0e1e); border: 1px solid #2a2a48; border-radius: 20px; width: 350px; max-width: 100%; padding: 24px 20px; transform: scale(0.85); transition: transform .25s ease; direction: rtl; box-shadow: 0 20px 60px rgba(0,0,0,0.7); }
        .modal-overlay.open .modal-sheet { transform: scale(1); }
        .modal-student-name { font-family: 'Heebo', sans-serif; font-size: 16px; color: #f4f4fb; text-align: center; margin-bottom: 4px; font-weight: 800; }
        
        .modal-actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
        
        .btn-cancel { background: transparent; border: 1px solid #2a2a48; color: #6a6a9a; padding: 10px; border-radius: 9px; font-family: 'Heebo', sans-serif; font-size: 13px; font-weight: 700; cursor: pointer; flex: 1; text-align: center; }
        .btn-send { background: linear-gradient(135deg, #4030aa, #2a1a78); border: 1px solid #5030aa; color: #e0d7ff; padding: 10px; border-radius: 9px; font-family: 'Heebo', sans-serif; font-size: 13px; font-weight: 700; cursor: pointer; flex: 2; text-align: center; }
        .bulk-sheet { background: linear-gradient(180deg, #12122a, #0e0e20) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; }
        .btn-send.bulk-create-btn { border: 1px solid transparent; border-radius: 12px; color: #f7f4ff; background: radial-gradient(90% 70% at 88% 0%, rgba(125, 211, 252, 0.42) 0%, transparent 58%), radial-gradient(85% 80% at 6% 100%, rgba(167, 139, 250, 0.48) 0%, transparent 60%), linear-gradient(145deg, #1d4ed8 0%, #312e81 48%, #6d28d9 100%) padding-box, linear-gradient(135deg, #7dd3fc 0%, #a78bfa 52%, #8b5cf6 100%) border-box; box-shadow: 0 0 16px rgba(99, 102, 241, 0.28); }
        .bulk-note { display: flex; align-items: flex-start; justify-content: center; gap: 6px; margin: 8px 2px 14px; text-align: right; font-family: 'Heebo', sans-serif; font-size: 12px; line-height: 1.55; font-weight: 500; color: #b7bdd8; }
        .bulk-note-mark { color: #7dd3fc; font-weight: 800; line-height: 1.45; }
        .bulk-actions { display: flex; justify-content: center; align-items: center; gap: 14px; direction: rtl; }
        .bulk-actions .btn-cancel, .bulk-actions .bulk-create-btn { flex: 0 0 auto; }
        .bulk-actions .btn-cancel { min-width: 96px; padding: 11px 16px; }
        .bulk-actions .bulk-create-btn { min-width: 176px; padding: 11px 18px; }

        .results-scroll-pane { background: #05050f; border: 1px solid #1e1e35; border-radius: 12px; max-height: 220px; overflow-y: auto; padding: 8px; margin-top: 12px; }
        .result-user-row { display: flex; justify-content: space-between; padding: 6px 8px; border-bottom: 1px solid #141425; font-size: 12px; ltr: ltr; }
        .result-user-name-he { color: #b0b0cc; font-family: 'Heebo', sans-serif; direction: rtl; text-align: right; }
        .result-user-credentials { color: #38bdf8; font-weight: 700; }

        .coins-panel, .task-panel, .edit-panel { display: none; margin-top: 14px; }
        .coins-panel.open, .task-panel.open, .edit-panel.open { display: block; animation: fadeIn .3s ease; }
        .groups-list { padding: 0 16px; direction: rtl; }
        .modal-sheet.student-sheet { background: linear-gradient(180deg, #12122a, #0e0e20) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; }
        .student-creds { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; font-family: 'Heebo', sans-serif; font-size: 13px; font-weight: 700; color: #dbe7ff; direction: rtl; }
        .student-cred { display: inline-flex; align-items: baseline; gap: 6px; }
        .student-creds-label { color: #7dd3fc; font-weight: 800; }
        .student-creds-dot { color: #a78bfa; }
        .student-sheet .coins-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .student-sheet .coin-btn { position: relative; border: none; border-radius: 14px; padding: 12px 8px 10px; cursor: pointer; text-align: center; color: #f7f4ff; font-family: 'Heebo', sans-serif; background: transparent; box-shadow: none; overflow: visible; }
        .student-sheet .coin-btn:hover { background: transparent; box-shadow: none; }
        .student-sheet .coin-btn::before { content: ''; position: absolute; inset: 0; border-radius: 14px; padding: 1px; background: linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask-composite: exclude; pointer-events: none; }
        .student-sheet .coin-btn .cb-icon { font-size: 22px; display: block; margin-bottom: 6px; color: #f4fbff; }
        .student-sheet .coin-btn .cb-label { font-size: 12px; font-weight: 800; color: #f7f4ff; display: block; min-height: 32px; line-height: 1.3; }
        .student-sheet .coin-btn .cb-amount { display: flex; align-items: center; justify-content: center; gap: 5px; margin-top: 6px; direction: ltr; }
        .student-sheet .coin-btn .cb-amount-num { font-family: 'Heebo', sans-serif; font-size: 26px; font-weight: 800; line-height: 1; color: #f6d36b; }
        .student-sheet .coin-btn .cb-coin { font-size: 22px; line-height: 1; display: inline-block; filter: sepia(1) saturate(7) hue-rotate(2deg) brightness(1.08); }

        .task-input { width: 100%; background: #0a0a18; border: 1px solid #2a2a42; border-radius: 9px; padding: 9px 12px; color: #c0c0d8; font-family: 'Heebo', sans-serif; font-size: 13px; outline: none; resize: none; text-align: right; direction: rtl; }
        .task-send-btn { margin-top: 8px; width: 100%; padding: 10px; border-radius: 9px; border: 1px solid #5030aa; background: linear-gradient(135deg,rgba(80,48,170,.3),rgba(60,40,140,.2)); color: #c0a0ff; font-size: 13px; cursor: pointer; }

        .modal-big-btn { padding: 11px 4px; border-radius: 11px; border: 1px solid #2a2a48; background: #10101e; color: #c0c0d8; font-family: 'Heebo', sans-serif; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 5px; transition: all 0.2s; }
        .modal-big-btn i { font-size: 18px; }
        .modal-big-btn.coins-trigger.active, .modal-big-btn.coins-trigger:hover { background: rgba(96,64,204,.15); border-color: #7050cc; color: #c0a0ff; }
        .modal-big-btn.task-trigger.active, .modal-big-btn.task-trigger:hover { background: rgba(48,128,255,.1); border-color: #3060aa; color: #90b0e8; }
        
        .modal-big-btn.edit-trigger.active, .modal-big-btn.edit-trigger:hover { background: rgba(24,192,160,.1); border-color: #18c0a0; color: #18c0a0; }
        .modal-big-btn.delete-trigger { border-color: rgba(255,85,85,0.25); color: #ff5555; }
        .modal-big-btn.delete-trigger:hover { background: rgba(255,59,48,0.15); border-color: #ff3b30; color: #ff3b30; box-shadow: 0 0 10px rgba(255,59,48,0.2); }

        .toast { position: absolute; top: 200px; left: 50%; transform: translateX(-50%) translateY(-14px); background: linear-gradient(135deg,#1a2a18,#102010); border: 1px solid #20a060; border-radius: 12px; padding: 9px 16px; color: #30d090; font-size: 12px; z-index: 50; opacity: 0; pointer-events: none; transition: all .3s; display: flex; align-items: center; gap: 6px; direction: rtl; }
        .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

        .navbar { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 390px; max-width: 100%; background: #060610; border-top: 1px solid #14142a; padding: 9px 0 22px; display: flex; justify-content: space-around; align-items: center; z-index: 100; border-radius: 0 0 36px 36px; direction: rtl; box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.7); }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; padding: 4px 5px; border-radius: 9px; min-width: 40px; }
        .nav-item.active { background: rgba(80,48,170,.12); }
        .nav-item i { font-size: 19px; color: #2e2e4e; }
        .nav-item.active i { color: #8050ff; }
        .nav-label { font-size: 9px; color: #2e2e4e; }
        .nav-item.active .nav-label { color: #8050ff; }

        @keyframes fadeIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <div className="app" id="groupsApp">
        <h2 style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Aragon Groups Screen</h2>

        <InstructorHeroHeader pageLabel="קבוצות" />

        {/* GROUPS LIST */}
        <div className="content-scroll">
          <div className="search-wrap">
            <i className="ti ti-search search-icon"></i>
            <input className="search-input" type="text" placeholder="חיפוש קבוצה..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>

          {/* רנדור דינמי של קייטנות קיץ אקטיביות */}
          {campsData.length > 0 && (
            <>
              <div className="results-count" style={{ color: '#00c8ff', fontWeight: 'bold', marginTop: '4px', fontSize: '11.5px' }}>
                ⛺ קייטנות ומתחמי קיץ באחריותך ({campsData.length})
              </div>
              <div className="groups-list" style={{ marginBottom: '14px' }}>
                {campsData.map(c => (
                  <div key={c.id} className="group-card open" style={{ borderRight: '3.5px solid #00c8ff', background: 'linear-gradient(145deg, #091324, #060b14)' }}>
                    <div className="gc-header" style={{ padding: '12px 14px' }}>
                      <div className="gc-dot blue" style={{ background: '#00c8ff', boxShadow: '0 0 8px #00c8ff', width: '9px', height: '9px' }}></div>
                      <div className="gc-info">
                        <div className="gc-name" style={{ color: '#ffffff', fontSize: '13.5px', fontWeight: '800' }}>{c.title}</div>
                        <div className="gc-meta" style={{ marginTop: '4px' }}>
                          <span className="gc-tag" style={{ color: '#00e5a0', borderColor: 'rgba(0,229,160,0.25)', background: 'rgba(0,229,160,0.03)', fontWeight: '700' }}>🎮 {c.roomType}</span>
                          <span className="gc-tag" style={{ fontFamily: 'Orbitron, monospace' }}>🗓️ {c.startDate} - {c.endDate}</span>
                          <span className="gc-tag" style={{ fontFamily: 'Orbitron, monospace' }}>🕒 {c.netHours}</span>
                        </div>
                      </div>
                      <div className="gc-right" style={{ fontSize: '10.5px', color: '#f5c842', fontWeight: '800', background: 'rgba(245,200,66,0.06)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(245,200,66,0.15)' }}>
                        מנהל: {c.manager?.split(' ')[0]}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="results-count">{filteredGroups.length} קבוצות חוגים קבועות</div>
          
          <div className="groups-list">
            <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
              <defs>
                <linearGradient id="insGroupArrowGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            {filteredGroups.map(g => {
              const isGroupOpen = openGroupId === g.id;
              const isTrialListOpen = openTrialGroupId === g.id;
              const isManualTrialOpen = manualTrialGroupId === g.id;
              return (
                <div key={g.id} className={`group-card ${isGroupOpen ? 'open' : ''}`}>
                  <div className="group-head" onClick={() => handleToggleGroup(g.id)}>
                    <span className={`gc-dot ${g.isActive ? 'green' : 'off'}`} aria-hidden="true" />
                    <div className="group-head-top">
                      <span className="gc-name">{g.name}</span>
                      <span className="gc-count">{g.count} תלמידים</span>
                    </div>
                    <div className="group-head-meta">
                      <span className="group-head-city">{g.school}</span>
                      <span className="group-head-sep">·</span>
                      <span className="group-head-hub">{g.city}</span>
                      <span className="group-head-sep">·</span>
                      <span>{g.day}</span>
                      <span dir="ltr">{g.time}</span>
                    </div>
                    <button
                      type="button"
                      className={`group-toggle${isGroupOpen ? ' open' : ''}`}
                      aria-expanded={isGroupOpen}
                      aria-label={isGroupOpen ? 'סגור קבוצה' : 'פתח קבוצה'}
                      onClick={(e) => { e.stopPropagation(); handleToggleGroup(g.id); }}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 8.5 L12 15.5 L19 8.5" fill="none" stroke="url(#insGroupArrowGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>

                  <div className="group-reveal">
                    <div className="group-reveal-inner">
                    <div className="students-list">
                      <div className="group-actions">
                        <GlassButton tone="green" className="group-action-btn" onClick={(e) => handleOpenBulkModal(g, e)}>
                          <i className="ti ti-user-plus"></i>
                          צור תלמידים
                        </GlassButton>
                        <GlassButton tone="yellow" className="group-action-btn yellow" aria-expanded={isTrialListOpen} onClick={(e) => handleToggleTrialList(g.id, e)}>
                          <i className="ti ti-star"></i>
                          <span className="trial-btn-label">רשימת שיעורי<br />ניסיון ({g.trialLeads.length})</span>
                          <i className={`ti ti-chevron-down trial-chevron ${isTrialListOpen ? 'open' : ''}`} aria-hidden="true"></i>
                        </GlassButton>
                      </div>

                      <div className={`trial-reveal ${isTrialListOpen ? 'open' : ''}`}>
                        <div className="trial-reveal-inner">
                        <div className="trial-panel">
                          <GlassButton tone="yellow" radius={14} className="trial-add-btn" onClick={(e) => handleToggleManualTrialCreate(g.id, e)}>
                            <i className="ti ti-user-plus"></i>
                            {isManualTrialOpen ? 'סגור הוספה' : 'הוסף לשיעור ניסיון'}
                          </GlassButton>
                          {isManualTrialOpen && (
                            <div style={{ marginBottom: '10px' }}>
                              {manualTrialRows.map((row, idx) => (
                                <div key={idx} style={{ marginBottom: '8px' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <input className="trial-manual-input" placeholder="שם מלא תלמיד" value={row.studentName} onChange={(e) => handleManualTrialRowChange(idx, 'studentName', e.target.value)} />
                                    <input className="trial-manual-input" placeholder="כיתה" value={row.grade} onChange={(e) => handleManualTrialRowChange(idx, 'grade', e.target.value)} />
                                    <input className="trial-manual-input" placeholder="טלפון הורה" value={row.parentPhone} onChange={(e) => handleManualTrialRowChange(idx, 'parentPhone', e.target.value)} />
                                    <input className="trial-manual-input" placeholder="שם הורה" value={row.parentName} onChange={(e) => handleManualTrialRowChange(idx, 'parentName', e.target.value)} />
                                    <button type="button" style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: 700, padding: 0 }} onClick={() => handleRemoveManualTrialRow(idx)}>הסר שורה</button>
                                  </div>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#fde68a', marginTop: '4px', direction: 'rtl', justifyContent: 'flex-start' }}>
                                    <input type="checkbox" checked={Boolean(row.needsPickup)} onChange={(e) => handleManualTrialRowChange(idx, 'needsPickup', e.target.checked)} />
                                    צריך איסוף מצהרון
                                  </label>
                                </div>
                              ))}
                              <div className="trial-form-actions">
                                <button className="trial-form-btn" type="button" onClick={handleAddManualTrialRow}>+ הוסף תלמיד נוסף</button>
                                <button className="trial-form-btn save" type="button" onClick={() => handleCreateManualTrialLeads(g)}>שמור שיעורי ניסיון</button>
                              </div>
                            </div>
                          )}
                          {g.trialLeads.length === 0 ? (
                            <div className="roster-empty">אין שיעורי ניסיון בקבוצה זו</div>
                          ) : g.trialLeads.map((lead) => (
                            <div key={lead.id} className="trial-lead">
                              <div className="trial-lead-main">
                                <div className="trial-lead-name">{lead.student_full_name}</div>
                                <div className="trial-lead-meta">{trialStatusLabel(lead.status)}</div>
                                {(lead.parent_name || lead.parent_phone) && (
                                  <div className="trial-lead-meta">
                                    {lead.parent_name ? `הורה: ${lead.parent_name}` : ''}
                                    {lead.parent_name && lead.parent_phone ? ' · ' : ''}
                                    {lead.parent_phone && <a href={`tel:${lead.parent_phone}`} onClick={(e) => e.stopPropagation()}>{lead.parent_phone}</a>}
                                  </div>
                                )}
                                {lead.student_grade ? <div className="trial-lead-meta">כיתה: {lead.student_grade}</div> : null}
                                {lead.needs_pickup_from_after_school && <div className="trial-pickup">נדרש איסוף מצהרון</div>}
                                {lead.attended_trial && lead.attended_marked_at && (
                                  <div className="trial-date">תאריך הגעה: {formatAttendanceDate(lead.attended_marked_at)}</div>
                                )}
                              </div>
                              <label className="trial-check">
                                <input type="checkbox" checked={Boolean(lead.attended_trial)} onChange={(e) => handleMarkTrialAttendance(lead, e.target.checked)} />
                                הגיע
                              </label>
                            </div>
                          ))}
                        </div>
                        </div>
                      </div>

                      <div className="roster-head">
                        <span className="roster-title">רשומים ({g.students.length})</span>
                      </div>
                      {g.students.length === 0 ? (
                        <div className="roster-empty">אין תלמידים רשומים בקבוצה זו</div>
                      ) : g.students.map((s) => (
                        <div key={s.id} className="student-row" onClick={() => handleOpenModal(s)}>
                          <div className="student-avatar">{s.initials}</div>
                          <div className="student-name">
                            {s.name}
                            {s.hasPendingApproval && <span className="pending-badge">⏳ ממתין לאישור</span>}
                          </div>
                          <div className="student-coins"><i className="ti ti-coin"></i>{s.coins}</div>
                          <i className="ti ti-chevron-right student-arrow"></i>
                        </div>
                      ))}
                    </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* MODAL 1: BULK CREATION */}
        <div className={`modal-overlay ${isBulkModalOpen ? 'open' : ''}`} onClick={(e) => e.target.className === 'modal-overlay open' && setIsBulkModalOpen(false)}>
          <div className="modal-sheet bulk-sheet">
            <div className="modal-student-name">🎯 הקמת תלמידים מרובה</div>
            <div style={{ textAlign: 'center', fontSize: '11px', color: '#8050ff', marginBottom: '2px' }}>קבוצה: {bulkTargetGroup?.name}</div>

            {!generatedResults ? (
              <>
                <p className="bulk-note">
                  <span className="bulk-note-mark" aria-hidden="true">*</span>
                  <span>ניתן ליצור כמה תלמידים בבת אחת. יש למלא שם מלא, שם פרטי ושם משפחה בלבד, ולרדת שורה בסיום כל שם.</span>
                </p>
                <textarea className="task-input" rows="5" placeholder={"ישראל ישראלי\nלירן כהן"} value={bulkInputText} onChange={(e) => setBulkInputText(e.target.value)}></textarea>
                <div className="modal-actions-row bulk-actions" style={{ marginTop: '16px' }}>
                  <button className="btn-cancel" type="button" onClick={() => setIsBulkModalOpen(false)}>ביטול</button>
                  <button className="btn-send bulk-create-btn" type="button" onClick={handleCreateBulkStudents}>הפק תלמידים במערכת</button>
                </div>
              </>
            ) : (
              <>
                <div className="results-scroll-pane">
                  {generatedResults.map((stu, index) => (
                    <div className="result-user-row" key={index}>
                      <div className="result-user-credentials">u: {stu.username} | p: {stu.password}</div>
                      <div className="result-user-name-he">{stu.name}</div>
                    </div>
                  ))}
                </div>
                <div className="modal-actions-row" style={{ marginTop: '18px' }}>
                  <button className="btn-send" type="button" onClick={() => setIsBulkModalOpen(false)}>סגור ואשר דוח</button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* MODAL 2: חלונית פעולות תלמיד בודד */}
        <div className={`modal-overlay ${isModalOpen ? 'open' : ''}`} onClick={(e) => e.target.className === 'modal-overlay open' && handleCloseModal()}>
          <div className="modal-sheet student-sheet">
            <div className="modal-student-name">{selectedStudent?.name}</div>
            <div className="student-creds">
              <span className="student-cred"><span className="student-creds-label">משתמש</span><span>{selectedStudent?.username}</span></span>
              <span className="student-creds-dot" aria-hidden="true">·</span>
              <span className="student-cred"><span className="student-creds-label">סיסמא</span><span>{selectedStudent?.password || '12345678'}</span></span>
            </div>
            
            <div className="modal-actions-grid">
              <button className={`modal-big-btn coins-trigger ${activePanel === 'coins' ? 'active' : ''}`} type="button" onClick={() => handleTogglePanel('coins')}>
                <i className="ti ti-coin"></i>מענק מטבעות
              </button>
              <button className={`modal-big-btn task-trigger ${activePanel === 'task' ? 'active' : ''}`} type="button" onClick={() => handleTogglePanel('task')}>
                <i className="ti ti-clipboard-list"></i>שלח משימה
              </button>
              <button className={`modal-big-btn edit-trigger ${activePanel === 'edit' ? 'active' : ''}`} type="button" onClick={() => handleTogglePanel('edit')}>
                <i className="ti ti-edit"></i>עריכת שם
              </button>
              <button className="modal-big-btn delete-trigger" type="button" onClick={handleDeleteStudent}>
                <i className="ti ti-user-x"></i>מחיקת תלמיד
              </button>
            </div>
            
            {/* Coins panel */}
            <div className={`coins-panel ${activePanel === 'coins' ? 'open' : ''}`}>
              {selectedStudent && (
                <div className="coins-cap-note">
                  תקרת צבירה מאושרת: {selectedStudent.coinEarnCap ?? DEFAULT_COIN_EARN_CAP} מטבעות
                  {selectedStudent.coins >= (selectedStudent.coinEarnCap ?? DEFAULT_COIN_EARN_CAP)
                    ? ' — מענקים נוספים יישלחו לאישור הנהלה'
                    : ''}
                </div>
              )}
              <div className="coins-grid">
                {COIN_AWARD_PRESETS.map((award) => (
                  <button
                    key={award.label}
                    className="coin-btn"
                    type="button"
                    onClick={() => handleGiveCoins(award)}
                  >
                    <span className="cb-icon" aria-hidden="true"><i className={`ti ${COIN_AWARD_ICONS[award.label] || 'ti-coin'}`}></i></span>
                    <span className="cb-label">{award.label}</span>
                    <span className="cb-amount"><span className="cb-amount-num">+{award.amount}</span><span className="cb-coin" aria-hidden="true">🪙</span></span>
                  </button>
                ))}
              </div>
            </div>
            
            {/* Task panel */}
            <div className={`task-panel ${activePanel === 'task' ? 'open' : ''}`}>
              <textarea className="task-input" rows="3" placeholder="כתוב משימה אישית לתלמיד..." value={taskInputText} onChange={(e) => setTaskInputText(e.target.value)}></textarea>
              <input className="task-send-btn" type="button" onClick={handleSendTask} value="שלח משימה" />
            </div>

            {/* פאנל חדש: טופס עריכת שם תצוגה */}
            <div className={`edit-panel ${activePanel === 'edit' ? 'open' : ''}`}>
              <div style={{ fontSize: '11px', color: '#18c0a0', marginBottom: '6px', textAlign: 'right' }}>עדכן שם תצוגה מלא:</div>
              <input className="task-input" type="text" value={editNameInput} onChange={(e) => setEditNameInput(e.target.value)} style={{ borderColor: '#18c0a0' }} />
              <button className="task-send-btn" style={{ background: 'linear-gradient(135deg, rgba(24,192,160,0.2), rgba(24,192,160,0.05))', borderColor: '#18c0a0', color: '#18c0a0', marginTop: '10px' }} type="button" onClick={handleUpdateStudentName}>שמור שינויים ענן ✓</button>
            </div>
          </div>
        </div>

        {/* TOAST FEEDBACK */}
        <div className={`toast ${toast.show ? 'show' : ''}`}>
          <i className="ti ti-coin" style={{ color: '#d0a030' }}></i><span>{toast.message}</span>
        </div>

        {/* BOTTOM NAVBAR */}
      </div>
    </div>
  );
}