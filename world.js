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


/* ---------- visual scene: cutaway dollhouse ---------- */
const SCENE_CSS = `
.house{position:relative;width:100%;max-width:520px;margin:0 auto 10px;filter:drop-shadow(0 6px 10px #00000018)}
.house .roof{position:relative;height:52px;background:#a9673a;border:3px solid #4a3527;border-bottom:0;border-radius:14px 14px 0 0;clip-path:polygon(0 100%,0 42%,14% 0,86% 0,100% 42%,100% 100%)}
.house .roof .gable{position:absolute;top:14px;width:34px;height:26px;background:#cfe9ff;border:3px solid #4a3527;border-radius:5px}
.house .roof .gable.g1{left:14%}
.house .roof .gable.g2{right:14%}
.house .floors{display:flex;flex-direction:column;border:3px solid #4a3527;border-radius:0 0 14px 14px;overflow:hidden;background:#fff}
.house .row{display:grid;gap:3px;background:#4a3527}
.house .row.r1{grid-template-columns:repeat(3,1fr)}
.house .row.r2{grid-template-columns:repeat(2,1fr)}
.house .row.r3{grid-template-columns:repeat(1,1fr)}
.house .room{position:relative;min-height:104px;background:#d7f0cf;overflow:hidden}
.house.s0 .room,.house.s1 .room,.house.s2 .room{min-height:150px}
.house .room .name{position:absolute;top:3px;right:5px;font-size:10px;font-weight:800;color:#4a3527;opacity:.75}
.house .room .f{position:absolute;transform:translate(-50%,-50%);line-height:1;z-index:2}
.house .room .hero{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);font-size:26px;line-height:1;z-index:3}
.house .room .hero .fit{font-size:13px;vertical-align:top}
.house .room.locked{background:#ded7cc;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;color:#6d6152;font-size:11px;font-weight:800}
.house .room.locked .lk{font-size:20px}
.house .room.stairs{background:#efe3d0;display:flex;align-items:flex-end;justify-content:center}
.house .room.stairs i{display:block;width:78%;height:74%;background:repeating-linear-gradient(180deg,#c8a06a 0 10px,#b08a56 10px 20px);border-left:3px solid #4a3527;border-right:3px solid #4a3527;clip-path:polygon(0 100%,100% 100%,100% 0,84% 0,84% 12%,68% 12%,68% 24%,52% 24%,52% 36%,36% 36%,36% 48%,20% 48%,20% 60%,0 60%)}
.house .room.me{box-shadow:inset 0 0 0 3px #ffd23f}
.house .tag{position:absolute;top:6px;left:8px;background:#2b1055;color:#fff;font-size:10px;font-weight:800;padding:3px 8px;border-radius:999px;z-index:5}
`;

const YARD_CSS = `
.yard{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px;padding:10px 8px 8px;border-radius:14px;background:linear-gradient(#e7f6dd,#d3ecc0);border:1px solid #cfe3bd}
.yard .p{position:relative;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(180deg,#a9744f,#a9744f 6px,#9d6a46 6px,#9d6a46 12px);border-radius:10px;font-size:20px;box-shadow:inset 0 -3px 0 #7f5334}
.yard .p .bar{position:absolute;left:10%;right:10%;bottom:4px;height:3px;background:#00000026;border-radius:2px;overflow:hidden}
.yard .p .bar i{display:block;height:100%;background:#ffd23f}
.yard .p.ready{background:repeating-linear-gradient(180deg,#7fb356,#7fb356 6px,#6ea347 6px,#6ea347 12px);animation:pulse 1.7s ease-in-out infinite}
.yard .p.ready:after{content:"✨";position:absolute;top:-2px;right:2px;font-size:11px}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
.yard .out{position:absolute;line-height:1;font-size:20px}
.yard .out.pool{left:2px;bottom:2px}
.yard .out.fountain{right:2px;bottom:2px}
`;

