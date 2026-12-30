import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Arm, mats, mesh, box } from './robot.js';
import { STOPS } from './data.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (a) => new THREE.Vector3(...a);

export function createScene(canvas, labelHost) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-3.5, 7, 4.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 24 });
  sun.shadow.radius = 5; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  /* ---- work cell ---- */
  const cell = new THREE.Group(); scene.add(cell);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2, color: 0x05061a }));
  floor.position.set(0, -1, -5); floor.receiveShadow = true; scene.add(floor);
  mesh(box(4, 0.1, 1.9, 0.045), mats.shell, cell, 0, -0.05, 0.1);
  mesh(box(3.84, 0.09, 1.74, 0.03), mats.dark, cell, 0, -0.13, 0.1);
  for (const x of [-1.75, 1.75]) for (const z of [-0.62, 0.82]) mesh(box(0.1, 0.85, 0.1, 0.02), mats.dark, cell, x, -0.575, z);
  mesh(box(0.62, 0.012, 0.62, 0.005), mats.blue, cell, 0, 0.004, 0.42);
  const tray = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0.5); cell.add(g);
    mesh(box(0.86, 0.02, 0.62, 0.009), mats.dark, g, 0, 0.01);
    for (const s of [-1, 1]) { mesh(box(0.86, 0.07, 0.025, 0.01), mats.dark, g, 0, 0.035, s * 0.3); mesh(box(0.025, 0.07, 0.62, 0.01), mats.dark, g, s * 0.42, 0.035); }
  };
  tray(-1.3); tray(1.3);
  // overhead camera on a mast
  const mast = new THREE.Group(); cell.add(mast);
  mesh(box(0.07, 2.2, 0.07, 0.015), mats.dark, mast, 0, 1.05, -0.72);
  mesh(box(0.07, 0.07, 0.9, 0.015), mats.dark, mast, 0, 2.12, -0.3);
  mesh(box(0.26, 0.1, 0.14, 0.03), mats.shell, mast, 0, 2.05, 0.12);
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 24), mats.dark, mast, 0, 1.98, 0.12);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.95, 4, 1, true).rotateY(Math.PI / 4).scale(1.35, 1, 0.7), beamMat);
  beam.position.set(0, 0.98, 0.3); cell.add(beam);

  const L = new Arm(-1.0, -0.42), R = new Arm(1.0, -0.42); cell.add(L.root, R.root);

  /* ---- objects ---- */
  const mug = new THREE.Group();
  const prof = [[0, 0], [0.075, 0], [0.085, 0.012], [0.085, 0.17], [0.078, 0.176], [0.072, 0.17], [0.072, 0.02], [0, 0.018]].map((p) => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(prof, 48), mats.white, mug);
  mesh(new THREE.TorusGeometry(0.05, 0.013, 14, 32), mats.white, mug, 0, 0.088, 0.1).rotation.y = Math.PI / 2;
  const cube = new THREE.Group(); mesh(box(0.15, 0.15, 0.15, 0.02), mats.coral, cube, 0, 0.075);
  const items = [{ g: mug, a: [-1.45, 0.42], b: [1.45, 0.42] }, { g: cube, a: [-1.12, 0.6], b: [1.12, 0.6] }];
  items.forEach((o) => { o.g.position.set(o.a[0], 0.02, o.a[1]); cell.add(o.g); });

  // Pick, carry, place. Object and gripper share tweens, so the loop stays exact at any speed.
  const work = gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut' } });
  const HI = 0.62, LO = 0.1, C = [0, 0.42];
  function carry(arm, home, o, from, to, at) {
    const t = arm.target, p = o.g.position, E = 'power2.inOut';
    work.to(t, { x: from[0], z: from[1], y: HI, duration: 0.7, ease: E }, at)
      .to(t, { y: LO, duration: 0.42 }, at + 0.7)
      .to(arm.grip, { v: 0.32, duration: 0.18 }, at + 1.12)
      .to(t, { y: HI, duration: 0.42 }, at + 1.32).to(p, { y: HI - LO + 0.02, duration: 0.42 }, at + 1.32)
      .to(t, { x: to[0], z: to[1], duration: 0.85, ease: E }, at + 1.74).to(p, { x: to[0], z: to[1], duration: 0.85, ease: E }, at + 1.74)
      .to(t, { y: LO, duration: 0.42 }, at + 2.59).to(p, { y: 0.02, duration: 0.42 }, at + 2.59)
      .to(arm.grip, { v: 1, duration: 0.18 }, at + 3.03)
      .to(t, { y: HI, duration: 0.36 }, at + 3.22)
      .to(t, { x: home[0], z: home[1], y: 0.8, duration: 0.7, ease: E }, at + 3.58);
  }
  const hl = [-0.78, 0.35], hr = [0.78, 0.35]; let at = 0.2;
  const step = (arm, o, f, t, next) => { carry(arm, arm === L ? hl : hr, o, f, t, at); at += next; };
  const [m, k] = items;
  L.target.set(hl[0], 0.8, hl[1]); R.target.set(hr[0], 0.8, hr[1]);
  step(L, m, m.a, C, 3.5); step(R, m, C, m.b, 2.3); step(L, k, k.a, C, 3.5); step(R, k, C, k.b, 4.4);
  step(R, m, m.b, C, 3.5); step(L, m, C, m.a, 2.3); step(R, k, k.b, C, 3.5); step(L, k, C, k.a, 4.4);
  if (REDUCE) work.pause(2.1);

  /* ---- gateway, cables and model racks ---- */
  const net = new THREE.Group(); scene.add(net);
  mesh(box(2.6, 0.34, 1.3, 0.08), mats.shell, net, 0, -0.83, -6);
  mesh(box(2.3, 0.05, 1.0, 0.02), mats.dark, net, 0, -0.65, -6);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const ring = mesh(new THREE.TorusGeometry(0.32, 0.035, 20, 72).rotateX(Math.PI / 2), ringMat, net, 0, -0.52, -6);
  const orb = mesh(new THREE.SphereGeometry(0.13, 40, 28), mats.coral, net, 0, -0.4, -6);
  const racks = [-3.9, -1.3, 1.3, 3.9].map((x) => {
    const g = new THREE.Group(); g.position.set(x, 0, -11); net.add(g);
    mesh(box(1.25, 2.5, 1.1, 0.07), mats.shell, g, 0, 0.25);
    const led = new THREE.MeshStandardMaterial({ color: 0xaab0ff, emissive: 0x5a62ff, emissiveIntensity: 0.25 });
    for (let j = 0; j < 9; j++) { mesh(box(1.02, 0.17, 0.05, 0.02), mats.dark, g, 0, 1.24 - j * 0.245, 0.55); mesh(box(0.26, 0.025, 0.02, 0.008), led, g, -0.32, 1.24 - j * 0.245, 0.585); }
    return { g, led };
  });
  const flat = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V([p[0], -0.95, p[1]])), false, 'catmullrom', 0.35);
  const curves = [flat([[0, -0.8], [0, -2], [0, -4], [0, -5.4]]), ...racks.map((r) => flat([[r.g.position.x * 0.22, -6.6], [r.g.position.x * 0.3, -7.8], [r.g.position.x * 0.9, -9], [r.g.position.x, -10.4]]))];
  curves.forEach((c) => mesh(new THREE.TubeGeometry(c, 90, 0.035, 12), mats.white, net));
  const pulses = Array.from({ length: 10 }, (_, i) => {
    const s = mesh(new THREE.SphereGeometry(0.085, 20, 16), mats.coral, net); s.castShadow = false;
    return { s, off: i / 10 };
  });

  /* ---- voxel sculpture: one form per model ---- */
  const N = 1100, core = new THREE.Group(); core.position.z = -40; scene.add(core);
  const inst = new THREE.InstancedMesh(box(1, 1, 1, 0.16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.5 }), N);
  inst.frustumCulled = false; core.add(inst);
  const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const cW = new THREE.Color(0xf2f3f7), cB = new THREE.Color(0x3d3dff), cC = new THREE.Color(0xff6a4d);
  const form = (fn) => { const a = []; for (let i = 0; i < N; i++) a.push(fn(i) || [0, 0, 0, 0, cW]); return a; };
  const forms = [
    form((i) => {                                             // noise settling into seven clean trajectories
      const lane = i % 7, u = Math.floor(i / 7) / Math.floor(N / 7), n = Math.pow(1 - Math.min(1, u * 1.25), 1.6) * 2.1;
      const y = (lane - 3) * 0.3 + Math.sin(u * 5 + lane * 0.35) * 0.32, z = Math.cos(u * 4 + lane * 0.5) * 0.4;
      return [-2.5 + u * 5 + (rnd(i) - 0.5) * n * 0.6, y + (rnd(i + 9e3) - 0.5) * n, z + (rnd(i + 5e3) - 0.5) * n, 0.055 + u * 0.055, u > 0.93 ? cC : u > 0.55 ? cB : cW];
    }),
    (() => {                                                  // humanoid
      const s = 0.135, out = [], add = (x0, x1, y0, y1, z0, z1, c) => {
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
          const edge = x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1;
          if (edge) out.push([x * s, y * s, z * s, s * 0.88, c]);
        }
      };
      add(-2, 2, 11, 15, -2, 2, cW); add(-1, 1, 13, 13, 3, 3, cC); add(0, 0, 10, 10, 0, 0, cB);
      add(-4, 4, 1, 9, -2, 1, cW); add(-3, 3, -1, 0, -1, 1, cB);
      for (const d of [-1, 1]) { const o = (a, b) => (d > 0 ? [a, b] : [-b, -a]);
        add(...o(6, 7), 4, 9, -1, 0, cB); add(...o(6, 7), -2, 3, 0, 1, cW); add(...o(6, 7), -4, -3, 1, 2, cC);
        add(...o(1, 3), -7, -2, -1, 1, cW); add(...o(1, 3), -13, -8, -1, 1, cB); add(...o(1, 3), -14, -14, -1, 3, cW); }
      return form((i) => out[i] && [out[i][0], out[i][1] - 0.05, out[i][2], out[i][3], out[i][4]]);
    })(),
    form((i) => {                                             // 14 joints x future time steps
      const j = i % 14, t = Math.floor(i / 14); if (t >= 60) return null;
      const h = Math.sin(t * 0.14 + j * 0.55) * 0.42 + Math.sin(t * 0.06 - j * 0.3) * 0.3;
      return [(t - 29.5) * 0.082, h, (j - 6.5) * 0.2, 0.074, t < 4 ? cC : h > 0.22 ? cB : cW];
    }),
    form((i) => {                                             // open frame holding a solid core
      if (i < 512) { const x = i % 8, y = Math.floor(i / 8) % 8, z = Math.floor(i / 64); return [(x - 3.5) * 0.15, (y - 3.5) * 0.15, (z - 3.5) * 0.15, 0.13, (x + y + z) % 7 === 0 ? cC : cB]; }
      const q = i - 512, e = q % 12, u = (Math.floor(q / 12) / 48) * 2 - 1, r = 1.55, s1 = e & 1 ? 1 : -1, s2 = e & 2 ? 1 : -1, ax = Math.floor(e / 4);
      const p = ax === 0 ? [u, s1, s2] : ax === 1 ? [s1, u, s2] : [s1, s2, u];
      return [p[0] * r, p[1] * r, p[2] * r, 0.062, cW];
    }),
  ];
  const cur = forms[0].map((f) => ({ p: f.slice(0, 4), c: f[4].clone() }));
  let from = null, to = forms[0], morph = { t: 1 }, formIdx = 0;
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function writeVoxels() {
    for (let i = 0; i < N; i++) {
      const c = cur[i];
      if (from) {
        const e = gsap.parseEase('power3.inOut')(THREE.MathUtils.clamp(morph.t * 1.6 - rnd(i) * 0.6, 0, 1)), a = from[i], b = to[i], swirl = Math.sin(e * Math.PI) * 0.7;
        for (let q = 0; q < 4; q++) c.p[q] = a.p[q] + (b[q] - a.p[q]) * e;
        c.p[0] += swirl * (rnd(i + 77) - 0.5); c.p[1] += swirl * (rnd(i + 177) - 0.5); c.p[2] += swirl * (rnd(i + 277) - 0.5);
        c.c.copy(col.copy(a.c).lerp(b[4], e));
        dummy.rotation.set(e * Math.PI, e * Math.PI, 0);
      } else dummy.rotation.set(0, 0, 0);
      dummy.position.set(c.p[0], c.p[1], c.p[2]); dummy.scale.setScalar(Math.max(c.p[3], 0.0001)); dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix); inst.setColorAt(i, c.c);
    }
    inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  }
  writeVoxels();
  function setForm(i) {
    if (i === formIdx) return; formIdx = i;
    from = cur.map((c) => ({ p: c.p.slice(), c: c.c.clone() })); to = forms[i]; morph.t = 0;
    gsap.to(morph, { t: 1, duration: REDUCE ? 0.01 : 1.5, ease: 'none', overwrite: true, onUpdate: writeVoxels, onComplete: () => { writeVoxels(); from = null; writeVoxels(); } });
  }

  /* ---- labels ---- */
  const labels = [['Zelpi gateway', [0, 0.05, -6], 2], ['π0.5', [-3.9, 1.9, -11], 3], ['GR00T N1.7', [-1.3, 1.9, -11], 3], ['ACT', [1.3, 1.9, -11], 3], ['Your endpoint', [3.9, 1.9, -11], 3]].map(([t, p, stop]) => {
    const el = document.createElement('span'); el.className = 'tag3d'; el.textContent = t; labelHost.appendChild(el); return { el, p: V(p), stop };
  });

  /* ---- camera & frame loop ---- */
  let w = 1, h = 1; const state = { p: 0, target: 0 }, mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const keys = STOPS.map((s) => ({ pos: V(s.pos), look: V(s.look), shift: s.shift }));
  const look = new THREE.Vector3(), tmp = new THREE.Vector3(), curve = { hero: REDUCE ? 1 : 0 };
  if (!REDUCE) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  function resize() { w = innerWidth; h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; }
  addEventListener('resize', resize); resize();
  const near = (i, r = 0.6) => THREE.MathUtils.clamp(1 - Math.abs(state.p - i) / r, 0, 1);

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), time = now / 1000; last = now;
    if (document.hidden) return;
    state.p = REDUCE ? state.target : THREE.MathUtils.damp(state.p, state.target, 6, dt);
    const i = Math.min(keys.length - 2, Math.floor(state.p)), u = THREE.MathUtils.smootherstep(state.p - i, 0, 1), A = keys[i], B = keys[i + 1];
    cam.position.lerpVectors(A.pos, B.pos, u); look.lerpVectors(A.look, B.look, u);
    const portrait = w / h < 0.85, shift = A.shift + (B.shift - A.shift) * u;
    // widen on narrow screens and move the subject above the text instead of beside it
    cam.position.sub(look).multiplyScalar(portrait ? 1.75 : w / h < 1.35 ? 1.2 : 1).add(look);
    tmp.copy(cam.position).sub(look); const dist = tmp.length();
    cam.position.addScaledVector(look.clone().sub(cam.position).normalize(), -(1 - curve.hero) * 5);
    cam.position.y += (1 - curve.hero) * 2.5;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    cam.position.x += mouse.x * dist * 0.09; cam.position.y -= mouse.y * dist * 0.06;
    cam.lookAt(look);
    cam.setViewOffset(w, h, portrait ? 0 : -shift * w, portrait ? (Math.abs(shift) > 0.01 ? 0.2 * h : 0) : 0, w, h);

    L.update(); R.update();
    beamMat.opacity = near(1) * (0.13 + 0.05 * Math.sin(time * 4));
    ring.rotation.y = time; ring.scale.setScalar(1 + 0.06 * Math.sin(time * 3)); orb.position.y = -0.38 + Math.sin(time * 2) * 0.03;
    // the network grows out of the cell for its two stops, then folds away
    const ns = THREE.MathUtils.smoothstep(state.p, 1.1, 1.8) * (1 - THREE.MathUtils.smoothstep(state.p, 3.25, 3.85));
    net.scale.setScalar(Math.max(0.001, ns)); net.visible = ns > 0.01; mast.visible = state.p < 10.3;
    pulses.forEach(({ s, off }) => {
      const t = (time * (REDUCE ? 0 : 0.22) + off) % 1; if (t < 0.5) curves[0].getPoint(t * 2, s.position); else curves[1 + (Math.floor(off * 10) % 3 === 0 ? Math.floor(off * 10) % 4 : 0)].getPoint((t - 0.5) * 2, s.position);
    });
    const live = near(3, 0.8); racks[0].led.emissiveIntensity = 0.25 + live * (2.2 + Math.sin(time * 9) * 0.8); racks[0].g.position.y = live * 0.22;
    core.visible = state.p > 4.3 && state.p < 8.95; 
    const away = THREE.MathUtils.smoothstep(state.p, 1.25, 1.8) * (1 - THREE.MathUtils.smoothstep(state.p, 3.3, 3.85));
    cell.scale.setScalar(Math.max(0.001, 1 - away)); cell.position.y = -away; cell.visible = away < 0.99 && !(state.p > 4.75 && state.p < 8.5);
    const cs = THREE.MathUtils.smoothstep(state.p, 4.4, 5) * (1 - THREE.MathUtils.smoothstep(state.p, 8.2, 8.8));
    core.scale.setScalar(Math.max(0.001, cs)); core.rotation.y = REDUCE ? 0.3 : Math.sin(time * 0.35) * 0.45 + (1 - cs) * 1.5;
    renderer.render(scene, cam);
    for (const l of labels) {
      const o = near(l.stop, 0.5); l.el.style.opacity = o; if (!o) continue;
      tmp.copy(l.p).project(cam); l.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
    }
  }
  requestAnimationFrame(frame);

  return {
    setTarget: (p) => { state.target = p; },
    jump: (p) => { state.p = state.target = p; },
    setForm,
    intro: () => gsap.to(curve, { hero: 1, duration: 2.6, ease: 'power3.out' }),
    skipIntro: () => { curve.hero = 1; },
    pace: (v) => !REDUCE && gsap.to(work, { timeScale: v, duration: 0.9, ease: 'power2.inOut' }),
  };
}
