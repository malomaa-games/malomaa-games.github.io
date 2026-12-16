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
  decor: [
    { id: 'mat', stage: 1, ar: 'سجادة', cost: 150, emoji: '🧶' },
    { id: 'lamp', stage: 1, ar: 'فانوس', cost: 200, emoji: '🏮' },
    { id: 'table', stage: 1, ar: 'طاولة', cost: 300, emoji: '🪵' },
    { id: 'chair', stage: 2, ar: 'كرسي', cost: 300, emoji: '🪑' },
    { id: 'plant', stage: 2, ar: 'نبتة', cost: 350, emoji: '🪴' },
    { id: 'bed', stage: 2, ar: 'سرير', cost: 650, emoji: '🛏️' },
    { id: 'clock', stage: 3, ar: 'ساعة', cost: 500, emoji: '🕰️' },
    { id: 'painting', stage: 3, ar: 'لوحة', cost: 550, emoji: '🖼️' },
    { id: 'pool', stage: 4, ar: 'حمام سباحة', cost: 900, emoji: '🏊' },
    { id: 'fountain', stage: 4, ar: 'نافورة', cost: 800, emoji: '⛲' }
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


/* ---------- visual scene: interior room ---------- */
const SCENE_CSS = `
.room{position:relative;width:100%;max-width:520px;margin:0 auto 12px;aspect-ratio:16/11;border-radius:18px;overflow:hidden;
  --wall:#f3ead9;--wall2:#e6d9c4;--floor:#c9a06a;--floor2:#bb8f58;--trim:#d9c7ad;--winW:22%;--glow:#ffe9b0}
.room.s0{--wall:#ddd0bb;--wall2:#cdbda3;--floor:#b58a5c;--floor2:#a67c50;--trim:#c3ab8b;--winW:17%;--glow:#ffe0a0}
.room.s2{--wall:#f8f1e2;--wall2:#ecdfc9;--floor:#cfa76f;--floor2:#c09660;--trim:#e2cfae;--winW:26%}
.room.s3{--wall:#fbf5e8;--wall2:#efe2c9;--floor:#d3ab73;--floor2:#c39a63;--trim:#e8d4b3;--winW:30%}
.room.s4{--wall:#fff8e6;--wall2:#f6e8c8;--floor:#efe3d0;--floor2:#e2d3bb;--trim:#e8c766;--winW:32%;--glow:#ffd76a}
.room .wall{position:absolute;left:0;right:0;top:0;height:62%;background:linear-gradient(180deg,var(--wall),var(--wall2))}
.room .wall:after{content:"";position:absolute;left:0;right:0;bottom:0;height:18%;background:var(--wall2);opacity:.55}
.room .floor{position:absolute;left:0;right:0;bottom:0;height:38%;background:repeating-linear-gradient(180deg,var(--floor),var(--floor) 13px,var(--floor2) 13px,var(--floor2) 26px);box-shadow:inset 0 8px 12px #00000022}
.room .floor:before{content:"";position:absolute;left:0;right:0;top:-7px;height:8px;background:var(--trim);box-shadow:0 2px 4px #00000018}
.room .glow{position:absolute;inset:0;background:radial-gradient(60% 50% at 50% 18%,var(--glow),transparent 70%);opacity:.55;pointer-events:none}
.room .win{position:absolute;top:14%;right:11%;width:var(--winW);height:36%;background:linear-gradient(#cfe9ff,#eaf7ff);border:4px solid var(--trim);border-radius:6px;box-shadow:inset 0 0 0 3px #ffffff, inset 0 0 12px #8fcdf0}
.room .win:before{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;background:var(--trim);transform:translateX(-1px)}
.room .win:after{content:"";position:absolute;top:50%;left:0;right:0;height:2px;background:var(--trim);transform:translateY(-1px)}
.room .door{position:absolute;left:5%;bottom:38%;width:15%;height:46%;background:linear-gradient(90deg,#a9744f,#8f5f3f);border:3px solid #7d5233;border-radius:7px 7px 0 0}
.room .door:after{content:"";position:absolute;right:10%;top:48%;width:5px;height:5px;border-radius:50%;background:#ffd23f}
.room .hero{position:absolute;left:50%;bottom:14%;transform:translateX(-50%);font-size:44px;line-height:1;z-index:4;filter:drop-shadow(0 3px 3px #00000022)}
.room .hero .fit{font-size:18px;vertical-align:top}
.room .d{position:absolute;line-height:1;z-index:3;filter:drop-shadow(0 1px 2px #00000018)}
.room .d.lamp{left:50%;top:2%;transform:translateX(-50%);font-size:20px}
.room .d.lamp:before{content:"";position:absolute;left:50%;top:-14px;width:1px;height:14px;background:#8a7a5e}
.room .d.clock{right:5%;top:12%;font-size:17px}
.room .d.painting{left:34%;top:10%;font-size:18px}
.room .d.rug{left:36%;bottom:22%;font-size:30px}
.room .d.chair{right:14%;bottom:30%;font-size:22px}
.room .d.table{right:28%;bottom:40%;font-size:21px}
.room .d.bed{left:8%;bottom:26%;font-size:26px}
.room .d.plant{left:5%;bottom:42%;font-size:20px}
.room .tag{position:absolute;top:8px;left:9px;background:#2b1055cc;color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;z-index:5}
@media (max-width:420px){.room{aspect-ratio:16/12}.room .hero{font-size:34px}.room .d.rug{font-size:22px}}
`;

/* farm strip below the room */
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
function roomHTML() {
  const house = W.houses[world.house || 0] || W.houses[0];
  const ch = W.chars.find(c => c.id === world.char) || W.chars[0];
  const outfit = W.outfits.find(o => o.id === (world.outfit || 'plain')) || W.outfits[0];
  const owned = id => !!(world.decor && world.decor[id]);
  const item = id => {
    const d = W.decor.find(x => x.id === id) || { emoji: '', ar: '' };
    const cls = id === 'mat' ? 'rug' : id;
    return `<span class="d ${cls}" title="${esc(d.ar)}">${d.emoji}</span>`;
  };
  const wallDecor = ['lamp', 'clock', 'painting'].filter(owned).map(item).join('');
  const floorDecor = ['mat', 'table', 'chair', 'bed', 'plant'].filter(owned).map(item).join('');
  return `<div class="room s${world.house || 0}">
    <div class="wall"><div class="win"></div><div class="door"></div>${wallDecor}</div>
    <div class="floor">${floorDecor}</div>
    <div class="glow"></div>
    <div class="tag">${esc(house.ar)}</div>
    <div class="hero">${ch.emoji}<span class="fit">${outfit.emoji}</span></div>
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
    const cls = ready ? 'ready' : '';
    const glyph = ready ? sd.emoji : frac < 0.4 ? '🌱' : '🌿';
    plots += `<div class="p ${cls}" title="${esc(sd.ar)}">${glyph}<span class="bar"><i style="width:${Math.round(frac * 100)}%"></i></span></div>`;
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
  let h = `<div class="card">${roomHTML()}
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
      return `<div class="item${owned ? ' owned' : ''}"><span>${d.emoji}</span><b class="grow">${esc(d.ar)}</b>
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
