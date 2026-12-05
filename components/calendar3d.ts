/**
 * 3D day calendar for the hero (ported from the "Header — kalendarz 3D" test).
 * The 10×10 brand-module calendar starts flat (2D, 0°), extrudes into 3D, tilts,
 * fills day by day (each day flips over its diagonal), then flips back and restarts.
 * Background glow, bloom, vignette and grain are rendered on the same canvas.
 *
 * Loaded lazily from Hero3D, so three.js never blocks the first paint.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

type State = 'done' | 'today' | 'next' | 'mile';
type Flip = { t: number; to: State | 'auto'; swapped: boolean };
type Tile = THREE.Mesh & { userData: { k: number; i: number; j: number; flip: Flip | null } };

/** kv/module tokens: Done = Plasma, Today = Ion, Next = Orbit, milestone = Flame. */
const C: Record<State, string> = { done: '#5B2BB5', today: '#7FE3F0', next: '#24123F', mile: '#FF8A3D' };
const BG = '#0B0A12';
const COLS = 10, ROWS = 10, TOTAL = 100, CUT = 0.42, GAP = 0.18, MILES = 4, MILE_SEED = 7;
const IDLE = { x: -14, y: -22 };
const PH = { flat: 1.1, extrude: 1.6, tilt: 1.5, hold: 0.9 };
const DAY = 0.12; // seconds per day

function rng(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const MILE = (() => {
  const r = rng(MILE_SEED * 977 + TOTAL), s = new Set<number>();
  for (let i = 0; i < MILES; i++) { const b = ((i + 1) * TOTAL) / (MILES + 1); s.add(Math.max(0, Math.min(TOTAL - 1, Math.round(b + (r() - 0.5) * (TOTAL / (MILES + 1)) * 0.6)))); }
  return s;
})();

/** The brand module (square with two 45° cuts) as a convex solid of depth d, with baked face shading. */
function hull(d: number) {
  const L = CUT * 2, k = 2 - L;
  const pl = [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 0, 1], [0, -1, 0, 1], [0, 0, 1, d], [0, 0, -1, d], [-1, 1, 0, k], [1, -1, 0, k]];
  const pts: THREE.Vector3[] = [], seen = new Set<string>();
  for (let i = 0; i < pl.length; i++) for (let j = i + 1; j < pl.length; j++) for (let m = j + 1; m < pl.length; m++) {
    const a = pl[i], b = pl[j], c = pl[m];
    const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    if (Math.abs(det) < 1e-9) continue;
    const x = (a[3] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[3] * c[2] - b[2] * c[3]) + a[2] * (b[3] * c[1] - b[1] * c[3])) / det;
    const y = (a[0] * (b[3] * c[2] - b[2] * c[3]) - a[3] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[3] - b[3] * c[0])) / det;
    const z = (a[0] * (b[1] * c[3] - b[3] * c[1]) - a[1] * (b[0] * c[3] - b[3] * c[0]) + a[3] * (b[0] * c[1] - b[1] * c[0])) / det;
    if (pl.some((p) => p[0] * x + p[1] * y + p[2] * z > p[3] + 1e-6)) continue;
    const key = `${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)}`;
    if (!seen.has(key)) { seen.add(key); pts.push(new THREE.Vector3(x, y, z)); }
  }
  const g = new ConvexGeometry(pts), n = g.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const nz = n.getZ(i), ny = n.getY(i);
    const v = nz > 0.9 ? 1 : nz < -0.9 ? 0.45 : 0.5 + 0.22 * ny + 0.12 * Math.max(0, nz);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export type Calendar3D = { dispose: () => void };

/**
 * @param host    element that receives drag (desktop mouse only) and defines the canvas size
 * @param canvas  the WebGL canvas (fills host)
 * @param region  returns the box (px from the host's top-left) the calendar should sit in
 */
