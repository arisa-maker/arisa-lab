// Gerak avatar sendiri di dalam kelas / data center (seperti di lorong kantor):
// panah kiri/kanan memutar badan, panah atas/bawah maju/mundur, atau klik lantai.
// Sampai di depan pintu KELUAR -> onExit().
import * as THREE from "../vendor/three.module.min.js";
import { animateWalk } from "./characters.js";

const SPEED = 2.2, TURN = 2.4;

export function createWalker({ bounds, obstacles = [], door, onExit }) {
  let p = null; // orang (diri sendiri) yang dikendalikan: {char, seat, free}
  let heading = Math.PI;
  let target = null, goingOut = false, exited = false;
  const keys = new Set();
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  // Titik di depan pintu (di dalam ruangan)
  const doorFront = door.pos.clone().addScaledVector(door.normal, 0.7);

  function blocked(x, z) {
    if (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1) return true;
    return obstacles.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  }

  const KEYMAP = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
  function typing(e) {
    const t = e.target;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
  }

  return {
    attach(person) { p = person; if (p) { p.free = false; exited = false; } },
    get active() { return !!p && p.free; },
    get canWalk() { return !!p; },
    // Dipanggil dari tombol/keyboard; mengembalikan true bila tombol dipakai
    key(e, down, enabled) {
      const k = KEYMAP[e.key?.toLowerCase()];
      if (!k || !p || typing(e) || document.querySelector("dialog[open]")) return false;
      if (down && !enabled) return false;
      this.hold(k, down);
      return true;
    },
    hold(k, on) {
      if (!p) return;
      if (on) {
        if (!p.free) this.standUp();
        keys.add(k);
        target = null; goingOut = false;
      } else keys.delete(k);
    },
    standUp() {
      if (!p || p.free) return;
      p.free = true;
      heading = p.char.rotation.y;
      // Berdiri sedikit di samping kursi agar tidak menabrak meja
      p.char.position.set(p.seat.pos.x, 0, p.seat.pos.z + 0.35);
      if (blocked(p.char.position.x, p.char.position.z)) p.char.position.z += 0.4;
    },
    turn(d) {
      if (!p || !p.free) return;
      heading += d;
      target = null; goingOut = false;
    },
    walkTo(point) {
      if (!p) return;
      if (!p.free) this.standUp();
      target = point.clone().setY(0);
      goingOut = false;
    },
    walkToDoor() {
      if (!p) return;
      this.walkTo(doorFront);
      goingOut = true;
    },
    sit() {
      if (!p) return;
      p.free = false;
      target = null; goingOut = false; keys.clear();
      p.char.position.copy(p.seat.pos);
      p.char.userData.walk = 0; // langsung berhenti: sesudah duduk pose jalan tidak diperbarui lagi
      animateWalk(p.char, 0, 0);
    },
    // Mengembalikan true bila avatar sedang dikendalikan (untuk kamera ikut)
    update(dt, t) {
      if (!p || !p.free) return false;
      const ch = p.char;
      let turn = 0, fwd = 0;
      if (keys.has("left")) turn += 1;
      if (keys.has("right")) turn -= 1;
      if (keys.has("up")) fwd += 1;
      if (keys.has("down")) fwd -= 0.6;
      heading += turn * TURN * dt;
      let moving = false;
      if (fwd) {
        dir.set(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(fwd * SPEED * dt);
        moving = true;
      } else if (target) {
        dir.subVectors(target, ch.position).setY(0);
        const d = dir.length();
        if (d < 0.08) {
          target = null;
        } else {
          heading = angleLerp(heading, Math.atan2(dir.x, dir.z), 0.25);
          dir.normalize().multiplyScalar(Math.min(d, SPEED * dt));
          moving = true;
        }
      }
      if (moving) {
        const nx = ch.position.x + dir.x, nz = ch.position.z + dir.z;
        // Geser per sumbu agar bisa menyusuri dinding/rak
        if (!blocked(nx, ch.position.z)) ch.position.x = nx;
        if (!blocked(ch.position.x, nz)) ch.position.z = nz;
      }
      ch.rotation.y = heading;
      animateWalk(ch, t, moving ? 1 : 0);
      // Sampai di pintu keluar
      pos.copy(ch.position).setY(0);
      if (!exited && (pos.distanceTo(doorFront) < 0.55 || (goingOut && !target))) {
        exited = true;
        keys.clear();
        target = null;
        onExit?.();
        setTimeout(() => this.sit(), 400);
        setTimeout(() => { exited = false; }, 1200);
      }
      return true;
    },
    // Kamera orang ketiga di belakang avatar, dibatasi dalam ruangan
    camera(camTarget, lookTarget) {
      const ch = p.char;
      const sx = Math.sin(heading), sz = Math.cos(heading);
      camTarget.set(ch.position.x - sx * 3.0, 2.5, ch.position.z - sz * 3.0);
      camTarget.x = THREE.MathUtils.clamp(camTarget.x, bounds.x0 - 0.1, bounds.x1 + 0.1);
      camTarget.z = THREE.MathUtils.clamp(camTarget.z, bounds.z0 - 0.1, bounds.camZ1 ?? bounds.z1 + 0.1);
      lookTarget.set(ch.position.x + sx * 2.2, 1.1, ch.position.z + sz * 2.2);
    },
  };
}

function angleLerp(a, b, k) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
