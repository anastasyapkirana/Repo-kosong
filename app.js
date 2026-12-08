'use strict';
/* =========================================================
   My Duit — personal money tracker
   Semua data disimpan di localStorage browser ini.
   ========================================================= */

const KEY = 'dompetku:v1'; // nama lama sengaja dipertahankan agar data yang sudah tersimpan tidak hilang

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('id-ID');
const fmt = (n) => (n < 0 ? '-' : '') + 'Rp ' + nf.format(Math.abs(Math.round(n)));
const parseMoney = (v) => Number(String(v).replace(/\D/g, '')) || 0;
const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoDate(new Date());
const curYM = () => todayISO().slice(0, 7);
const addMonth = (ym, k) => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + k;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
};
const daysInMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const endOfMonth = (ym) => `${ym}-${pad(daysInMonth(ym))}`;
const daysBetween = (a, b) => {
  if (!a || !b) return 0;
  const d = Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5) + 1;
  return d > 0 ? d : 0;
};
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const monthLabel = (ym) => MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
const dateLabel = (iso, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Date(iso + 'T00:00').toLocaleDateString('id-ID', opts);
const shortDate = (iso) => dateLabel(iso, { day: 'numeric', month: 'short' });
const fmtShort = (n) => {
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e9) return s + (a / 1e9).toFixed(1).replace(/\.0$/, '') + 'M';
  if (a >= 1e6) return s + (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'jt';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'rb';
  return s + Math.round(a);
};
const TYPE_LABEL = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' };
const EMOJIS = ['🍜', '☕', '🚌', '⛽', '🛍️', '💡', '🎬', '💊', '📚', '🏠', '📱', '🎁', '💅', '🐾', '✈️', '🎮', '👕', '🧾', '💼', '💻', '📈', '💰', '🏦', '💵', '📲', '💳', '🎯', '🏍️', '🚗', '🎓', '🏖️', '🛟'];

/* ---------- icons ---------- */
const ICONS = {
  home: 'M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  pie: 'M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01',
  target: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z',
  wallet: 'M3 7.5A2.5 2.5 0 0 1 5.5 5H19v4M3 7.5V18a2 2 0 0 0 2 2h15V9H5.5A2.5 2.5 0 0 1 3 7.5zM16 14.5h.01',
  chart: 'M4 20V11M10 20V5M16 20v-7M21 20H3',
  gear: 'M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sun: 'M12 16a4 4 0 1 0 0-8a4 4 0 1 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  back: 'M21 5H9l-6 7 6 7h12zM17 9.5l-5 5M12 9.5l5 5',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM21 21l-5-5',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  swap: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  x: 'M6 6l12 12M18 6L6 18',
  alert: 'M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n]}"/></svg>`;

/* ---------- state ---------- */
function defaultPlanner() {
  return { useSaldo: true, available: 0, from: '', to: '', needs: [], dailyNeed: 0, scenarios: [] };
}
function defaultState() {
  const c = (name, icon, type) => ({ id: uid(), name, icon, type });
  return {
    version: 3,
    accounts: [
      { id: uid(), name: 'Tunai', icon: '💵', initial: 0 },
      { id: uid(), name: 'E-Wallet', icon: '📲', initial: 0 },
    ],
    categories: [
      c('Makan & Minum', '🍜', 'expense'), c('Transportasi', '🚌', 'expense'), c('Belanja', '🛍️', 'expense'),
      c('Tagihan', '💡', 'expense'), c('Tempat Tinggal', '🏠', 'expense'), c('Pulsa & Internet', '📱', 'expense'),
      c('Hiburan', '🎬', 'expense'), c('Kesehatan', '💊', 'expense'), c('Pendidikan', '📚', 'expense'),
      c('Perawatan Diri', '💅', 'expense'), c('Hadiah & Donasi', '🎁', 'expense'), c('Lainnya', '📦', 'expense'),
      c('Gaji', '💼', 'income'), c('Uang Saku', '💵', 'income'), c('Bonus', '🎉', 'income'), c('Freelance', '💻', 'income'),
      c('Investasi', '📈', 'income'), c('Hadiah', '🎁', 'income'), c('Lainnya', '💰', 'income'),
    ],
    transactions: [],
    budgets: {},
    goals: [],
    recurring: [],
    planner: defaultPlanner(),
    security: {},
    settings: { theme: 'light', hide: false, name: '', monthlyLimit: 0, lockAfter: 60 },
  };
}
function normalize(s) {
  const d = defaultState();
  if ((s.version || 1) < 3) {
    // v3: dompet bawaan cukup Tunai & E-Wallet — buang "Rekening Bank" bawaan yang masih kosong
    const used = (id) => (s.transactions || []).some((t) => t.accountId === id || t.toAccountId === id) || (s.recurring || []).some((r) => r.accountId === id);
    s.accounts = s.accounts.filter((a) => !(a.name === 'Rekening Bank' && !a.initial && !used(a.id)));
    if (!s.accounts.length) s.accounts = d.accounts;
    s.version = 3;
  }
  return {
    ...d, ...s,
    planner: { ...d.planner, ...(s.planner || {}) },
    security: s.security || {},
    settings: { ...d.settings, ...(s.settings || {}) },
  };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.accounts)) return normalize(s);
  } catch (e) { /* corrupt -> start fresh */ }
  return defaultState();
}
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

const ui = {
  view: 'dashboard',
  month: curYM(),
  year: new Date().getFullYear(),
  f: { type: 'all', cat: 'all', acc: 'all', q: '' },
};

/* ---------- selectors ---------- */
const cat = (id) => S.categories.find((c) => c.id === id);
const acc = (id) => S.accounts.find((a) => a.id === id);
const txIn = (prefix) => S.transactions.filter((t) => t.date.startsWith(prefix));
const sumBy = (list, type) => list.reduce((a, t) => a + (t.type === type ? t.amount : 0), 0);
const sortTx = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
function accBalance(id) {
  const a = acc(id);
  let b = a ? a.initial : 0;
  for (const t of S.transactions) {
    if (t.type === 'income' && t.accountId === id) b += t.amount;
    else if (t.type === 'expense' && t.accountId === id) b -= t.amount;
    else if (t.type === 'transfer') {
      if (t.accountId === id) b -= t.amount;
      if (t.toAccountId === id) b += t.amount;
    }
  }
  return b;
}
const totalBalance = () => S.accounts.reduce((s, a) => s + accBalance(a.id), 0);
function breakdown(list, type) {
  const m = {};
  list.forEach((t) => { if (t.type === type) m[t.categoryId] = (m[t.categoryId] || 0) + t.amount; });
  return Object.entries(m).map(([id, value]) => ({ cat: cat(id) || { id, name: 'Tanpa kategori', icon: '❔' }, value })).sort((a, b) => b.value - a.value);
}
const money = (n) => (S.settings.hide ? 'Rp ••••••' : fmt(n));
const txTitle = (t) => t.name || (t.type === 'transfer' ? 'Transfer' : cat(t.categoryId)?.name || 'Tanpa kategori');
const catBudgetTotal = () => S.categories.reduce((a, c) => a + (c.type === 'expense' ? S.budgets[c.id] || 0 : 0), 0);
const monthlyLimit = () => S.settings.monthlyLimit || catBudgetTotal();
const avgExpense = (catId, months = 3, from = curYM()) => {
  let tot = 0;
  for (let i = 1; i <= months; i++) tot += txIn(addMonth(from, -i)).reduce((a, t) => a + (t.type === 'expense' && t.categoryId === catId ? t.amount : 0), 0);
  return tot / months;
};
function avgDailyFood() {
  const food = S.categories.find((c) => c.type === 'expense' && /makan/i.test(c.name));
  if (!food) return 0;
  let tot = 0, days = 0;
  for (let i = 1; i <= 3; i++) {
    const m = addMonth(curYM(), -i), t = txIn(m);
    if (!t.length) continue;
    tot += t.reduce((a, x) => a + (x.type === 'expense' && x.categoryId === food.id ? x.amount : 0), 0);
    days += daysInMonth(m);
  }
  return days ? tot / days : 0;
}
/* Kebutuhan rutin yang belum tercatat bulan ini (tanggalnya belum lewat) */
function upcomingRecurring(m) {
  if (m !== curYM()) return 0;
  return S.recurring.reduce((a, r) => a + (r.active && r.type === 'expense' && r.startMonth <= m && r.lastGen !== m ? r.amount : 0), 0);
}
function monthPlan(m) {
  const tx = txIn(m), spent = sumBy(tx, 'expense'), income = sumBy(tx, 'income');
  const cur = curYM(), dim = daysInMonth(m), td = new Date().getDate();
  const daysLeft = m === cur ? dim - td + 1 : m > cur ? dim : 0;
  const limit = monthlyLimit(), saldo = totalBalance(), upcoming = upcomingRecurring(m);
  const sisa = limit ? limit - spent : saldo - upcoming;
  const perDay = daysLeft ? Math.max(0, sisa) / daysLeft : 0;
  const todaySpent = m === cur ? sumBy(txIn(todayISO()), 'expense') : 0;
  return { tx, spent, income, dim, daysLeft, limit, saldo, upcoming, sisa, perDay, todaySpent, isCur: m === cur };
}
const palette = () => S.settings.theme === 'dark'
  ? ['#84B3CE', '#F5EEDD', '#3F7FA3', '#C9DCE8', '#5E9CC0', '#D8C9A3', '#9DB3C2', '#2E6E93']
  : ['#16587B', '#84B3CE', '#0F3D57', '#B9D4E4', '#3F7FA3', '#D8C9A3', '#5E7486', '#A9B8C2'];

/* ---------- recurring transactions ---------- */
function runRecurring() {
  const now = curYM(), td = new Date().getDate();
  let n = 0;
  S.recurring.forEach((r) => {
    if (!r.active) return;
    let m = r.lastGen ? addMonth(r.lastGen, 1) : r.startMonth;
    while (m <= now) {
      const d = Math.min(r.day, daysInMonth(m));
      if (m === now && d > td) break;
      S.transactions.push({
        id: uid(), type: r.type, amount: r.amount, categoryId: r.categoryId, accountId: r.accountId,
        toAccountId: null, date: `${m}-${pad(d)}`, name: r.note, note: 'Otomatis (rutin)', recurringId: r.id, created: Date.now(),
      });
      r.lastGen = m; m = addMonth(m, 1); n++;
    }
  });
  if (n) { save(); setTimeout(() => toast(`${n} transaksi rutin otomatis dicatat`), 400); }
}

