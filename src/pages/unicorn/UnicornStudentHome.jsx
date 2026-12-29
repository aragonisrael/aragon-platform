import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Briefcase, Cpu, Crown, Home, Landmark, Megaphone, Rocket, TrendingUp, UserRound, Users, Wallet } from 'lucide-react';
import { SpotlightNav } from '../../components/ui/spotlight-button';
import { supabase } from '../../supabaseClient';
import { useAuth } from '../../context/AuthContext';
import AragonCoin from '../../components/ui/aragon-coin';
import { PerspectiveGallery } from '../../components/ui/perspective-gallery';
import { ApprovalQueue } from '../../components/ui/approval-queue';
import { GlassWalletCard } from '../../components/ui/glass-wallet-card';
import unicornLogo from '../../assets/unicorn-logo.png';
import { loadWorldQuotes } from '../../utils/worldQuotes';
import { authEmailFromUsername } from '../../utils/authEmail';

const ROLE_LABELS = {
  ceo: 'מנכ״ל',
  cto: 'סמנכ״ל טכנולוגיות',
  cmo: 'שיווק',
  cfo: 'כספים',
  founder: 'מייסד',
};

const ROLE_ORDER = ['ceo', 'cfo', 'cmo', 'cto', 'founder'];

const ROLE_MARKS = {
  ceo: Crown,
  cfo: Wallet,
  cmo: Megaphone,
  cto: Cpu,
  founder: Rocket,
};

const ROLE_SHORT = {
  ceo: 'מנכ״ל',
  cto: 'טכנ׳',
  cmo: 'שיווק',
  cfo: 'כספים',
  founder: 'מייסד',
};

const OFFICE_SQM_YEAR = 6000;
const OFFICE_RATE_LABEL = OFFICE_SQM_YEAR.toLocaleString('en-US');

const COMPANY_BUYS = [
  {
    id: 'staff',
    title: 'עובד/ת נוסף',
    subtitle: 'מזכירות · ראש צוות · לוגיסטיקה',
    price: 80000,
    hue: 252,
    image: '/unicorn-buys/staff.jpg',
    about: `עובד או עובדת נוספים הם אדם אחד שנכנס לצוות לכל שנת הלימודים. בוחרים את אופי התפקיד: מזכירות, ראש צוות או לוגיסטיקה.

המחיר הוא $80,000 לשנה, לא משכורת חודשית. הוא מכסה את הזמן של האדם לאורך השנה: מענה, סידור העבודה, תיאום ותפעול, כדי שהמייסדים יוכלו לבנות ולמכור.

רכישה אחת שווה אדם אחד לשנה. אי אפשר לפתוח בקשה נוספת לאותו תפקיד כל עוד יש בקשה שממתינה או שכבר אושרה.`,
  },
  {
    id: 'campaigner',
    title: 'פרסום ושיווק',
    subtitle: 'קמפיינר וחברת פרסום',
    price: 160000,
    hue: 282,
    image: '/unicorn-buys/marketing.jpg',
    about: `פרסום ושיווק הוא כרטיס אחד לשנה: גם מי שמתכנן את השיווק, וגם הכסף שקונה את החשיפה.

הקמפיינר מחליט למי פונים, מה המסר ובאילו ערוצים. חברת הפרסום והתקציב מביאים את המסר לאנשים: מודעות, פוסט מקודם או הופעה קטנה במדיה.

המחיר הוא $160,000 לשנה. הוא מאחד את עלות איש השיווק ואת תקציב הקמפיין, כדי שלא צריך לרכוש אותם בנפרד.

בלי הכרטיס הזה יש מוצר ואתר, אבל אין תכנית ואין קהל.`,
  },
  {
    id: 'office',
    title: 'משרד',
    subtitle: `$${OFFICE_RATE_LABEL} לכל מ״ר`,
    price: 0,
    hue: 214,
    image: '/unicorn-buys/office.jpg',
    about: `משרד הוא המקום שבו החברה עובדת. המחיר אינו שכירות בלבד. בשנה אחת הוא כולל את מה שמשלמים על שטח:

שכירות החלל, ארנונה, דמי ניהול, תחזוקה שוטפת, וגם חשמל וניקיון בסיסיים.

למה לפי מ״ר?
מ״ר הוא מטר רבוע, יחידת שטח של הרצפה. מחשבים אותו באורך כפול רוחב. חדר של 4 מטר על 5 מטר הוא 20 מ״ר. ארנונה, דמי ניהול ותחזוקה נגבים לפי שטח הרצפה, ולכן משרד גדול עולה יותר ממשרד קטן.

איך מחשבים את המחיר?
כל מ״ר עולה $${OFFICE_RATE_LABEL} לשנה.
המחיר השנתי = מספר המ״ר × $${OFFICE_RATE_LABEL}.
לדוגמה: 20 מ״ר × $${OFFICE_RATE_LABEL} = $120,000 לשנה.

מזינים את מספר המ״ר על הכרטיס, והמחיר למטה מתעדכן לפני שליחת הבקשה. צוות קטן של כמה אנשים מסתדר בערך ב־15 עד 25 מ״ר. סדנה, מחסן או חדר ישיבות דורשים יותר.`,
  },
  {
    id: 'make',
    title: 'ייצור המוצר',
    subtitle: 'ייצור המנה הראשונה',
    price: 250000,
    hue: 198,
    image: '/unicorn-buys/make.jpg',
    about: `ייצור המוצר הוא המנה הראשונה: חומרי גלם, ייצור, אריזה ובדיקה שהמוצר באמת יוצא כמו שתכננתם.

המחיר הוא $250,000 לשנה. זה אינו המשרד ואינו הפרסום. זה הכסף שהופך רעיון ליחידות שאפשר להראות למשקיעים או למכור ללקוח.

הרכישה מכסה מנה ראשונה אחת לשנת הקורס. היא לא מייצרת כמות בלי הגבלה, ולא כוללת את שיווק המוצר אחרי שהוא מוכן.`,
  },
  {
    id: 'site',
    title: 'אתר לחברה',
    subtitle: 'אתר להצגת המוצר',
    price: 60000,
    hue: 230,
    image: '/unicorn-buys/site.jpg',
    about: `אתר לחברה הוא הבית הדיגיטלי שלכם לשנה: עמודים שמסבירים מה החברה עושה, עיצוב בסיסי ואחסון. זה המקום שלקוח או משקיע נכנסים אליו כדי להבין את המוצר.

המחיר הוא $60,000 לשנה. הוא כולל את בניית האתר ואת ההחזקה שלו לאורך השנה. את מי שמביא אליו אנשים רוכשים בכרטיס פרסום ושיווק.`,
  },
];

function schoolYear(now = new Date()) {
  const startYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return { label: `${startYear}–${startYear + 1}`, start: new Date(startYear, 8, 1) };
}

function cashSetupError(error) {
  const text = `${error?.message || ''} ${error?.details || ''} ${error?.code || ''}`;
  return /unicorn_cash_requests|request_unicorn_purchase|decide_unicorn_purchase|schema cache|does not exist|PGRST202|PGRST205/i.test(text);
}

function brokerSetupError(error) {
  const text = `${error?.message || ''} ${error?.details || ''} ${error?.code || ''}`;
  return /unicorn_broker|request_unicorn_broker|decide_unicorn_broker|schema cache|does not exist|PGRST202|PGRST205/i.test(text);
}

function orderSum(orders, kind, status) {
  return orders
    .filter((row) => row.kind === kind && row.status === status)
    .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
}

function shareSum(orders, symbol, kind, status) {
  return orders
    .filter((row) => row.symbol === symbol && row.kind === kind && row.status === status)
    .reduce((sum, row) => sum + (Number(row.shares) || 0), 0);
}

function unitPrice(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function heldShareCount(orders) {
  const symbols = [...new Set(orders.map((row) => row.symbol).filter(Boolean))];
  return symbols.reduce((sum, symbol) => {
    const owned = shareSum(orders, symbol, 'buy', 'approved') - shareSum(orders, symbol, 'sell', 'approved');
    return sum + Math.max(0, owned);
  }, 0);
}

const SPLASH_MS = 1000;

const ORBS = [
  { color: '#38bdf8', size: 7, radius: 78, delay: 0, duration: 6.4 },
  { color: '#a78bfa', size: 5, radius: 96, delay: -1.2, duration: 7.6 },
  { color: '#22d3ee', size: 4, radius: 64, delay: -2.1, duration: 5.2 },
  { color: '#c4b5fd', size: 6, radius: 108, delay: -3.4, duration: 8.2 },
  { color: '#60a5fa', size: 5, radius: 86, delay: -0.6, duration: 6.8 },
  { color: '#8b5cf6', size: 4, radius: 72, delay: -4.2, duration: 5.8 },
  { color: '#67e8f9', size: 3, radius: 118, delay: -2.8, duration: 9 },
  { color: '#818cf8', size: 6, radius: 92, delay: -5.1, duration: 7.2 },
];

const ICON_PRESETS = ['🦄', '🚀', '💡', '⚡', '🧠', '🎯', '🔥', '💎', '🌟', '🛡️', '🎮', '📱'];

function colorInk(hex) {
  const value = String(hex || '').replace('#', '');
  if (value.length !== 6) return '#070709';
  const num = Number.parseInt(value, 16);
  const red = (num >> 16) & 255;
  const green = (num >> 8) & 255;
  const blue = num & 255;
  return (red * 299 + green * 587 + blue * 114) / 1000 > 150 ? '#070709' : '#ffffff';
}

function paletteColors(value) {
  return String(value || '')
    .split(',')
    .map((color) => color.trim())
    .filter((color) => /^#[0-9a-fA-F]{6}$/.test(color))
    .slice(0, 3);
}

const TABS = [
  { id: 'home', label: 'בית', icon: Home },
  { id: 'market', label: 'בורסה', icon: BarChart3 },
  { id: 'team', label: 'הנהלה', icon: Users },
  { id: 'cash', label: 'תזרים', icon: Landmark },
  { id: 'invest', label: 'השקעות', icon: TrendingUp },
  { id: 'profile', label: 'פרופיל', icon: UserRound },
];

function money(value) {
  return new Intl.NumberFormat('he-IL', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function sparkValues(raw) {
  if (Array.isArray(raw)) return raw.map(Number).filter((n) => Number.isFinite(n));
  if (typeof raw === 'string') {
    try {
      return sparkValues(JSON.parse(raw));
    } catch {
      return [];
    }
  }
  return [];
}

function sparkGeometry(values, width, height) {
  const nums = sparkValues(values);
  const series = nums.length >= 2 ? nums : [100, 100];
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const pad = 6;
  const step = (width - pad * 2) / (series.length - 1);
  const points = series.map((n, i) => {
    const x = pad + i * step;
    const y = pad + (1 - (n - min) / span) * (height - pad * 2);
    return [x, y];
  });
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const first = points[0];
  const area = `${line} L${last[0].toFixed(1)} ${height} L${first[0].toFixed(1)} ${height} Z`;
  return { line, area, last };
}

/* From Uiverse.io by Gidarx - https://uiverse.io/Gidarx/clever-panther-6
   MIT License, Copyright (c) Gidarx (Gidarx) */
function AuroraChart({ values }) {
  const width = 300;
  const height = 100;
  const chart = sparkGeometry(values, width, height);
  const [x, y] = chart.last;
  return (
    <div className="us-bal-chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="us-aurora-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2eadff" />
            <stop offset="55%" stopColor="#3d83ff" />
            <stop offset="100%" stopColor="#7e61ff" />
          </linearGradient>
          <linearGradient id="us-aurora-home" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7e61ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2eadff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={chart.line} fill="none" stroke="url(#us-aurora-stroke)" strokeWidth="2" />
        <path d={chart.area} fill="url(#us-aurora-home)" />
      </svg>
      <div className="us-bal-dot" style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }}>
        <span className="us-bal-dot-core" style={{ background: '#7e61ff', boxShadow: '0 8px 16px rgba(126, 97, 255, 0.55)' }} />
        <span className="us-bal-dot-pulse" style={{ background: '#3d83ff' }} />
      </div>
    </div>
  );
}

function Spark({ values, up, width = 360, height = 92, className = 'us-chart' }) {
  const chart = sparkGeometry(values, width, height);
  const tone = up ? '#6ee7b7' : '#fda4af';
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={chart.area} fill={tone} opacity="0.18" />
      <path d={chart.line} fill="none" stroke={tone} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Splash() {
  return (
    <div className="us-splash" role="status" aria-live="polite" aria-label="טוען">
      <div className="us-splash-stage">
        {ORBS.map((orb) => (
          <span
            key={`${orb.color}-${orb.radius}`}
            className="us-orb"
            style={{
              color: orb.color,
              width: orb.size,
              height: orb.size,
              margin: `${-orb.size / 2}px`,
              animationDuration: `${orb.duration}s`,
              animationDelay: `${orb.delay}s`,
              '--r': `${orb.radius}px`,
            }}
          />
        ))}
        <img className="us-splash-logo" src={unicornLogo} alt="" />
      </div>
    </div>
  );
}

function loadLogoImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, url });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('לא הצלחנו לקרוא את קובץ הלוגו'));
    };
    image.src = url;
  });
}

