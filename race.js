/* ===================================================================
   كورنيش — سباق الإسكندرية. three.js, no build step.
   Assets: car models (CC0, mint.gg), asphalt (CC0, Poly Haven).
   =================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/* ---------- constants ---------- */
const SEG = 8, ROWS = 96, VIEW = SEG * ROWS;   // road strip: 768 m of geometry
const LANE_W = 3.6, ROAD_HALF = 5.4;
const WALK_R = 8.6, WALK_L = -9.4;
const SEA_Y = -3.6;
const SUN_DIR = new THREE.Vector3(0.52, 0.20, -0.83).normalize();

/* ---------- renderer / scene / camera ---------- */
const canvas = document.getElementById('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const HAZE = new THREE.Color(0x2c3547);
scene.fog = new THREE.Fog(HAZE, 150, 600);

const camera = new THREE.PerspectiveCamera(64, 1, 0.4, 2000);
camera.position.set(0, 2.55, 0.4);
const camLook = new THREE.Vector3(0, 1.15, -16);
camera.lookAt(camLook);

/* ---------- sky ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: { value: SUN_DIR }, uHaze: { value: HAZE } },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    varying vec3 vP; uniform vec3 uSun; uniform vec3 uHaze;
    void main(){
      vec3 d = normalize(vP);
      float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
      float t = pow(clamp((d.y + 0.06) / 0.75, 0.0, 1.0), 0.85);
      vec3 low  = vec3(1.00, 0.62, 0.33);
      vec3 mid  = vec3(0.72, 0.40, 0.36);
      vec3 high = vec3(0.16, 0.22, 0.40);
      vec3 top  = vec3(0.06, 0.10, 0.24);
      vec3 col = mix(low, mid, smoothstep(0.0, 0.30, t));
      col = mix(col, high, smoothstep(0.18, 0.62, t));
      col = mix(col, top, smoothstep(0.55, 1.0, t));
      // below horizon: sea haze
      col = mix(vec3(0.30, 0.30, 0.36), col, smoothstep(-0.14, 0.02, d.y));
      float sd = max(dot(d, normalize(uSun)), 0.0);
      col += vec3(1.0, 0.78, 0.48) * pow(sd, 7.0) * 0.55;
      col += vec3(1.0, 0.90, 0.72) * pow(sd, 160.0) * 1.7;
      col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9985, 0.9995, sd) * 2.4;
      // thin warm band on the horizon
      col += vec3(1.0, 0.55, 0.25) * pow(1.0 - abs(d.y + 0.015) * 8.0, 6.0) * 0.35;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), skyMat);
sky.frustumCulled = false;
scene.add(sky);

/* environment reflections baked from a copy of the sky */
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), skyMat.clone());
envScene.add(envSky);
const envMap = pmrem.fromScene(envScene, 0, 1, 200).texture;
const ENV_I = 0.30;
/* env map deliberately unused: PMREM of this sky blows out every material. Lights only. */

/* ---------- lights ---------- */
const sun = new THREE.DirectionalLight(0xffd8b0, 2.1);
sun.position.copy(SUN_DIR).multiplyScalar(120);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 260;
sun.shadow.bias = -0.0009;
sun.shadow.normalBias = 0.035;
scene.add(sun);
scene.add(sun.target);

const hemi = new THREE.HemisphereLight(0xa8bede, 0x4a3a2c, 1.15);
scene.add(hemi);
const fill = new THREE.DirectionalLight(0x86a4d8, 0.30);
fill.position.set(-60, 40, 30);
scene.add(fill);
/* Night, but readable: a soft ambient floor plus a small pool of point lights
   that ride the nearest lamp posts, so the road and lane lines are always
   visible without lighting every post (that costs frames). */
const ambient = new THREE.AmbientLight(0xb9c7e6, 0.42);
scene.add(ambient);
const lampLights = [];
for (let i = 0; i < 3; i++) {
  const pl = new THREE.PointLight(0xffcf95, 0, 30, 1.5);
  pl.visible = false;
  scene.add(pl);
  lampLights.push(pl);
}
/* Headlights on the player's car. */
const head = new THREE.SpotLight(0xfff3d6, 0, 70, 0.62, 0.5, 1.0);
head.position.set(0, 1.2, -6);
scene.add(head);
scene.add(head.target);

/* ---------- the Corniche curve ---------- */
function roadX(s) { return 16 * Math.sin(s * 0.0034) + 5.5 * Math.sin(s * 0.0089 + 1.7); }
let playerS = 0, baseX = 0;

/* ---------- ribbons that follow the curve ---------- */
const strips = [];
function makeRibbon(x1, y1, x2, y2, mat, lenRepeat) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((ROWS + 1) * 2 * 3);
  const uv = new Float32Array((ROWS + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= ROWS; i++) {
    const v = i * SEG / (lenRepeat || 8);
    uv[(i * 2) * 2] = 0; uv[(i * 2) * 2 + 1] = v;
    uv[(i * 2 + 1) * 2] = 1; uv[(i * 2 + 1) * 2 + 1] = v;
    if (i < ROWS) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  /* flat normals from the ribbon's own cross-section */
  const dx = x2 - x1, dy = y2 - y1, dl = Math.hypot(dx, dy) || 1;
  let nx = -dy / dl, ny = dx / dl;
  if (Math.abs(dy) < 0.001 && ny < 0) { nx = 0; ny = 1; }
  const nor = new Float32Array((ROWS + 1) * 2 * 3);
  for (let i2 = 0; i2 <= ROWS; i2++) { nor[i2 * 6] = nx; nor[i2 * 6 + 1] = ny; nor[i2 * 6 + 2] = 0; nor[i2 * 6 + 3] = nx; nor[i2 * 6 + 4] = ny; nor[i2 * 6 + 5] = 0; }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  if (mat) { mat.side = THREE.DoubleSide; }
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.receiveShadow = true;
  scene.add(m);
  const st = { mesh: m, x1, y1, x2, y2 };
  strips.push(st);
  return st;
}
function updateStrips() {
  for (const st of strips) {
    const p = st.mesh.geometry.attributes.position.array;
    for (let i = 0; i <= ROWS; i++) {
      const xo = roadX(playerS + i * SEG) - baseX, z = -i * SEG, o = i * 6;
      p[o] = xo + st.x1; p[o + 1] = st.y1; p[o + 2] = z;
      p[o + 3] = xo + st.x2; p[o + 4] = st.y2; p[o + 5] = z;
    }
    st.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

/* ---------- small canvas-texture helpers ---------- */
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, repX, repY) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX || 1, repY || 1);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function loadTex(url) {
  return new Promise((res) => {
    new THREE.TextureLoader().load(url, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.colorSpace = THREE.SRGBColorSpace;
      res(t);
    }, undefined, () => res(null));
  });
}

