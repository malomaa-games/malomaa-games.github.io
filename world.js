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
    { id: 'chair', stage: 2, ar: 'كرسي', cost: 300, emoji: '🪑' },
    { id: 'plant', stage: 2, ar: 'نبتة', cost: 350, emoji: '🪴' },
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


/* ---------- visual scene ---------- */
const SCENE_CSS = `
.scene{position:relative;width:100%;max-width:520px;margin:0 auto 12px;aspect-ratio:16/10;border-radius:18px;overflow:hidden;background:linear-gradient(#cfeaff 0%,#eaf7ff 54%,#e7f6dd 54%,#d3ecc0 100%)}
.scene .sun{position:absolute;top:7%;left:7%;width:11%;aspect-ratio:1;border-radius:50%;background:#ffd23f;box-shadow:0 0 16px #ffd23f99}
.scene .cloud{position:absolute;background:#ffffffcc;border-radius:999px}
.scene .cloud.c1{width:18%;height:6.5%;top:13%;right:14%}
.scene .cloud.c2{width:12%;height:4.5%;top:24%;left:30%}
.scene .tree{position:absolute;bottom:25%;line-height:1;filter:drop-shadow(0 2px 2px #00000022)}
.scene .tree.t1{left:5%;font-size:26px}
.scene .tree.t2{right:6%;bottom:24%;font-size:21px}
.scene .fence{position:absolute;left:0;right:0;bottom:22.5%;height:10px;background:repeating-linear-gradient(90deg,#cfae83 0 5px,transparent 5px 13px);border-top:2px solid #c19a6b;opacity:.9}
.scene .shadow{position:absolute;left:50%;transform:translateX(-50%);bottom:24.5%;width:38%;height:9px;background:#0000001f;border-radius:50%}
.scene .house{position:absolute;left:50%;transform:translateX(-50%);bottom:27%;width:46%}
.scene .roof{width:112%;margin-left:-6%;height:0;padding-bottom:30%;background:#7c3aed;clip-path:polygon(50% 0,100% 100%,0 100%)}
.scene .walls{position:relative;width:88%;margin:0 auto;height:78px;background:#fff7ec;border:2px solid #d9c7ad;border-top:0;border-radius:0 0 9px 9px}
.scene .window{position:absolute;top:11px;right:11%;width:24px;height:22px;background:#dff1ff;border:2px solid #b99f7d;border-radius:3px;box-shadow:inset 0 0 6px #8fcdf0}
.scene .window:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:1px;background:#b99f7d}
.scene .window:before{content:"";position:absolute;top:50%;left:0;right:0;height:1px;background:#b99f7d}
.scene .doorway{position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:28px;height:44px;background:#2b1a0e;border-radius:5px 5px 0 0}
.scene .door{position:absolute;bottom:0;left:calc(50% + 14px);width:20px;height:42px;background:#c8901a;border-radius:3px;transform:skewY(-9deg);box-shadow:-1px 0 0 #8a5f11 inset}
.scene .hero{position:absolute;bottom:1px;left:50%;transform:translateX(-50%);font-size:32px;line-height:1;z-index:3;filter:drop-shadow(0 2px 2px #00000022)}
.scene .hero .fit{font-size:15px;vertical-align:top}
.scene .d{position:absolute;line-height:1;z-index:2;filter:drop-shadow(0 1px 1px #00000018)}
.scene .d.rug{left:14%;bottom:2px;font-size:19px}
.scene .d.lamp{left:7%;top:-4px;font-size:17px}
.scene .d.chair{right:8%;bottom:2px;font-size:17px}
.scene .d.plant{left:26%;bottom:2px;font-size:15px}
.scene .d.clock{right:6%;top:9px;font-size:15px}
.scene .d.painting{left:50%;top:9px;transform:translateX(-50%);font-size:15px}
.scene .out{position:absolute;line-height:1;z-index:2}
.scene .out.pool{left:3%;bottom:5%;font-size:21px}
.scene .out.fountain{right:3%;bottom:5%;font-size:21px}
.scene .yard{position:absolute;left:0;right:0;bottom:0;height:22%;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:5px 6px}
.scene .yard .p{position:relative;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(180deg,#a9744f,#a9744f 6px,#9d6a46 6px,#9d6a46 12px);border-radius:8px;font-size:19px;box-shadow:inset 0 -3px 0 #7f5334}
.scene .yard .p .bar{position:absolute;left:10%;right:10%;bottom:4px;height:3px;background:#00000026;border-radius:2px;overflow:hidden}
.scene .yard .p .bar i{display:block;height:100%;background:#ffd23f}
.scene .yard .p.ready{background:repeating-linear-gradient(180deg,#7fb356,#7fb356 6px,#6ea347 6px,#6ea347 12px);animation:pulse 1.7s ease-in-out infinite}
.scene .yard .p.ready:after{content:"✨";position:absolute;top:-2px;right:2px;font-size:11px}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
.scene.s0 .roof{background:#a9744f;padding-bottom:42%}
.scene.s0 .walls{height:48px;background:#e9d9c4}
.scene.s3 .walls{height:100px}
.scene.s4 .walls{height:108px;background:#fff3d6;border-color:#e0b64a}
.scene.s4 .roof{background:#ffd23f}
.scene .tag{position:absolute;top:7px;right:9px;background:#2b1055cc;color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;z-index:4}
@media (max-width:420px){.scene .walls{height:64px}.scene .scene .hero{font-size:28px}}
`;
let cssInjected = false;
function injectSceneCss() {
  if (cssInjected || document.getElementById('mm-scene-css')) { cssInjected = true; return; }
  const st = document.createElement('style');
  st.id = 'mm-scene-css';
  st.textContent = SCENE_CSS;
  document.head.appendChild(st);
  cssInjected = true;
}
function sceneHTML() {
  const house = W.houses[world.house || 0] || W.houses[0];
  const ch = W.chars.find(c => c.id === world.char) || W.chars[0];
  const outfit = W.outfits.find(o => o.id === (world.outfit || 'plain')) || W.outfits[0];
  const owned = id => !!(world.decor && world.decor[id]);
  const inside = ['clock', 'painting', 'lamp', 'rug', 'chair', 'plant']
    .filter(owned)
    .map(id => {
      const d = W.decor.find(x => x.id === id) || { emoji: '' };
      return `<span class="d ${id}" title="${esc(d.ar || '')}">${d.emoji}</span>`;
    }).join('');
  const outside = ['pool', 'fountain'].filter(owned).map(id => {
    const d = W.decor.find(x => x.id === id) || { emoji: '' };
    return `<span class="out ${id}" title="${esc(d.ar || '')}">${d.emoji}</span>`;
  }).join('');
  let plots = '';
  for (let i = 0; i < 4; i++) {
    const p = world.plots && world.plots['p' + i];
    if (!p) { plots += '<div class="p"></div>'; continue; }
    const sd = W.seeds.find(x => x.id === p.seed) || W.seeds[0];
    const ready = p.ready <= Date.now();
    const frac = Math.max(0, Math.min(1, (Date.now() - p.at) / Math.max(1, p.ready - p.at)));
    const cls = ready ? 'ready' : frac < 0.4 ? 'g1' : 'g2';
    const glyph = ready ? sd.emoji : frac < 0.4 ? '🌱' : '🌿';
    plots += `<div class="p ${cls}" title="${esc(sd.ar)}">${glyph}<span class="bar"><i style="width:${Math.round(frac * 100)}%"></i></span></div>`;
  }
  return `<div class="scene s${world.house || 0}">
    <div class="sun"></div>
    <div class="cloud c1"></div><div class="cloud c2"></div>
    <div class="tag">${esc(house.ar)}</div>
    <span class="tree t1">🌳</span><span class="tree t2">🌲</span>
    <div class="shadow"></div>
    <div class="house">
      <div class="roof"></div>
      <div class="walls">
        <div class="window"></div>
        ${inside}
        <div class="doorway"></div>
        <div class="door"></div>
        <div class="hero">${ch.emoji}<span class="fit">${outfit.emoji}</span></div>
      </div>
    </div>
    ${outside}
    <div class="fence"></div>
    <div class="yard">${plots}</div>
  </div>`;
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
  let h = `<div class="card">${sceneHTML()}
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

  h += `<div class="card"><b>المزرعة</b><div class="plots">`;
  for (let i = 0; i < 4; i++) {
    const p = world.plots['p' + i];
    if (!p) {
      h += `<div class="plot"><div class="em">🟫</div><div class="t">أرض فاضية</div>
        ${W.seeds.map(s => `<button type="button" class="ghost" data-plant="${i}:${s.id}" ${coins < s.cost ? 'disabled' : ''}>${s.emoji} ${esc(s.ar)} · ${num(s.cost)}</button>`).join('')}
      </div>`;
    } else {
      const seed = W.seeds.find(s => s.id === p.seed) || W.seeds[0];
      const left = p.ready - Date.now();
      if (left > 0) {
        const m = Math.floor(left / 60000), s2 = Math.floor((left % 60000) / 1000);
        h += `<div class="plot"><div class="em">🌱</div><div class="t">${esc(seed.ar)}</div><div class="s">فاضل ${num(m)}:${String(s2).padStart(2, '0')}</div></div>`;
      } else {
        h += `<div class="plot"><div class="em">${seed.emoji}</div><div class="t">جاهز للحصاد</div>
          <button type="button" data-harvest="${i}">احصد وابيع · ${num(seed.sell)}</button></div>`;
      }
    }
  }
  h += `</div><p class="tiny" style="margin-top:10px">البذرة السريعة بتنضج في ٥ دقايق، الوسط في ساعة، الغالية في ٣ ساعات. الحصاد بيبيع أوتوماتيك.</p></div>`;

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
