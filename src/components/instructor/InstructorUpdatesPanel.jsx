import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { getLoggedUser } from '../../utils/authStorage';
import { fetchInstructorGroups } from '../../utils/instructorGroups';

const PANEL_STYLES = `
  .ins-updates-ov {
    position: fixed;
    inset: 0;
    z-index: 240;
    background: rgba(2, 2, 8, 0.35);
    pointer-events: auto;
  }
  .ins-updates-window {
    position: fixed;
    display: flex;
    flex-direction: column;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid transparent;
    background:
      linear-gradient(#07070e, #07070e) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
    transform-origin: var(--ox) var(--oy);
    animation: insUpdatesFromBell 0.48s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes insUpdatesFromBell {
    from { opacity: 0; transform: scale(0.08); }
    to { opacity: 1; transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ins-updates-window { animation: none; }
  }
  .ins-updates-scope {
    display: flex;
    flex-direction: column;
    min-height: 0;
    flex: 1;
    direction: rtl;
    font-family: 'Heebo', sans-serif;
  }
  .ins-updates-window .ins-updates-body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-bottom: 12px; }
  .ins-updates-sticky {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 14px 10px;
    flex-shrink: 0;
  }
  .ins-updates-tabs { flex: 1; display: flex; gap: 8px; min-width: 0; }
  .ins-updates-tab {
    flex: 1;
    min-width: 0;
    padding: 10px 6px;
    border-radius: 12px;
    border: 1px solid transparent;
    cursor: pointer;
    font-family: 'Heebo', sans-serif;
    font-size: 13px;
    font-weight: 800;
    color: #d4c6ff;
    background:
      linear-gradient(#050508, #050508) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
  }
  .ins-updates-tab.active {
    color: #f7f4ff;
    background:
      linear-gradient(to left, #2563eb 0%, #5b21b6 24%, #140c28 52%, #050508 70%, #050508 100%) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
  }
  .ins-updates-close {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 50%;
    border: 1px solid transparent;
    cursor: pointer;
    color: #f7f4ff;
    display: flex;
    align-items: center;
    justify-content: center;
    background:
      linear-gradient(#050508, #050508) padding-box,
      linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box;
  }
  .ins-updates-scope .sec-lbl { padding: 14px 16px 7px; font-size: 12px; font-weight: 800; color: #d4c6ff; display: flex; align-items: center; gap: 8px; direction: rtl; }
  .ins-updates-scope .sec-badge { font-size: 11px; padding: 2px 8px; border-radius: 20px; background: rgba(80,48,170,.14); color: #d4c6ff; border: 1px solid rgba(139,92,246,.35); font-weight: 700; }
  .ins-updates-scope .gift-list { padding: 0 16px; direction: rtl; }
  .ins-updates-scope .gift-row { display: flex; align-items: center; gap: 10px; background: #10101e; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 10px 12px; margin-bottom: 8px; }
  .ins-updates-scope .gift-row.done { opacity: .65; }
  .ins-updates-scope .gift-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg,#1a1040,#0e1a40); border: 1px solid #2a2a4a; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #d4c6ff; font-weight: 700; flex-shrink: 0; }
  .ins-updates-scope .gift-info { flex: 1; min-width: 0; text-align: right; }
  .ins-updates-scope .gift-name { font-size: 13px; color: #f7f4ff; font-weight: 700; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ins-updates-scope .gift-sub { display: flex; gap: 5px; flex-wrap: wrap; flex-direction: row-reverse; justify-content: flex-end; }
  .ins-updates-scope .gift-sub .gtag { background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; padding: 1px 5px; font-size: 11px; color: #d4c6ff; }
  .ins-updates-scope .gift-sub .gstatus-txt { font-size: 11px; font-weight: 700; color: #e09020; }
  .ins-updates-scope .gift-row.done .gstatus-txt { color: #20c070; }
  .ins-updates-scope .gift-btn { padding: 6px 12px; border-radius: 8px; border: 1px solid rgba(124,58,237,0.4); background: rgba(124,58,237,0.08); color: #d4c6ff; font-size: 12px; font-family: 'Heebo', sans-serif; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
  .ins-updates-scope .gift-btn.done-state { border-color: rgba(30,180,100,.2); background: rgba(30,180,100,.06); color: #20b070; cursor: default; opacity: .7; }
  .ins-updates-scope .sys-area { margin: 16px 16px 12px; background: #0d0d1a; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; overflow: hidden; direction: rtl; text-align: right; }
  .ins-updates-scope .sys-header { background: rgba(80,48,170,.08); border-bottom: 1px solid rgba(255,255,255,0.12); padding: 8px 12px; font-size: 12px; color: #d4c6ff; font-weight: 800; display: flex; align-items: center; gap: 6px; }
  .ins-updates-scope .sys-msg { padding: 9px 12px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; gap: 8px; align-items: flex-start; }
  .ins-updates-scope .sys-dot { width: 6px; height: 6px; border-radius: 50%; background: #38bdf8; flex-shrink: 0; margin-top: 6px; }
  .ins-updates-scope .sys-text { font-size: 13px; color: #f7f4ff; line-height: 1.45; }
  .ins-updates-scope .sys-time { font-size: 11px; color: #d4c6ff; margin-top: 2px; }
  .ins-updates-scope .out-wrap { padding: 8px 16px 16px; direction: rtl; }
  .ins-updates-scope .out-btn { display: flex; align-items: center; gap: 12px; background: linear-gradient(to left, #2563eb 0%, #5b21b6 24%, #140c28 52%, #050508 70%, #050508 100%) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 16px; padding: 14px; margin-bottom: 10px; cursor: pointer; width: 100%; text-align: right; color: inherit; font-family: 'Heebo', sans-serif; }
  .ins-updates-scope .out-btn-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.14); }
  .ins-updates-scope .out-btn-body { flex: 1; }
  .ins-updates-scope .out-btn-title { font-size: 14px; font-weight: 800; color: #f7f4ff; margin-bottom: 3px; }
  .ins-updates-scope .out-btn-sub { font-size: 12px; color: #d4c6ff; }
  .ins-updates-scope .out-btn-arrow { font-size: 20px; color: #7dd3fc; }
  .ins-updates-scope .sent-row { display: flex; gap: 9px; align-items: flex-start; padding: 9px 12px; background: #0d0d1a; border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; margin-bottom: 7px; direction: rtl; text-align: right; }
  .ins-updates-scope .sent-ic { width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0; color: #d4c6ff; background: rgba(8,8,20,0.28); border: 1px solid rgba(255,255,255,0.14); }
  .ins-updates-scope .sent-body { flex: 1; }
  .ins-updates-scope .sent-to { font-size: 12px; color: #7dd3fc; margin-bottom: 2px; font-weight: 700; }
  .ins-updates-scope .sent-txt { font-size: 13px; color: #f7f4ff; line-height: 1.35; }
  .ins-updates-scope .sent-time { font-size: 11px; color: #d4c6ff; margin-top: 2px; }
  .ins-updates-scope .modal-ov { position: fixed; inset: 0; background: rgba(0,0,10,.85); z-index: 260; display: flex; align-items: center; justify-content: center; padding: 20px; opacity: 0; pointer-events: none; transition: opacity .25s; }
  .ins-updates-scope .modal-ov.open { opacity: 1; pointer-events: all; }
  .ins-updates-scope .modal-sheet { background: linear-gradient(#07070e, #07070e) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; border: 1px solid transparent; border-radius: 20px; width: 350px; max-width: 100%; padding: 24px 20px; transform: scale(0.85); transition: transform .25s cubic-bezier(0.175, 0.885, 0.32, 1.275); direction: rtl; text-align: right; }
  .ins-updates-scope .modal-ov.open .modal-sheet { transform: scale(1); }
  .ins-updates-scope .mtitle { font-size: 16px; font-weight: 800; color: #f7f4ff; margin-bottom: 14px; display: flex; align-items: center; gap: 7px; }
  .ins-updates-scope .mselect, .ins-updates-scope .minput { width: 100%; background: #0a0a18; border: 1px solid rgba(255,255,255,0.16); border-radius: 9px; padding: 9px 12px; color: #f7f4ff; font-family: 'Heebo', sans-serif; font-size: 13px; outline: none; text-align: right; margin-top: 8px; }
  .ins-updates-scope .mselect { appearance: none; cursor: pointer; }
  .ins-updates-scope .minput { resize: none; }
  .ins-updates-scope .mactions { display: flex; gap: 8px; margin-top: 16px; }
  .ins-updates-scope .mbtn-cancel, .ins-updates-scope .mbtn-send { flex: 1; padding: 10px; border-radius: 9px; font-family: 'Heebo', sans-serif; font-size: 13px; font-weight: 800; cursor: pointer; }
  .ins-updates-scope .mbtn-cancel { border: 1px solid rgba(255,255,255,0.16); background: transparent; color: #d4c6ff; }
  .ins-updates-scope .mbtn-send { border: 1px solid transparent; color: #f7f4ff; display: flex; align-items: center; justify-content: center; gap: 6px; background: linear-gradient(to left, #2563eb 0%, #5b21b6 40%, #140c28 100%) padding-box, linear-gradient(135deg, #00d4ff 0%, #8b5cf6 100%) border-box; }
  .ins-updates-scope .toast { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: linear-gradient(135deg,#1a2a18,#102010); border: 1px solid #20a060; border-radius: 12px; padding: 9px 16px; color: #30d090; font-size: 13px; font-weight: 700; white-space: nowrap; z-index: 280; opacity: 0; pointer-events: none; display: flex; align-items: center; gap: 6px; direction: rtl; }
  .ins-updates-scope .toast.show { opacity: 1; }
`;

