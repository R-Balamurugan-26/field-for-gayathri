/* What the two of them do at the small places: drinking tea, eating a sweet, drawing a kolam, ringing the bell, floating a lamp, and how they
   sit and pass the time. Every one is a little scene on its own clock: where they stand, which way they face, both hands, the fingers, the eyes,
   the mouth and the thing in the hand. */
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), s = Math.sin, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* from a to b it rises, from c to d it falls again */
const span = (x, a, b, c, d) => ease(a, b, x) * (1 - ease(c, d, x));

/* seconds; and the moments at which something happens in the field (play.js listens for them) */
export const ACTS = { tea: { len: 11.2, turn: 1.55, back: 8.7 }, sweet: { len: 8.2, turn: 1.25, back: 99 }, kolam: { len: 10.4, pour: [1.0, 9.0] }, bells: { len: 7.6, pull: [1.35, 2.45] }, lamp: { len: 8, go: 3.35 } };
const SIPS = [[4.5, 5.75], [6.9, 8.0]], BITES = [3.0, 5.35];

/* how full the hand is at this moment: 1 while the glass or the sweet is carried */
const held = { tea: a => a > .82 && a < 9.95, sweet: a => a > .78 && a < BITES[1], lamp: a => a > .1 && a < ACTS.lamp.go, kolam: a => a > .25 && a < 9.7 };

