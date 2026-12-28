import React, { useEffect, useState } from 'react';
import aragonLogo from '../../assets/aragonlogo.png';
import AdminSidebar, { adminSidebarStyles } from '../../components/admin/AdminSidebar';
import { callDownloadsFunction, formatFileSize } from '../../utils/downloadsApi';

const EMPTY_FORM = {
  name: '',
  description: '',
  kind: 'file',
  os: 'Windows',
  link_url: '',
  file_path: '',
  download_name: '',
  file_size_bytes: '',
};

export default function AdminDownloads() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);

  const showToast = (text) => {
    setToast(text);
    window.setTimeout(() => setToast(''), 2800);
  };

  const loadItems = async () => {
    setError('');
    try {
      const data = await callDownloadsFunction('admin-downloads', { action: 'list' });
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err.message || 'טעינת ההורדות נכשלה');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const data = await callDownloadsFunction('admin-downloads', {
        action: 'create',
        ...form,
        file_size_bytes: form.file_size_bytes === '' ? null : Number(form.file_size_bytes),
      });
      setItems(data.items || []);
      setForm(EMPTY_FORM);
      showToast('הפריט נוסף');
    } catch (err) {
      setError(err.message || 'יצירת הפריט נכשלה');
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setError('');
    try {
      const data = await callDownloadsFunction('admin-downloads', {
        action: 'update',
        id: editing.id,
        name: editing.name,
        description: editing.description,
        os: editing.os,
        link_url: editing.link_url,
        file_path: editing.file_path,
        download_name: editing.download_name,
        file_size_bytes: editing.file_size_bytes === '' || editing.file_size_bytes == null
          ? null
          : Number(editing.file_size_bytes),
        is_visible: editing.is_visible,
      });
      setItems(data.items || []);
      setEditing(null);
      showToast('הפריט עודכן');
    } catch (err) {
      setError(err.message || 'עדכון הפריט נכשל');
    }
  };

  const handleToggleVisible = async (item) => {
    setError('');
    try {
      const data = await callDownloadsFunction('admin-downloads', {
        action: 'update',
        id: item.id,
        is_visible: !item.is_visible,
      });
      setItems(data.items || []);
      showToast(item.is_visible ? 'הפריט הוסתר' : 'הפריט מוצג שוב');
    } catch (err) {
      setError(err.message || 'עדכון התצוגה נכשל');
    }
  };

  return (
    <div className="hq-global-wrapper">
      <style>{`
        ${adminSidebarStyles}
        .downloads-admin { flex: 1; display: flex; flex-direction: column; height: 100vh; overflow-y: auto; }
        .downloads-admin-content { padding: 24px; }
        .downloads-panel { background: #070e1c; border: 1px solid #1a2a4a; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
        .downloads-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
        .downloads-field label { display: block; margin-bottom: 5px; font-size: 11px; color: #4a6080; }
        .downloads-input, .downloads-select, .downloads-textarea {
          width: 100%; background: #060b18; border: 1px solid #1a2a4a; color: #e0f0ff; border-radius: 8px; padding: 9px 10px; font-size: 13px;
        }
        .downloads-textarea { min-height: 70px; resize: vertical; }
        .downloads-save { background: linear-gradient(135deg, #0a2a50, #0d3a6a); border: 1px solid #1a6aaa; color: #00c8ff; border-radius: 8px; padding: 10px 14px; font-weight: 700; cursor: pointer; }
        .downloads-card { border: 1px solid #1a2a4a; border-radius: 12px; padding: 14px; margin-bottom: 12px; background: #060b18; }
        .downloads-card h3 { margin: 0 0 6px; color: #00c8ff; font-size: 16px; }
        .downloads-muted { color: #7f97b5; font-size: 12px; }
        .downloads-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
        .downloads-btn { border: 1px solid #1a2a4a; border-radius: 7px; background: #070e1c; color: #c0d8f0; padding: 6px 10px; cursor: pointer; font-size: 12px; }
        .downloads-error { color: #ff8a96; margin-bottom: 12px; }
        .downloads-hidden { opacity: 0.62; }
      `}</style>

      <AdminSidebar active="downloads" />

      <div className="downloads-admin">
        <div className="top-bar">
          <div className="top-bar-brand">
            <div className="ring-wrap">
              <div className="ro" />
              <div className="rm" />
              <div className="rm2" />
              <div className="ric" />
              <img className="limg" src={aragonLogo} alt="Aragon" />
            </div>
            <div>
              <div className="brand-title">ARAGON CENTER</div>
              <div className="brand-sub">DOWNLOADS</div>
            </div>
          </div>
          <div className="hq-status-pill"><div className="hq-status-dot" />ניהול הורדות</div>
          <div className="top-bar-neon" />
        </div>

        <div className="downloads-admin-content">
          <div className="page-title">DOWNLOADS</div>
          <div className="page-sub">עריכה, הסתרה ורישום נתיב, שם קובץ וגודל. הקבצים עצמם עולים לאחסון בנפרד.</div>
          {error && <div className="downloads-error">{error}</div>}
          {toast && <div className="downloads-muted" style={{ marginBottom: 12 }}>{toast}</div>}

          <form className="downloads-panel" onSubmit={handleCreate}>
            <div className="downloads-grid">
              <div className="downloads-field">
                <label>שם</label>
                <input className="downloads-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="downloads-field">
                <label>סוג</label>
                <select className="downloads-select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="file">קובץ</option>
                  <option value="link">קישור</option>
                </select>
              </div>
              <div className="downloads-field">
                <label>מערכת</label>
                <input className="downloads-input" value={form.os} onChange={(e) => setForm({ ...form, os: e.target.value })} />
              </div>
              {form.kind === 'link' ? (
                <div className="downloads-field">
                  <label>קישור</label>
                  <input className="downloads-input" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} />
                </div>
              ) : (
                <>
                  <div className="downloads-field">
                    <label>נתיב באחסון</label>
                    <input className="downloads-input" value={form.file_path} onChange={(e) => setForm({ ...form, file_path: e.target.value })} />
                  </div>
                  <div className="downloads-field">
                    <label>שם הקובץ להורדה</label>
                    <input className="downloads-input" value={form.download_name} onChange={(e) => setForm({ ...form, download_name: e.target.value })} />
                  </div>
                  <div className="downloads-field">
                    <label>גודל בבתים</label>
                    <input className="downloads-input" value={form.file_size_bytes} onChange={(e) => setForm({ ...form, file_size_bytes: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="downloads-field" style={{ marginTop: 10 }}>
              <label>תיאור</label>
              <textarea className="downloads-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <button className="downloads-save" type="submit" style={{ marginTop: 12 }}>הוספת פריט</button>
          </form>

          {loading && <div className="downloads-muted">טוען...</div>}

          {items.map((item) => (
            <div className={`downloads-card${item.is_visible ? '' : ' downloads-hidden'}`} key={item.id}>
              {editing?.id === item.id ? (
                <>
                  <div className="downloads-grid">
                    <div className="downloads-field">
                      <label>שם</label>
                      <input className="downloads-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                    </div>
                    <div className="downloads-field">
                      <label>מערכת</label>
                      <input className="downloads-input" value={editing.os} onChange={(e) => setEditing({ ...editing, os: e.target.value })} />
                    </div>
                    {item.kind === 'link' ? (
                      <div className="downloads-field">
                        <label>קישור</label>
                        <input className="downloads-input" value={editing.link_url || ''} onChange={(e) => setEditing({ ...editing, link_url: e.target.value })} />
                      </div>
                    ) : (
                      <>
                        <div className="downloads-field">
                          <label>נתיב באחסון</label>
                          <input className="downloads-input" value={editing.file_path || ''} onChange={(e) => setEditing({ ...editing, file_path: e.target.value })} />
                        </div>
                        <div className="downloads-field">
                          <label>שם הקובץ להורדה</label>
                          <input className="downloads-input" value={editing.download_name || ''} onChange={(e) => setEditing({ ...editing, download_name: e.target.value })} />
                        </div>
                        <div className="downloads-field">
                          <label>גודל בבתים</label>
                          <input className="downloads-input" value={editing.file_size_bytes ?? ''} onChange={(e) => setEditing({ ...editing, file_size_bytes: e.target.value })} />
                        </div>
                      </>
                    )}
                  </div>
                  <div className="downloads-field" style={{ marginTop: 10 }}>
                    <label>תיאור</label>
                    <textarea className="downloads-textarea" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
                  </div>
                  <div className="downloads-actions">
                    <button type="button" className="downloads-save" onClick={handleSaveEdit}>שמירה</button>
                    <button type="button" className="downloads-btn" onClick={() => setEditing(null)}>ביטול</button>
                  </div>
                </>
              ) : (
                <>
                  <h3>{item.name}</h3>
                  <div className="downloads-muted">{item.description}</div>
                  <div className="downloads-muted" style={{ marginTop: 6 }}>
                    {item.kind === 'link' ? 'קישור' : 'קובץ'} · {item.os}
                    {item.file_size_bytes ? ` · ${formatFileSize(item.file_size_bytes)}` : ''}
                    {item.download_name ? ` · ${item.download_name}` : ''}
                    {item.file_path ? ` · ${item.file_path}` : ''}
                    {item.is_visible ? '' : ' · מוסתר'}
                    {item.kind === 'file' && !item.has_file ? ' · עדיין אין נתיב קובץ' : ''}
                  </div>
                  <div className="downloads-actions">
                    <button type="button" className="downloads-btn" onClick={() => setEditing({ ...item, file_size_bytes: item.file_size_bytes ?? '' })}>עריכה</button>
                    <button type="button" className="downloads-btn" onClick={() => handleToggleVisible(item)}>
                      {item.is_visible ? 'הסתרה' : 'הצגה'}
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