/* ---------- charts (SVG) ---------- */
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)), n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
function barChart(series, onClick) {
  const W = 640, H = 240, pl = 46, pr = 6, pt = 12, pb = 28;
  const max = niceMax(Math.max(...series.flatMap((s) => [s.income, s.expense])));
  const iw = W - pl - pr, ih = H - pt - pb, gw = iw / series.length, bw = Math.min(24, gw * 0.32);
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const y = pt + ih - (ih * i) / 4;
    g += `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text class="ax" x="${pl - 8}" y="${y + 4}" text-anchor="end">${S.settings.hide && i ? '•••' : fmtShort((max * i) / 4)}</text>`;
  }
  series.forEach((s, i) => {
    const cx = pl + gw * i + gw / 2, hi = (ih * s.income) / max, he = (ih * s.expense) / max;
    const click = onClick ? ` data-action="${onClick}" data-key="${s.key}" style="cursor:pointer"` : '';
    g += `<g${click}><rect x="${cx - gw / 2}" y="${pt}" width="${gw}" height="${ih}" fill="transparent"/>`;
    g += `<rect class="b-inc" x="${cx - bw - 2}" y="${pt + ih - hi}" width="${bw}" height="${hi}" rx="${Math.min(5, hi / 2)}"><title>${s.title} · Pemasukan ${money(s.income)}</title></rect>`;
    g += `<rect class="b-exp" x="${cx + 2}" y="${pt + ih - he}" width="${bw}" height="${he}" rx="${Math.min(5, he / 2)}"><title>${s.title} · Pengeluaran ${money(s.expense)}</title></rect>`;
    g += `<text class="ax" x="${cx}" y="${H - 8}" text-anchor="middle"${s.current ? ' style="font-weight:700;fill:var(--ink)"' : ''}>${s.label}</text></g>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik pemasukan dan pengeluaran">${g}</svg>`;
}
function dailyChart(ym, limitPerDay) {
  const n = daysInMonth(ym), vals = Array(n).fill(0);
  txIn(ym).forEach((t) => { if (t.type === 'expense') vals[+t.date.slice(8) - 1] += t.amount; });
  const isCur = ym === curYM(), today = new Date().getDate();
  const passed = isCur ? today : n, avg = vals.slice(0, passed).reduce((a, b) => a + b, 0) / passed;
  const W = 640, H = 150, pl = 4, pr = 4, pt = 8, pb = 20, iw = W - pl - pr, ih = H - pt - pb;
  const max = niceMax(Math.max(...vals, limitPerDay || 0)), gw = iw / n, bw = Math.max(3, gw * 0.62);
  let g = `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${pt + ih}" y2="${pt + ih}"/>`;
  vals.forEach((v, i) => {
    const h = (ih * v) / max, x = pl + gw * i + (gw - bw) / 2;
    g += `<rect class="b-day${isCur && i + 1 === today ? ' today' : ''}" x="${x}" y="${pt + ih - h}" width="${bw}" height="${h}" rx="${Math.min(3, h / 2)}"><title>${i + 1} ${MONTHS[+ym.slice(5) - 1]} · ${money(v)}</title></rect>`;
    if ((i + 1) % 5 === 0 || i === 0) g += `<text class="ax" x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${i + 1}</text>`;
  });
  if (avg > 0) { const y = pt + ih - (ih * avg) / max; g += `<line class="avg" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"><title>Rata-rata ${money(avg)}/hari</title></line>`; }
  if (limitPerDay > 0) { const y = pt + ih - (ih * limitPerDay) / max; g += `<line class="lim" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"><title>Batas harian ${money(limitPerDay)}</title></line>`; }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pengeluaran harian">${g}</svg>`;
}
function donut(items, centerLabel) {
  const R = 68, C = 2 * Math.PI * R, tot = items.reduce((a, b) => a + b.value, 0);
  let off = 0, segs = '';
  items.forEach((it) => {
    const len = (it.value / tot) * C, gap = items.length > 1 && len > 4 ? 2 : 0;
    segs += `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${it.color}" stroke-width="24" stroke-dasharray="${len - gap} ${C - len + gap}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"><title>${esc(it.label)} · ${money(it.value)}</title></circle>`;
    off += len;
  });
  const center = S.settings.hide ? '••••' : fmtShort(tot);
  return `<svg class="chart" viewBox="0 0 180 180">${segs}<text class="donut-c1" x="90" y="82" text-anchor="middle">${centerLabel}</text><text class="donut-c2" x="90" y="110" text-anchor="middle">${center}</text></svg>`;
}
function categoryDonut(list, type, label) {
  const b = breakdown(list, type), pal = palette();
  const top = b.slice(0, 7).map((x, i) => ({ id: x.cat.id, label: x.cat.name, icon: x.cat.icon, value: x.value, color: pal[i] }));
  const rest = b.slice(7).reduce((a, x) => a + x.value, 0);
  if (rest) top.push({ id: null, label: 'Lainnya', icon: '', value: rest, color: pal[7] });
  const tot = top.reduce((a, x) => a + x.value, 0);
  if (!tot) return emptyState('Belum ada data untuk periode ini.');
  return `<div class="donut-wrap">${donut(top, label)}<div class="cat-legend">${top.map((x) =>
    `<button ${x.id ? `data-action="view-cat" data-id="${x.id}"` : ''}><span class="dot" style="background:${x.color}"></span><span>${x.icon} ${esc(x.label)}</span><b>${money(x.value)}<em>${Math.round((x.value / tot) * 100)}%</em></b></button>`).join('')}</div></div>`;
}

/* ---------- shared pieces ---------- */
const emptyState = (msg, btn = '') => `<div class="empty"><p>${msg}</p>${btn}</div>`;
function txRow(t, withDate = false) {
  let icon, sub, cls, sign = '';
  const c = cat(t.categoryId);
  if (t.type === 'transfer') {
    icon = '🔁'; cls = 'tr';
    sub = [`${acc(t.accountId)?.name || '?'} → ${acc(t.toAccountId)?.name || '?'}`];
  } else {
    icon = c?.icon || '❔';
    sub = [t.name ? c?.name || 'Tanpa kategori' : null, acc(t.accountId)?.name || '?'];
    cls = t.type === 'income' ? 'inc' : 'exp'; sign = t.type === 'income' ? '+' : '−';
  }
  if (t.note) sub.push(t.note);
  if (withDate) sub.unshift(shortDate(t.date));
  return `<button class="tx" data-action="edit-tx" data-id="${t.id}">
    <span class="tx-ic">${icon}</span>
    <span class="tx-main"><b>${esc(txTitle(t))}${t.recurringId ? '<span class="tag">rutin</span>' : ''}</b><small>${esc(sub.filter(Boolean).join(' · '))}</small></span>
    <span class="tx-amt ${cls}">${sign}${money(t.amount)}</span></button>`;
}
function budgetRow(c, spent, budget, compact = false) {
  const pct = budget ? (spent / budget) * 100 : 0;
  const cls = !budget ? '' : pct > 100 ? 'over' : pct >= 85 ? 'warn' : '';
  const left = budget - spent;
  const foot = !budget ? 'Belum ada anggaran'
    : left >= 0 ? `Sisa ${money(left)} · ${Math.round(pct)}% terpakai`
    : `<span class="over-txt">Lewat ${money(-left)}</span> · ${Math.round(pct)}%`;
  return `<div class="bud">
    <span class="tx-ic">${c.icon}</span>
    <div><div class="bud-top"><b>${esc(c.name)}</b><span>${money(spent)}${budget ? ' / ' + money(budget) : ''}</span></div>
    <div class="bar ${cls}"><i style="width:${Math.min(100, pct)}%"></i></div>
    <div class="bud-foot">${foot}</div></div>
    ${compact ? '<span></span>' : `<button class="btn ghost sm" data-action="set-budget" data-id="${c.id}">${budget ? 'Ubah' : 'Atur'}</button>`}</div>`;
}
const accOpts = (sel) => S.accounts.map((a) => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${a.icon} ${esc(a.name)}</option>`).join('');
const catOpts = (type, sel) => S.categories.filter((c) => c.type === type).map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('');
const emojiPicker = () => `<div class="emoji-pick">${EMOJIS.map((e) => `<button type="button" data-emo="${e}">${e}</button>`).join('')}</div>`;
const moneyVal = (v) => (v ? nf.format(v) : '');

/* =========================================================
   VIEWS
   ========================================================= */
const VIEWS = [
  { id: 'dashboard', label: 'Beranda', icon: 'home', month: true },
  { id: 'transaksi', label: 'Transaksi', icon: 'list', month: true },
  { id: 'anggaran', label: 'Anggaran', icon: 'pie', month: true },
  { id: 'simulasi', label: 'Simulasi', icon: 'calc' },
  { id: 'target', label: 'Target', icon: 'target' },
  { id: 'dompet', label: 'Dompet', icon: 'wallet' },
  { id: 'laporan', label: 'Laporan', icon: 'chart', year: true },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'gear' },
];

function vDashboard() {
  const m = ui.month, P = monthPlan(m), tx = P.tx;
  const prevExp = sumBy(txIn(addMonth(m, -1)), 'expense');
  const days = P.isCur ? new Date().getDate() : m > curYM() ? 1 : P.dim;
  const avg = P.spent / days;
  const expDelta = prevExp ? Math.round(((P.spent - prevExp) / prevExp) * 100) : null;
  const budgeted = S.categories.filter((c) => c.type === 'expense' && S.budgets[c.id] > 0);
  const top = breakdown(tx, 'expense');
  const spentMap = Object.fromEntries(top.map((x) => [x.cat.id, x.value]));
  const alerts = [];
  if (P.limit && P.sisa < 0) alerts.push(`Batas pengeluaran bulan ini terlewati ${money(-P.sisa)}.`);
  if (P.isCur && P.perDay > 0 && P.todaySpent > P.perDay) alerts.push(`Pengeluaran hari ini (${money(P.todaySpent)}) sudah melewati batas harian ${money(P.perDay)}.`);
  const over = budgeted.filter((c) => (spentMap[c.id] || 0) >= S.budgets[c.id] * 0.85);
  if (over.length) alerts.push(`Anggaran hampir habis: ${over.map((c) => `${c.icon} ${esc(c.name)} ${Math.round(((spentMap[c.id] || 0) / S.budgets[c.id]) * 100)}%`).join(', ')}.`);
  const recent = sortTx(tx).slice(0, 5);
  const usedPct = P.limit ? Math.min(100, (P.spent / P.limit) * 100) : 0;
  const maxTop = top[0]?.value || 1;

  const sisaMeta = P.limit ? `dari batas ${money(P.limit)}` : P.upcoming ? `saldo − tagihan rutin ${money(P.upcoming)}` : 'uang yang bisa dipakai';
  const daysMeta = P.isCur ? `sampai ${dateLabel(endOfMonth(m), { day: 'numeric', month: 'long' })}` : m < curYM() ? 'bulan sudah selesai' : 'bulan belum mulai';
  const perDayMeta = !P.daysLeft ? 'rata-rata terpakai' : P.isCur ? `hari ini terpakai ${money(P.todaySpent)}` : 'sisa ÷ hari tersisa';

  return `<div class="stack">
    <div class="block b-hero">
      <div class="label">Total uang sekarang</div>
      <div class="big num">${money(P.saldo)}</div>
      <div class="hero-accs">${S.accounts.map((a) => `<span class="chip">${esc(a.name)} · ${money(accBalance(a.id))}</span>`).join('')}</div>
    </div>

    <div class="grid g-4">
      <div class="tile t-deep"><span class="k">Total pengeluaran</span><div class="val">${money(P.spent)}</div>
        <div class="meta">${expDelta === null ? monthLabel(m) : `<span class="delta">${expDelta > 0 ? '▲' : '▼'} ${Math.abs(expDelta)}%</span> vs bulan lalu`}</div></div>
      <div class="tile t-soft"><span class="k">Sisa uang</span><div class="val ${P.sisa < 0 ? 'bad' : ''}">${money(P.sisa)}</div>
        <div class="meta">${sisaMeta}</div>${P.limit ? `<div class="bar ${P.sisa < 0 ? 'over' : ''}"><i style="width:${usedPct}%"></i></div>` : ''}</div>
      <div class="tile"><span class="k">Hari tersisa</span><div class="val">${P.daysLeft} <small>hari</small></div>
        <div class="meta">${daysMeta}</div></div>
      <div class="tile"><span class="k">${P.daysLeft ? 'Batas harian' : 'Rata-rata harian'}</span><div class="val ${P.isCur && P.perDay && P.todaySpent > P.perDay ? 'bad' : ''}">${money(P.daysLeft ? P.perDay : avg)}</div>
        <div class="meta">${perDayMeta}</div></div>
    </div>

    ${alerts.length ? `<div class="stack" style="gap:8px">${alerts.map((a) => `<div class="alert">${ic('alert')} ${a}</div>`).join('')}</div>` : ''}
    ${!P.limit ? `<p class="hint" style="margin:-6px 4px 0">Tip: atur <a href="#anggaran">batas pengeluaran bulanan</a> supaya sisa uang & batas harian dihitung dari anggaranmu.</p>` : ''}

    <div class="grid g-2">
      <div class="card">
        <div class="card-h"><h3>Transaksi terbaru</h3><a href="#transaksi">Semua →</a></div>
        ${recent.length ? `<div class="tx-list">${recent.map((t) => txRow(t, true)).join('')}</div>` : emptyState('Belum ada transaksi bulan ini.', '<button class="btn primary" data-action="new-tx">Catat transaksi pertama</button>')}
      </div>
      <div class="card">
        <div class="card-h"><h3>Paling banyak keluar</h3><a href="#laporan">Laporan →</a></div>
        ${top.length ? top.slice(0, 4).map((x) => { const b = S.budgets[x.cat.id]; const pct = b ? (x.value / b) * 100 : (x.value / maxTop) * 100;
          return `<div class="bud"><span class="tx-ic">${x.cat.icon}</span><div><div class="bud-top"><b>${esc(x.cat.name)}</b><span>${money(x.value)}${b ? ' / ' + money(b) : ''}</span></div><div class="bar ${b && pct > 100 ? 'over' : b && pct >= 85 ? 'warn' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div></div><span></span></div>`; }).join('')
          : emptyState('Belum ada pengeluaran bulan ini.')}
      </div>
    </div>
  </div>`;
}

function filteredTx() {
  const { type, cat: c, acc: a, q } = ui.f, ql = q.trim().toLowerCase();
  return sortTx(txIn(ui.month).filter((t) => {
    if (type !== 'all' && t.type !== type) return false;
    if (c !== 'all' && t.categoryId !== c) return false;
    if (a !== 'all' && t.accountId !== a && t.toAccountId !== a) return false;
    if (ql) {
      const hay = [t.name, t.note, cat(t.categoryId)?.name, acc(t.accountId)?.name, acc(t.toAccountId)?.name, String(t.amount)].join(' ').toLowerCase();
      if (!hay.includes(ql)) return false;
    }
    return true;
  }));
}
function vTransaksi() {
  const f = ui.f;
  const catSel = ['expense', 'income'].map((ty) => `<optgroup label="${TYPE_LABEL[ty]}">${catOpts(ty, f.cat)}</optgroup>`).join('');
  return `<div class="card">
    <div class="filters">
      <label class="search">${ic('search')}<input id="f-q" placeholder="Cari nama, keterangan, kategori, nominal…" value="${esc(f.q)}"></label>
      <div class="filter-row">
        <select id="f-type" class="pill-sel ${f.type !== 'all' ? 'on' : ''}"><option value="all">Semua tipe</option>${Object.entries(TYPE_LABEL).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select id="f-cat" class="pill-sel ${f.cat !== 'all' ? 'on' : ''}"><option value="all">Semua kategori</option>${catSel}</select>
        <select id="f-acc" class="pill-sel ${f.acc !== 'all' ? 'on' : ''}"><option value="all">Semua dompet</option>${S.accounts.map((a) => `<option value="${a.id}" ${a.id === f.acc ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>
        <span class="filter-sp"></span>
        ${f.type !== 'all' || f.cat !== 'all' || f.acc !== 'all' || f.q ? `<button class="icon-btn sm" data-action="clear-filters" title="Reset filter" aria-label="Reset filter">${ic('x')}</button>` : ''}
        <button class="icon-btn sm" data-action="export-csv" title="Ekspor CSV" aria-label="Ekspor CSV">${ic('download')}</button>
      </div>
    </div>
    <div id="tx-sum"></div>
    <div id="tx-list"></div>
  </div>`;
}
function renderTxList() {
  const list = filteredTx(), box = $('#tx-list');
  if (!box) return;
  const inc = sumBy(list, 'income'), exp = sumBy(list, 'expense');
  $('#tx-sum').innerHTML = `<div class="sumrow">
    <div><span class="k">Transaksi</span><b>${list.length}</b></div>
    <div><span class="k">Pemasukan</span><b class="inc">${money(inc)}</b></div>
    <div><span class="k">Pengeluaran</span><b class="exp">${money(exp)}</b></div>
    <div><span class="k">Selisih</span><b>${inc - exp < 0 ? '−' : ''}${money(Math.abs(inc - exp))}</b></div></div>`;
  if (!list.length) {
    box.innerHTML = emptyState(S.transactions.length ? 'Tidak ada transaksi yang cocok.' : 'Belum ada transaksi.', '<button class="btn primary" data-action="new-tx">Tambah transaksi</button>');
    return;
  }
  const groups = {};
  list.forEach((t) => (groups[t.date] ||= []).push(t));
  box.innerHTML = Object.entries(groups).map(([d, ts]) => {
    const net = sumBy(ts, 'income') - sumBy(ts, 'expense');
    return `<div class="day-h"><span>${dateLabel(d)}</span><span class="num">${net === 0 ? '' : (net > 0 ? '+' : '−') + money(Math.abs(net))}</span></div><div class="tx-list">${ts.map((t) => txRow(t)).join('')}</div>`;
  }).join('');
}

function vAnggaran() {
  const m = ui.month, P = monthPlan(m), tx = P.tx;
  const spentMap = Object.fromEntries(breakdown(tx, 'expense').map((x) => [x.cat.id, x.value]));
  const cats = S.categories.filter((c) => c.type === 'expense');
  const catTot = catBudgetTotal(), explicit = S.settings.monthlyLimit;
  const sorted = [...cats].sort((a, b) => (S.budgets[b.id] ? 1 : 0) - (S.budgets[a.id] ? 1 : 0) || (spentMap[b.id] || 0) - (spentMap[a.id] || 0));
  const pct = P.limit ? (P.spent / P.limit) * 100 : 0;
  const unbudgeted = cats.reduce((a, c) => a + (S.budgets[c.id] ? 0 : spentMap[c.id] || 0), 0);
  return `<div class="stack">
    <div class="block b-hero">
      <div class="label">Batas pengeluaran ${monthLabel(m)}</div>
      <div class="big num">${P.limit ? money(P.sisa) : 'Belum diatur'}</div>
      <div class="meta" style="margin-bottom:14px">${P.limit ? `${P.sisa < 0 ? 'melebihi batas' : 'tersisa'} dari ${money(P.limit)} · terpakai ${money(P.spent)}${explicit ? '' : ' (jumlah anggaran kategori)'}` : 'Atur batas bulanan agar sisa uang & batas harian di beranda lebih akurat.'}</div>
      ${P.limit ? `<div class="bar lg ${pct > 100 ? 'over' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div>` : ''}
      <div class="btn-row" style="margin-top:16px"><button class="btn ghost sm" style="color:inherit;border-color:currentColor" data-action="set-limit">${explicit ? 'Ubah batas bulanan' : 'Atur batas bulanan'}</button></div>
    </div>
    <div class="insights">
      <div class="insight"><span class="k">Total pengeluaran</span><b>${money(P.spent)}</b><small>Semua kategori bulan ini</small></div>
      <div class="insight"><span class="k">${P.daysLeft ? 'Aman per hari' : 'Status'}</span><b>${P.daysLeft ? money(P.perDay) : !P.limit ? '—' : pct > 100 ? 'Melebihi' : 'Sesuai'}</b><small>${P.daysLeft ? `${P.daysLeft} hari tersisa` : monthLabel(m)}</small></div>
      <div class="insight"><span class="k">Anggaran per kategori</span><b>${money(catTot)}</b><small>${unbudgeted ? `${money(unbudgeted)} terpakai di kategori tanpa batas` : 'Semua pengeluaran tercakup'}</small></div>
    </div>
    <div class="card">
      <div class="card-h"><h3>Pengeluaran harian</h3><div class="legend"><span>··· rata-rata</span>${P.isCur && P.perDay ? '<span style="color:var(--warn)">– – batas harian</span>' : ''}</div></div>
      ${dailyChart(m, P.isCur ? P.perDay : 0)}
    </div>
    <div class="card">
      <div class="card-h"><h3>Per kategori</h3><span class="muted" style="font-size:13px">Berlaku setiap bulan</span></div>
      ${sorted.map((c) => budgetRow(c, spentMap[c.id] || 0, S.budgets[c.id] || 0)).join('')}
    </div>
  </div>`;
}

/* ---------- Simulasi: Smart Budget Calculator + What-if ---------- */
function planner() {
  const P = S.planner;
  if (!P.from) P.from = todayISO();
  if (!P.to) P.to = endOfMonth(curYM());
  if (!P.dailyNeed) P.dailyNeed = Math.round((avgDailyFood() || 25000) / 1000) * 1000;
  return P;
}
function calcPlan(P, scns = []) {
  const avail = P.useSaldo ? totalBalance() : P.available;
  const needs = P.needs.map((n) => ({ ...n }));
  let extra = 0;
  scns.forEach((s) => {
    if (s.kind === 'buy') extra += s.amount;
    else { const n = needs.find((x) => x.id === s.needId); if (n) n.amount = s.amount; }
  });
  const wajib = needs.reduce((a, n) => a + n.amount, 0) + extra;
  const days = daysBetween(P.from, P.to), sisa = avail - wajib, perDay = days ? sisa / days : 0;
  return { avail, wajib, sisa, days, perDay, status: planStatus(sisa, perDay, days, P.dailyNeed) };
}
function planStatus(sisa, perDay, days, need) {
  if (!days) return { k: 'bad', label: 'Periode tidak valid', msg: 'Tanggal "sampai" harus sama atau setelah tanggal "dari".' };
  if (sisa < 0) return { k: 'bad', label: 'Defisit', msg: `Uang tidak cukup untuk kebutuhan wajib. Kurang ${fmt(-sisa)}, belum termasuk makan.` };
  if (!need) return { k: 'ok', label: 'Tersisa', msg: `Kamu bisa memakai sekitar ${fmt(perDay)} per hari.` };
  const r = perDay / need, gap = need * days - sisa;
  if (r >= 1.15) return { k: 'ok', label: 'Aman', msg: `Alokasi harian ${fmt(perDay)} cukup untuk kebutuhan makan ${fmt(need)}/hari, masih ada lebih ${fmt(sisa - need * days)}.` };
  if (r >= 1) return { k: 'mid', label: 'Pas-pasan', msg: `Cukup untuk makan ${fmt(need)}/hari, tapi hampir tidak ada ruang untuk pengeluaran lain.` };
  if (r >= 0.6) return { k: 'mid', label: 'Anggaran makan ketat', msg: `Hanya ${fmt(perDay)}/hari, di bawah kebutuhan makan ${fmt(need)}/hari. Kurang sekitar ${fmt(gap)} untuk periode ini.` };
  return { k: 'bad', label: 'Anggaran makan sangat ketat', msg: `Alokasi makan terlalu kecil: ${fmt(perDay)}/hari dari kebutuhan ${fmt(need)}/hari. Kurang sekitar ${fmt(gap)} untuk ${days} hari.` };
}
function vSimulasi() {
  const P = planner(), food = avgDailyFood();
  const hasRec = S.recurring.some((r) => r.active && r.type === 'expense');
  const needSel = (sel) => P.needs.map((n) => `<option value="${n.id}" ${n.id === sel ? 'selected' : ''}>${esc(n.name || 'Tanpa nama')}</option>`).join('');
  return `<div class="grid g-plan">
    <div class="stack">
      <div class="card">
        <div class="card-h"><h3>Smart Budget Calculator</h3></div>
        <p class="desc">Masukkan uang yang ada dan kebutuhan wajib. Aplikasi menghitung sisa uang untuk makan & kebutuhan harian.</p>
        <label class="field"><span>Uang tersedia</span><div class="money-wrap sm"><em>Rp</em><input class="money num" inputmode="numeric" data-pk="available" value="${moneyVal(P.useSaldo ? Math.max(0, totalBalance()) : P.available)}" placeholder="0"></div>
          <span class="hint">${P.useSaldo ? 'Otomatis mengikuti total saldo semua dompet. Ketik angka lain untuk mengubah.' : `<button type="button" class="link" data-action="plan-saldo">Pakai total saldo (${money(totalBalance())})</button>`}</span></label>
        <div class="row2">
          <label class="field"><span>Periode dari</span><input type="date" data-pk="from" value="${P.from}"></label>
          <label class="field"><span>Sampai</span><input type="date" data-pk="to" value="${P.to}"></label>
        </div>
        <div class="field"><span>Kebutuhan wajib</span>
          <div>${P.needs.map((n) => `<div class="need"><input data-need="${n.id}" data-f="name" value="${esc(n.name)}" placeholder="mis. Biaya kesehatan"><div class="money-wrap xs"><em>Rp</em><input class="money num" inputmode="numeric" data-need="${n.id}" data-f="amount" value="${moneyVal(n.amount)}" placeholder="0"></div><button type="button" class="icon-btn sm" data-action="plan-del-need" data-id="${n.id}" aria-label="Hapus">${ic('x')}</button></div>`).join('') || '<p class="hint" style="margin:0 0 8px">Contoh: biaya kesehatan, kos, dana darurat, cicilan.</p>'}</div>
          <div class="btn-row"><button type="button" class="btn ghost sm" data-action="plan-add-need">${ic('plus')} Tambah kebutuhan</button>${hasRec ? `<button type="button" class="btn ghost sm" data-action="plan-from-rec">Ambil dari transaksi rutin</button>` : ''}</div>
        </div>
        <label class="field" style="margin-top:6px"><span>Kebutuhan makan minimal per hari</span><div class="money-wrap xs"><em>Rp</em><input class="money num" inputmode="numeric" data-pk="dailyNeed" value="${moneyVal(P.dailyNeed)}" placeholder="0"></div>
          <span class="hint">${food ? `Rata-rata pengeluaran makanmu 3 bulan terakhir: ${fmt(food)}/hari.` : 'Dipakai untuk menilai apakah sisa uangnya cukup.'}</span></label>
      </div>

      <div class="card">
        <div class="card-h"><h3>What-if Simulator</h3></div>
        <p class="desc">Coba dulu sebelum uangnya keluar. Ada dua jenis skenario:<br>
          <b>Kalau beli</b>: pembelian baru, mis. kacamata Rp150.000.<br>
          <b>Kalau biaya berubah</b>: salah satu <i>kebutuhan wajib</i> di atas naik/turun, mis. biaya kesehatan jadi Rp350.000.</p>
        ${P.scenarios.map((s) => {
          const noNeed = s.kind === 'change' && !P.needs.length;
          const curNeed = P.needs.find((n) => n.id === s.needId);
          return `<div class="scn ${s.on ? '' : 'off'}">
          <input type="checkbox" data-scn="${s.id}" data-f="on" ${s.on ? 'checked' : ''} title="Aktifkan skenario">
          <select data-scn="${s.id}" data-f="kind"><option value="buy" ${s.kind === 'buy' ? 'selected' : ''}>Kalau beli</option><option value="change" ${s.kind === 'change' ? 'selected' : ''} ${P.needs.length ? '' : 'disabled'}>Kalau biaya berubah</option></select>
          ${s.kind === 'buy' ? `<input data-scn="${s.id}" data-f="name" value="${esc(s.name)}" placeholder="Beli apa? mis. Kacamata">`
            : noNeed ? `<p class="hint" style="margin:0">Isi dulu <b>kebutuhan wajib</b> di kalkulator atas.</p>`
            : `<select data-scn="${s.id}" data-f="needId" title="Pilih kebutuhan wajib">${needSel(s.needId)}</select>`}
          ${noNeed ? '<span></span>' : `<div class="money-wrap xs" title="${s.kind === 'buy' ? 'Harga' : 'Nominal baru'}${curNeed ? ' (sekarang ' + fmt(curNeed.amount) + ')' : ''}"><em>${s.kind === 'buy' ? 'Rp' : 'jadi Rp'}</em><input class="money num" inputmode="numeric" data-scn="${s.id}" data-f="amount" value="${moneyVal(s.amount)}" placeholder="0"></div>`}
          <button type="button" class="icon-btn sm" data-action="plan-del-scn" data-id="${s.id}" aria-label="Hapus">${ic('x')}</button>
        </div>`; }).join('')}
        <div class="btn-row"><button type="button" class="btn ghost sm" data-action="plan-add-scn" data-kind="buy">${ic('plus')} Kalau beli…</button>
          <button type="button" class="btn ghost sm" data-action="plan-add-scn" data-kind="change" ${P.needs.length ? '' : 'disabled'}>${ic('plus')} Kalau biaya berubah…</button></div>
        ${P.needs.length ? '' : '<p class="hint" style="margin:8px 0 0">"Kalau biaya berubah" aktif setelah kamu menambah kebutuhan wajib di kalkulator atas.</p>'}
      </div>
    </div>
    <div class="stack sticky" id="plan-out"></div>
  </div>`;
}
function renderPlanOut() {
  const box = $('#plan-out');
  if (!box) return;
  const P = planner(), base = calcPlan(P);
  const active = P.scenarios.filter((s) => s.on && s.amount && (s.kind === 'buy' || P.needs.some((n) => n.id === s.needId)));
  const period = P.from && P.to && base.days ? `${dateLabel(P.from, { day: 'numeric', month: 'short' })} – ${dateLabel(P.to, { day: 'numeric', month: 'short', year: 'numeric' })}` : '—';
  const resultCard = (r, title) => `<div class="card result">
      <span class="k">${title} · ${period}</span>
      <div class="rv ${r.sisa < 0 ? 'neg' : 'pos'}">${fmt(r.sisa)}</div>
      <div class="muted" style="font-size:14px">Sisa untuk makan & kebutuhan harian</div>
      <div class="rows">
        <div><span>Uang tersedia</span><b>${fmt(r.avail)}</b></div>
        <div><span>Kebutuhan wajib</span><b>${r.wajib ? '−' : ''}${fmt(r.wajib)}</b></div>
        <div class="tot"><span>Sisa</span><b>${fmt(r.sisa)}</b></div>
        <div><span>Per hari (${r.days} hari)</span><b>${fmt(r.perDay)}</b></div>
      </div>
      <span class="pill ${r.status.k}">${r.status.label}</span>
      <p class="msg">${r.status.msg}</p>
    </div>`;
  let html = resultCard(base, 'Simulasi anggaran');
  if (active.length) {
    const after = calcPlan(P, active);
    const lines = active.map((s) => {
      const r = calcPlan(P, [s]);
      let what;
      if (s.kind === 'buy') what = `Kalau beli <b>${esc(s.name || 'sesuatu')}</b> ${fmt(s.amount)}`;
      else { const n = P.needs.find((x) => x.id === s.needId), d = s.amount - n.amount; what = `Kalau <b>${esc(n.name || 'kebutuhan')}</b> jadi ${fmt(s.amount)} (${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))})`; }
      return `<div class="impact">${what}, sisa uang jadi <b class="${r.sisa < 0 ? 'bad' : ''}">${fmt(r.sisa)}</b> (${fmt(r.perDay)}/hari). <span class="pill ${r.status.k}" style="margin-left:4px">${r.status.label}</span>
        ${s.kind === 'buy' ? `<div><button class="btn ghost sm" data-action="plan-record" data-id="${s.id}">Jadi beli → catat transaksi</button></div>` : ''}</div>`;
    }).join('');
    let advice = '';
    if (after.status.k !== 'ok' && base.days) {
      const need = P.dailyNeed * after.days, short = Math.max(0, need - after.sisa, -after.sisa);
      const buys = active.filter((s) => s.kind === 'buy').sort((a, b) => b.amount - a.amount);
      const enough = buys.find((s) => s.amount >= short);
      advice = `<p class="msg"><b>Saran:</b> supaya makan tetap aman (${fmt(P.dailyNeed)}/hari), kamu perlu menghemat atau menunda sekitar <b>${fmt(short)}</b>.
        ${enough ? ` Menunda <b>${esc(enough.name || 'pembelian')}</b> (${fmt(enough.amount)}) sudah cukup.` : buys.length ? ` Menunda semua pembelian saja belum cukup, jadi coba kurangi kebutuhan lain atau tambah pemasukan.` : ' Coba kurangi kebutuhan lain atau cari tambahan pemasukan.'}</p>`;
    }
    html += `<div class="card">
      <div class="card-h"><h3>Dampak skenario</h3></div>
      <div class="cmp"><span class="h"></span><span class="h">Sekarang</span><span class="h">Setelah skenario</span>
        <span>Sisa</span><b>${fmt(base.sisa)}</b><b class="${after.sisa < 0 ? 'bad' : ''}">${fmt(after.sisa)}</b>
        <span>Per hari</span><b>${fmt(base.perDay)}</b><b>${fmt(after.perDay)}</b>
        <span>Status</span><span><span class="pill ${base.status.k}">${base.status.label}</span></span><span><span class="pill ${after.status.k}">${after.status.label}</span></span></div>
      ${lines}${advice}
    </div>`;
  }
  box.innerHTML = html;
}
function planInput(t) {
  const P = planner();
  if (t.dataset.pk) {
    const k = t.dataset.pk;
    if (k === 'from' || k === 'to') P[k] = t.value;
    else { P[k] = parseMoney(t.value); if (k === 'available') P.useSaldo = false; }
  } else if (t.dataset.need) {
    const n = P.needs.find((x) => x.id === t.dataset.need);
    if (n) n[t.dataset.f] = t.dataset.f === 'amount' ? parseMoney(t.value) : t.value;
  } else if (t.dataset.scn) {
    const s = P.scenarios.find((x) => x.id === t.dataset.scn), f = t.dataset.f;
    if (!s) return;
    if (f === 'on') { s.on = t.checked; t.closest('.scn').classList.toggle('off', !s.on); }
    else if (f === 'amount') s.amount = parseMoney(t.value);
    else s[f] = t.value;
    if (f === 'kind') {
      if (s.kind === 'change') { const n = P.needs.find((x) => x.id === s.needId) || P.needs[0]; s.needId = n?.id || ''; s.amount = n?.amount || 0; }
      save(); render(); return;
    }
    if (f === 'needId') { const n = P.needs.find((x) => x.id === s.needId); if (n) { s.amount = n.amount; save(); render(); return; } }
  } else return;
  save(); renderPlanOut();
}

function vTarget() {
  const tot = S.goals.reduce((a, g) => a + g.saved, 0), totT = S.goals.reduce((a, g) => a + g.target, 0);
  return `<div class="stack">
    <div class="block b-hero">
      <div class="label">Total tabungan target</div>
      <div class="big num">${money(tot)}</div>
      <div class="meta">${S.goals.length ? `dari ${money(totT)} · ${S.goals.filter((g) => g.saved >= g.target).length}/${S.goals.length} target tercapai` : 'Mulai menabung untuk sesuatu yang kamu impikan.'}</div>
    </div>
    <div class="btn-row"><button class="btn primary" data-action="new-goal">${ic('plus')} Target baru</button></div>
    ${S.goals.length ? `<div class="grid g-3">${S.goals.map(goalCard).join('')}</div>` : `<div class="card">${emptyState('Belum ada target tabungan. Misalnya: Dana darurat, Liburan, Laptop baru.')}</div>`}
  </div>`;
}
function goalCard(g) {
  const p = Math.min(100, (g.saved / g.target) * 100), done = g.saved >= g.target;
  let plan = '';
  if (g.deadline && !done) {
    const now = new Date(), dl = new Date(g.deadline + 'T00:00');
    const months = Math.max(1, (dl.getFullYear() - now.getFullYear()) * 12 + dl.getMonth() - now.getMonth());
    plan = dl < now ? '<span class="over-txt">Tenggat terlewati</span>' : `Perlu ${money((g.target - g.saved) / months)}/bulan`;
  }
  return `<div class="card goal">
    <div class="goal-h"><span class="tx-ic">${g.icon}</span><div><h4>${esc(g.name)}</h4><small>${g.deadline ? 'Tenggat ' + dateLabel(g.deadline, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Tanpa tenggat'}</small></div>${done ? '<span class="done-badge">TERCAPAI</span>' : ''}</div>
    <div class="amt num">${money(g.saved)} <small>/ ${money(g.target)}</small></div>
    <div class="bar lg"><i style="width:${p}%"></i></div>
    <div class="kv"><span>${Math.round(p)}% terkumpul</span><span>${done ? 'Selamat!' : plan || 'Sisa ' + money(g.target - g.saved)}</span></div>
    <div class="btn-row"><button class="btn primary sm" data-action="goal-fund" data-id="${g.id}" data-dir="1">${ic('plus')} Tambah</button>
      <button class="btn ghost sm" data-action="goal-fund" data-id="${g.id}" data-dir="-1">Tarik</button>
      <button class="btn ghost sm" data-action="edit-goal" data-id="${g.id}">${ic('edit')}</button></div>
  </div>`;
}

function vDompet() {
  const m = curYM();
  return `<div class="stack">
    <div class="block b-hero">
      <div class="label">Total semua dompet</div>
      <div class="big num">${money(totalBalance())}</div>
      <div class="meta">${S.accounts.length} dompet</div>
    </div>
    <div class="btn-row"><button class="btn primary" data-action="new-acc">${ic('plus')} Dompet baru</button><button class="btn ghost" data-action="new-tx" data-type="transfer">${ic('swap')} Transfer antar dompet</button></div>
    <div class="grid g-3">${S.accounts.map((a) => {
      const t = txIn(m).filter((x) => x.accountId === a.id || x.toAccountId === a.id);
      const inn = t.reduce((s, x) => s + ((x.type === 'income' && x.accountId === a.id) || (x.type === 'transfer' && x.toAccountId === a.id) ? x.amount : 0), 0);
      const out = t.reduce((s, x) => s + ((x.type === 'expense' || x.type === 'transfer') && x.accountId === a.id ? x.amount : 0), 0);
      const bal = accBalance(a.id);
      return `<div class="card acc">
        <div class="acc-h"><span class="tx-ic">${a.icon}</span><div><h4>${esc(a.name)}</h4><small>Saldo awal ${money(a.initial)}</small></div></div>
        <div class="amt num ${bal < 0 ? 'bad' : ''}">${money(bal)}</div>
        <div class="kv"><span>Masuk bulan ini</span><b class="inc">+${money(inn)}</b></div>
        <div class="kv"><span>Keluar bulan ini</span><b>−${money(out)}</b></div>
        <div class="btn-row"><button class="btn ghost sm" data-action="acc-history" data-id="${a.id}">Riwayat</button><button class="btn ghost sm" data-action="edit-acc" data-id="${a.id}">${ic('edit')} Ubah</button></div>
      </div>`;
    }).join('')}</div>
  </div>`;
}

function vLaporan() {
  const y = ui.year, tx = txIn(String(y)), inc = sumBy(tx, 'income'), exp = sumBy(tx, 'expense');
  const months = Array.from({ length: 12 }, (_, i) => {
    const k = `${y}-${pad(i + 1)}`, t = txIn(k);
    return { key: k, label: MSHORT[i], title: monthLabel(k), income: sumBy(t, 'income'), expense: sumBy(t, 'expense'), current: k === curYM() };
  });
  const active = months.filter((x) => x.income || x.expense);
  const best = active.length ? active.reduce((a, b) => (b.income - b.expense > a.income - a.expense ? b : a)) : null;
  const biggest = tx.filter((t) => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const topExp = breakdown(tx, 'expense');
  const maxE = topExp[0]?.value || 1;
  return `<div class="stack">
    <div class="grid g-3">
      <div class="tile t-deep"><span class="k">Pemasukan ${y}</span><div class="val">${money(inc)}</div><div class="meta">Rata-rata ${money(active.length ? inc / active.length : 0)}/bulan</div></div>
      <div class="tile t-soft"><span class="k">Pengeluaran ${y}</span><div class="val">${money(exp)}</div><div class="meta">Rata-rata ${money(active.length ? exp / active.length : 0)}/bulan</div></div>
      <div class="tile"><span class="k">Tabungan bersih</span><div class="val ${inc - exp < 0 ? 'bad' : 'inc'}">${inc - exp < 0 ? '−' : ''}${money(Math.abs(inc - exp))}</div><div class="meta">${inc ? `Rasio tabungan ${Math.round(((inc - exp) / inc) * 100)}%` : '—'}</div></div>
    </div>
    <div class="card">
      <div class="card-h"><h3>Arus kas ${y}</h3><div class="legend"><span><i class="dot" style="background:var(--bar-inc)"></i>Masuk</span><span><i class="dot" style="background:var(--bar-exp)"></i>Keluar</span></div></div>
      ${barChart(months, 'goto-month')}
      <div class="insights" style="margin-top:16px">
        <div class="insight"><span class="k">Bulan terbaik</span><b>${best ? MONTHS[+best.key.slice(5) - 1] : '—'}</b><small>${best ? 'Selisih ' + money(best.income - best.expense) : 'Belum ada data'}</small></div>
        <div class="insight"><span class="k">Pengeluaran terbesar</span><b>${biggest ? money(biggest.amount) : '—'}</b><small>${biggest ? `${esc(txTitle(biggest))} · ${shortDate(biggest.date)}` : 'Belum ada data'}</small></div>
        <div class="insight"><span class="k">Kategori teratas</span><b>${topExp[0] ? topExp[0].cat.icon + ' ' + esc(topExp[0].cat.name) : '—'}</b><small>${topExp[0] ? money(topExp[0].value) + ' · ' + Math.round((topExp[0].value / exp) * 100) + '% dari total' : 'Belum ada data'}</small></div>
      </div>
    </div>
    <div class="grid g-2">
      <div class="card"><div class="card-h"><h3>Pengeluaran per kategori</h3></div>
        ${topExp.length ? topExp.map((x) => `<div class="bud"><span class="tx-ic">${x.cat.icon}</span><div><div class="bud-top"><b>${esc(x.cat.name)}</b><span>${money(x.value)}</span></div><div class="bar"><i style="width:${(x.value / maxE) * 100}%"></i></div><div class="bud-foot">${Math.round((x.value / exp) * 100)}% · rata-rata ${money(x.value / Math.max(1, active.length))}/bulan</div></div><span></span></div>`).join('') : emptyState('Belum ada pengeluaran.')}
      </div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>Sumber pemasukan</h3></div>${categoryDonut(tx, 'income', 'MASUK')}</div>
        <div class="card"><div class="card-h"><h3>Ringkasan bulanan</h3></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th>Masuk</th><th>Keluar</th><th>Selisih</th></tr></thead><tbody>
          ${months.map((x) => `<tr data-action="goto-month" data-key="${x.key}"><td>${MONTHS[+x.key.slice(5) - 1]}</td><td class="inc">${x.income ? fmtShortM(x.income) : '—'}</td><td>${x.expense ? fmtShortM(x.expense) : '—'}</td><td class="${x.income - x.expense < 0 ? 'bad' : ''}">${x.income || x.expense ? fmtShortM(x.income - x.expense) : '—'}</td></tr>`).join('')}
          </tbody><tfoot><tr><td>Total</td><td>${fmtShortM(inc)}</td><td>${fmtShortM(exp)}</td><td>${fmtShortM(inc - exp)}</td></tr></tfoot></table></div>
        </div>
      </div>
    </div>
  </div>`;
}
const fmtShortM = (n) => (S.settings.hide ? '•••' : fmtShort(n));

function vPengaturan() {
  const catList = (type) => S.categories.filter((c) => c.type === type).map((c) => {
    const n = S.transactions.filter((t) => t.categoryId === c.id).length;
    return `<div class="set-item"><span class="tx-ic">${c.icon}</span><div class="grow"><b>${esc(c.name)}</b><small>${n} transaksi${S.budgets[c.id] ? ' · anggaran ' + money(S.budgets[c.id]) : ''}</small></div><button class="icon-btn sm" data-action="edit-cat" data-id="${c.id}" title="Ubah">${ic('edit')}</button></div>`;
  }).join('');
  const hasPin = !!S.security.pinHash, la = S.settings.lockAfter;
  return `<div class="grid g-2">
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Keamanan</h3><span class="pill ${hasPin ? 'ok' : 'mid'}">${ic('lock')} ${hasPin ? 'PIN aktif' : 'Tanpa PIN'}</span></div>
        <p class="desc">PIN mencegah orang lain membuka aplikasi di perangkat ini. Kalau lupa PIN, data hanya bisa direset, jadi rajin ekspor cadangan ya.</p>
        <div class="btn-row">
          ${hasPin ? `<button class="btn ghost" data-action="pin" data-mode="change">Ubah PIN</button><button class="btn ghost danger" data-action="pin" data-mode="remove">Matikan PIN</button><button class="btn primary" data-action="lock-now">${ic('lock')} Kunci sekarang</button>`
            : `<button class="btn primary" data-action="pin" data-mode="set">${ic('lock')} Aktifkan PIN</button>`}
        </div>
        ${hasPin ? `<label class="field" style="margin:16px 0 0"><span>Kunci otomatis saat aplikasi ditinggal</span><select id="set-lockafter">
          ${[[0, 'Langsung'], [60, 'Setelah 1 menit'], [300, 'Setelah 5 menit'], [900, 'Setelah 15 menit']].map(([v, l]) => `<option value="${v}" ${la === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="card"><div class="card-h"><h3>Pasang aplikasi</h3>${isStandalone() ? '<span class="pill ok">Sudah terpasang</span>' : ''}</div>
        <p class="desc">Pasang My Duit di HP atau laptop supaya punya ikon sendiri, terbuka seperti aplikasi biasa, dan tetap bisa dipakai saat offline.</p>
        ${isStandalone() ? '<p class="hint" style="margin:0">Kamu sedang memakai versi aplikasi.</p>'
          : `<button class="btn primary" data-action="install">${ic('download')} Pasang My Duit</button>`}
      </div>
      <div class="card"><div class="card-h"><h3>Profil & tampilan</h3></div>
        <label class="field"><span>Nama panggilan</span><input id="set-name" value="${esc(S.settings.name)}" placeholder="Untuk sapaan di beranda" maxlength="30"></label>
        <div class="btn-row">
          <button class="btn ghost" data-action="toggle-theme">${ic(S.settings.theme === 'dark' ? 'sun' : 'moon')} Mode ${S.settings.theme === 'dark' ? 'terang' : 'gelap'}</button>
          <button class="btn ghost" data-action="toggle-hide">${ic(S.settings.hide ? 'eye' : 'eyeOff')} ${S.settings.hide ? 'Tampilkan' : 'Sembunyikan'} nominal</button>
        </div>
      </div>
      <div class="card"><div class="card-h"><h3>Transaksi rutin</h3><button class="btn primary sm" data-action="new-rec">${ic('plus')} Tambah</button></div>
        <p class="desc">Gaji, kos, langganan, cicilan: dicatat otomatis setiap bulan pada tanggal yang kamu pilih.</p>
        ${S.recurring.length ? `<div class="set-list">${S.recurring.map((r) => `<div class="set-item"><span class="tx-ic">${cat(r.categoryId)?.icon || '🔁'}</span><div class="grow"><b>${esc(r.note || cat(r.categoryId)?.name || 'Rutin')}</b><small>Tiap tgl ${r.day} · ${esc(acc(r.accountId)?.name || '?')}${r.active ? '' : ' · nonaktif'}</small></div><b class="num ${r.type === 'income' ? 'inc' : ''}">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</b><button class="icon-btn sm" data-action="edit-rec" data-id="${r.id}" title="Ubah">${ic('edit')}</button></div>`).join('')}</div>` : emptyState('Belum ada transaksi rutin.')}
      </div>
      <div class="card"><div class="card-h"><h3>Data & cadangan</h3></div>
        <p class="desc">Data hanya tersimpan di browser ini. Ekspor cadangan secara berkala agar aman, atau untuk pindah perangkat.</p>
        <div class="btn-row">
          <button class="btn primary" data-action="export-json">${ic('download')} Ekspor cadangan</button>
          <button class="btn ghost" data-action="import-json">${ic('upload')} Impor cadangan</button>
          <button class="btn ghost" data-action="export-csv-all">${ic('download')} Semua transaksi (CSV)</button>
        </div>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn ghost" data-action="demo">Isi data contoh</button>
          <button class="btn ghost danger" data-action="reset">${ic('trash')} Hapus semua data</button>
        </div>
        <p class="desc" style="margin:14px 0 0">Pintasan: tekan <b>N</b> untuk transaksi baru, <b>Esc</b> untuk menutup.</p>
      </div>
    </div>
    <div class="card"><div class="card-h"><h3>Kategori</h3><button class="btn primary sm" data-action="new-cat">${ic('plus')} Tambah</button></div>
      <p class="k" style="margin:4px 0 4px">Pengeluaran</p><div class="set-list">${catList('expense')}</div>
      <p class="k" style="margin:22px 0 4px">Pemasukan</p><div class="set-list">${catList('income')}</div>
    </div>
  </div>`;
}

const RENDER = { dashboard: vDashboard, transaksi: vTransaksi, anggaran: vAnggaran, simulasi: vSimulasi, target: vTarget, dompet: vDompet, laporan: vLaporan, pengaturan: vPengaturan };

function render() {
  document.documentElement.dataset.theme = S.settings.theme;
  if (locked) return;
  const v = VIEWS.find((x) => x.id === ui.view) || VIEWS[0];
  $('#nav').innerHTML = VIEWS.map((x) => `<a href="#${x.id}" class="${x.id === v.id ? 'active' : ''}">${ic(x.icon)}<span>${x.label}</span></a>`).join('');
  $('#title').textContent = v.id === 'dashboard' ? (S.settings.name ? `Halo, ${S.settings.name}!` : 'Halo!') : v.label;
  $('#eyebrow').textContent = dateLabel(todayISO());
  let actions = '';
  if (v.month) actions += `<div class="mnav"><button data-action="prev-month" aria-label="Bulan sebelumnya">${ic('left')}</button><button class="mlabel" data-action="this-month" title="Kembali ke bulan ini">${monthLabel(ui.month)}</button><button data-action="next-month" aria-label="Bulan berikutnya">${ic('right')}</button></div>`;
  if (v.year) actions += `<div class="mnav"><button data-action="prev-year">${ic('left')}</button><button class="mlabel" data-action="this-year">${ui.year}</button><button data-action="next-year">${ic('right')}</button></div>`;
  actions += `<button class="icon-btn" data-action="toggle-hide" title="${S.settings.hide ? 'Tampilkan' : 'Sembunyikan'} nominal">${ic(S.settings.hide ? 'eyeOff' : 'eye')}</button>`;
  actions += `<button class="icon-btn" data-action="toggle-theme" title="Ganti tema">${ic(S.settings.theme === 'dark' ? 'sun' : 'moon')}</button>`;
  if (S.security.pinHash) actions += `<button class="icon-btn" data-action="lock-now" title="Kunci aplikasi">${ic('lock')}</button>`;
  if (installPrompt && !isStandalone()) actions += `<button class="btn primary sm" data-action="install">${ic('download')} Pasang app</button>`;
  $('#top-actions').innerHTML = actions;
  $('#view').innerHTML = RENDER[v.id]();
  if (v.id === 'transaksi') renderTxList();
  if (v.id === 'simulasi') renderPlanOut();
}

/* =========================================================
   PIN LOCK
   ========================================================= */
let locked = false, hiddenAt = 0;
const lockState = { entry: '', fails: 0, until: 0, timer: null };
async function hashPin(pin, salt) {
  const data = new TextEncoder().encode(`${salt}:${pin}:dompetku`);
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return 'f' + (h >>> 0).toString(16);
}
function lock() {
  if (!S.security.pinHash) return;
  locked = true;
  setMenu(false);
  closeModal();
  $('#view').innerHTML = ''; $('#nav').innerHTML = ''; $('#top-actions').innerHTML = '';
  lockState.entry = '';
  const len = S.security.pinLen || 4;
  const L = $('#lock');
  L.innerHTML = `<div class="lock-box">
    <div class="lock-brand">My Duit</div>
    <p class="lock-msg" id="lock-msg">Masukkan PIN</p>
    <div class="dots" id="dots">${'<i></i>'.repeat(len)}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join('')}<span></span><button data-key="0">0</button><button data-key="back" aria-label="Hapus">${ic('back')}</button></div>
    <button class="link" data-forgot>Lupa PIN?</button>
  </div>`;
  L.hidden = false;
  document.title = 'My Duit — Terkunci';
  if (lockState.until > Date.now()) startCooldown();
}
function setDots() {
  const dots = $('#dots');
  if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i < lockState.entry.length));
}
async function lockKey(k) {
  if (lockState.until > Date.now()) return;
  if (k === 'back') lockState.entry = lockState.entry.slice(0, -1);
  else if (lockState.entry.length < (S.security.pinLen || 4)) lockState.entry += k;
  setDots();
  if (lockState.entry.length !== (S.security.pinLen || 4)) return;
  const entry = lockState.entry;
  const ok = (await hashPin(entry, S.security.salt)) === S.security.pinHash;
  if (ok) { unlock(); return; }
  lockState.fails++; lockState.entry = '';
  const dots = $('#dots');
  dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
  setDots();
  if (lockState.fails % 5 === 0) { lockState.until = Date.now() + 30000; startCooldown(); }
  else $('#lock-msg').textContent = `PIN salah. Coba lagi (${5 - (lockState.fails % 5)} kesempatan).`;
}
function startCooldown() {
  clearInterval(lockState.timer);
  const tick = () => {
    const s = Math.ceil((lockState.until - Date.now()) / 1000), msg = $('#lock-msg');
    document.querySelectorAll('.keypad button').forEach((b) => (b.disabled = s > 0));
    if (s <= 0) { clearInterval(lockState.timer); if (msg) msg.textContent = 'Masukkan PIN'; return; }
    if (msg) msg.textContent = `Terlalu banyak percobaan. Tunggu ${s} detik.`;
  };
  tick(); lockState.timer = setInterval(tick, 500);
}
function unlock() {
  locked = false; lockState.fails = 0; lockState.entry = '';
  $('#lock').hidden = true; $('#lock').innerHTML = '';
  document.title = 'My Duit — Money Tracker';
  route();
}
$('#lock').addEventListener('click', async (e) => {
  const k = e.target.closest('[data-key]');
  if (k) { lockKey(k.dataset.key); return; }
  if (e.target.closest('[data-forgot]')) {
    if (!await ask('Lupa PIN? Satu-satunya cara membuka aplikasi adalah MENGHAPUS SEMUA DATA di perangkat ini.\n\nLanjutkan?')) return;
    if (!await ask('Yakin? Semua transaksi, dompet, dan target akan hilang permanen.')) return;
    S = defaultState(); save(); unlock(); toast('Data direset. PIN dimatikan.');
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (S.security.pinHash && !locked && Date.now() - hiddenAt >= (S.settings.lockAfter ?? 60) * 1000) lock();
});

function pinForm(mode) {
  const hasPin = !!S.security.pinHash;
  const pinInput = (name, label) => `<label class="field"><span>${label}</span><input name="${name}" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="4–6 digit angka" style="font-size:22px;letter-spacing:.4em"></label>`;
  const title = { set: 'Aktifkan PIN', change: 'Ubah PIN', remove: 'Matikan PIN' }[mode];
  openModal(`<form novalidate>${mHead(title)}
    ${mode === 'set' ? '<p class="desc" style="margin-top:-6px">PIN akan diminta setiap kali aplikasi dibuka atau ditinggal beberapa saat.</p>' : ''}
    ${hasPin ? pinInput('cur', 'PIN sekarang') : ''}
    ${mode !== 'remove' ? pinInput('pin', 'PIN baru') + pinInput('pin2', 'Ulangi PIN baru') : ''}
    <footer class="m-foot"><span class="sp"></span><button class="btn ${mode === 'remove' ? 'ghost danger' : 'primary'}">${mode === 'remove' ? 'Matikan PIN' : 'Simpan PIN'}</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    f.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); }));
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (hasPin && (await hashPin(el.cur.value, S.security.salt)) !== S.security.pinHash) return toast('PIN sekarang salah');
      if (mode === 'remove') { S.security = {}; return done('PIN dimatikan'); }
      const pin = el.pin.value;
      if (!/^\d{4,6}$/.test(pin)) return toast('PIN harus 4–6 digit angka');
      if (pin !== el.pin2.value) return toast('PIN tidak sama, ulangi');
      const salt = uid();
      S.security = { salt, pinLen: pin.length, pinHash: await hashPin(pin, salt) };
      done(mode === 'set' ? 'PIN aktif. Aplikasi sekarang terkunci saat dibuka.' : 'PIN diperbarui');
    };
  });
}

