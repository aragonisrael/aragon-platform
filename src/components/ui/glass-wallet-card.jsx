import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

function money(value) {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function Guilloche() {
  const paths = useMemo(() => {
    const out = [];
    const rose = (cx, cy, r, amp, petals, phase) => {
      let d = '';
      for (let i = 0; i <= 360; i += 1) {
        const a = (i / 360) * Math.PI * 2;
        const rr = r + amp * Math.sin(petals * a + phase);
        d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
      }
      return `${d}Z`;
    };
    for (let k = 0; k < 12; k += 1) out.push(rose(200, 36, 54 + k * 8, 8, 16, k * 0.45));
    return out;
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
      <g fill="none" stroke="white" strokeOpacity="0.16" strokeWidth="0.7">
        {paths.map((d, index) => <path key={index} d={d} />)}
      </g>
    </svg>
  );
}

function toneOf(value) {
  const n = Number(value) || 0;
  if (n > 0.049) return 'text-[#9ee6c3]';
  if (n < -0.049) return 'text-[#fda4af]';
  return 'text-white/80';
}

function signedMoney(value) {
  const n = Number(value) || 0;
  const body = money(Math.abs(n));
  if (n > 0.004) return `+${body}`;
  if (n < -0.004) return `−${body}`;
  return body;
}

function signedPercent(value) {
  const n = Number(value) || 0;
  const body = new Intl.NumberFormat('he-IL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(n));
  if (n > 0.049) return `+${body}%`;
  if (n < -0.049) return `−${body}%`;
  return '0%';
}

function cleanDraft(value) {
  const next = value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
  const [whole, fraction] = next.split('.');
  return fraction == null ? whole.slice(0, 9) : `${whole.slice(0, 9)}.${fraction.slice(0, 2)}`;
}

export function GlassWalletCard({
  companyName = 'חשבון מסחר',
  total = 0,
  cash = 0,
  stocks = 0,
  gain = 0,
  gainPercent = 0,
  depositMax = 0,
  withdrawMax = 0,
  busy = false,
  history = [],
  onDeposit,
  onWithdraw,
}) {
  const [sheet, setSheet] = useState('');
  const [draft, setDraft] = useState('');
  const max = sheet === 'withdraw' ? withdrawMax : depositMax;
  const amount = Math.round((Number(draft) || 0) * 100) / 100;
  const ready = amount >= 0.01 && amount <= max + 0.001 && !busy;
  const depositClosed = depositMax < 0.01;
  const withdrawClosed = withdrawMax < 0.01;

  const open = (mode) => {
    setSheet(mode);
    setDraft('');
  };
  const close = () => {
    if (busy) return;
    setSheet('');
    setDraft('');
  };
  const submit = async () => {
    if (!ready) return;
    const run = sheet === 'withdraw' ? onWithdraw : onDeposit;
    await run?.(amount);
    setSheet('');
    setDraft('');
  };

  return (
    <section dir="rtl" className="relative w-full overflow-hidden rounded-[2rem] border border-white/15 bg-[#070e1c]/92 text-white shadow-2xl shadow-black/40" aria-label="חשבון מסחר">
      <div
        className="relative overflow-hidden px-5 pb-10 pt-5"
        style={{
          background: 'radial-gradient(70% 80% at 50% 0%, rgb(255 255 255 / .18), transparent 68%), linear-gradient(180deg, #3d83ff 0%, #5b4dff 58%, #24124f 100%)',
          borderRadius: '1.7rem 1.7rem 2.4rem 2.4rem',
          boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .4)',
        }}
      >
        <Guilloche />
        <div className="relative z-10 text-center text-sm font-bold">{companyName}</div>
        <div className="relative z-10 mx-auto mt-3 w-max rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold tracking-wide ring-1 ring-white/25">שווי החשבון</div>
        <div className="relative z-10 mt-2 text-center text-[clamp(2.4rem,11vw,3.2rem)] font-semibold leading-none tabular-nums" dir="ltr">{money(total)}</div>
      </div>

      <div className="relative z-10 -mt-6 grid grid-cols-4 gap-1.5 px-3">
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#0c1428] px-1.5 py-2.5 text-center">
          <div className="text-[10px] text-white/55">מזומן</div>
          <div className="mt-1 text-[12px] font-extrabold leading-tight text-[#9ee6c3]" dir="ltr">{money(cash)}</div>
        </div>
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#0c1428] px-1.5 py-2.5 text-center">
          <div className="text-[10px] text-white/55">במניות</div>
          <div className="mt-1 text-[12px] font-extrabold leading-tight text-[#c4b5fd]" dir="ltr">{money(stocks)}</div>
        </div>
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#0c1428] px-1.5 py-2.5 text-center">
          <div className="text-[10px] text-white/55">תשואה</div>
          <div className={`mt-1 text-[12px] font-extrabold leading-tight ${toneOf(gainPercent)}`} dir="ltr">{signedPercent(gainPercent)}</div>
        </div>
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#0c1428] px-1.5 py-2.5 text-center">
          <div className="text-[10px] leading-tight text-white/55">שווי תשואה</div>
          <div className={`mt-1 text-[12px] font-extrabold leading-tight ${toneOf(gain)}`} dir="ltr">{signedMoney(gain)}</div>
        </div>
      </div>

      {sheet ? (
        <div className="px-4 pb-4 pt-4">
          <div className="text-center text-sm font-bold">{sheet === 'withdraw' ? 'משיכה לתזרים' : 'הפקדה מהתזרים'}</div>
          <p className="mt-1 text-center text-xs text-white/55">פנוי <span dir="ltr">{money(max)}</span>. הבקשה ממתינה לאישור מנהל הכספים.</p>
          <input
            inputMode="decimal"
            dir="ltr"
            aria-label="סכום"
            placeholder="0"
            value={draft}
            onChange={(e) => setDraft(cleanDraft(e.target.value))}
            className="mt-3 h-12 w-full rounded-2xl border border-white/15 bg-black/30 text-center text-2xl font-semibold text-white outline-none"
          />
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setDraft(max > 0 ? String(Math.round(max * 100) / 100) : '')} className="h-11 flex-1 rounded-full border border-white/20 bg-transparent text-sm font-bold text-white">הכל</button>
            <button type="button" onClick={close} disabled={busy} className="h-11 flex-1 rounded-full border border-white/20 bg-transparent text-sm font-bold text-white/75">ביטול</button>
          </div>
          <button type="button" onClick={submit} disabled={!ready} className="mt-2 flex h-12 w-full items-center justify-center rounded-full text-sm font-extrabold text-white disabled:opacity-40" style={{ background: 'linear-gradient(90deg, #2eadff, #7e61ff)' }}>
            {busy ? 'שולח…' : 'שליחה לאישור'}
          </button>
        </div>
      ) : (
        <div className="px-4 pb-1 pt-4">
          <div className="flex gap-2">
            <button type="button" onClick={() => open('deposit')} disabled={depositClosed || busy} className="flex h-14 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-extrabold text-[#1b1240] disabled:bg-white/10 disabled:text-white disabled:opacity-45">
              הפקדה
              <ArrowDown className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => open('withdraw')} disabled={withdrawClosed || busy} className="flex h-14 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-extrabold text-white disabled:opacity-45" style={{ background: 'linear-gradient(90deg, #2eadff, #7e61ff)' }}>
              משיכה
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          </div>
          {depositClosed || withdrawClosed ? (
            <p className="mt-2 text-center text-[11px] leading-5 text-white/55">
              {depositClosed ? 'הפקדה נפתחת כשיש יתרה פנויה בקופה. ' : ''}
              {withdrawClosed ? 'משיכה נפתחת כשיש מזומן פנוי בחשבון.' : ''}
            </p>
          ) : null}
        </div>
      )}

      <div className="mx-4 mb-4 mt-3 overflow-hidden rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
        <div className="text-xs font-bold text-white/60">היסטוריית פעולות</div>
        {history.length ? (
          <ul className="mt-2 space-y-2.5">
            {history.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{item.title}</p>
                  <p className="text-[11px] text-white/45">{item.meta}</p>
                </div>
                <span className={`mr-auto whitespace-nowrap text-sm font-extrabold tabular-nums ${item.positive ? 'text-[#9ee6c3]' : ''}`} dir="ltr">{item.amount}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-center text-xs text-white/45">עדיין אין פעולות בחשבון</p>
        )}
      </div>
    </section>
  );
}
