/* Her pallu, her hair, her earrings and the hem of her skirt: they have weight, the wind takes them, her body is in their way,
   and they go on swinging for a moment after she has stopped. */
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), s = Math.sin;

/* the joints, from where each hangs down to its tip.  drag: how much the air holds it; keep: how firmly it holds its shape, at the top and at the tip */
const CHAINS = {
  pl: { from: 'chest', old: ['pal1', 'pal2', 'pal3'], drag: 2.5, rub: 1.5, keep: [34, 2.5], flap: .85, at: [[.155, 1.16, -.12], [.155, 1.03, -.135], [.155, .90, -.15], [.153, .76, -.157], [.15, .62, -.165], [.147, .48, -.180], [.143, .29, -.205]] },
  py: { from: 'head', old: ['pony1', 'pony2'], drag: 1.3, rub: 3.2, keep: [170, 48], flap: .35, at: [[0, 1.326, -.111], [0, 1.264, -.127], [0, 1.204, -.136], [0, 1.142, -.143], [0, 1.078, -.150]] } };

export const HEM = { value: new THREE.Vector4() }, CURL = { value: new THREE.Vector4() };   // hem: back/forth, sideways, twist, wind; curls: x, y, z, clock
export const HEM_P = `if(position.y<.66){float hw=pow(smoothstep(.66,.04,position.y),1.5),ha=uHem.z*hw;vec2 o=normalize(position.xz+1e-4);float hd=length(uHem.xy);vec2 hv=uHem.xy*hw*(hd>1e-4?.30+.70*max(dot(o,uHem.xy/hd),0.)+.25*sin(atan(o.x,o.y)*5.+uHem.w):0.);transformed.xz=mat2(cos(ha),sin(ha),-sin(ha),cos(ha))*transformed.xz+hv;}`;
export const CURL_V = `{float cy=smoothstep(1.43,1.275,position.y),cw=cy*cy*smoothstep(.080,.118,abs(position.x))*smoothstep(-.085,-.045,position.z);float cp=position.y*38.+sign(position.x)*1.7;transformed+=uCurl.xyz*cw*(1.+.35*sin(cp+uCurl.w*3.));transformed.x+=cw*.0016*sin(uCurl.w*2.3+cp);transformed.z+=cw*.0020*sin(uCurl.w*1.9+cp*1.3);}`;

export function addChains(bones, list) {
  for (const k in CHAINS) { const c = CHAINS[k]; let up = bones[c.from], b0 = V(); for (let b = up; b && b.isBone; b = b.parent) b0.add(b.userData.rest); c.id = []; for (let i = 0; i < c.at.length - 1; i++) { const p = V(...c.at[i]), b = new THREE.Bone(); b.name = k + i; b.position.copy(p).sub(b0); b.userData.rest = b.position.clone(); up.add(b); up = b; b0 = p; bones[b.name] = b; c.id.push(list.length); list.push(b); } }
}
/* what hung on the few old joints now hangs on the many new ones */
export function reweigh(pos, si, sw, names) {
  for (const k in CHAINS) { const c = CHAINS[k], old = new Set(c.old.map(n => names.indexOf(n))), n = c.at.length - 1;
    for (let v = 0; v < pos.length / 3; v++) { let w = 0; const rest = []; for (let j = 0; j < 4; j++) { const q = v * 4 + j; if (!sw[q]) continue; if (old.has(si[q])) w += sw[q]; else rest.push([si[q], sw[q]]); } if (!w) continue;
      while (rest.length > 2) { rest.sort((a, b) => b[1] - a[1]); w += rest.pop()[1]; } const y = pos[v * 3 + 1]; let i = 0; while (i < n - 1 && y < c.at[i + 1][1]) i++; const u = clamp(i + clamp((c.at[i][1] - y) / (c.at[i][1] - c.at[i + 1][1]), 0, 1) - .5, 0, n - 1), lo = Math.min(n - 2, Math.floor(u)); let x = u - lo; x = x * x * (3 - 2 * x); const b = Math.round(w * x);
      const all = [...rest, [c.id[lo], w - b], [c.id[lo + 1], b]]; for (let j = 0; j < 4; j++) { si[v * 4 + j] = all[j] ? all[j][0] : 0; sw[v * 4 + j] = all[j] ? all[j][1] : 0; } } }
}

