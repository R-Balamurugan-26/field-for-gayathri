/* Arms and hands that are built and that move like a person's: the elbow is a hinge at the right place, the forearm turns along its whole length,
   every finger has three joints of its own, the thumb can come across the palm, and no joint goes further than a real one does. */
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), st = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const SIDES = [['L', 1], ['R', -1]], FI = ['i', 'm', 'r', 'p'];

/* places of the joints in the standing body (right hand; x is mirrored for the left). tip and root: height and depth of each finger, index first */
const SHAPE = {
  her: { elbow: [.243, .922, -.063], root: [[.697, .027], [.699, .006], [.695, -.015], [.687, -.036]], tip: [[.615, .031], [.608, .007], [.617, -.017], [.628, -.041]], cmc: [.333, .745, .012], ttip: [.343, .668, .052], pinch: [.53, .50, .58, .66, .64, 0, .05, .24], sweet: [.28, .42, .56, .66, .67, .13, .05, .25], tips: [.025, -.095, .051], sweetAt: [.019, -.110, .047] },
  him: { elbow: [.262, .922, -.050], root: [[.694, .026], [.696, .007], [.692, -.012], [.685, -.031]], tip: [[.608, .028], [.600, .007], [.609, -.012], [.626, -.034]], cmc: [.345, .745, .014], ttip: [.364, .660, .0585], pinch: [.43, .50, .58, .66, .47, .29, .05, .23], sweet: [.17, .38, .56, .66, .58, .21, .05, .20], tips: [.018, -.105, .041], sweetAt: [.009, -.120, .042] },
};
/* shapes of a hand: how far index, middle, ring and little finger are closed (0..1), thumb across the palm, thumb bent, fingers spread, extra bend at the knuckles */
export const GRIPS = {
  relax: [.17, .22, .27, .31, .30, .22, .10, .04], flat: [.01, .01, .01, .02, .10, .05, 0, 0], open: [.06, .05, .07, .10, .05, .02, .55, 0], soft: [.12, .15, .19, .24, .22, .12, .20, 0],
  fist: [.94, .98, 1, 1, .95, .85, 0, 0], rope: [.84, .87, .90, .92, .95, .70, 0, 0], glass: [.46, .48, .50, .53, .95, .30, .10, .10], cup: [.20, .22, .24, .28, .28, .12, .05, .10],
  point: [.03, .80, .92, .97, .90, .75, 0, 0], peace: [.02, .02, .92, .96, .95, .85, .70, 0], run: [.50, .54, .58, .62, .60, .40, 0, 0], drape: [.10, .14, .20, .26, .20, .15, .10, .22],
};