let cssInjected = false;
function injectSceneCss() {
  if (cssInjected || document.getElementById('mm-scene-css')) { cssInjected = true; return; }
  const st = document.createElement('style');
  st.id = 'mm-scene-css';
  st.textContent = SCENE_CSS + YARD_CSS;
  document.head.appendChild(st);
  cssInjected = true;
}
function floorsFor(stage) {
  if (stage <= 0) return [['living']];
  if (stage === 1) return [['bath', 'living']];
  if (stage === 2) return [['kitchen', 'bath', 'living']];
  return [['bath', 'laundry', 'bed'], ['kitchen', 'stairs', 'living']];
}
function roomUnlocked(id, stage) {
  if (id === 'stairs') return stage >= 3;
  const r = W.rooms[id];
  return !!r && stage >= r.stage;
}
function houseHTML() {
  const stage = world.house || 0;
  const house = W.houses[stage] || W.houses[0];
  const ch = W.chars.find(c => c.id === world.char) || W.chars[0];
  const outfit = W.outfits.find(o => o.id === (world.outfit || 'plain')) || W.outfits[0];
  const activeRoom = world.room && roomUnlocked(world.room, stage) ? world.room : 'living';
  const floors = floorsFor(stage);
  let rows = '';
  floors.forEach((rooms, ri) => {
    const cols = rooms.length === 1 ? 'r3' : rooms.length === 2 ? 'r2' : 'r1';
    let cells = '';
    rooms.forEach(id => {
      if (id === 'stairs') {
        cells += `<div class="room stairs"><i></i><span class="name">سلم</span></div>`;
        return;
      }
      const meta = W.rooms[id];
      const open = stage >= meta.stage;
      if (!open) {
        cells += `<div class="room locked"><span class="lk">🔒</span><span>${esc(meta.ar)}</span><span>مرحلة ${num(meta.stage)}</span></div>`;
        return;
      }
      const furn = W.decor
        .filter(d => d.room === id && world.decor && world.decor[d.id])
        .map(d => `<span class="f" style="left:${d.x}%;top:${d.y}%;font-size:${d.size || 18}px" title="${esc(d.ar)}">${d.emoji}</span>`)
        .join('');
      const hero = id === activeRoom ? `<span class="hero">${ch.emoji}<span class="fit">${outfit.emoji}</span></span>` : '';
      cells += `<div class="room${id === activeRoom ? ' me' : ''}" data-room="${id}" style="background:${meta.color}"><span class="name">${esc(meta.ar)}</span>${furn}${hero}</div>`;
    });
    rows += `<div class="row ${cols}">${cells}</div>`;
  });
  return `<div class="house s${stage}">
    <div class="tag">${esc(house.ar)}</div>
    <div class="roof"><span class="gable g1"></span><span class="gable g2"></span></div>
    <div class="floors">${rows}</div>
  </div>`;
}
function yardHTML() {
  const owned = id => !!(world.decor && world.decor[id]);
  let plots = '';
  for (let i = 0; i < 4; i++) {
    const p = world.plots && world.plots['p' + i];
    if (!p) { plots += '<div class="p"></div>'; continue; }
    const sd = W.seeds.find(x => x.id === p.seed) || W.seeds[0];
    const ready = p.ready <= Date.now();
    const frac = Math.max(0, Math.min(1, (Date.now() - p.at) / Math.max(1, p.ready - p.at)));
    const glyph = ready ? sd.emoji : frac < 0.4 ? '🌱' : '🌿';
    plots += `<div class="p ${ready ? 'ready' : ''}" title="${esc(sd.ar)}">${glyph}<span class="bar"><i style="width:${Math.round(frac * 100)}%"></i></span></div>`;
  }
  const out = ['pool', 'fountain'].filter(owned).map(id => {
    const d = W.decor.find(x => x.id === id) || { emoji: '', ar: '' };
    return `<span class="out ${id}" title="${esc(d.ar)}">${d.emoji}</span>`;
  }).join('');
  return `<div class="yard">${plots}${out}</div>`;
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
  let h = `<div class="card">${houseHTML()}
    <div class="char">${ch.emoji}<span style="font-size:26px;vertical-align:top">${outfit.emoji}</span></div>
    <div class="lvl">${esc(ch.ar)} — مستوى ${num(lvl)}</div>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <div class="tiny">${nx ? num(world.xp || 0) + ' / ' + num(nx) + ' خبرة للمستوى اللي بعده' : 'أعلى مستوى'}</div>
    <div class="chips">${W.chars.map(c => `<button type="button" data-char="${c.id}" class="${c.id === world.char ? 'on' : ''}" title="${esc(c.ar)}">${c.emoji}</button>`).join('')}</div>
    <div class="decor" style="margin-top:12px">${W.outfits.map(o => {
      const owned = o.cost === 0 || !!(world.ownedOutfits && world.ownedOutfits[o.id]);
      const on = (world.outfit || 'plain') === o.id;
      return `<div class="item${on ? ' owned' : ''}"><span class="ic">${o.emoji}</span><span class="nm">${esc(o.ar)}</span>
        ${on ? '<span class="pr">مختارة ✓</span>' : owned ? `<button type="button" class="ghost" data-wear="${o.id}">ألبسها</button>` : `<button type="button" data-outfit="${o.id}" ${coins < o.cost ? 'disabled' : ''}>${num(o.cost)}</button>`}</div>`;
    }).join('')}</div>
  </div>`;

  h += `<div class="card">
    <div class="stage">${esc(house.ar)}${nextHouse ? ' — المرحلة الجاية: ' + esc(nextHouse.ar) : ''}</div>
    ${nextHouse ? `<button class="act" type="button" data-house="${nextHouse.stage}" ${coins < nextHouse.cost ? 'disabled' : ''}>ترقية البيت · ${num(nextHouse.cost)} نقطة</button>` : '<button class="act" type="button" disabled>وصلت لأعلى مرحلة</button>'}
    <div class="decor">${W.decor.map(d => {
      const owned = !!(world.decor && world.decor[d.id]);
      const locked = (world.house || 0) < d.stage;
      const rn = (W.rooms[d.room] || {}).ar || '';
      return `<div class="item${owned ? ' owned' : ''}"><span>${d.emoji}</span><b class="grow">${esc(d.ar)}<span class="tiny"> · ${esc(rn)}</span></b>
        ${owned ? '<span class="tiny">معاك</span>' : locked ? '<span class="tiny">مقفول</span>' : `<button type="button" data-decor="${d.id}" ${coins < d.cost ? 'disabled' : ''}>${num(d.cost)}</button>`}</div>`;
    }).join('')}</div>
  </div>`;

  let farmRows = '';
  for (let i = 0; i < 4; i++) {
    const pl = world.plots['p' + i];
    if (!pl) {
      farmRows += `<div class="item"><span class="ic">🟫</span><span class="nm">قطعة ${num(i + 1)} فاضية</span><span class="pr">${W.seeds.map(sd => `<button type="button" data-plant="${i}:${sd.id}" ${coins < sd.cost ? 'disabled' : ''}>${sd.emoji} ${num(sd.cost)}</button>`).join(' ')}</span></div>`;
      continue;
    }
    const sd = W.seeds.find(x => x.id === pl.seed) || W.seeds[0];
    const left = pl.ready - Date.now();
    if (left > 0) {
      const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
      farmRows += `<div class="item"><span class="ic">${sd.emoji}</span><span class="nm">${esc(sd.ar)}</span><span class="pr">فاضل ${num(mm)}:${ss < 10 ? '0' : ''}${ss}</span></div>`;
    } else {
      farmRows += `<div class="item"><span class="ic">${sd.emoji}</span><span class="nm">${esc(sd.ar)} جاهز</span><button type="button" data-harvest="${i}">احصد وابيع · ${num(sd.sell)}</button></div>`;
    }
  }
  h += `<div class="card"><b>المزرعة</b><div class="tiny" style="text-align:center;margin:2px 0 6px">تحت البيت — ٤ قطع، والحصاد بيبيع أوتوماتيك</div>${yardHTML()}<div style="margin-top:10px">${farmRows}</div></div>`;

  app.innerHTML = h;

  app.querySelectorAll('[data-char]').forEach(b => { b.onclick = () => pickChar(b.dataset.char); });
  const hb = app.querySelector('[data-house]'); if (hb) hb.onclick = () => buyHouse(Number(hb.dataset.house));
  app.querySelectorAll('[data-decor]').forEach(b => { b.onclick = () => buyDecor(b.dataset.decor); });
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
