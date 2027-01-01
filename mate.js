/* The other one in the field. What this player's body does is written into a small packet many times a second; what arrives is played back a moment later, smoothly. */
import * as THREE from 'three';
import { makeCloth, } from './cloth.js';
import { SWAY } from './gayu.js';
export const MODES = ['walk', 'swing', 'ride', 'bench', 'drive', 'pass'];
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'pal1', 'pal2', 'pal3', 'pony1', 'pony2'], NB = BONES.length, LATE = 190;
const FACE = [['joy'], ['open'], ['blink'], ['br', 'xyzw'], ['mo', 'xyzw'], ['lid', 'xy'], ['wide'], ['blush'], ['gaze', 'xy']], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), SIZE = 6 + 12 + 8 + 6 + NB * 8 + 1 + 17 + 24 + 24 + 4;

/* F: flags {air, dance, spin, sing, crown, throne}; cloth [open, twist, phase]; wheels: six numbers of the car, the cycle or the swing; beat: where the dance began */
export function pack(G, { mode, flags, cloth, wheels, beat }) {
  const b = new Uint8Array(SIZE), v = new DataView(b.buffer); let o = 0; const f = x => { v.setFloat32(o, x || 0); o += 4; }, h = (x, k) => { v.setInt16(o, clamp(Math.round((x || 0) * k), -32767, 32767)); o += 2; }, q = x => { h(x.x, 32767); h(x.y, 32767); h(x.z, 32767); h(x.w, 32767); };
  v.setUint8(o++, MODES.indexOf(mode)); v.setUint8(o++, flags); v.setUint32(o, performance.now() >>> 0); o += 4; f(G.who.position.x); f(G.who.position.y); f(G.who.position.z); q(G.who.quaternion); { const p = G.bones.hips.position; h(p.x, 1e4); h(p.y, 1e4); h(p.z, 1e4); } for (const n of BONES) q(G.bones[n].quaternion);
  v.setUint8(o++, clamp(Math.round(G.bones.fing1R.rotation.z / .85 * 255), 0, 255)); for (const [n, ax] of FACE) for (const a of ax || '-') { const x = ax ? G.face[n].value[a] : G.face[n].value; v.setInt8(o++, clamp(Math.round(x * 84), -127, 127)); } for (let i = 0; i < 3; i++) f(cloth[i]); f(SWAY.value.x); f(SWAY.value.y); f(SWAY.value.z); for (let i = 0; i < 6; i++) f(wheels?.[i]); f(beat ?? -1e6); return b;
}
function read(b) {
  if (b.length !== SIZE) return null; const v = new DataView(b.buffer, b.byteOffset, b.length); let o = 0, ok = true; const f = (m = 2000) => { const x = v.getFloat32(o); o += 4; if (!(Math.abs(x) <= m)) { ok = false; return 0; } return x; }, h = k => { const x = v.getInt16(o) / k; o += 2; return x; }, q = () => new THREE.Quaternion(h(32767), h(32767), h(32767), h(32767)).normalize();
  const s = { mode: MODES[v.getUint8(o++)], flags: v.getUint8(o++) }; if (!s.mode) return null; s.at = v.getUint32(o); o += 4; s.p = new THREE.Vector3(f(), f(), f()); s.q = q(); s.hips = new THREE.Vector3(h(1e4), h(1e4), h(1e4)); s.b = BONES.map(q); s.fist = v.getUint8(o++) / 255; s.face = Array.from({ length: 17 }, () => v.getInt8(o++) / 84); s.cloth = [f(9), f(9), f(1e7)]; s.sway = [f(99), f(99), f(1e7)]; s.w = Array.from({ length: 6 }, () => f(1e5)); s.beat = f(1e7); return ok ? s : null;
}

