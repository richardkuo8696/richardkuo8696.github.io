// 大廳的 3D 美術：遊戲門與廣場背景。算成圖片後放進 img/，大廳執行時不需要 3D。
import * as THREE from 'three';
import { Kit, G, toon, canvasTexture, glow, glowTexture } from './kit.js';

const INK = 0x2a1b3d, WOOD = 0x6b4636, GOLD = 0xffc93c, PAPER = 0xfff3d6;
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const pick = (a) => a[Math.floor(rnd(0, a.length))];

function lights(scene, warm = 0xffe2bd) {
  scene.add(new THREE.HemisphereLight(0xe6dcff, 0x8a6a90, 1.75));
  const sun = new THREE.DirectionalLight(warm, 2);
  sun.position.set(-4, 7, 8);
  scene.add(sun);
}

/* ---------- 遊戲門 ---------- */

// 每款遊戲：兩種石頭顏色、柱頂顏色、門頂的裝飾。新遊戲在這裡加一筆，再執行 npm run art。
export const GATES = {
  'taiwan-tycoon': { stones: [0xd9513f, 0xe8674f], cap: 0x2f8f6b, top(k) {
    // 骰子與小房子
    k.add(G.box(0.16), 0xffffff, [-0.36, 4.12, 0.1], 0.74, [0.12, 0.5, 0.14]);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, 0.5, 0.14));
    const face = (u, v, side) => { const p = new THREE.Vector3(...(side ? [-0.375, v, u] : [u, v, 0.375])).applyMatrix4(m); k.add(G.ball(10), side ? INK : 0xd9513f, [p.x - 0.36, p.y + 4.12, p.z + 0.1], side ? 0.065 : 0.12); };
    face(0, 0); for (const a of [-0.16, 0.16]) face(a, a, true);
    k.add(G.box(0.08), PAPER, [0.5, 3.98, 0], [0.62, 0.5, 0.55]);
    k.add(G.cyl(0.02, 1, 4), 0x2f8f6b, [0.5, 4.42, 0], [0.62, 0.42, 0.56], [0, Math.PI / 4, 0]);
    k.add(G.box(0.1), WOOD, [0.5, 3.9, 0.28], [0.18, 0.32, 0.06]);
  } },
  'witch-town': { stones: [0x7d5bb0, 0x916dc6], cap: 0xff8a2a, top(k) {
    k.add(G.cyl(0.97, 1, 24), 0x4b2a86, [0, 3.83, 0.05], [1.05, 0.12, 0.7], [0.12, 0, -0.06]);
    k.add(G.hat(16, 0.62), 0x5a34a0, [0, 3.86, 0], [0.62, 1.35, 0.5], [0, 0, -0.06]);
    k.add(G.cyl(0.95, 1, 20), GOLD, [0.0, 3.98, 0.0], [0.63, 0.2, 0.51], [0, 0, -0.06]);
    k.add(G.box(0.2), 0xff8a2a, [0, 3.98, 0.52], [0.3, 0.28, 0.08]);
  } },
  'avalon-village': { stones: [0x9aa3b8, 0xb1bacb], cap: 0x3f8fef, top(k) {
    // 盾牌與寶劍
    k.add(G.box(0.1), 0xe8eef8, [0, 4.35, -0.12], [0.2, 1.3, 0.07]);
    k.add(G.cone(4), 0xe8eef8, [0, 5.08, -0.12], [0.13, 0.26, 0.05]);
    k.add(G.box(0.2), GOLD, [0, 3.86, -0.1], [0.75, 0.15, 0.16]);
    k.add(G.cap(0.5, 24), 0x3f8fef, [0, 4.05, 0.05], [0.5, 0.18, 0.56], [Math.PI / 2, 0, 0]);
    k.add(G.ring(0.13), GOLD, [0, 4.05, 0.07], [0.5, 0.56, 0.5]);
    k.add(G.box(0.2), GOLD, [0, 4.05, 0.24], [0.12, 0.62, 0.08]);
    k.add(G.box(0.2), GOLD, [0, 4.1, 0.24], [0.52, 0.12, 0.08]);
  } },
  'eclipse-village': { stones: [0x7a4c33, 0x8f5d3e], cap: 0x34408f, top(k) {
    // 狼耳朵與腳印
    for (const s of [-1, 1]) { k.add(G.cone(4), 0x4a5590, [s * 0.42, 4.62, 0], [0.27, 0.62, 0.2], [0, 0, -s * 0.28]); k.add(G.cone(4), 0xffa6b4, [s * 0.42, 4.58, 0.12], [0.13, 0.34, 0.12], [0, 0, -s * 0.28]); }
    k.add(G.cyl(1, 1, 30), 0x7a4c33, [0, 4.08, 0], [0.66, 0.26, 0.66], [Math.PI / 2, 0, 0]);
    k.add(G.cyl(1, 1, 30), 0xdfe5f7, [0, 4.08, 0.05], [0.53, 0.26, 0.53], [Math.PI / 2, 0, 0]);
    k.add(G.ball(14), 0x3a1a26, [0, 3.96, 0.18], [0.23, 0.18, 0.05]);
    for (const [x, y] of [[-0.29, 4.16], [-0.1, 4.33], [0.1, 4.33], [0.29, 4.16]]) k.add(G.ball(10), 0x3a1a26, [x, y, 0.18], [0.085, 0.115, 0.05]);
  } },
  default: { stones: [0xe0913c, 0xf0a752], cap: 0xff6f81, top(k) {
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.add(G.cone(4), GOLD, [Math.sin(a) * 0.32, 4.15 + Math.cos(a) * 0.32, 0], [0.27, 0.55, 0.14], [0, 0, -a]); }
    k.add(G.ball(12), GOLD, [0, 4.15, 0], [0.34, 0.34, 0.17]);
  } },
};

