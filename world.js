/* ===== Malomaa Games — player world: character, house, farm ===== */
import './lb.js';

/* ---------- all numbers here ---------- */
const W = {
  chars: [
    { id: 'farmer', emoji: '🧑‍🌾', ar: 'الفلاح' },
    { id: 'wizard', emoji: '🧙', ar: 'الساحر' },
    { id: 'archer', emoji: '🏹', ar: 'الرامي' },
    { id: 'camel', emoji: '🐪', ar: 'الجمل' },
    { id: 'eagle', emoji: '🦅', ar: 'الصقر' },
    { id: 'cat', emoji: '🐈', ar: 'القط' }
  ],
  levels: [0, 100, 250, 500, 900, 1400, 2000, 2800, 3800, 5000],
  houses: [
    { stage: 0, ar: 'خيمة', emoji: '⛺', cost: 0 },
    { stage: 1, ar: 'غرفة', emoji: '🛖', cost: 400 },
    { stage: 2, ar: 'بيت', emoji: '🏠', cost: 900 },
    { stage: 3, ar: 'بيت دورين', emoji: '🏡', cost: 1600 },
    { stage: 4, ar: 'قصر', emoji: '🏰', cost: 2600 }
  ],
  rooms: {
    living: { ar: 'صالة', color: '#d7f0cf', stage: 0 },
    bath: { ar: 'حمام', color: '#cfe6f7', stage: 1 },
    kitchen: { ar: 'مطبخ', color: '#fbe7a8', stage: 2 },
    laundry: { ar: 'غسيل', color: '#e6dcf7', stage: 3 },
    bed: { ar: 'أوضة نوم', color: '#fbd6d0', stage: 3 }
  },
  decor: [
    { id: 'mat', room: 'living', stage: 0, ar: 'سجادة', cost: 150, emoji: '🧶', x: 34, y: 72, size: 22 },
    { id: 'lamp', room: 'living', stage: 0, ar: 'لمبة', cost: 200, emoji: '💡', x: 72, y: 16, size: 18 },
    { id: 'sofa', room: 'living', stage: 0, ar: 'كنبة', cost: 350, emoji: '🛋️', x: 30, y: 56, size: 24 },
    { id: 'tv', room: 'living', stage: 0, ar: 'تليفزيون', cost: 450, emoji: '📺', x: 64, y: 46, size: 20 },
    { id: 'table', room: 'living', stage: 0, ar: 'طاولة', cost: 300, emoji: '🪵', x: 52, y: 74, size: 18 },
    { id: 'chair', room: 'living', stage: 0, ar: 'كرسي', cost: 300, emoji: '🪑', x: 16, y: 70, size: 18 },
    { id: 'plant', room: 'living', stage: 0, ar: 'نبتة', cost: 350, emoji: '🪴', x: 86, y: 70, size: 18 },
    { id: 'clock', room: 'living', stage: 1, ar: 'ساعة', cost: 500, emoji: '🕰️', x: 14, y: 18, size: 16 },
    { id: 'painting', room: 'living', stage: 1, ar: 'لوحة', cost: 550, emoji: '🖼️', x: 48, y: 16, size: 16 },
    { id: 'tub', room: 'bath', stage: 1, ar: 'بانيو', cost: 400, emoji: '🛁', x: 32, y: 60, size: 22 },
    { id: 'basin', room: 'bath', stage: 1, ar: 'حوض', cost: 250, emoji: '🚿', x: 72, y: 40, size: 18 },
    { id: 'stove', room: 'kitchen', stage: 2, ar: 'بوتاجاز', cost: 450, emoji: '🍳', x: 24, y: 60, size: 22 },
    { id: 'sink', room: 'kitchen', stage: 2, ar: 'حوض مطبخ', cost: 300, emoji: '🚰', x: 50, y: 44, size: 18 },
    { id: 'fridge', room: 'kitchen', stage: 2, ar: 'تلاجة', cost: 700, emoji: '🧊', x: 80, y: 52, size: 22 },
    { id: 'bed', room: 'bed', stage: 3, ar: 'سرير', cost: 650, emoji: '🛏️', x: 34, y: 58, size: 24 },
    { id: 'wardrobe', room: 'bed', stage: 3, ar: 'دولاب', cost: 550, emoji: '🚪', x: 76, y: 50, size: 22 },
    { id: 'washer', room: 'laundry', stage: 3, ar: 'غسالة', cost: 600, emoji: '🧺', x: 32, y: 58, size: 20 },
    { id: 'dryer', room: 'laundry', stage: 3, ar: 'مجفف', cost: 600, emoji: '🌀', x: 66, y: 58, size: 20 },
    { id: 'pool', room: 'yard', stage: 4, ar: 'حمام سباحة', cost: 900, emoji: '🏊', x: 4, y: 4, size: 20 },
    { id: 'fountain', room: 'yard', stage: 4, ar: 'نافورة', cost: 800, emoji: '⛲', x: 4, y: 4, size: 20 }
  ],
  seeds: [
    { id: 'fast', ar: 'بذرة سريعة', cost: 40, sell: 60, minutes: 5, emoji: '🌱' },
    { id: 'mid', ar: 'بذرة وسط', cost: 100, sell: 160, minutes: 60, emoji: '🌿' },
    { id: 'slow', ar: 'بذرة غالية', cost: 250, sell: 420, minutes: 180, emoji: '🌾' }
  ],
  outfits: [
    { id: 'plain', ar: 'هدوم عادية', cost: 0, emoji: '👕' },
    { id: 'galabeya', ar: 'جلباب', cost: 200, emoji: '🥼' },
    { id: 'suit', ar: 'بدلة', cost: 500, emoji: '🤵' },
    { id: 'armor', ar: 'درع', cost: 800, emoji: '🛡️' },
    { id: 'royal', ar: 'هدوم ملكية', cost: 1200, emoji: '👑' }
  ],
  xpPerPoint: 0.1
};

const el = id => document.getElementById(id);
const app = document.getElementById('world-app') || el('app');
let uid = null, coins = 0, world = null, timer = null;