/* =========================================================
   MODALS & FORMS
   ========================================================= */
/* Dialog konfirmasi buatan sendiri (confirm()/prompt() bawaan sering diblokir, mis. di preview VS Code) */
function ask(msg, { ok = 'Ya, lanjutkan', input = null } = {}) {
  return new Promise((resolve) => {
    const el = $('#confirm'), withInput = input !== null;
    el.innerHTML = `<div class="modal-card confirm-card" role="alertdialog" aria-modal="true">
      <p>${esc(msg).replace(/\n/g, '<br>')}</p>
      ${withInput ? `<div class="money-wrap sm" style="margin-bottom:14px"><em>Rp</em><input class="money num" inputmode="numeric" id="ask-in" value="${moneyVal(Math.max(0, input))}"></div>` : ''}
      <div class="m-foot"><span class="sp"></span><button type="button" class="btn ghost" data-c="0">Batal</button><button type="button" class="btn primary" data-c="1">${esc(ok)}</button></div>
    </div>`;
    el.hidden = false;
    const finish = (yes) => {
      const val = withInput ? $('#ask-in').value : null;
      el.hidden = true; el.innerHTML = ''; el.onclick = null;
      resolve(withInput ? (yes ? val : null) : yes);
    };
    el.onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest('[data-c]');
      if (b) finish(b.dataset.c === '1');
      else if (e.target === el) finish(false);
    };
    el._finish = finish;
    setTimeout(() => (withInput ? $('#ask-in') : el.querySelector('[data-c="1"]'))?.focus(), 30);
  });
}
function openModal(html, onMount) {
  const card = $('#modal-card');
  card.innerHTML = html;
  $('#modal').hidden = false;
  onMount && onMount(card);
  const first = card.querySelector('input.money, input:not([type=radio]):not([type=hidden]):not([type=checkbox])');
  if (first && matchMedia('(pointer:fine)').matches) setTimeout(() => first.focus(), 30);
}
function closeModal() { $('#modal').hidden = true; $('#modal-card').innerHTML = ''; }
const mHead = (title) => `<header class="m-head"><h2>${title}</h2><button type="button" class="icon-btn sm" data-action="close" aria-label="Tutup">${ic('x')}</button></header>`;
const moneyField = (name, label, val, sm = false) => `<label class="field"><span>${label}</span><div class="money-wrap${sm ? ' sm' : ''}"><em>Rp</em><input name="${name}" class="money num" inputmode="numeric" autocomplete="off" placeholder="0" value="${moneyVal(val)}"></div></label>`;
const done = (msg) => { save(); closeModal(); render(); toast(msg); };