/* body: {G} of the other one; the page tells where a seat is */
export function makeMate(G, { ground, cloth }) {
  const list = [], S = { G, here: false, mode: 'walk', flags: 0, p: new THREE.Vector3(), yaw: 0, v: 0, wheels: null, beat: null, front: null, seen: false }, off = { min: null }, was = new THREE.Vector3(), q = new THREE.Quaternion(), d = new THREE.Vector3(); const drape = G.man ? null : makeCloth(G); let A = null, B = null, u = 0, last = 0;
  G.who.visible = false;
  return Object.assign(S, {
    heard(b) { const s = read(b); if (!s) return false; const now = performance.now(), gap = now - s.at; if (off.min === null || Math.abs(gap - off.min) > 4000) { off.min = gap; list.length = 0; } else off.min = gap < off.min ? gap : off.min + (gap - off.min) * .004; if (list.length && s.at <= list[list.length - 1].at) return false; list.push(s); if (list.length > 24) list.shift(); last = now; S.here = true; return true; },
    gone() { list.length = 0; off.min = null; S.here = S.seen = false; S.mode = 'walk'; S.flags = 0; S.wheels = null; S.beat = S.front = null; G.who.visible = false; },
    /* which two packets are we between? and where do the car, the cycle or the swing stand now */
    when() {
      if (!S.here || !list.length) { A = null; return; } const t = performance.now() - off.min - LATE; while (list.length > 2 && list[1].at <= t) list.shift(); A = list[0]; B = list[1] || A; u = B === A ? 0 : clamp((t - A.at) / (B.at - A.at), 0, 1.25); if (B.at - A.at > 1500 || A.p.distanceTo(B.p) > 6) u = u < .5 ? 0 : 1; const N = u > .5 ? B : A; S.mode = N.mode; S.flags = N.flags; S.beat = N.beat > -1e5 ? N.beat : null; if (N.mode === 'walk' && N.flags & 2) S.front = N.w[0];
      S.wheels = null; if (A.mode === B.mode && (A.mode === 'drive' || A.mode === 'ride' || A.mode === 'swing')) S.wheels = A.w.map((a, i) => { let e = B.w[i] - a; if (i === 2 && A.mode !== 'swing') e = Math.atan2(Math.sin(e), Math.cos(e)); return a + e * u; });
    },
    /* seat: where the seat is now ({p, q}), when sitting in something that moves */
    pose(t, dt, seat, still) {
      if (!A) { G.who.visible = false; return; } const k = Math.min(u, 1); S.seen = G.who.visible = true; if (seat) { G.who.position.copy(seat.p); G.who.quaternion.copy(seat.q); } else { G.who.position.lerpVectors(A.p, B.p, u); G.who.quaternion.slerpQuaternions(A.q, B.q, k); }
      G.bones.hips.position.lerpVectors(A.hips, B.hips, k); BONES.forEach((n, i) => G.bones[n].quaternion.slerpQuaternions(A.b[i], B.b[i], k)); const fi = A.fist + (B.fist - A.fist) * k; for (const n of ['L', 'R']) { const g = n === 'L' ? -fi : fi; G.bones['fing1' + n].rotation.z = g * .85; G.bones['fing2' + n].rotation.z = g * 1.05; G.bones['fing3' + n].rotation.z = g * .95; G.bones['thumb' + n].rotation.z = g * .45; }
      let j = 0; for (const [n, ax] of FACE) for (const a of ax || '-') { const x = A.face[j] + (B.face[j] - A.face[j]) * k; j++; if (ax) G.face[n].value[a] = x; else G.face[n].value = x; }
      S.p.copy(G.who.position); S.v = dt > 0 ? d.copy(S.p).sub(was).length() / dt : 0; was.copy(S.p); d.set(0, 0, 1).applyQuaternion(G.who.quaternion); S.yaw = Math.atan2(d.x, d.z);
      if (drape && !still) { const c = A.cloth.map((a, i) => a + (B.cloth[i] - a) * k), car = S.mode === 'drive' || S.mode === 'pass', still = S.mode === 'bench' || S.mode === 'swing'; cloth(...c); SWAY.value.set(...A.sway.map((a, i) => a + (B.sway[i] - a) * k), 0); drape(t, dt, { gust: null, hold: car || S.mode === 'bench' ? 1 : 0, sit: still || S.mode === 'ride' ? 1 : 0, open: c[0], ground }); }
    },
  });
}