/* where a thing lies in a hand, seen from the wrist (right hand): the glass, the rope, the palm itself, between thumb and finger, a bowl on the palm */
const GLASS = [.012, -.094, .018], ROPE = [-.004, -.088, .018], PALM = [-.0115, -.074, .018], BOWL = [.018, -.085, .018];
export function makeActing(G) {
  const B = G.bones, v = V(), m = V(), S = { w: 0, kneel: 0, face: null, n: null, a: 0 }; let last = null, sit = 0, sitAt = 0;
  const up = () => G.who.updateMatrixWorld(true), mouth = (x, y, z) => { B.head.localToWorld(m.set(x, (G.man ? -.011 : .034) + y, .150 + z)); return G.who.worldToLocal(m); };
  /* hands: where a thing lies in them (seen from the wrist of the right hand) */
  S.pose = ({ t, dt, q, hold, aim, turnBy, br, plant, place, grasp }) => {
    const A = q.act; if (A) last = A; S.w += ((A ? 1 : 0) - S.w) * (1 - Math.exp(-dt * (A ? 9 : 6))); S.kneel = 0; S.face = null; const w = S.w;
    if (w < .003 || !last) { S.n = null; return; } const a = S.a = A ? A.a : (last.a += dt), n = S.n = last.n, to = last.to; up();
    const both = f => { f('L', 1); f('R', -1); }, F = S.face = { mo: [.25, .05, 0, 0], br: [.1, .05, 0, 0], lid: [0, 0], gaze: [0, 0], joy: 0, open: 0, w };
    const kneel = k => { S.kneel = Math.max(S.kneel, k * w); k *= w; if (k < .003) return; plant(k, .29, .10); turnBy('spine', .36 * k, 0, 0); turnBy('chest', .22 * k, 0, 0); turnBy('head', -.10 * k, 0, 0); };
    const at = () => { if (!to) return v.set(-.1, .95, .45); v.set(...to); G.who.worldToLocal(v); return v; };
    /* a standing thing in the right hand: its axis (u), the way the fingers point (f) */
    const upright = (P, u, f, g, k, e) => { const d = f[0] * u[0] + f[1] * u[1] + f[2] * u[2], h = f.map((x, i) => x - d * u[i]); place('R', P, h, [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]], g, k, e); };
    /* weight goes over to one leg, the shoulders answer */
    const lean = (x, k) => { if (q.sit || q.still) return; B.hips.position.x += .022 * x * k; turnBy('hips', 0, 0, -.045 * x * k); turnBy('spine', 0, 0, .040 * x * k); turnBy('chest', 0, 0, .018 * x * k); };
    const mix3 = (a_, b_, k) => a_.map((x, i) => lerp(x, b_[i], k));

    if (n === 'tea') {
      const pick = span(a, .05, .74, 1.0, 1.70), put = span(a, 8.95, 9.75, 10.05, 10.8), rch = Math.max(pick, put), shut = Math.max(ease(.55, .86, a) * (1 - ease(9.86, 10.1, a)), 0), blow = span(a, 2.4, 3.1, 4.0, 4.6), sip = Math.max(...SIPS.map(([x, y]) => span(a, x - .15, x + .5, y - .35, y + .2))), near = Math.max(blow, sip), aah = span(a, 5.75, 6.15, 6.5, 6.95) + span(a, 8.0, 8.3, 8.6, 9.0), carry = span(a, .78, 1.5, 9.1, 9.75);
      lean(-.7 * rch + .6 * (1 - rch), w); turnBy('spine', (.20 * rch - .025 * sip + .03 * blow) * w, -.12 * rch * w, 0); turnBy('chest', (.10 * rch - .02 * sip - .04 * aah + .012 * br) * w, .16 * rch * w, 0); turnBy('neck', (.08 * blow - .03 * sip) * w, 0, 0); turnBy('head', (.14 * rch + .10 * blow - .09 * sip - .05 * aah) * w, (-.08 * rch + .05 * s(a * .9) * aah) * w, (.05 * aah) * w); turnBy('clavR', 0, -.10 * rch * w, -.05 * near * w); both((n, k) => turnBy('clav' + n, 0, 0, k * .05 * aah * w)); up();
      if (rch > .002) { at(); const o = 1 - shut; upright([v.x - .060 * o, v.y + .012 * o, v.z - .030 * o], [0, 1, 0], [.34, -.04, .94], GLASS, rch * w, [.45, -1, -.35]); }
      if (carry > .002) { const c = carry * (1 - rch) * w, M = mouth(0, 0, 0), ti = .10 * blow + .66 * sip, u = [0, Math.cos(ti), -Math.sin(ti)], o = [0, Math.sin(ti), Math.cos(ti)], lip = [0, 1, 2].map(i => [M.x, M.y, M.z + .006][i] - u[i] * .034 + o[i] * .026), P = mix3(mix3([-.060, 1.000 + .004 * br, .262], [M.x - .004, M.y - .080, M.z + .078], blow), lip, sip); upright(P, u, mix3([.42, 0, .90], [.66, .05, .75], near), GLASS, c, mix3([.38, -1, -.20], [.75, -1, -.05], near)); }
      grasp('R', 'open', rch * (1 - shut) * w); grasp('R', 'glass', Math.max(shut, 0) * w); grasp('L', 'relax', w);
      const puff = blow * (.5 + .5 * s(a * 5.2)); F.mo = [.25 + .6 * aah, -.25 * blow + .3 * aah, .95 * blow + .55 * sip, .10 * puff]; F.lid = [.35 * blow + .62 * sip + .9 * aah, .35 * blow + .62 * sip + .9 * aah]; F.br = [.15 + .35 * aah + .2 * blow, .2 * aah, 0, 0]; F.gaze = [0, -.75 * Math.max(rch, near)]; F.joy = .30 * aah;
    }
    else if (n === 'sweet') {
      const pick = span(a, .05, .72, .95, 1.55), show = span(a, 1.1, 1.7, 2.2, 2.65), bite = Math.max(...BITES.map(b => span(a, b - .62, b - .10, b + .18, b + .70))), chew = span(a, 3.25, 3.5, 4.5, 4.8) + span(a, 5.6, 5.85, 6.9, 7.2), yum = span(a, 5.95, 6.6, 7.5, 8.2), carry = span(a, .74, 1.4, 5.55, 6.3), shut = ease(.62, .80, a) * (1 - ease(5.45, 5.9, a)), jaw = s(a * 9.5);
      lean(-.6 * pick + .5 * (1 - pick) + .4 * s(a * 2.5) * yum, w); turnBy('spine', .18 * pick * w, -.10 * pick * w, 0); turnBy('chest', (.09 * pick - .04 * yum + .012 * br) * w, .14 * pick * w, .025 * s(a * 2.5 + .7) * yum * w); turnBy('neck', .05 * bite * w, 0, 0); turnBy('head', (.13 * pick + .10 * show + .05 * bite - .04 * yum + .014 * jaw * chew) * w, (-.08 * pick + .05 * s(a * 1.3) * chew) * w, (.05 * show + .07 * s(a * 2.5) * yum) * w); turnBy('clavR', 0, -.10 * pick * w, -.04 * bite * w); both((n, k) => turnBy('clav' + n, 0, 0, k * .05 * yum * w)); up();
      if (pick > .002) { at(); const o = 1 - ease(.55, .80, a); place('R', [v.x - .01 * o, v.y + .045 * o + .05 * ease(.90, 1.3, a), v.z - .02 * o], [.16, -.66, .74], [-.06, -.72, -.70], G.hands.sweetAt, pick * w, [.50, -1, -.30]); }
      if (carry > .002) { const c = carry * (1 - pick) * w, M = mouth(0, 0, 0), gone = a > BITES[1] ? ease(BITES[1] + .1, BITES[1] + .9, a) : 0; place('R', mix3([-.075, 1.055 + .008 * s(a * 2), .270], [M.x - .004, M.y - .004 - .06 * gone, M.z + .022 + .05 * gone], bite), mix3([.46, .62, .62], [.52, .74, -.30], bite), mix3([.30, .46, -.82], [.10, -.42, -.90], bite), G.hands.sweetAt, c, mix3([.40, -1, -.25], [.62, -1, -.05], bite)); }
      if (yum > .002) { const M = mouth(0, 0, 0); hold('R', -.045, 1.030, .172, yum * w, .7, -1, -.15); up(); aim('R', .88, .40, .05, yum * w, .05, 0, -1); grasp('R', 'soft', yum * w); }
      grasp('R', 'sweet', Math.max(shut, 0) * w); if (a < .7) grasp('R', [.30, .34, .48, .56, .60, .12, .1, .15], pick * (1 - shut) * w); grasp('L', 'relax', w); F.mo = [.3 + .55 * yum + .2 * show + .10 * jaw * chew, .12 * yum - .16 * chew + .18 * jaw * chew, .30 * chew + .12 * s(a * 9.5 + 1.2) * chew, .62 * span(a, BITES[0] - .5, BITES[0] - .12, BITES[0], BITES[0] + .12) + .66 * span(a, BITES[1] - .5, BITES[1] - .12, BITES[1], BITES[1] + .12)]; F.lid = [.88 * yum + .25 * bite, .88 * yum + .25 * bite]; F.br = [.3 * show + .4 * yum + .15 * chew, .15 * yum, 0, 0]; F.gaze = [0, -.7 * Math.max(pick, show)]; F.joy = .45 * show * (1 - bite);
    }
    else if (n === 'kolam') {
      const k = span(a, 0, .95, 9.1, 10.1), pour = span(a, .85, 1.35, 8.7, 9.2), dip = Math.pow(Math.max(0, s(a * 2.05 - 1.2)), 5) * pour; kneel(k); at(); const tx = v.x, tz = v.z, side = clamp(Math.atan2(tx, tz + .5), -.75, .75); turnBy('spine', .24 * pour * (1 - .5 * dip) * w, .20 * side * pour * w, 0); turnBy('chest', .05 * pour * w, .18 * side * pour * w, 0); turnBy('neck', 0, .24 * side * pour * w, 0); turnBy('head', -.02 * pour * w, .28 * side * pour * w, .02 * s(a * 1.7) * pour * w); up();
      const bowl = [.085, .520, .300]; place('L', bowl, [-.62, .06, .78], [.05, 1, .02], BOWL, k * w, [.45, -1, -.25]); grasp('L', 'cup', k * w); const reach = clamp(tz * .26 + .20, .36, .56), px = clamp(tx * .34, -.38, .18); place('R', mix3([px, .105 + .010 * s(a * 6), reach], [bowl[0] - .012, bowl[1] + .030, bowl[2] + .005], dip), mix3([.18, -.74, .64], [.52, -.66, .54], dip), [-.05, -.62, -.78], G.hands.tips, pour * w, [.45, -.5, -.45]); grasp('R', 'pinch', pour * w);
      F.gaze = [clamp(side * .8, -.7, .7) * pour, -.8 * pour]; F.mo = [.35 + .4 * ease(8.8, 9.4, a), .1, .10 * pour, 0]; F.br = [.12, .1, 0, 0]; F.joy = .8 * ease(9.3, 9.8, a);
    }
    else if (n === 'bells') {
      const look = span(a, 0, .45, 2.9, 3.3), grab = span(a, .25, .95, 2.75, 3.35), shut = span(a, .78, .98, 2.72, 2.95), [p1, p2] = ACTS.bells.pull, pull = span(a, p1 - .32, p1, p1 + .18, p1 + .66) + span(a, p2 - .32, p2, p2 + .18, p2 + .66), pray = span(a, 3.2, 4.0, 5.9, 6.6), bow = span(a, 4.0, 4.6, 5.2, 5.8), after = span(a, 6.15, 6.75, 7.1, 7.6);
      lean(-.6 * grab, w); turnBy('spine', (-.05 * look + .11 * pull + .10 * bow) * w, -.05 * pull * w, .03 * pull * w); turnBy('chest', (-.04 * look + .05 * pull) * w, 0, 0); turnBy('head', (-.24 * look + .06 * pull + .18 * bow - .12 * after) * w, 0, .03 * after * w); both(n => { const k = .15 * pull * w; turnBy('thigh' + n, -k, 0, 0); turnBy('shin' + n, 2 * k, 0, 0); turnBy('foot' + n, -k, 0, 0); }); B.hips.position.y -= .010 * pull * w; if (!q.still) turnBy('clavR', 0, 0, -.17 * grab * (1 - .5 * pull) * w); up();
      if (grab > .002) { at(); const o = 1 - shut; upright([v.x - .030 * o, v.y - .13 * pull - .02, v.z - .030 * o], [0, 1, 0], [.55, .05, .83], ROPE, grab * w, [.55, -1, -.10]); grasp('R', 'open', grab * (1 - shut) * w); grasp('R', 'rope', shut * w); }
      if (pray > .002) both((n, k) => { place(n, [k * .002, 1.085 - .03 * bow, .205 + .04 * bow], [-k * .06, .90, .42], [-k, 0, 0], PALM, pray * w, [.75, -.8, -.1]); grasp(n, 'flat', pray * w); });
      if (after > .002) { hold('R', -.045, 1.030, .172, after * w, .7, -1, -.15); up(); aim('R', .88, .40, .05, after * w, .05, 0, -1); grasp('R', 'soft', after * w); }
      F.lid = [.95 * bow, .95 * bow].map(x => Math.max(x, .95 * span(a, 3.5, 3.9, 5.5, 5.9))); F.mo = [.45 + .25 * pray, .1, 0, 0]; F.br = [.45 * look + .2 * after, .35 * pray, 0, 0]; F.gaze = [0, .75 * Math.max(look, after)]; F.joy = Math.max(.65 * pull, .8 * after);
    }
    else if (n === 'lamp') {
      const k = span(a, 1.9, 2.9, 4.9, 5.9), carry = span(a, 0, .5, 3.40, 3.80), lift = span(a, .6, 1.25, 1.8, 2.5), low = span(a, 2.2, 3.25, 3.5, 4.0), push = span(a, 3.45, 4.05, 4.6, 5.2), pray = span(a, 5.5, 6.2, 7.2, 8), wy = last.water ?? .02; const dn = Math.max(low, .8 * push); kneel(k); turnBy('spine', .36 * dn * w, 0, 0); turnBy('chest', .30 * dn * w, 0, 0); turnBy('neck', -.16 * dn * w, 0, 0); turnBy('head', (.16 * carry * (1 - lift) + .08 * lift - .26 * dn + .05 * pray) * w, 0, .03 * pray * w); up();
      const y = lerp(lerp(.945, 1.060, lift), wy + .075, low), z = lerp(lerp(.265, .275, lift), .50, low); if (carry > .002) both((n, g) => { place(n, [g * .034, y, z], [-g * .50, .06 - .16 * low, .86], [-g * .22, .96, .10], PALM, carry * w, [.55, -1, -.20 - .2 * low]); grasp(n, 'cup', carry * w); });
      if (push > .002) { const f = span(a, 3.6, 4.2, 4.3, 4.9); both((n, g) => { place(n, [g * (.085 + .02 * f), wy + .075, .48 + .07 * f], [g * .05, -.10, .99], [-g * .85, -.50, .10], PALM, push * w, [.55, -.6, -.4]); grasp(n, 'soft', push * w); }); }
      if (pray > .002) both((n, k) => { place(n, [k * .002, 1.080, .205], [-k * .06, .90, .42], [-k, 0, 0], PALM, pray * w, [.75, -.8, -.1]); grasp(n, 'flat', pray * w); });
      F.gaze = [0, -.75 * Math.max(carry, push) - .30 * pray]; F.mo = [.55, .1, 0, 0]; F.br = [.15, .25, 0, 0]; F.lid = [.15, .15]; F.joy = .55 * Math.max(span(a, 3.5, 4.1, 5.2, 5.8), span(a, 6.3, 6.8, 7.6, 8));
    }
  };

  /* sitting: after a while they lean back on their hands and look up, swing a foot, or talk with their hands when the other one sits near */
  S.sitting = ({ t, dt, q, hold, aim, turnBy, w, br, place, grasp }) => {
    sit = w > .5 && !q.mood ? sit + dt : 0; if (sit < dt * 1.5) sitAt = t; if (sit < 4) return; const T = (t - sitAt - 4) % 24, near = q.near ? 1 : 0, back = span(T, 0, 1.6, 6.0, 7.6) * w, talk = span(T, 9.5, 10.4, 14.5, 15.4) * w, feet = span(T, 16.5, 17.3, 21.5, 22.5) * w;
    if (back > .003) { turnBy('hips', -.10 * back, 0, 0); turnBy('spine', -.13 * back, 0, 0); turnBy('chest', -.05 * back - .012 * br * back, 0, 0); turnBy('head', -.08 * back + .02 * s(t * .6) * back, .12 * s(t * .42) * back, .04 * back); G.who.updateMatrixWorld(true); for (const [n, k] of [['L', 1], ['R', -1]]) { hold(n, k * .215, .395, -.120, back, .35, .1, -1); G.who.updateMatrixWorld(true); aim(n, k * .45, -.50, -.72, back, 0, -.85, .50); grasp(n, 'soft', back); } }
    if (talk > .003) { const u = s(t * 1.7), v_ = s(t * 2.3 + 1); turnBy('chest', .015 * u * talk, .04 * v_ * talk, 0); turnBy('head', .03 * s(t * 2.4) * talk, 0, .04 * v_ * talk); G.who.updateMatrixWorld(true); hold('R', -.150 - .035 * u, .930 + .035 * v_, .262 + .02 * u, talk, .5, -1, -.25); if (near) hold('L', .150 + .03 * v_, .890 + .025 * u, .25, talk * .8, .5, -1, -.25); G.who.updateMatrixWorld(true); aim('R', .12, .28 + .12 * u, .95, talk, .62, .75 + .25 * v_, -.1); if (near) aim('L', -.15, .22 + .10 * v_, .95, talk * .8, -.70, .65, -.1); grasp('R', [.16, .22, .28, .34, .18, .10, .25, .05], talk); if (near) grasp('L', 'soft', talk * .8); }
    if (feet > .003) { for (const [n, k] of [['L', 0], ['R', 2.2]]) { const u = .5 + .5 * s(t * 2.8 + k); turnBy('shin' + n, -.36 * u * feet, 0, 0); turnBy('foot' + n, (.30 * u - .12) * feet, 0, 0); } turnBy('spine', 0, 0, .020 * s(t * 2.8) * feet); turnBy('head', 0, 0, -.035 * s(t * 2.8) * feet); }
  };
  /* the face of the scene goes over the quiet face */
  S.look = X => { const f = S.face; if (!f) return 0; const k = f.w, mix = (o, a, c) => { o[a] += (c - o[a]) * k; }; ['x', 'y', 'z', 'w'].forEach((a, i) => { mix(X.mo.value, a, f.mo[i]); mix(X.br.value, a, f.br[i]); }); ['x', 'y'].forEach((a, i) => { mix(X.lid.value, a, f.lid[i]); mix(X.gaze.value, a, f.gaze[i]); }); return f.joy * k; };
  return S;
}