function txForm(t, preset = {}) {
  if (!S.accounts.length) return toast('Buat dompet dulu di menu Dompet');
  const isEdit = !!t;
  const defDate = ui.month === curYM() ? todayISO() : `${ui.month}-01`;
  const d = t || { type: preset.type || 'expense', amount: preset.amount || 0, name: preset.name || '', categoryId: '', accountId: S.accounts[0]?.id, toAccountId: S.accounts[1]?.id, date: preset.date || defDate, note: '' };
  openModal(`<form class="form" novalidate>
    ${mHead(isEdit ? 'Ubah transaksi' : 'Transaksi baru')}
    <div class="seg">${['expense', 'income', 'transfer'].map((k) => `<label><input type="radio" name="type" value="${k}" ${d.type === k ? 'checked' : ''}><span>${TYPE_LABEL[k]}</span></label>`).join('')}</div>
    ${moneyField('amount', 'Nominal', d.amount)}
    <label class="field"><span>Nama transaksi</span><input name="name" value="${esc(d.name)}" placeholder="mis. Nasi padang, Gaji Desember, Beli kacamata" maxlength="60"></label>
    <div class="row2">
      <label class="field" data-show="cat"><span>Kategori</span><select name="categoryId"></select></label>
      <label class="field"><span>Tanggal</span><input type="date" name="date" value="${d.date}" required></label>
      <label class="field"><span data-lbl="acc">Dompet</span><select name="accountId">${accOpts(d.accountId)}</select></label>
      <label class="field" data-show="to"><span>Ke dompet</span><select name="toAccountId">${accOpts(d.toAccountId)}</select></label>
    </div>
    <label class="field"><span>Keterangan</span><input name="note" value="${esc(d.note)}" placeholder="Opsional, mis. bareng teman kantor" maxlength="140"></label>
    <footer class="m-foot">
      ${isEdit ? `<button type="button" class="btn ghost danger" data-action="del-tx" data-id="${t.id}">${ic('trash')} Hapus</button><button type="button" class="btn ghost" data-action="dup-tx" data-id="${t.id}">Duplikat</button>` : ''}
      <span class="sp"></span><button class="btn primary">Simpan</button>
    </footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    const sync = () => {
      const type = el.type.value;
      const cur = el.categoryId.value || d.categoryId;
      el.categoryId.innerHTML = catOpts(type === 'transfer' ? 'expense' : type, cur);
      card.querySelector('[data-show=cat]').hidden = type === 'transfer';
      card.querySelector('[data-show=to]').hidden = type !== 'transfer';
      card.querySelector('[data-lbl=acc]').textContent = type === 'transfer' ? 'Dari dompet' : 'Dompet';
    };
    f.addEventListener('change', (e) => { if (e.target.name === 'type') { el.categoryId.value = ''; sync(); } });
    sync();
    f.onsubmit = (e) => {
      e.preventDefault();
      const n = { type: el.type.value, amount: parseMoney(el.amount.value), name: el.name.value.trim(), date: el.date.value, note: el.note.value.trim(), accountId: el.accountId.value };
      if (!n.amount) return toast('Masukkan nominal lebih dari 0');
      if (!n.date) return toast('Tanggal wajib diisi');
      if (n.type === 'transfer') {
        n.toAccountId = el.toAccountId.value; n.categoryId = null;
        if (n.toAccountId === n.accountId) return toast('Dompet asal dan tujuan harus berbeda');
      } else { n.categoryId = el.categoryId.value; n.toAccountId = null; }
      if (isEdit) Object.assign(t, n);
      else S.transactions.push({ id: uid(), ...n, created: Date.now() });
      if (!isEdit && n.date.slice(0, 7) !== ui.month && ui.view !== 'simulasi') ui.month = n.date.slice(0, 7);
      done(isEdit ? 'Transaksi diperbarui' : 'Transaksi dicatat');
    };
  });
}

function limitForm() {
  const cur = S.settings.monthlyLimit, catTot = catBudgetTotal();
  openModal(`<form novalidate>${mHead('Batas bulanan')}
    <p class="desc" style="margin-top:-6px">Total uang yang boleh kamu keluarkan per bulan. Dipakai untuk menghitung "Sisa uang" dan "Batas harian" di beranda.</p>
    ${moneyField('amount', 'Batas pengeluaran per bulan', cur)}
    ${catTot ? `<p class="desc">Jumlah anggaran per kategori: <b>${fmt(catTot)}</b>. Kosongkan untuk memakai angka ini.</p>` : ''}
    <footer class="m-foot">${cur ? '<button type="button" class="btn ghost danger" id="rm">Hapus batas</button>' : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form');
    card.querySelector('#rm')?.addEventListener('click', async () => { S.settings.monthlyLimit = 0; done('Batas bulanan dihapus'); });
    f.onsubmit = (e) => { e.preventDefault(); S.settings.monthlyLimit = parseMoney(f.elements.amount.value); done('Batas bulanan disimpan'); };
  });
}

