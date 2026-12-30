import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const L1 = 0.78, L2 = 0.74, SHOULDER = 0.4, DROP = 0.4;

export const mats = {
  shell: new THREE.MeshPhysicalMaterial({ color: 0xf6f6f3, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1a1b22, roughness: 0.42, metalness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xb9bcc4, roughness: 0.26, metalness: 0.95 }),
  blue: new THREE.MeshPhysicalMaterial({ color: 0x2b2be6, roughness: 0.32, clearcoat: 0.6 }),
  coral: new THREE.MeshPhysicalMaterial({ color: 0xff6a4d, roughness: 0.42, clearcoat: 0.3 }),
  white: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 0.9, side: THREE.DoubleSide }),
};

export function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
export const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, r);
const axle = (r, len) => new THREE.CylinderGeometry(r, r, len, 40).rotateX(Math.PI / 2);

// Tapered link: the hull of two circles, extruded with a bevel.
function linkGeo(len, r1, r2, depth) {
  const a = Math.acos((r1 - r2) / len), s = new THREE.Shape();
  s.absarc(0, 0, r1, a, Math.PI * 2 - a, false);
  s.absarc(len, 0, r2, -a, a, false);
  s.closePath();
  const b = 0.022;
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 28 });
  g.translate(0, 0, -(depth - b * 2) / 2); return g;
}

export class Arm {
  constructor(x, z) {
    this.base = new THREE.Vector3(x, 0, z);
    this.target = new THREE.Vector3(x * 0.75, 0.8, 0.35);
    this.grip = { v: 1 };                                   // 1 open, 0 closed
    this.root = new THREE.Group(); this.root.position.copy(this.base);
    mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.07, 48), mats.dark, this.root, 0, 0.035);
    this.yaw = new THREE.Group(); this.root.add(this.yaw);
    mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 48), mats.shell, this.yaw, 0, 0.17);
    mesh(new THREE.CylinderGeometry(0.153, 0.153, 0.014, 48), mats.blue, this.yaw, 0, 0.235);
    mesh(box(0.2, 0.26, 0.15, 0.05), mats.shell, this.yaw, 0, 0.36, -0.03);
    this.sh = new THREE.Group(); this.sh.position.y = SHOULDER; this.yaw.add(this.sh);
    mesh(axle(0.115, 0.34), mats.dark, this.sh, 0, 0, 0.03);
    mesh(linkGeo(L1, 0.125, 0.095, 0.13), mats.shell, this.sh, 0, 0, 0.125);
    mesh(axle(0.07, 0.012), mats.blue, this.sh, 0, 0, 0.204);
    mesh(box(0.34, 0.05, 0.012, 0.005), mats.dark, this.sh, L1 / 2, 0, 0.192);
    this.el = new THREE.Group(); this.el.position.x = L1; this.sh.add(this.el);
    mesh(axle(0.09, 0.31), mats.dark, this.el, 0, 0, 0.05);
    mesh(linkGeo(L2, 0.1, 0.068, 0.12), mats.shell, this.el, 0, 0, -0.03);
    mesh(axle(0.055, 0.012), mats.blue, this.el, 0, 0, 0.21);
    this.wr = new THREE.Group(); this.wr.position.x = L2; this.el.add(this.wr);
    mesh(axle(0.064, 0.2), mats.dark, this.wr, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.13, 32), mats.shell, this.wr, 0, -0.11);
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 32), mats.blue, this.wr, 0, -0.178);
    mesh(box(0.25, 0.075, 0.1, 0.022), mats.dark, this.wr, 0, -0.215);
    mesh(box(0.09, 0.05, 0.05, 0.012), mats.steel, this.wr, 0, -0.15, 0.085);   // wrist camera
    this.f = [-1, 1].map((s) => {
      const g = new THREE.Group(); this.wr.add(g);
      mesh(box(0.026, 0.17, 0.062, 0.01), mats.steel, g, 0, -0.33);
      mesh(box(0.012, 0.07, 0.056, 0.005), mats.dark, g, -s * 0.016, -0.375);
      return [g, s];
    });
  }
  update() {
    const dx = this.target.x - this.base.x, dz = this.target.z - this.base.z;
    const r = Math.max(0.2, Math.hypot(dx, dz)), h = this.target.y + DROP - SHOULDER;
    const d = Math.min(Math.hypot(r, h), L1 + L2 - 0.001);
    const a = Math.atan2(h, r) + Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const inner = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    this.yaw.rotation.y = Math.atan2(-dz, dx);
    this.sh.rotation.z = a; this.el.rotation.z = inner - Math.PI; this.wr.rotation.z = Math.PI - inner - a;
    for (const [g, s] of this.f) g.position.x = s * (0.045 + 0.062 * this.grip.v);
  }
}