function LogoCropper({ image, onConfirm, onCancel }) {
  const frame = 260;
  const cover = frame / Math.min(image.width, image.height);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState(() => ({
    x: (frame - image.width * cover) / 2,
    y: (frame - image.height * cover) / 2,
  }));
  const drag = useRef(null);
  const displayed = {
    w: image.width * cover * zoom,
    h: image.height * cover * zoom,
  };

  const clamp = (next, level = zoom) => {
    const width = image.width * cover * level;
    const height = image.height * cover * level;
    return {
      x: Math.min(0, Math.max(frame - width, next.x)),
      y: Math.min(0, Math.max(frame - height, next.y)),
    };
  };

  const changeZoom = (value) => {
    const nextZoom = Math.min(3, Math.max(1, value));
    const prevW = image.width * cover * zoom;
    const prevH = image.height * cover * zoom;
    const nextW = image.width * cover * nextZoom;
    const nextH = image.height * cover * nextZoom;
    const centerX = frame / 2 - offset.x;
    const centerY = frame / 2 - offset.y;
    setZoom(nextZoom);
    setOffset(clamp({
      x: frame / 2 - centerX * (nextW / prevW),
      y: frame / 2 - centerY * (nextH / prevH),
    }, nextZoom));
  };

  const confirm = () => {
    const output = 480;
    const scale = cover * zoom;
    const canvas = document.createElement('canvas');
    canvas.width = output;
    canvas.height = output;
    canvas.getContext('2d').drawImage(
      image,
      -offset.x / scale,
      -offset.y / scale,
      frame / scale,
      frame / scale,
      0,
      0,
      output,
      output,
    );
    onConfirm(canvas.toDataURL('image/png'));
  };

  return (
    <div className="us-modal-bg" onClick={(event) => event.target === event.currentTarget && onCancel()}>
      <div className="us-modal us-crop" role="dialog" aria-modal="true" aria-label="חיתוך הלוגו">
        <h3 className="us-card-title">חיתוך הלוגו</h3>
        <p className="us-row-sub">גוררים את התמונה בתוך הריבוע, ומקרבים או מרחיקים עד שהסמל יושב כמו שרוצים.</p>
        <div
          className="us-crop-frame"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            setOffset(clamp({
              x: drag.current.ox + (event.clientX - drag.current.x),
              y: drag.current.oy + (event.clientY - drag.current.y),
            }));
          }}
          onPointerUp={() => { drag.current = null; }}
          onWheel={(event) => {
            event.preventDefault();
            changeZoom(zoom + (event.deltaY < 0 ? 0.08 : -0.08));
          }}
        >
          <img
            src={image.src}
            alt=""
            draggable={false}
            style={{ width: displayed.w, height: displayed.h, transform: `translate(${offset.x}px, ${offset.y}px)` }}
          />
        </div>
        <div className="us-crop-zoom">
          <button type="button" onClick={() => changeZoom(zoom - 0.1)} aria-label="הקטנה">−</button>
          <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => changeZoom(Number(event.target.value))} aria-label="זום" />
          <button type="button" onClick={() => changeZoom(zoom + 0.1)} aria-label="הגדלה">+</button>
        </div>
        <div className="us-crop-actions">
          <button type="button" className="us-mark-btn" onClick={onCancel}>ביטול</button>
          <button type="button" className="us-mark-btn on" onClick={confirm}>אישור</button>
        </div>
      </div>
    </div>
  );
}

function formatWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('he-IL', {
    timeZone: 'Asia/Jerusalem',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/* From Uiverse.io by SouravBandyopadhyay - https://uiverse.io/SouravBandyopadhyay/rude-tiger-29
   MIT License, Copyright (c) SouravBandyopadhyay (Sourav Bandyopadhyay) */
function GlowCard({ title, children, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className="us-glow" type={onClick ? 'button' : undefined} onClick={onClick}>
      <div className="us-glow-spot" />
      <div className="us-glow-edge" />
      <div className="us-glow-title">{title}</div>
      <div className="us-glow-body">{children}</div>
    </Tag>
  );
}

/* From Uiverse.io by iconicchandu - https://uiverse.io/iconicchandu/slimy-pug-17
   MIT License, Copyright (c) iconicchandu */
function ReportsCard({ notes, team, onOpen }) {
  return (
    <div className="us-inv">
      <div className="us-inv-border" aria-hidden="true" />
      <div className="us-inv-fill" aria-hidden="true" />
      <div className="us-inv-head">
        <span className="us-inv-title">דיווחים אחרונים למשקיעים</span>
        <p className="us-inv-sub">מה נשלח במפגשים האחרונים</p>
      </div>
      <hr className="us-inv-line" />
      {notes.length ? (
        <ul className="us-inv-list">
          {notes.map((note) => {
            const author = team.find((person) => person.user_id === note.user_id);
            return (
              <li key={note.id}>
                <button type="button" className="us-inv-item" onClick={() => onOpen(note)}>
                  <span className="us-inv-check" aria-hidden="true">
                    <svg className="us-inv-check-svg" fill="currentColor" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
                      <path clipRule="evenodd" fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" />
                    </svg>
                  </span>
                  <span className="us-inv-text">
                    <span className="us-inv-meta">
                      {ROLE_LABELS[note.team_role] || note.team_role}
                      {author?.full_name ? ` · ${author.full_name}` : ''}
                      {' · '}
                      <span dir="ltr">{formatWhen(note.created_at)}</span>
                    </span>
                    <span className="us-inv-excerpt">{note.body}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="us-inv-empty">עדיין אין דיווחים.</p>
      )}
    </div>
  );
}

/* From Uiverse.io by Vosoone - https://uiverse.io/Vosoone/afraid-baboon-28
   MIT License, Copyright (c) Vosoone (Vosoone) */
function TeamRoleCard({ members }) {
  const [picked, setPicked] = useState(0);
  const [slide, setSlide] = useState('next');
  const ordered = [...members].sort((a, b) => {
    const ai = ROLE_ORDER.indexOf(a.team_role);
    const bi = ROLE_ORDER.indexOf(b.team_role);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
  const index = Math.min(picked, Math.max(ordered.length - 1, 0));
  const selected = ordered[index];
  if (!selected) return null;
  const Mark = ROLE_MARKS[selected.team_role] || Briefcase;
  const labelFor = (member) => {
    const base = ROLE_SHORT[member.team_role] || ROLE_LABELS[member.team_role] || member.team_role;
    const twins = ordered.filter((person) => person.team_role === member.team_role);
    if (twins.length < 2) return base;
    return String(member.full_name || '').split(' ')[0] || base;
  };
  return (
    <div className="us-role-card">
      <div className="us-role-head">
        <span className="us-role-logo">הנהלה</span>
        <span className="us-role-open">תפקידי החברה</span>
      </div>
      <div className="us-role-switch" style={{ '--n': ordered.length, '--i': index }}>
        {ordered.map((member, memberIndex) => (
          <button
            key={member.id}
            type="button"
            className={memberIndex === index ? 'on' : ''}
            aria-pressed={memberIndex === index}
            onClick={() => {
              if (memberIndex === index) return;
              setSlide(memberIndex > index ? 'next' : 'prev');
              setPicked(memberIndex);
            }}
          >
            {labelFor(member)}
          </button>
        ))}
        <div className="us-role-slider" />
      </div>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="us-role-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2eadff" />
            <stop offset="55%" stopColor="#3d83ff" />
            <stop offset="100%" stopColor="#7e61ff" />
          </linearGradient>
        </defs>
      </svg>
      <div className={`us-role-info ${slide}`} key={selected.id}>
        <div className="us-role-art">
          <Mark size={42} strokeWidth={1.6} aria-hidden />
        </div>
        <div className="us-role-copy">
          <div className="us-role-person">{selected.full_name}</div>
          <div className="us-role-job">{ROLE_LABELS[selected.team_role] || selected.team_role}</div>
        </div>
      </div>
    </div>
  );
}

/* From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/heavy-badger-29
   MIT License, Copyright (c) vinodjangid07 (Vinod Jangid) */
function SaveBookmarkButton({ onClick, disabled, busy, done }) {
  return (
    <button type="button" className={`us-bookmark ${done ? 'done' : ''}`} onClick={onClick} disabled={disabled || done}>
      <span className="us-bookmark-icon">
        {done ? (
          <svg viewBox="0 0 16 16" height="1em" className="us-bookmark-check" aria-hidden="true">
            <path d="M3.2 8.4 6.4 11.6 12.8 4.4" />
          </svg>
        ) : (
          <svg viewBox="0 0 384 512" height="0.9em" className="us-bookmark-svg" aria-hidden="true">
            <path d="M0 48V487.7C0 501.1 10.9 512 24.3 512c5 0 9.9-1.5 14-4.4L192 400 345.7 507.6c4.1 2.9 9 4.4 14 4.4c13.4 0 24.3-10.9 24.3-24.3V48c0-26.5-21.5-48-48-48H48C21.5 0 0 21.5 0 48z" />
          </svg>
        )}
      </span>
      <span className="us-bookmark-text">{busy ? 'שומר…' : 'שמור'}</span>
    </button>
  );
}

function Percent({ value }) {
  const change = Number(value || 0);
  const up = change >= 0;
  return (
    <span className="us-pct" dir="ltr" style={{ color: up ? '#6ee7b7' : '#fda4af' }}>
      {`${up ? '+' : ''}${change.toFixed(1)}%`}
    </span>
  );
}

export default function UnicornStudentHome() {
  const navigate = useNavigate();
  const { user, logoutContext } = useAuth();
  const scrollRef = useRef(null);
  const [tab, setTab] = useState('home');
  const [openSymbol, setOpenSymbol] = useState('');
  const [profile, setProfile] = useState(null);
  const [company, setCompany] = useState(null);
  const [teamRole, setTeamRole] = useState('');
  const [team, setTeam] = useState([]);
  const [market, setMarket] = useState([]);
  const [loading, setLoading] = useState(true);
  const [splash, setSplash] = useState(true);
  const [quoteRefresh, setQuoteRefresh] = useState(0);
  const loadGen = useRef(0);
  const [quotes, setQuotes] = useState([]);
  const [quotesState, setQuotesState] = useState('idle');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');
  const [passMsg, setPassMsg] = useState(null);
  const [savingPass, setSavingPass] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [activity, setActivity] = useState('');
  const [story, setStory] = useState('');
  const [vision, setVision] = useState('');
  const [edge, setEdge] = useState('');
  const [palette, setPalette] = useState('');
  const [colorDraft, setColorDraft] = useState('');
  const colorInputRef = useRef(null);
  const openColorFan = useRef(false);
  const [colorWhy, setColorWhy] = useState('');
  const [logoDraft, setLogoDraft] = useState('');
  const [iconDraft, setIconDraft] = useState('🦄');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [cropSource, setCropSource] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportRole, setReportRole] = useState('ceo');
  const [reportBody, setReportBody] = useState('');
  const [savingCard, setSavingCard] = useState('');
  const [savedCard, setSavedCard] = useState('');
  const savedTimer = useRef(0);
  const [savingReport, setSavingReport] = useState(false);
  const [editMsg, setEditMsg] = useState(null);
  const [openReport, setOpenReport] = useState(null);
  const [officeSqm, setOfficeSqm] = useState('');
  const [cashRequests, setCashRequests] = useState([]);
  const [cashError, setCashError] = useState('');
  const [buying, setBuying] = useState('');
  const [buyMsg, setBuyMsg] = useState('');
  const [aboutId, setAboutId] = useState('');
  const [brokerOrders, setBrokerOrders] = useState([]);
  const [brokerError, setBrokerError] = useState('');
  const [brokerMsg, setBrokerMsg] = useState('');
  const [brokerBusy, setBrokerBusy] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [tradeQty, setTradeQty] = useState('');

  useEffect(() => {
    if (!openColorFan.current || !colorInputRef.current) return;
    openColorFan.current = false;
    colorInputRef.current.click();
  }, [colorDraft]);

  const reload = useCallback(async () => {
    const token = ++loadGen.current;
    const started = Date.now();
    setSplash(true);
    setQuoteRefresh((n) => n + 1);

    const finish = async (apply) => {
      const wait = SPLASH_MS - (Date.now() - started);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (token !== loadGen.current) return;
      apply();
      setLoading(false);
      setSplash(false);
    };

    const { data: dbUser } = await supabase
      .from('users')
      .select('id, full_name, username, auth_user_id')
      .eq('username', user)
      .maybeSingle();

    if (!dbUser) {
      await finish(() => {});
      return;
    }

    const { data: member } = await supabase
      .from('unicorn_team_members')
      .select('team_role, company_id')
      .eq('user_id', dbUser.id)
      .maybeSingle();

    let companyRow = null;
    let teammates = [];
    if (member?.company_id) {
      const { data } = await supabase
        .from('unicorn_market_companies')
        .select('*')
        .eq('id', member.company_id)
        .maybeSingle();
      companyRow = data;

      const { data: memberRows } = await supabase
        .from('unicorn_team_members')
        .select('id, team_role, user_id')
        .eq('company_id', member.company_id);
      const ids = [...new Set((memberRows || []).map((row) => row.user_id))];
      let people = {};
      if (ids.length) {
        const { data: users } = await supabase.from('users').select('id, full_name, username').in('id', ids);
        people = Object.fromEntries((users || []).map((person) => [person.id, person]));
      }
      teammates = (memberRows || []).map((row) => ({
        ...row,
        full_name: people[row.user_id]?.full_name || '',
        username: people[row.user_id]?.username || '',
      }));
    }

    const { data: listed } = await supabase
      .from('unicorn_market_companies')
      .select('id, name, ticker, icon, logo_url, blurb, valuation, change_percent, raised_amount, sparkline')
      .eq('is_listed', true)
      .order('valuation', { ascending: false });

    let notes = [];
    let purchases = [];
    let purchaseError = '';
    let brokerList = [];
    let brokerNote = '';
    if (companyRow?.id) {
      const { data: noteRows } = await supabase
        .from('unicorn_investor_updates')
        .select('id, user_id, team_role, body, created_at')
        .eq('company_id', companyRow.id)
        .order('created_at', { ascending: false })
        .limit(80);
      notes = noteRows || [];
      const { data: purchaseRows, error } = await supabase
        .from('unicorn_cash_requests')
        .select('id, user_id, team_role, item_key, title, amount, details, status, reason, created_at')
        .eq('company_id', companyRow.id)
        .order('created_at', { ascending: true });
      if (error) purchaseError = cashSetupError(error) ? 'כדי שהרכישות יישמרו, מריצים פעם אחת את supabase/unicorn_cash_requests.sql' : (error.message || 'לא הצלחנו לטעון את החשבון');
      else purchases = purchaseRows || [];
      const { data: brokerRows, error: brokerLoadError } = await supabase
        .from('unicorn_broker_orders')
        .select('id, user_id, team_role, kind, symbol, shares, price, amount, details, status, reason, created_at')
        .eq('company_id', companyRow.id)
        .order('created_at', { ascending: true });
      if (brokerLoadError) brokerNote = brokerSetupError(brokerLoadError) ? 'כדי שחשבון המסחר יישמר, מריצים פעם אחת את supabase/unicorn_broker.sql' : (brokerLoadError.message || 'לא הצלחנו לטעון את חשבון המסחר');
      else brokerList = brokerRows || [];
    }

    await finish(() => {
      setProfile(dbUser);
      setTeamRole(member?.team_role || '');
      setCompany(companyRow);
      setTeam(teammates);
      setMarket(listed || []);
      setUpdates(notes);
      setCashRequests(purchases);
      setCashError(purchaseError);
      setBrokerOrders(brokerList);
      setBrokerError(brokerNote);
      if (companyRow) {
        setActivity(companyRow.blurb || '');
        setStory(companyRow.story || '');
        setVision(companyRow.vision || '');
        setEdge(companyRow.differentiation || '');
        setPalette(companyRow.palette || '');
        setColorWhy(companyRow.color_psychology || '');
        setLogoDraft(companyRow.logo_url || '');
        setIconDraft(companyRow.icon || '🦄');
      }
      if (member?.team_role) setReportRole(member.team_role);
    });
  }, [user]);

  useEffect(() => {
    reload();
    return () => {
      loadGen.current += 1;
    };
  }, [reload]);

  const refreshCash = useCallback(async () => {
    if (!company?.id) return;
    const { data, error } = await supabase
      .from('unicorn_cash_requests')
      .select('id, user_id, team_role, item_key, title, amount, details, status, reason, created_at')
      .eq('company_id', company.id)
      .order('created_at', { ascending: true });
    if (error) {
      setCashError(cashSetupError(error) ? 'כדי שהרכישות יישמרו, מריצים פעם אחת את supabase/unicorn_cash_requests.sql' : (error.message || 'לא הצלחנו לטעון את החשבון'));
      return;
    }
    setCashError('');
    setCashRequests(data || []);
  }, [company?.id]);

  const refreshBroker = useCallback(async () => {
    if (!company?.id) return;
    const { data, error } = await supabase
      .from('unicorn_broker_orders')
      .select('id, user_id, team_role, kind, symbol, shares, price, amount, details, status, reason, created_at')
      .eq('company_id', company.id)
      .order('created_at', { ascending: true });
    if (error) {
      setBrokerError(brokerSetupError(error) ? 'כדי שחשבון המסחר יישמר, מריצים פעם אחת את supabase/unicorn_broker.sql' : (error.message || 'לא הצלחנו לטעון את חשבון המסחר'));
      return;
    }
    setBrokerError('');
    setBrokerOrders(data || []);
  }, [company?.id]);

  useEffect(() => {
    if (tab !== 'cash' && tab !== 'invest') return undefined;
    refreshCash();
    refreshBroker();
    const timer = setInterval(() => {
      refreshCash();
      refreshBroker();
    }, 15000);
    return () => clearInterval(timer);
  }, [tab, refreshCash, refreshBroker]);

  const handleBuy = async (item) => {
    if (!profile?.username) return;
    setBuyMsg('');
    setBuying(item.id);
    const { error } = await supabase.rpc('request_unicorn_purchase', {
      p_username: profile.username,
      p_item_key: item.id,
      p_sqm: item.id === 'office' ? officeMeters : 0,
    });
    setBuying('');
    if (error) {
      setBuyMsg(cashSetupError(error) ? 'כדי שהרכישות יישמרו, מריצים פעם אחת את supabase/unicorn_cash_requests.sql' : (error.message || 'הרכישה נכשלה'));
      return;
    }
    await refreshCash();
  };

  const handleDecide = async (ids, status, reason = '') => {
    if (!profile?.username) return;
    setBuyMsg('');
    for (const id of ids) {
      const { error } = await supabase.rpc('decide_unicorn_purchase', {
        p_username: profile.username,
        p_request_id: Number(id),
        p_status: status,
        p_reason: reason,
      });
      if (error) {
        setBuyMsg(cashSetupError(error) ? 'כדי שהרכישות יישמרו, מריצים פעם אחת את supabase/unicorn_cash_requests.sql' : (error.message || 'הפעולה נכשלה'));
        break;
      }
    }
    await refreshCash();
  };

  const requestBroker = async (order) => {
    if (!profile?.username) return;
    setBrokerMsg('');
    setBrokerBusy(true);
    const { error } = await supabase.rpc('request_unicorn_broker', {
      p_username: profile.username,
      p_kind: order.kind,
      p_symbol: order.symbol || '',
      p_shares: order.shares || 0,
      p_price: order.price || 0,
      p_amount: order.amount || 0,
    });
    setBrokerBusy(false);
    if (error) {
      const text = brokerSetupError(error) ? 'כדי שחשבון המסחר יישמר, מריצים פעם אחת את supabase/unicorn_broker.sql' : (error.message || 'הבקשה נכשלה');
      setBrokerMsg(text);
      throw new Error(text);
    }
    setTicket(null);
    setTradeQty('');
    await refreshBroker();
  };

  const handleBrokerDecide = async (ids, status, reason = '') => {
    if (!profile?.username) return;
    setBrokerMsg('');
    for (const id of ids) {
      const { error } = await supabase.rpc('decide_unicorn_broker', {
        p_username: profile.username,
        p_order_id: Number(String(id).replace('broker:', '')),
        p_status: status,
        p_reason: reason,
      });
      if (error) {
        setBrokerMsg(brokerSetupError(error) ? 'כדי שחשבון המסחר יישמר, מריצים פעם אחת את supabase/unicorn_broker.sql' : (error.message || 'הפעולה נכשלה'));
        break;
      }
    }
    await Promise.all([refreshBroker(), refreshCash()]);
  };

  useEffect(() => {
    if (tab !== 'invest' && tab !== 'home') return undefined;
    let cancelled = false;

    const pull = async () => {
      setQuotesState((prev) => (prev === 'ready' ? 'ready' : 'loading'));
      try {
        const rows = await loadWorldQuotes();
        if (!cancelled && rows.length) {
          setQuotes(rows);
          setQuotesState('ready');
        } else if (!cancelled) {
          setQuotesState('error');
        }
      } catch {
        if (!cancelled) setQuotesState((prev) => (prev === 'ready' ? 'ready' : 'error'));
      }
    };

    pull();
    const timer = setInterval(pull, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [tab, quoteRefresh]);

  const selectTab = (id) => {
    setTab(id);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const handleSavePassword = async () => {
    const current = curPass.trim();
    const next = newPass.trim();
    const confirm = confPass.trim();
    if (!current || !next || !confirm) {
      setPassMsg({ warn: true, text: 'צריך למלא את כל השדות' });
      return;
    }
    if (next.length < 8) {
      setPassMsg({ warn: true, text: 'הסיסמה החדשה חייבת להכיל לפחות 8 תווים' });
      return;
    }
    if (next !== confirm) {
      setPassMsg({ warn: true, text: 'הסיסמאות לא תואמות' });
      return;
    }
    setSavingPass(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const authUser = authData?.user;
      if (!authUser || (profile?.auth_user_id && authUser.id !== profile.auth_user_id)) {
        setPassMsg({ warn: true, text: 'אין חיבור מאובטח פעיל. התחבר מחדש ונסה שוב' });
        return;
      }

      const authEmail = authUser.email
        || authEmailFromUsername(profile?.username, { userId: profile?.id });
      if (!authEmail) {
        setPassMsg({ warn: true, text: 'לא ניתן לאמת את החשבון. פנה למנהל המערכת' });
        return;
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: current,
      });
      if (verifyError) {
        setPassMsg({ warn: true, text: 'הסיסמה הנוכחית שגויה' });
        return;
      }

      const { error: authUpdateError } = await supabase.auth.updateUser({ password: next });
      if (authUpdateError) {
        setPassMsg({ warn: true, text: 'עדכון סיסמת הכניסה נכשל' });
        return;
      }

      setCurPass('');
      setNewPass('');
      setConfPass('');
      setPassMsg({ warn: false, text: 'הסיסמה עודכנה' });
    } catch (err) {
      setPassMsg({ warn: true, text: err?.message || 'עדכון הסיסמה נכשל' });
    } finally {
      setSavingPass(false);
    }
  };

  const missingEditSql = (error) => /save_unicorn_company_profile|save_unicorn_meeting_update|delete_unicorn_meeting_update|vision|differentiation|palette|schema cache|PGRST202/i.test(error?.message || '');

  const chosenColors = paletteColors(palette);

  const setChosenColors = (colors) => {
    setPalette(colors.slice(0, 3).join(','));
  };

  const handleSaveProfile = async (card) => {
    if (!profile?.username || !company) return;
    setSavingCard(card);
    setSavedCard('');
    window.clearTimeout(savedTimer.current);
    const { error } = await supabase.rpc('save_unicorn_company_profile', {
      p_username: profile.username,
      p_logo_url: logoDraft,
      p_icon: iconDraft || '🦄',
      p_activity: activity,
      p_story: story,
      p_vision: vision,
      p_edge: edge,
      p_palette: palette,
      p_color_psychology: colorWhy,
    });
    setSavingCard('');
    if (error) {
      setEditMsg({
        warn: true,
        text: missingEditSql(error)
          ? 'כדי שהשמירה תעבוד, מריצים פעם אחת את supabase/unicorn_student_company_fields.sql'
          : (error.message || 'השמירה נכשלה'),
      });
      return;
    }
    const next = {
      blurb: activity.trim(),
      story: story.trim(),
      vision: vision.trim(),
      differentiation: edge.trim(),
      palette,
      color_psychology: colorWhy.trim(),
      logo_url: logoDraft || null,
      icon: iconDraft || '🦄',
    };
    setCompany((prev) => prev ? { ...prev, ...next } : prev);
    setMarket((prev) => prev.map((row) => (
      row.id === company.id ? { ...row, blurb: next.blurb, logo_url: next.logo_url, icon: next.icon } : row
    )));
    setEditMsg({ warn: false, text: 'פרופיל החברה נשמר' });
    setSavedCard(card);
    savedTimer.current = window.setTimeout(() => setSavedCard(''), 1600);
  };

  const handleSaveReport = async () => {
    if (!profile?.username || !company) return;
    if (!reportBody.trim()) {
      setEditMsg({ warn: true, text: 'צריך לכתוב מה נעשה במפגש' });
      return;
    }
    setSavingReport(true);
    const { error } = await supabase.rpc('save_unicorn_meeting_update', {
      p_username: profile.username,
      p_team_role: reportRole,
      p_body: reportBody.trim(),
    });
    setSavingReport(false);
    if (error) {
      setEditMsg({
        warn: true,
        text: missingEditSql(error)
          ? 'כדי שהשמירה תעבוד, מריצים פעם אחת את supabase/unicorn_student_company_fields.sql'
          : (error.message || 'השמירה נכשלה'),
      });
      return;
    }
    const { data: noteRows } = await supabase
      .from('unicorn_investor_updates')
      .select('id, user_id, team_role, body, created_at')
      .eq('company_id', company.id)
      .order('created_at', { ascending: false })
      .limit(80);
    setUpdates(noteRows || []);
    setReportBody('');
    setReportOpen(false);
    setEditMsg({ warn: false, text: 'הדיווח נשלח' });
  };

  const handleDeleteReport = async (noteId) => {
    if (!profile?.username) return;
    const { error } = await supabase.rpc('delete_unicorn_meeting_update', {
      p_username: profile.username,
      p_update_id: noteId,
    });
    if (error) {
      setEditMsg({
        warn: true,
        text: missingEditSql(error)
          ? 'כדי שהמחיקה תעבוד, מריצים פעם אחת את supabase/unicorn_student_company_fields.sql'
          : (error.message || 'המחיקה נכשלה'),
      });
      return;
    }
    setUpdates((prev) => prev.filter((note) => note.id !== noteId));
  };

  const handleLogout = async () => {
    await logoutContext?.();
    navigate('/', { replace: true });
  };

  const listed = company?.is_listed !== false;
  const change = Number(company?.change_percent || 0);
  const up = change >= 0;
  const sentiment = change > 0 ? 'המשקיעים מאמינים בחברה' : change < 0 ? 'המשקיעים זהירים' : 'השוק מחכה לחדשות';
  const roleLabel = ROLE_LABELS[teamRole] || 'חבר צוות';
  const officeMeters = Math.min(999, Math.max(0, Math.floor(Number(officeSqm) || 0)));
  const officePrice = officeMeters * OFFICE_SQM_YEAR;
  const year = schoolYear();
  const income = Number(company?.raised_amount) || 0;
  const approvedSpend = cashRequests
    .filter((row) => row.status === 'approved')
    .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const deposits = orderSum(brokerOrders, 'deposit', 'approved');
  const withdrawals = orderSum(brokerOrders, 'withdraw', 'approved');
  const pendingDeposits = orderSum(brokerOrders, 'deposit', 'pending');
  const cashBalance = income - approvedSpend - deposits + withdrawals;
  const tillFree = Math.max(0, cashBalance - pendingDeposits);
  const brokerCash = deposits - withdrawals - orderSum(brokerOrders, 'buy', 'approved') + orderSum(brokerOrders, 'sell', 'approved');
  const brokerFree = Math.max(0, brokerCash - orderSum(brokerOrders, 'withdraw', 'pending') - orderSum(brokerOrders, 'buy', 'pending'));
  const stockValue = quotes.reduce((sum, row) => {
    const shares = shareSum(brokerOrders, row.symbol, 'buy', 'approved') - shareSum(brokerOrders, row.symbol, 'sell', 'approved');
    return sum + (shares > 0 ? shares * unitPrice(row.price) : 0);
  }, 0);
  const approvedAssets = cashRequests.filter((row) => row.status === 'approved');
  const heldShares = heldShareCount(brokerOrders);
  const brokerTotal = brokerCash + stockValue;
  const portfolioLabel = quotesState === 'loading' && heldShares > 0 && !quotes.length
    ? 'מעדכן שווי…'
    : `$${money(brokerTotal)}`;
  const bought = orderSum(brokerOrders, 'buy', 'approved');
  const sold = orderSum(brokerOrders, 'sell', 'approved');
  const returnValue = stockValue + sold - bought;
  const returnPercent = bought > 0 ? (returnValue / bought) * 100 : 0;
  const brokerHistory = [...brokerOrders].reverse().map((row) => {
    const incoming = row.kind === 'deposit' || row.kind === 'sell';
    const status = row.status === 'approved' ? 'בוצע' : row.status === 'rejected' ? 'נדחה' : 'ממתין';
    const title = row.kind === 'deposit' ? 'הפקדה לחשבון' : row.kind === 'withdraw' ? 'משיכה לתזרים' : row.kind === 'buy' ? `קניית ${row.symbol}` : `מכירת ${row.symbol}`;
    return {
      id: row.id,
      title,
      meta: [formatWhen(row.created_at), status, row.details].filter(Boolean).join(' · '),
      amount: `${incoming ? '+' : '−'}$${money(row.amount)}`,
      positive: incoming && row.status !== 'rejected',
    };
  });
  const brokerQueue = brokerOrders.map((row) => ({
    id: `broker:${row.id}`,
    title: row.kind === 'deposit' ? 'הפקדה לחשבון מסחר' : row.kind === 'withdraw' ? 'משיכה לתזרים' : row.kind === 'buy' ? `קניית ${row.symbol}` : `מכירת ${row.symbol}`,
    requester: team.find((person) => person.user_id === row.user_id)?.full_name || 'חבר צוות',
    details: [ROLE_LABELS[row.team_role], row.details].filter(Boolean).join(' · '),
    amount: Number(row.amount) || 0,
    createdAt: row.created_at,
    status: row.status,
    reason: row.reason || '',
  }));
  const queue = cashRequests.map((row) => ({
    id: String(row.id),
    title: row.title,
    requester: team.find((person) => person.user_id === row.user_id)?.full_name || 'חבר צוות',
    details: [ROLE_LABELS[row.team_role], row.details].filter(Boolean).join(' · '),
    amount: Number(row.amount) || 0,
    createdAt: row.created_at,
    status: row.status,
    reason: row.reason || '',
  }));
  const buyItems = COMPANY_BUYS.map((item) => {
    const open = cashRequests.find((row) => row.item_key === item.id && (row.status === 'pending' || row.status === 'approved'));
    const locked = Boolean(open) || buying === item.id || (item.id === 'office' && !open && officeMeters < 1);
    let buyLabel = 'לרכישה';
    if (buying === item.id) buyLabel = 'שולח…';
    else if (open?.status === 'pending') buyLabel = 'ממתין לאישור';
    else if (open?.status === 'approved') buyLabel = 'אושר';
    return {
      ...item,
      price: item.id === 'office' ? (open ? Number(open.amount) || 0 : officePrice) : item.price,
      buyLabel,
      buyDisabled: locked,
      onBuy: () => handleBuy(item),
      onAbout: () => setAboutId(item.id),
      editor: item.id === 'office' && !open ? (
        <label className="us-sqm">
          <input
            inputMode="numeric"
            dir="ltr"
            aria-label="שטח המשרד במטרים רבועים"
            placeholder="0"
            value={officeSqm}
            onChange={(e) => setOfficeSqm(e.target.value.replace(/\D/g, '').slice(0, 3))}
          />
          <span>מ״ר</span>
          <span className="us-sqm-hint">{officeMeters > 0 ? `${officeMeters} × $${OFFICE_RATE_LABEL}` : 'המחיר יתעדכן לפי המ״ר'}</span>
        </label>
      ) : null,
    };
  });

  return (
    <div className="us-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;600;700;800&display=swap');
        .us-root { position: relative; height: 100vh; height: 100dvh; color: #e8f0fa; direction: rtl; font-family: 'Heebo', Arial, sans-serif; display: flex; flex-direction: column; overflow: hidden; background-color: #05060c; background-image: url('/backgrounduni4.jpg'); background-size: cover; background-position: center top; background-repeat: no-repeat; }
        .us-bg-dim { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(90deg, rgba(0, 0, 0, 0.34) 0%, rgba(0, 0, 0, 0.08) 46%, rgba(0, 0, 0, 0) 100%), linear-gradient(180deg, rgba(14, 6, 28, 0) 0%, rgba(14, 6, 28, 0) 33%, rgba(18, 6, 36, 0.5) 50%, rgba(16, 6, 34, 0.8) 72%, rgba(10, 4, 22, 0.96) 100%), linear-gradient(180deg, rgba(5, 6, 14, 0.5) 0%, rgba(5, 6, 14, 0.74) 32%, rgba(5, 6, 14, 0.86) 100%); }
        .us-splash { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 46%, rgba(8, 72, 148, 0.42), rgba(5, 8, 18, 0) 46%), #050812; }
        .us-splash-stage { position: relative; width: 260px; height: 260px; display: flex; align-items: center; justify-content: center; }
        .us-splash-logo { position: relative; z-index: 2; width: 132px; height: auto; filter: drop-shadow(0 0 18px rgba(56, 189, 248, 0.45)); animation: us-logo-float 2.4s ease-in-out infinite; }
        .us-orb { position: absolute; left: 50%; top: 50%; border-radius: 50%; background: currentColor; box-shadow: 0 0 10px 2px currentColor; opacity: 0.9; pointer-events: none; animation-name: us-float; animation-timing-function: linear; animation-iteration-count: infinite; }
        @keyframes us-float { from { transform: rotate(0deg) translateX(var(--r)) scale(0.8); } 50% { transform: rotate(180deg) translateX(var(--r)) scale(1.15); } to { transform: rotate(360deg) translateX(var(--r)) scale(0.8); } }
        @keyframes us-logo-float { from, to { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .us-logo-btn { background: transparent; border: none; padding: 0; cursor: pointer; line-height: 0; }
        .us-scroll { position: relative; z-index: 2; flex: 1; min-height: 0; overflow-y: auto; }
        .us-wrap { max-width: 440px; margin: 0 auto; padding: 22px 18px 128px; }
        .us-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 64px; }
        .us-brand { font-size: 22px; font-weight: 800; letter-spacing: 0.4px; color: #7ee8ff; }
        .us-venture-logo { height: 46px; width: auto; display: block; object-fit: contain; }
        .us-card { background: linear-gradient(180deg, #12306e 0%, #0a1738 42%, #070e1c 100%); border: 1px solid rgba(255,255,255,0.1); border-radius: 22px; padding: 22px 20px 18px; box-shadow: 0 18px 40px rgba(0,0,0,0.28); }
        .us-bal { position: relative; width: 100%; overflow: hidden; border-radius: 1rem; background: #070709; padding: 1.5rem; margin-top: 8px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.55); }
        .us-bal-glow { position: absolute; top: -50%; left: 50%; width: 16rem; height: 16rem; transform: translateX(-50%); border-radius: 9999px; background: rgba(61, 131, 255, 0.16); filter: blur(48px); transition: background 700ms; pointer-events: none; }
        .us-bal-glow.alt { top: auto; bottom: -46%; left: auto; right: -18%; width: 13rem; height: 13rem; transform: none; background: rgba(126, 97, 255, 0.14); }
        .us-bal:hover .us-bal-glow { background: rgba(61, 131, 255, 0.22); }
        .us-bal:hover .us-bal-glow.alt { background: rgba(126, 97, 255, 0.2); }
        .us-bal-body { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 1.25rem; }
        .us-bal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid #262626; padding-bottom: 1.25rem; }
        .us-bal-person { display: flex; align-items: center; gap: 0.45rem; min-width: 0; max-width: 46%; }
        .us-bal-person-text { min-width: 0; text-align: left; }
        .us-bal-person-name, .us-bal-person-role { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .us-bal-person-name { font-size: 0.82rem; font-weight: 600; color: #e5e5e5; line-height: 1.25; }
        .us-bal-person-role { margin-top: 0.1rem; font-size: 0.7rem; color: #c4b5fd; }
        .us-bal-person-mark { flex: 0 0 auto; width: 2rem; height: 2rem; display: flex; align-items: center; justify-content: center; border-radius: 0.5rem; background: rgba(126, 97, 255, 0.16); color: #c4b5fd; }
        .us-bal-brand { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
        .us-bal-mark { flex: 0 0 auto; width: 2.75rem; height: 2.75rem; display: flex; align-items: center; justify-content: center; border-radius: 0.5rem; background: rgba(61, 131, 255, 0.14); font-size: 1.35rem; overflow: hidden; }
        .us-bal-mark img { width: 100%; height: 100%; object-fit: contain; background: #fff; }
        .us-bal-title { margin: 0; font-weight: 600; color: #e5e5e5; font-size: 1rem; line-height: 1.3; }
        .us-bal-sub { margin: 0.15rem 0 0; font-size: 0.75rem; color: #737373; }
        .us-bal-split { display: flex; }
        .us-bal-col { flex: 1; min-width: 0; padding-inline-end: 1.5rem; }
        .us-bal-col + .us-bal-col { border-inline-start: 1px solid #262626; padding-inline-start: 1.5rem; padding-inline-end: 0; }
        .us-bal-k { margin: 0; font-size: 0.75rem; font-weight: 500; color: #737373; text-align: right; }
        .us-bal-num { margin: 0.15rem 0 0; font-size: 1.25rem; font-weight: 600; color: #f5f5f5; line-height: 1.2; text-align: center; }
        .us-bal-delta { margin: 0.25rem 0 0; font-size: 0.75rem; font-weight: 500; line-height: 1.35; text-align: right; }
        .us-bal-delta .us-pct { font-size: 0.75rem; font-weight: 500; }
        .us-bal-chart { position: relative; height: 6rem; width: 100%; }
        .us-bal-chart svg { display: block; width: 100%; height: 100%; }
        .us-bal-dot { position: absolute; width: 0.75rem; height: 0.75rem; transform: translate(-50%, -50%); pointer-events: none; }
        .us-bal-dot-core { position: absolute; inset: 0; border-radius: 9999px; }
        .us-bal-dot-pulse { position: absolute; inset: 0; border-radius: 9999px; animation: us-bal-pulse 1.4s ease-out infinite; }
        @keyframes us-bal-pulse { from { transform: scale(1); opacity: 0.35; } to { transform: scale(2.8); opacity: 0; } }
        .us-bal-foot { border-top: 1px solid #262626; padding-top: 1.25rem; }
        .us-bal-btn { width: 100%; border-radius: 0.5rem; border: 1px solid rgba(125, 150, 255, 0.55); background: transparent; color: #b7c6ff; padding: 0.5rem 1rem; font-size: 0.875rem; font-weight: 500; font-family: inherit; cursor: pointer; transition: background 300ms, color 300ms, border-color 300ms; }
        .us-bal-btn:hover { background: linear-gradient(90deg, #2eadff, #7e61ff); border-color: transparent; color: #070709; }
        .us-logo { width: 88px; height: 88px; border-radius: 22px; display: flex; align-items: center; justify-content: center; font-size: 40px; background: #fff; border: 1px solid rgba(255,255,255,0.16); overflow: hidden; }
        .us-logo img { width: 100%; height: 100%; object-fit: contain; background: #fff; }
        .us-name { margin: 14px 0 0; font-size: 30px; line-height: 1.15; }
        .us-ticker { margin-top: 4px; color: rgba(255,255,255,0.55); letter-spacing: 1px; }
        .us-meta { margin-top: 8px; color: #8aa0bc; font-size: 13px; }
        .us-award { display: inline-block; margin-top: 10px; font-size: 12px; color: #fcd34d; border: 1px solid rgba(252,211,77,0.35); border-radius: 999px; padding: 3px 10px; }
        .us-price-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin-top: 22px; }
        .us-k { font-size: 12px; color: #8aa0bc; margin-bottom: 4px; }
        .us-price { font-size: 34px; font-weight: 800; line-height: 1; }
        .us-pct { font-size: 22px; font-weight: 800; }
        .us-feel { margin-top: 8px; font-size: 13px; }
        .us-chart { margin-top: 16px; width: 100%; height: 92px; display: block; }
        .us-raised { margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: baseline; }
        .us-raised strong { font-size: 20px; }
        .us-wait, .us-empty, .us-note { color: #dbe7f5; line-height: 1.6; }
        .us-title { margin: 0 0 14px; font-size: 22px; }
        .us-title.center { text-align: center; }
        .us-title.later { margin-top: 26px; }
        .us-cash-card { width: 100%; border-radius: 22px; padding: 1.5px; background: linear-gradient(90deg, rgba(140, 68, 36, 0.5) 0%, rgba(245, 62, 2, 0.4) 25%, rgba(255, 182, 0, 0.3) 50%, rgba(255, 255, 255, 0.6) 100%); box-shadow: 0 18px 40px rgba(0,0,0,0.35); margin-bottom: 14px; }
        .us-cash-face { position: relative; overflow: hidden; border-radius: 20.5px; aspect-ratio: 1.586 / 1; background: radial-gradient(120% 80% at 100% 0%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 46%), #110026; display: flex; flex-direction: row; align-items: center; justify-content: flex-start; gap: 0; padding: 12px 4px 12px 16px; }
        .us-cash-chip { position: absolute; top: 14px; left: 14px; z-index: 3; }
        .us-cash-dots { position: absolute; right: 14px; bottom: 12px; display: flex; z-index: 3; }
        .us-cash-dots span { width: 18px; height: 18px; border-radius: 50%; }
        .us-cash-dots span + span { margin-left: -8px; }
        .us-cash-coin { position: relative; width: 56%; flex: 0 0 56%; aspect-ratio: 280 / 220; display: flex; align-items: center; justify-content: center; }
        .us-cash-coin .aragon-coin-mount { width: 100%; height: 100%; }
        .us-cash-copy { position: relative; z-index: 2; flex: 1; min-width: 0; text-align: right; padding-inline-end: 2px; }
        .us-cash-label { font-size: 14px; font-weight: 800; color: rgba(255,255,255,0.82); }
        .us-cash-amount { margin-top: 2px; font-size: 30px; font-weight: 800; line-height: 1; letter-spacing: 0.5px; background: linear-gradient(135deg, #fde68a 0%, #fbbf24 38%, #f59e0b 62%, #fff4c4 100%); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
        .us-invest-title { margin: 0; text-align: center; font-size: 22px; font-weight: 800; color: #ffffff; }
        .us-invest-title.solo { margin-bottom: 16px; }
        .us-slogan { margin: 6px 0 16px; text-align: center; color: #c5d0e0; font-size: 14px; }
        .us-role-card { position: relative; width: 100%; padding: 20px; border-radius: 1.4rem; background: linear-gradient(165deg, rgba(14, 22, 44, 0.96) 0%, rgba(7, 8, 16, 0.96) 100%); border: 1px solid rgba(103, 232, 249, 0.2); color: #fff; box-shadow: inset 0 1px 0 rgba(126, 232, 255, 0.14), 0 14px 28px rgba(0, 0, 0, 0.32); margin-bottom: 18px; }
        .us-role-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 20px; }
        .us-role-logo, .us-team .us-invest-title, .us-team .us-card-title { font-size: 22px; font-weight: 800; line-height: 1.2; background: linear-gradient(90deg, #2eadff, #7e61ff); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
        .us-role-open { font-size: 0.85em; color: #b7c6ff; }
        .us-role-switch { --n: 1; --i: 0; position: relative; display: flex; background: rgba(8, 14, 32, 0.92); border: 1px solid rgba(125, 150, 255, 0.2); border-radius: 20px; padding: 4px; gap: 8px; margin-bottom: 16px; user-select: none; }
        .us-role-switch button { position: relative; z-index: 2; flex: 1; min-width: 0; text-align: center; padding: 8px 2px; border: 0; border-radius: 16px; background: transparent; cursor: pointer; color: #9aa8c4; font-weight: 500; font-family: inherit; font-size: 0.78em; transition: color 0.3s; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .us-role-switch button.on, .us-role-switch button:hover { color: #fff; }
        .us-role-slider { position: absolute; top: 4px; bottom: 4px; inset-inline-start: 4px; width: calc((100% - 8px - (var(--n) - 1) * 8px) / var(--n)); border-radius: 16px; z-index: 1; background: linear-gradient(90deg, rgba(46, 173, 255, 0.42), rgba(126, 97, 255, 0.55)); border: 1px solid rgba(183, 198, 255, 0.4); backdrop-filter: blur(0.5px); -webkit-backdrop-filter: blur(1px); box-shadow: 0 4px 8px rgba(0, 0, 0, 0.35), inset 0 -2px 4px rgba(255, 255, 255, 0.16); transition: transform 0.9s cubic-bezier(0.22, 0.8, 0.24, 1); transform: translateX(calc(var(--i) * -1 * (100% + 8px))); }
        .us-role-info { display: flex; align-items: center; justify-content: center; gap: 16px; }
        .us-role-info.next { animation: us-role-next 0.9s cubic-bezier(0.22, 0.8, 0.24, 1); }
        .us-role-info.prev { animation: us-role-prev 0.9s cubic-bezier(0.22, 0.8, 0.24, 1); }
        .us-role-copy { min-width: 0; text-align: left; }
        .us-role-person { font-size: 1.6em; font-weight: 800; margin-bottom: 4px; line-height: 1.2; }
        .us-role-job { font-size: 0.9em; color: #c4b5fd; font-weight: 700; }
        .us-role-art { flex: 0 0 auto; width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; border-radius: 16px; background: rgba(61, 131, 255, 0.1); }
        .us-role-art svg { stroke: url(#us-role-stroke); }
        @keyframes us-role-next { from { opacity: 0.2; transform: translateX(-42px); } to { opacity: 1; transform: none; } }
        @keyframes us-role-prev { from { opacity: 0.2; transform: translateX(42px); } to { opacity: 1; transform: none; } }
        .us-input, .us-text, .us-select { width: 100%; box-sizing: border-box; background: #060b18; border: 1px solid #1a2a4a; color: #e0f0ff; border-radius: 8px; padding: 10px 12px; font-size: 14px; font-family: inherit; margin-top: 8px; }
        .us-text { min-height: 96px; resize: vertical; }
        .us-file { display: none; }
        .us-file-btn { display: inline-flex; margin-top: 8px; color: #67e8f9; cursor: pointer; font-size: 13px; font-weight: 700; }
        .us-mark-actions { position: relative; display: flex; align-items: center; gap: 8px; }
        .us-mark-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 84px; height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid rgba(125, 150, 255, 0.5); background: transparent; color: #b7c6ff; font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer; }
        .us-mark-btn.on { background: rgba(61, 131, 255, 0.22); color: #fff; }
        .us-emoji-pop { position: absolute; top: calc(100% + 8px); inset-inline-start: 0; z-index: 4; display: flex; flex-wrap: wrap; gap: 6px; width: 228px; padding: 8px; border-radius: 12px; background: #070e1c; border: 1px solid rgba(125, 150, 255, 0.35); box-shadow: 0 12px 24px rgba(0,0,0,0.35); }
        .us-logo-edit { width: 72px; height: 72px; border-radius: 16px; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 32px; }
        .us-logo-edit img { width: 100%; height: 100%; object-fit: contain; }
        .us-preview { background: linear-gradient(180deg, #12306e 0%, #0a1738 100%); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 14px; margin-bottom: 12px; }
        .us-note-role { color: #67e8f9; font-size: 12px; font-weight: 700; }
        .us-brand-row { display: flex; align-items: center; gap: 14px; }
        .us-emoji-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .us-emoji { width: 34px; height: 34px; border-radius: 8px; border: 1px solid #1a2a4a; background: #060b18; cursor: pointer; font-size: 16px; }
        .us-emoji.on { border-color: #67e8f9; background: #0a2040; }
        .us-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
        .us-card-title { margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; line-height: 1.2; }
        .us-color-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 4px; }
        .us-color-slot { position: relative; width: 54px; height: 54px; border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); }
        .us-color-slot input[type='color'] { position: absolute; inset: -10px; z-index: 0; width: 80px; height: 80px; border: 0; padding: 0; background: transparent; cursor: pointer; }
        .us-color-x { position: absolute; top: 2px; left: 2px; z-index: 2; width: 16px; height: 16px; border: 0; border-radius: 50%; background: rgba(0,0,0,0.55); color: #fff; font-size: 11px; line-height: 16px; cursor: pointer; padding: 0; }
        .us-color-add { min-width: 92px; height: 54px; border-radius: 16px; border: 1px dashed #1a4a80; color: #7ee8ff; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; font-family: inherit; background: transparent; cursor: pointer; }
        .us-color-pick { display: flex; align-items: center; gap: 8px; }
        .us-color-fan { width: 54px; height: 54px; padding: 0; border: 0; border-radius: 16px; background: transparent; cursor: pointer; }
        .us-color-commit { height: 54px; min-width: 108px; border: 0; border-radius: 16px; padding: 0 14px; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
        .us-color-cancel { height: 54px; border: 0; background: transparent; color: #9aa8c4; font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
        .us-palette { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
        .us-swatch { border: 1px solid #1a2a4a; background: #060b18; border-radius: 12px; padding: 8px; cursor: pointer; color: #e8f0fa; min-width: 92px; }
        .us-swatch.on { border-color: #67e8f9; }
        .us-dots { display: flex; gap: 4px; margin-bottom: 4px; }
        .us-dot { width: 14px; height: 14px; border-radius: 50%; }
        .us-report-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .us-report { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; }
        .us-del { background: transparent; border: none; color: #fca5a5; cursor: pointer; font-family: inherit; font-size: 12px; }
        .us-report-hit { flex: 1; min-width: 0; background: transparent; border: none; color: inherit; text-align: right; cursor: pointer; font-family: inherit; padding: 0; }
        .us-glow-list { display: flex; flex-direction: column; gap: 20px; margin-top: 28px; }
        .us-glow { display: flex; flex-direction: column; isolation: isolate; position: relative; width: 100%; min-height: 8rem; margin: 0; padding: 0; text-align: right; background: linear-gradient(165deg, rgba(18, 52, 118, 0.94) 0%, rgba(10, 24, 58, 0.92) 46%, rgba(6, 12, 28, 0.9) 100%); border: 1px solid rgba(103, 232, 249, 0.22); border-radius: 1rem; overflow: hidden; font-family: 'Heebo', 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif; font-size: 16px; --gradient: linear-gradient(to bottom, #2eadff, #3d83ff, #7e61ff); --color: #32a6ff; cursor: default; backdrop-filter: blur(14px) saturate(1.45); -webkit-backdrop-filter: blur(14px) saturate(1.45); box-shadow: inset 0 1px 0 rgba(126, 232, 255, 0.2), 0 14px 28px rgba(0, 0, 0, 0.32); }
        button.us-glow { cursor: pointer; }
        .us-glow:before { position: absolute; content: ""; inset: 0.0625rem; border-radius: 0.9375rem; background: radial-gradient(120% 90% at 100% 0%, rgba(46, 173, 255, 0.28), transparent 52%), linear-gradient(180deg, rgba(255,255,255,0.05), transparent 42%); z-index: 2; }
        .us-glow:after { position: absolute; content: ""; width: 0.25rem; inset: 0.65rem 0.85rem 0.65rem auto; border-radius: 0.125rem; background: var(--gradient); transition: transform 300ms ease; z-index: 4; }
        .us-glow:hover:after { transform: translateX(-0.15rem); }
        .us-glow-title { padding: 0.65rem 1.7rem 0.4rem 1rem; font-weight: 800; font-size: 1.1rem; transition: transform 300ms ease; z-index: 5; position: relative; background: var(--gradient); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
        .us-glow:hover .us-glow-title { transform: translateX(-0.15rem); }
        .us-glow-body { color: #d5e4f6; padding: 0 1.7rem 0.9rem 1rem; transition: transform 300ms ease; z-index: 5; position: relative; line-height: 1.45; white-space: pre-wrap; }
        .us-glow:hover .us-glow-body { transform: translateX(-0.25rem); }
        .us-glow-spot, .us-glow-edge { position: absolute; width: 20rem; height: 20rem; transform: translate(-50%, -50%); background: radial-gradient(circle closest-side at center, white, transparent); opacity: 0; transition: opacity 300ms ease; pointer-events: none; }
        .us-glow-spot { z-index: 3; }
        .us-glow-edge { z-index: 1; }
        .us-glow:hover .us-glow-spot { opacity: 0.1; }
        .us-glow:hover .us-glow-edge { opacity: 0.1; }
        .us-inv { --us-inv-white: #fff; --us-inv-black: hsl(222, 28%, 8%); --us-inv-paragraph: hsl(220, 14%, 78%); --us-inv-line: rgba(255,255,255,0.1); --us-inv-primary: #67e8f9; position: relative; isolation: isolate; display: flex; flex-direction: column; gap: 1rem; width: 100%; margin-top: 28px; padding: 1rem 1rem 1.1rem; border-radius: 1rem; font-family: 'Heebo', 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif; box-shadow: 0px -16px 24px 0px rgba(255, 255, 255, 0.16) inset; }
        .us-inv-border { overflow: hidden; pointer-events: none; position: absolute; z-index: 0; inset: -1px; border-radius: 1rem; background-image: linear-gradient(0deg, hsl(0, 0%, 100%) -50%, hsl(230, 18%, 32%) 100%); }
        .us-inv-border::before { content: ""; pointer-events: none; position: absolute; z-index: 1; top: 50%; left: 50%; width: 200%; height: 10rem; transform-origin: left center; background-image: linear-gradient(0deg, hsla(0, 0%, 100%, 0) 0%, #2eadff 40%, #7e61ff 60%, hsla(230, 20%, 30%, 0) 100%); animation: us-inv-spin 8s linear infinite; }
        @keyframes us-inv-spin { from { transform: translate(-50%, -50%) rotate(0deg); } to { transform: translate(-50%, -50%) rotate(360deg); } }
        .us-inv-fill { position: absolute; z-index: 1; inset: 1px; border-radius: calc(1rem - 1px); pointer-events: none; background-color: rgba(8, 14, 28, 0.88); background-image: radial-gradient(at 88% 40%, rgba(8, 14, 28, 0.96) 0px, transparent 85%), radial-gradient(at 49% 30%, rgba(8, 14, 28, 0.9) 0px, transparent 85%), radial-gradient(at 14% 26%, rgba(8, 14, 28, 0.9) 0px, transparent 85%), radial-gradient(at 0% 64%, hsl(217, 90%, 28%) 0px, transparent 85%), radial-gradient(at 41% 94%, hsl(258, 72%, 42%) 0px, transparent 85%), radial-gradient(at 100% 99%, hsl(222, 70%, 12%) 0px, transparent 85%); }
        .us-inv-head, .us-inv-line, .us-inv-list, .us-inv-empty { position: relative; z-index: 2; }
        .us-inv-title { font-size: 1.15rem; font-weight: 800; color: var(--us-inv-white); }
        .us-inv-sub { margin: 0.25rem 0 0; font-size: 0.85rem; color: var(--us-inv-paragraph); }
        .us-inv-line { width: 100%; height: 0.1rem; margin: 0; background-color: var(--us-inv-line); border: none; }
        .us-inv-list { display: flex; flex-direction: column; gap: 0.65rem; margin: 0; padding: 0; list-style: none; }
        .us-inv-item { display: flex; align-items: flex-start; gap: 0.6rem; width: 100%; padding: 0; background: transparent; border: 0; color: inherit; font: inherit; text-align: right; cursor: pointer; }
        .us-inv-check { display: flex; justify-content: center; align-items: center; flex: 0 0 auto; width: 1.15rem; height: 1.15rem; margin-top: 0.15rem; background-color: var(--us-inv-primary); border-radius: 50%; }
        .us-inv-check-svg { width: 0.8rem; height: 0.8rem; fill: var(--us-inv-black); }
        .us-inv-text { min-width: 0; display: flex; flex-direction: column; gap: 0.15rem; }
        .us-inv-meta { font-size: 0.75rem; color: var(--us-inv-paragraph); }
        .us-inv-excerpt { font-size: 0.92rem; line-height: 1.4; color: var(--us-inv-white); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .us-inv-empty { margin: 0; font-size: 0.9rem; color: var(--us-inv-paragraph); }
        .us-home-line { margin: 0 0 8px; color: #dbe7f5; line-height: 1.5; }
        .us-assets { margin-top: 22px; }
        .us-assets .us-invest-title { margin-bottom: 12px; }
        .us-asset { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: #070e1c; border: 1px solid #1a2a4a; border-radius: 14px; padding: 12px 14px; margin-bottom: 8px; }
        .us-asset-name { font-weight: 700; }
        .us-asset-sub { color: #8aa0bc; font-size: 12px; margin-top: 2px; }
        .us-asset-sum { flex-shrink: 0; font-weight: 800; color: #e8f0fa; }
        .us-asset.total { border-color: rgba(125, 150, 255, 0.38); background: linear-gradient(180deg, #10244d 0%, #070e1c 100%); }
        .us-swatch-dot { width: 28px; height: 28px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.25); }
        .us-modal-bg { position: fixed; inset: 0; z-index: 120; background: rgba(0,0,0,0.72); display: flex; align-items: flex-end; justify-content: center; padding: 16px; }
        .us-modal-bg.center { align-items: center; }
        .us-modal { width: min(440px, 100%); background: #070e1c; border: 1px solid #1a2a4a; border-radius: 18px; padding: 18px; max-height: 80vh; overflow: auto; }
        .us-crop-frame { width: 260px; height: 260px; margin: 14px auto; overflow: hidden; position: relative; border-radius: 18px; border: 1px solid rgba(125, 150, 255, 0.45); background: #050812; touch-action: none; cursor: grab; }
        .us-crop-frame img { position: absolute; left: 0; top: 0; max-width: none; user-select: none; pointer-events: none; }
        .us-crop-zoom { display: flex; align-items: center; gap: 8px; }
        .us-crop-zoom input { flex: 1; accent-color: #7e61ff; }
        .us-crop-zoom button { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(125, 150, 255, 0.45); background: transparent; color: #b7c6ff; font-size: 20px; font-family: inherit; cursor: pointer; }
        .us-crop-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
        .us-modal p { margin: 12px 0 0; color: #e8f0fa; line-height: 1.6; white-space: pre-wrap; }
        .us-save { margin-top: 12px; background: #0a2040; border: 1px solid #00c8ff; color: #7ee8ff; border-radius: 8px; padding: 10px 14px; cursor: pointer; font-weight: 800; font-family: inherit; }
        .us-save:disabled { opacity: 0.5; cursor: not-allowed; }
        .us-bookmark { width: 100px; height: 40px; border-radius: 40px; border: 1px solid rgba(255, 255, 255, 0.349); background-color: rgb(12, 12, 12); display: flex; align-items: center; justify-content: center; cursor: pointer; transition-duration: 0.3s; overflow: hidden; padding: 0; font-family: inherit; direction: ltr; flex-shrink: 0; }
        .us-bookmark-icon { width: 30px; height: 30px; background: linear-gradient(to bottom, rgb(255, 136, 255), rgb(172, 70, 255)); border-radius: 50px; display: flex; align-items: center; justify-content: center; overflow: hidden; z-index: 2; transition-duration: 0.3s; }
        .us-bookmark-svg { border-radius: 1px; fill: #111; }
        .us-bookmark-text { height: 100%; width: 60px; display: flex; align-items: center; justify-content: center; color: white; z-index: 1; transition-duration: 0.3s; font-size: 1.04em; font-weight: 700; margin: 0; white-space: nowrap; }
        .us-bookmark:hover .us-bookmark-icon { width: 90px; transition-duration: 0.3s; }
        .us-bookmark:hover .us-bookmark-text { transform: translate(10px); width: 0; font-size: 0; transition-duration: 0.3s; }
        .us-bookmark:active { transform: scale(0.95); transition-duration: 0.3s; }
        .us-bookmark:disabled { opacity: 0.5; cursor: not-allowed; }
        .us-bookmark:disabled:hover .us-bookmark-icon { width: 30px; }
        .us-bookmark:disabled:hover .us-bookmark-text { transform: none; width: 60px; font-size: 1.04em; }
        .us-bookmark.done { background: #14532d; border-color: rgba(110, 231, 183, 0.7); }
        .us-bookmark.done .us-bookmark-icon { width: 90px; background: linear-gradient(to bottom, #86efac, #16a34a); }
        .us-bookmark.done .us-bookmark-text { width: 0; font-size: 0; transform: none; }
        .us-bookmark.done:hover .us-bookmark-icon { width: 90px; }
        .us-bookmark.done:hover .us-bookmark-text { width: 0; font-size: 0; transform: none; }
        .us-bookmark-check { fill: none; stroke: #052e16; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
        .us-pass-msg { margin: 10px 0 0; font-size: 13px; }
        .us-pass-msg.warn { color: #fda4af; }
        .us-pass-msg.ok { color: #6ee7b7; }
        .us-usd { display: block; font-size: 14px; font-weight: 800; }
        .us-row { display: flex; align-items: center; gap: 10px; background: #070e1c; border: 1px solid #1a2a4a; border-radius: 14px; padding: 12px; margin-bottom: 8px; }
        .us-invest-stocks { margin-top: 36px; }
        .us-stock { margin-bottom: 8px; background: #070e1c; border: 1px solid #1a2a4a; border-radius: 14px; overflow: hidden; }
        .us-stock .us-row { width: 100%; margin: 0; border: 0; border-radius: 0; background: transparent; color: inherit; font-family: inherit; cursor: pointer; text-align: inherit; }
        .us-quote { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.85s cubic-bezier(0.22, 0.8, 0.24, 1); }
        .us-stock.open .us-quote { grid-template-rows: 1fr; }
        .us-quote-clip { overflow: hidden; }
        .us-quote-board { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 0 12px 12px; }
        .us-rate { width: 100%; border: 1px solid rgba(125, 150, 255, 0.28); border-radius: 12px; background: rgba(8, 14, 32, 0.92); padding: 10px 8px; text-align: center; color: inherit; font-family: inherit; cursor: pointer; }
        .us-rate.on { border-color: rgba(126, 97, 255, 0.8); }
        .us-rate span { display: block; font-size: 12px; font-weight: 700; color: #b7c6ff; }
        .us-rate strong { display: block; margin-top: 4px; font-size: 16px; font-weight: 800; line-height: 1.1; background: linear-gradient(90deg, #2eadff, #7e61ff); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
        .us-trade { padding: 0 12px 12px; }
        .us-trade p { margin: 0 0 8px; text-align: center; color: #dbe7f5; font-size: 12px; }
        .us-trade-row { display: flex; gap: 8px; }
        .us-trade input { width: 88px; height: 40px; box-sizing: border-box; border-radius: 12px; border: 1px solid rgba(255,255,255,0.28); background: rgba(0,0,0,0.28); color: #fff; text-align: center; font-family: inherit; font-size: 16px; font-weight: 800; }
        .us-trade button { flex: 1; height: 40px; border-radius: 12px; border: 1px solid rgba(125, 150, 255, 0.45); background: transparent; color: #fff; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
        .us-trade button.go { border: 0; background: linear-gradient(90deg, #2eadff, #7e61ff); }
        .us-trade button:disabled { opacity: 0.4; cursor: default; }
        .us-row.mine { border-color: #1a4a80; }
        .us-row-main { flex: 1; min-width: 0; }
        .us-row-name { font-weight: 700; }
        .us-row-sub { color: #8aa0bc; font-size: 12px; margin-top: 2px; }
        .us-mini { width: 72px; height: 32px; flex-shrink: 0; }
        .us-row-price { text-align: left; min-width: 92px; }
        .us-row-price .us-pct { font-size: 14px; }
        .us-row-price strong { display: block; font-size: 14px; }
        .us-mine { color: #67e8f9; font-size: 11px; margin-right: 6px; }
        .us-icon { width: 36px; height: 36px; border-radius: 10px; background: #fff; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; overflow: hidden; }
        .us-ticker-letter { font-size: 18px; font-weight: 800; line-height: 1; background: linear-gradient(135deg, #2eadff, #3d83ff, #7e61ff); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
        .us-icon img { width: 100%; height: 100%; object-fit: contain; background: #fff; }
        .us-stat { background: #070e1c; border: 1px solid #1a2a4a; border-radius: 16px; padding: 16px; margin-bottom: 12px; }
        .us-stat strong { font-size: 28px; }
        .us-sqm { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .us-sqm input { width: 72px; height: 36px; box-sizing: border-box; border-radius: 10px; border: 1px solid rgba(255,255,255,0.55); background: rgba(0,0,0,0.35); color: #fff; text-align: center; font-family: inherit; font-size: 16px; font-weight: 800; }
        .us-sqm span { font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.82); }
        .us-sqm-hint { flex-basis: 100%; font-size: 11px; font-weight: 700; color: #fde68a; }
        .us-person-role { color: #67e8f9; font-size: 12px; }
        .us-out { width: 100%; margin-top: 16px; background: transparent; border: 1px solid #1a2a4a; color: #8aa0bc; border-radius: 10px; padding: 12px; cursor: pointer; font-family: inherit; font-size: 15px; }
      `}</style>

      <div className="us-bg-dim" aria-hidden="true" />
      <div className="us-scroll" ref={scrollRef}>
        <div className="us-wrap">
          <div className="us-top">
            <div className="us-brand">יוניקורן</div>
            <button type="button" className="us-logo-btn" onClick={reload} aria-label="רענון הנתונים">
              <img className="us-venture-logo" src={unicornLogo} alt="" />
            </button>
          </div>
          {loading ? <p>טוען את החברה…</p> : null}

          {!loading && tab === 'home' ? (
            <>
              {company ? (
                <section className="us-bal">
                  <div className="us-bal-glow" aria-hidden="true" />
                  <div className="us-bal-glow alt" aria-hidden="true" />
                  <div className="us-bal-body">
                    <div className="us-bal-head">
                      <div className="us-bal-brand">
                        <div className="us-bal-mark">
                          {company.logo_url ? <img src={company.logo_url} alt="" /> : (company.icon || '🦄')}
                        </div>
                        <div>
                          <p className="us-bal-title">{company.name}</p>
                          <p className="us-bal-sub">{[company.ticker, company.school, company.age_group].filter(Boolean).join(' · ')}</p>
                          {company.award_title ? <div className="us-award">{company.award_title}</div> : null}
                        </div>
                      </div>
                      {profile ? (
                        <div className="us-bal-person">
                          <div className="us-bal-person-text">
                            <p className="us-bal-person-name">{profile.full_name}</p>
                            <p className="us-bal-person-role">{roleLabel}</p>
                          </div>
                          <div className="us-bal-person-mark" aria-hidden="true">
                            <Briefcase size={16} strokeWidth={1.75} />
                          </div>
                        </div>
                      ) : null}
                    </div>
                    {listed ? (
                      <>
                        <div className="us-bal-split">
                          <div className="us-bal-col">
                            <p className="us-bal-k">שווי החברה</p>
                            <p className="us-bal-num" dir="ltr">${money(company.valuation)}</p>
                            <p className="us-bal-delta" style={{ color: up ? '#9eb6ff' : '#c4b5fd' }} dir="ltr">{`${up ? '+' : ''}${change.toFixed(1)}%`}</p>
                          </div>
                          <div className="us-bal-col">
                            <p className="us-bal-k">כספים שגויסו</p>
                            <p className="us-bal-num" dir="ltr">${money(company.raised_amount)}</p>
                            <p className="us-bal-delta" style={{ color: up ? '#9eb6ff' : '#c4b5fd' }}>{sentiment}</p>
                          </div>
                        </div>
                        <AuroraChart values={company.sparkline} />
                        <div className="us-bal-foot">
                          <button type="button" className="us-bal-btn" onClick={() => selectTab('market')}>לבורסה</button>
                        </div>
                      </>
                    ) : (
                      <p className="us-wait">החברה עדיין לא נסחרת בבורסה. שווי החברה יופיע כאן ברגע שהיא תירשם.</p>
                    )}
                  </div>
                </section>
              ) : (
                <p className="us-empty">החשבון עדיין לא משויך לחברה. מבקשים מהמדריך לשייך אותו במסך יוניקורן.</p>
              )}
              {company ? (
                <section className="us-assets" aria-label="רשימת נכסים">
                  <h2 className="us-invest-title">רשימת נכסים</h2>
                  {approvedAssets.map((row) => (
                    <div className="us-asset" key={row.id}>
                      <div>
                        <div className="us-asset-name">{row.title}</div>
                        {row.details ? <div className="us-asset-sub">{row.details}</div> : <div className="us-asset-sub">עלות הקנייה</div>}
                      </div>
                      <div className="us-asset-sum" dir="ltr">${money(row.amount)}</div>
                    </div>
                  ))}
                  {!approvedAssets.length ? <p className="us-empty">עדיין אין רכישות שאושרו.</p> : null}
                  <div className="us-asset total">
                    <div>
                      <div className="us-asset-name">תיק השקעות</div>
                      <div className="us-asset-sub">{heldShares > 0 ? `מזומן ומניות · ${heldShares} מניות` : 'מזומן ומניות'}</div>
                    </div>
                    <div className="us-asset-sum" dir="ltr">{portfolioLabel}</div>
                  </div>
                  <div className="us-asset total">
                    <div>
                      <div className="us-asset-name">יתרת כספים מזומנים</div>
                      <div className="us-asset-sub">בקופה</div>
                    </div>
                    <div className="us-asset-sum" dir="ltr">${money(cashBalance)}</div>
                  </div>
                </section>
              ) : null}
              {company ? (
                <>
                  <div className="us-glow-list">
                    {[
                      ['מה החברה עושה', company.blurb],
                      ['הסבר קצר', company.story],
                      ['החזון', company.vision],
                      ['הבידול', company.differentiation],
                    ].filter(([, text]) => String(text || '').trim()).map(([title, text]) => (
                      <GlowCard key={title} title={title}>{text}</GlowCard>
                    ))}
                    {(paletteColors(company.palette).length || company.color_psychology) ? (
                      <GlowCard title="פלטת הצבעים">
                        {paletteColors(company.palette).length ? (
                          <span className="us-color-row" style={{ marginBottom: 8 }}>
                            {paletteColors(company.palette).map((color) => (
                              <span key={color} className="us-swatch-dot" style={{ background: color }} />
                            ))}
                          </span>
                        ) : null}
                        {company.color_psychology || ''}
                      </GlowCard>
                    ) : null}
                  </div>
                  <ReportsCard notes={updates.slice(0, 6)} team={team} onOpen={setOpenReport} />
                </>
              ) : null}
            </>
          ) : null}

          {!loading && tab === 'market' ? (
            <>
              {market.map((row) => {
                const rowUp = Number(row.change_percent || 0) >= 0;
                const mine = row.id === company?.id;
                return (
                  <div className={`us-row ${mine ? 'mine' : ''}`} key={row.id}>
                    <div className="us-icon">{row.logo_url ? <img src={row.logo_url} alt="" /> : (row.icon || '🦄')}</div>
                    <div className="us-row-main">
                      <div className="us-row-name">
                        {row.name}
                        {mine ? <span className="us-mine">החברה שלי</span> : null}
                      </div>
                      <div className="us-row-sub">{row.blurb || row.ticker}</div>
                    </div>
                    <Spark values={row.sparkline} up={rowUp} width={72} height={32} className="us-mini" />
                    <div className="us-row-price">
                      <strong>${money(row.valuation)}</strong>
                      <Percent value={row.change_percent} />
                    </div>
                  </div>
                );
              })}
            </>
          ) : null}

          {!loading && tab === 'team' ? (
            <div className="us-team">
              <h2 className="us-invest-title">הנהלת החברה</h2>
              <p className="us-slogan">המנהלים והשותפים של החברה</p>
              {team.length ? <TeamRoleCard members={team} /> : <p className="us-empty">עדיין אין הנהלה לחברה.</p>}

              {company ? (
                <>
                  <div className="us-stat" style={{ marginTop: 18 }}>
                    <div className="us-card-head">
                      <h3 className="us-card-title">הסמל</h3>
                      <SaveBookmarkButton onClick={() => handleSaveProfile('logo')} disabled={savingCard === 'logo'} busy={savingCard === 'logo'} done={savedCard === 'logo'} />
                    </div>
                    <div className="us-brand-row">
                      <div className="us-logo-edit">
                        {logoDraft ? <img src={logoDraft} alt="" /> : (iconDraft || '🦄')}
                      </div>
                      <div className="us-mark-actions">
                        <label className="us-mark-btn">
                          תמונה
                          <input
                            className="us-file"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={async (event) => {
                              const file = event.target.files?.[0];
                              event.target.value = '';
                              if (!file) return;
                              setEmojiOpen(false);
                              try {
                                setCropSource(await loadLogoImage(file));
                              } catch (err) {
                                setEditMsg({ warn: true, text: err.message || 'העלאת הלוגו נכשלה' });
                              }
                            }}
                          />
                        </label>
                        <button type="button" className={`us-mark-btn ${emojiOpen ? 'on' : ''}`} onClick={() => setEmojiOpen((open) => !open)}>אימוג׳י</button>
                        {emojiOpen ? (
                          <div className="us-emoji-pop">
                            {ICON_PRESETS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                className={`us-emoji ${!logoDraft && iconDraft === emoji ? 'on' : ''}`}
                                onClick={() => { setIconDraft(emoji); setLogoDraft(''); setEmojiOpen(false); }}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="us-stat">
                    <div className="us-card-head">
                      <h3 className="us-card-title">פרופיל חברה</h3>
                      <SaveBookmarkButton onClick={() => handleSaveProfile('profile')} disabled={savingCard === 'profile'} busy={savingCard === 'profile'} done={savedCard === 'profile'} />
                    </div>
                    <input className="us-input" maxLength={180} placeholder="מה החברה עושה במשפט אחד" value={activity} onChange={(e) => setActivity(e.target.value)} />
                    <textarea className="us-text" maxLength={800} placeholder="הסבר קצר על החברה" value={story} onChange={(e) => setStory(e.target.value)} />
                    <input className="us-input" maxLength={300} placeholder="החזון של החברה" value={vision} onChange={(e) => setVision(e.target.value)} />
                    <input className="us-input" maxLength={300} placeholder="הבידול של החברה" value={edge} onChange={(e) => setEdge(e.target.value)} />
                  </div>

                  <div className="us-stat">
                    <div className="us-card-head">
                      <h3 className="us-card-title">שיווק · פלטת הצבעים</h3>
                      <SaveBookmarkButton onClick={() => handleSaveProfile('colors')} disabled={savingCard === 'colors'} busy={savingCard === 'colors'} done={savedCard === 'colors'} />
                    </div>
                    <div className="us-color-row">
                      {chosenColors.map((color, index) => (
                        <div className="us-color-slot" key={`${color}-${index}`} style={{ background: color }}>
                          <button type="button" className="us-color-x" onClick={() => setChosenColors(chosenColors.filter((_, i) => i !== index))} aria-label="הסר צבע">×</button>
                          <input
                            type="color"
                            value={color}
                            aria-label={`צבע ${index + 1}`}
                            onChange={(event) => {
                              const next = [...chosenColors];
                              next[index] = event.target.value;
                              setChosenColors(next);
                            }}
                          />
                        </div>
                      ))}
                      {chosenColors.length < 3 && !colorDraft ? (
                        <button
                          type="button"
                          className="us-color-add"
                          onClick={() => {
                            openColorFan.current = true;
                            setColorDraft('#67e8f9');
                          }}
                        >
                          הוסף צבע
                        </button>
                      ) : null}
                      {chosenColors.length < 3 && colorDraft ? (
                        <div className="us-color-pick">
                          <input
                            ref={colorInputRef}
                            className="us-color-fan"
                            type="color"
                            value={colorDraft}
                            aria-label="מניפת צבעים"
                            onInput={(event) => setColorDraft(event.target.value)}
                            onChange={(event) => setColorDraft(event.target.value)}
                          />
                          <button
                            type="button"
                            className="us-color-commit"
                            style={{ background: colorDraft, color: colorInk(colorDraft) }}
                            onClick={() => {
                              setChosenColors([...chosenColors, colorDraft]);
                              setColorDraft('');
                            }}
                          >
                            הוסף צבע
                          </button>
                          <button type="button" className="us-color-cancel" onClick={() => setColorDraft('')}>ביטול</button>
                        </div>
                      ) : null}
                    </div>
                    <p className="us-row-sub">עד 3 צבעים. בוחרים במניפה, רואים תצוגה מקדימה, ואז לוחצים הוסף צבע.</p>
                    <textarea className="us-text" maxLength={500} placeholder="הפסיכולוגיה שמאחורי" value={colorWhy} onChange={(e) => setColorWhy(e.target.value)} />
                  </div>

                  <div className="us-stat">
                    <div className="us-report-head">
                      <h3 className="us-card-title">דיווח למשקיעים</h3>
                      <button type="button" className="us-save" style={{ marginTop: 0 }} onClick={() => setReportOpen((open) => !open)}>
                        {reportOpen ? 'סגור' : 'דיווח חדש'}
                      </button>
                    </div>
                    {reportOpen ? (
                      <>
                        <select className="us-select" value={reportRole} onChange={(e) => setReportRole(e.target.value)}>
                          {Object.entries(ROLE_LABELS).map(([id, label]) => (
                            <option key={id} value={id}>{label}</option>
                          ))}
                        </select>
                        <textarea className="us-text" maxLength={800} placeholder="מה עשיתי במפגש ועל מה עבדנו" value={reportBody} onChange={(e) => setReportBody(e.target.value)} />
                        <button type="button" className="us-save" onClick={handleSaveReport} disabled={savingReport}>{savingReport ? 'שולח…' : 'שגר דיווח'}</button>
                      </>
                    ) : null}
                    {updates.map((note) => {
                      const author = team.find((person) => person.user_id === note.user_id);
                      return (
                        <div className="us-report" key={note.id} style={{ marginTop: 12 }}>
                          <button type="button" className="us-report-hit" onClick={() => setOpenReport(note)}>
                            <div className="us-note-role">
                              {ROLE_LABELS[note.team_role] || note.team_role}
                              {author?.full_name ? ` · ${author.full_name}` : ''}
                              {' · '}
                              <span dir="ltr">{formatWhen(note.created_at)}</span>
                            </div>
                            <div className="us-row-sub">{note.body}</div>
                          </button>
                          <button type="button" className="us-del" onClick={() => handleDeleteReport(note.id)}>מחיקה</button>
                        </div>
                      );
                    })}
                    {!updates.length ? <p className="us-empty">עדיין אין דיווחים.</p> : null}
                  </div>
                  {editMsg ? <p className={`us-pass-msg ${editMsg.warn ? 'warn' : 'ok'}`}>{editMsg.text}</p> : null}
                </>
              ) : null}
            </div>
          ) : null}

          {!loading && tab === 'cash' ? (
            <>
              <h2 className="us-invest-title">ניהול תזרים</h2>
              <p className="us-slogan">ניהול תזרים המזומנים של החברה</p>
              <section className="us-cash-card" aria-label={`יתרה בקופה $${money(cashBalance)}`}>
                <div className="us-cash-face">
                  <svg className="us-cash-chip" width="36" height="26" viewBox="0 0 22 16" aria-hidden="true">
                    <defs>
                      <linearGradient id="us-cash-chip-grad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fff6d2" />
                        <stop offset="40%" stopColor="#f0c45a" />
                        <stop offset="100%" stopColor="#b8862f" />
                      </linearGradient>
                    </defs>
                    <rect x="0.7" y="0.7" width="20.6" height="14.6" rx="2.4" fill="url(#us-cash-chip-grad)" stroke="#fff8dc" strokeWidth="0.7" />
                    <rect x="4.2" y="2.4" width="13.6" height="11.2" rx="1.1" fill="none" stroke="#8a5a16" strokeWidth="0.6" />
                    <path d="M4.2 6.1h13.6M4.2 9.9h13.6M8.6 2.4v11.2M13.4 2.4v11.2" stroke="#8a5a16" strokeWidth="0.5" />
                  </svg>
                  <div className="us-cash-coin">
                    <AragonCoin emblemSrc={unicornLogo} />
                  </div>
                  <div className="us-cash-copy">
                    <div className="us-cash-label">יתרה בקופה</div>
                    <div className="us-cash-amount" dir="ltr">${money(cashBalance)}</div>
                  </div>
                  <div className="us-cash-dots" aria-hidden="true">
                    <span style={{ background: '#FF4F38' }} />
                    <span style={{ background: '#FFB600' }} />
                  </div>
                </div>
              </section>
              <PerspectiveGallery
                compact
                title="רכישות לחברה"
                description="כל מחיר הוא לשנה. הרכישה ממתינה לאישור מנהל הכספים."
                items={buyItems}
              />
              {buyMsg ? <p className="us-note" style={{ textAlign: 'center' }}>{buyMsg}</p> : null}
              <ApprovalQueue
                requests={queue}
                canDecide={teamRole === 'cfo'}
                income={income + withdrawals}
                balance={cashBalance}
                yearLabel={year.label}
                notice={cashError}
                onApprove={(ids) => handleDecide(ids, 'approved')}
                onReject={(ids, reason) => handleDecide(ids, 'rejected', reason)}
                onReopen={(ids) => handleDecide(ids, 'pending')}
              />
            </>
          ) : null}

          {!loading && tab === 'invest' ? (
            <>
              <h2 className="us-invest-title">השקעות</h2>
              <p className="us-slogan">חשבון המסחר של החברה. כל פעולה ממתינה לאישור מנהל הכספים.</p>
              <GlassWalletCard
                companyName={company?.name || 'חשבון מסחר'}
                total={brokerTotal}
                cash={brokerCash}
                stocks={stockValue}
                gain={returnValue}
                gainPercent={returnPercent}
                depositMax={tillFree}
                withdrawMax={brokerFree}
                busy={brokerBusy}
                history={brokerHistory}
                onDeposit={(amount) => requestBroker({ kind: 'deposit', amount })}
                onWithdraw={(amount) => requestBroker({ kind: 'withdraw', amount })}
              />
              {brokerMsg ? <p className="us-note" style={{ textAlign: 'center' }}>{brokerMsg}</p> : null}
              {brokerError ? <p className="us-note" style={{ textAlign: 'center' }}>{brokerError}</p> : null}
              {brokerOrders.length ? (
                <ApprovalQueue
                  title="פעולות בחשבון"
                  showTotals={false}
                  hint={teamRole === 'cfo' ? 'אישור מעביר את הכסף או מבצע את הקנייה והמכירה.' : 'הבקשה ממתינה לאישור מנהל הכספים.'}
                  requests={brokerQueue}
                  canDecide={teamRole === 'cfo'}
                  onApprove={(ids) => handleBrokerDecide(ids, 'approved')}
                  onReject={(ids, reason) => handleBrokerDecide(ids, 'rejected', reason)}
                  onReopen={(ids) => handleBrokerDecide(ids, 'pending')}
                />
              ) : null}
              <div className="us-invest-stocks">
              {quotesState === 'loading' && !quotes.length ? <p>טוען מניות…</p> : null}
              {quotesState === 'error' && !quotes.length ? <p className="us-empty">לא הצלחנו לעדכן את המניות עכשיו.</p> : null}
              {quotes.map((row) => {
                const rowUp = row.change >= 0;
                const open = openSymbol === row.symbol;
                const unit = unitPrice(row.price);
                const owned = shareSum(brokerOrders, row.symbol, 'buy', 'approved') - shareSum(brokerOrders, row.symbol, 'sell', 'approved');
                const freeShares = Math.max(0, owned - shareSum(brokerOrders, row.symbol, 'sell', 'pending'));
                const maxBuy = unit > 0 ? Math.floor(brokerFree / unit) : 0;
                const side = ticket?.symbol === row.symbol ? ticket.side : '';
                const qty = Math.max(0, Math.floor(Number(tradeQty) || 0));
                const maxQty = side === 'sell' ? freeShares : maxBuy;
                const cost = Math.round(qty * unit * 100) / 100;
                return (
                  <div className={`us-stock ${open ? 'open' : ''}`} key={row.symbol}>
                    <button
                      type="button"
                      className="us-row"
                      aria-expanded={open}
                      onClick={() => {
                        setOpenSymbol((current) => current === row.symbol ? '' : row.symbol);
                        setTicket(null);
                        setTradeQty('');
                      }}
                    >
                      <div className="us-icon"><span className="us-ticker-letter">{row.symbol.slice(0, 1)}</span></div>
                      <div className="us-row-main">
                        <div className="us-row-name">{row.name}</div>
                        <div className="us-row-sub">{owned > 0 ? `${row.symbol} · ${owned} מניות` : row.symbol}</div>
                      </div>
                      <Spark values={row.sparkline} up={rowUp} width={72} height={32} className="us-mini" />
                      <div className="us-row-price">
                        <span className="us-usd" dir="ltr">${money(row.price)}</span>
                        <Percent value={row.change} />
                      </div>
                    </button>
                    <div className="us-quote">
                      <div className="us-quote-clip">
                        <div className="us-quote-board">
                          <button type="button" className={`us-rate ${side === 'buy' ? 'on' : ''}`} onClick={() => { setTicket({ symbol: row.symbol, side: 'buy' }); setTradeQty(''); }}>
                            <span>שער קנייה</span>
                            <strong dir="ltr">${money(row.price)}</strong>
                          </button>
                          <button type="button" className={`us-rate ${side === 'sell' ? 'on' : ''}`} onClick={() => { setTicket({ symbol: row.symbol, side: 'sell' }); setTradeQty(''); }}>
                            <span>שער מכירה</span>
                            <strong dir="ltr">${money(row.price)}</strong>
                          </button>
                        </div>
                        {side ? (
                          <div className="us-trade">
                            <p>
                              {side === 'buy'
                                ? (maxBuy > 0 ? `אפשר לקנות עד ${maxBuy} מניות שלמות` : 'אין מספיק מזומן למניה שלמה')
                                : (freeShares > 0 ? `אפשר למכור עד ${freeShares} מניות` : 'אין מניות למכירה')}
                            </p>
                            <div className="us-trade-row">
                              <input
                                inputMode="numeric"
                                dir="ltr"
                                aria-label="כמות מניות"
                                placeholder="0"
                                value={tradeQty}
                                onChange={(e) => setTradeQty(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              />
                              <button type="button" onClick={() => setTradeQty(maxQty > 0 ? String(maxQty) : '')} disabled={maxQty < 1}>מקסימום</button>
                              <button
                                type="button"
                                className="go"
                                disabled={brokerBusy || qty < 1 || qty > maxQty}
                                onClick={() => requestBroker({
                                  kind: side,
                                  symbol: row.symbol,
                                  shares: qty,
                                  price: unit,
                                  amount: cost,
                                }).catch(() => {})}
                              >
                                {brokerBusy ? 'שולח…' : 'לאישור'}
                              </button>
                            </div>
                            {qty > 0 ? <p style={{ marginTop: 8 }}>{side === 'sell' ? 'נכנס למזומן' : 'יורד מהמזומן'} <span dir="ltr">${money(cost)}</span></p> : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            </>
          ) : null}

          {!loading && tab === 'profile' ? (
            <>
              <h2 className="us-invest-title solo">פרופיל</h2>
              <div className="us-stat">
                <div className="us-row-name">{profile?.full_name}</div>
                <div className="us-row-sub">שם משתמש: {profile?.username}</div>
                <div className="us-person-role" style={{ marginTop: 8 }}>{roleLabel}</div>
                {company ? <div className="us-row-sub">{company.name} · {company.ticker}</div> : null}
                {(company?.school || company?.age_group) ? (
                  <div className="us-row-sub">{[company.school, company.age_group].filter(Boolean).join(' · ')}</div>
                ) : null}
              </div>
              <div className="us-stat">
                <div className="us-k">שינוי סיסמה</div>
                <input className="us-input" type="password" autoComplete="current-password" placeholder="סיסמה נוכחית" value={curPass} onChange={(e) => setCurPass(e.target.value)} />
                <input className="us-input" type="password" autoComplete="new-password" placeholder="סיסמה חדשה" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
                <input className="us-input" type="password" autoComplete="new-password" placeholder="אימות סיסמה חדשה" value={confPass} onChange={(e) => setConfPass(e.target.value)} />
                <button type="button" className="us-save" onClick={handleSavePassword} disabled={savingPass}>{savingPass ? 'שומר…' : 'שמור סיסמה'}</button>
                {passMsg ? <p className={`us-pass-msg ${passMsg.warn ? 'warn' : 'ok'}`}>{passMsg.text}</p> : null}
              </div>
              <button type="button" className="us-out" onClick={handleLogout}>יציאה</button>
            </>
          ) : null}
        </div>
      </div>

      <div
        className="pointer-events-none fixed bottom-0 left-1/2 z-[100] w-[390px] max-w-full -translate-x-1/2 px-3 pb-[max(18px,env(safe-area-inset-bottom))]"
        style={{ fontFamily: 'Heebo, sans-serif' }}
      >
        <div className="pointer-events-auto">
          <SpotlightNav
            items={TABS}
            activeIndex={Math.max(0, TABS.findIndex((item) => item.id === tab))}
            label="תפריט יוניקורן"
            onChange={(index) => {
              const next = TABS[index];
              if (next) selectTab(next.id);
            }}
          />
        </div>
      </div>
      {cropSource ? (
        <LogoCropper
          image={cropSource.image}
          onCancel={() => {
            URL.revokeObjectURL(cropSource.url);
            setCropSource(null);
          }}
          onConfirm={(dataUrl) => {
            setLogoDraft(dataUrl);
            URL.revokeObjectURL(cropSource.url);
            setCropSource(null);
          }}
        />
      ) : null}
      {aboutId ? (
        <div className="us-modal-bg center" onClick={(event) => event.target === event.currentTarget && setAboutId('')}>
          <div className="us-modal" role="dialog" aria-modal="true" aria-labelledby="us-about-title">
            <div className="us-card-head">
              <h3 id="us-about-title" className="us-card-title">{COMPANY_BUYS.find((item) => item.id === aboutId)?.title}</h3>
              <button type="button" className="us-save" style={{ marginTop: 0 }} onClick={() => setAboutId('')}>סגור</button>
            </div>
            <p>{COMPANY_BUYS.find((item) => item.id === aboutId)?.about}</p>
          </div>
        </div>
      ) : null}
      {openReport ? (
        <div className="us-modal-bg" onClick={(event) => event.target === event.currentTarget && setOpenReport(null)}>
          <div className="us-modal" role="dialog" aria-modal="true">
            <div className="us-card-head">
              <h3 className="us-card-title">{ROLE_LABELS[openReport.team_role] || 'דיווח'}</h3>
              <button type="button" className="us-save" style={{ marginTop: 0 }} onClick={() => setOpenReport(null)}>סגור</button>
            </div>
            <div className="us-note-role">
              <span dir="ltr">{formatWhen(openReport.created_at)}</span>
            </div>
            <p>{openReport.body}</p>
          </div>
        </div>
      ) : null}
      {splash ? <Splash /> : null}
    </div>
  );
}
