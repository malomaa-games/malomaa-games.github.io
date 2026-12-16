/* ===== Malomaa Games — accounts, wallet, weekly leaderboard, shop =====
   Shared backend for both games. No framework, no build step. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, signOut } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getDatabase, ref, get, set, update, query, orderByChild, limitToLast, onValue } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js';

const CFG = {
  apiKey: "AIzaSyBHbi-UxGYqzqyHzdK8WY1JVFLnwodOo1A",
  authDomain: "malomaa-games.firebaseapp.com",
  databaseURL: "https://malomaa-games-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "malomaa-games",
  storageBucket: "malomaa-games.firebasestorage.app",
  messagingSenderId: "34862465017",
  appId: "1:34862465017:web:76c3eb93ccd4c534a7c728"
};

/* ---------- tune everything here ---------- */
const TZ = 'Africa/Cairo';
const WEEK_START = 6;                  // 0=Sun .. 6=Sat
const PRIZE = { ar: 'اسكنة نادرة + لقب لأول ٣', en: 'Rare skin + title for the top 3' };
const CASH = { perPound: 1000, minPounds: 50 };
const DAILY = { cap: 4000 };          // points per account per Cairo day; the database rules enforce this
const REF = { bonus: 1000, max: 20 }; // referral: 1000 points to each side, at most 20 credited invites
/* start of the current Cairo day, in ms (Cairo is UTC+2 in winter; the rules use the same fixed offset) */
const dayStart = (ms = Date.now()) => { const t = ms + 7200000; return t - (t % 86400000); };
const todayEarned = () => (profile && profile.earned && profile.earned.d === dayStart()) ? (profile.earned.n || 0) : 0;   // 1000 points = 1 EGP, minimum payout 50 EGP (manual)
const EARN = {
  trivia: { perCorrect: 10, bonusAt: 7, bonus: 100 },
  tower:  { perWave: 50, perLife: 10, winBonus: 100 },
  zombie: { perPoint: 1, clearWaves: 5, bonus: 100, maxScore: 700 },  // 1 point per score point, +100 for clearing 5 waves
  runner: { perMeter: 0.25, max: 600 },
  puzzle: { perScore: 0.35, max: 700 },
  words:  { perScore: 0.40, max: 700 }
};
const THEMES = [
  { id: 'theme_night', price: 400, ar: 'ثيم الليل', en: 'Night theme',
    vars: { '--purple': '#312e81', '--purple-deep': '#0b0720', '--purple-soft': '#e7e4ff', '--purple-line': '#d8d2f7' } },
  { id: 'theme_palm', price: 300, ar: 'ثيم النخيل', en: 'Palm theme',
    vars: { '--purple': '#166534', '--purple-deep': '#052e16', '--purple-soft': '#e6f6ec', '--purple-line': '#cfe9d8' } },
  { id: 'theme_sunset', price: 350, ar: 'ثيم الغروب', en: 'Sunset theme',
    vars: { '--purple': '#9a3412', '--purple-deep': '#431407', '--purple-soft': '#ffeede', '--purple-line': '#f6d9c2' } }
];
const FRAMES = [
  { id: 'frame_gold', price: 600, ar: 'إطار دهبي', en: 'Gold frame', value: '#c8901a' },
  { id: 'frame_neon', price: 400, ar: 'إطار نيون', en: 'Neon frame', value: '#7c3aed' }
];
const SHOP = [
  { id: 'title_champion', kind: 'title', price: 800, ar: 'بطل الأسبوع', en: 'Weekly champion' },
  { id: 'title_temple',   kind: 'title', price: 700, ar: 'حامي المعبد', en: 'Temple guard' },
  { id: 'title_brain',    kind: 'title', price: 600, ar: 'دماغ الماشي', en: 'Quiz brain' },
  { id: 'title_rookie',   kind: 'title', price: 300, ar: 'لاعب جديد', en: 'Rookie' },
  { id: 'color_gold',  kind: 'color', price: 300, ar: 'اسم دهبي', en: 'Gold name',  value: '#c8901a' },
  { id: 'color_green', kind: 'color', price: 200, ar: 'اسم أخضر', en: 'Green name', value: '#1f7a5c' },
  { id: 'color_red',   kind: 'color', price: 200, ar: 'اسم أحمر', en: 'Red name',   value: '#b3263c' },
  { id: 'color_blue',  kind: 'color', price: 250, ar: 'اسم أزرق', en: 'Blue name',  value: '#2f5ea8' },
  { id: 'theme_night',  kind: 'theme', price: 400, ar: 'ثيم الليل', en: 'Night theme' },
  { id: 'theme_palm',   kind: 'theme', price: 300, ar: 'ثيم النخيل', en: 'Palm theme' },
  { id: 'theme_sunset', kind: 'theme', price: 350, ar: 'ثيم الغروب', en: 'Sunset theme' },
  { id: 'frame_gold',   kind: 'frame', price: 600, ar: 'إطار دهبي', en: 'Gold frame', value: '#c8901a' },
  { id: 'frame_neon',   kind: 'frame', price: 400, ar: 'إطار نيون', en: 'Neon frame', value: '#7c3aed' },
  { id: 'frame_vip', kind: 'frame', price: 0, vipOnly: true, ar: 'إطار VIP', en: 'VIP frame', value: '#ffd23f' },
  { id: 'title_vip', kind: 'title', price: 0, vipOnly: true, ar: 'تاج VIP', en: 'VIP crown' },
  { id: 'power_fifty', kind: 'power', price: 80, ar: 'شيل اختيارين غلط', en: 'Remove 2 wrong answers', game: 'trivia', icon: '✂️' },
  { id: 'power_time',  kind: 'power', price: 50, ar: 'وقت زيادة ١٠ ثواني', en: '+10 seconds', game: 'trivia', icon: '⏱️' }
];

const T = {
  ar: {
    bar: 'الليدربورد', signin: 'سجّل بجوجل', thisWeek: 'الأسبوع', lastWeek: 'الأسبوع اللي فات',
    empty: 'مفيش نتايج لسه — كن أول واحد', points: 'نقطة', price: 'السعر', buy: 'اشتري',
    yourPlace: 'مكانك', notPlayed: 'لسه ما لعبتش اللعبة دي الأسبوع ده',
    owned: 'معاك', equip: 'فعّل', equipped: 'مفعّل', notEnough: 'نقطك مش كفاية',
    signinFirst: 'سجّل بجوجل الأول', pickName: 'اختار اسمك على الليدربورد',
    pickNameHint: 'ده اللي هيظهر للناس — من ٢ لـ ١٦ حرف', save: 'احفظ',
    taken: 'الاسم محجوز، جرّب غيره', badName: 'الاسم لازم يكون من ٢ لـ ١٦ حرف',
    signout: 'خروج', since: 'من', best: 'أحسن نتيجة', prize: 'جايزة', board: 'الليدربورد',
    shop: 'المتجر', me: 'حسابي', loading: 'لحظة…', offline: 'الليدربورد مش متاح دلوقتي',
    saved: 'نتيجتك اتسجلت', rankNow: 'أنت رقم', inWeek: 'في الأسبوع ده',
    inv: 'حاجتك', use: 'استخدم', coins: 'نقطك', earnHint: 'اكسب نقط باللعب في أي لعبة',
    powerNone: 'مش معاك من الحاجة دي', archive: 'أرشيف الأسابيع', terms: 'الشروط', renameTitle: 'تغيير الاسم', retryHint: 'لو نافذة جوجل ما فتحتش من أول مرة، اضغط الزرار تاني.'
  },
  en: {
    bar: 'Leaderboard', signin: 'Sign in with Google', thisWeek: 'This week', lastWeek: 'Last week',
    empty: 'No scores yet — be the first', points: 'pts', price: 'Price', buy: 'Buy',
    yourPlace: 'Your place', notPlayed: 'Not played this week yet',
    owned: 'owned', equip: 'Equip', equipped: 'Equipped', notEnough: 'Not enough coins',
    signinFirst: 'Sign in with Google first', pickName: 'Pick your leaderboard name',
    pickNameHint: 'This is what everyone sees — 2 to 16 characters', save: 'Save',
    taken: 'That name is taken, try another', badName: 'Name must be 2 to 16 characters',
    signout: 'Sign out', since: 'since', best: 'Best', prize: 'Prize', board: 'Leaderboard',
    shop: 'Shop', me: 'Account', loading: 'one sec…', offline: 'Leaderboard is unavailable right now',
    saved: 'Score saved', rankNow: 'You are #', inWeek: 'this week',
    inv: 'Your items', use: 'Use', coins: 'Your coins', earnHint: 'Earn coins by playing either game',
    powerNone: 'You do not have that item', archive: 'Past weeks', terms: 'Terms', renameTitle: 'Change name', retryHint: 'If the Google window does not open the first time, press the button again.'
  }
};

const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ar');
const t = k => (T[lang()] && T[lang()][k]) || T.ar[k];
const L = o => (o && (o[lang()] || o.ar)) || '';
const GAME_NAME = {
  trivia: { ar: 'معلومة على الماشي', en: 'Trivia' },
  tower: { ar: 'حصن المعبد', en: 'Temple fort' },
  zombie: { ar: 'زومبي', en: 'Zombie' },
  runner: { ar: 'جري المعبد', en: 'Temple run' },
  puzzle: { ar: 'بازل المعبد', en: 'Temple puzzle' },
  words:  { ar: 'كلمات المعبد', en: 'Temple words' }
};
const GAMES = ['trivia', 'tower', 'zombie', 'runner', 'puzzle', 'words'];
const WORLD_CHARS = [{id:'farmer',emoji:'🧑‍🌾'},{id:'wizard',emoji:'🧙'},{id:'archer',emoji:'🏹'},{id:'camel',emoji:'🐪'},{id:'eagle',emoji:'🦅'},{id:'cat',emoji:'🐈'}];
const PAGE_GAME = /tower/i.test(location.pathname) ? 'tower'
  : (/zombie/i.test(location.pathname) ? 'zombie'
  : (/runner/i.test(location.pathname) ? 'runner'
  : (/puzzle/i.test(location.pathname) ? 'puzzle'
  : (/words/i.test(location.pathname) ? 'words' : 'trivia'))));