function toast(t) { const m = el('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => m.classList.remove('on'), 2600); }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => new Intl.NumberFormat('ar-EG').format(Math.round(n || 0));
const levelOf = xp => { let l = 1; W.levels.forEach((th, i) => { if (xp >= th) l = i + 1; }); return l; };
const nextXp = xp => W.levels.find(th => th > xp) || null;

function blankWorld() { return { char: 'farmer', outfit: 'plain', house: 0, decor: {}, plots: { p0: null, p1: null, p2: null, p3: null } }; }

async function load() {
  const fs = window.Malomaa.fs;
  const [w, p] = await Promise.all([fs.get('players/' + uid + '/world'), fs.get('players/' + uid)]);
  world = (w.exists() ? w.val() : null) || blankWorld();
  world.plots = world.plots || {};
  const prof = p.exists() ? p.val() : {};
  coins = prof.coins || 0;
  world.xp = prof.xp || 0;
  const c = el('coins'); if (c) c.textContent = '🪙 ' + num(coins) + ' نقطة';
}

async function save(paths, xpAdd) {
  const fs = window.Malomaa.fs;
  const ops = Object.assign({}, paths);
  // the world node must always carry 'char' (security rules), so include it on every write
  ops['players/' + uid + '/world/char'] = world.char || 'farmer';
  if (xpAdd) ops['players/' + uid + '/xp'] = (world.xp || 0) + xpAdd;
  try {
    await fs.update(ops);
  } catch (e) {
    toast('مش قادر أحفظ — جرّب تاني');
    return;
  }
  await load();
  render();
}


/* ---------- visual scene: drawn cutaway house (SVG only) ---------- */
const FURN = {
  stove: `<rect x="-11" y="-9" width="22" height="18" rx="2" fill="#cfd8dc" stroke="#4a3527" stroke-width="2"/><circle cx="-5" cy="-4" r="2.6" fill="#4a3527"/><circle cx="3" cy="-4" r="2.6" fill="#4a3527"/><rect x="-7" y="1" width="14" height="6" rx="1" fill="#8d9aa5" stroke="#4a3527" stroke-width="1.5"/>`,
  fridge: `<rect x="-9" y="-13" width="18" height="26" rx="2" fill="#e3f2fd" stroke="#4a3527" stroke-width="2"/><line x1="-9" y1="-3" x2="9" y2="-3" stroke="#4a3527" stroke-width="1.5"/><line x1="5" y1="-9" x2="5" y2="-5" stroke="#4a3527" stroke-width="2"/><line x1="5" y1="0" x2="5" y2="4" stroke="#4a3527" stroke-width="2"/>`,
  sink: `<rect x="-11" y="-3" width="22" height="8" rx="2" fill="#d7ccc8" stroke="#4a3527" stroke-width="2"/><ellipse cx="0" cy="-1" rx="6" ry="3" fill="#b3e5fc" stroke="#4a3527" stroke-width="1.5"/><path d="M0 -4 L0 -9 Q4 -9 4 -6" fill="none" stroke="#4a3527" stroke-width="1.8"/>`,
  tub: `<rect x="-13" y="-6" width="26" height="13" rx="5" fill="#e1f5fe" stroke="#4a3527" stroke-width="2"/><line x1="-9" y1="7" x2="-9" y2="10" stroke="#4a3527" stroke-width="2"/><line x1="9" y1="7" x2="9" y2="10" stroke="#4a3527" stroke-width="2"/><circle cx="-6" cy="-2" r="1.6" fill="#81d4fa"/>`,
  basin: `<rect x="-8" y="-6" width="16" height="6" rx="2" fill="#e1f5fe" stroke="#4a3527" stroke-width="2"/><ellipse cx="0" cy="-4" rx="4" ry="2" fill="#b3e5fc" stroke="#4a3527" stroke-width="1.4"/><path d="M0 -7 L0 -12 Q3 -12 3 -9" fill="none" stroke="#4a3527" stroke-width="1.6"/><rect x="-3" y="0" width="6" height="6" fill="#d7ccc8" stroke="#4a3527" stroke-width="1.4"/>`,
  bed: `<rect x="-14" y="-4" width="28" height="12" rx="2" fill="#f8bbd0" stroke="#4a3527" stroke-width="2"/><rect x="-13" y="-8" width="9" height="6" rx="2" fill="#fff" stroke="#4a3527" stroke-width="1.6"/><rect x="-3" y="-4" width="16" height="9" fill="#ef9a9a" stroke="#4a3527" stroke-width="1.6"/><line x1="-14" y1="8" x2="-14" y2="11" stroke="#4a3527" stroke-width="2"/><line x1="14" y1="8" x2="14" y2="11" stroke="#4a3527" stroke-width="2"/>`,
  wardrobe: `<rect x="-10" y="-14" width="20" height="28" rx="2" fill="#d7a06a" stroke="#4a3527" stroke-width="2"/><line x1="0" y1="-14" x2="0" y2="14" stroke="#4a3527" stroke-width="1.6"/><circle cx="-3" cy="0" r="1.3" fill="#4a3527"/><circle cx="3" cy="0" r="1.3" fill="#4a3527"/>`,
  sofa: `<rect x="-15" y="-6" width="30" height="12" rx="3" fill="#81c784" stroke="#4a3527" stroke-width="2"/><rect x="-15" y="-12" width="30" height="7" rx="3" fill="#a5d6a7" stroke="#4a3527" stroke-width="2"/><rect x="-18" y="-8" width="5" height="12" rx="2" fill="#66bb6a" stroke="#4a3527" stroke-width="2"/><rect x="13" y="-8" width="5" height="12" rx="2" fill="#66bb6a" stroke="#4a3527" stroke-width="2"/>`,
  tv: `<rect x="-12" y="-9" width="24" height="15" rx="2" fill="#37474f" stroke="#4a3527" stroke-width="2"/><rect x="-9" y="-6" width="18" height="9" fill="#90caf9"/><rect x="-4" y="6" width="8" height="3" fill="#4a3527"/><line x1="-10" y1="10" x2="10" y2="10" stroke="#4a3527" stroke-width="2"/>`,
  lamp: `<line x1="0" y1="-14" x2="0" y2="-6" stroke="#4a3527" stroke-width="2"/><path d="M-7 -6 L7 -6 L4 2 L-4 2 Z" fill="#ffd54f" stroke="#4a3527" stroke-width="2"/><circle cx="0" cy="4" r="3" fill="#fff59d" opacity=".9"/>`,
  mat: `<ellipse cx="0" cy="0" rx="16" ry="8" fill="#ef9a9a" stroke="#4a3527" stroke-width="2"/><ellipse cx="0" cy="0" rx="9" ry="4" fill="none" stroke="#b71c1c" stroke-width="1.4"/>`,
  table: `<rect x="-12" y="-5" width="24" height="4" rx="1" fill="#c8a06a" stroke="#4a3527" stroke-width="2"/><line x1="-9" y1="-1" x2="-9" y2="6" stroke="#4a3527" stroke-width="2"/><line x1="9" y1="-1" x2="9" y2="6" stroke="#4a3527" stroke-width="2"/>`,
  chair: `<rect x="-7" y="-2" width="14" height="4" rx="1" fill="#c8a06a" stroke="#4a3527" stroke-width="2"/><path d="M-7 -2 L-7 -10 L7 -10 L7 -2" fill="none" stroke="#4a3527" stroke-width="2"/><line x1="-5" y1="2" x2="-5" y2="8" stroke="#4a3527" stroke-width="2"/><line x1="5" y1="2" x2="5" y2="8" stroke="#4a3527" stroke-width="2"/>`,
  plant: `<path d="M-6 2 L6 2 L4 10 L-4 10 Z" fill="#d7a06a" stroke="#4a3527" stroke-width="2"/><path d="M0 2 L0 -6" stroke="#2e7d32" stroke-width="2"/><path d="M0 -3 Q-8 -6 -6 -12 Q-1 -10 0 -5" fill="#66bb6a" stroke="#4a3527" stroke-width="1.4"/><path d="M0 -6 Q8 -9 6 -14 Q1 -12 0 -8" fill="#81c784" stroke="#4a3527" stroke-width="1.4"/>`,
  clock: `<circle cx="0" cy="0" r="7" fill="#fff" stroke="#4a3527" stroke-width="2"/><line x1="0" y1="0" x2="0" y2="-4" stroke="#4a3527" stroke-width="1.6"/><line x1="0" y1="0" x2="3" y2="1.5" stroke="#4a3527" stroke-width="1.6"/>`,
  painting: `<rect x="-9" y="-7" width="18" height="14" fill="#fff" stroke="#4a3527" stroke-width="2"/><path d="M-6 4 L-1 -3 L3 2 L6 -1 L6 4 Z" fill="#66bb6a"/><circle cx="4" cy="-3" r="2" fill="#ffd54f"/>`,
  washer: `<rect x="-9" y="-11" width="18" height="22" rx="2" fill="#e1f5fe" stroke="#4a3527" stroke-width="2"/><circle cx="0" cy="2" r="6" fill="#b3e5fc" stroke="#4a3527" stroke-width="1.8"/><circle cx="0" cy="2" r="3" fill="#81d4fa"/>`,
  dryer: `<rect x="-9" y="-11" width="18" height="22" rx="2" fill="#f3e5f5" stroke="#4a3527" stroke-width="2"/><circle cx="0" cy="2" r="6" fill="#e1bee7" stroke="#4a3527" stroke-width="1.8"/><path d="M-3 2 Q0 -2 3 2" fill="none" stroke="#6a1b9a" stroke-width="1.4"/>`
};

const OUTFIT_FILL = { plain: '#8fd3c7', galabeya: '#efe6cf', suit: '#2f3a4a', armor: '#9aa7b4', royal: '#ffd23f' };
const CHAR_STYLE = {
  farmer: { hat: 'straw' },
  wizard: { hat: 'cone', color: '#7e57c2' },
  archer: { hat: 'cap', color: '#66bb6a' },
  camel: { ears: 'camel', color: '#d7a06a' },
  eagle: { ears: 'eagle', color: '#ffffff' },
  cat: { ears: 'cat', color: '#cfd8dc' }
};
function charHeadSVG(id, cx, cy, r) {
  const st = CHAR_STYLE[id] || CHAR_STYLE.farmer;
  let extra = '';
  if (st.ears === 'camel') extra = `<ellipse cx="${cx - r * 0.8}" cy="${cy - r * 0.9}" rx="2.4" ry="3.4" fill="${st.color}" stroke="#4a3527" stroke-width="1.4"/><ellipse cx="${cx + r * 0.8}" cy="${cy - r * 0.9}" rx="2.4" ry="3.4" fill="${st.color}" stroke="#4a3527" stroke-width="1.4"/>`;
  if (st.ears === 'cat') extra = `<path d="M${cx - r * 0.9} ${cy - r * 0.6} L${cx - r * 0.5} ${cy - r * 1.5} L${cx - r * 0.1} ${cy - r * 0.8} Z" fill="${st.color}" stroke="#4a3527" stroke-width="1.4"/><path d="M${cx + r * 0.9} ${cy - r * 0.6} L${cx + r * 0.5} ${cy - r * 1.5} L${cx + r * 0.1} ${cy - r * 0.8} Z" fill="${st.color}" stroke="#4a3527" stroke-width="1.4"/>`;
  if (st.ears === 'eagle') extra = `<path d="M${cx - 2} ${cy + 1} L${cx + 5} ${cy + 2} L${cx - 2} ${cy + 4} Z" fill="#ffb300" stroke="#4a3527" stroke-width="1.2"/>`;
  if (st.hat === 'straw') extra = `<ellipse cx="${cx}" cy="${cy - r * 0.85}" rx="${r * 1.25}" ry="2.6" fill="#e0b872" stroke="#4a3527" stroke-width="1.5"/><path d="M${cx - r * 0.6} ${cy - r * 0.9} Q${cx} ${cy - r * 1.9} ${cx + r * 0.6} ${cy - r * 0.9} Z" fill="#e8c98d" stroke="#4a3527" stroke-width="1.5"/>`;
  if (st.hat === 'cone') extra = `<path d="M${cx - r} ${cy - r * 0.7} L${cx} ${cy - r * 2.6} L${cx + r} ${cy - r * 0.7} Z" fill="${st.color}" stroke="#4a3527" stroke-width="1.6"/><circle cx="${cx}" cy="${cy - r * 2.5}" r="1.6" fill="#ffd23f" stroke="#4a3527" stroke-width="1"/>`;
  if (st.hat === 'cap') extra = `<path d="M${cx - r} ${cy - r * 0.7} Q${cx} ${cy - r * 1.9} ${cx + r} ${cy - r * 0.7} Z" fill="${st.color}" stroke="#4a3527" stroke-width="1.6"/><path d="M${cx + r * 0.6} ${cy - r * 0.7} L${cx + r * 1.5} ${cy - r * 0.5}" stroke="#4a3527" stroke-width="1.8"/>`;
  return extra;
}
function heroSVG(outfitId, charId, scale) {
  const c = OUTFIT_FILL[outfitId] || OUTFIT_FILL.plain;
  const extra = outfitId === 'royal'
    ? '<path d="M-7 -13 L-4 -18 L0 -13 L4 -18 L7 -13 Z" fill="#ffd23f" stroke="#4a3527" stroke-width="1.4"/>'
    : outfitId === 'armor'
      ? '<rect x="-12" y="1" width="6" height="11" rx="2" fill="#90a4ae" stroke="#4a3527" stroke-width="1.6"/>'
      : outfitId === 'suit'
        ? '<path d="M-4 -2 L0 4 L4 -2" fill="none" stroke="#ffffff" stroke-width="1.4"/>'
        : outfitId === 'galabeya'
          ? '<path d="M-8 10 L-10 22 L10 22 L8 10 Z" fill="#efe6cf" stroke="#4a3527" stroke-width="1.6"/>'
          : '';
  return `<g transform="scale(${scale || 1})">
    <ellipse cx="0" cy="26" rx="9" ry="2.4" fill="#00000022"/>
    <line x1="-4" y1="14" x2="-4" y2="24" stroke="#4a3527" stroke-width="3.2"/>
    <line x1="4" y1="14" x2="4" y2="24" stroke="#4a3527" stroke-width="3.2"/>
    <rect x="-8" y="-2" width="16" height="18" rx="4" fill="${c}" stroke="#4a3527" stroke-width="2"/>
    <line x1="-8" y1="3" x2="-13" y2="12" stroke="#4a3527" stroke-width="2.6"/>
    <line x1="8" y1="3" x2="13" y2="12" stroke="#4a3527" stroke-width="2.6"/>
    <circle cx="0" cy="-8" r="7" fill="#f2c49b" stroke="#4a3527" stroke-width="2"/>
    <path d="M-7 -10 Q0 -17 7 -10" fill="#4a3527"/>
    <circle cx="-2.6" cy="-8" r="1" fill="#4a3527"/><circle cx="2.6" cy="-8" r="1" fill="#4a3527"/>
    ${charHeadSVG(charId || 'farmer', 0, -8, 7)}
    ${extra}
  </g>`;
}
function cropSVG(kind, cx, cy) {
  if (kind === 'seed') return `<circle cx="${cx}" cy="${cy + 6}" r="2.4" fill="#5d4037"/>`;
  if (kind === 'grow') return `<g stroke="#2e7d32" stroke-width="2" fill="none"><line x1="${cx}" y1="${cy + 8}" x2="${cx}" y2="${cy - 2}"/></g><path d="M${cx} ${cy + 2} Q${cx - 8} ${cy - 2} ${cx - 6} ${cy - 8} Q${cx - 1} ${cy - 5} ${cx} ${cy - 1}" fill="#66bb6a" stroke="#4a3527" stroke-width="1.2"/><path d="M${cx} ${cy - 1} Q${cx + 8} ${cy - 5} ${cx + 6} ${cy - 11} Q${cx + 1} ${cy - 8} ${cx} ${cy - 4}" fill="#81c784" stroke="#4a3527" stroke-width="1.2"/>`;
  if (kind === 'ready') return `<g stroke="#2e7d32" stroke-width="2" fill="none"><line x1="${cx}" y1="${cy + 8}" x2="${cx}" y2="${cy - 8}"/></g><circle cx="${cx - 4}" cy="${cy - 4}" r="2.2" fill="#ffd23f" stroke="#4a3527" stroke-width="1"/><circle cx="${cx + 4}" cy="${cy - 2}" r="2.2" fill="#ffd23f" stroke="#4a3527" stroke-width="1"/><circle cx="${cx}" cy="${cy - 9}" r="2.4" fill="#ffd23f" stroke="#4a3527" stroke-width="1"/>`;
  return '';
}
function charSVG(id) {
  return `<svg class="thumb" viewBox="-14 -22 28 30" xmlns="http://www.w3.org/2000/svg">
    <circle cx="0" cy="0" r="8" fill="#f2c49b" stroke="#4a3527" stroke-width="2"/>
    <path d="M-8 -2 Q0 -10 8 -2" fill="#4a3527"/>
    <circle cx="-2.6" cy="1" r="1" fill="#4a3527"/><circle cx="2.6" cy="1" r="1" fill="#4a3527"/>
    ${charHeadSVG(id, 0, 0, 8)}
  </svg>`;
}
function outfitSVG(id) {
  return `<svg class="thumb" viewBox="-16 -26 32 36" xmlns="http://www.w3.org/2000/svg"><g transform="translate(0,0) scale(0.8)">${heroSVG(id, world.char || 'farmer', 1)}</g></svg>`;
}
function decorSVG(id) {
  return `<svg class="thumb" viewBox="-20 -20 40 40" xmlns="http://www.w3.org/2000/svg">${FURN[id] || ''}</svg>`;
}
function seedSVG(id, size) {
  const tone = id === 'fast' ? '#a5d6a7' : id === 'mid' ? '#66bb6a' : '#2e7d32';
  const leaves = id === 'fast' ? 1 : id === 'mid' ? 2 : 3;
  let l = '';
  for (let i = 0; i < leaves; i++) l += `<path d="M0 -4 Q${-6 - i * 2} ${-10 - i * 2} ${-3 - i} ${-14 - i * 2} Q2 ${-11 - i * 2} 0 -5" fill="${tone}" stroke="#4a3527" stroke-width="1.2"/>`;
  return `<svg class="thumb" viewBox="-14 -18 28 30" xmlns="http://www.w3.org/2000/svg"><path d="M-9 4 L9 4 L6 12 L-6 12 Z" fill="#c8a06a" stroke="#4a3527" stroke-width="2"/>${l}<line x1="0" y1="4" x2="0" y2="-4" stroke="#4a3527" stroke-width="1.6"/></svg>`;
}
function baseSVG(room, c) {
  const x = c.x, y = c.y, w = c.w, h = c.h;
  const S = 'stroke="#4a3527" stroke-linejoin="round"';
  if (room === 'bath') {
    return `<rect x="${x + 6}" y="${y + h - 26}" width="${w - 12}" height="20" fill="#bfe3f7" ${S} stroke-width="1.6"/>
      <line x1="${x + 6}" y1="${y + h - 16}" x2="${x + w - 6}" y2="${y + h - 16}" stroke="#8fc7e3" stroke-width="1.4"/>
      <rect x="${x + w * 0.5 - 12}" y="${y + 22}" width="24" height="17" rx="3" fill="#e3f6ff" ${S} stroke-width="2"/>
      <line x1="${x + w * 0.5 - 14}" y1="${y + 41}" x2="${x + w * 0.5 + 14}" y2="${y + 41}" stroke="#4a3527" stroke-width="2"/>
      <rect x="${x + w - 20}" y="${y + 48}" width="9" height="20" rx="2" fill="#ff8a80" ${S} stroke-width="1.6"/>`;
  }
  if (room === 'kitchen') {
    return `<rect x="${x + 6}" y="${y + h - 30}" width="${w - 12}" height="16" rx="2" fill="#d7ccc8" ${S} stroke-width="2"/>
      <line x1="${x + 6}" y1="${y + h - 22}" x2="${x + w - 6}" y2="${y + h - 22}" stroke="#8d6e63" stroke-width="1.4"/>
      <circle cx="${x + 22}" cy="${y + h - 34}" r="5" fill="#b0bec5" ${S} stroke-width="1.6"/>
      <circle cx="${x + 36}" cy="${y + h - 34}" r="4" fill="#90a4ae" ${S} stroke-width="1.4"/>
      <line x1="${x + 8}" y1="${y + 26}" x2="${x + w - 8}" y2="${y + 26}" stroke="#4a3527" stroke-width="2.4"/>
      <rect x="${x + 14}" y="${y + 14}" width="7" height="12" rx="1.5" fill="#ffcc80" ${S} stroke-width="1.4"/>
      <rect x="${x + 26}" y="${y + 16}" width="7" height="10" rx="1.5" fill="#a5d6a7" ${S} stroke-width="1.4"/>`;
  }
  if (room === 'laundry') {
    return `<line x1="${x + 10}" y1="${y + 30}" x2="${x + w - 10}" y2="${y + 30}" stroke="#4a3527" stroke-width="2"/>
      <line x1="${x + 10}" y1="${y + 18}" x2="${x + 10}" y2="${y + 34}" stroke="#4a3527" stroke-width="2"/>
      <line x1="${x + w - 10}" y1="${y + 18}" x2="${x + w - 10}" y2="${y + 34}" stroke="#4a3527" stroke-width="2"/>
      <path d="M${x + 20} ${y + 30} L${x + 20} ${y + 44} Q${x + 26} ${y + 50} ${x + 32} ${y + 44} L${x + 32} ${y + 30} Z" fill="#90caf9" ${S} stroke-width="1.6"/>
      <path d="M${x + 40} ${y + 30} L${x + 40} ${y + 46} L${x + 54} ${y + 46} L${x + 54} ${y + 30} Z" fill="#ce93d8" ${S} stroke-width="1.6"/>
      <path d="M${x + w * 0.5 - 14} ${y + h - 22} L${x + w * 0.5 + 14} ${y + h - 22} L${x + w * 0.5 + 10} ${y + h - 8} L${x + w * 0.5 - 10} ${y + h - 8} Z" fill="#c8a06a" ${S} stroke-width="2"/>`;
  }
  if (room === 'bed') {
    return `<ellipse cx="${x + w * 0.55}" cy="${y + h - 22}" rx="${w * 0.28}" ry="12" fill="#f7c9c2" ${S} stroke-width="1.6"/>
      <rect x="${x + 8}" y="${y + h - 46}" width="20" height="22" rx="2" fill="#d7a06a" ${S} stroke-width="2"/>
      <line x1="${x + 8}" y1="${y + h - 34}" x2="${x + 28}" y2="${y + h - 34}" stroke="#4a3527" stroke-width="1.4"/>
      <path d="M${x + 18} ${y + h - 46} L${x + 12} ${y + h - 56} L${x + 24} ${y + h - 56} Z" fill="#ffe082" ${S} stroke-width="1.4"/>`;
  }
  return `<rect x="${x + 10}" y="${y + 20}" width="26" height="22" rx="2" fill="#cfe9ff" ${S} stroke-width="2"/>
    <line x1="${x + 23}" y1="${y + 20}" x2="${x + 23}" y2="${y + 42}" stroke="#4a3527" stroke-width="1.6"/>
    <line x1="${x + 10}" y1="${y + 31}" x2="${x + 36}" y2="${y + 31}" stroke="#4a3527" stroke-width="1.6"/>
    <line x1="${x + w - 8}" y1="${y + 24}" x2="${x + w - 34}" y2="${y + 24}" stroke="#4a3527" stroke-width="2.4"/>
    <rect x="${x + w - 32}" y="${y + 12}" width="6" height="12" rx="1" fill="#ef9a9a" ${S} stroke-width="1.2"/>
    <rect x="${x + w - 24}" y="${y + 14}" width="6" height="10" rx="1" fill="#81c784" ${S} stroke-width="1.2"/>`;
}
function poolThumbSVG() {
  return `<svg class="thumb" viewBox="-16 -12 32 24" xmlns="http://www.w3.org/2000/svg"><rect x="-14" y="-8" width="28" height="16" rx="6" fill="#4fc3e8" stroke="#4a3527" stroke-width="2"/><line x1="-9" y1="-4" x2="-9" y2="4" stroke="#ffffffcc" stroke-width="1.8"/><ellipse cx="4" cy="0" rx="5" ry="1.6" fill="#ffffff88"/></svg>`;
}
function poolSVG(cx, cy, w, h, tier) {
  const x = cx - w / 2, y = cy - h / 2;
  let steps = '';
  for (let i = 0; i < 3; i++) steps += `<line x1="${x + 8 + i * 7}" y1="${y + h - 5}" x2="${x + 8 + i * 7}" y2="${y + h - 5 - (3 - i) * 3}" stroke="#ffffffcc" stroke-width="2"/>`;
  const spark = `<ellipse cx="${x + w * 0.66}" cy="${y + h * 0.4}" rx="${w * 0.16}" ry="1.8" fill="#ffffff88"/><ellipse cx="${x + w * 0.36}" cy="${y + h * 0.66}" rx="${w * 0.1}" ry="1.4" fill="#ffffff66"/>`;
  const ladder = `<line x1="${x + w - 10}" y1="${y + 3}" x2="${x + w - 10}" y2="${y + h - 3}" stroke="#e0e0e0" stroke-width="2"/><line x1="${x + w - 6}" y1="${y + 3}" x2="${x + w - 6}" y2="${y + h - 3}" stroke="#e0e0e0" stroke-width="2"/>`;
  const ring = tier >= 2 ? `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2 + 6}" ry="${h / 2 + 5}" fill="none" stroke="#f0d9a8" stroke-width="3"/>` : '';
  return `${ring}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2.4}" fill="url(#mmWater)" stroke="#4a3527" stroke-width="2.6"/>
    <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="${h / 2.6}" fill="none" stroke="#ffffffaa" stroke-width="1.4"/>
    ${steps}${ladder}${spark}`;
}
function yardBandSVG(stage, y0, h) {
  const tier = Math.max(0, stage - 2) + ((world.pool || 0));
  const t = Math.min(3, tier);
  const pw = 62 + t * 20, ph = 22 + t * 7;
  const palm = (px, sc) => `<g transform="translate(${px},${y0 + h - 10}) scale(${sc})"><line x1="0" y1="0" x2="0" y2="-22" stroke="#8d6e63" stroke-width="3.4" stroke-linecap="round"/><path d="M0 -22 Q-12 -28 -16 -20 Q-8 -22 0 -19" fill="#66bb6a" stroke="#4a3527" stroke-width="1.4"/><path d="M0 -22 Q12 -28 16 -20 Q8 -22 0 -19" fill="#81c784" stroke="#4a3527" stroke-width="1.4"/><path d="M0 -24 Q-6 -32 -12 -30 Q-6 -26 0 -22" fill="#4caf50" stroke="#4a3527" stroke-width="1.4"/></g>`;
  return `<rect x="4" y="${y0}" width="312" height="${h}" rx="6" fill="#d7eec0" stroke="#4a3527" stroke-width="4"/>
    <path d="M4 ${y0 + h * 0.62} Q80 ${y0 + h * 0.5} 160 ${y0 + h * 0.64} T316 ${y0 + h * 0.58}" fill="none" stroke="#c2dda6" stroke-width="3"/>
    ${palm(34, 0.9)}${palm(288, 0.8)}
    ${poolSVG(160, y0 + h / 2 + 2, pw, ph, t)}
    <text x="160" y="${y0 + 13}" font-size="8.5" font-weight="700" fill="#3f5b2a" text-anchor="middle" direction="rtl">الحوش والبسين</text>`;
}
function houseSVG() {
  const stage = world.house || 0;
  const house = W.houses[stage] || W.houses[0];
  const ch = world.char || 'farmer';
  const outfit = world.outfit || 'plain';
  const activeRoom = world.room && roomUnlocked(world.room, stage) ? world.room : 'living';
  const yardH = stage >= 4 ? 84 : stage === 3 ? 70 : stage === 2 ? 58 : 0;
  const VW = 320, TOP = 66, BOT = 286, VH = BOT + (yardH ? yardH + 8 : 14);
  const cellsOf = (ids, x, y, w, h) => ids.map((id, i) => {
    const cw = w / ids.length;
    return { id: id, x: x + i * cw, y: y, w: cw, h: h };
  });
  let rows = [];
  if (stage <= 0) rows = [cellsOf(['living'], 4, TOP, VW - 8, BOT - TOP)];
  else if (stage === 1) rows = [cellsOf(['bath', 'living'], 4, TOP, VW - 8, BOT - TOP)];
  else if (stage === 2) rows = [cellsOf(['kitchen', 'bath', 'living'], 4, TOP, VW - 8, BOT - TOP)];
  else {
    const mid = 176;
    rows = [cellsOf(['bath', 'laundry', 'bed'], 4, TOP, VW - 8, mid - TOP), cellsOf(['kitchen', 'stairs', 'living'], 4, mid, VW - 8, BOT - mid)];
  }
  let out = `<svg class="house-svg" viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="بيت اللاعب">
    <polygon points="4,70 160,8 316,70" fill="#a9673a" stroke="#4a3527" stroke-width="4" stroke-linejoin="round"/>
    <rect x="56" y="30" width="38" height="30" rx="3" fill="#cfe9ff" stroke="#4a3527" stroke-width="3"/>
    <line x1="75" y1="30" x2="75" y2="60" stroke="#4a3527" stroke-width="2"/>
    <line x1="56" y1="45" x2="94" y2="45" stroke="#4a3527" stroke-width="2"/>
    <rect x="226" y="30" width="38" height="30" rx="3" fill="#cfe9ff" stroke="#4a3527" stroke-width="3"/>
    <line x1="245" y1="30" x2="245" y2="60" stroke="#4a3527" stroke-width="2"/>
    <line x1="226" y1="45" x2="264" y2="45" stroke="#4a3527" stroke-width="2"/>
    <defs><linearGradient id="mmWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe9ff"/><stop offset="0.55" stop-color="#4fc3e8"/><stop offset="1" stop-color="#1a7fa8"/></linearGradient></defs>
    ${yardH ? yardBandSVG(stage, BOT + 4, yardH) : ''}`;
  rows.forEach(row => {
    row.forEach(c => {
      const meta = W.rooms[c.id];
      if (c.id === 'stairs') {
        out += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="#efe3d0" stroke="#4a3527" stroke-width="4"/>`;
        out += `<path d="M${c.x + 12} ${c.y + c.h - 8} L${c.x + c.w - 12} ${c.y + c.h - 8} L${c.x + c.w - 12} ${c.y + 10} L${c.x + c.w - 34} ${c.y + 10} L${c.x + c.w - 34} ${c.y + 34} L${c.x + c.w - 56} ${c.y + 34} L${c.x + c.w - 56} ${c.y + 58} L${c.x + c.w - 78} ${c.y + 58} L${c.x + c.w - 78} ${c.y + 82} L${c.x + 12} ${c.y + 82} Z" fill="#c8a06a" stroke="#4a3527" stroke-width="2.5"/>`;
        out += `<text x="${c.x + c.w / 2}" y="${c.y + 18}" font-size="9" font-weight="700" fill="#4a3527" text-anchor="middle" direction="rtl">سلم</text>`;
        return;
      }
      const open = stage >= meta.stage;
      out += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="${open ? meta.color : '#ded7cc'}" stroke="#4a3527" stroke-width="4"/>`;
      out += `<rect x="${c.x + c.w / 2 - 26}" y="${c.y + 5}" width="52" height="15" rx="7" fill="#ffffffcc" stroke="#4a3527" stroke-width="1"/>
      <text x="${c.x + c.w / 2}" y="${c.y + 16}" font-size="9" font-weight="700" fill="#4a3527" text-anchor="middle" direction="rtl">${esc(meta.ar)}</text>`;
      if (!open) {
        out += `<g transform="translate(${c.x + c.w / 2},${c.y + c.h / 2 - 4})"><rect x="-7" y="-2" width="14" height="11" rx="2" fill="#b0a696" stroke="#4a3527" stroke-width="2"/><path d="M-4 -2 L-4 -6 Q0 -11 4 -6 L4 -2" fill="none" stroke="#4a3527" stroke-width="2"/></g>`;
        out += `<text x="${c.x + c.w / 2}" y="${c.y + c.h / 2 + 22}" font-size="9" fill="#6d6152" text-anchor="middle" direction="rtl">مرحلة ${num(meta.stage)}</text>`;
        return;
      }
      out += baseSVG(c.id, c);
      W.decor.filter(d => d.room === c.id && world.decor && world.decor[d.id]).forEach(d => {
        const fx = c.x + c.w * d.x / 100, fy = c.y + c.h * d.y / 100;
        const sc = (d.size || 18) / 22;
        out += `<g transform="translate(${fx.toFixed(1)},${fy.toFixed(1)}) scale(${sc.toFixed(2)})">${FURN[d.id] || ''}</g>`;
      });
      if (c.id === activeRoom) {
        const hx = c.x + c.w / 2, hy = c.y + c.h - 34;
        out += `<g transform="translate(${hx},${hy}) scale(0.95)">${heroSVG(outfit, ch, 1)}</g>`;
      }
    });
  });
  out += `<text x="34" y="26" font-size="10" font-weight="800" fill="#2b1055" text-anchor="middle" direction="rtl">${esc(house.ar)}</text></svg>`;
  return out;
}
function yardSVG() {
  const VW = 320, VH = 96, pad = 6, gap = 6;
  const pw = (VW - pad * 2 - gap * 3) / 4;
  let out = `<svg class="yard-svg" viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="المزرعة">
    <rect x="0" y="0" width="${VW}" height="${VH}" rx="14" fill="#d9eec6" stroke="#4a3527" stroke-width="3"/>`;
  for (let i = 0; i < 4; i++) {
    const x = pad + i * (pw + gap), y = 14, h = VH - 24;
    out += `<rect x="${x}" y="${y}" width="${pw}" height="${h}" rx="8" fill="#a9744f" stroke="#4a3527" stroke-width="3"/>`;
    out += `<line x1="${x + 6}" y1="${y + h * 0.35}" x2="${x + pw - 6}" y2="${y + h * 0.35}" stroke="#8a5c3d" stroke-width="2"/>`;
    out += `<line x1="${x + 6}" y1="${y + h * 0.62}" x2="${x + pw - 6}" y2="${y + h * 0.62}" stroke="#8a5c3d" stroke-width="2"/>`;
    const p = world.plots && world.plots['p' + i];
    const cx = x + pw / 2, cy = y + h * 0.45;
    if (!p) { out += cropSVG('empty', cx, cy); continue; }
    const sd = W.seeds.find(z => z.id === p.seed) || W.seeds[0];
    const ready = p.ready <= Date.now();
    const frac = Math.max(0, Math.min(1, (Date.now() - p.at) / Math.max(1, p.ready - p.at)));
    const kind = ready ? 'ready' : frac < 0.4 ? 'seed' : 'grow';
    out += cropSVG(kind, cx, cy);
    if (!ready) {
      const bw = pw - 16, done = bw * frac;
      out += `<rect x="${x + 8}" y="${y + h - 9}" width="${bw}" height="4" rx="2" fill="#00000033"/><rect x="${x + 8}" y="${y + h - 9}" width="${done.toFixed(1)}" height="4" rx="2" fill="#ffd23f"/>`;
    }
  }
  out += '</svg>';
  return out;
}
window.MMArt = { char: charSVG, decor: decorSVG, outfit: outfitSVG, seed: seedSVG, hero: heroSVG };
let cssInjected = false;
function injectSceneCss() {
  if (cssInjected || document.getElementById('mm-scene-css')) { cssInjected = true; return; }
  const st = document.createElement('style');
  st.id = 'mm-scene-css';
  st.textContent = '.house-svg,.yard-svg{width:100%;max-width:520px;display:block;margin:0 auto}'
    + 'svg.thumb{width:26px;height:26px;flex:0 0 26px}'
    + '#world-app .chips button svg{width:26px;height:26px;display:block;margin:0 auto}'
    + '#world-app .item .ic svg{width:26px;height:26px}';
  document.head.appendChild(st);
  cssInjected = true;
}

function render() {
  if (!world) return;
  const lvl = levelOf(world.xp || 0);
  const nx = nextXp(world.xp || 0);
  const pct = nx ? Math.min(100, Math.round(((world.xp - W.levels[lvl - 1]) / (nx - W.levels[lvl - 1])) * 100)) : 100;
  const ch = W.chars.find(c => c.id === world.char) || W.chars[0];
  const house = W.houses[world.house || 0] || W.houses[0];
  const nextHouse = W.houses[(world.house || 0) + 1];

  const outfit = W.outfits.find(o => o.id === (world.outfit || 'plain')) || W.outfits[0];
  injectSceneCss();
  let h = `<div class="card">${houseSVG()}
    <div class="char"><svg viewBox="-20 -26 40 60" style="width:56px;height:80px">${heroSVG(outfit.id, ch.id, 1)}</svg></div>
    <div class="lvl">${esc(ch.ar)} — مستوى ${num(lvl)}</div>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <div class="tiny">${nx ? num(world.xp || 0) + ' / ' + num(nx) + ' خبرة للمستوى اللي بعده' : 'أعلى مستوى'}</div>
    <div class="chips">${W.chars.map(c => `<button type="button" data-char="${c.id}" class="${c.id === world.char ? 'on' : ''}" title="${esc(c.ar)}">${charSVG(c.id)}</button>`).join('')}</div>
    <div class="decor" style="margin-top:12px">${W.outfits.map(o => {
      const owned = o.cost === 0 || !!(world.ownedOutfits && world.ownedOutfits[o.id]);
      const on = (world.outfit || 'plain') === o.id;
      return `<div class="item${on ? ' owned' : ''}"><span class="ic">${outfitSVG(o.id)}</span><span class="nm">${esc(o.ar)}</span>
        ${on ? '<span class="pr">مختارة <svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align:-1px"><path d="M5 13l4 4 10-10" fill="none" stroke="#1f7a5c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : owned ? `<button type="button" class="ghost" data-wear="${o.id}">ألبسها</button>` : `<button type="button" data-outfit="${o.id}" ${coins < o.cost ? 'disabled' : ''}>${num(o.cost)}</button>`}</div>`;
    }).join('')}</div>
  </div>`;

  h += `<div class="card">
    <div class="stage">${esc(house.ar)}${nextHouse ? ' — المرحلة الجاية: ' + esc(nextHouse.ar) : ''}</div>
    ${nextHouse ? `<button class="act" type="button" data-house="${nextHouse.stage}" ${coins < nextHouse.cost ? 'disabled' : ''}>ترقية البيت · ${num(nextHouse.cost)} نقطة</button>` : '<button class="act" type="button" disabled>وصلت لأعلى مرحلة</button>'}
    ${(world.house || 0) >= 2 ? `<div class="item${(world.pool || 0) >= 2 ? ' owned' : ''}"><span class="ic">${poolThumbSVG()}</span><b class="grow">تطوير البسين<span class="tiny"> · الحوش</span></b>
      ${(world.pool || 0) >= 2 ? '<span class="tiny">معاك</span>' : `<button type="button" data-pool="1" ${coins < 600 ? 'disabled' : ''}>${num(600)}</button>`}</div>` : ''}
    <div class="decor">${W.decor.map(d => {
      const owned = !!(world.decor && world.decor[d.id]);
      const locked = (world.house || 0) < d.stage;
      const rn = (W.rooms[d.room] || {}).ar || '';
      return `<div class="item${owned ? ' owned' : ''}"><span class="ic">${decorSVG(d.id)}</span><b class="grow">${esc(d.ar)}<span class="tiny"> · ${esc(rn)}</span></b>
        ${owned ? '<span class="tiny">معاك</span>' : locked ? '<span class="tiny">مقفول</span>' : `<button type="button" data-decor="${d.id}" ${coins < d.cost ? 'disabled' : ''}>${num(d.cost)}</button>`}</div>`;
    }).join('')}</div>
  </div>`;

  let farmRows = '';
  for (let i = 0; i < 4; i++) {
    const pl = world.plots['p' + i];
    if (!pl) {
      farmRows += `<div class="item"><span class="ic"><svg class="thumb" viewBox="-14 -14 28 28" xmlns="http://www.w3.org/2000/svg"><path d="M-11 0 L11 0 L8 9 L-8 9 Z" fill="#a9744f" stroke="#4a3527" stroke-width="2"/><line x1="-6" y1="4" x2="6" y2="4" stroke="#8a5c3d" stroke-width="1.6"/></svg></span><span class="nm">قطعة ${num(i + 1)} فاضية</span><span class="pr">${W.seeds.map(sd => `<button type="button" data-plant="${i}:${sd.id}" ${coins < sd.cost ? 'disabled' : ''}>${seedSVG(sd.id)} ${num(sd.cost)}</button>`).join(' ')}</span></div>`;
      continue;
    }
    const sd = W.seeds.find(x => x.id === pl.seed) || W.seeds[0];
    const left = pl.ready - Date.now();
    if (left > 0) {
      const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
      farmRows += `<div class="item"><span class="ic">${seedSVG(sd.id)}</span><span class="nm">${esc(sd.ar)}</span><span class="pr">فاضل ${num(mm)}:${ss < 10 ? '0' : ''}${ss}</span></div>`;
    } else {
      farmRows += `<div class="item"><span class="ic">${seedSVG(sd.id)}</span><span class="nm">${esc(sd.ar)} جاهز</span><button type="button" data-harvest="${i}">احصد وابيع · ${num(sd.sell)}</button></div>`;
    }
  }
  h += `<div class="card"><b>المزرعة</b><div class="tiny" style="text-align:center;margin:2px 0 6px">تحت البيت — ٤ قطع، والحصاد بيبيع أوتوماتيك</div>${yardSVG()}<div style="margin-top:10px">${farmRows}</div></div>`;

  app.innerHTML = h;

  app.querySelectorAll('[data-char]').forEach(b => { b.onclick = () => pickChar(b.dataset.char); });
  const hb = app.querySelector('[data-house]'); if (hb) hb.onclick = () => buyHouse(Number(hb.dataset.house));
  app.querySelectorAll('[data-decor]').forEach(b => { b.onclick = () => buyDecor(b.dataset.decor); });
  app.querySelectorAll('[data-pool]').forEach(b => { b.onclick = () => buyPool(); });
  app.querySelectorAll('[data-outfit]').forEach(b => { b.onclick = () => buyOutfit(b.dataset.outfit); });
  app.querySelectorAll('[data-wear]').forEach(b => { b.onclick = () => wearOutfit(b.dataset.wear); });
  app.querySelectorAll('[data-plant]').forEach(b => {
    b.onclick = () => { const [i, seed] = b.dataset.plant.split(':'); plant(Number(i), seed); };
  });
  app.querySelectorAll('[data-harvest]').forEach(b => { b.onclick = () => harvest(Number(b.dataset.harvest)); });
  app.querySelectorAll('[data-room]').forEach(b => { b.onclick = () => setRoom(b.dataset.room); });
}

async function setRoom(id) {
  if (!roomUnlocked(id, world.house || 0)) return;
  world.room = id;
  await save({ ['players/' + uid + '/world/room']: id }, 0);
  render();
}

async function pickChar(id) {
  world.char = id;
  await save({ ['players/' + uid + '/world/char']: id }, 0);
  toast('تم اختيار الشكل');
}

async function buyHouse(stage) {
  const h = W.houses.find(x => x.stage === stage);
  if (!h || coins < h.cost) return;
  await save({
    ['players/' + uid + '/coins']: coins - h.cost,
    ['players/' + uid + '/world/house']: stage
  }, Math.round(h.cost * W.xpPerPoint));
  toast('البيت بقى ' + h.ar);
}

async function buyDecor(id) {
  const d = W.decor.find(x => x.id === id);
  if (!d || coins < d.cost || (world.house || 0) < d.stage) return;
  world.decor = Object.assign({}, world.decor, { [id]: true });
  await save({
    ['players/' + uid + '/coins']: coins - d.cost,
    ['players/' + uid + '/world/decor/' + id]: true
  }, Math.round(d.cost * W.xpPerPoint));
  toast('اشتريت ' + d.ar);
}

async function buyPool() {
  if (coins < 600 || (world.pool || 0) >= 2) return;
  world.pool = Math.min(2, (world.pool || 0) + 1);
  await save({
    ['players/' + uid + '/coins']: coins - 600,
    ['players/' + uid + '/world/pool']: world.pool
  }, Math.round(600 * W.xpPerPoint));
  toast('البسين اتطوّر');
}

async function buyOutfit(id) {
  const o = W.outfits.find(x => x.id === id);
  if (!o || coins < o.cost) return;
  world.ownedOutfits = Object.assign({}, world.ownedOutfits, { [id]: true });
  world.outfit = id;
  await save({
    ['players/' + uid + '/coins']: coins - o.cost,
    ['players/' + uid + '/world/ownedOutfits/' + id]: true,
    ['players/' + uid + '/world/outfit']: id
  }, Math.round(o.cost * W.xpPerPoint));
  toast('اشتريت ' + o.ar);
}

async function wearOutfit(id) {
  world.outfit = id;
  await save({ ['players/' + uid + '/world/outfit']: id }, 0);
  toast('لبست ' + (W.outfits.find(x => x.id === id) || {}).ar);
}

async function plant(i, seedId) {
  const s = W.seeds.find(x => x.id === seedId);
  if (!s || coins < s.cost) return;
  const now = Date.now();
  world.plots['p' + i] = { seed: seedId, at: now, ready: now + s.minutes * 60000 };
  await save({
    ['players/' + uid + '/coins']: coins - s.cost,
    ['players/' + uid + '/world/plots/p' + i]: world.plots['p' + i]
  }, Math.round(s.cost * W.xpPerPoint));
  toast('زرعت ' + s.ar);
}

async function harvest(i) {
  const p = world.plots['p' + i];
  if (!p || p.ready > Date.now()) return;
  const s = W.seeds.find(x => x.id === p.seed) || W.seeds[0];
  world.plots['p' + i] = null;
  await save({
    ['players/' + uid + '/coins']: coins + s.sell,
    ['players/' + uid + '/world/plots/p' + i]: null
  }, 0);
  toast('بعت الحصاد · +' + num(s.sell) + ' نقطة');
}

function signInUI() {
  app.innerHTML = `<div class="card signin"><p>لازم تسجّل دخول بجوجل الأول عشان عالمك يتحفظ.</p>
    <button class="act" type="button" id="gsi">سجّل بجوجل</button>
    <p class="tiny" style="margin-top:10px">لو نافذة جوجل ما فتحتش من أول مرة، اضغط الزرار تاني.</p></div>`;
  el('gsi').onclick = () => window.Malomaa.signIn();
}

async function handle(d) {
  if (!d || !d.uid) { signInUI(); return; }
  if (uid !== d.uid) { uid = d.uid; }
  await load();
  render();
  clearInterval(timer);
  timer = setInterval(() => { if (document.visibilityState === 'visible') load().then(render).catch(() => {}); }, 20000);
}
function start() {
  if (document.documentElement.dataset.mmReady) handle({ uid: window.Malomaa.uid(), profile: window.Malomaa.profile() });
  window.addEventListener('mm:ready', e => handle(e.detail));
}
if (window.Malomaa) start();
else window.addEventListener('load', () => (window.Malomaa ? start() : setTimeout(start, 300)));