// 門洞：寬 2.3，直的部分高 1.95，上面是半圓。頁面上的圖片位置依這個比例擺放
function gate(id) {
  seed = 11 + id.length;
  const { stones, cap, top } = GATES[id] ?? GATES.default;
  const k = new Kit(), lit = new Kit();
  const W = 1.32, H = 1.95;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.add(G.box(0.16), stones[(i + (s > 0)) % 2], [s * (W + 0.02), 0.42 + i * 0.49, 0], [0.56 + rnd(-0.03, 0.03), 0.5, 0.72], [0, 0, rnd(-0.03, 0.03)]);
    k.add(G.box(0.16), 0xa79dbb, [s * W, 0.08, 0.05], [0.86, 0.3, 0.95]);
    // 掛燈
    k.add(G.box(0.2), INK, [s * 1.78, 2.42, 0.1], [0.55, 0.08, 0.08]);
    k.add(G.cone(8), cap, [s * 1.95, 2.26, 0.1], [0.27, 0.22, 0.27]);
    lit.add(G.ball(12), 0xffd873, [s * 1.95, 1.98, 0.1], [0.2, 0.23, 0.2]);
    k.add(G.cyl(1, 1, 10), cap, [s * 1.95, 1.75, 0.1], [0.14, 0.08, 0.14]);
  }
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * Math.PI, key = i === (n - 1) / 2;
    k.add(G.box(0.16), key ? cap : stones[i % 2], [Math.sin(a) * W, H + 0.12 + Math.cos(a) * W, key ? 0.08 : 0], [0.54, key ? 0.7 : 0.58, key ? 0.8 : 0.72], [0, 0, -a]);
  }
  for (let i = 0; i < 2; i++) k.add(G.box(0.14), i ? 0xc3b9d3 : 0xa79dbb, [0, -0.12 - i * 0.17, 0.35 + i * 0.3], [3.3 + i * 0.35, 0.2, 0.7]);
  const t = new Kit(); top(t);
  const g = new THREE.Group();
  g.add(k.build(toon({ rim: 0.25 }), 0.055), t.build(toon({ rim: 0.3 }), 0.05), lit.build(new THREE.MeshBasicMaterial({ vertexColors: true }), 0.05));
  return g;
}