export function makeCloth(G) {
  const B = G.bones, who = G.who, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), a = V(), b = V(), d = V(), e = V(), wind = V(), rel = V(), side = V(), hipW = V(), headW = V(), hipV = V(), headV = V(), hipA = V(), headA = V(), w3 = V();
  const restOf = n => { const p = V(); for (let k = B[n]; k && k.isBone; k = k.parent) p.add(k.userData.rest || V()); return p; }, S = {};
  for (const k in CHAINS) { const c = CHAINS[k], P = c.at.map(p => V(...p)), up = restOf(c.from), old = c.old.map(restOf); S[k] = { ...c, n: P.length, base: P.map(p => p.clone().sub(up)), dir: P.slice(1).map((p, i) => p.clone().sub(P[i])), len: P.slice(1).map((p, i) => p.distanceTo(P[i])), p: P.map(() => V()), o: P.map(() => V()), t: P.map(() => V()), own: P.map(p => { let i = 0; while (i < old.length - 1 && p.y < old[i + 1].y) i++; return [c.old[i], p.clone().sub(old[i])]; }), a0: V(), a1: V(), live: false }; S[k].dir.forEach(v => v.normalize()); }
  /* her body, as a few round things the cloth cannot enter: bone, up, back, radius */
  const BODY = [['hips', -.06, 0, .158], ['hips', .05, 0, .150], ['spine', .05, 0, .140], ['chest', .04, 0, .135], ['chest', .14, -.015, .118], ['shinL', 0, 0, .125], ['shinR', 0, 0, .125], ['shinL', -.17, 0, .118], ['shinR', -.17, 0, .118]].map(([n, y, z, r]) => ({ n, l: V(0, y, z), r, w: V() }));
  /* and her neck: her hair may blow about behind it, but never comes forward through it */
  const nape = V(), fwd = V(), neckZ = restOf('neck').z, napeAt = CHAINS.py.at.map(p => p[2] - neckZ + .014);
  const hem = { o: V(), v: V(), tw: 0, tv: 0, yaw: null, W: 0 }, curl = { o: V(), v: V() }; let first = true, clock = 0;
  const angle = () => { who.getWorldQuaternion(q0); w3.set(0, 0, 1).applyQuaternion(q0); return Math.atan2(w3.x, w3.z); };

  /* hold: 0 free, 1 kept where the pose puts it (on the bench, in the car).  open: how far the twirl has opened her saree */
  return function update(t, dt, { gust, hold = 0, open = 0, ground, sit = 0 }) {
    if (dt <= 0) return; dt = Math.min(dt, .12); clock += dt; who.updateMatrixWorld(true); const yaw = angle();
    wind.set(0, 0, 0); if (gust) wind.set(gust[1], 0, gust[0]).applyQuaternion(q0).multiplyScalar(1.9); for (const o of BODY) o.w.copy(o.l).applyMatrix4(B[o.n].matrixWorld); B.neck.getWorldPosition(nape); B.neck.getWorldQuaternion(q1); fwd.set(0, 0, 1).applyQuaternion(q1); const N = Math.max(1, Math.ceil(dt * 90)), h = dt / N;
    for (const k in S) { const c = S[k], n = c.n, up = B[c.from]; c.a1.copy(c.base[0]).applyMatrix4(up.matrixWorld);
      for (let i = 1; i < n; i++) c.t[i].copy(c.base[i]).applyMatrix4(up.matrixWorld); if (hold > .01) for (const nm of c.old) B[nm].updateWorldMatrix(false, false);
      if (!c.live || c.a1.distanceTo(c.a0) > .30 + dt * 14) { for (let i = 0; i < n; i++) { c.p[i].copy(i ? c.t[i] : c.a1); c.o[i].copy(c.p[i]); } c.a0.copy(c.a1); c.live = true; }
      for (let z = 1; z <= N; z++) { a.lerpVectors(c.a0, c.a1, z / N); c.p[0].copy(a); const T = clock - dt + h * z;
        for (let i = 1; i < n; i++) { const p = c.p[i], o = c.o[i], u = (i - 1) / (n - 2); d.copy(p).sub(o).divideScalar(h).clampLength(0, 7); rel.copy(wind).multiplyScalar(k === 'py' ? .8 : 1).sub(d); const sp = rel.length();
          e.copy(rel).multiplyScalar(c.drag * (.55 + .45 * Math.min(1, sp / 2))).addScaledVector(d, -c.rub); e.y -= 9.8;
          side.set(rel.z, 0, -rel.x); const sl = side.length(); if (sl > .05) e.addScaledVector(side, s(T * 10.5 - i * 1.25) * c.flap * u * Math.min(sp, 3.5) / sl);   // it ripples in the air that passes
          const kp = c.keep[0] + (c.keep[1] - c.keep[0]) * Math.sqrt(u); e.x += (c.t[i].x - p.x) * kp; e.y += (c.t[i].y - p.y) * kp; e.z += (c.t[i].z - p.z) * kp;
          if (open > .01) { side.set(p.x - who.position.x, 0, p.z - who.position.z); const r = side.length() || 1; e.addScaledVector(side, open * (k === 'pl' ? 15 : 9) / r); e.y += open * (k === 'pl' ? 6.5 : 3) * u; }
          b.copy(p); p.addScaledVector(d, h).addScaledVector(e, h * h); o.copy(b); }
        for (let it = 0; it < 6; it++) {
          for (let i = 1; i < n; i++) { const p = c.p[i], q = c.p[i - 1], l0 = c.len[i - 1]; d.copy(p).sub(q); const l = d.length() || 1; d.multiplyScalar((l - l0) / l); if (i > 1) { p.addScaledVector(d, -.5); q.addScaledVector(d, .5); } else p.sub(d); }
          for (let i = 2; i < n; i++) { const p = c.p[i], q = c.p[i - 2], l0 = (c.len[i - 1] + c.len[i - 2]) * .90; d.copy(p).sub(q); const l = d.length() || 1; if (l < l0) { d.multiplyScalar((l - l0) / l * .5); p.addScaledVector(d, -.5); if (i > 2) q.addScaledVector(d, .5); } }   // silk folds softly, it does not break
          for (let i = 1; i < n; i++) { const p = c.p[i], o = c.o[i]; for (const m of BODY) { d.copy(p).sub(m.w); const l = d.length(), r = k === 'py' ? m.r - .010 : m.r; if (l < r) { d.multiplyScalar((r - l) / Math.max(l, .001)); p.add(d); o.add(d); a.copy(p).sub(o).multiplyScalar(.08); o.add(a); } }   // it slides along her and does not bounce
            if (k === 'py') { const g = d.copy(p).sub(nape).dot(fwd) - napeAt[i]; if (g > 0) { p.addScaledVector(fwd, -g); o.addScaledVector(fwd, -g); a.copy(p).sub(o).multiplyScalar(.08); o.add(a); } }
            if (ground && k === 'pl') { const g = ground(p.x, p.z) + .035; if (p.y < g) { p.y = g; o.lerp(p, .3); } } } }
        for (let i = 1; i < n; i++) { const p = c.p[i]; a.copy(p); d.copy(p).sub(c.p[i - 1]); p.copy(c.p[i - 1]).addScaledVector(d, c.len[i - 1] / (d.length() || 1)); c.o[i].add(p).sub(a); } }
      c.a0.copy(c.a1); if (hold > .01) for (let i = 1; i < n; i++) { a.copy(c.own[i][1]).applyMatrix4(B[c.own[i][0]].matrixWorld); const w = hold > .98 ? 1 : 1 - Math.exp(-dt * 14 * hold); c.p[i].lerp(a, w); c.o[i].lerp(a, w); }
      up.getWorldQuaternion(q0); for (let i = 0; i < n - 1; i++) { d.copy(c.p[i + 1]).sub(c.p[i]).normalize().applyQuaternion(q1.copy(q0).invert()); const j = B[k + i]; j.quaternion.setFromUnitVectors(c.dir[i], d); q0.multiply(j.quaternion); } }

    /* the hem and the curls: one soft weight each, pulled along by her hips and by her head */
    B.hips.getWorldPosition(a); B.head.getWorldPosition(b); if (first || a.distanceTo(hipW) > .3 + dt * 14) { hipW.copy(a); headW.copy(b); hipV.set(0, 0, 0); headV.set(0, 0, 0); hem.yaw = yaw; hem.o.set(0, 0, 0); curl.o.set(0, 0, 0); hem.v.set(0, 0, 0); curl.v.set(0, 0, 0); first = false; }
    d.copy(a).sub(hipW).divideScalar(dt); hipA.copy(d).sub(hipV).divideScalar(dt).clampLength(0, 14); hipV.copy(d); hipW.copy(a); d.copy(b).sub(headW).divideScalar(dt); headA.copy(d).sub(headV).divideScalar(dt).clampLength(0, 22); headV.copy(d); headW.copy(b);
    let dy = yaw - hem.yaw; dy = Math.atan2(s(dy), Math.cos(dy)); hem.yaw = yaw; const W = dy / dt, dW = clamp((W - hem.W) / dt, -40, 40); hem.W = W; const free = (1 - hold) * (1 - sit) * (1 - Math.min(1, open * 3));
    for (let z = 0; z < N; z++) {
      e.copy(hem.o).multiplyScalar(-62).addScaledVector(hem.v, -6.5).addScaledVector(hipA, -.55).addScaledVector(hipV, -1.15).addScaledVector(wind, .9); e.y = 0; hem.v.addScaledVector(e, h); hem.o.addScaledVector(hem.v, h).clampLength(0, .075);
      hem.tv += (-48 * hem.tw - 5.5 * hem.tv - dW * .55 - W * 2.2) * h; hem.tw = clamp(hem.tw + hem.tv * h, -.34, .34);
      e.copy(curl.o).multiplyScalar(-150).addScaledVector(curl.v, -7).addScaledVector(headA, -.75).addScaledVector(headV, -1.0).addScaledVector(wind, .9); curl.v.addScaledVector(e, h); curl.o.addScaledVector(curl.v, h).clampLength(0, .026); }
    who.getWorldQuaternion(q0).invert(); a.copy(hem.o).applyQuaternion(q0).multiplyScalar(free); HEM.value.set(a.x, a.z, hem.tw * free, clock * 3.1); B.head.getWorldQuaternion(q0).invert(); a.copy(curl.o).applyQuaternion(q0); CURL.value.set(a.x, a.y, a.z, clock);
  };
}