export function mountCalendar3D(host: HTMLElement, canvas: HTMLCanvasElement, region: () => { x0: number; x1: number; y0: number; y1: number }): Calendar3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(20, 1, 1, 400);

  const amb = new THREE.AmbientLight('#ffffff', 0.45);
  const key = new THREE.DirectionalLight('#ffffff', 2.8);
  const rim = new THREE.DirectionalLight('#ffffff', 2.2);
  const fillL = new THREE.DirectionalLight('#ffffff', 0.9);
  rim.color.set(new THREE.Color(C.today).lerp(new THREE.Color('#ffffff'), 0.4));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  { const s = key.shadow.camera; s.left = s.bottom = -18; s.right = s.top = 18; s.near = 1; s.far = 120; key.position.set(0.5, 0.8, 1).normalize().multiplyScalar(60); }
  rim.position.set(-3, 2, -4);
  fillL.position.set(-3, -1, 3);
  scene.add(amb, key, rim, fillL);

  // "Matte" preset
  const M = {} as Record<State, THREE.MeshPhysicalMaterial>;
  (Object.keys(C) as State[]).forEach((s) => {
    M[s] = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: C[s], roughness: 0.9, metalness: 0, specularIntensity: 0.65, envMapIntensity: 0.58, emissive: C[s] });
  });

  const pivot = new THREE.Group();
  scene.add(pivot);
  let geo = hull(0.002);
  const cell = 2 * (1 + GAP), tiles: Tile[] = [], DIAG = new THREE.Vector3(1, 1, 0).normalize();
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const m = new THREE.Mesh(geo, M.next) as unknown as Tile;
    m.castShadow = m.receiveShadow = true;
    m.position.set((i - (COLS - 1) / 2) * cell, ((ROWS - 1) / 2 - j) * cell, 0);
    m.userData = { k: j * COLS + i, i, j, flip: null };
    pivot.add(m);
    tiles.push(m);
  }

  // background (Done glow on night), bloom, vignette + grain
  const bgC = document.createElement('canvas'), bgT = new THREE.CanvasTexture(bgC);
  bgT.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgT;
  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.92);
  const fin = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uGrain: { value: 0.18 }, uVig: { value: 0.4 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform sampler2D tDiffuse;uniform float uGrain,uVig;uniform vec2 uRes;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-0.5;c.rgb*=1.0-uVig*smoothstep(0.05,0.55,dot(d,d)*1.4);float n=fract(sin(dot(floor(vUv*uRes),vec2(12.9898,78.233)))*43758.5453)-0.5;c.rgb+=n*uGrain*0.16;gl_FragColor=c;}',
  });
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(fin);

  let CX = 0.5, CY = 0.5;
  const drawBg = (w: number, h: number) => {
    const W = 1024, H = Math.max(2, Math.round((1024 * h) / w));
    bgC.width = W; bgC.height = H;
    const x = bgC.getContext('2d', { willReadFrequently: true })!;
    const A = '#' + new THREE.Color(BG).lerp(new THREE.Color(C.done), 0.55).getHexString();
    x.fillStyle = BG; x.fillRect(0, 0, W, H);
    const r = Math.max(W * (CX === 0.5 ? 1 : 0.6), H) * 0.62, g = x.createRadialGradient(W * CX, H * CY, 0, W * CX, H * CY, r);
    g.addColorStop(0, A); g.addColorStop(1, BG);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 4; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
    x.putImageData(d, 0, 0);
    bgT.needsUpdate = true;
  };

  // 0 = flat 2D brand colours, 1 = lit matte 3D
  const setLit = (k: number) => {
    (Object.keys(M) as State[]).forEach((s) => { M[s].emissiveIntensity = 1 - k + (s === 'today' ? 0.55 * k : 0); });
    amb.intensity = 0.3 * k; key.intensity = 1.45 * k; rim.intensity = 1.6 * k; fillL.intensity = 0.5 * k;
    scene.environmentIntensity = 0.55 * k; bloom.strength = 0.5 * k;
  };

  // timeline
  type Phase = 'flat' | 'extrude' | 'tilt' | 'progress' | 'hold' | 'reset';
  let phase: Phase = 'flat', pt = 0, today = 1, pending: Tile | null = null, swayAmt = 0, swayT = 0;
  const rot = { x: 0, y: 0 };
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const stateOf = (k: number): State => (k === today - 1 ? 'today' : MILE.has(k) ? 'mile' : k < today - 1 ? 'done' : 'next');
  const setGeo = (d: number) => { const g = hull(d); for (const t of tiles) t.geometry = g; geo.dispose(); geo = g; };
  const paint = () => { for (const t of tiles) if (!t.userData.flip) t.material = M[stateOf(t.userData.k)]; };
  const flipTile = (t: Tile, to: State | 'auto', delay = 0) => { t.userData.flip = { t: -delay, to, swapped: false }; };

  const step = (dt: number) => {
    pt += dt;
    if (phase === 'flat' && pt > PH.flat) { phase = 'extrude'; pt = 0; }
    else if (phase === 'extrude') { const k = ease(Math.min(1, pt / PH.extrude)); setGeo(Math.max(0.002, k)); setLit(k); if (pt >= PH.extrude) { phase = 'tilt'; pt = 0; } }
    else if (phase === 'tilt') { const k = ease(Math.min(1, pt / PH.tilt)); rot.x = IDLE.x * k; rot.y = IDLE.y * k; swayAmt = k; if (pt >= PH.tilt) { phase = 'progress'; pt = 0; } }
    else if (phase === 'progress') { if (pt >= DAY && !pending) { pt = 0; const t = tiles[today - 1]; if (t) { pending = t; flipTile(t, 'done'); } } }
    else if (phase === 'hold' && pt > PH.hold) { phase = 'reset'; pt = 0; today = 0; for (const t of tiles) flipTile(t, 'auto', (t.userData.i + t.userData.j) * 0.045); }
    else if (phase === 'reset' && tiles.every((t) => !t.userData.flip)) { phase = 'progress'; today = 1; pt = 0; paint(); }

    for (const t of tiles) {
      const f = t.userData.flip;
      if (!f) continue;
      f.t += dt;
      if (f.t < 0) continue;
      const dur = phase === 'reset' ? 0.55 : Math.min(0.38, DAY * 0.85), k = Math.min(1, f.t / dur);
      t.quaternion.setFromAxisAngle(DIAG, Math.PI * ease(k));
      if (!f.swapped && k >= 0.5) {
        f.swapped = true;
        const k2 = t.userData.k;
        t.material = M[f.to === 'auto' ? (MILE.has(k2) ? 'mile' : 'next') : MILE.has(k2) ? 'mile' : f.to];
        if (t === pending) { pending = null; today++; if (today > TOTAL) { today = TOTAL + 1; phase = 'hold'; pt = 0; } paint(); }
      }
      if (k >= 1) { t.userData.flip = null; t.quaternion.identity(); t.material = M[phase === 'reset' ? (MILE.has(t.userData.k) ? 'mile' : 'next') : stateOf(t.userData.k)]; }
    }
    if (phase === 'progress' && !pending) { const tt = tiles[today - 1]; if (tt && !tt.userData.flip) tt.material = M.today; }
  };

  // drag to rotate (mouse only — touch keeps scrolling the page), spring back
  let drag: { x: number; y: number; ox: number; oy: number } | null = null, idleT = 0;
  const off = { x: 0, y: 0 };
  const onDown = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; host.setPointerCapture(e.pointerId); host.classList.add('is-dragging'); };
  const onMove = (e: PointerEvent) => { if (!drag) return; off.y = Math.max(-70, Math.min(70, drag.ox + (e.clientX - drag.x) * 0.35)); off.x = Math.max(-50, Math.min(50, drag.oy + (e.clientY - drag.y) * 0.3)); };
  const onUp = () => { drag = null; idleT = 0; host.classList.remove('is-dragging'); };
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);

  // size & camera: calendar centred in the visual band
  const fit = () => {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    const pr = Math.min(window.devicePixelRatio || 1, W < 768 ? 1.5 : 2);
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    composer.setPixelRatio(pr); composer.setSize(W, H);
    fin.uniforms.uRes.value.set(W * pr, H * pr);
    const { x0, x1, y0, y1 } = region();
    const vw = Math.max(1, x1 - x0), vh = Math.max(1, y1 - y0);
    CX = (x0 + x1) / 2 / W;
    CY = (y0 + y1) / 2 / H;
    cam.aspect = W / H;
    const t = Math.tan((cam.fov * Math.PI) / 360), r = COLS * cell * 0.5 * 1.05;
    const half = Math.atan((t * Math.min(vw, vh)) / H); // the box's shorter side decides the size
    const dist = r / Math.tan(half) + 2; // flat calendar ≈ the 2D calendar box (Figma 532 px)
    cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
    cam.clearViewOffset();
    cam.setViewOffset(W, H, -(CX - 0.5) * W, -(CY - 0.5) * H, W, H);
    cam.updateProjectionMatrix();
    drawBg(W, H);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(host);

  // render loop — only while on screen and the tab is visible
  let raf = 0, last = 0, visible = true;
  const loop = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    step(dt);
    if (!drag) { idleT += dt; if (idleT > 0.6) { off.x *= Math.pow(0.04, dt); off.y *= Math.pow(0.04, dt); } }
    if (swayAmt > 0) swayT += dt;
    const sx = rot.x + Math.sin(swayT * 0.45) * 2.2 * swayAmt + off.x, sy = rot.y + Math.sin(swayT * 0.3) * 3.5 * swayAmt + off.y;
    pivot.rotation.set((sx * Math.PI) / 180, (sy * Math.PI) / 180, 0);
    composer.render();
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
  io.observe(host);
  const onVis = () => { if (!document.hidden) start(); };
  document.addEventListener('visibilitychange', onVis);

  setGeo(0.002); setLit(0); paint(); fit(); start();

  return {
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp); host.removeEventListener('pointercancel', onUp);
      geo.dispose(); Object.values(M).forEach((m) => m.dispose()); bgT.dispose(); pm.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