function budgetForm(c) {
  const cur = S.budgets[c.id] || 0, avg = avgExpense(c.id, 3, ui.month);
  openModal(`<form novalidate>${mHead('Anggaran ' + c.icon)}
    <p class="desc" style="margin-top:-6px">${esc(c.name)}: batas pengeluaran per bulan.</p>
    ${moneyField('amount', 'Batas bulanan', cur)}
    ${avg > 0 ? `<p class="desc">Rata-rata 3 bulan terakhir: <b>${fmt(avg)}</b> <button type="button" class="link" id="use-avg">Pakai angka ini</button></p>` : ''}
    <footer class="m-foot">${cur ? `<button type="button" class="btn ghost danger" id="rm-b">Hapus anggaran</button>` : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form');
    card.querySelector('#use-avg')?.addEventListener('click', () => { f.elements.amount.value = nf.format(Math.round(avg / 1000) * 1000); });
    card.querySelector('#rm-b')?.addEventListener('click', () => { delete S.budgets[c.id]; done('Anggaran dihapus'); });
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = parseMoney(f.elements.amount.value);
      if (v) S.budgets[c.id] = v; else delete S.budgets[c.id];
      done('Anggaran disimpan');
    };
  });
}

function goalForm(g) {
  const isEdit = !!g, d = g || { name: '', icon: '🎯', target: 0, saved: 0, deadline: '' };
  openModal(`<form novalidate>${mHead(isEdit ? 'Ubah target' : 'Target baru')}
    <div class="row2" style="grid-template-columns:90px 1fr"><label class="field"><span>Ikon</span><input name="icon" value="${esc(d.icon)}" maxlength="4" style="text-align:center;font-size:20px"></label>
    <label class="field"><span>Nama target</span><input name="name" value="${esc(d.name)}" placeholder="mis. Dana darurat" maxlength="40" required></label></div>
    ${emojiPicker()}
    ${moneyField('target', 'Jumlah target', d.target)}
    <div class="row2">${moneyField('saved', 'Sudah terkumpul', d.saved, true)}
    <label class="field"><span>Tenggat (opsional)</span><input type="date" name="deadline" value="${d.deadline || ''}"></label></div>
    <footer class="m-foot">${isEdit ? `<button type="button" class="btn ghost danger" id="rm">${ic('trash')} Hapus</button>` : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    card.querySelector('#rm')?.addEventListener('click', async () => {
      if (!await ask(`Hapus target "${g.name}"?`)) return;
      S.goals = S.goals.filter((x) => x.id !== g.id); done('Target dihapus');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const n = { name: el.name.value.trim(), icon: el.icon.value.trim() || '🎯', target: parseMoney(el.target.value), saved: parseMoney(el.saved.value), deadline: el.deadline.value };
      if (!n.name) return toast('Nama target wajib diisi');
      if (!n.target) return toast('Jumlah target harus lebih dari 0');
      if (isEdit) Object.assign(g, n); else S.goals.push({ id: uid(), history: [], ...n });
      done('Target disimpan');
    };
  });
}

function goalFund(g, dir) {
  const add = dir > 0;
  openModal(`<form novalidate>${mHead(add ? 'Tambah dana' : 'Tarik dana')}
    <p class="desc" style="margin-top:-6px">${g.icon} ${esc(g.name)} · terkumpul ${fmt(g.saved)} dari ${fmt(g.target)}</p>
    ${moneyField('amount', 'Jumlah', 0)}
    <label class="check"><input type="checkbox" name="record"> Catat juga sebagai transaksi</label>
    <label class="field" id="acc-f" hidden><span>${add ? 'Ambil dari dompet' : 'Masuk ke dompet'}</span><select name="accountId">${accOpts(S.accounts[0]?.id)}</select></label>
    <footer class="m-foot"><span class="sp"></span><button class="btn primary">${add ? 'Tambah' : 'Tarik'}</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    el.record.addEventListener('change', () => { card.querySelector('#acc-f').hidden = !el.record.checked; });
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = parseMoney(el.amount.value);
      if (!v) return toast('Masukkan jumlah');
      if (!add && v > g.saved) return toast('Melebihi dana terkumpul');
      g.saved += add ? v : -v;
      (g.history ||= []).push({ date: todayISO(), amount: add ? v : -v });
      if (el.record.checked && S.accounts.length) {
        const type = add ? 'expense' : 'income';
        const c = S.categories.find((x) => x.type === type && /tabung/i.test(x.name)) || S.categories.find((x) => x.type === type && x.name === 'Lainnya');
        S.transactions.push({ id: uid(), type, amount: v, categoryId: c?.id || null, accountId: el.accountId.value, toAccountId: null, date: todayISO(), name: `${add ? 'Tabungan' : 'Tarik tabungan'}: ${g.name}`, note: '', created: Date.now() });
      }
      done(add ? (g.saved >= g.target ? 'Target tercapai, selamat!' : 'Dana ditambahkan') : 'Dana ditarik');
    };
  });
}

function accForm(a) {
  const isEdit = !!a, d = a || { name: '', icon: '💳', initial: 0 };
  const used = isEdit ? S.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length : 0;
  openModal(`<form novalidate>${mHead(isEdit ? 'Ubah dompet' : 'Dompet baru')}
    <div class="row2" style="grid-template-columns:90px 1fr"><label class="field"><span>Ikon</span><input name="icon" value="${esc(d.icon)}" maxlength="4" style="text-align:center;font-size:20px"></label>
    <label class="field"><span>Nama</span><input name="name" value="${esc(d.name)}" placeholder="mis. BCA, GoPay, Celengan" maxlength="30"></label></div>
    ${emojiPicker()}
    ${moneyField('initial', 'Saldo awal', d.initial)}
    ${isEdit ? `<p class="desc">Saldo saat ini: <b>${fmt(accBalance(a.id))}</b>. <button type="button" class="link" id="adjust">Sesuaikan saldo…</button></p>` : '<p class="desc">Saldo yang ada di dompet ini saat mulai dicatat.</p>'}
    <footer class="m-foot">${isEdit ? `<button type="button" class="btn ghost danger" id="rm">${ic('trash')} Hapus</button>` : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    card.querySelector('#rm')?.addEventListener('click', async () => {
      if (used) return toast(`Tidak bisa dihapus: dipakai di ${used} transaksi`);
      if (S.accounts.length === 1) return toast('Minimal harus ada satu dompet');
      if (!await ask(`Hapus dompet "${a.name}"?`)) return;
      S.accounts = S.accounts.filter((x) => x.id !== a.id);
      S.recurring = S.recurring.filter((r) => r.accountId !== a.id);
      done('Dompet dihapus');
    });
    card.querySelector('#adjust')?.addEventListener('click', async () => {
      const v = await ask('Berapa saldo sebenarnya di dompet ini sekarang?', { input: accBalance(a.id), ok: 'Sesuaikan' });
      if (v === null) return;
      const real = Number(String(v).replace(/[^\d-]/g, '')) || 0, diff = real - accBalance(a.id);
      if (!diff) return toast('Saldo sudah sesuai');
      const type = diff > 0 ? 'income' : 'expense';
      const c = S.categories.find((x) => x.type === type && x.name === 'Lainnya');
      S.transactions.push({ id: uid(), type, amount: Math.abs(diff), categoryId: c?.id || null, accountId: a.id, toAccountId: null, date: todayISO(), name: 'Penyesuaian saldo', note: '', created: Date.now() });
      done('Saldo disesuaikan');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const n = { name: el.name.value.trim(), icon: el.icon.value.trim() || '💳', initial: parseMoney(el.initial.value) };
      if (!n.name) return toast('Nama dompet wajib diisi');
      if (isEdit) Object.assign(a, n); else S.accounts.push({ id: uid(), ...n });
      done('Dompet disimpan');
    };
  });
}

function catForm(c) {
  const isEdit = !!c, d = c || { name: '', icon: '🏷️', type: 'expense' };
  const used = isEdit ? S.transactions.filter((t) => t.categoryId === c.id).length : 0;
  openModal(`<form novalidate>${mHead(isEdit ? 'Ubah kategori' : 'Kategori baru')}
    ${isEdit ? '' : `<div class="seg">${['expense', 'income'].map((k) => `<label><input type="radio" name="type" value="${k}" ${d.type === k ? 'checked' : ''}><span>${TYPE_LABEL[k]}</span></label>`).join('')}</div>`}
    <div class="row2" style="grid-template-columns:90px 1fr"><label class="field"><span>Ikon</span><input name="icon" value="${esc(d.icon)}" maxlength="4" style="text-align:center;font-size:20px"></label>
    <label class="field"><span>Nama</span><input name="name" value="${esc(d.name)}" maxlength="30" placeholder="mis. Kopi, Hewan peliharaan"></label></div>
    ${emojiPicker()}
    ${isEdit && used ? `<p class="desc">Dipakai di ${used} transaksi. Jika dihapus, transaksinya dipindah ke kategori lain.</p>` : ''}
    <footer class="m-foot">${isEdit ? `<button type="button" class="btn ghost danger" id="rm">${ic('trash')} Hapus</button>` : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    card.querySelector('#rm')?.addEventListener('click', async () => {
      const others = S.categories.filter((x) => x.type === c.type && x.id !== c.id);
      if (!others.length) return toast('Minimal harus ada satu kategori');
      if (used) {
        const target = others.find((x) => x.name === 'Lainnya') || others[0];
        if (!await ask(`Hapus "${c.name}"? ${used} transaksi akan dipindah ke "${target.name}".`)) return;
        S.transactions.forEach((t) => { if (t.categoryId === c.id) t.categoryId = target.id; });
        S.recurring.forEach((r) => { if (r.categoryId === c.id) r.categoryId = target.id; });
      } else if (!await ask(`Hapus kategori "${c.name}"?`)) return;
      S.categories = S.categories.filter((x) => x.id !== c.id);
      delete S.budgets[c.id];
      done('Kategori dihapus');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const n = { name: el.name.value.trim(), icon: el.icon.value.trim() || '🏷️' };
      if (!n.name) return toast('Nama kategori wajib diisi');
      if (isEdit) Object.assign(c, n); else S.categories.push({ id: uid(), type: el.type.value, ...n });
      done('Kategori disimpan');
    };
  });
}

function recForm(r) {
  const isEdit = !!r;
  const d = r || { type: 'expense', amount: 0, categoryId: '', accountId: S.accounts[0]?.id, day: new Date().getDate(), startMonth: curYM(), note: '', active: true };
  openModal(`<form novalidate>${mHead(isEdit ? 'Ubah transaksi rutin' : 'Transaksi rutin')}
    <div class="seg">${['expense', 'income'].map((k) => `<label><input type="radio" name="type" value="${k}" ${d.type === k ? 'checked' : ''}><span>${TYPE_LABEL[k]}</span></label>`).join('')}</div>
    ${moneyField('amount', 'Nominal', d.amount)}
    <label class="field"><span>Nama transaksi</span><input name="note" value="${esc(d.note)}" placeholder="mis. Gaji bulanan, Bayar kos, Langganan musik" maxlength="60"></label>
    <div class="row2"><label class="field"><span>Kategori</span><select name="categoryId"></select></label>
    <label class="field"><span>Dompet</span><select name="accountId">${accOpts(d.accountId)}</select></label>
    <label class="field"><span>Tanggal tiap bulan</span><input type="number" name="day" min="1" max="31" value="${d.day}"></label>
    <label class="field"><span>Mulai bulan</span><input type="month" name="startMonth" value="${d.startMonth}" ${isEdit && r.lastGen ? 'disabled' : ''}></label></div>
    <label class="check"><input type="checkbox" name="active" ${d.active ? 'checked' : ''}> Aktif</label>
    <footer class="m-foot">${isEdit ? `<button type="button" class="btn ghost danger" id="rm">${ic('trash')} Hapus</button>` : ''}<span class="sp"></span><button class="btn primary">Simpan</button></footer></form>`, (card) => {
    const f = card.querySelector('form'), el = f.elements;
    const sync = () => { el.categoryId.innerHTML = catOpts(el.type.value, el.categoryId.value || d.categoryId); };
    f.addEventListener('change', (e) => { if (e.target.name === 'type') { el.categoryId.value = ''; sync(); } });
    sync();
    card.querySelector('#rm')?.addEventListener('click', async () => {
      if (!await ask('Hapus transaksi rutin ini? Transaksi yang sudah tercatat tetap ada.')) return;
      S.recurring = S.recurring.filter((x) => x.id !== r.id); done('Transaksi rutin dihapus');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const n = { type: el.type.value, amount: parseMoney(el.amount.value), note: el.note.value.trim(), categoryId: el.categoryId.value, accountId: el.accountId.value, day: Math.min(31, Math.max(1, parseInt(el.day.value, 10) || 1)), active: el.active.checked };
      if (!n.amount) return toast('Masukkan nominal');
      if (!el.startMonth.disabled) n.startMonth = el.startMonth.value || curYM();
      if (isEdit) Object.assign(r, n); else S.recurring.push({ id: uid(), lastGen: null, ...n });
      runRecurring();
      done('Transaksi rutin disimpan');
    };
  });
}

function accHistory(a) {
  const list = sortTx(S.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id)).slice(0, 40);
  openModal(`${mHead(a.icon + ' ' + esc(a.name))}
    <p class="desc" style="margin-top:-6px">Saldo ${fmt(accBalance(a.id))} · 40 transaksi terakhir</p>
    ${list.length ? `<div class="tx-list">${list.map((t) => txRow(t, true)).join('')}</div>` : emptyState('Belum ada transaksi.')}`);
}

/* =========================================================
   DATA: export / import / demo
   ========================================================= */
function download(name, content, type) {
  const blob = new Blob([content], { type }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function toCSV(list) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Tanggal', 'Nama Transaksi', 'Tipe', 'Kategori', 'Dompet', 'Ke Dompet', 'Nominal', 'Keterangan']];
  sortTx(list).forEach((t) => rows.push([t.date, t.name || '', TYPE_LABEL[t.type], cat(t.categoryId)?.name || '', acc(t.accountId)?.name || '', acc(t.toAccountId)?.name || '', t.type === 'expense' ? -t.amount : t.amount, t.note]));
  return '﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n');
}
function loadDemo() {
  const s = defaultState(), C = (n, ty = 'expense') => s.categories.find((c) => c.name === n && c.type === ty).id;
  const [cash, ew] = s.accounts.map((a) => a.id), bank = ew;
  s.accounts[0].initial = 400000; s.accounts[1].initial = 5500000;
  const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) / 500) * 500;
  const add = (date, type, amount, categoryId, accountId, name, note = '') => s.transactions.push({ id: uid(), type, amount, categoryId, accountId, toAccountId: null, date, name, note, created: Date.now() });
  const now = curYM(), td = new Date().getDate();
  const foods = ['Nasi padang', 'Kopi susu', 'Bubur ayam', 'Mie ayam', 'Ayam geprek', 'Roti bakar'];
  for (let k = -4; k <= 0; k++) {
    const m = addMonth(now, k), last = k === 0 ? td : daysInMonth(m);
    if (25 <= last) add(`${m}-25`, 'income', 8500000, C('Gaji', 'income'), bank, 'Gaji bulanan');
    if (Math.random() > .4 && 12 <= last) add(`${m}-12`, 'income', rnd(750000, 2500000), C('Freelance', 'income'), bank, 'Proyek desain', 'Klien UMKM');
    if (2 <= last) add(`${m}-02`, 'expense', 1800000, C('Tempat Tinggal'), bank, 'Bayar kos');
    if (5 <= last) add(`${m}-05`, 'expense', rnd(250000, 420000), C('Tagihan'), ew, 'Listrik & air');
    if (8 <= last) add(`${m}-08`, 'expense', 110000, C('Pulsa & Internet'), ew, 'Paket data');
    const tf = (to, amount, name) => s.transactions.push({ id: uid(), type: 'transfer', amount, accountId: ew, toAccountId: to, categoryId: null, date: `${m}-01`, name, note: '', created: Date.now() });
    tf(cash, 800000, 'Tarik tunai');
    for (let d = 1; d <= last; d++) {
      const date = `${m}-${pad(d)}`;
      add(date, 'expense', rnd(18000, 55000), C('Makan & Minum'), Math.random() > .5 ? cash : ew, foods[(d + k) % foods.length]);
      if (Math.random() > .55) add(date, 'expense', rnd(10000, 40000), C('Transportasi'), ew, 'Ojek online', 'Ke kantor');
      if (Math.random() > .88) add(date, 'expense', rnd(80000, 450000), C('Belanja'), bank, 'Belanja online');
      if (Math.random() > .93) add(date, 'expense', rnd(50000, 180000), C('Hiburan'), ew, 'Nonton bioskop');
    }
  }
  s.budgets[C('Makan & Minum')] = 1200000; s.budgets[C('Transportasi')] = 450000; s.budgets[C('Belanja')] = 800000; s.budgets[C('Hiburan')] = 300000; s.budgets[C('Tagihan')] = 450000;
  s.settings = { ...S.settings, monthlyLimit: 5000000 };
  s.security = S.security;
  s.goals.push({ id: uid(), name: 'Dana Darurat', icon: '🛟', target: 25000000, saved: 9800000, deadline: `${new Date().getFullYear() + 1}-06-30`, history: [] });
  s.goals.push({ id: uid(), name: 'Liburan', icon: '🏖️', target: 6000000, saved: 2150000, deadline: '', history: [] });
  s.recurring.push({ id: uid(), type: 'expense', amount: 54990, note: 'Langganan streaming', categoryId: C('Hiburan'), accountId: ew, day: 15, startMonth: addMonth(now, 1), lastGen: null, active: true });
  s.planner = { ...defaultPlanner(), useSaldo: false, available: 431000, needs: [{ id: uid(), name: 'Biaya kesehatan', amount: 320000 }, { id: uid(), name: 'Kebutuhan kos', amount: 19000 }, { id: uid(), name: 'Dana darurat', amount: 30000 }], dailyNeed: 25000 };
  s.planner.scenarios = [{ id: uid(), kind: 'buy', name: 'Kacamata', amount: 150000, on: true }, { id: uid(), kind: 'change', needId: s.planner.needs[0].id, amount: 350000, on: false }];
  return s;
}

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* =========================================================
   EVENTS
   ========================================================= */
const ACTIONS = {
  'new-tx': (el) => txForm(null, { type: el.dataset.type }),
  'edit-tx': (el) => { const t = S.transactions.find((x) => x.id === el.dataset.id); t && txForm(t); },
  'del-tx': async (el) => {
    if (!await ask('Hapus transaksi ini?')) return;
    S.transactions = S.transactions.filter((x) => x.id !== el.dataset.id); done('Transaksi dihapus');
  },
  'dup-tx': (el) => {
    const t = S.transactions.find((x) => x.id === el.dataset.id);
    S.transactions.push({ ...t, id: uid(), date: todayISO(), recurringId: null, created: Date.now() });
    done('Transaksi diduplikat ke hari ini');
  },
  close: closeModal,
  'prev-month': () => { ui.month = addMonth(ui.month, -1); render(); },
  'next-month': () => { ui.month = addMonth(ui.month, 1); render(); },
  'this-month': () => { ui.month = curYM(); render(); },
  'prev-year': () => { ui.year--; render(); },
  'next-year': () => { ui.year++; render(); },
  'this-year': () => { ui.year = new Date().getFullYear(); render(); },
  'goto-month': (el) => { ui.month = el.dataset.key; if (ui.view === 'laporan') location.hash = '#transaksi'; else render(); },
  'toggle-hide': () => { S.settings.hide = !S.settings.hide; save(); render(); },
  'toggle-theme': () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; save(); render(); },
  'view-cat': (el) => { ui.f = { type: 'all', cat: el.dataset.id, acc: 'all', q: '' }; if (ui.view === 'laporan') ui.month = curYM(); location.hash = '#transaksi'; },
  'clear-filters': () => { ui.f = { type: 'all', cat: 'all', acc: 'all', q: '' }; render(); },
  'set-limit': limitForm,
  'set-budget': (el) => budgetForm(cat(el.dataset.id)),
  'new-goal': () => goalForm(),
  'edit-goal': (el) => goalForm(S.goals.find((g) => g.id === el.dataset.id)),
  'goal-fund': (el) => goalFund(S.goals.find((g) => g.id === el.dataset.id), +el.dataset.dir),
  'new-acc': () => accForm(),
  'edit-acc': (el) => accForm(acc(el.dataset.id)),
  'acc-history': (el) => accHistory(acc(el.dataset.id)),
  'new-cat': () => catForm(),
  'edit-cat': (el) => catForm(cat(el.dataset.id)),
  'new-rec': () => { if (!S.accounts.length) return toast('Buat dompet dulu'); recForm(); },
  'edit-rec': (el) => recForm(S.recurring.find((r) => r.id === el.dataset.id)),
  pin: (el) => pinForm(el.dataset.mode),
  'lock-now': () => lock(),
  install: () => installApp(),
  'plan-saldo': () => { planner().useSaldo = true; save(); render(); },
  'plan-add-need': () => { planner().needs.push({ id: uid(), name: '', amount: 0 }); save(); render(); },
  'plan-del-need': (el) => {
    const P = planner();
    P.needs = P.needs.filter((n) => n.id !== el.dataset.id);
    P.scenarios = P.scenarios.filter((s) => s.kind !== 'change' || s.needId !== el.dataset.id);
    save(); render();
  },
  'plan-from-rec': () => {
    const P = planner(); let n = 0;
    S.recurring.filter((r) => r.active && r.type === 'expense').forEach((r) => {
      const name = r.note || cat(r.categoryId)?.name || 'Rutin';
      if (!P.needs.some((x) => x.name === name)) { P.needs.push({ id: uid(), name, amount: r.amount }); n++; }
    });
    save(); render(); toast(n ? `${n} kebutuhan ditambahkan` : 'Semua sudah ada di daftar');
  },
  'plan-add-scn': (el) => {
    const P = planner(), kind = el.dataset.kind, n = P.needs[0];
    P.scenarios.push(kind === 'buy' ? { id: uid(), kind, name: '', amount: 0, on: true } : { id: uid(), kind, needId: n?.id || '', amount: n?.amount || 0, on: true });
    save(); render();
  },
  'plan-del-scn': (el) => { const P = planner(); P.scenarios = P.scenarios.filter((s) => s.id !== el.dataset.id); save(); render(); },
  'plan-record': (el) => { const s = planner().scenarios.find((x) => x.id === el.dataset.id); if (s) txForm(null, { type: 'expense', name: s.name, amount: s.amount, date: todayISO() }); },
  'export-csv': () => download(`transaksi-${ui.month}.csv`, toCSV(filteredTx()), 'text/csv;charset=utf-8'),
  'export-csv-all': () => download(`myduit-semua-transaksi-${todayISO()}.csv`, toCSV(S.transactions), 'text/csv;charset=utf-8'),
  'export-json': () => { download(`myduit-cadangan-${todayISO()}.json`, JSON.stringify(S, null, 2), 'application/json'); toast('Cadangan diunduh'); },
  'import-json': () => $('#import-file').click(),
  demo: async () => {
    if (S.transactions.length && !await ask('Data contoh akan MENGGANTI semua data kamu sekarang. Lanjutkan?')) return;
    S = loadDemo(); ui.month = curYM(); save(); render(); toast('Data contoh dimuat');
  },
  reset: async () => {
    if (!await ask('Hapus SEMUA data (termasuk PIN)? Tindakan ini tidak bisa dibatalkan. Sebaiknya ekspor cadangan dulu.')) return;
    const theme = S.settings.theme; S = defaultState(); S.settings.theme = theme; save(); render(); toast('Semua data dihapus');
  },
};

document.addEventListener('click', (e) => {
  if (locked) return;
  const emo = e.target.closest('[data-emo]');
  if (emo) { const inp = emo.closest('form')?.elements.icon; if (inp) inp.value = emo.dataset.emo; return; }
  const el = e.target.closest('[data-action]');
  if (el && ACTIONS[el.dataset.action]) { e.preventDefault(); ACTIONS[el.dataset.action](el); return; }
  if (e.target.id === 'modal') closeModal();
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.classList.contains('money')) {
    const digits = t.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
    t.value = digits ? nf.format(Number(digits)) : '';
  }
  if (t.id === 'f-q') { ui.f.q = t.value; renderTxList(); }
  else if ((t.dataset.pk || t.dataset.need || t.dataset.scn) && t.type !== 'checkbox' && t.tagName !== 'SELECT') planInput(t);
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'f-type') { ui.f.type = t.value; render(); }
  else if (t.id === 'f-cat') { ui.f.cat = t.value; render(); }
  else if (t.id === 'f-acc') { ui.f.acc = t.value; render(); }
  else if (t.id === 'set-name') { S.settings.name = t.value.trim(); save(); toast('Nama disimpan'); }
  else if (t.id === 'set-lockafter') { S.settings.lockAfter = +t.value; save(); toast('Pengaturan kunci disimpan'); }
  else if (t.dataset.scn && (t.type === 'checkbox' || t.tagName === 'SELECT')) planInput(t);
});

$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.accounts) || !Array.isArray(data.transactions) || !Array.isArray(data.categories)) throw new Error('format');
    if (!await ask(`Impor ${data.transactions.length} transaksi? Data sekarang akan diganti.${data.security?.pinHash ? '\n\nCadangan ini memakai PIN, jadi PIN-nya ikut terpasang.' : ''}`)) return;
    S = normalize(data);
    save(); render(); toast('Cadangan berhasil diimpor');
  } catch (err) { toast('File tidak valid'); }
});

document.addEventListener('keydown', (e) => {
  if (!$('#confirm').hidden) { if (e.key === 'Escape') $('#confirm')._finish(false); else if (e.key === 'Enter') { e.preventDefault(); $('#confirm')._finish(true); } return; }
  if (locked) {
    if (/^\d$/.test(e.key)) lockKey(e.key);
    else if (e.key === 'Backspace') lockKey('back');
    return;
  }
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
  if (!typing && $('#modal').hidden && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); txForm(); }
});

function route() {
  const id = location.hash.slice(1);
  ui.view = RENDER[id] ? id : 'dashboard';
  if (locked) return;
  closeModal();
  render();
  window.scrollTo(0, 0);
  if (id === 'baru') { history.replaceState(null, '', '#dashboard'); txForm(); } // pintasan ikon aplikasi
}

/* ---------- Pasang sebagai aplikasi (PWA) ---------- */
let installPrompt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (!locked) render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; toast('My Duit sudah terpasang'); if (!locked) render(); });
async function installApp() {
  if (installPrompt) {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    if (outcome !== 'accepted') toast('Pemasangan dibatalkan');
    render();
  } else if (isIOS()) {
    ask('Di iPhone/iPad (Safari):\n1. Ketuk tombol Bagikan (kotak dengan panah ke atas).\n2. Pilih "Tambah ke Layar Utama".\n3. Ketuk "Tambah".', { ok: 'Mengerti' });
  } else {
    ask('Browser ini belum menawarkan pemasangan otomatis.\n\nChrome/Edge (laptop): klik ikon "Pasang" di ujung kanan address bar, atau menu ⋮ → "Pasang My Duit" / "Apps → Install".\n\nChrome (Android): menu ⋮ → "Tambahkan ke layar utama" / "Instal aplikasi".', { ok: 'Mengerti' });
  }
}
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
window.addEventListener('hashchange', () => { setMenu(false); route(); });

/* ---------- Menu samping di HP (laci) ---------- */
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#scrim').hidden = !open;
  $('#menu-btn').setAttribute('aria-expanded', String(open));
}
$('#menu-btn').addEventListener('click', () => setMenu(true));
$('#side-close').addEventListener('click', () => setMenu(false));
$('#scrim').addEventListener('click', () => setMenu(false));
$('#nav').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false); });
window.addEventListener('resize', () => { if (innerWidth > 860) setMenu(false); });
window.addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); render(); } });

/* ---------- boot ---------- */
document.documentElement.dataset.theme = S.settings.theme;
runRecurring();
if (S.security.pinHash) lock(); else route();