/* ---------- water normal (procedural, tileable-ish) ---------- */
function waterNormalTex() {
  const n = 256, c = cvs(n, n), g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * n, y = Math.random() * n, r = 6 + Math.random() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dx = 128 + (Math.random() * 2 - 1) * 46, dy = 128 + (Math.random() * 2 - 1) * 46;
    gr.addColorStop(0, `rgba(${dx | 0},${dy | 0},255,.55)`);
    gr.addColorStop(1, 'rgba(128,128,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 26);
  return t;
}

/* ---------- dashed lane marking texture ---------- */
function dashTex() {
  const c = cvs(8, 256), g = c.getContext('2d');
  g.clearRect(0, 0, 8, 256);
  g.fillStyle = '#f6f2e4'; g.fillRect(0, 0, 8, 106);   // 3.3 m dash of a 8 m tile
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* ---------- facade textures ---------- */
const SHOP_NAMES = ['قهوة', 'مطعم', 'كافيه', 'فول وطعمية', 'عصير', 'بيتزا', 'سمك', 'حلويات'];
function facadeSet(variant) {
  const W2 = 512, H2 = 512, c = cvs(W2, H2), g = c.getContext('2d');
  const e = cvs(W2, H2), ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W2, H2);
  const tones = [['#d8cbb4', '#c6b79c'], ['#cbb9a4', '#b7a48c'], ['#e2d6c2', '#cfc0a8'], ['#b9a894', '#a4917a']];
  const [t1, t2] = tones[variant % tones.length];
  const grd = g.createLinearGradient(0, 0, 0, H2);
  grd.addColorStop(0, t1); grd.addColorStop(1, t2);
  g.fillStyle = grd; g.fillRect(0, 0, W2, H2);
  /* plaster mottling */
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '60,50,40'},${Math.random() * .05})`;
    g.fillRect(Math.random() * W2, Math.random() * H2, 2 + Math.random() * 5, 2 + Math.random() * 5);
  }
  /* floor bands */
  const floors = 5, fh = H2 / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    g.fillStyle = 'rgba(90,74,58,.14)'; g.fillRect(0, y + fh - 5, W2, 5);
    const cols = 4, cw = W2 / cols;
    for (let i2 = 0; i2 < cols; i2++) {
      const x = i2 * cw + cw * 0.22, wW = cw * 0.56, wY = y + fh * 0.22, wH = fh * 0.44;
      /* window reveal + glass */
      g.fillStyle = 'rgba(60,48,36,.55)'; g.fillRect(x - 5, wY - 5, wW + 10, wH + 10);
      const lit = Math.random() < 0.55;
      const gl = g.createLinearGradient(x, wY, x, wY + wH);
      if (lit) { gl.addColorStop(0, '#ffdca8'); gl.addColorStop(1, '#e8a860'); }
      else { gl.addColorStop(0, '#33414f'); gl.addColorStop(.55, '#22303c'); gl.addColorStop(1, '#2b3a48'); }
      g.fillStyle = gl; g.fillRect(x, wY, wW, wH);
      if (lit) { ge.fillStyle = 'rgba(255,196,120,.92)'; ge.fillRect(x, wY, wW, wH); }
      /* shutters */
      if (Math.random() < 0.5) {
        const sw = wW * 0.5;
        g.fillStyle = ['#3f5a48', '#5a4632', '#2f4456'][variant % 3];
        g.fillRect(x - sw * 0.9, wY, sw * 0.82, wH);
        g.fillRect(x + wW + sw * 0.08, wY, sw * 0.82, wH);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
        for (let k = 1; k < 7; k++) {
          const yy = wY + (wH / 7) * k;
          g.beginPath(); g.moveTo(x - sw * 0.9, yy); g.lineTo(x - sw * 0.08, yy);
          g.moveTo(x + wW + sw * 0.08, yy); g.lineTo(x + wW + sw * 0.9, yy); g.stroke();
        }
      }
      /* balcony */
      if (f > 0 && Math.random() < 0.65) {
        g.fillStyle = 'rgba(40,32,24,.55)'; g.fillRect(x - cw * 0.16, wY + wH + 4, wW + cw * 0.32, 7);
        g.fillStyle = 'rgba(210,205,195,.55)';
        for (let k = 0; k < 10; k++) g.fillRect(x - cw * 0.16 + k * ((wW + cw * 0.32) / 10), wY + wH - 12, 2.5, 16);
        g.fillRect(x - cw * 0.16, wY + wH - 14, wW + cw * 0.32, 3);
      }
      /* AC unit */
      if (Math.random() < 0.35) { g.fillStyle = '#d9d9d2'; g.fillRect(x + wW * 0.62, wY + wH + 10, 22, 15); }
    }
  }
  /* ground floor: shops */
  const gy = H2 - fh * 0.92;
  g.fillStyle = '#2a2118'; g.fillRect(0, gy, W2, H2 - gy);
  for (let i3 = 0; i3 < 4; i3++) {
    const x = i3 * (W2 / 4) + 12, wS = W2 / 4 - 24;
    const sg = g.createLinearGradient(x, gy, x, H2);
    sg.addColorStop(0, '#1a2732'); sg.addColorStop(1, '#0f1a22');
    g.fillStyle = sg; g.fillRect(x, gy + 26, wS, H2 - gy - 30);
    g.fillStyle = 'rgba(255,214,150,.10)'; g.fillRect(x, gy + 26, wS, H2 - gy - 30);
    ge.fillStyle = 'rgba(255,200,130,.30)'; ge.fillRect(x, gy + 26, wS, H2 - gy - 30);
  }
  return { map: tex(c, 1, 1), emissive: tex(e, 1, 1) };
}

/* ---------- sign textures ---------- */
function signTex(text, hue) {
  const c = cvs(256, 64), g = c.getContext('2d');
  g.fillStyle = '#0b1218'; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = hue; g.lineWidth = 3; g.strokeRect(3, 3, 250, 58);
  g.fillStyle = hue; g.font = 'bold 34px "Noto Naskh Arabic", Tahoma, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = hue; g.shadowBlur = 14;
  g.fillText(text, 128, 34);
  return tex(c, 1, 1);
}

/* ---------- palm sprite-ish geometry ---------- */
function frondTexture() {
  const c = cvs(128, 128), g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = '#2f4a24'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(6, 122); g.quadraticCurveTo(60, 96, 122, 10); g.stroke();
  for (let i = 0; i < 22; i++) {
    const t = i / 22, x = 6 + t * 116, y = 122 - t * 112;
    g.strokeStyle = i % 2 ? '#365a28' : '#28401f'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + 16, y - 4, x + 20 + Math.random() * 8, y + 16 - t * 8);
    g.stroke();
  }
  const t2 = new THREE.CanvasTexture(c);
  t2.colorSpace = THREE.SRGBColorSpace;
  return t2;
}

/* ---------- build the world ---------- */
let roadMat, sea, glowTex;
const buildings = [], palms = [], lamps = [], shops = [];

function buildWorld(asphalt, asphaltN) {
  /* road */
  asphalt.repeat.set(1.6, 26);
  if (asphaltN) asphaltN.repeat.set(1.6, 26);
  roadMat = new THREE.MeshStandardMaterial({
    map: asphalt, normalMap: asphaltN || null, normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x9c9c9c, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.15
  });
  makeRibbon(-ROAD_HALF, 0, ROAD_HALF, 0, roadMat, SEG * 26);
  /* lane markings */
  const dmat = new THREE.MeshStandardMaterial({ map: dashTex(), transparent: true, roughness: .6, metalness: 0, emissive: 0x222222 });
  dmat.map.repeat.set(1, 1);
  makeRibbon(-1.8 - 0.075, 0.012, -1.8 + 0.075, 0.012, dmat, 8);
  makeRibbon(1.8 - 0.075, 0.012, 1.8 + 0.075, 0.012, dmat, 8);
  const emat = new THREE.MeshStandardMaterial({ color: 0xf2eee0, roughness: .65, metalness: 0 });
  makeRibbon(-5.02, 0.012, -4.88, 0.012, emat, 8);
  makeRibbon(4.88, 0.012, 5.02, 0.012, emat, 8);

  /* sidewalks */
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: .95, metalness: 0 });
  makeRibbon(ROAD_HALF, 0.16, WALK_R, 0.16, walkMat, 4);
  makeRibbon(WALK_L, 0.16, -ROAD_HALF, 0.16, walkMat, 4);
  /* kerb faces */
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xa39a8c, roughness: .9, metalness: 0 });
  makeRibbon(ROAD_HALF, 0, ROAD_HALF, 0.16, kerbMat, 4);
  makeRibbon(-ROAD_HALF, 0.16, -ROAD_HALF, 0, kerbMat, 4);

  /* sea wall on the right, then the sea below it */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xa8a094, roughness: .92, metalness: 0 });
  makeRibbon(WALK_R, 0.16, WALK_R, 1.12, wallMat, 4);         // inner face
  makeRibbon(WALK_R + 0.55, 1.12, WALK_R, 1.12, wallMat, 4);  // cap
  makeRibbon(WALK_R + 0.55, 1.12, WALK_R + 0.55, SEA_Y, wallMat, 4); // outer face down to the water
  /* railing */
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: .55, metalness: .55 });
  makeRibbon(WALK_R + 0.2, 1.12, WALK_R + 0.2, 1.55, railMat, 4);

  /* land behind the left sidewalk */
  const landMat = new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 1, metalness: 0 });
  makeRibbon(WALK_L, 0.16, WALK_L - 60, 0.16, landMat, 20);

  /* sea */
  const wn = waterNormalTex();
  sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x14384f, roughness: 0.10, metalness: 0.10, envMapIntensity: 1.35,
      normalMap: wn, normalScale: new THREE.Vector2(0.28, 0.28)
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(120, SEA_Y, -260);
  scene.add(sea);

  /* facades */
  const sets = [0, 1, 2, 3].map(facadeSet);
  /* buildings along the left */
  for (let i = 0; i < 26; i++) {
    const v = i % 4, set = sets[v];
    const h = 10 + (i * 37 % 5) * 3.2, w = 16 + (i * 53 % 3) * 6, d = 14;
    const map = set.map.clone(); map.needsUpdate = true;
    const em = set.emissive.clone(); em.needsUpdate = true;
    map.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(h / 9)));
    em.repeat.copy(map.repeat);
    const mat = new THREE.MeshStandardMaterial({
      map, emissiveMap: em, emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0.85,
      roughness: .92, metalness: 0, envMapIntensity: 0.25
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    buildings.push({ mesh: m, s: i * 22, x: -15 - (i % 3) * 3.5, w, h, d });
  }
  /* palms + lamps on the sea side and left */
  const fTex = frondTexture();
  const frondMat = new THREE.MeshStandardMaterial({ map: fTex, transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .9, metalness: 0 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4a34, roughness: .95, metalness: 0 });
  function makePalm() {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 6.4, 6), trunkMat);
    trunk.position.y = 3.2; trunk.castShadow = true; g.add(trunk);
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.5), frondMat);
      f.position.y = 6.3;
      f.rotation.y = i * (Math.PI * 2 / 9);
      f.rotation.z = -0.42 - Math.random() * 0.2;
      f.translateX(1.7);
      f.castShadow = true;
      g.add(f);
    }
    scene.add(g);
    return g;
  }
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: .6, metalness: .5 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffca7a, emissiveIntensity: 2.6, roughness: .4 });
  function makeLamp() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 6), poleMat);
    pole.position.y = 3.1; g.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 5), poleMat);
    arm.rotation.z = Math.PI / 2; arm.position.set(0.55, 6.1, 0); g.add(arm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), headMat);
    head.position.set(1.05, 6.0, 0); g.add(head);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffca7a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 }));
    glow.scale.set(3.2, 3.2, 1); glow.position.set(1.05, 6.0, 0); g.add(glow);
    scene.add(g);
    return g;
  }
  for (let i = 0; i < 16; i++) {
    const p = makePalm(); palms.push({ mesh: p, s: 12 + i * 46, x: WALK_R + 0.1, sc: .9 + (i % 3) * .18 });
  }
  for (let i = 0; i < 14; i++) {
    const l = makeLamp(); lamps.push({ mesh: l, s: 8 + i * 52, x: WALK_R - 1.1 });
  }
  for (let i = 0; i < 14; i++) {
    const l = makeLamp(); l.rotation.y = Math.PI; lamps.push({ mesh: l, s: 30 + i * 52, x: -ROAD_HALF - 1.4 });
  }
  /* shop awnings + signs on the left */
  const awningCols = [0xb03a2e, 0x1f7a5c, 0xd8a02b, 0x2f5ea8, 0x8a4f9e];
  for (let i = 0; i < 18; i++) {
    const grp = new THREE.Group();
    const aw = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.06, 4.6),
      new THREE.MeshStandardMaterial({ color: awningCols[i % 5], roughness: .8 })
    );
    aw.position.set(-WALK_L * -1 + 0, 0, 0);
    aw.position.set(-9.0, 3.1, 0);
    aw.rotation.z = -0.22;
    grp.add(aw);
    const st = signTex(SHOP_NAMES[i % SHOP_NAMES.length], ['#ffd23f', '#57e0c8', '#ff8f6b', '#9fd0ff'][i % 4]);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: st, transparent: false }));
    sign.position.set(-8.9, 3.75, 0);
    sign.rotation.y = Math.PI / 2;
    grp.add(sign);
    scene.add(grp);
    shops.push({ mesh: grp, s: 20 + i * 31 });
  }
}

/* ---------- place the world each frame ---------- */
function placeWorld() {
  baseX = roadX(playerS);
  updateStrips();
  for (const b of buildings) {
    let d = b.s - playerS;
    if (d < -40) { b.s += 26 * 22; d = b.s - playerS; }
    b.mesh.position.set(roadX(b.s) - baseX + b.x, b.h / 2, -d);
    b.mesh.visible = d > -30 && d < 700;
  }
  for (const p of palms) {
    let d = p.s - playerS;
    if (d < -20) { p.s += 16 * 46; d = p.s - playerS; }
    p.mesh.position.set(roadX(p.s) - baseX + p.x, 0.16, -d);
    p.mesh.scale.setScalar(p.sc);
    p.mesh.visible = d > -14 && d < 500;
  }
  for (const l of lamps) {
    let d = l.s - playerS;
    if (d < -20) { l.s += 14 * 52; d = l.s - playerS; }
    l.mesh.position.set(roadX(l.s) - baseX + l.x, 0.16, -d);
    l.mesh.visible = d > -14 && d < 460;
  }
  for (const sh of shops) {
    let d = sh.s - playerS;
    if (d < -20) { sh.s += 18 * 31; d = sh.s - playerS; }
    sh.mesh.position.set(roadX(sh.s) - baseX, 0.16, -d);
    sh.mesh.visible = d > -14 && d < 320;
  }
  /* keep the three lamp lights on the nearest posts ahead of the player */
  const near = [];
  for (const l of lamps) {
    const d = l.s - playerS;
    if (d < -6 || d > 70) continue;
    near.push({ d, l });
  }
  near.sort((a, b) => a.d - b.d);
  for (let i = 0; i < lampLights.length; i++) {
    const pl = lampLights[i];
    const e = near[i];
    if (!e) { pl.visible = false; pl.intensity = 0; continue; }
    pl.visible = true;
    pl.position.set(e.l.mesh.position.x + (e.l.x > 0 ? -1.0 : 1.0), 5.6, e.l.mesh.position.z);
    pl.intensity = 34;
    pl.distance = 30;
  }
  if (playerCar) {
    head.position.set(G.lateral, 1.15, -5.6);
    head.target.position.set(G.lateral, 0.1, -40);
    head.target.updateMatrixWorld();
    head.intensity = 110;
  }
  sea.position.z = -260;
  sun.position.copy(SUN_DIR).multiplyScalar(120).add(new THREE.Vector3(0, 0, -40));
  sun.target.position.set(0, 0, -40);
}

/* ---------- cars ---------- */
const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const carCache = {};
const CAR_LEN = {
  '1980s-boxy-sedan': 4.5, '1980s-boxy-hatchback': 3.9, 'white-taxi-sedan': 4.6, 'blue-minivan': 5.1,
  '1990s-family-sedan': 4.6, 'compact-pickup-truck': 4.9, 'black-crossover-suv': 4.7, 'bmw_m6': 5.0,
  'porsche911': 4.5, '1960s-fastback-coupe': 4.8, 'egyptian-microbus': 5.2, 'indian-auto-rickshaw': 2.7,
  'motorcycle-taxi-with-rider': 2.2, 'delivery-motorcycle-with-box': 2.2, 'city-transit-bus': 11.5,
  'beige-sedan-car': 4.6, 'yellow-taxi-cab': 4.6
};
const CAR_FLIP = {};   // filled after the first visual check

/* The CC-BY models from get3dmodels.com ship stray geometry (a warped
   steering mesh 3.8m tall in the BMW, an 88k-tri plane 5.4m wide in the
   Porsche, flat shadow planes). It is invisible on screen but it wrecks the
   bounding box, which is what sizes and frames the car. Measure only
   car-plausible meshes. */
function carBox(obj) {
  const box = new THREE.Box3(), tmp = new THREE.Box3(), s = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    tmp.setFromObject(o);
    tmp.getSize(s);
    if (!isFinite(s.x) || !isFinite(s.y) || !isFinite(s.z)) return;
    if (s.y > 2.4) return;
    if (Math.max(s.x, s.y, s.z) > 6.5) return;
    const tri = o.geometry.index ? o.geometry.index.count / 3 : (o.geometry.attributes.position ? o.geometry.attributes.position.count / 3 : 0);
    if (Math.min(s.x, s.y, s.z) < 0.02 && tri <= 8) return;
    box.union(tmp);
  });
  if (box.isEmpty()) box.setFromObject(obj);
  return box;
}

function loadCar(id) {
  if (carCache[id]) return carCache[id];
  carCache[id] = new Promise((res) => {
    gltfLoader.load('cars/' + id + '.glb', (g) => {
      const root = g.scene;
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = false;
          const mm2 = o.material;
          if (mm2) {
            mm2.envMapIntensity = 0.55;
            if (mm2.metalness !== undefined && mm2.metalness > 0.75) mm2.metalness = 0.35;
            if (mm2.roughness !== undefined && mm2.roughness > 0.8) mm2.roughness = 0.42;
            mm2.needsUpdate = true;
          }
        }
      });
      /* centre, orient, then normalise from the box of the finished wrapper.
         Measuring before the rotation and scale left some models (the CC-BY
         BMW and Porsche) far too large and floating, which cropped them in the
         garage cards. */
      /* the CC-BY exports carry stray geometry: a warped steering mesh 3.85m
         tall and open-door panels in the BMW, an 88k-triangle plane 5.4m wide
         and a flat shadow plane in the Porsche. It is invisible on screen but
         it covers the preview frame and wrecks the bounding box. */
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const mb = new THREE.Box3().setFromObject(o);
        const ms = mb.getSize(new THREE.Vector3());
        const tri = o.geometry.index ? o.geometry.index.count / 3 : (o.geometry.attributes.position ? o.geometry.attributes.position.count / 3 : 0);
        if (ms.y > 2.6 || ms.x > 2.6 || Math.max(ms.x, ms.y, ms.z) > 6.2 || (Math.min(ms.x, ms.y, ms.z) < 0.02 && tri <= 8)) o.visible = false;
      });
      const box = carBox(root);
      const size = box.getSize(new THREE.Vector3());
      root.position.sub(box.getCenter(new THREE.Vector3()));
      if (size.x > size.z) root.rotation.y = -Math.PI / 2;
      if (CAR_FLIP[id]) root.rotation.y += Math.PI;
      const wrap = new THREE.Group();
      wrap.add(root);
      wrap.updateMatrixWorld(true);
      const b2 = carBox(wrap);
      const s2 = b2.getSize(new THREE.Vector3());
      const target = CAR_LEN[id] || 4.6;
      const len2 = Math.max(s2.x, s2.z) || 1;
      const k = target / len2;
      wrap.scale.setScalar(k);
      wrap.position.y = (s2.y * k) / 2 * 0.98;
      wrap.userData.len = target;
      res(wrap);
    }, undefined, (e) => {
      /* A missing or broken .glb used to leave the previous car on screen with
         no explanation, so a pick could silently keep the old model. Fall back
         to the base car, keep physics and model in step, and say so. */
      console.warn('car load fail', id, e);
      if (id !== '1980s-boxy-sedan') {
        if (picked === id) picked = '1980s-boxy-sedan';
        if (playerCarId === id) playerCarId = '1980s-boxy-sedan';
        try { toastLocal('موديل العربية مش موجود — بنلعب بالبديل'); } catch (err) { }
        loadCar('1980s-boxy-sedan').then((m) => res(m));
      } else {
        res(null);
      }
    });
  });
  return carCache[id];
}

/* ---------- traffic ---------- */
const TRAFFIC = [
  { id: 'egyptian-microbus', lane: 1, spd: [11, 17], w: 2.1, h: 2.4 },
  { id: 'indian-auto-rickshaw', lane: 2, spd: [7, 12], w: 1.5, h: 1.8 },
  { id: 'delivery-motorcycle-with-box', lane: 0, spd: [13, 19], w: 0.9, h: 1.7 },
  { id: 'beige-sedan-car', lane: 1, spd: [16, 23], w: 1.9, h: 1.5 },
  { id: 'yellow-taxi-cab', lane: 2, spd: [15, 22], w: 1.9, h: 1.5 },
  { id: 'city-transit-bus', lane: 1, spd: [9, 13], w: 2.5, h: 3.2 },
  { id: 'compact-pickup-truck', lane: 0, spd: [14, 20], w: 2.0, h: 1.9 }
];
const traffic = [];
let playerCar = null, playerCarId = '1980s-boxy-sedan';

/* Lanes occupied at a point on the road: a car counts as blocking its lane
   from GAP_BEHIND metres before its bumper to GAP_AHEAD metres after it. */
const GAP_BEHIND = 9, GAP_AHEAD = 15;
function lanesBlockedAt(s) {
  const set = new Set();
  for (const t of traffic) {
    if (Math.abs(t.s - s) <= (t.s < s ? GAP_AHEAD : GAP_BEHIND)) set.add(t.lane);
  }
  return set;
}
function laneFreeAt(s, lane) {
  for (const t of traffic) {
    if (t.lane !== lane) continue;
    if (Math.abs(t.s - s) < 34) return false;
  }
  return true;
}
function spawnTraffic(model, kind) {
  /* Try a few spots and keep one that leaves at least one lane open, with room
     to change lanes into it. Placing blindly used to close all three lanes and
     made the run unwinnable. */
  let pick = null;
  for (let attempt = 0; attempt < 14; attempt++) {
    const s = playerS + 150 + Math.random() * 330;
    const lane = (Math.random() * 3) | 0;
    if (!laneFreeAt(s, lane)) continue;
    const blocked = lanesBlockedAt(s);
    blocked.add(lane);
    if (blocked.size > 2) continue;            /* one lane must stay open */
    let free = 0;
    for (let l = 0; l < 3; l++) if (!blocked.has(l) && laneFreeAt(s, l)) free++;
    if (free < 1) continue;
    pick = { s, lane };
    break;
  }
  if (!pick) return null;
  const g = model.clone(true);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(g);
  const t = {
    mesh: g, kind,
    s: pick.s,
    lane: pick.lane,
    v: kind.spd[0] + Math.random() * (kind.spd[1] - kind.spd[0]),
    w: kind.w, h: kind.h,
    bob: Math.random() * 6.28
  };
  traffic.push(t);
  return t;
}
/* Cars run at different speeds, so gaps close up over time. Anywhere ahead
   that is still in the distance (not yet visible) gets opened again by easing
   the newest car back; nothing is moved in view. */
function keepLaneOpen() {
  /* Scan the road ahead, not just each car's own position: three cars in
     different lanes can shut a point between them even when no single car sits
     on it. When that happens, ease the middle car back and push the front one
     on until the gap reopens. Nothing is teleported, so it stays smooth. */
  for (let s = playerS + 110; s <= playerS + 430; s += 4) {
    const blocked = lanesBlockedAt(s);
    if (blocked.size < 3) continue;
    const near = traffic.filter((t) => Math.abs(t.s - s) < 20);
    if (near.length < 3) continue;
    near.sort((a, b) => a.s - b.s);
    near[1].v = Math.max(4, near[1].v * 0.55);
    near[near.length - 1].v = Math.min(32, near[near.length - 1].v * 1.3);
    break;
  }
}
function placeTraffic() {
  for (const t of traffic) {
    const d = t.s - playerS;
    const xo = roadX(t.s) - baseX;
    const laneX = (t.lane - 1) * LANE_W;
    t.mesh.position.set(xo + laneX, 0, -d);
    t.mesh.rotation.y = Math.atan2(roadX(t.s + 2) - roadX(t.s), 2) * -1;
    t.mesh.visible = d > -30 && d < 420;
  }
}

/* ---------- glow sprite ---------- */
function makeGlow() {
  const c = cvs(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,240,210,.95)'); gr.addColorStop(.35, 'rgba(255,200,130,.35)'); gr.addColorStop(1, 'rgba(255,180,110,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

let MM = null;

/* ---------- game state ---------- */
const G = {
  state: 'title', speed: 0, top: 0, lateral: 0, lateralV: 0, dist: 0,
  nitro: 1, boosting: false, brake: false, passed: 0, t: 0, crash: false, best: 0,
  shake: 0, fov: 64, ready: false, mock: false, timeScale: 1
};
const CARSPEC = {
  '1980s-boxy-sedan': { top: 150, grip: 1.00, nitro: 0.55, acc: 9.0 },
  '1980s-boxy-hatchback': { top: 142, grip: 1.05, nitro: 0.50, acc: 8.0 },
  'white-taxi-sedan': { top: 165, grip: 1.02, nitro: 0.62, acc: 9.6 },
  'blue-minivan': { top: 158, grip: 0.92, nitro: 0.70, acc: 9.2 },
  '1990s-family-sedan': { top: 178, grip: 1.00, nitro: 0.66, acc: 10.4 },
  'compact-pickup-truck': { top: 172, grip: 0.88, nitro: 0.72, acc: 9.8 },
  'black-crossover-suv': { top: 196, grip: 0.96, nitro: 0.78, acc: 11.6 },
  'bmw_m6': { top: 235, grip: 0.87, nitro: 0.86, acc: 13.8 },
  'porsche911': { top: 252, grip: 0.84, nitro: 0.93, acc: 14.9 },
  '1960s-fastback-coupe': { top: 258, grip: 0.74, nitro: 0.96, acc: 15.4 }
};
function spec() { return CARSPEC[playerCarId] || CARSPEC['1980s-boxy-sedan']; }

/* ---------- input ---------- */
let dragX = null, dragV = 0;
/* Steering is positional, not delta-based: a finger at x maps to a lateral
   target offset from where the drag started, so a drag across half the screen
   moves the car across half the road. Delta-per-event input gave ~0.02 of
   steer per frame and the car barely moved. */
let steerTarget = null, steerStartX = 0, steerStartLat = 0;
function steerLimit() { return ROAD_HALF - 1.1; }
function beginDrag(x) {
  dragX = x; dragV = 0; steerStartX = x; steerStartLat = G.lateral; steerTarget = G.lateral;
}
function moveDrag(x) {
  if (dragX === null) return;
  dragX = x;
  const span = Math.max(1, window.innerWidth);
  const m = steerLimit();
  steerTarget = Math.max(-m, Math.min(m, steerStartLat + (x - steerStartX) / span * 3));
}
function endDrag() { dragX = null; steerTarget = null; }
canvas.addEventListener('touchstart', (e) => { beginDrag(e.touches[0].clientX); }, { passive: true });
canvas.addEventListener('touchmove', (e) => { moveDrag(e.touches[0].clientX); }, { passive: true });
canvas.addEventListener('touchend', endDrag, { passive: true });
canvas.addEventListener('touchcancel', endDrag, { passive: true });
canvas.addEventListener('mousedown', (e) => { beginDrag(e.clientX); });
window.addEventListener('mousemove', (e) => { moveDrag(e.clientX); });
window.addEventListener('mouseup', endDrag);
const keys = {};
const pad = { left: false, right: false };
function wirePad() {
  const l = document.getElementById('stL'), r = document.getElementById('stR');
  if (!l || !r) return;
  const on = (el, k) => {
    const set = (v) => (e) => { e.preventDefault(); pad[k] = v; };
    el.addEventListener('touchstart', set(true), { passive: false });
    el.addEventListener('touchend', set(false), { passive: false });
    el.addEventListener('touchcancel', set(false), { passive: false });
    el.addEventListener('mousedown', set(true));
    el.addEventListener('mouseup', set(false));
    el.addEventListener('mouseleave', set(false));
  };
  on(l, 'left'); on(r, 'right');
  const br = document.getElementById('brk');
  if (br) {
    const set = (v) => (e) => { e.preventDefault(); G.brake = v; br.classList.toggle('on', v); };
    br.addEventListener('touchstart', set(true), { passive: false });
    br.addEventListener('touchend', set(false), { passive: false });
    br.addEventListener('touchcancel', set(false), { passive: false });
    br.addEventListener('mousedown', set(true));
    window.addEventListener('mouseup', set(false));
  }
}
wirePad();
window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

/* ---------- HUD ---------- */
const $ = (id) => document.getElementById(id);
const fmt = (n) => new Intl.NumberFormat('ar-EG').format(Math.round(n || 0));
function hud() {
  if (!$('dist')) return;
  $('dist').textContent = fmt(G.dist);
  $('spdNum').textContent = fmt(G.speed * 3.6);
  $('spdGear').textContent = G.speed > 0.1 ? (G.boosting ? 'NITRO' : 'D' + (1 + Math.min(5, Math.floor(G.speed / 12)))) : 'N';
  $('nitroFill').style.height = Math.round(G.nitro * 100) + '%';
  $('nitro').classList.toggle('on', G.boosting);
  if (MM && MM.coins) $('coinTop').textContent = fmt(MM.coins());
}

/* ---------- loop ---------- */
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  G.t += dt;
  if (G.state === 'play') step(dt);
  placeWorld();
  placeTraffic();
  keepLaneOpen();
  camera.fov += (G.fov - camera.fov) * Math.min(1, dt * 4);
  camera.updateProjectionMatrix();
  camera.position.x = G.lateral * 0.45 + Math.sin(G.t * 1.7) * 0.012 + (G.shake ? (Math.random() - .5) * G.shake : 0);
  camera.position.y = 2.55 + Math.sin(G.t * 3.1) * 0.008;
  camLook.set(G.lateral * 0.7, 1.15, -16);
  camera.lookAt(camLook);
  if (sea && sea.material.normalMap) {
    sea.material.normalMap.offset.y = (G.t * 0.02 + G.dist * 0.0025) % 1;
    sea.material.normalMap.offset.x = Math.sin(G.t * 0.1) * 0.02;
  }
  if (playerCar) {
    playerCar.position.x = G.lateral;
    /* the models load nose-toward +Z; the chase camera looks down -Z, so the
       car has to be turned to show its back. The per-frame steer angle is added
       to this base instead of replacing it. */
    playerCar.rotation.y = Math.PI - G.lateral * 0.055 + (G.lateralV || 0) * 0.02;
    playerCar.rotation.z = -G.lateral * 0.02;
  }
  renderer.render(scene, camera);
  hud();
}

/* ---------- simulation ---------- */
function step(dt) {
  const sp = spec();
  const top = sp.top / 3.6;
  const accel = sp.acc * 0.55;
  let target = top;
  if (G.boosting) target = top * 1.32;
  if (G.brake) {
    /* held brake: shed speed smoothly, release and it builds again */
    G.speed = Math.max(0, G.speed - 16 * dt);
    if (G.boosting) G.boosting = false;
  } else if (G.speed < target) G.speed = Math.min(target, G.speed + accel * dt);
  else G.speed = Math.max(target, G.speed - 8 * dt);
  G.top = Math.max(G.top, G.speed);

  /* nitro */
  if (G.boosting) {
    G.nitro = Math.max(0, G.nitro - dt * 0.34 * (0.6 + sp.nitro * 0.7));
    if (G.nitro <= 0) G.boosting = false;
  } else {
    G.nitro = Math.min(1, G.nitro + dt * 0.055);
  }

  /* steering */
  let steer = 0;
  if (keys['arrowleft'] || keys['a'] || pad.left) steer -= 1;
  if (keys['arrowright'] || keys['d'] || pad.right) steer += 1;
  const maxLat = ROAD_HALF - 1.1;
  if (steerTarget !== null) {
    /* finger position wins while a drag is active */
    const prev = G.lateral;
    G.lateral += (steerTarget - G.lateral) * Math.min(1, dt * 14);
    G.lateralV = (G.lateral - prev) / Math.max(dt, 1e-4);
  } else {
    steer += dragV;
    G.lateralV += steer * dt * 7.4 * sp.grip;
    G.lateralV *= Math.pow(0.0016, dt);
    G.lateral += G.lateralV * dt * 3.1;
  }
  dragV *= 0.72;
  if (G.lateral > maxLat) { G.lateral = maxLat; G.lateralV *= -0.2; }
  if (G.lateral < -maxLat) { G.lateral = -maxLat; G.lateralV *= -0.2; }

  playerS += G.speed * dt;
  G.dist += G.speed * dt;

  /* traffic */
  for (const t of traffic) {
    t.s += t.v * dt;
    if (!t.counted && t.s < playerS - 1) { t.counted = true; G.passed++; }
    const ds = t.s - playerS;
    const laneX = (t.lane - 1) * LANE_W;
    if (Math.abs(ds) < 3.6 + t.h * 0.2 && Math.abs(laneX - G.lateral) < (t.w / 2 + 0.92)) {
      crash();
    }
  }
  /* respawn traffic ahead */
  for (const t of traffic) {
    if (t.s < playerS - 70) {
      t.s = playerS + 190 + Math.random() * 260;
      t.lane = Math.floor(Math.random() * 3);
      t.v = t.kind.spd[0] + Math.random() * (t.kind.spd[1] - t.kind.spd[0]);
      t.counted = false;
    }
  }
  G.fov = 64 + Math.min(1, G.speed / 60) * 12 + (G.boosting ? 7 : 0);
  G.shake = G.boosting ? 0.035 : Math.max(0, G.shake - dt * 0.2);
}

function crash() {
  if (G.state !== 'play') return;
  G.state = 'over';
  G.shake = 0.12;
  playCrash();
  $('hud').style.display = 'none';
  $('ovDist').textContent = fmt(G.dist) + ' م';
  $('ovBest').textContent = fmt(Math.max(G.best, G.dist));
  $('ovTop').textContent = fmt(G.top * 3.6);
  $('ovPass').textContent = fmt(G.passed);
  $('over').classList.add('on');
  const pts = Math.round(G.dist * 0.3 + G.passed * 4);
  $('ovEarn').textContent = '+' + fmt(pts) + ' نقطة';
  if (MM && MM.submit && MM.uid && MM.uid()) {
    /* Only claim it was saved once the write actually resolves. */
    const noteEl = $('ovNote');
    noteEl.textContent = 'بنتحفظ النتيجة…';
    Promise.resolve(MM.submit('race', { score: Math.round(G.dist), max: 0 }))
      .then(function () { noteEl.textContent = 'المسافة اتحفظت في الليدربورد.'; })
      .catch(function () { noteEl.textContent = 'مقدرناش نحفظ النتيجة — جرّب تاني.'; });
  } else {
    $('ovNote').textContent = 'سجّل دخول تحفظ نتيجتك في الليدربورد.';
  }
}

/* ---------- start / restart ---------- */
function applyPicked() {
  if (!picked || picked === playerCarId) return;
  playerCarId = picked;
  loadCar(picked).then((m) => {
    if (!m) return;
    if (playerCar) scene.remove(playerCar);
    playerCar = m; playerCar.position.set(G.lateral, 0, -7.4);
    playerCar.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(playerCar);
  });
}
function startRun() {
  applyPicked();
  G.brake = false;
  G.state = 'play'; G.speed = 6; G.top = 0; G.lateral = 0; G.lateralV = 0;
  G.dist = 0; G.passed = 0; G.nitro = 1; G.boosting = false; G.crash = false;
  G.shake = 0;
  playerS = 0; baseX = roadX(0);
  for (const t of traffic) { t.s = playerS + 190 + Math.random() * 300; t.counted = false; }
  $('title').classList.remove('on'); $('over').classList.remove('on');
  $('hud').style.display = '';
  audioStart();
}
function toTitle() {
  G.state = 'title';
  $('over').classList.remove('on'); $('garage').classList.remove('on');
  $('title').classList.add('on');
  $('hud').style.display = 'none';
}

/* ---------- audio: synthesized engine + nitro + crash ---------- */
let AC = null, eng = null, engGain = null, engFilter = null, noiseSrc = null;
function audioStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  eng = AC.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 60;
  const eng2 = AC.createOscillator(); eng2.type = 'square'; eng2.frequency.value = 30;
  engFilter = AC.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 420; engFilter.Q.value = 6;
  engGain = AC.createGain(); engGain.gain.value = 0.0;
  eng.connect(engFilter); eng2.connect(engFilter); engFilter.connect(engGain); engGain.connect(AC.destination);
  eng.start(); eng2.start();
  /* wind noise */
  const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
  noiseSrc = AC.createBufferSource(); noiseSrc.buffer = buf; noiseSrc.loop = true;
  const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .7;
  const ng = AC.createGain(); ng.gain.value = 0.0;
  noiseSrc.connect(nf); nf.connect(ng); ng.connect(AC.destination); noiseSrc.start();
  G.wind = ng;
  G.eng2 = eng2;
}
function audioTick() {
  if (!AC || !eng) return;
  const sp = Math.min(1, G.speed / 62);
  const f = 46 + sp * 150 + (G.boosting ? 34 : 0);
  eng.frequency.setTargetAtTime(f, AC.currentTime, 0.06);
  if (G.eng2) G.eng2.frequency.setTargetAtTime(f * 0.5, AC.currentTime, 0.06);
  if (engFilter) engFilter.frequency.setTargetAtTime(320 + sp * 1700, AC.currentTime, 0.08);
  if (engGain) engGain.gain.setTargetAtTime(0.035 + sp * 0.055, AC.currentTime, 0.1);
  if (G.wind) G.wind.gain.setTargetAtTime(0.02 + sp * 0.10 + (G.boosting ? 0.05 : 0), AC.currentTime, 0.1);
}
function playCrash() {
  if (!AC) return;
  const b = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
  const s = AC.createBufferSource(); s.buffer = b;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
  const g = AC.createGain(); g.gain.value = 0.5;
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
  if (engGain) engGain.gain.setTargetAtTime(0, AC.currentTime, 0.05);
}
setInterval(() => { if (G.state === 'play') audioTick(); }, 90);

/* ---------- garage ---------- */
let prevRenderer = null, prevScene = null, prevCar = null, prevCam = null;
function previewSetup() {
  if (prevRenderer) return;
  prevScene = new THREE.Scene();

  prevScene.add(new THREE.HemisphereLight(0xdfeaf7, 0x6a5c4a, 1.9));
  const d = new THREE.DirectionalLight(0xfff4e2, 3.4); d.position.set(4, 7, 5); prevScene.add(d);
  const d2 = new THREE.DirectionalLight(0xa8c4ff, 1.8); d2.position.set(-5, 3, -4); prevScene.add(d2);
  const d3 = new THREE.DirectionalLight(0xffffff, 0.9); d3.position.set(0, 2, 6); prevScene.add(d3);
  prevCam = new THREE.PerspectiveCamera(24, 1.7, 0.1, 200);
  prevCam.position.set(3.4, 1.85, 4.6);
  prevCam.lookAt(0, 0.75, 0);
  prevRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  prevRenderer.setPixelRatio(2);
  prevRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  prevRenderer.toneMappingExposure = 1.05;
  prevRenderer.outputColorSpace = THREE.SRGBColorSpace;
  prevRenderer.setSize(340, 200, false);
}
/* one shared preview renderer: renders must run one at a time or a thumbnail
   render can resize the buffer between another call's render and its capture */
let prevQ = Promise.resolve();
function previewContentBounds(renderer) {
  const cv = renderer.domElement;
  const t = document.createElement('canvas');
  t.width = cv.width; t.height = cv.height;
  const tg = t.getContext('2d');
  tg.clearRect(0, 0, t.width, t.height);
  tg.drawImage(cv, 0, 0);
  const dat = tg.getImageData(0, 0, t.width, t.height).data;
  let x0 = t.width, y0 = t.height, x1 = -1, y1 = -1;
  for (let y = 0; y < t.height; y += 2) {
    const row = y * t.width * 4;
    for (let x = 0; x < t.width; x += 2) {
      if (dat[row + x * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cw: t.width, ch: t.height};
}

/* Frame the car by what actually renders, not by the model's bounding box:
   the CC-BY models carry invisible stray geometry (open-door panels, a warped
   steering mesh, oversized planes) that inflates the box and left the real
   car tiny and off-centre in its card. */
function renderCarPreview(id, w, h, yaw) {
  const run = prevQ.then(() => loadCar(id)).then((m) => {
    if (!m) return null;
    previewSetup();
    if (prevCar) prevScene.remove(prevCar);
    prevCar = m.clone(true);
    prevCar.rotation.y = 0;
    prevScene.add(prevCar);
    const RW = Math.round(w * 2), RH = Math.round(h * 2);
    prevRenderer.setSize(RW, RH, false);
    prevCam.aspect = w / h;
    prevCam.updateProjectionMatrix();
    const bb = carBox(prevCar);
    const ctr = bb.getCenter(new THREE.Vector3());
    const az = 0.66 + (yaw ? (yaw - 0.62) * 0.5 : 0);
    const dir = new THREE.Vector3(Math.sin(az), 0.30, Math.cos(az)).normalize();
    const bsize = bb.getSize(new THREE.Vector3());
    const radius = Math.max(bsize.length() * 0.5, 0.4);
    const fovV = THREE.MathUtils.degToRad(prevCam.fov);
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * prevCam.aspect);
    /* one geometric fit that is guaranteed to contain the whole car, then a
       pixel crop that only trims the empty margin. Iterating on the rendered
       silhouette overshot: a clipped car measures as full-frame, so the loop
       kept pulling the camera in. */
    /* binary search the camera distance against what actually renders: the
       models' bounding boxes are unreliable (open-door panels, stray planes),
       so the only trustworthy measure is the silhouette itself. */
    /* Fit from the rendered silhouette: the models' bounding boxes are
       unreliable (open-door panels, stray planes), so measure what actually
       draws. A narrow field of view keeps the 1/distance step accurate. */
    const shoot = (dd) => {
      prevCam.position.copy(ctr).addScaledVector(dir, dd);
      prevCam.lookAt(ctr);
      prevCam.updateMatrixWorld(true);
      prevRenderer.render(prevScene, prevCam);
      const bb2 = previewContentBounds(prevRenderer);
      return bb2 ? {b: bb2, fill: Math.max(bb2.w / bb2.cw, bb2.h / bb2.ch)} : null;
    };
    let d = radius / Math.sin(Math.min(fovV, fovH) / 2) * 1.05;
    let res = shoot(d);
    let b = res ? res.b : null;
    if (res && res.fill > 0.05) {
      d *= Math.max(0.45, Math.min(1.55, res.fill / 0.88));
      res = shoot(d);
      if (res) { b = res.b; if (res.fill > 0.96) { d *= 1.22; res = shoot(d); if (res) b = res.b; } }
    }
    const c = cvs(w, h), g = c.getContext('2d');
    if (!b) return c.toDataURL('image/png');
    const src = prevRenderer.domElement;
    const aspect = w / h;
    let sw = Math.max(b.w, b.h * aspect) * 1.10;
    let sh = sw / aspect;
    /* never blow a small render up more than 1.6x */
    sw = Math.max(sw, src.width / 1.35);
    sh = sw / aspect;
    sw = Math.min(sw, src.width);
    sh = Math.min(sh, src.height);
    if (sw / sh < aspect) { sw = sh * aspect; } else { sh = sw / aspect; }
    sw = Math.min(sw, src.width);
    sh = Math.min(sh, src.height);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let sx = cx - sw / 2, sy = cy - sh / 2;
    sx = Math.max(0, Math.min(sx, src.width - sw));
    sy = Math.max(0, Math.min(sy, src.height - sh));
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/png');
  });
  prevQ = run.catch(() => null);
  return run;
}

window.Kornish = {
  start: startRun, title: toTitle, garage: openGarage, closeGarage,
  buy: buyCar, pick: pickCar, select: selectCar, refresh: paintGarage,
  boost: (on) => { if (G.state === 'play') G.boosting = !!on && G.nitro > 0.02; },
  state: () => ({ state: G.state, dist: Math.round(G.dist), speed: Math.round(G.speed * 3.6), nitro: +G.nitro.toFixed(2), passed: G.passed, ready: G.ready }),
  setCar: (id) => { picked = id; playerCarId = id; },
  traffic: () => traffic.map((t) => ({ s: Math.round(t.s), lane: t.lane })),
  traffic: () => traffic.map((t) => ({ s: Math.round(t.s), lane: t.lane }))
};

/* ---------- boot ---------- */
async function init() {
  glowTex = makeGlow();
  const [asphalt, asphaltN] = await Promise.all([loadTex('tex/asphalt_s.jpg'), loadTex('tex/asphalt_nor_s.jpg')]);
  buildWorld(asphalt, asphaltN);

  const params = new URLSearchParams(location.search);
  G.mock = params.get('mock') || '';
  try { const raw = localStorage.getItem('kornish.garage'); if (raw) { const o = JSON.parse(raw); if (o.picked) { picked = o.picked; selected = picked; } migrateGarage(); } } catch (e) { }
  playerCarId = params.get('car') || picked;

  if (params.get('bg')) { scene.background = new THREE.Color(0xff00ff); document.title = 'CANARY-ON'; }
  if (params.get('dim')) { sun.intensity = 0.8; hemi.intensity = 0.5; fill.intensity = 0.2; }
  if (params.get('notone')) renderer.toneMapping = THREE.NoToneMapping;
  if (params.get('noenv')) scene.environment = null;
  if (params.get('noshadow')) renderer.shadowMap.enabled = false;
  if (params.get('normals')) scene.traverse((o) => { if (o.isMesh && o.material && o.material.type !== 'ShaderMaterial') o.material = new THREE.MeshNormalMaterial(); });
  if (params.get('nofog')) scene.fog = null;

  const [pc, m1, m2, m3, m4] = await Promise.all([
    loadCar(playerCarId), loadCar('egyptian-microbus'), loadCar('indian-auto-rickshaw'),
    loadCar('delivery-motorcycle-with-box'), loadCar('beige-sedan-car')
  ]);
  if (pc) {
    playerCar = pc; playerCar.position.set(0, 0, -7.4);
    playerCar.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(playerCar);
  }
  const kinds = [TRAFFIC[0], TRAFFIC[1], TRAFFIC[2], TRAFFIC[3], TRAFFIC[4], TRAFFIC[5], TRAFFIC[6]];
  const models = [m1, m2, m3, m4, m4, m1, m4];
  for (let i = 0; i < 9; i++) {
    const k = kinds[i % kinds.length], m = models[i % models.length];
    if (m) spawnTraffic(m, k);
  }

  window.__probe = function (pts) {
    const gl = renderer.getContext(); const out = [];
    for (const [x, y] of pts) {
      const b = new Uint8Array(4);
      gl.readPixels(Math.round(x), Math.round(y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
      out.push([x, y, b[0], b[1], b[2]]);
    }
    return out;
  };
  window.__dbg = (function () {
    let meshes = 0, withMap = 0;
    if (playerCar) playerCar.traverse((o) => { if (o.isMesh) { meshes++; if (o.material && o.material.map) withMap++; } });
    return { meshes, withMap, asphalt: !!(asphalt && asphalt.image), roadMatMap: !!(roadMat && roadMat.map), strips: strips.length };
  })();
  fitView();
  window.addEventListener('resize', fitView);
  requestAnimationFrame(frame);
  G.ready = true;
  window.__ready = true;

  if (G.mock === 'drive') {
    startRun();
    G.speed = 26; G.dist = 1840; G.nitro = 0.72; G.passed = 12;
    traffic.forEach((t, i) => { t.s = playerS + 24 + i * 26; t.lane = [0, 1, 2, 1, 2, 0, 1, 2, 0][i % 9]; });
    $('dist').textContent = fmt(G.dist);
  } else if (G.mock === 'garage') {
    openGarage();
    selectCar(playerCarId);
  }
}
function fitView() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('pointerdown', () => { audioStart(); }, { once: true });
init();

/* ---------- garage data & actions ---------- */
const CARS = [
  { id: '1980s-boxy-sedan', ar: 'لادا', price: 0, diff: 'سهلة', diffN: 1 },
  { id: '1980s-boxy-hatchback', ar: 'فيات ١٢٨', price: 0, diff: 'سهلة', diffN: 1 },
  { id: 'white-taxi-sedan', ar: 'تاكسي إسكندرية', price: 900, diff: 'سهلة', diffN: 1 },
  { id: 'blue-minivan', ar: 'ميكروباص', price: 1500, diff: 'متوسطة', diffN: 2 },
  { id: '1990s-family-sedan', ar: 'شاهين', price: 2200, diff: 'متوسطة', diffN: 2 },
  { id: 'compact-pickup-truck', ar: 'بيك أب', price: 3000, diff: 'متوسطة', diffN: 2 },
  { id: 'black-crossover-suv', ar: 'توسان', price: 4200, diff: 'صعبة', diffN: 3 },
  { id: 'bmw_m6', ar: 'بي إم', price: 6500, diff: 'صعبة', diffN: 3 },
  { id: 'porsche911', ar: 'بورش', price: 9500, diff: 'صعبة جدًا', diffN: 3 },
  { id: '1960s-fastback-coupe', ar: 'موستانج', price: 12000, diff: 'صعبة جدًا', diffN: 3 }
];
/* the BMW and Porsche cards used to point at the old mint sports cars, so a
   saved garage can still hold those ids. Carry ownership and the pick over. */
var CAR_RENAME = { 'gray-sports-car': 'bmw_m6', 'black-sports-car': 'porsche911' };
function migrateGarage() {
  Object.keys(CAR_RENAME).forEach((oldId) => {
    if (owned && owned[oldId]) { owned[CAR_RENAME[oldId]] = owned[oldId]; delete owned[oldId]; }
  });
  if (picked && CAR_RENAME[picked]) picked = CAR_RENAME[picked];
  if (selected && CAR_RENAME[selected]) selected = CAR_RENAME[selected];
}
let owned = { '1980s-boxy-sedan': 1, '1980s-boxy-hatchback': 1 };
let picked = '1980s-boxy-sedan';
let selected = picked;
const previewCache = {};

function loadGarage() {
  try {
    const raw = localStorage.getItem('kornish.garage');
    if (raw) { const o = JSON.parse(raw); owned = o.owned || owned; picked = o.picked || picked; selected = picked; migrateGarage(); }
  } catch (e) { }
  if (MM && MM.uid && MM.uid()) {
    const uid = MM.uid();
    MM.fs.get('players/' + uid + '/garage').then((s) => {
      if (s && s.exists()) { const v = s.val(); for (const k in v) owned[k] = v[k]; }
      paintGarage();
    }).catch(() => { });
    MM.fs.get('players/' + uid + '/picked').then((s) => {
      if (s && s.exists()) { picked = s.val() || picked; selected = picked; migrateGarage(); paintGarage(); applyPicked(); }
    }).catch(() => { });
  }
}
function saveGarage() {
  try { localStorage.setItem('kornish.garage', JSON.stringify({ owned, picked })); } catch (e) { }
  if (MM && MM.uid && MM.uid()) {
    const uid = MM.uid();
    const ops = { ['players/' + uid + '/picked']: picked };
    ops['players/' + uid + '/garage'] = owned;
    MM.fs.update(ops).catch(() => { });
  }
}
function bars(id, n, max) {
  const el = document.getElementById(id);
  if (!el) return;
  let h = '';
  for (let i = 0; i < max; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>';
  el.innerHTML = h;
}
function paintGarage() {
  const list = document.getElementById('gList');
  if (!list) return;
  const coins = (MM && MM.coins) ? MM.coins() : 0;
  const cg = document.getElementById('coinGar'); if (cg) cg.textContent = fmt(coins);
  list.innerHTML = CARS.map((c) => {
    const has = !!owned[c.id], sel = c.id === selected;
    return `<div class="car${sel ? ' sel' : ''}" data-car="${c.id}">
      <div class="thumb" data-thumb="${c.id}"></div>
      <div class="n">${c.ar}</div>
      <div class="p">${has ? (c.id === picked ? 'مختارة' : 'في الجراج') : fmt(c.price) + ' نقطة'}</div>
      ${has ? '' : '<div class="lock">🔒</div>'}
    </div>`;
  }).join('');
  list.querySelectorAll('[data-car]').forEach((b) => { b.onclick = () => selectCar(b.dataset.car); });
  const c = CARS.find((x) => x.id === selected) || CARS[0];
  renderCarPreview(c.id, 660, 360, 0.55).then((url) => {
    const cv2 = document.getElementById('gCar');
    if (!cv2 || !url) return;
    const img = new Image(); img.onload = () => { const g2 = cv2.getContext('2d'); cv2.width = 660; cv2.height = 360; g2.clearRect(0, 0, 660, 360); g2.drawImage(img, 0, 0); };
    img.src = url;
  });
  /* thumbs */
  CARS.forEach((c) => {
    const holder = list.querySelector('[data-thumb="' + c.id + '"]');
    if (!holder) return;
    if (previewCache[c.id]) { holder.innerHTML = '<img src="' + previewCache[c.id] + '" style="width:100%;display:block">'; return; }
    renderCarPreview(c.id, 190, 110, 0.75).then((url) => {
      if (!url) return;
      previewCache[c.id] = url;
      const h2 = list.querySelector('[data-thumb="' + c.id + '"]');
      if (h2) h2.innerHTML = '<img src="' + url + '" style="width:100%;display:block">';
    });
  });
  const sp = CARSPEC[c.id];
  document.getElementById('gName').textContent = c.ar;
  document.getElementById('stSpeed').textContent = Math.round(sp.top) + ' كم/س';
  document.getElementById('stDiff').textContent = c.diff;
  document.getElementById('stNitro').textContent = Math.round(sp.nitro * 100) + '%';
  bars('bSpeed', Math.round((sp.top - 130) / 26), 5);
  bars('bDiff', c.diffN, 3);
  bars('bNitro', Math.round(sp.nitro * 5), 5);
  const tag = { 1: 'ثابتة وسهلة — مش هتزحلق منك', 2: 'توازن بين السرعة والتحكم', 3: 'سريعة وبتحتاج إيد حريصة' }[c.diffN];
  document.getElementById('gTag').textContent = tag;
  const buy = document.getElementById('gBuy'), pick = document.getElementById('gPick');
  if (owned[c.id]) {
    buy.style.display = 'none';
    pick.style.display = '';
    pick.disabled = (c.id === picked);
    pick.textContent = (c.id === picked) ? 'مختارة' : 'اختار العربية';
  } else {
    buy.style.display = ''; pick.style.display = 'none';
    buy.disabled = coins < c.price;
    buy.textContent = 'اشتري · ' + fmt(c.price);
  }
}
function selectCar(id) { selected = id; paintGarage(); }
function buyCar() {
  const c = CARS.find((x) => x.id === selected);
  if (!c || owned[c.id]) return;
  const coins = (MM && MM.coins) ? MM.coins() : 0;
  if (coins < c.price) { toastLocal('مش معاك نقط كفاية'); return; }
  owned[c.id] = 1;
  if (MM && MM.uid && MM.uid()) {
    const uid = MM.uid();
    const ops = { ['players/' + uid + '/coins']: coins - c.price, ['players/' + uid + '/garage/' + c.id]: 1 };
    MM.fs.update(ops).then(() => { MM.refresh(); }).catch(() => { });
    try {
      MM.fs.set('ledger/' + uid + '/g' + Date.now().toString(36), { kind: 'car', car: c.id, coins: -c.price, at: Date.now() });
    } catch (e) { }
  }
  picked = c.id; saveGarage(); paintGarage();
  toastLocal('اتظبطت — ' + c.ar + ' بقت عربيتك');
  if (MM && MM.refresh) MM.refresh();
}
function pickCar() {
  if (!owned[selected]) return;
  picked = selected; playerCarId = picked; saveGarage(); paintGarage();
  if (playerCar) { scene.remove(playerCar); }
  loadCar(picked).then((m) => {
    if (!m) return;
    playerCar = m; playerCar.position.set(G.lateral, 0, -7.4);
    playerCar.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(playerCar);
  });
  toastLocal('العربية اتغيرت');
}
function toastLocal(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
}
function openGarage() {
  document.getElementById('title').classList.remove('on');
  document.getElementById('garage').classList.add('on');
  document.getElementById('hud').style.display = 'none';
  loadGarage(); paintGarage();
}
function closeGarage() {
  document.getElementById('garage').classList.remove('on');
  if (G.state === 'play') document.getElementById('hud').style.display = '';
  else document.getElementById('title').classList.add('on');
}

/* ---------- public API for the page ---------- */
window.Kornish = {
  start: startRun, title: toTitle, garage: openGarage, closeGarage,
  buy: buyCar, pick: pickCar, select: selectCar, refresh: paintGarage,
  boost: (on) => { if (G.state === 'play') G.boosting = !!on && G.nitro > 0.02; },
  state: () => ({ state: G.state, dist: Math.round(G.dist), speed: Math.round(G.speed * 3.6), nitro: +G.nitro.toFixed(2), passed: G.passed, ready: G.ready }),
  setCar: (id) => { picked = id; playerCarId = id; },
  traffic: () => traffic.map((t) => ({ s: Math.round(t.s), lane: t.lane }))
};
function mmReady() {
  if (window.Malomaa) { MM = window.Malomaa; hud(); paintGarage(); }
  else setTimeout(mmReady, 200);
}
mmReady();
