import { useState } from 'react';
import { Check, RotateCcw, ShoppingCart, X } from 'lucide-react';

const TABS = [
  { id: 'pending', label: 'ממתין' },
  { id: 'approved', label: 'אושר' },
  { id: 'rejected', label: 'נדחה' },
];

const REASONS = ['חורג מהתקציב', 'חסר פירוט', 'בקשה כפולה', 'לא עכשיו'];

function cn(...inputs) {
  return inputs.filter(Boolean).join(' ');
}

function toMs(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function ageLabel(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 1) return 'עכשיו';
  if (minutes < 60) return `לפני ${minutes} דק׳`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `לפני ${hours} שע׳`;
  return `לפני ${Math.round(hours / 24)} ימים`;
}

function money(value) {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export function ApprovalQueue({
  requests = [],
  canDecide = false,
  income = 0,
  balance = 0,
  yearLabel = '',
  notice = '',
  title = 'חשבון התזרים',
  showTotals = true,
  hint = '',
  onApprove,
  onReject,
  onReopen,
}) {
  const [tab, setTab] = useState('pending');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [now] = useState(() => Date.now());

  const counts = { pending: 0, approved: 0, rejected: 0 };
  requests.forEach((row) => {
    if (counts[row.status] != null) counts[row.status] += 1;
  });
  const visible = requests
    .filter((row) => row.status === tab)
    .slice()
    .sort((a, b) => toMs(a.createdAt) - toMs(b.createdAt));
  const spent = Math.max(0, Number(income) - Number(balance));

  const confirmReject = () => {
    const text = reason.trim();
    if (!rejecting || !text) return;
    onReject?.([rejecting.id], text);
    setRejecting(null);
    setReason('');
  };

  return (
    <section dir="rtl" className="relative mt-3 flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-white/15 bg-[#070e1c]/95 p-4 text-white" aria-label="חשבון התזרים">
      <div className="text-center">
        <h3 className="m-0 text-base font-extrabold">{title}</h3>
        {yearLabel ? <p className="m-0 mt-1 text-xs font-bold text-[#b7c6ff]" dir="ltr">{yearLabel}</p> : null}
      </div>

      {showTotals ? <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <div className="text-[11px] text-white/55">הכנסה</div>
          <div className="mt-1 text-sm font-extrabold text-[#9ee6c3]" dir="ltr">{money(income)}</div>
        </div>
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <div className="text-[11px] text-white/55">הוצאה</div>
          <div className="mt-1 text-sm font-extrabold text-[#f5b4b4]" dir="ltr">{money(spent)}</div>
        </div>
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <div className="text-[11px] text-white/55">יתרה</div>
          <div className="mt-1 text-sm font-extrabold text-[#fde68a]" dir="ltr">{money(balance)}</div>
        </div>
      </div> : null}

      <p className="m-0 text-center text-xs leading-5 text-white/65">
        {hint || (canDecide ? 'רק מנהל הכספים מאשר את ההוצאה. אישור מוריד את הסכום מהיתרה.' : 'בקשת רכישה נשארת במצב ממתין לאישור עד שמנהל הכספים מאשר אותה.')}
      </p>

      <div className="flex border-b border-white/10">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'flex min-h-9 flex-1 items-center justify-center gap-1.5 border-0 border-b-2 bg-transparent px-1 text-xs font-bold',
              tab === item.id ? 'border-[#7eb6ff] text-white' : 'border-transparent text-white/50',
            )}
          >
            {item.label}
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-white/10 px-1.5 text-[11px] text-white/70" dir="ltr">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {notice ? <p className="m-0 text-center text-xs font-bold text-[#f5b4b4]">{notice}</p> : null}

      <div className="max-h-80 overflow-y-auto">
        {visible.length === 0 ? (
          <p className="m-0 py-8 text-center text-sm text-white/55">
            {tab === 'pending' ? 'אין בקשות שממתינות.' : 'אין כאן בקשות.'}
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {visible.map((row) => (
              <li key={row.id} className="flex items-center gap-2 rounded-xl px-1 py-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-white/70" aria-hidden="true">
                  <ShoppingCart className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-right">
                  <div className="truncate text-sm font-bold">{row.title}</div>
                  <div className="truncate text-xs text-white/60">
                    {row.requester}
                    {row.details ? ` · ${row.details}` : ''}
                    {row.status === 'pending' ? ' · ממתין לאישור' : ''}
                    {row.status === 'rejected' && row.reason ? ` · ${row.reason}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-left">
                  <div className="text-sm font-extrabold" dir="ltr">{money(row.amount)}</div>
                  <div className="text-[11px] text-white/45">{ageLabel(now - toMs(row.createdAt))}</div>
                </div>
                {canDecide && row.status === 'pending' ? (
                  <span className="flex shrink-0 gap-1">
                    <button type="button" aria-label={`דחה את ${row.title}`} onClick={() => { setReason(''); setRejecting(row); }} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-transparent text-white/70">
                      <X className="size-4" />
                    </button>
                    <button type="button" aria-label={`אשר את ${row.title}`} onClick={() => onApprove?.([row.id])} className="grid size-8 place-items-center rounded-lg border border-emerald-300/30 bg-emerald-400/10 text-emerald-200">
                      <Check className="size-4" />
                    </button>
                  </span>
                ) : null}
                {canDecide && row.status !== 'pending' ? (
                  <button type="button" aria-label={`החזר את ${row.title} לממתין`} onClick={() => onReopen?.([row.id])} className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-transparent text-white/70">
                    <RotateCcw className="size-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {rejecting ? (
        <div className="fixed inset-0 z-[140] flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="us-reject-title">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c1428] p-5 text-white">
            <h4 id="us-reject-title" className="m-0 text-lg font-extrabold">דחיית {rejecting.title}</h4>
            <p className="mt-2 mb-3 text-sm text-white/65">המבקש רואה את הסיבה. אפשר להחזיר אחר כך לממתין.</p>
            <div className="flex flex-wrap gap-1.5">
              {REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={reason === item}
                  onClick={() => setReason(item)}
                  className={cn(
                    'h-7 rounded-full border px-2.5 text-xs font-bold',
                    reason === item ? 'border-white/40 bg-white/15 text-white' : 'border-white/15 bg-transparent text-white/60',
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="סיבה לדחייה"
              className="mt-3 w-full resize-none rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejecting(null)} className="rounded-full border border-white/20 bg-transparent px-4 py-2 text-sm font-bold text-white/80">ביטול</button>
              <button type="button" onClick={confirmReject} disabled={!reason.trim()} className="rounded-full border-0 bg-[#f5b4b4] px-4 py-2 text-sm font-extrabold text-[#3b1010] disabled:opacity-40">דחה</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