/* ---------- seasons (Cairo time) ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
function localDate(now) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const o = {};
  f.formatToParts(now).forEach(p => { if (p.type !== 'literal') o[p.type] = +p.value; });
  return new Date(Date.UTC(o.year, o.month - 1, o.day));
}
function seasonOf(now = new Date()) {
  const d = localDate(now);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - WEEK_START + 7) % 7));
  return ymd(d);
}
function shift(key, weeks) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 7 * weeks);
  return ymd(dt);
}
function rangeLabel(key) {
  const [y, m, d] = key.split('-').map(Number);
  const a = new Date(Date.UTC(y, m - 1, d, 12));
  const b = new Date(a); b.setUTCDate(b.getUTCDate() + 6);
  const f = dt => new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(dt);
  return f(a) + ' – ' + f(b);
}
const fmtAt = ms => new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: TZ }).format(new Date(ms));
const num = n => new Intl.NumberFormat(lang() === 'ar' ? 'ar-EG' : 'en-GB').format(n || 0);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- state ---------- */
let app, auth, db, user = null, profile = null;
const state = { tab: 'board', game: PAGE_GAME, season: seasonOf(), rows: [], all: [], me: null, unsub: null, err: '', busy: false, nick: '' };

/* ---------- shadow UI ---------- */
const host = document.createElement('div');
host.id = 'mm-lb';
const root = host.attachShadow({ mode: 'open' });
document.documentElement.appendChild(host);
root.innerHTML = `
<style>
:host{all:initial}
*{box-sizing:border-box}
.bar{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:22px auto 6px;max-width:520px;
 padding:10px 12px;border-radius:16px;background:#fffdf7;border:1px solid #e8dfc9;font-family:Tahoma,"Noto Sans Arabic",system-ui,sans-serif}
.bar button{font:inherit;cursor:pointer;border:0;border-radius:12px;padding:10px 13px;font-weight:800;font-size:15px}
.bar .open{background:#2b1055;color:#ffd23f}.bar .gsi{background:#ffd23f;color:#2b1055;box-shadow:0 2px 0 #e8b100}
.bar .who{font-size:14px;color:#4c1d95;font-weight:800;max-width:44vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.coins{background:#fff3cf;color:#8a5a00;border-radius:999px;padding:6px 10px;font-size:13px;font-weight:800}
.veil{position:fixed;inset:0;background:rgba(28,16,40,.55);display:none;z-index:2147483000;font-family:Tahoma,"Noto Sans Arabic",system-ui,sans-serif}
.veil.on{display:block}
.sheet{position:absolute;inset-inline:0;bottom:0;margin:0 auto;max-width:520px;max-height:88vh;display:flex;flex-direction:column;
 background:#fff;border-radius:20px 20px 0 0;overflow:hidden;box-shadow:0 -10px 40px rgba(0,0,0,.3)}
@media(min-width:640px){.sheet{top:50%;bottom:auto;transform:translateY(-50%);border-radius:22px;max-height:84vh}}
.head{display:flex;align-items:center;gap:8px;padding:14px 16px;background:#2b1055;color:#fff}
.head h2{margin:0;font-size:17px;flex:1}
.head button{background:transparent;color:#ffd23f;border:0;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}
.tabs{display:flex;gap:6px;padding:10px 12px 0;border-bottom:1px solid #eee}
.tabs button{flex:1;font:inherit;font-size:14px;font-weight:800;color:#6b5a86;background:#f6f2fc;border:0;border-radius:12px 12px 0 0;padding:10px 4px;cursor:pointer}
.tabs button.on{background:#fff;color:#4c1d95;box-shadow:inset 0 -3px 0 #ffd23f}
.body{padding:14px 16px 22px;overflow:auto;-webkit-overflow-scrolling:touch}
.row{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #eee6f7;border-radius:14px;margin-bottom:8px}
.row.me{border-color:#ffd23f;background:#fffdf0}
.rk{width:26px;text-align:center;font-weight:900;color:#8b7aa8;font-size:15px}
.who2{flex:1;min-width:0}
.nick{font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sub{font-size:12px;color:#8b7aa8;margin-top:2px}
.val{font-weight:900;color:#4c1d95;font-size:14px;white-space:nowrap}
.badge{display:inline-block;font-size:11px;font-weight:800;color:#2b1055;background:#ffe9a3;border-radius:999px;padding:2px 7px;margin-inline-start:5px}
.emptybox{text-align:center;padding:26px 10px 18px}.emptybox .big{font-size:44px;line-height:1}
.emptybox p{margin:8px 0 0;font-size:15px;font-weight:800;color:#4c1d95}
.mycard{display:flex;align-items:center;gap:10px;margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:linear-gradient(160deg,#2b1055,#4c1d95);color:#fff}
.mycard .t{font-size:12px;font-weight:800;opacity:.8}
.mycard b{font-size:20px;color:#ffd23f}
.mycard .s{margin-inline-start:auto;font-size:12px;font-weight:800;color:#ffe9a3;text-align:end}
.podium{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:end;margin:6px 0 12px}
.pod{border-radius:14px;padding:10px 6px;text-align:center;background:#f6f2fc;border:1px solid #e7ddf8}
.pod.p1{background:linear-gradient(160deg,#fff3cf,#ffe08a);border-color:#e8b100;padding-top:16px}
.pod.p2{background:#f2f2f7}.pod.p3{background:#fbeee2}
.pod .m{font-size:20px}.pod .n{font-weight:900;font-size:13px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pod .v{font-size:12px;color:#6b5a86;font-weight:800;margin-top:2px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.chips button{font:inherit;font-size:13px;font-weight:800;padding:8px 12px;border-radius:999px;border:1px solid #e0d5f5;background:#fff;color:#4c1d95;cursor:pointer}
.chips button.on{background:#4c1d95;color:#fff;border-color:#4c1d95}
.note{font-size:12px;color:#8b7aa8;text-align:center;margin:4px 0 12px}
.btn{display:block;width:100%;font:inherit;font-size:16px;font-weight:800;padding:13px;border-radius:14px;border:0;background:#ffd23f;color:#2b1055;box-shadow:0 2px 0 #e8b100;cursor:pointer}
.btn.ghost{background:#fff;color:#4c1d95;border:1.5px solid #e0d5f5;box-shadow:none;margin-top:8px}
.btn:disabled{opacity:.55;box-shadow:none}
input.txt{width:100%;font:inherit;font-size:16px;padding:12px;border-radius:12px;border:1.5px solid #e0d5f5;margin:8px 0}
.item{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #eee6f7;border-radius:14px;margin-bottom:8px}
.item .ic{font-size:19px;width:24px;text-align:center}
.item .nm{flex:1;font-weight:800;font-size:14px}
.item .pr{font-size:12px;color:#8b7aa8;font-weight:700}
.item button{font:inherit;font-size:13px;font-weight:800;padding:8px 12px;border-radius:11px;border:0;background:#4c1d95;color:#fff;cursor:pointer}
.item button.alt{background:#ffd23f;color:#2b1055}
.item button:disabled{background:#e9e2f5;color:#8b7aa8}
.err{color:#b3263c;font-size:13px;font-weight:700;margin:6px 0}
.toast{position:fixed;inset-inline:0;bottom:18px;margin:0 auto;width:max-content;max-width:88vw;background:#2b1055;color:#fff;
 padding:11px 16px;border-radius:999px;font-size:14px;font-weight:800;z-index:2147483001;display:none;font-family:Tahoma,"Noto Sans Arabic",system-ui,sans-serif}
.toast.on{display:block}
</style>
<div class="bar"></div>
<div class="veil"><div class="sheet" role="dialog" aria-modal="true">
  <div class="head"><h2></h2><button class="x" aria-label="close">×</button></div>
  <div class="tabs"></div><div class="body"></div>
</div></div>
<div class="pill"></div>
<div class="toast"></div>`;

let paintTarget = null;
const el = s => root.querySelector(s);
const veil = el('.veil'), bodyEl = el('.body'), bar = el('.bar'), tabsEl = el('.tabs'), headTitle = el('.head h2');
el('.x').onclick = closePanel;
veil.onclick = e => { if (e.target === veil) closePanel(); };
function toast(msg) {
  const x = el('.toast');
  x.textContent = msg; x.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => x.classList.remove('on'), 2800);
}


