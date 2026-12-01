import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient';
import AdminSidebar, { adminSidebarStyles } from '../../components/admin/AdminSidebar';

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function displayPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const local = digits.startsWith('972') ? `0${digits.slice(3)}` : digits;
  if (local.length === 10) return `${local.slice(0, 3)}-${local.slice(3)}`;
  return phone || '—';
}

function zoneText(value) {
  const list = asList(value).filter(Boolean);
  return list.length ? list.join(' · ') : 'לא עבר הכשרה';
}

function ratio(correct, total) {
  if (!total) return 0;
  return correct / total;
}

export default function AdminCampAdmissions() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('camp_admission_exams')
      .select('*')
      .order('created_at', { ascending: false });

    if (loadError) {
      const message = loadError.message || '';
      setMissing(/camp_admission_exams|schema cache|does not exist/i.test(message));
      setError(message);
      setRows([]);
    } else {
      setMissing(false);
      setError('');
      setRows(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const ranked = useMemo(() => {
    return [...rows].sort((a, b) => {
      const byRatio = ratio(b.correct_count, b.question_count) - ratio(a.correct_count, a.question_count);
      if (byRatio !== 0) return byRatio;
      if (b.correct_count !== a.correct_count) return b.correct_count - a.correct_count;
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [rows]);

  const visible = ranked.filter((row) => {
    const haystack = `${row.full_name} ${row.city} ${zoneText(row.trained_zones)} ${row.preferred_zone || ''}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const average = rows.length
    ? Math.round(rows.reduce((sum, row) => sum + ratio(row.correct_count, row.question_count), 0) / rows.length * 100)
    : 0;

  return (
    <div className="hq-global-wrapper">
      <style>{`
        ${adminSidebarStyles}
        .ca-main { flex: 1; display: flex; flex-direction: column; height: 100vh; overflow: auto; background: #050812; font-family: 'Heebo', 'Rajdhani', sans-serif; }
        .ca-top { padding: 22px 24px 0; }
        .ca-title { font-family: 'Heebo', sans-serif; font-size: 28px; font-weight: 800; color: #f4f8ff; margin: 0; }
        .ca-sub { margin: 6px 0 0; color: #7f93b0; font-size: 14px; }
        .ca-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; padding: 18px 24px; }
        .ca-kpi { background: #070e1c; border: 1px solid #1a2a4a; border-radius: 14px; padding: 14px 16px; }
        .ca-kpi b { display: block; color: #00c8ff; font-size: 26px; line-height: 1; }
        .ca-kpi span { display: block; margin-top: 6px; color: #8ea4c2; font-size: 13px; }
        .ca-tools { display: flex; gap: 10px; padding: 0 24px 14px; }
        .ca-tools input { flex: 1; border: 1px solid #1a2a4a; background: #070e1c; color: white; border-radius: 12px; padding: 12px 14px; font: inherit; font-size: 15px; }
        .ca-tools button { border: 1px solid #1a4a80; background: #0a1f3d; color: #8ad8fb; border-radius: 12px; padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer; }
        .ca-table-wrap { margin: 0 24px 24px; border: 1px solid #1a2a4a; border-radius: 16px; overflow: auto; background: #070e1c; }
        table.ca-table { width: 100%; border-collapse: collapse; min-width: 860px; }
        .ca-table th, .ca-table td { padding: 12px 14px; text-align: right; border-bottom: 1px solid #122038; font-size: 14px; }
        .ca-table th { color: #7f93b0; font-weight: 700; font-size: 12px; }
        .ca-table tr { cursor: pointer; }
        .ca-table tbody tr:hover { background: rgba(0, 200, 255, 0.06); }
        .ca-score { font-weight: 800; color: #8ad8fb; }
        .ca-yes { color: #86efac; font-weight: 800; }
        .ca-no { color: #fca5a5; font-weight: 800; }
        .ca-empty, .ca-error { margin: 12px 24px 24px; color: #9fb4ce; }
        .ca-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 16, 0.72); z-index: 30; display: flex; justify-content: flex-start; }
        .ca-panel { width: min(640px, 100%); height: 100%; overflow: auto; background: #07101f; border-left: 1px solid #1a2a4a; padding: 22px; }
        .ca-panel header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
        .ca-panel h2 { margin: 0; font-size: 26px; }
        .ca-panel button { border: 0; background: white; color: #07122b; border-radius: 10px; padding: 8px 12px; font: inherit; font-weight: 800; cursor: pointer; }
        .ca-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
        .ca-meta div, .ca-block { background: rgba(255,255,255,0.03); border: 1px solid #1a2a4a; border-radius: 12px; padding: 12px; }
        .ca-meta span, .ca-block span { display: block; color: #7f93b0; font-size: 12px; }
        .ca-meta strong, .ca-block strong { display: block; margin-top: 4px; }
        .ca-block { margin-top: 12px; }
        .ca-answer { padding: 10px 0; border-bottom: 1px solid #122038; }
        .ca-answer:last-child { border-bottom: 0; }
        .ca-answer p { margin: 4px 0 0; line-height: 1.5; }
        .ca-tag { display: inline-block; margin-top: 6px; border-radius: 999px; padding: 2px 8px; font-size: 12px; font-weight: 800; }
        .ca-tag.ok { background: rgba(34,197,94,0.15); color: #86efac; }
        .ca-tag.bad { background: rgba(239,68,68,0.15); color: #fca5a5; }
        @media (max-width: 800px) {
          .ca-kpis, .ca-meta { grid-template-columns: 1fr 1fr; }
        }
      `}</style>
      <AdminSidebar active="camp-admissions" />
      <div className="ca-main">
        <div className="ca-top">
          <h1 className="ca-title">מיונים לקייטנות</h1>
          <p className="ca-sub">כל מי שמילא את מבחן הקבלה, מדורג לפי כמה תשובות נכונות.</p>
        </div>
        <div className="ca-kpis">
          <div className="ca-kpi"><b>{rows.length}</b><span>מילאו מבחן</span></div>
          <div className="ca-kpi"><b>{rows.filter((row) => row.all_dates).length}</b><span>סימנו את כל הימים</span></div>
          <div className="ca-kpi"><b>{rows.filter((row) => row.trained).length}</b><span>עברו הכשרה</span></div>
          <div className="ca-kpi"><b>{average}%</b><span>ממוצע תשובות נכונות</span></div>
        </div>
        <div className="ca-tools">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="חיפוש לפי שם, עיר או מתחם"
          />
          <button type="button" onClick={load}>רענון</button>
        </div>
        {loading ? <p className="ca-empty">טוען מיונים...</p> : null}
        {!loading && missing ? (
          <p className="ca-error">טבלת המיונים עדיין לא קיימת בענן. צריך להריץ את קובץ ה-SQL של המיונים.</p>
        ) : null}
        {!loading && error && !missing ? <p className="ca-error">{error}</p> : null}
        {!loading && !missing && visible.length === 0 ? (
          <p className="ca-empty">עדיין אין מיונים להצגה.</p>
        ) : null}
        {!loading && visible.length > 0 ? (
          <div className="ca-table-wrap">
            <table className="ca-table">
              <thead>
                <tr>
                  <th>דירוג</th>
                  <th>שם</th>
                  <th>גיל</th>
                  <th>עיר</th>
                  <th>הוסמך</th>
                  <th>רוצה ללמוד</th>
                  <th>כל הימים</th>
                  <th>נכון</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const rank = ranked.findIndex((item) => item.id === row.id) + 1;
                  return (
                    <tr key={row.id} onClick={() => setSelected(row)}>
                      <td>{rank}</td>
                      <td>{row.full_name}</td>
                      <td>{row.age}</td>
                      <td>{row.city}</td>
                      <td>{zoneText(row.trained_zones)}</td>
                      <td>{row.preferred_zone || '—'}</td>
                      <td className={row.all_dates ? 'ca-yes' : 'ca-no'}>{row.all_dates ? 'כן' : 'לא'}</td>
                      <td className="ca-score">{row.correct_count}/{row.question_count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
      {selected ? (
        <div className="ca-backdrop" onClick={() => setSelected(null)}>
          <aside className="ca-panel" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <h2>{selected.full_name}</h2>
                <p className="ca-sub">{selected.correct_count} נכונות מתוך {selected.question_count}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>סגור</button>
            </header>
            <div className="ca-meta">
              <div><span>גיל</span><strong>{selected.age}</strong></div>
              <div><span>עיר</span><strong>{selected.city}</strong></div>
              <div><span>טלפון</span><strong dir="ltr">{displayPhone(selected.phone)}</strong></div>
              <div><span>כל התאריכים</span><strong>{selected.all_dates ? 'כן' : 'לא'}</strong></div>
              <div><span>הוסמך על</span><strong>{zoneText(selected.trained_zones)}</strong></div>
              <div><span>מעוניין ללמוד</span><strong>{selected.preferred_zone || '—'}</strong></div>
            </div>
            <div className="ca-block">
              <span>ימים שסומנו</span>
              {asList(selected.availability).map((day) => (
                <strong key={day.id || day.label}>{day.label} · <bdi>{day.hours}</bdi></strong>
              ))}
            </div>
            <div className="ca-block">
              <span>גישה להדרכה · {selected.character_correct}/{selected.character_total}</span>
              {asList(selected.character_answers).map((answer) => (
                <div className="ca-answer" key={answer.id}>
                  <strong>{answer.prompt}</strong>
                  <p>התשובה שנבחרה: {answer.answer}</p>
                  {!answer.correct && answer.correctAnswer ? <p>התשובה הנכונה: {answer.correctAnswer}</p> : null}
                  <em className={`ca-tag ${answer.correct ? 'ok' : 'bad'}`}>{answer.correct ? 'נכון' : 'טעות'}</em>
                </div>
              ))}
            </div>
            <div className="ca-block">
              <span>ידע מההכשרה · {selected.knowledge_correct}/{selected.knowledge_total}</span>
              {asList(selected.knowledge_answers).length === 0 ? <strong>לא עבר הכשרה, ולכן אין שאלות ידע</strong> : null}
              {asList(selected.knowledge_answers).map((answer) => (
                <div className="ca-answer" key={answer.id}>
                  <strong>{answer.zone ? `${answer.zone} · ` : ''}{answer.prompt}</strong>
                  <p>התשובה שנבחרה: {answer.answer}</p>
                  {!answer.correct && answer.correctAnswer ? <p>התשובה הנכונה: {answer.correctAnswer}</p> : null}
                  <em className={`ca-tag ${answer.correct ? 'ok' : 'bad'}`}>{answer.correct ? 'נכון' : 'טעות'}</em>
                </div>
              ))}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