export default function InstructorUpdatesPanel({ onClose }) {
  const { user: authUser } = useAuth();
  const loggedUser = authUser || getLoggedUser();
  const [activeTab, setActiveTab] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('group');
  const [targetSelect, setTargetSelect] = useState('');
  const [msgInput, setMsgInput] = useState('');
  const [toast, setToast] = useState({ show: false, message: '' });
  const [studentsOptions, setStudentsOptions] = useState([]);
  const [groupsOptions, setGroupsOptions] = useState([]);
  const [giftsList, setGiftsList] = useState([]);
  const [adminSystemNotices, setAdminSystemNotices] = useState([]);
  const [sentHistory, setSentHistory] = useState([]);

  const fetchLiveUpdatesAndLogistics = async () => {
    if (!loggedUser) return;
    try {
      const { userData, groups: dbGroups } = await fetchInstructorGroups(supabase, loggedUser);
      if (!userData) return;
      const currentFullName = userData.full_name || userData.username;
      let groupNames = [];
      let groupIds = [];
      if (dbGroups) {
        groupNames = dbGroups.map((g) => `${g.venue} — ${g.name}`);
        groupIds = dbGroups.map((g) => g.id);
        setGroupsOptions(groupNames);
      }
      if (groupIds.length > 0) {
        const { data: dbStudents } = await supabase
          .from('users')
          .select('full_name, username')
          .eq('role', 'student')
          .in('group_id', groupIds);
        if (dbStudents) {
          const studentNames = dbStudents.map((s) => s.full_name || s.username);
          setStudentsOptions(studentNames);
          if (!targetSelect) setTargetSelect(groupNames[0] || studentNames[0] || '');
        }
      }
      const { data: dbOrders } = await supabase
        .from('orders')
        .select('*')
        .eq('instructor', currentFullName)
        .order('id', { ascending: false });
      if (dbOrders) {
        setGiftsList(dbOrders.map((order) => {
          const parts = order.student?.trim().split(' ') || [];
          const initials = parts.length >= 2 ? parts[0][0] + parts[1][0] : (order.student || '').slice(0, 2);
          let statusLabelStr = 'המתנה בדרך אליך 🚚';
          if (order.status === 'shipped_to_coach') statusLabelStr = 'ההזמנה מועברת אליך 📦';
          if (order.status === 'with_coach') statusLabelStr = 'המתנה אצלך (לחלוקה) 🎁';
          if (order.status === 'completed') statusLabelStr = 'נמסר לחניך בהצלחה ✓';
          return {
            id: order.id.toString(),
            initials,
            name: order.student,
            item: `${order.emoji || '🎁'} ${order.product}`,
            group: order.group_name,
            status: order.status,
            statusLabel: statusLabelStr,
          };
        }));
      }
      const { data: dbTasks } = await supabase.from('admin_tasks').select('*').order('id', { ascending: false });
      if (dbTasks) {
        setAdminSystemNotices(dbTasks.filter((t) => t.category === 'instructor_incentive').slice(0, 3));
        const rawSent = dbTasks.filter((t) => t.category === 'student_broadcast' && t.description === `נשלח ע"י ${currentFullName}`);
        setSentHistory(rawSent.map((ann) => ({
          id: ann.id,
          type: ann.target_type === 'group' ? 'grp' : 'stu',
          target: ann.target_name,
          typeText: ann.target_type === 'group' ? 'קבוצה' : 'הודעה אישית',
          msg: ann.title,
          time: new Date(ann.created_at).toLocaleDateString('he-IL'),
        })));
      }
    } catch (err) {
      console.error('Error loading live updates station:', err);
    }
  };

  useEffect(() => {
    fetchLiveUpdatesAndLogistics();
  }, [loggedUser]);

  const triggerToast = (msg) => {
    setToast({ show: true, message: msg });
    setTimeout(() => setToast({ show: false, message: '' }), 2800);
  };

  const handleOpenModal = (type) => {
    setModalType(type);
    setTargetSelect(type === 'group' ? groupsOptions[0] : studentsOptions[0]);
    setMsgInput('');
    setIsModalOpen(true);
  };

  const handleUpdateOrderStatus = async (id, nextStatus, studentName) => {
    try {
      const { error } = await supabase.from('orders').update({ status: nextStatus }).eq('id', Number(id));
      if (error) {
        alert('תקלה בעדכון הסטטוס בענן.');
        return;
      }
      if (nextStatus === 'with_coach') triggerToast('📥 אישרת קבלה! הסטטוס עודכן ל\'אצל המדריך\'.');
      else if (nextStatus === 'completed') triggerToast(`🎁 מזל טוב! הפרס נמסר בהצלחה ל-${studentName}!`);
      await fetchLiveUpdatesAndLogistics();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMsg = async () => {
    if (!msgInput.trim()) return;
    try {
      const { data: userData } = await supabase.from('users').select('full_name').eq('username', loggedUser).single();
      await supabase.from('admin_tasks').insert([{
        title: msgInput.trim(),
        description: `נשלח ע"י ${userData?.full_name || 'מדריך'}`,
        reward: 0,
        target_type: modalType,
        target_name: targetSelect,
        category: 'student_broadcast',
      }]);
      setIsModalOpen(false);
      triggerToast(`✉️ ההודעה שוגרה לענן ונשלחה ל-${targetSelect}!`);
      await fetchLiveUpdatesAndLogistics();
    } catch (err) {
      console.error(err);
    }
  };

  const pendingCount = giftsList.filter((item) => item.status !== 'completed').length;

  return (
    <div className="ins-updates-scope">
      <style>{PANEL_STYLES}</style>
      <div className="ins-updates-sticky">
        <div className="ins-updates-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={activeTab === 1} className={`ins-updates-tab${activeTab === 1 ? ' active' : ''}`} onClick={() => setActiveTab(1)}>עדכונים שקיבלתי</button>
          <button type="button" role="tab" aria-selected={activeTab === 2} className={`ins-updates-tab${activeTab === 2 ? ' active' : ''}`} onClick={() => setActiveTab(2)}>עדכונים שנתתי</button>
        </div>
        {onClose ? (
          <button type="button" className="ins-updates-close" onClick={onClose} aria-label="סגור">
            <i className="ti ti-x"></i>
          </button>
        ) : null}
      </div>

      <div className="ins-updates-body">
        {activeTab === 1 && (
          <div>
            <div className="sec-lbl">
              רשימת חלוקה לתלמידים
              <span className="sec-badge">{pendingCount > 0 ? `${pendingCount} ממתינים` : 'הכל הושלם'}</span>
            </div>
            <div className="gift-list">
              {giftsList.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#d4c6ff', fontSize: '13px' }}>אין משלוחי פרסים הממתינים בקבוצות שלך</div>
              ) : giftsList.map((item) => (
                <div key={item.id} className={`gift-row ${item.status === 'completed' ? 'done' : ''}`}>
                  <div className="gift-avatar">{item.initials}</div>
                  <div className="gift-info">
                    <div className="gift-name">{item.name}</div>
                    <div className="gift-sub">
                      <span className="gtag">{item.item}</span>
                      <span className="gstatus-txt">{item.statusLabel}</span>
                    </div>
                  </div>
                  {item.status === 'ordered' && <span className="gift-btn done-state" style={{ color: '#e09020', borderColor: '#e09020' }}>בדרך אליך</span>}
                  {item.status === 'shipped_to_coach' && (
                    <button className="gift-btn" type="button" style={{ borderColor: '#38bdf8', color: '#38bdf8' }} onClick={() => handleUpdateOrderStatus(item.id, 'with_coach', item.name)}>התקבל</button>
                  )}
                  {item.status === 'with_coach' && (
                    <button className="gift-btn" type="button" style={{ borderColor: '#fbbf24', color: '#fbbf24' }} onClick={() => handleUpdateOrderStatus(item.id, 'completed', item.name)}>נמסר לתלמיד</button>
                  )}
                  {item.status === 'completed' && <button className="gift-btn done-state" disabled type="button">נמסר</button>}
                </div>
              ))}
            </div>
            <div className="sys-area">
              <div className="sys-header"><i className="ti ti-speakerphone"></i>הודעות מערכת מהאדמין</div>
              {adminSystemNotices.map((notice) => (
                <div className="sys-msg" key={notice.id}>
                  <div className="sys-dot"></div>
                  <div>
                    <div className="sys-text">{notice.description}</div>
                    <div className="sys-time">מענק אתגר: {notice.reward} ₪</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 2 && (
          <div className="out-wrap">
            <button className="out-btn" type="button" onClick={() => handleOpenModal('group')}>
              <div className="out-btn-icon"><i className="ti ti-users" style={{ color: '#c4b5fd', fontSize: '20px' }}></i></div>
              <div className="out-btn-body">
                <div className="out-btn-title">שלח עדכון לקבוצה</div>
                <div className="out-btn-sub">הודעה לכל ילדי הקבוצה</div>
              </div>
              <i className="ti ti-chevron-left out-btn-arrow"></i>
            </button>
            <button className="out-btn" type="button" onClick={() => handleOpenModal('student')}>
              <div className="out-btn-icon"><i className="ti ti-user" style={{ color: '#7dd3fc', fontSize: '20px' }}></i></div>
              <div className="out-btn-body">
                <div className="out-btn-title">שלח עדכון לתלמיד</div>
                <div className="out-btn-sub">הודעה אישית לתלמיד</div>
              </div>
              <i className="ti ti-chevron-left out-btn-arrow"></i>
            </button>
            <div className="sec-lbl" style={{ paddingRight: 0 }}>היסטוריית שליחות אחרונות</div>
            {sentHistory.map((row) => (
              <div key={row.id} className="sent-row">
                <div className="sent-ic"><i className={row.type === 'grp' ? 'ti ti-users' : 'ti ti-user'}></i></div>
                <div className="sent-body">
                  <div className="sent-to">{row.target} · {row.typeText}</div>
                  <div className="sent-txt">{row.msg}</div>
                  <div className="sent-time">{row.time}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`modal-ov ${isModalOpen ? 'open' : ''}`} inert={!isModalOpen} onClick={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}>
        <div className="modal-sheet">
          <div className="mtitle">
            {modalType === 'group' ? 'שלח עדכון לקבוצה' : 'שלח עדכון לתלמיד'}
          </div>
          <select className="mselect" value={targetSelect} onChange={(e) => setTargetSelect(e.target.value)}>
            {(modalType === 'group' ? groupsOptions : studentsOptions).map((option, idx) => (
              <option key={idx} value={option}>{option}</option>
            ))}
          </select>
          <textarea className="minput" rows="3" placeholder="כתוב את ההודעה כאן..." value={msgInput} onChange={(e) => setMsgInput(e.target.value)}></textarea>
          <div className="mactions">
            <button className="mbtn-cancel" type="button" onClick={() => setIsModalOpen(false)}>ביטול</button>
            <button className="mbtn-send" type="button" onClick={handleSendMsg}><i className="ti ti-send"></i>שלח</button>
          </div>
        </div>
      </div>

      <div className={`toast${toast.show ? ' show' : ''}`}>
        <i className="ti ti-check" style={{ color: '#20c080' }}></i>
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

export function InstructorUpdatesSheet({ anchorRef, onClose }) {
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    const place = () => {
      const button = anchorRef?.current;
      if (!button) return;
      const bell = button.getBoundingClientRect();
      const frame = button.closest('.app')?.getBoundingClientRect();
      const side = 22;
      const frameLeft = frame ? frame.left : 0;
      const frameWidth = frame ? frame.width : window.innerWidth;
      const left = frameLeft + side;
      const width = Math.max(220, frameWidth - side * 2);
      const top = bell.bottom + 8;
      const maxHeight = Math.min(window.innerHeight - top - 150, Math.round(window.innerHeight * 0.56));
      setBox({
        left,
        width,
        top,
        maxHeight,
        originX: bell.left + bell.width / 2 - left,
        originY: bell.top + bell.height / 2 - top,
      });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [anchorRef]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!box) return null;

  return createPortal(
    <div className="ins-updates-ov" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        className="ins-updates-window"
        role="dialog"
        aria-modal="true"
        aria-label="עדכונים"
        style={{
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.maxHeight,
          '--ox': `${box.originX}px`,
          '--oy': `${box.originY}px`,
        }}
      >
        <InstructorUpdatesPanel onClose={onClose} />
      </div>
    </div>,
    document.body,
  );
}
