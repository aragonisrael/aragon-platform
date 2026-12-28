import React, { useEffect, useState } from 'react';
import aragonLogo from '../../assets/aragonlogo.png';
import { AuroraCard } from '../../components/ui/aurora-card';
import { supabase } from '../../supabaseClient';
import { getLoggedUser } from '../../utils/authStorage';
import { callDownloadsFunction, formatFileSize } from '../../utils/downloadsApi';

export default function StudentDownloads() {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(true);
  const [message, setMessage] = useState('');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loggedUser = getLoggedUser();
        if (loggedUser) {
          const { data: userData } = await supabase
            .from('users')
            .select('coins')
            .eq('username', loggedUser)
            .maybeSingle();
          if (!cancelled && userData) setBalance(userData.coins || 0);
        }

        const data = await callDownloadsFunction('student-downloads', { action: 'list' });
        if (cancelled) return;
        setAllowed(data.allowed !== false);
        setMessage(data.message || '');
        setItems(Array.isArray(data.items) ? data.items : []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'לא הצלחנו לטעון את ההורדות');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAction = async (item) => {
    setError('');
    setBusyId(item.id);
    try {
      const data = await callDownloadsFunction('student-downloads', { action: 'sign', id: item.id });
      if (!data?.url) throw new Error('לא התקבל קישור להורדה');
      if (item.kind === 'link') {
        window.open(data.url, '_blank', 'noopener,noreferrer');
      } else {
        const link = document.createElement('a');
        link.href = data.url;
        link.download = data.filename || item.download_name || item.name;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err) {
      setError(err.message || 'ההורדה נכשלה. נסו שוב.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="student-downloads-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;800&display=swap');
        .student-downloads-container {
          min-height: 100vh; min-height: 100dvh; width: 100%;
          background-color: #05010f;
          background-image: linear-gradient(180deg, rgba(5,1,15,0.82) 0%, rgba(5,10,20,0.92) 100%), url('/student-bg.jpg');
          background-size: cover; background-position: center;
          font-family: 'Rubik', sans-serif;
        }
        .downloads-page {
          width: min(1120px, calc(100% - 32px));
          margin: 0 auto;
          padding: 20px 0 40px;
          direction: rtl;
        }
        .downloads-top-row {
          display: flex; align-items: center; justify-content: space-between;
          direction: ltr; min-height: 68px; margin-bottom: 18px;
        }
        .downloads-logo {
          width: 56px; height: 56px; border-radius: 50%; object-fit: cover;
          background: #fff; padding: 3px;
        }
        .downloads-title { color: #fff; font-size: 28px; font-weight: 800; margin: 0 0 8px; line-height: 1.25; }
        .downloads-sub { color: #d8c8ff; font-size: 16px; line-height: 1.5; margin: 0 0 20px; }
        .downloads-list { display: grid; grid-template-columns: 1fr; gap: 12px; }
        .download-card {
          background: rgba(15, 8, 40, 0.92); border: 1px solid rgba(167,139,250,0.35);
          border-radius: 18px; padding: 16px; margin: 0;
          display: flex; flex-direction: column;
        }
        .download-name { color: #fff; font-size: 22px; font-weight: 800; margin: 0 0 6px; }
        .download-desc { color: #e9ddff; font-size: 16px; line-height: 1.45; margin: 0 0 10px; flex: 1; }
        .download-meta { color: #b9a6ea; font-size: 13px; margin-bottom: 12px; }
        .download-btn {
          width: 100%; border: none; border-radius: 14px; padding: 14px 12px;
          font-size: 18px; font-weight: 800; cursor: pointer; color: #12081f;
          background: linear-gradient(135deg, #fbbf24, #f59e0b);
        }
        .download-btn:disabled { opacity: 0.55; cursor: default; }
        .download-btn.link { background: linear-gradient(135deg, #38bdf8, #818cf8); color: #07111f; }
        .downloads-block, .downloads-error, .downloads-empty {
          background: rgba(40, 10, 20, 0.88); border: 1px solid rgba(251,113,133,0.45);
          color: #ffe4ea; border-radius: 16px; padding: 16px; font-size: 17px; line-height: 1.5;
        }
        .downloads-error { margin-bottom: 12px; }
        @media (min-width: 769px) {
          .downloads-page { width: min(1120px, calc(100% - 64px)); padding: 28px 0 56px; }
          .downloads-title { font-size: 36px; }
          .downloads-sub { font-size: 18px; max-width: 640px; margin-bottom: 28px; }
          .downloads-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
          .download-card { padding: 22px; min-height: 220px; }
          .download-name { font-size: 24px; }
          .downloads-block, .downloads-error, .downloads-empty {
            max-width: 760px; padding: 22px 24px; font-size: 18px;
          }
        }
        @media (min-width: 1100px) {
          .downloads-list { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
      `}</style>

      <div className="downloads-page">
        <div className="downloads-top-row">
          <img className="downloads-logo" src={aragonLogo} alt="Aragon" />
          <AuroraCard balance={balance} />
        </div>

        <h1 className="downloads-title">מרכז ההורדות</h1>
        <p className="downloads-sub">כאן מורידים את תוכנות הלימוד. לוחצים על הכפתור הגדול, והקובץ יורד למחשב.</p>

        {loading && <div className="downloads-empty" style={{ background: 'rgba(15,8,40,0.9)', borderColor: 'rgba(167,139,250,0.35)', color: '#efe7ff' }}>טוענים את ההורדות...</div>}
        {error && <div className="downloads-error">{error}</div>}

        {!loading && !allowed && (
          <div className="downloads-block">
            {message || 'ההורדות פתוחות לתלמידים פעילים בלבד.'}
          </div>
        )}

        {!loading && allowed && items.length === 0 && !error && (
          <div className="downloads-empty" style={{ background: 'rgba(15,8,40,0.9)', borderColor: 'rgba(167,139,250,0.35)', color: '#efe7ff' }}>
            עדיין אין קבצים להורדה.
          </div>
        )}

        {!loading && allowed && items.length > 0 && (
          <div className="downloads-list">
            {items.map((item) => {
              const ready = item.kind === 'link' || item.has_file;
              const sizeLabel = formatFileSize(item.file_size_bytes);
              return (
                <article className="download-card" key={item.id}>
                  <h2 className="download-name">{item.name}</h2>
                  <p className="download-desc">{item.description}</p>
                  <div className="download-meta">
                    {item.os}{sizeLabel ? ` · ${sizeLabel}` : ''}
                  </div>
                  <button
                    type="button"
                    className={`download-btn${item.kind === 'link' ? ' link' : ''}`}
                    disabled={!ready || busyId === item.id}
                    onClick={() => handleAction(item)}
                  >
                    {busyId === item.id ? 'רגע...' : item.kind === 'link' ? 'פתחו' : ready ? 'הורדה' : 'עדיין לא זמין'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