export function makeHands(G) {
  const B = G.bones, D = SHAPE[G.man ? 'him' : 'her'], who = G.who, meshes = who.children.filter(o => o.isSkinnedMesh), sk = meshes[0].skeleton, A = {}, q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), a = V(), b = V(), c = V(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
  who.updateMatrixWorld(true); const wp = n => B[n].getWorldPosition(V());
  const bone = (name, parent, at) => { const o = new THREE.Bone(); o.name = name; o.position.copy(at); parent.add(o); o.userData.rest = at.clone(); B[name] = o; sk.bones.push(o); return o; };
  for (const [n, k] of SIDES) {
    /* the elbow: a forearm is four fifths of an upper arm */
    const S = wp('arm' + n), E = V(k * D.elbow[0], D.elbow[1], D.elbow[2]), W = wp('hand' + n); B['fore' + n].position.copy(E).sub(S); B['hand' + n].position.copy(W).sub(E); for (const b_ of ['fore', 'hand']) B[b_ + n].userData.rest = B[b_ + n].position.clone();
    const u = E.clone().sub(S), f = W.clone().sub(E), Lu = u.length(), Lf = f.length(); u.normalize(); f.normalize(); const H = V(-1, 0, 0); H.addScaledVector(u, -H.dot(u)).normalize();
    const o = A[n] = { k, S, E, W, u, f, Lu, Lf, H, fd: V(k * .36, -.933, 0), pn: V(-k * .933, -.36, 0), ch: Float32Array.from(GRIPS.relax), to: Float32Array.from(GRIPS.relax), tau: 0, fing: [], M0: new THREE.Matrix4(), R0: new THREE.Matrix4() };
    o.M0.makeBasis(o.fd, o.pn, c.crossVectors(o.fd, o.pn).clone()).transpose(); o.R0.makeBasis(u, H, c.crossVectors(u, H).clone()).transpose();
    bone('delt' + n, B['clav' + n], B['arm' + n].position); bone('rolA' + n, B['fore' + n], V()); bone('rolB' + n, B['fore' + n], V());
    D.root.forEach(([y, z], i) => { const [ty, tz] = D.tip[i], r = V(0, y, z), x = y_ => W.x + k * .386 * (W.y - y_); r.x = x(y); const t = V(x(ty) + k * .002, ty, tz), d = t.clone().sub(r), L = d.length(); d.normalize(); const ax = c.crossVectors(d, o.pn).normalize().clone(), sp = o.pn.clone(), j = [0, .45, .75].map(z_ => z_ * L), bs = []; let up = B['hand' + n], from = W; j.forEach((l, m) => { const p = r.clone().addScaledVector(d, l); bs.push(bone(FI[i] + m + n, up, p.clone().sub(from))); up = bs[m]; from = p; }); o.fing.push({ r, t, d, L, j, ax, sp, bs, i }); });
    const C = V(k * D.cmc[0], D.cmc[1], D.cmc[2]), T = V(k * D.ttip[0], D.ttip[1], D.ttip[2]), d = T.clone().sub(C), L = d.length(); d.normalize(); const to = o.pn.clone().multiplyScalar(.75).add(V(0, -.1, -.62)); to.addScaledVector(d, -to.dot(d)).normalize(); const j = [0, .42, .72].map(z => z * L), bs = []; let up = B['hand' + n], from = W; j.forEach((l, m) => { const p = C.clone().addScaledVector(d, l); bs.push(bone('t' + m + n, up, p.clone().sub(from))); up = bs[m]; from = p; }); o.thumb = { C, T, d, L, j, ax: c.crossVectors(d, to).normalize().clone(), bs };
  }
  sk.boneInverses = []; who.updateMatrixWorld(true); sk.init(); const id = {}; sk.bones.forEach((o, i) => { id[o.name] = i; });

  /* ---- the skin follows the new joints ---- */
  const OWN = { arm: 1, fore: 1, hand: 2, fing1: 2, fing2: 2, fing3: 2, thumb: 3 }, kind = sk.bones.map(o => { const n = o.name.slice(-1), t = OWN[o.name.slice(0, -1)]; return t && (n === 'L' || n === 'R') ? [n, t] : null; }), p = V(), acc = new Map(), put = (n, w) => { if (w > .001) acc.set(id[n], (acc.get(id[n]) || 0) + w); };
  for (const mesh of meshes) {
    if (['strands', 'hair', 'face', 'head', 'pallu', 'veshti'].includes(mesh.name)) continue; const g = mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, hard = mesh.name === 'bits' || mesh.name === 'bands', full = sw.normalized ? 255 : 1; let did = false;
    for (let i = 0; i < P.count; i++) {
      let all = 0, hand = 0, thumb = 0, n = null; acc.clear(); for (let j = 0; j < 4; j++) { const w = sw.array[i * 4 + j] / full, x = si.array[i * 4 + j], t = kind[x]; if (!w) continue; if (!t) { acc.set(x, (acc.get(x) || 0) + w); continue; } n = t[0]; all += w; if (t[1] > 1) hand += w; if (t[1] === 3) thumb += w; } if (!n || all < .004) continue; did = true;
      const o = A[n]; p.fromBufferAttribute(P, i); const e = a.copy(p).sub(o.E), m = b.copy(o.u).add(o.f).normalize(); let kE = st(-.034, .034, e.dot(m)), kW = st(-.022, .014, a.copy(p).sub(o.W).dot(o.f)); if (hard) { kW = p.y < .70 ? 1 : 0; kE = 1; } if (p.y < .74) kW = 1; if (kW > 0) kE = 1;
      const sU = a.copy(p).sub(o.S).dot(o.u) / o.Lu, dl = 1 - st(.08, .62, sU), up = all * (1 - kE); put('delt' + n, up * dl); put('arm' + n, up * (1 - dl));
      const t = a.copy(p).sub(o.E).dot(o.f) / o.Lf, r1 = hard ? 1 : st(.06, .50, t), r2 = hard ? 1 : st(.50, .94, t), fo = all * kE * (1 - kW); put('fore' + n, fo * (1 - r1)); put('rolA' + n, fo * (r1 - r2)); put('rolB' + n, fo * r2);
      const hw = all * kW; if (hw > 0) {
        const T = o.thumb, tl = a.copy(p).sub(T.C).dot(T.d); const gap = (C, d_, L_) => b.copy(d_).multiplyScalar(clamp(a.copy(p).sub(C).dot(d_), 0, L_)).add(C).distanceTo(p), I = o.fing[0], far = gap(T.C, T.d, T.L), di = gap(I.r, I.d, I.L), w_ = st(.25, .52, tl / T.L), soft_ = .0015 + .0065 * (1 - w_), th = st(.026 + .014 * w_, .013 + .013 * w_, far) * st(-.004, .018, tl) * (p.y < .712 ? st(-soft_, soft_, di - far) : 1);
        if (th > .001) { const w = hw * th, k0 = st(-.012, .016, tl), k1 = st(T.j[1] - .008, T.j[1] + .008, tl), k2 = st(T.j[2] - .006, T.j[2] + .006, tl); put('hand' + n, w * (1 - k0)); put('t0' + n, w * k0 * (1 - k1)); put('t1' + n, w * k0 * k1 * (1 - k2)); put('t2' + n, w * k0 * k1 * k2); }
        const rest = hw * (1 - th); if (rest > .001) {
          const zOf = F => F.r.z + (F.t.z - F.r.z) * clamp((F.r.y - p.y) / (F.r.y - F.t.y), 0, 1); let x = 0, best = 9; o.fing.forEach((F, z) => { const d = Math.abs(p.z - zOf(F)); if (d < best) { best = d; x = z; } }); const one = (F, w) => { const l = a.copy(p).sub(F.r).dot(F.d), k0 = st(-.013, .011, l), k1 = st(F.j[1] - .007, F.j[1] + .007, l), k2 = st(F.j[2] - .006, F.j[2] + .006, l); put('hand' + n, w * (1 - k0)); put(FI[F.i] + 0 + n, w * k0 * (1 - k1)); put(FI[F.i] + 1 + n, w * k0 * k1 * (1 - k2)); put(FI[F.i] + 2 + n, w * k0 * k1 * k2); };
          const F = o.fing[x], off = p.z - zOf(F), y = off > 0 ? x - 1 : x + 1, N = o.fing[y], l = a.copy(p).sub(F.r).dot(F.d); if (N && l < .026) { const half = Math.abs(zOf(N) - zOf(F)) / 2, s = .5 * st(half - .006, half, Math.abs(off)) * st(.026, .014, l); one(F, rest * (1 - s)); one(N, rest * s); } else one(F, rest);
        }
      }
      const L = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = L.reduce((x, y) => x + y[1], 0); let left = full === 255 ? 255 : 1; for (let j = 0; j < 4; j++) { const z = L[j]; si.array[i * 4 + j] = z ? z[0] : 0; let w = z ? z[1] / sum : 0; if (full === 255) { w = j === 3 || !L[j + 1] ? left : Math.min(left, Math.round(w * 255)); if (!z) w = 0; } sw.array[i * 4 + j] = w; left -= w; }
    }
    if (did) { si.needsUpdate = sw.needsUpdate = true; }
  }

  /* ---- every picture ---- */
  const basis = (out, x, y) => { c.crossVectors(x, y); return out.makeBasis(x, y, c); }, turn = (axis, ang, out) => out.setFromAxisAngle(axis, ang), tw = (r, ax) => { let t = 2 * Math.atan2(r.x * ax.x + r.y * ax.y + r.z * ax.z, r.w); if (t > Math.PI) t -= 2 * Math.PI; if (t < -Math.PI) t += 2 * Math.PI; return t; }, U = V(), F = V(), Hn = V(), v = V(), soft = (x, lo, hi) => { const r = x > 0 ? hi : lo, y = Math.abs(x), k = r * .7; return y <= k ? x : Math.sign(x) * (k + (r - k) * Math.tanh((y - k) / (r - k))); };
  const own = { ...GRIPS, pinch: D.pinch, sweet: D.sweet }, S = {
    A, GRIPS: own, tips: D.tips, sweetAt: D.sweetAt,
    /* the turn of an arm whose upper part points along U and whose forearm points along F (both as the collar bone sees them) */
    hinge(n, U_, F_, out, was) { const o = A[n]; Hn.crossVectors(U_, F_); const l = Hn.length(), k = was ? st(.10, .34, l) : 1; if (l > 1e-4) Hn.divideScalar(l); if (k < 1) { v.copy(o.H).applyQuaternion(was); v.addScaledVector(U_, -v.dot(U_)).normalize(); Hn.multiplyScalar(k).addScaledVector(v, 1 - k).normalize(); } return out.setFromRotationMatrix(m1.multiplyMatrices(basis(m2, U_, Hn), o.R0)); },
    /* the turn of a hand whose fingers point along f and whose palm looks along p */
    facing(n, f, p_, out) { const o = A[n]; U.copy(f).normalize(); F.copy(p_).addScaledVector(U, -p_.dot(U)).normalize(); return out.setFromRotationMatrix(m1.multiplyMatrices(basis(m2, U, F), o.M0)); },
    relax(t, go, run) { SIDES.forEach(([n, k]) => { const o = A[n], R = GRIPS.relax, Q = GRIPS.run; for (let i = 0; i < 8; i++) o.to[i] = R[i] + (Q[i] - R[i]) * run + (i < 4 ? .025 * Math.sin(t * .7 + i * .8 + k) : 0) + (i < 4 ? .05 * go : 0); }); },
    grasp(n, shape, w) { if (w < .003) return; const o = A[n], R = typeof shape === 'string' ? own[shape] : shape; w = Math.min(1, w); for (let i = 0; i < 8; i++) o.to[i] += (R[i] - o.to[i]) * w; },
    /* joints within the reach of a person: hinge at the elbow, 80 degrees of turn in the forearm, 65 and 72 in the wrist, little sideways */
    settle(dt) {
      for (const [n, k] of SIDES) { const o = A[n], a_ = B['arm' + n].quaternion, f_ = B['fore' + n].quaternion, h_ = B['hand' + n].quaternion; q3.copy(a_).multiply(f_).multiply(h_); U.copy(o.u).applyQuaternion(a_); F.copy(o.f).applyQuaternion(f_).applyQuaternion(a_); S.hinge(n, a.copy(U), b.copy(F), q, a_); a_.copy(q); v.copy(b).applyQuaternion(q2.copy(a_).invert()); f_.setFromUnitVectors(o.f, v); h_.copy(q.copy(a_).multiply(f_).invert()).multiply(q3);
        const t = tw(h_, o.f); turn(o.f, -t, q); q2.copy(h_).multiply(q); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w);               // hand = bend * turn
        const want = soft(t, 1.40, 1.40); o.tau += (want - o.tau) * (dt > 0 ? 1 - Math.exp(-dt * 22) : 1); const an = 2 * Math.acos(clamp(q2.w, -1, 1)), sn = Math.sin(an / 2); v.set(q2.x, q2.y, q2.z); if (sn > 1e-4) v.multiplyScalar(an / sn); else v.multiplyScalar(2);
        v.z = -k * soft(-k * v.z, 1.22, 1.25); v.x = soft(v.x, .36, .55); v.y = soft(v.y, .35, .35); const l = v.length(); if (l > 1e-5) turn(v.divideScalar(l), l, q2); else q2.identity(); h_.copy(q2).multiply(turn(o.f, o.tau, q)); }
    },
    /* skin of the shoulder and the forearm, and the fingers */
    dress(dt) {
      for (const [n, k] of SIDES) { const o = A[n], t = tw(B['hand' + n].quaternion, o.f); turn(o.f, t * .5, B['rolA' + n].quaternion); turn(o.f, t * .94, B['rolB' + n].quaternion); const a_ = B['arm' + n].quaternion, s = tw(a_, o.u), cs = v.copy(o.u).applyQuaternion(a_).dot(o.u); B['delt' + n].quaternion.copy(a_).multiply(turn(o.u, -s * .62 * st(-.85, -.35, cs), q));
        const r = dt > 0 ? 1 - Math.exp(-dt * 13) : 1, C = o.ch; for (let i = 0; i < 8; i++) C[i] += (o.to[i] - C[i]) * r;
        for (const f of o.fing) { const x = C[f.i], fan = [1, .15, -.65, -1.5][f.i]; f.bs[0].quaternion.copy(turn(f.sp, k * fan * (.16 * C[6] * (1 - x)), q)).multiply(turn(f.ax, x * 1.30 + C[7] * 1.1, q2)); turn(f.ax, x * 1.70, f.bs[1].quaternion); turn(f.ax, x * 1.05, f.bs[2].quaternion); }
        const T = o.thumb; T.bs[0].quaternion.copy(turn(V_Y, -k * 1.15 * C[4], q)).multiply(turn(T.ax, .30 * C[4] + .12 * C[5], q2)); turn(T.ax, .75 * C[5], T.bs[1].quaternion); turn(T.ax, .95 * C[5], T.bs[2].quaternion); }
    },
    /* a place on or near the hand (seen from the wrist, right hand) in the world */
    spot(n, x, y, z, out) { return B['hand' + n].localToWorld(out.set(n === 'L' ? -x : x, y, z)); },
  };
  S.dress(0); return S;
}
const V_Y = V(0, 1, 0);