/* ---- the thing in the hand: placed from the bones of the hand, so the other one's body can carry it too ---- */
export function makeProps({ scene, PLC }) {
  const sets = new Map(), h = V(), h2 = V(), o = V(), e = V(), up = V(0, 1, 0), d = V(), q = new THREE.Quaternion(), stand = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
  const make = () => { const S = { tea: PLC.glass(), sweet0: PLC.sweet(0), sweet1: PLC.sweet(1), kolam: PLC.bowl(), lamp: PLC.lotusOne() }; for (const k in S) { S[k].visible = false; scene.add(S[k]); } return S; };
  return {
    make: G => { if (!sets.has(G)) sets.set(G, make()); },
    hide: G => { const S = sets.get(G); if (S) for (const k in S) S[k].visible = false; },
    /* returns the place of a flame, if there is one */
    show(G, n, a, k = 0) {
      const S = sets.get(G) || (sets.set(G, make()), sets.get(G)); for (const z in S) S[z].visible = false; const at = held[n]; if (!at || !at(a)) return null; const B = G.bones, yaw = G.who.quaternion, g = S[n === 'sweet' ? n + k : n]; B.handR.getWorldPosition(h); B.handL.getWorldPosition(h2);
      g.visible = true; const H = G.hands, turned = n => B['hand' + n].getWorldQuaternion(q);
      if (n === 'tea') { H.spot('R', ...GLASS, g.position); g.quaternion.copy(turned('R')).multiply(stand); g.scale.setScalar(.047); const c = PLC.cupAt, l = c && c.distanceTo(g.position) < .3 ? Math.max(1 - ease(.82, 1.15, a), ease(9.55, 9.90, a)) : 0; if (l > 0) { g.position.lerp(c, l); g.quaternion.slerp(q.identity(), l); } const drunk = .35 * ease(SIPS[0][0] + .4, SIPS[0][1], a) + .35 * ease(SIPS[1][0] + .4, SIPS[1][1], a); if (g.tea_) { g.tea_.scale.y = 1 - drunk; } }
      else if (n === 'sweet') { H.spot('R', ...H.sweetAt, g.position); g.quaternion.copy(turned('R')); g.scale.setScalar(.037 * (a > BITES[0] + .02 ? .78 : 1)); }
      else if (n === 'kolam') { H.spot('L', ...BOWL, g.position); g.position.y += .012; g.scale.setScalar(ease(.25, .5, a) * (1 - ease(9.4, 9.7, a))); }
      else { H.spot('L', ...PALM, h); H.spot('R', ...PALM, h2); g.position.copy(h).add(h2).multiplyScalar(.5); g.position.y += .012; g.quaternion.copy(yaw); g.scale.setScalar(1.2 * ease(.1, .5, a)); const f = ease(.75, 1.1, a); return f > .01 ? [g.position.x, g.position.y + .175, g.position.z, .072 * f] : null; }
      return null;
    },
    hand: (G, out) => G.hands.spot('R', ...G.hands.tips, out),
  };
}
/* how far the rope of the bell is pulled at this moment */
export const tugAt = a => ACTS.bells.pull.reduce((k, p) => Math.max(k, span(a, p - .30, p, p + .18, p + .62)), 0);
/* and how firmly it is held: then the rope goes where the hand goes */
export const gripAt = a => ease(.80, 1.0, a) * (1 - ease(2.72, 2.95, a));
export const ropeIn = (G, out) => G.hands.spot('R', ...ROPE, out);