/* ---------- 廣場 ---------- */

function plaza(tall) {
  seed = 42;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x7b5490, 26, 80);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(110, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float h; void main(){ vec3 a=vec3(.021,.022,.15),b=vec3(.26,.08,.34),c=vec3(1.,.34,.16); vec3 k=mix(c,b,smoothstep(-.03,.17,h)); k=mix(k,a,smoothstep(.12,.55,h)); gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' })));
  const pts = new Float32Array(1500);
  for (let i = 0; i < 500; i++) { const a = rnd(0, 6.28), e = rnd(0.12, 1.2); pts.set([Math.cos(a) * Math.cos(e) * 100, Math.sin(e) * 100, Math.sin(a) * Math.cos(e) * 100], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTexture(), size: 2, transparent: true, depthWrite: false, fog: false, color: 0xfff2cf, blending: THREE.AdditiveBlending })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(tall ? 9 : 12, 60), new THREE.MeshBasicMaterial({ fog: false, map: canvasTexture(512, 512, (x) => {
    x.fillStyle = '#fff0b0'; x.fillRect(0, 0, 512, 512);
    for (const [a, b, r] of [[130, 130, 46], [390, 150, 34], [350, 400, 52], [110, 350, 30], [430, 300, 18], [250, 60, 20], [230, 440, 16]]) { x.fillStyle = '#f7d98a'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = '#efcb74'; x.beginPath(); x.arc(a + r * 0.12, b + r * 0.12, r * 0.75, 0, 7); x.fill(); }
  }) }));
  const halo = glow(0xffd890, tall ? 46 : 60, 0.6);
  moon.position.set(0, tall ? 47 : 33, -88); halo.position.copy(moon.position).setZ(-89);
  scene.add(halo, moon);

  const k = new Kit(), lit = new Kit();
  const X = tall ? 0.42 : 1; // 直的畫面比較窄，把東西往中間收
  // 遠山與樹林
  for (let i = 0; i < 11; i++) k.add(G.ball(14), i % 2 ? 0x3b3f7a : 0x4a4488, [-50 + i * 10, -3, -66], [rnd(9, 13), rnd(7, 13), 6]);
  for (let i = 0; i < 60; i++) {
    const x = rnd(-44, 44), z = rnd(-46, -30), s = rnd(1.5, 2.8), c = pick([0x2f6a5c, 0x3a7d62, 0x27566a, 0x4a4f8f]);
    for (let j = 0; j < 3; j++) k.add(G.cone(8), c, [x, (1.2 + j * 0.8) * s, z], [(1.05 - j * 0.26) * s, 1.3 * s, (1.05 - j * 0.26) * s], [0, rnd(0, 3), 0]);
  }
  // 摩天輪
  const fx = -17 * X, fy = 11.5, fz = -24, R = 8;
  for (const z of [-0.7, 0.7]) { k.add(G.ring(0.028), 0xff6f81, [fx, fy, fz + z], [R, R, R]); k.add(G.ring(0.03), GOLD, [fx, fy, fz + z], [R * 0.6, R * 0.6, R * 0.6]); }
  const cars = [0xff8a2a, 0x7fe0ab, 0x6cc4ea, 0xffd65a, 0xff6f81, 0xb48af0];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.13, cx = fx + Math.sin(a) * R, cy = fy + Math.cos(a) * R;
    k.add(G.box(), PAPER, [fx + Math.sin(a) * R / 2, fy + Math.cos(a) * R / 2, fz], [0.16, R, 0.16], [0, 0, -a]);
    lit.add(G.ball(8), 0xffe9a8, [cx, cy, fz + 0.95], 0.24);
    k.add(G.cap(0.5), cars[i % 6], [cx, cy - 0.75, fz + 0.2], [0.95, 0.65, 0.95]);
    k.add(G.box(0.2), PAPER, [cx, cy - 1.45, fz + 0.2], [1.5, 0.75, 1.5]);
    k.add(G.cyl(1, 0.7, 12), cars[i % 6], [cx, cy - 1.8, fz + 0.2], [0.85, 0.4, 0.85]);
  }
  for (const s of [-1, 1]) k.add(G.box(), 0x5a4a8a, [fx + s * 2.6, fy / 2, fz + 1.3], [0.5, fy + 1.4, 0.5], [0, 0, s * 0.42]);
  k.add(G.cyl(1, 1, 20), GOLD, [fx, fy, fz + 1.3], [1.1, 0.5, 1.1], [Math.PI / 2, 0, 0]);
  // 條紋帳篷
  const tent = (x, z, s, c) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283, col = i % 2 ? c : PAPER;
      k.add(G.box(0.05), col, [x + Math.sin(a) * 3.05 * s, 1.5 * s, z + Math.cos(a) * 3.05 * s], [1.25 * s, 3.1 * s, 0.2 * s], [0, a, 0]);
      const g = new THREE.ConeGeometry(1, 1, 2, 1, true, a - 0.197, 0.394); k.add(g.toNonIndexed(), col, [x, 4.6 * s, z], [4 * s, 3.2 * s, 4 * s]);
      k.add(G.cap(0.5, 10), col, [x + Math.sin(a) * 3.8 * s, 3.05 * s, z + Math.cos(a) * 3.8 * s], [0.78 * s, 0.6 * s, 0.2 * s], [Math.PI, -a, 0]);
    }
    k.add(G.cyl(1, 1, 8), WOOD, [x, 6.7 * s, z], [0.09 * s, 1.6 * s, 0.09 * s]);
    k.add(G.cone(3), c, [x + 0.65 * s, 7.15 * s, z], [0.36 * s, 1.2 * s, 0.05], [0, 0, -Math.PI / 2]);
    lit.add(G.box(0.05), 0xffd873, [x - Math.sign(x) * 0.6 * s, 1.15 * s, z + 3.1 * s], [1.5 * s, 2.3 * s, 0.3 * s]);
  };
  tent(17 * X, -23, 1.75, 0xe2483d); tent(tall ? 1.5 : 7.5, -31, 1.25, 0x3f8fef); tent(tall ? -9 : -31, -27, 1.4, 0x7a3fc0); tent(31, -27, 1.3, 0x2f9f74);
  // 熱氣球
  for (const [x, y, z, s, c] of [[24 * X, 25, -40, 2.7, 0xff8a2a], [-29 * X, 28, -48, 2.2, 0x6cc4ea], [tall ? -6 : -8, tall ? 33 : 24, -56, 1.6, 0xff6f81]]) {
    for (let i = 0; i < 10; i++) { const g = new THREE.SphereGeometry(1, 3, 14, (i / 10) * 6.283, 0.6283); k.add(g.toNonIndexed(), i % 2 ? PAPER : c, [x, y, z], [s, s * 1.15, s]); }
    k.add(G.cyl(1, 0.45, 12), c, [x, y - s * 1.12, z], [s * 0.42, s * 0.35, s * 0.42]);
    k.add(G.box(0.15), WOOD, [x, y - s * 1.85, z], [s * 0.42, s * 0.36, s * 0.42]);
  }
  // 廣場外圈：路燈、灌木、南瓜、石頭
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * (tall ? 5.4 + i * 0.7 : 8.5 + i * 4.2), z = -13 + i * 2.6;
    k.add(G.cyl(0.7, 1, 8), 0x3b3357, [x, 1.9, z], [0.13, 3.8, 0.13]); k.add(G.cyl(1, 1, 12), 0x3b3357, [x, 4.3, z], [0.6, 0.08, 0.6]); k.add(G.hat(8, 0.4), 0x3b3357, [x, 4.3, z], [0.45, 0.7, 0.45]);
    lit.add(G.ball(12), 0xffd873, [x, 3.95, z], [0.34, 0.38, 0.34]);
    const h = glow(0xffb861, 5.5, 0.6); h.position.set(x, 3.95, z + 0.2); scene.add(h);
    for (let j = 0; j < 4; j++) k.add(G.ball(9), pick([0x3a7d62, 0x2f6a5c, 0x4b9470]), [x + s * rnd(0.9, 3), 0.4, z + rnd(-0.6, 0.6)], [rnd(0.7, 1.1), rnd(0.6, 1), 0.8]);
  }
  // 燈串
  for (const [x0, y0, z0, x1, y1, z1, sag] of [[-26 * X, 13, -16, 0, 17, -20, 5], [0, 17, -20, 26 * X, 13, -16, 5], [-24 * X, 7.5, -12, 24 * X, 7.5, -12, 3]]) for (let i = 0; i <= 26; i++) {
    const t = i / 26, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z = z0 + (z1 - z0) * t;
    lit.add(G.ball(8), pick([0xffe08a, 0xffb0a0, 0xa8f0c8, 0xffe08a]), [x, y - 0.3, z], [0.2, 0.26, 0.2]);
    const u = Math.min(1, t + 1 / 52), dx = (x1 - x0) / 26, dy = (y1 - y0) / 26 - sag * 4 * (1 - 2 * u) / 26;
    if (i < 26) k.add(G.box(), INK, [x + dx / 2, y + dy / 2, z], [Math.hypot(dx, dy) * 1.05, 0.05, 0.05], [0, 0, Math.atan2(dy, dx)]);
  }
  scene.add(k.build(toon({ rim: 0.2 }), 0.06), lit.build(new THREE.MeshBasicMaterial({ vertexColors: true })));
  // 地面
  const grass = new THREE.Mesh(new THREE.CircleGeometry(100, 40), new THREE.MeshToonMaterial({ color: 0x4f7a5e })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.04;
  const stones = canvasTexture(2048, 2048, (x, w) => {
    x.fillStyle = '#4c4468'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2);
    for (let r = 40; r < 1000; r += 62) { const n = Math.max(6, Math.round(r * 6.28 / 100)), o = rnd(); for (let j = 0; j < n; j++) {
      const a0 = ((j + o) / n) * 6.283 + 5 / r, a1 = ((j + 1 + o) / n) * 6.283 - 5 / r;
      x.beginPath(); x.arc(0, 0, r + 53, a0 + 6 / r, a1 - 6 / r); x.arc(0, 0, r + 9, a1 - 6 / r, a0 + 6 / r, true); x.closePath();
      x.fillStyle = x.strokeStyle = pick(['#8d83a8', '#9a90b4', '#7f7699', '#a59abb', '#887c9f', '#94859f']); x.lineJoin = 'round'; x.lineWidth = 12; x.fill(); x.stroke();
    } }
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(19, 64), new THREE.MeshLambertMaterial({ map: stones })); floor.rotation.x = -Math.PI / 2; floor.scale.x = 1.5; floor.position.z = 2;
  scene.add(grass, floor);
  lights(scene, 0xffd0a0);
  const cam = new THREE.PerspectiveCamera(tall ? 62 : 44, tall ? 0.5625 : 16 / 9, 0.1, 300);
  cam.position.set(0, 6.5, 19); cam.lookAt(0, tall ? 9.5 : 7.4, -10);
  return { scene, cam };
}

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
document.body.append(r.domElement);
window.draw = (what) => {
  let scene, cam, w, h;
  if (what === 'plaza' || what === 'plaza-tall') { ({ scene, cam } = plaza(what !== 'plaza')); [w, h] = what === 'plaza' ? [1920, 1080] : [1080, 1920]; } else {
    scene = new THREE.Scene(); scene.add(gate(what)); lights(scene);
    [w, h] = [640, 800];
    cam = new THREE.PerspectiveCamera(13, w / h, 0.1, 100); cam.position.set(0, 3.4, 25.6); cam.lookAt(0, 2.33, 0);
  }
  r.setSize(w, h); r.render(scene, cam);
};
window.gates = Object.keys(GATES);
document.title = 'ready';