/* ---------- drawn icons (no emoji) ---------- */
const SVG = (inner, size) => `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
const ART = {
  coin: SVG('<circle cx="12" cy="12" r="9" fill="#ffd23f" stroke="#8a6b00" stroke-width="2"/><path d="M9 12h6M12 9v6" stroke="#8a6b00" stroke-width="1.8" stroke-linecap="round"/>', 16),
  cup: SVG('<path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="#ffd23f" stroke="#4a3527" stroke-width="1.8" stroke-linejoin="round"/><path d="M17 4h3v2.5A3.5 3.5 0 0 1 17 10" fill="none" stroke="#4a3527" stroke-width="1.6"/><path d="M10 14h4l1 6H9z" fill="#ffd23f" stroke="#4a3527" stroke-width="1.6" stroke-linejoin="round"/>', 18),
  user: SVG('<circle cx="12" cy="8" r="4" fill="#fff" stroke="#4a3527" stroke-width="1.8"/><path d="M4 21a8 8 0 0 1 16 0" fill="#fff" stroke="#4a3527" stroke-width="1.8"/>', 16),
  tag: SVG('<path d="M3 12l9-9 9 3-3 9-9 6z" fill="#ffd23f" stroke="#4a3527" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15" cy="9" r="1.8" fill="#4a3527"/>', 24),
  palette: SVG('<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.4-2-.7-1.2 0-2.4 1.6-2.4H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z" fill="#fff" stroke="#4a3527" stroke-width="1.8"/><circle cx="9" cy="9" r="1.6" fill="#b3263c"/><circle cx="14" cy="7.5" r="1.6" fill="#2f5ea8"/><circle cx="7.5" cy="14" r="1.6" fill="#1f7a5c"/>', 24),
  frame: SVG('<rect x="3" y="3" width="18" height="18" rx="4" fill="#fff" stroke="#c8901a" stroke-width="3"/><path d="M8 15l3-4 2 2.5 2-3 1 4.5z" fill="#a5d6a7" stroke="#4a3527" stroke-width="1.2"/>', 24),
  mask: SVG('<path d="M4 6h16v6a8 8 0 0 1-16 0z" fill="#e6dcf7" stroke="#4a3527" stroke-width="1.8"/><circle cx="9" cy="11" r="1.6" fill="#4a3527"/><circle cx="15" cy="11" r="1.6" fill="#4a3527"/>', 24),
  bolt: SVG('<path d="M13 2L5 14h5l-1 8 9-13h-5z" fill="#ffd23f" stroke="#4a3527" stroke-width="1.8" stroke-linejoin="round"/>', 24),
  scissors: SVG('<circle cx="7" cy="18" r="2.6" fill="none" stroke="#4a3527" stroke-width="1.8"/><circle cx="7" cy="6" r="2.6" fill="none" stroke="#4a3527" stroke-width="1.8"/><path d="M9 7.6L20 18M9 16.4L20 6" stroke="#4a3527" stroke-width="1.8" stroke-linecap="round"/>', 24),
  timer: SVG('<circle cx="12" cy="13" r="8" fill="#fff" stroke="#4a3527" stroke-width="1.8"/><path d="M12 9v4l3 2" stroke="#4a3527" stroke-width="1.8" stroke-linecap="round"/><path d="M9 2h6" stroke="#4a3527" stroke-width="1.8" stroke-linecap="round"/>', 24),
  tick: SVG('<path d="M5 13l4 4 10-10" fill="none" stroke="#1f7a5c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', 14)
};
const THEME_SWATCH = { theme_night: ['#1a1033', '#4c1d95'], theme_palm: ['#0f5132', '#8fd3c7'], theme_sunset: ['#7c2d12', '#ffd23f'] };
function itemArt(i) {
  if (i.kind === 'color') return SVG(`<circle cx="12" cy="12" r="9" fill="${i.value}" stroke="#4a3527" stroke-width="2"/>`, 26);
  if (i.kind === 'frame') return SVG(`<rect x="3" y="3" width="18" height="18" rx="4" fill="#fff" stroke="${i.value}" stroke-width="3.4"/>`, 26);
  if (i.kind === 'theme') { const c = THEME_SWATCH[i.id] || ['#2b1055', '#ffd23f']; return SVG(`<rect x="2" y="4" width="20" height="16" rx="3" fill="${c[0]}" stroke="#4a3527" stroke-width="2"/><rect x="2" y="14" width="20" height="6" rx="3" fill="${c[1]}"/>`, 26); }
  if (i.kind === 'title') return ART.tag;
  if (i.kind === 'power') return i.id === 'power_fifty' ? ART.scissors : ART.timer;
  return ART.tag;
}

/* ---------- shell painting ---------- */
function paintBar() {
  const coins = profile ? `<span class="coins">${ART.coin} ${num(profile.coins)} ${esc(t('points'))}</span>` : '';
  bar.innerHTML = user
    ? `<span class="who">${ART.user} ${esc(profile ? profile.nick : '…')}</span>${coins}<button class="open" type="button">${ART.cup} ${esc(t('bar'))}</button>`
    : `<button class="gsi" type="button">${esc(t('signin'))}</button><button class="open" type="button">${ART.cup} ${esc(t('bar'))}</button>`;
  const pill = root.querySelector('.pill');
  if (pill) {
    if (user && profile) {
      const cid = (profile.world && profile.world.char) || 'farmer';
      const ch = (window.MMArt && window.MMArt.char) ? window.MMArt.char(cid) : ART.user;
      pill.innerHTML = '<span class="av">' + ch + '</span><span>' + esc(profile.nick) + '</span><span>' + ART.coin + ' ' + num(profile.coins) + '</span>';
      pill.classList.add('on');
    } else pill.classList.remove('on');
  }
  const gsi = bar.querySelector('.gsi'); if (gsi) gsi.onclick = doSignIn;
  bar.querySelector('.open').onclick = () => openPanel('board');
}
function paintTabs() {
  const tabs = [['board', t('board')], ['shop', t('shop')], ['me', t('me')], ['terms', t('terms')]];
  if (isAdmin) tabs.push(['reqs', lang() === 'ar' ? 'الطلبات' : 'Requests']);
  tabs.push(['world', lang() === 'ar' ? 'عالمي' : 'My world']);
  tabsEl.innerHTML = tabs.map(([id, label]) => `<button type="button" data-tab="${id}" class="${state.tab === id ? 'on' : ''}">${esc(label)}</button>`).join('');
  tabsEl.querySelectorAll('button').forEach(b => { b.onclick = () => { state.tab = b.dataset.tab; state.err = ''; paintTabs(); paintBody(); }; });
}
function openPanel(tab) {
  if (tab) state.tab = tab;
  headTitle.textContent = '🏆 ' + t('bar');
  veil.classList.add('on');
  paintTabs(); if (state.tab === 'board') subscribe(); paintBody();
}
function closePanel() { veil.classList.remove('on'); }
function paintBody() {
  if (state.tab === 'shop') paintShop();
  else if (state.tab === 'me') paintMe();
  else if (state.tab === 'terms') paintTerms();
  else if (state.tab === 'reqs') paintReqs();
  else if (state.tab === 'world') { window.open('/world.html', '_blank'); state.tab = 'board'; paintTabs(); paintBoard(); }
  else paintBoard();
}

/* ---------- leaderboard ---------- */
function subscribe() {
  if (state.unsub) { state.unsub(); state.unsub = null; }
  state.me = null; state.all = []; state.rows = [];
  if (!db) return;
  const q = query(ref(db, 'scores/' + state.game + '/' + state.season), orderByChild('score'), limitToLast(50));
  state.unsub = onValue(q, snap => {
    const rows = [];
    snap.forEach(c => { const v = c.val() || {}; rows.push(Object.assign({ uid: c.key, game: state.game }, v)); });
    rows.sort((a, b) => (b.score || 0) - (a.score || 0) || (a.at || 0) - (b.at || 0));
    state.all = rows; state.rows = rows.slice(0, 30); state.err = '';
    const mine = user ? rows.findIndex(r => r.uid === user.uid) : -1;
    if (mine >= 0) state.me = { rank: mine + 1, row: rows[mine], out: false };
    if (state.tab === 'board') paintBody();
    if (user && mine < 0) fetchMine();
  }, () => { state.err = t('offline'); if (state.tab === 'board') paintBody(); });
}
async function fetchMine() {
  if (!user || !db) return;
  try {
    const snap = await get(ref(db, 'scores/' + state.game + '/' + state.season + '/' + user.uid));
    if (!snap.exists()) state.me = { none: true };
    else state.me = { row: Object.assign({ uid: user.uid, game: state.game }, snap.val()), out: true };
  } catch (e) { state.me = { none: true }; }
  if (state.tab === 'board') paintBody();
}
function scoreText(r) {
  const g = r.game || state.game;
  if (g === 'runner') return lang() === 'ar' ? `${num(r.score)} متر` : `${num(r.score)} m`;
  if (g === 'puzzle' || g === 'words') return `${num(r.score)} ${lang() === 'ar' ? 'نقطة' : 'pts'}`;
  if (g === 'zombie') {
    const w = (r.cleared === undefined || r.cleared === null) ? null : (r.cleared + 1);
    return lang() === 'ar'
      ? `${num(r.score)} نقطة` + (w ? ` · موجة ${num(w)}` : '')
      : `${num(r.score)} pts` + (w ? ` · wave ${num(w)}` : '');
  }
  if (g === 'tower' && r.cleared !== undefined && r.cleared !== null) {
    return lang() === 'ar'
      ? `${num(r.cleared)} من ${num(r.waves || 8)} موجة · ${num(r.lives)} قلب`
      : `${num(r.cleared)}/${num(r.waves || 8)} waves · ${num(r.lives)} lives`;
  }
  return `${num(r.score)} / ${num(r.max || 10)}`;
}
function nameCell(r, uid) {
  const color = r.color ? ` style="color:${esc(r.color)}"` : '';
  const title = r.title ? `<span class="badge" style="background:#e9e2ff;color:#4c1d95">${esc(r.title)}</span>` : '';
  const badge = r.badge ? `<span class="badge">${esc(r.badge)}</span>` : '';
  return `<div class="nick"${color}>${esc(r.nick || '—')}${title}${badge}</div>`;
}
function paintBoard() {
  const isLast = state.season !== seasonOf();
  let h = `<div class="chips">` +
    GAMES.map(g => `<button type="button" data-game="${g}" class="${state.game === g ? 'on' : ''}">${esc(L(GAME_NAME[g]))}</button>`).join('') +
    `</div><div class="chips">` +
    `<button type="button" data-week="now" class="${!isLast ? 'on' : ''}">${esc(t('thisWeek'))}</button>` +
    `<button type="button" data-week="last" class="${isLast ? 'on' : ''}">${esc(t('lastWeek'))}</button>` +
    `</div>` +
    `<div class="note">${esc(rangeLabel(state.season))} · ${esc(t('prize'))}: ${esc(L(PRIZE))}</div>`;

  if (state.err) h += `<p class="err">${esc(state.err)}</p>`;
  if (!user) h += `<button class="btn gsi2" type="button">${esc(t('signin'))}</button><p class="note">${esc(t('retryHint'))}</p><p class="note">${esc(t('earnHint'))}</p>`;

  const rows = state.rows;
  if (!rows.length) {
    h += `<div class="emptybox"><div class="big">🏆</div><p>${esc(t('empty'))}</p><p class="note">${esc(L(GAME_NAME[state.game]))} · ${esc(rangeLabel(state.season))}</p></div>`;
  } else {
    const top = rows.slice(0, 3);
    const order = [1, 0, 2].filter(i => top[i]);
    h += `<div class="podium">` + order.map(i => {
      const r = top[i]; if (!r) return '';
      return `<div class="pod p${i + 1}"><div class="m">${['🥇', '🥈', '🥉'][i]}</div>
        <div class="n"${r.color ? ` style="color:${esc(r.color)}"` : ''}>${esc(r.nick || '—')}</div>
        <div class="v">${esc(scoreText(r))}</div></div>`;
    }).join('') + `</div>`;
    const rest = rows.slice(3);
    if (rest.length) h += rest.map((r, i) => `<div class="row${user && r.uid === user.uid ? ' me' : ''}"${r.frame ? ` style="border-color:${esc(r.frame)};box-shadow:0 0 0 2px ${esc(r.frame)}33"` : ''}>
      <div class="rk">${num(i + 4)}</div>
      <div class="who2">${nameCell(r)}<div class="sub">${esc(fmtAt(r.at || Date.now()))}</div></div>
      <div class="val">${esc(scoreText(r))}</div></div>`).join('');
  }
  const me = state.me;
  if (user && me && me.row) {
    h += `<div class="mycard"><span class="t">${esc(t('yourPlace'))}</span><b>${me.out ? '—' : '#' + num(me.rank)}</b><span class="s">${esc(scoreText(me.row))}</span></div>`;
  } else if (user && me && me.none) {
    h += `<div class="mycard"><span class="t">${esc(t('yourPlace'))}</span><b>—</b><span class="s">${esc(t('notPlayed'))}</span></div>`;
  }
  bodyEl.innerHTML = h;
  bodyEl.querySelectorAll('[data-game]').forEach(b => { b.onclick = () => { state.game = b.dataset.game; subscribe(); paintBody(); }; });
  bodyEl.querySelectorAll('[data-week]').forEach(b => {
    b.onclick = () => { state.season = b.dataset.week === 'last' ? shift(seasonOf(), -1) : seasonOf(); subscribe(); paintBody(); };
  });
  const g2 = bodyEl.querySelector('.gsi2'); if (g2) g2.onclick = doSignIn;
}

/* ---------- shop ---------- */
function paintShop() {
  if (!user) { (paintTarget || bodyEl).innerHTML = `<button class="btn gsi2" type="button">${esc(t('signin'))}</button><p class="note">${esc(t('retryHint'))}</p><p class="note">${esc(t('earnHint'))}</p>`; (paintTarget || bodyEl).querySelector('.gsi2').onclick = doSignIn; return; }
  const pr = profile || { coins: 0, owned: {}, inv: {} };
  const owned = (profile && profile.owned) || {}, inv = (profile && profile.inv) || {};
  const groups = [['title', ART.tag], ['color', ART.palette], ['frame', ART.frame], ['theme', ART.mask], ['power', ART.bolt]];
  let h = `<p class="note">${ART.coin} ${esc(t('coins'))}: <b>${num(pr.coins || 0)}</b></p>`;
  groups.forEach(([kind, ic]) => {
    const items = SHOP.filter(i => i.kind === kind);
    if (!items.length) return;
    h += items.map(i => {
      const has = !!owned[i.id] || inv[i.id] > 0;
      const locked = !!i.vipOnly && !isVip();
      const equipped = profile && ((kind === 'title' && profile.title === L(i)) || (kind === 'color' && profile.color === i.value) || (kind === 'frame' && profile.frame === i.value) || (kind === 'theme' && profile.theme === i.id));
      let btn;
      if (locked) btn = `<button type="button" disabled>👑 VIP</button>`;
      else if (kind === 'power') btn = `<button type="button" data-buy="${i.id}" ${(pr.coins || 0) < i.price ? 'disabled' : ''}>${esc(t('buy'))} · ${num(i.price)}</button>`;
      else if (equipped) btn = `<button type="button" disabled>${esc(t('equipped'))}</button>`;
      else if (has) btn = `<button type="button" class="alt" data-equip="${i.id}">${esc(t('equip'))}</button>`;
      else btn = i.vipOnly ? `<button type="button" data-buy="${i.id}">${esc(t('equip'))} · ${lang() === 'ar' ? 'مجاني' : 'free'}</button>`
        : `<button type="button" data-buy="${i.id}" ${(pr.coins || 0) < i.price ? 'disabled' : ''}>${esc(t('buy'))} · ${num(i.price)}</button>`;
      const count = kind === 'power' && inv[i.id] ? ` ×${num(inv[i.id])}` : '';
      return `<div class="item"><div class="ic">${itemArt(i)}</div><div><div class="nm">${esc(L(i))}${count}</div>
        <div class="pr">${esc(t('price'))}: ${num(i.price)} ${esc(t('points'))}</div></div>${btn}</div>`;
    }).join('');
  });
  h += adButtonHTML() + vipHTML();
  (paintTarget || bodyEl).innerHTML = h;
  (paintTarget || bodyEl).querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => buyItem(b.dataset.buy); });
  (paintTarget || bodyEl).querySelectorAll('[data-plan]').forEach(b => { b.onclick = () => requestVip(b.dataset.plan); });
  const adb = (paintTarget || bodyEl).querySelector('.ad'); if (adb) adb.onclick = watchAd;
  (paintTarget || bodyEl).querySelectorAll('[data-equip]').forEach(b => { b.onclick = () => equipItem(b.dataset.equip); });
}



/* ---------- ads + VIP ---------- */
const ADS_ENABLED = false; // flip to true once the ad-network account is approved
const ADS = { pointsPerView: 50, cooldownSeconds: 30 };
const VIP = {
  multiplier: 2,
  adCooldownSeconds: 10,
  plans: [
    { id: 'vip_7', days: 7, price: 50, ar: 'أسبوع VIP', en: '1 week VIP' },
    { id: 'vip_30', days: 30, price: 150, ar: 'شهر VIP', en: '1 month VIP' }
  ]
};
const PAY = { number: '01133685791', wallet: { ar: 'اتصالات كاش', en: 'e& cash' } };

const isVip = () => !!(profile && profile.vipUntil && profile.vipUntil > Date.now());
/* anything beyond ~10 years is treated as permanent (the console sets 2100-01-01) */
const isVipForever = () => !!(profile && profile.vipUntil && profile.vipUntil > Date.now() + 10 * 365 * 86400000);
const VIP_PERKS = {
  points: 2,            /* points multiplier */
  towerSpeedMax: 4,     /* non-VIP tops out at 2x */
  towerExtraLives: 2,   /* extra starting lives */
  towerExtraMoney: 150, /* extra starting money */
  zombieExtraHp: 25,    /* extra starting health */
  zombieArmor: 0.75     /* damage taken multiplier */
};
const vipPerks = () => (isVip() ? VIP_PERKS : { points: 1, towerSpeedMax: 2, towerExtraLives: 0, towerExtraMoney: 0, zombieExtraHp: 0, zombieArmor: 1 });

function adButtonHTML() {
  if (!ADS_ENABLED) return '';
  if (!user || !profile) return '';
  const last = profile.lastAd || 0;
  const wait = Math.max(0, Math.ceil((last + ADS.cooldownSeconds * 1000 - Date.now()) / 1000));
  const dis = wait > 0 ? ' disabled' : '';
  return `<button class="btn ad" type="button"${dis}>📺 ${lang() === 'ar' ? 'اتفرج على إعلان وخد ' + num(ADS.pointsPerView) + ' نقطة' : 'Watch an ad for ' + num(ADS.pointsPerView) + ' pts'}${wait > 0 ? ' (' + num(wait) + ')' : ''}</button>`;
}
/* NOTE: ad network not connected yet. This is a placeholder that only logs the view.
   Replace watchAd() with a real rewarded-ad SDK call (AdMob / Unity Ads / etc). */
async function watchAd() {
  if (!profile || !user) { toast(t('signinFirst')); return; }
  if (Date.now() - (profile.lastAd || 0) < ADS.cooldownSeconds * 1000) { toast(lang() === 'ar' ? 'استنى شوية بين الإعلانات' : 'Wait a moment between ads'); return; }
  toast(lang() === 'ar' ? 'الإعلان هيتوصل قريب — دي تجربة' : 'Ad network coming soon — test view');
  await new Promise(r => setTimeout(r, 1200));
  const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const d0 = dayStart(), todayN = todayEarned();
  const pts = Math.max(0, Math.min(ADS.pointsPerView, DAILY.cap - todayN));
  const ops = {};
  ops['adviews/' + user.uid + '/' + id] = { at: Date.now(), game: PAGE_GAME, points: pts, day: new Date().toISOString().slice(0, 10) };
  ops['players/' + user.uid + '/coins'] = (profile.coins || 0) + pts;
  ops['players/' + user.uid + '/earned'] = { d: d0, n: todayN + pts };
  ops['players/' + user.uid + '/lastAd'] = Date.now();
  try {
    await update(ref(db), ops);
    profile.coins = (profile.coins || 0) + pts;
    profile.earned = { d: d0, n: todayN + pts };
    profile.lastAd = Date.now();
    paintBar();
    if (state.tab === 'shop') paintShop();
    toast('+' + num(pts) + ' 🪙');
  } catch (e) { toast(t('offline')); }
}

function vipHTML() {
  if (!user || !profile) return '';
  const vip = isVip();
  const plans = VIP.plans.map(p => `<div class="item"><div class="ic">👑</div><div class="nm">${esc(L(p))}</div>
    <div class="pr">${num(p.price)} EGP · ${num(p.days)} ${lang() === 'ar' ? 'يوم' : 'days'}</div>
    <button type="button" data-plan="${p.id}">${lang() === 'ar' ? 'اطلب' : 'Order'}</button></div>`).join('');
  const forever = isVipForever();
  return `<h3 style="margin:18px 0 8px;font-size:15px">👑 VIP ${vip ? (forever ? (lang() === 'ar' ? '— دائم' : '— lifetime') : (lang() === 'ar' ? '— مفعّل لحد ' + fmtAt(profile.vipUntil) : '— active until ' + fmtAt(profile.vipUntil))) : ''}</h3>
    <p class="note" style="text-align:start">${lang() === 'ar'
      ? 'مميزات VIP: نقط مضاعفة ×٢ · سرعة اللعبة في الحصن لحد ×٤ · ٢ قلب زيادة و١٥٠ نقطة بداية في الحصن · ٢٥ صحة زيادة وضرر أقل في الزومبي · إطار وتاج VIP. التحويل على ' + L(PAY.wallet) + ' على الرقم ' + PAY.number + '، وبعدها اكتب رقم العملية. الطلب بيتحول لمراجعة يدوية وبيتفعّل بعد التأكيد.'
      : 'VIP perks: 2x points · tower speed up to 4x · +2 lives and +150 starting money in the tower · +25 health and less damage in zombie · VIP frame and crown. Transfer via ' + L(PAY.wallet) + ' to ' + PAY.number + ', then enter the transaction ID. Requests are reviewed manually.'}</p>
    ${plans}
    <input class="txt txn" placeholder="${lang() === 'ar' ? 'رقم العملية' : 'Transaction ID'}" aria-label="txn">
    ${state.err ? `<p class="err">${esc(state.err)}</p>` : ''}`;
}
async function requestVip(planId) {
  if (!profile || !user) { toast(t('signinFirst')); return; }
  const plan = VIP.plans.find(p => p.id === planId);
  const txnEl = bodyEl.querySelector('.txn');
  const txn = txnEl ? txnEl.value.trim() : '';
  if (!plan) return;
  if (txn.length < 4) { state.err = lang() === 'ar' ? 'اكتب رقم العملية' : 'Enter the transaction ID'; paintShop(); return; }
  state.err = '';
  const id = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const req = { nick: profile.nick, plan: plan.id, days: plan.days, price: plan.price, txn: txn, status: 'pending', at: Date.now(), uid: user.uid };
  try {
    await update(ref(db), { ['viprequests/' + user.uid + '/' + id]: req });
    toast(lang() === 'ar' ? 'الطلب اتسجل — هيتراجع ويتفعّل بعد التأكيد' : 'Request saved — activated after review');
    paintShop();
  } catch (e) { toast(t('offline')); }
}


/* ---------- owner panel: VIP requests ---------- */
let isAdmin = false;
async function loadAdmin() {
  if (!user) { isAdmin = false; return; }
  try { const sn = await get(ref(db, 'admin/' + user.uid)); isAdmin = sn.exists() && sn.val() === true; }
  catch (e) { isAdmin = false; }
}
async function paintReqs() {
  if (!isAdmin) { bodyEl.innerHTML = '<p class="note">—</p>'; return; }
  bodyEl.innerHTML = `<p class="note">${esc(t('loading'))}</p>`;
  try {
    const sn = await get(ref(db, 'viprequests'));
    const rows = [];
    sn.forEach(u => { u.forEach(r => { const v = r.val() || {}; if (v.status === 'pending') rows.push(Object.assign({ key: u.key + '/' + r.key, uid: u.key }, v)); }); });
    rows.sort((a, b) => (b.at || 0) - (a.at || 0));
    const cs = await get(ref(db, 'cashrequests'));
    const crows = [];
    cs.forEach(u => { u.forEach(r => { const v = r.val() || {}; if (v.status === 'pending') crows.push(Object.assign({ key: u.key + '/' + r.key, uid: u.key }, v)); }); });
    crows.sort((a, b) => (b.at || 0) - (a.at || 0));
    if (!rows.length && !crows.length) { bodyEl.innerHTML = `<p class="note">${lang() === 'ar' ? 'مفيش طلبات مفتوحة' : 'No pending requests'}</p>`; return; }
    bodyEl.innerHTML = crows.map(r => `<div class="item"><div class="ic">💵</div>
      <div class="nm">${esc(r.nick || '—')}<div class="pr">${num(r.pounds)} EGP · ${num(r.points)} pts · ${esc(r.phone)} · ${esc(fmtAt(r.at))}</div></div>
      <button type="button" data-cok="${esc(r.key)}">✓ تم</button>
      <button type="button" class="alt" data-cno="${esc(r.key)}">✕</button></div>`).join('') + rows.map(r => `<div class="item"><div class="ic">👑</div>
      <div class="nm">${esc(r.nick || '—')}<div class="pr">${esc(r.plan)} · ${num(r.price)} EGP · ${esc(r.txn)} · ${esc(fmtAt(r.at))}</div></div>
      <button type="button" data-ok="${esc(r.key)}">✓</button>
      <button type="button" class="alt" data-no="${esc(r.key)}">✕</button></div>`).join('');
    bodyEl.querySelectorAll('[data-ok]').forEach(b => { b.onclick = () => decideReq(b.dataset.ok, true); });
    bodyEl.querySelectorAll('[data-no]').forEach(b => { b.onclick = () => decideReq(b.dataset.no, false); });
    bodyEl.querySelectorAll('[data-cok]').forEach(b => { b.onclick = () => decideCash(b.dataset.cok, true); });
    bodyEl.querySelectorAll('[data-cno]').forEach(b => { b.onclick = () => decideCash(b.dataset.cno, false); });
  } catch (e) { bodyEl.innerHTML = `<p class="err">${esc(t('offline'))}</p>`; }
}
async function decideCash(key, paid) {
  const [uid, rid] = key.split('/');
  try {
    const sn = await get(ref(db, 'cashrequests/' + uid + '/' + rid));
    const v = sn.val() || {};
    if (v.status !== 'pending') { paintReqs(); return; }
    const ops = {};
    ops['cashrequests/' + uid + '/' + rid + '/status'] = paid ? 'paid' : 'rejected';
    ops['cashrequests/' + uid + '/' + rid + '/decidedAt'] = Date.now();
    if (!paid) {
      const cur = await get(ref(db, 'players/' + uid + '/coins'));
      ops['players/' + uid + '/coins'] = (cur.exists() ? cur.val() : 0) + (v.points || 0);
    }
    await update(ref(db), ops);
    toast(paid ? 'اتسجل إنه اتحوّل' : 'اترفض والنقط رجعت');
    paintReqs();
  } catch (e) { toast(t('offline')); }
}
async function decideReq(key, approve) {
  const [uid, rid] = key.split('/');
  try {
    const sn = await get(ref(db, 'viprequests/' + uid + '/' + rid));
    const v = sn.val() || {};
    const ops = {};
    ops['viprequests/' + uid + '/' + rid + '/status'] = approve ? 'approved' : 'rejected';
    ops['viprequests/' + uid + '/' + rid + '/decidedAt'] = Date.now();
    if (approve) {
      const days = v.days || 30;
      const cur = await get(ref(db, 'players/' + uid + '/vipUntil'));
      const base = Math.max(Date.now(), cur.exists() ? cur.val() : 0);
      ops['players/' + uid + '/vipUntil'] = base + days * 86400000;
    }
    await update(ref(db), ops);
    if (approve) toast(lang() === 'ar' ? 'اتفعّل' : 'Activated');
    paintReqs();
  } catch (e) { toast(t('offline')); }
}


/* ---------- cash-out (manual payout) ---------- */
function cashStatus(st) {
  return st === 'paid' ? ['✅', 'اتحوّل', '#1f7a5c'] : st === 'rejected' ? ['❌', 'اترفض — النقط رجعت', '#b3263c'] : ['⏳', 'قيد المراجعة', '#9a6b00'];
}
async function paintCash(node) {
  if (!node) return;
  const coins = (profile && profile.coins) || 0;
  const minPts = CASH.perPound * CASH.minPounds;
  const pounds = Math.floor(coins / CASH.perPound);
  const pct = Math.min(100, Math.round(coins / minPts * 100));
  const card = 'background:#fff;border:1px solid #e4dbf3;border-radius:18px;padding:14px;margin-bottom:12px';
  let h = `<div style="${card}"><h3 style="margin:0 0 6px;font-size:17px">اكسب فلوس 💵</h3>
    <p style="margin:0;font-size:13px;line-height:1.8;color:#5a4a72">العب واجمع نقط، وكل <b>${num(CASH.perPound)} نقطة = ١ جنيه</b>. أقل سحب <b>${num(CASH.minPounds)} جنيه</b> (${num(minPts)} نقطة).</p>
    <p style="margin:8px 0 0;font-size:12px;line-height:1.7;color:#9a3412;background:#fff4e5;border-radius:10px;padding:8px 10px">التحويل يدوي مش فوري: صاحب اللعبة بيراجع الطلب ويحوّل على محفظتك في خلال أيام.</p>
    <p style="margin:6px 0 0;font-size:12px;line-height:1.7;color:#5a4a72">حد الكسب ${num(DAILY.cap)} نقطة لكل حساب في اليوم، وبيتصفّر كل يوم ١٢ بالليل.</p></div>`;
  h += `<div style="${card}"><div style="font-size:13px;color:#5a4a72">نقطك</div>
    <div style="font-size:26px;font-weight:800;margin:2px 0">🪙 ${num(coins)}</div>
    <div style="font-size:15px;font-weight:800;color:#1f7a5c">= ${num(pounds)} جنيه</div>
    <div style="height:9px;background:#efe9fa;border-radius:99px;margin:10px 0 4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:#ffd23f"></div></div>
    <div style="font-size:12px;color:#5a4a72;margin-top:2px">كسبت النهاردة ${num(todayEarned())} من ${num(DAILY.cap)}</div>
    <div style="font-size:12px;color:#5a4a72">${coins >= minPts ? 'تقدر تسحب دلوقتي — السحب مفتوح من ' + num(CASH.minPounds) + ' جنيه' : 'فاضل ' + num(minPts - coins) + ' نقطة على ' + num(minPts) + ' — السحب بيفتح عند ' + num(CASH.minPounds) + ' جنيه (' + num(minPts) + ' نقطة)'}</div></div>`;
  h += `<div style="${card}"><h3 style="margin:0 0 8px;font-size:15px">إزاي تكسب نقط</h3>
    <ul style="margin:0;padding-inline-start:20px;font-size:13px;line-height:2;color:#221436">
      <li>معلومة على الماشي: ${num(EARN.trivia.perCorrect)} نقط لكل إجابة صح، و+${num(EARN.trivia.bonus)} لو جبت ${num(EARN.trivia.bonusAt)} أو أكتر في الجولة.</li>
      <li>حصن المعبد: ${num(EARN.tower.perWave)} نقطة لكل موجة، و${num(EARN.tower.perLife)} لكل حياة فاضلة، و+${num(EARN.tower.winBonus)} لو كسبت.</li>
      <li>زومبي: نقط على حسب سكورك في الجولة (الموجات والقتلى).</li>
      <li>VIP بيضاعف النقط (من المتجر).</li>
    </ul><p style="margin:8px 0 0;font-size:12px;color:#5a4a72">مفيش سؤال يومي ولا نظام دعوات لسه.</p></div>`;
  if (!user) {
    h += `<div style="${card}"><p style="margin:0 0 10px;font-size:13px">سجّل بجوجل عشان نقطك تتحفظ وتقدر تطلب سحب.</p>
      <button type="button" class="cash-signin" style="font:inherit;font-weight:800;padding:12px;border-radius:12px;border:0;background:#ffd23f;color:#2b1055;width:100%;cursor:pointer">${esc(t('signin'))}</button></div>`;
    node.innerHTML = h;
    const sb = node.querySelector('.cash-signin'); if (sb) sb.onclick = doSignIn;
    return;
  }
  const can = coins >= minPts;
  h += `<div style="${card}"><h3 style="margin:0 0 8px;font-size:15px">اطلب سحب</h3>
    <label style="font-size:12px;color:#5a4a72">المبلغ بالجنيه (من ${num(CASH.minPounds)} لحد ${num(pounds)})</label>
    <input class="cash-amt" type="number" inputmode="numeric" min="${CASH.minPounds}" max="${Math.max(pounds, CASH.minPounds)}" value="${can ? Math.min(pounds, CASH.minPounds) : CASH.minPounds}" ${can ? '' : 'disabled'} style="font:inherit;width:100%;padding:11px;border:1px solid #d8d2f7;border-radius:11px;margin:4px 0 10px">
    <label style="font-size:12px;color:#5a4a72">رقم المحفظة (فودافون كاش أو أي محفظة)</label>
    <input class="cash-phone" type="tel" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx" ${can ? '' : 'disabled'} style="font:inherit;width:100%;padding:11px;border:1px solid #d8d2f7;border-radius:11px;margin:4px 0 10px;direction:ltr;text-align:right">
    <p class="cash-err" style="margin:0 0 8px;font-size:13px;color:#b3263c"></p>
    <button type="button" class="cash-go" ${can ? '' : 'disabled'} style="font:inherit;font-weight:800;padding:12px;border-radius:12px;border:0;background:${can ? '#1f7a5c' : '#cfc7e0'};color:#fff;width:100%;cursor:${can ? 'pointer' : 'not-allowed'}">${can ? 'اطلب سحب' : 'السحب مقفول تحت ' + num(CASH.minPounds) + ' جنيه (' + num(minPts) + ' نقطة)'}</button>
    <p style="margin:8px 0 0;font-size:12px;color:#5a4a72">النقط بتتخصم أول ما تبعت الطلب، وترجع لو اترفض.</p></div>`;
  const refLink = location.origin + '/?ref=' + user.uid;
  h += `<div style="${card}"><h3 style="margin:0 0 6px;font-size:15px">🤝 اعزم صاحبك</h3>
    <p style="margin:0 0 8px;font-size:13px;line-height:1.8;color:#5a4a72">ابعت اللينك ده لصاحبك. لما يسجّل ويلعب جولة واحدة، انت وهو تاخدوا <b>${num(REF.bonus)} نقطة</b> لكل واحد. الحد ${num(REF.max)} دعوة ناجحة.</p>
    <input class="ref-link" readonly value="${esc(refLink)}" style="font:inherit;width:100%;padding:10px;border:1px solid #d8d2f7;border-radius:11px;margin:0 0 8px;direction:ltr;text-align:left;font-size:12px">
    <button type="button" class="ref-copy" style="font:inherit;font-weight:800;padding:10px;border-radius:11px;border:0;background:#2b1055;color:#fff;width:100%;cursor:pointer;margin-bottom:8px">انسخ اللينك</button>
    <div class="ref-stats" style="font-size:13px;line-height:1.8;color:#5a4a72">…</div></div>`;
  h += `<div style="${card}"><h3 style="margin:0 0 8px;font-size:15px">طلباتي</h3><div class="cash-log"><p style="margin:0;font-size:13px;color:#5a4a72">${esc(t('loading'))}</p></div></div>`;
  if (isAdmin) h += `<button type="button" class="cash-admin" style="font:inherit;font-weight:800;padding:12px;border-radius:12px;border:0;background:#2b1055;color:#fff;width:100%;cursor:pointer;margin-bottom:12px">لوحة الطلبات (للمالك)</button>`;
  node.innerHTML = h;
  const go = node.querySelector('.cash-go'); if (go && can) go.onclick = () => requestCash(node);
  const rc = node.querySelector('.ref-copy');
  if (rc) rc.onclick = () => { const el = node.querySelector('.ref-link'); if (el) { el.select(); try { document.execCommand('copy'); toast(lang() === 'ar' ? 'اتنسخ' : 'Copied'); } catch (e) { /* ignore */ } } };
  (async () => {
    try {
      const rs = await get(ref(db, 'refs/' + user.uid));
      const all = rs.val() || {};
      const landed = Object.keys(all).filter(k => all[k] && all[k].played).length;
      const paid = profile.refCount || 0;
      const st = node.querySelector('.ref-stats');
      if (st) st.innerHTML = 'دعوات وصلت: <b>' + num(landed) + '</b> · محسوبة: <b>' + num(paid) + '</b> · نقطك من الدعوات: <b>' + num(paid * REF.bonus) + '</b>' + (paid >= REF.max ? ' · وصلت للحد الأقصى' : '');
    } catch (e) { /* ignore */ }
  })();
  const ab = node.querySelector('.cash-admin'); if (ab) ab.onclick = () => openPanel('reqs');
  try {
    const sn = await get(ref(db, 'cashrequests/' + user.uid));
    const rows = [];
    sn.forEach(r => { rows.push(Object.assign({ id: r.key }, r.val() || {})); });
    rows.sort((a, b) => (b.at || 0) - (a.at || 0));
    const log = node.querySelector('.cash-log');
    if (log) log.innerHTML = rows.length ? rows.map(r => { const s2 = cashStatus(r.status); return `<div style="display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #f0eaf9;font-size:13px"><div style="font-size:20px">${s2[0]}</div><div style="flex:1"><b>${num(r.pounds)} جنيه</b> · ${num(r.points)} نقطة<div style="font-size:11px;color:#5a4a72">${esc(fmtAt(r.at))} · ${esc(r.phone || '')}</div></div><div style="font-size:12px;font-weight:800;color:${s2[2]}">${s2[1]}</div></div>`; }).join('') : '<p style="margin:0;font-size:13px;color:#5a4a72">مفيش طلبات لسه</p>';
  } catch (e) { const log = node.querySelector('.cash-log'); if (log) log.innerHTML = `<p style="margin:0;font-size:13px;color:#b3263c">${esc(t('offline'))}</p>`; }
}
async function requestCash(node) {
  const errEl = node.querySelector('.cash-err');
  const fail = m => { if (errEl) errEl.textContent = m; };
  if (!user || !profile) { fail('سجّل بجوجل الأول'); return; }
  const amt = Math.floor(Number(node.querySelector('.cash-amt').value));
  const phone = node.querySelector('.cash-phone').value.replace(/\s+/g, '');
  const points = amt * CASH.perPound;
  if (!(amt >= CASH.minPounds)) { fail('أقل سحب ' + num(CASH.minPounds) + ' جنيه'); return; }
  if ((profile.coins || 0) < points) { fail('نقطك مش كفاية للمبلغ ده'); return; }
  if (!/^01[0-9]{9}$/.test(phone)) { fail('اكتب رقم محفظة مصري صحيح (11 رقم بيبدأ بـ 01)'); return; }
  try {
    const season = seasonOf();
    let played = false;
    for (const g of ['trivia', 'tower', 'zombie', 'runner', 'puzzle', 'words']) {
      const s = await get(ref(db, 'scores/' + g + '/' + season + '/' + user.uid));
      if (s.exists()) { played = true; break; }
    }
    if (!played) { fail('لازم تلعب جولة واحدة على الأقل الأسبوع ده قبل ما تطلب سحب'); return; }
  } catch (e) { fail('مقدرناش نتأكد من نتايجك، حاول تاني'); return; }
  if (!window.confirm('تأكيد طلب سحب ' + amt + ' جنيه؟ هيتخصم ' + points + ' نقطة، والتحويل يدوي في خلال أيام.')) return;
  fail('');
  const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const req = { nick: profile.nick, points: points, pounds: amt, phone: phone, status: 'pending', at: Date.now(), uid: user.uid };
  try {
    await update(ref(db), { ['cashrequests/' + user.uid + '/' + id]: req, ['players/' + user.uid + '/coins']: (profile.coins || 0) - points });
    profile.coins = (profile.coins || 0) - points;
    try { await set(ref(db, 'ledger/' + user.uid + '/' + id), { kind: 'cashout', coins: -points, pounds: amt, at: Date.now() }); } catch (e) { /* best effort */ }
    paintBar();
    toast('الطلب اتسجل — هيتراجع ويتحوّل يدوي');
    paintCash(node);
  } catch (e) { fail('مقدرناش نسجل الطلب، حاول تاني'); }
}

/* ---------- terms ---------- */
function termsAr() {
  return [
  'اللعب مجاني بالكامل، ومفيش أي دفع من اللاعب في أي مرحلة.',
  'اللعبة لعبة مهارة: النتيجة بتحددها إجاباتك وقراراتك، ومفيش قرعة ولا سحب عشوائي في تحديد الفائزين.',
  'جايزة الأسبوع لأول تلاتة: ' + L(PRIZE) + '.',
  'الأسبوع بيبدأ السبت 12 بالليل بتوقيت القاهرة.',
  'الاشتراك للأعمار 18 سنة أو أكتر.',
  'الليدربورد بتعرض الاسم المستعار اللي اختاره اللاعب بس، مش الاسم الحقيقي.',
  'النقط بتتصرف في المتجر، أو بتتحوّل لفلوس: ألف نقطة = جنيه واحد، وأقل سحب ٥٠ جنيه (٥٠ ألف نقطة).',
  'السحب بيتراجع يدوي من صاحب اللعبة وبيتحوّل لمحفظتك في خلال أيام، مش فوري. الطلب بيخصم النقط وقت تسجيله، ولو اترفض بترجع.',
  'الطلبات اللي فيها غش أو تلاعب في النقط بتترفض وممكن يتقفل الحساب.',
  'رقم الموبايل بيتاخد من الفايز بموافقته وقت الصرف بس، وبيتحذف بعد إتمام التحويل.',
  'أي محاولة غش أو تلاعب في النتايج بتلغي أهلية اللاعب للجايزة.'
  ];
}
function termsEn() {
  return [
  'Playing is completely free. There is no payment from players at any point.',
  'This is a game of skill: your score comes from your own answers and decisions. Winners are not drawn at random.',
  'Weekly prize for the top three: ' + L(PRIZE) + '.',
  'The week starts Saturday at midnight, Cairo time.',
  'Players must be 18 or older.',
  'The leaderboard shows only the nickname a player chooses, never a real name.',
  'Points can be spent in the shop or cashed out: 1,000 points = 1 EGP, minimum withdrawal 50 EGP (50,000 points).',
  'Withdrawals are reviewed and paid manually by the owner within a few days, not instantly. A request deducts the points when it is filed, and they are returned if it is rejected.',
  'Requests involving cheating or point tampering are rejected and the account may be closed.',
  'A mobile number is collected from a winner only with their consent at payout time, and is deleted once the transfer is complete.',
  'Cheating or tampering with scores cancels a player\'s eligibility for prizes.'
  ];
}
function paintTerms() {
  const list = lang() === 'ar' ? termsAr() : termsEn();
  bodyEl.innerHTML = '<h3 style="margin:2px 0 10px;font-size:16px">' + (lang() === 'ar' ? 'شروط اللعب والجوايز' : 'Game and prize terms') + '</h3>'
    + '<ol style="margin:0;padding-inline-start:20px;font-size:14px;line-height:1.9">'
    + list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>';
}

/* ---------- account ---------- */
function paintMe() {
  if (!user) {
    bodyEl.innerHTML = `<p class="note">${esc(t('signinFirst'))}</p><button class="btn gsi2" type="button">${esc(t('signin'))}</button><p class="note">${esc(t('retryHint'))}</p>`;
    bodyEl.querySelector('.gsi2').onclick = doSignIn; return;
  }
  if (!profile) {
    bodyEl.innerHTML = `<h3 style="margin:4px 0 6px;font-size:16px">${esc(t('pickName'))}</h3>
      <p class="note" style="text-align:start">${esc(t('pickNameHint'))}</p>
      <input class="txt" maxlength="16" value="${esc(state.nick)}" aria-label="nickname">
      ${state.err ? `<p class="err">${esc(state.err)}</p>` : ''}
      <button class="btn saveNick" type="button">${esc(t('save'))}</button>`;
    const inp = bodyEl.querySelector('input');
    inp.oninput = () => { state.nick = inp.value; };
    bodyEl.querySelector('.saveNick').onclick = () => saveNick(state.nick);
    return;
  }
  const inv = profile.inv || {}, owned = profile.owned || {};
  const best = profile.best || {};
  const invList = Object.keys(inv).filter(k => inv[k] > 0).map(k => {
    const it = SHOP.find(s => s.id === k);
    return `<div class="item"><div class="ic">${it ? it.icon || '⚡' : '⚡'}</div><div class="nm">${esc(it ? L(it) : k)} ×${num(inv[k])}</div></div>`;
  }).join('');
  bodyEl.innerHTML = `<div class="row"><div class="rk">👤</div><div class="who2"><div class="nick"${profile.color ? ` style="color:${esc(profile.color)}"` : ''}>${esc(profile.nick)}${profile.title ? `<span class="badge">${esc(profile.title)}</span>` : ''}</div>
      <div class="sub">${esc(t('since'))} ${esc(fmtAt(profile.createdAt || Date.now()))}</div></div></div>
    <p class="note">${ART.coin} ${esc(t('coins'))}: <b>${num(profile ? profile.coins : 0)}</b></p>
    <p class="note">${esc(t('best'))}: ${esc(L(GAME_NAME.trivia))} ${num(best.trivia || 0)} · ${esc(L(GAME_NAME.tower))} ${num(best.tower || 0)} · ${esc(L(GAME_NAME.zombie))} ${num(best.zombie || 0)}</p>
    ${invList ? `<h3 style="margin:12px 0 8px;font-size:15px">${esc(t('inv'))}</h3>${invList}` : ''}
    <h3 style="margin:14px 0 6px;font-size:15px">${esc(t('renameTitle'))}</h3>
    <p class="note" style="text-align:start">${esc(t('pickNameHint'))}</p>
    <input class="txt rename" maxlength="16" value="${esc(profile.nick)}" aria-label="nickname">
    ${state.err ? `<p class="err">${esc(state.err)}</p>` : ''}
    <button class="btn ghost ren" type="button">${esc(t('save'))}</button>
    <button class="btn ghost out" type="button">${esc(t('signout'))}</button>`;
  bodyEl.querySelector('.out').onclick = doSignOut;
  const ri = bodyEl.querySelector('.rename');
  if (ri) { ri.oninput = () => { state.nick = ri.value; }; }
  const rb = bodyEl.querySelector('.ren');
  if (rb) rb.onclick = () => changeNick(bodyEl.querySelector('.rename').value);
}

/* ---------- auth + profile ---------- */
const NICK_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,15}$/u;
let pending = null;

async function doSignIn() {
  if (!auth) { toast(t('offline')); return; }
  const prov = new GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, prov);
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment' || e.code === 'auth/cancelled-popup-request') {
      try { await signInWithRedirect(auth, prov); } catch (e2) { toast(String(e2.code || e2.message)); }
    } else if (e.code !== 'auth/popup-closed-by-user') {
      toast(String(e.code || e.message));
    }
  }
}
async function doSignOut() {
  try { await signOut(auth); } catch (e) { /* ignore */ }
  profile = null; paintBar(); paintBody();
}
async function loadProfile() {
  if (!user) { profile = null; return; }
  try {
    const snap = await get(ref(db, 'players/' + user.uid));
    profile = snap.exists() ? snap.val() : null;
    if (profile) { profile.coins = profile.coins || 0; profile.owned = profile.owned || {}; profile.inv = profile.inv || {}; if (profile.theme) applyTheme(profile.theme); }
  } catch (e) { profile = null; }
  paintBar();
}
async function saveNick(raw) {
  const nick = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!NICK_RE.test(nick)) { state.err = t('badName'); paintMe(); return; }
  const lower = nick.toLowerCase();
  try {
    const snap = await get(ref(db, 'nicks/' + lower));
    if (snap.exists() && snap.val() !== user.uid) { state.err = t('taken'); paintMe(); return; }
    if (!snap.exists()) await set(ref(db, 'nicks/' + lower), user.uid);
    const refUid = new URLSearchParams(location.search).get('ref');
    const data = { nick: nick, nickLower: lower, createdAt: Date.now(), coins: 0, owned: {}, inv: {}, best: {} };
    if (refUid && refUid !== user.uid) data.refBy = refUid;
    await set(ref(db, 'players/' + user.uid), data);
    if (data.refBy) { try { await set(ref(db, 'refs/' + data.refBy + '/' + user.uid), { at: Date.now() }); } catch (e) { /* ignore */ } }
    profile = data; state.err = ''; state.nick = nick;
    paintBar(); paintBody();
    if (pending) { const p = pending; pending = null; submit(p.game, p.data); }
  } catch (e) { state.err = String(e.code || e.message); paintMe(); }
}

async function changeNick(raw) {
  const nick = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!profile) return;
  if (!NICK_RE.test(nick)) { state.err = t('badName'); paintMe(); return; }
  const lower = nick.toLowerCase();
  if (lower === (profile.nickLower || '')) { state.err = ''; paintMe(); return; }
  try {
    const snap = await get(ref(db, 'nicks/' + lower));
    if (snap.exists() && snap.val() !== user.uid) { state.err = t('taken'); paintMe(); return; }
    const old = profile.nickLower;
    if (!snap.exists()) await set(ref(db, 'nicks/' + lower), user.uid);
    if (old) { try { await set(ref(db, 'nicks/' + old), null); } catch (e) { /* keep */ } }
    const season = seasonOf();
    const ops = { ['players/' + user.uid + '/nick']: nick, ['players/' + user.uid + '/nickLower']: lower };
    ops['scores/trivia/' + season + '/' + user.uid + '/nick'] = nick;
    ops['scores/tower/' + season + '/' + user.uid + '/nick'] = nick;
    await update(ref(db), ops);
    profile.nick = nick; profile.nickLower = lower; state.err = '';
    paintBar(); paintBody();
  } catch (e) { state.err = String(e.code || e.message); paintMe(); }
}

/* ---------- scores, wallet ---------- */
async function submit(game, data) {
  if (game === 'tower') {
    // score stays on the 8-wave scale (rules cap 820) while cleared/waves keep the real numbers for display
    const tc = Math.max(0, Number(data.cleared) || 0), tw = Math.max(1, Number(data.waves) || 8);
    data = Object.assign({}, data, { score: Math.round(tc / tw * 8) * 100 + Math.max(0, Number(data.lives) || 0) });
  }
  if (game === 'zombie') data = Object.assign({}, data, { score: Math.min(EARN.zombie.maxScore, Math.max(0, Number(data.score) || 0)), cleared: Math.max(0, (Number(data.wave) || 1) - 1) });
  const payload = {
    score: Math.max(0, Math.round(Number(data.score) || 0)),
    max: Math.max(0, Math.round(Number(data.max) || 0)),
    cleared: data.cleared === undefined || data.cleared === null ? null : Math.max(0, Math.round(Number(data.cleared) || 0)),
    waves: data.waves === undefined || data.waves === null ? null : Math.round(Number(data.waves) || 0),
    lives: data.lives === undefined || data.lives === null ? null : Math.max(0, Math.round(Number(data.lives) || 0))
  };
  if (!user || !profile) { pending = { game: game, data: data }; toast(t('signinFirst')); openPanel(user ? 'me' : 'me'); return; }
  const season = seasonOf();
  const vipMul = isVip() ? VIP.multiplier : 1;
  const d0 = dayStart();
  const todayN = todayEarned();
  let earned;
  if (game === 'zombie') {
    earned = Math.min(800, Math.round((payload.score * EARN.zombie.perPoint + ((payload.cleared || 0) >= EARN.zombie.clearWaves ? EARN.zombie.bonus : 0)) * vipMul));
  } else if (game === 'tower') {
    earned = Math.round((payload.cleared || 0) / (payload.waves || 8) * 8) * EARN.tower.perWave + (payload.lives || 0) * EARN.tower.perLife + (payload.cleared >= (payload.waves || 8) ? EARN.tower.winBonus : 0);
  } else if (game === 'runner') {
    earned = Math.min(EARN.runner.max, Math.round(payload.score * EARN.runner.perMeter * vipMul));
  } else if (game === 'puzzle' || game === 'words') {
    earned = Math.min(EARN[game].max, Math.round(payload.score * EARN[game].perScore * vipMul));
  } else {
    earned = (payload.score * EARN.trivia.perCorrect + (payload.score >= EARN.trivia.bonusAt ? EARN.trivia.bonus : 0)) * vipMul;
  }
  try {
    const sref = ref(db, 'scores/' + game + '/' + season + '/' + user.uid);
    const snap = await get(sref);
    const prev = snap.exists() ? (snap.val().score || 0) : -1;
    const entry = { nick: profile.nick, score: payload.score, max: payload.max, at: Date.now() };
    if (payload.cleared !== null) { entry.cleared = payload.cleared; entry.waves = payload.waves; entry.lives = payload.lives; }
    if (profile.title) entry.title = profile.title;
    if (profile.color) entry.color = profile.color;
    if (profile.frame) entry.frame = profile.frame;
    if (isVip()) entry.badge = 'VIP';
    const bestBefore = (profile.best && profile.best[game]) || 0;
    const ops = {};
    if (payload.score > prev) ops['scores/' + game + '/' + season + '/' + user.uid] = entry;
    const award = Math.max(0, Math.min(earned, DAILY.cap - todayN));
    ops['players/' + user.uid + '/coins'] = (profile.coins || 0) + award;
    ops['players/' + user.uid + '/earned'] = { d: d0, n: todayN + award };
    ops['players/' + user.uid + '/best/' + game] = Math.max(bestBefore, payload.score);
    ops['players/' + user.uid + '/lastPlayed'] = Date.now();
    const xpNext = (profile.xp || 0) + 10;
    ops['players/' + user.uid + '/xp'] = xpNext;
    await update(ref(db), ops);
    // audit log is best-effort: a rules hiccup here must never block earning
    try {
      const lid = 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await set(ref(db, 'ledger/' + user.uid + '/' + lid), { kind: 'score', game: game, season: season, score: payload.score, coins: earned, at: Date.now() });
    } catch (e) { /* ignore */ }
    profile.coins = (profile.coins || 0) + award;
    profile.earned = { d: d0, n: todayN + award };
    profile.best = Object.assign({}, profile.best, {});
    profile.best[game] = Math.max(bestBefore, payload.score);
    profile.xp = xpNext;
    paintBar();
    if (award < earned) toast(lang() === 'ar' ? 'وصلت لحد النقط النهاردة (' + num(DAILY.cap) + ') — كمّل بكرة' : 'Daily points limit reached (' + num(DAILY.cap) + ') — back tomorrow');
    else toast(t('saved') + (award ? ' · +' + num(award) + ' 🪙' : ''));
    if (profile.refBy) { try { await set(ref(db, 'refs/' + profile.refBy + '/' + user.uid + '/played'), true); } catch (e) { /* already set */ } }
    claimRefs();
  } catch (e) { toast(t('offline')); }
}

/* ---------- shop actions ---------- */
async function buyItem(id) {
  const it = SHOP.find(s => s.id === id);
  if (!it || !profile || !user) return;
  if ((profile.coins || 0) < it.price) { toast(t('notEnough')); return; }
  const ops = {};
  ops['players/' + user.uid + '/coins'] = (profile.coins || 0) - it.price;
  if (it.kind === 'power') {
    const n = ((profile.inv || {})[id] || 0) + 1;
    ops['players/' + user.uid + '/inv/' + id] = n;
    profile.inv = Object.assign({}, profile.inv, { [id]: n });
  } else {
    ops['players/' + user.uid + '/owned/' + id] = true;
    profile.owned = Object.assign({}, profile.owned, { [id]: true });
  }
  try { await update(ref(db), ops); profile.coins -= it.price; paintBar(); paintShop(); }
  catch (e) { toast(t('offline')); }
}
function applyTheme(id) {
  const th = THEMES.find(x => x.id === id);
  if (!th) return;
  const root = document.documentElement.style;
  Object.keys(th.vars).forEach(k => root.setProperty(k, th.vars[k]));
  /* the pages use --deep / --line / --paper, so map the theme onto those too */
  if (th.vars['--purple-deep']) root.setProperty('--deep', th.vars['--purple-deep']);
  if (th.vars['--purple-line']) root.setProperty('--line', th.vars['--purple-line']);
  if (th.vars['--purple-soft']) root.setProperty('--paper', th.vars['--purple-soft']);
  document.documentElement.dataset.mmTheme = th.id;
}
async function equipItem(id) {
  const it = SHOP.find(s => s.id === id);
  if (!it || !profile || !user) return;
  const ops = {};
  if (it.kind === 'title') { ops['players/' + user.uid + '/title'] = L(it); profile.title = L(it); }
  if (it.kind === 'color') { ops['players/' + user.uid + '/color'] = it.value; profile.color = it.value; }
  if (it.kind === 'frame') { ops['players/' + user.uid + '/frame'] = it.value; profile.frame = it.value; }
  if (it.kind === 'theme') { ops['players/' + user.uid + '/theme'] = it.id; profile.theme = it.id; applyTheme(it.id); }
  if (!Object.keys(ops).length) return;
  /* the equip itself: this must land, so it is written on its own. A failure here is
     logged, never surfaced as a leaderboard message. */
  const before = { title: profile.title, color: profile.color, frame: profile.frame, theme: profile.theme };
  try { await update(ref(db), ops); }
  catch (e) {
    console.warn('[mm] equip write failed', e && e.message);
    profile.title = before.title; profile.color = before.color; profile.frame = before.frame; profile.theme = before.theme;
    paintBody();
    return;
  }
  paintBody();
  /* leaderboard rows only accept a write when this week's row already exists, so this
     mirror is best-effort and never blocks the equip */
  if (profile.nick) {
    try {
      const season = seasonOf(), mirror = {};
      GAMES.forEach(g => {
        mirror['scores/' + g + '/' + season + '/' + user.uid + '/title'] = profile.title || null;
        mirror['scores/' + g + '/' + season + '/' + user.uid + '/color'] = profile.color || null;
        mirror['scores/' + g + '/' + season + '/' + user.uid + '/frame'] = profile.frame || null;
      });
      await update(ref(db), mirror);
    } catch (e2) { console.warn('[mm] leaderboard mirror skipped', e2 && e2.message); }
  }
  window.dispatchEvent(new CustomEvent('mm:equip', { detail: { profile: profile } }));
}
async function usePower(id) {
  if (!profile || !user || !(profile.inv && profile.inv[id] > 0)) { toast(t('powerNone')); return false; }
  const n = profile.inv[id] - 1;
  profile.inv = Object.assign({}, profile.inv, { [id]: n });
  try { await update(ref(db), { ['players/' + user.uid + '/inv/' + id]: n }); } catch (e) { /* keep local */ }
  return true;
}

/* ---------- referrals ---------- */
/* Both sides are credited here, by the account that receives the points, through the same daily
   counter as playing, so a referral can never deliver more than one day's room. */
async function claimRefs() {
  if (!user || !profile) return;
  const uid = user.uid;
  const d0 = dayStart();
  let today = todayEarned();
  let coins = profile.coins || 0;
  let count = profile.refCount || 0;
  let gained = 0;
  const ops = {};
  const addExact = pts => {
    if (DAILY.cap - today < pts) return false;
    today += pts; coins += pts; gained += pts; return true;
  };
  if (profile.refBy) {
    try {
      const s = await get(ref(db, 'refs/' + profile.refBy + '/' + uid));
      const v = s.val() || {};
      if (v.played && !v.got && addExact(REF.bonus)) ops['refs/' + profile.refBy + '/' + uid + '/got'] = true;
    } catch (e) { /* ignore */ }
  }
  try {
    const snap = await get(ref(db, 'refs/' + uid));
    const all = snap.val() || {};
    for (const k of Object.keys(all)) {
      if (count >= REF.max) break;
      const v = all[k] || {};
      if (!v.played || v.credited) continue;
      if (!addExact(REF.bonus)) break;
      ops['refs/' + uid + '/' + k + '/credited'] = true;
      count += 1;
    }
  } catch (e) { /* ignore */ }
  if (!gained) return;
  if (count !== (profile.refCount || 0)) ops['players/' + uid + '/refCount'] = count;
  ops['players/' + uid + '/coins'] = coins;
  ops['players/' + uid + '/earned'] = { d: d0, n: today };
  try {
    await update(ref(db), ops);
    profile.coins = coins;
    profile.refCount = count;
    profile.earned = { d: d0, n: today };
    paintBar();
    if (state.tab === 'shop') paintShop();
    toast('+' + num(gained) + ' 🪙 ' + (lang() === 'ar' ? 'من الدعوات' : 'from invites'));
  } catch (e) { /* ignore */ }
}

/* ---------- boot ---------- */
try {
  app = initializeApp(CFG); auth = getAuth(app); db = getDatabase(app);
  getRedirectResult(auth).catch(e => { toast(String(e.code || e.message)); });
  onAuthStateChanged(auth, async u => {
    user = u || null;
    await loadProfile();
    await loadAdmin();
    if (profile) claimRefs();
    document.documentElement.dataset.mmReady = '1';
    window.__mmPerks = vipPerks();
    window.__mmProfile = profile;
    window.dispatchEvent(new CustomEvent('mm:ready', { detail: { uid: user && user.uid, profile: profile, perks: vipPerks(), vip: isVip() } }));
    if (user && !profile) { state.tab = 'me'; openPanel('me'); }
    else { paintBar(); if (veil.classList.contains('on')) paintBody(); }
  });
  subscribe();
} catch (e) { state.err = t('offline'); paintBar(); }
paintBar();
if (!user) paintBar();
new MutationObserver(() => { paintBar(); if (veil.classList.contains('on')) { paintTabs(); paintBody(); } })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

window.Malomaa = {
  submit: submit,
  fs: {
    get: p => get(ref(db, p)),
    set: (p, v) => set(ref(db, p), v),
    update: o => update(ref(db), o)
  },
  signIn: doSignIn,
  uid: () => (user ? user.uid : null),
  profile: () => profile,
  refresh: () => loadProfile(),
  onReady: cb => { if (document.documentElement.dataset.mmReady) cb({ uid: user && user.uid, profile: profile }); else window.addEventListener('mm:ready', e => cb(e.detail), { once: true }); },
  usePower: usePower,
  inv: id => (profile && profile.inv && profile.inv[id]) || 0,
  coins: () => (profile && profile.coins) || 0,
  open: openPanel,
  renderShopInto: (node) => { paintTarget = node; state.tab = 'shop'; paintShop(); },
  renderCashInto: (node) => { paintCash(node); },
  debug: () => ({ uid: auth && auth.currentUser ? auth.currentUser.uid : null, email: auth && auth.currentUser ? auth.currentUser.email : null, profile: profile ? profile.nick : null }),
  season: () => seasonOf(),
  vip: () => isVip(),
  vipForever: () => isVipForever(),
  perks: () => vipPerks()
};

