/* Dance steps that are counted, not recorded: every key is a pose that is reached exactly on a beat of the song.
   Because a step depends only on the beat, two dancers who hear the same song always move together.
   Units are metres in the dancer's own space: x to the left hand, y up, z to the front. */
import * as THREE from 'three';

/* R, L: hands. FR, FL: feet [aside, lift, ahead]. hx, hy: hips aside and down. roll, yaw: of the hips. cx, cy: chest. hd: head [nod, turn, tilt].
   to: the body turns to the partner, look: the head does. up: shoulders [left, right]. aR, aL: where the fingers point */
const BASE = { R: [-.25, .93, .17], L: [.25, .93, .17], aR: null, aL: null, FR: [0, 0, 0], FL: [0, 0, 0], hx: 0, hy: -.012, roll: 0, yaw: 0, cx: 0, cy: 0, hd: [0, 0, 0], to: 0, look: 0, up: [0, 0] };
const key = (...k) => k.map(q => ({ ...BASE, ...q })), upR = [-.28, 1.43, .11], upL = [.28, 1.43, .11], dnR = [-.25, .99, .25], dnL = [.25, .99, .25], colR = [-.072, 1.100, .135], colL = [.072, 1.100, .135], hipR = [-.205, .915, .035], hipL = [.205, .915, .035], chR = [-.030, 1.060, .175], chL = [.030, 1.045, .190];

export const STEPS = {
  /* ---- loud parts ---- */
  kuthu: { fi: [1, 1, 1, 1, 1, .2, 1, 1], k: key(                                                       // fists up and down, knees up: the street dance of every festival
    { R: upR, L: dnL, FR: [0, .10, .07], hx: .035, roll: .06, cy: .16, hd: [0, 0, -.08] }, { R: dnR, L: upL, FL: [0, .10, .07], hx: -.035, roll: -.06, cy: -.16, hd: [0, 0, .08] },
    { R: upR, L: dnL, FR: [0, .10, .07], hx: .035, roll: .06, cy: .16, hd: [0, 0, -.08] }, { R: dnR, L: upL, FL: [0, .10, .07], hx: -.035, roll: -.06, cy: -.16, hd: [0, 0, .08] },
    { R: upR, L: upL, FR: [-.05, 0, 0], hy: -.045, hd: [-.10, 0, 0] }, { R: [-.30, 1.14, .24], L: [.30, 1.14, .24], FR: [-.05, 0, 0], FL: [.05, 0, 0], hy: -.06, cx: .12 }, { R: upR, L: upL, FL: [.05, 0, 0], hy: -.030, hd: [-.10, 0, 0] }, { R: dnR, L: dnL, hy: -.05, cx: .10 }) },
  collar: { fi: [.8, .8, .8, .8, 0, 0, 0, .7], k: key(                                                      // he lifts his collar, twice, and opens his arms
    { R: colR, L: colL, cx: -.06, hd: [-.08, 0, 0] }, { R: [-.150, 1.135, .205], L: [.150, 1.135, .205], cx: -.11, hd: [-.16, 0, .05], hy: -.03 }, { R: colR, L: colL, cx: -.06, hd: [-.06, 0, 0], hx: .03 }, { R: [-.150, 1.135, .205], L: [.150, 1.135, .205], cx: -.11, hd: [-.16, 0, -.05], hy: -.03, hx: -.03 },
    { R: [-.39, 1.02, .10], L: [.39, 1.02, .10], FR: [-.07, 0, 0], hy: -.04, look: .4 }, { R: [-.39, 1.05, .10], L: [.39, 1.05, .10], FR: [-.07, 0, 0], up: [.16, 0], hx: .03, roll: .05, look: .5 }, { R: [-.39, 1.05, .10], L: [.39, 1.05, .10], up: [0, .16], hx: -.03, roll: -.05, look: .5 }, { R: dnR, L: dnL, hy: -.045, cx: .08 }) },
  point: { k: key(                                                       // one hand on the hip, the other draws from the grass to the sky
    { R: [.02, .90, .27], L: hipL, hx: .04, roll: .07, cy: .22, hy: -.04, hd: [.10, 0, 0] }, { R: [-.40, 1.43, .09], L: hipL, aR: [-.6, 1, .1], hx: -.045, roll: -.07, cy: -.20, FL: [.03, 0, 0], hd: [-.12, -.35, 0] }, { R: [.02, .90, .27], L: hipL, hx: .04, roll: .07, cy: .22, hy: -.04, hd: [.10, 0, 0] }, { R: [-.40, 1.43, .09], L: hipL, aR: [-.6, 1, .1], hx: -.045, roll: -.07, cy: -.20, FL: [.03, 0, 0], hd: [-.12, -.35, 0] },
    { R: [-.10, 1.08, .30], L: [.10, 1.08, .30], hy: -.035, cy: .10 }, { R: [-.30, 1.10, .22], L: [.02, 1.08, .30], FR: [-.08, 0, 0], hx: -.04, cy: -.16 }, { R: [-.02, 1.08, .30], L: [.30, 1.10, .22], FL: [.08, 0, 0], hx: .04, cy: .16 }, { R: dnR, L: hipL, hy: -.03 }) },
  clap: { k: key(
    { R: [-.34, 1.12, .17], L: [.34, 1.12, .17], FR: [-.09, 0, 0], hx: -.03 }, { R: [-.026, 1.03, .30], L: [.026, 1.03, .30], aR: [.25, .7, .8], aL: [-.25, .7, .8], FR: [-.09, 0, 0], FL: [-.05, .04, 0], hx: -.05, hy: -.03, hd: [.06, 0, .08] }, { R: [-.34, 1.12, .17], L: [.34, 1.12, .17], FL: [.09, 0, 0], hx: .03 }, { R: [-.026, 1.03, .30], L: [.026, 1.03, .30], aR: [.25, .7, .8], aL: [-.25, .7, .8], FL: [.09, 0, 0], FR: [.05, .04, 0], hx: .05, hy: -.03, hd: [.06, 0, -.08] },
    { R: [-.30, 1.40, .14], L: [.30, 1.40, .14], hd: [-.10, 0, 0] }, { R: [-.16, 1.49, .25], L: [.16, 1.49, .25], aR: [.5, 1, .2], aL: [-.5, 1, .2], FR: [0, .08, .05], hd: [-.14, 0, 0] }, { R: [-.30, 1.40, .14], L: [.30, 1.40, .14], hd: [-.10, 0, 0] }, { R: [-.16, 1.49, .25], L: [.16, 1.49, .25], aR: [.5, 1, .2], aL: [-.5, 1, .2], FL: [0, .08, .05], hd: [-.14, 0, 0] }) },
  veshti: { fi: [1, .9, 1, .9, .3, .3, .2, .8], k: key(                                                      // the hero's way: a flick at the cloth, a small kick, and hands on the hips
    { R: [-.20, .76, .17], L: [.20, .76, .17], hy: -.06, cx: .16, hd: [-.10, 0, 0] }, { R: [-.21, .95, .20], L: [.21, .95, .20], FR: [0, .11, .17], cx: -.06, hd: [-.08, 0, 0] }, { R: [-.20, .76, .17], L: [.20, .76, .17], hy: -.06, cx: .16, hd: [-.10, 0, 0] }, { R: [-.21, .95, .20], L: [.21, .95, .20], FL: [0, .11, .17], cx: -.06, hd: [-.08, 0, 0] },
    { R: hipR, L: hipL, up: [.14, 0], roll: .05, hx: .03, look: .5 }, { R: hipR, L: hipL, up: [0, .14], roll: -.05, hx: -.03, look: .5 }, { R: hipR, L: upL, FL: [.05, 0, 0], hd: [-.12, 0, 0], hx: -.03 }, { R: dnR, L: dnL, hy: -.04 }) },
  round: { k: key(                                                       // once round, arms out, and a clap when the front comes back
    { R: [-.38, 1.16, .10], L: [.38, 1.16, .10], hy: -.03 }, { R: [-.40, 1.20, .02], L: [.40, 1.20, .02], FR: [0, .05, 0], to: 1.57 }, { R: [-.40, 1.24, .02], L: [.40, 1.24, .02], FL: [0, .05, 0], to: 3.14 }, { R: [-.40, 1.20, .02], L: [.40, 1.20, .02], FR: [0, .05, 0], to: 4.71 },
    { R: [-.34, 1.12, .17], L: [.34, 1.12, .17], to: 6.283, hy: -.03 }, { R: [-.026, 1.03, .30], L: [.026, 1.03, .30], aR: [.25, .7, .8], aL: [-.25, .7, .8], hy: -.04 }, { R: upR, L: upL, hd: [-.12, 0, 0] }, { R: dnR, L: dnL, hy: -.03 }) },
  /* ---- easy parts ---- */
  shoulder: { k: key(
    { R: [-.27, .90, .14], L: [.27, .90, .14], up: [.20, 0], hx: .035, roll: .05, hd: [0, 0, .10] }, { R: [-.27, .90, .14], L: [.27, .90, .14], up: [0, .20], hx: -.035, roll: -.05, hd: [0, 0, -.10] }, { R: [-.27, .90, .14], L: [.27, .90, .14], up: [.20, 0], hx: .035, roll: .05, hd: [0, 0, .10] }, { R: [-.27, .90, .14], L: [.27, .90, .14], up: [0, .20], hx: -.035, roll: -.05, hd: [0, 0, -.10] },
    { R: [-.30, 1.08, .24], L: [.20, 1.02, .24], FR: [-.09, 0, 0], hx: -.045, cy: -.14, look: .4 }, { R: [-.26, 1.00, .26], L: [.24, .98, .24], FR: [-.09, 0, 0], FL: [-.05, .03, 0], hx: -.05, look: .4 }, { R: [-.20, 1.02, .24], L: [.30, 1.08, .24], FL: [.09, 0, 0], hx: .045, cy: .14, look: .4 }, { R: [-.24, .98, .24], L: [.26, 1.00, .26], FL: [.09, 0, 0], FR: [.05, .03, 0], hx: .05, look: .4 }) },
  sway: { soft: 1, k: key(
    { R: [-.36, 1.00, .15], L: [.30, 1.10, .22], hx: -.05, roll: -.06, hd: [0, 0, .09], look: .2 }, { R: [-.36, 1.03, .15], L: [.30, 1.13, .22], hx: -.055, roll: -.065, FL: [0, .02, 0], hd: [0, 0, .11], look: .2 }, { R: [-.30, 1.10, .22], L: [.36, 1.00, .15], hx: .05, roll: .06, hd: [0, 0, -.09], look: .3 }, { R: [-.30, 1.13, .22], L: [.36, 1.03, .15], hx: .055, roll: .065, FR: [0, .02, 0], hd: [0, 0, -.11], look: .3 },
    { R: [-.30, 1.42, .12], L: [.24, 1.06, .24], hx: -.05, roll: -.06, hd: [-.08, 0, .08] }, { R: [-.36, 1.34, .10], L: [.28, 1.00, .22], hx: -.03, hd: [-.08, 0, .06] }, { R: [-.24, 1.06, .24], L: [.30, 1.42, .12], hx: .05, roll: .06, hd: [-.08, 0, -.08] }, { R: [-.28, 1.00, .22], L: [.36, 1.34, .10], hx: .03, hd: [-.08, 0, -.06] }) },
  lamp: { soft: 1, k: key(                                               // as if each hand carried a small flame
    { R: [-.16, 1.00, .30], L: [.28, 1.16, .20], aR: [.1, .3, 1], aL: [.3, .5, .8], cy: .10, hd: [.05, .15, 0] }, { R: [-.26, 1.10, .28], L: [.20, 1.06, .28], cy: .0 }, { R: [-.28, 1.16, .20], L: [.16, 1.00, .30], aL: [-.1, .3, 1], aR: [-.3, .5, .8], cy: -.10, hd: [.05, -.15, 0] }, { R: [-.20, 1.06, .28], L: [.26, 1.10, .28], cy: .0 },
    { R: [-.12, 1.12, .31], L: [.12, 1.12, .31], aR: [0, .6, 1], aL: [0, .6, 1], hy: -.03 }, { R: [-.18, 1.30, .28], L: [.18, 1.30, .28], aR: [0, 1, .5], aL: [0, 1, .5], hd: [-.10, 0, 0] }, { R: [-.36, 1.34, .12], L: [.36, 1.34, .12], hd: [-.14, 0, 0], cx: -.06 }, { R: [-.34, 1.06, .18], L: [.34, 1.06, .18], hy: -.02 }) },
  heart: { soft: 1, whole: 1, k: key(                                    // hands on the heart, then one of them is held out to the other dancer
    { R: chR, L: chL, aR: [1, .25, .1], aL: [-1, .25, .1], hd: [.08, 0, .06] }, { R: [-.030, 1.075, .195], L: [.030, 1.060, .210], aR: [1, .25, .1], aL: [-1, .25, .1], cx: -.05, hd: [.04, 0, .08], look: .3 }, { R: chR, L: chL, aR: [1, .25, .1], aL: [-1, .25, .1], hd: [.08, 0, .04], look: .5 }, { R: chR, L: [.24, 1.08, .28], aR: [1, .25, .1], to: .25, look: .6 },
    { R: chR, L: [.40, 1.10, .22], aR: [1, .25, .1], aL: [.8, .2, .6], to: .50, look: .7, hx: .04 }, { R: chR, L: [.41, 1.14, .22], aR: [1, .25, .1], aL: [.8, .3, .6], to: .55, look: .7, hx: .04, hd: [0, 0, .10] }, { R: chR, L: [.30, 1.08, .26], aR: [1, .25, .1], to: .35, look: .5 }, { R: [-.20, .98, .22], L: [.22, .98, .22], to: .1, look: .2 }) },
  face: { whole: 1, k: key(                                              // they turn to each other and answer each other
    { to: .85, look: .2, R: [-.28, 1.06, .24], L: [.28, 1.06, .24], hy: -.03 }, { to: .95, look: .2, R: [-.026, 1.03, .30], L: [.026, 1.03, .30], aR: [.25, .7, .8], aL: [-.25, .7, .8], hy: -.02 }, { to: .95, look: .2, R: hipR, L: hipL, up: [.16, 0], hx: .03, hd: [0, 0, .10] }, { to: .95, look: .2, R: hipR, L: hipL, up: [0, .16], hx: -.03, hd: [0, 0, -.10] },
    { to: .95, look: .2, R: [-.34, 1.12, .17], L: [.34, 1.12, .17] }, { to: .95, look: .2, R: [-.14, 1.47, .25], L: [.14, 1.47, .25], aR: [.5, 1, .2], aL: [-.5, 1, .2], hd: [-.08, 0, 0] }, { to: .5, R: [-.34, 1.20, .14], L: [.34, 1.20, .14], look: .2 }, { R: dnR, L: dnL, hy: -.04 }) },
  /* ---- while she has the stage, he claps the beat and cannot look away ---- */
  admire: { whole: 1, k: key(...[0, 1, 2, 3].flatMap(i => [{ to: .55, look: .55, R: [-.17, 1.05, .27], L: [.17, 1.05, .27], hx: i % 2 ? .02 : -.02, hd: [0, 0, i % 2 ? .07 : -.07] }, i === 3 ? { to: .55, look: .5, R: chR, L: chL, aR: [1, .25, .1], aL: [-1, .25, .1], cx: -.06, hd: [-.06, 0, .12] } : { to: .55, look: .55, R: [-.026, 1.05, .29], L: [.026, 1.05, .29], aR: [.25, .6, .8], aL: [-.25, .6, .8], hy: -.02, hd: [.05, 0, i % 2 ? .07 : -.07] }])) },
  /* ---- her answers to his two hero steps ---- */
  tease: { whole: 1, k: key(
    { R: [-.19, 1.215, .165], L: hipL, hx: .05, roll: .07, hd: [0, 0, -.12], look: .5, to: .2 }, { R: [-.19, 1.215, .165], L: hipL, hx: -.05, roll: -.07, hd: [0, 0, .04], look: .5, to: .2 }, { R: [-.19, 1.215, .165], L: hipL, hx: .05, roll: .07, hd: [0, 0, -.12], look: .6, to: .3 }, { R: [-.19, 1.215, .165], L: hipL, hx: -.05, roll: -.07, hd: [0, 0, .04], look: .6, to: .3 },
    { R: [-.12, 1.10, .33], L: hipL, aR: [.2, .2, 1], to: .55, look: .5, hx: .03 }, { R: [-.28, 1.14, .28], L: hipL, aR: [-.5, .5, .7], to: .55, look: .5, hx: -.03, hd: [0, 0, .10] }, { R: hipR, L: hipL, to: .1, look: -.3, hd: [-.10, 0, 0] }, { R: [-.28, 1.00, .20], L: [.28, 1.00, .20] }) },
  pleats: { fi: [.7, .7, .7, .7, 0, 0, 0, 0], k: key(
    { R: [-.20, .80, .17], L: [.20, .80, .17], hx: .045, roll: .05, hd: [.05, 0, .08] }, { R: [-.24, .86, .18], L: [.20, .80, .17], FR: [-.06, 0, 0], hx: -.045, roll: -.05, hd: [.02, 0, -.08], look: .4 }, { R: [-.20, .80, .17], L: [.20, .80, .17], hx: .045, roll: .05, hd: [.05, 0, .08] }, { R: [-.20, .80, .17], L: [.24, .86, .18], FL: [.06, 0, 0], hx: .045, roll: .05, hd: [.02, 0, .08], look: .4 },
    { R: [-.34, 1.08, .18], L: [.34, 1.08, .18], hy: -.02 }, { R: [-.34, 1.20, .16], L: [.34, 1.20, .16], hd: [-.08, 0, 0] }, { R: [-.28, 1.40, .14], L: [.28, 1.40, .14], hd: [-.12, 0, 0] }, { R: [-.28, 1.02, .22], L: [.28, 1.02, .22], hy: -.03 }) },
};
for (const s of Object.values(STEPS)) s.fi ||= Array(8).fill(0);
const HERS = { collar: 'tease', veshti: 'pleats' };

/* which steps go with which song: loud, easy and quiet parts. A song of your own uses the last row */
const SETS = {
  aasamalli: { hot: ['kuthu', 'point', 'collar', 'clap', 'veshti', 'round'], mid: ['shoulder', 'clap', 'face', 'point'], soft: ['sway', 'heart', 'lamp'] },
  'f:thaniyana-neram.mp3': { hot: ['clap', 'point', 'round', 'face'], mid: ['heart', 'shoulder', 'sway', 'face'], soft: ['lamp', 'sway', 'heart'] },
  'f:vellichudare.mp3': { hot: ['point', 'face', 'clap', 'collar', 'round'], mid: ['lamp', 'face', 'shoulder', 'heart'], soft: ['lamp', 'heart', 'sway'] },
  '': { hot: ['kuthu', 'clap', 'collar', 'point', 'round', 'veshti'], mid: ['shoulder', 'face', 'clap', 'sway'], soft: ['sway', 'lamp', 'heart'] },
};
export const LONG = 16;                                                  // one step is danced for sixteen beats, the second half to the other side
/* heat: 2 loud, 1 easy, 0 quiet. In a dance for two every fourth part is hers alone */
export function choose(song, k, heat, { her = false, duo = false } = {}) {
  const S = SETS[song] || SETS[''], L = [S.soft, S.mid, S.hot][heat], i = duo ? k - Math.floor(k / 4) : k, n = L[((i % L.length) + L.length) % L.length]; if (duo && ((k % 4) + 4) % 4 === 3) return her ? null : 'admire'; if (!duo && n === 'face') return 'clap'; return her ? HERS[n] || n : n;
}

/* the same pose to the other side */
const flip = a => a && [-a[0], a[1], a[2]], mirror = k => ({ R: flip(k.L), L: flip(k.R), aR: flip(k.aL), aL: flip(k.aR), FR: flip(k.FL), FL: flip(k.FR), hx: -k.hx, hy: k.hy, roll: -k.roll, yaw: -k.yaw, cx: k.cx, cy: -k.cy, hd: [k.hd[0], -k.hd[1], -k.hd[2]], to: k.to, look: k.look, up: [k.up[1], k.up[0]] });
for (const s of Object.values(STEPS)) s.m = s.k.map(mirror);

export function makeSteps({ G, B, hold, aim, turnBy, tread, grasp }) {
  const foot = {}, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), T = new THREE.Quaternion(), E = new THREE.Euler(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a + (b - a) * u, m3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  for (const n of ['L', 'R']) { const p = new THREE.Vector3(); for (let o = B['foot' + n]; o && o !== G.who; o = o.parent) p.add(o.userData.rest || o.position); foot[n] = p; }
  const NONE = { ...BASE }, FREE = { k: Array(8).fill(NONE), m: Array(8).fill(NONE), fi: Array(8).fill(0) };
  /* where the fingers point when a step does not say: on with the arm, and a little up and out, never limp */
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), ease = (n, h) => { const s = n === 'L' ? 1 : -1, d = h[1] > 1.3 ? [s * .1, 1, .1] : Math.abs(h[0]) < .24 && h[2] < .1 ? [-s * .7, -.5, .5] : h[1] < .88 ? [-s * .1, -1, .35] : [s * .35, .35, .8]; B['fore' + n].getWorldPosition(e1); B['hand' + n].getWorldPosition(e2); e2.sub(e1).normalize().applyQuaternion(G.who.getWorldQuaternion(q1).invert()); return [e2.x + d[0] * .7, e2.y + d[1] * .7, e2.z + d[2] * .7]; };
  const at = (i, of, side) => { const k = Math.floor(i / LONG), j = i - k * LONG, s = STEPS[of(k)] || FREE; return [(side < 0) !== (j > 7 && !s.whole) ? s.m[j % 8] : s.k[j % 8], s, s.fi[j % 8]]; };
  return {
    /* b: the beat. w: how much. steps: {of(k): name, side: 1 when the partner stands at the left hand, -1 at the right} */
    pose(b, w, { of, side = 1, near = 1 }, small = 1) {
      const i = Math.floor(b), f = b - i, [P, s, fp] = at(i, of, side), [Q, , fq] = at(i + 1, of, side), big = small < 1 ? 1.25 : 1.55, u = s.soft ? sm(0, 1, f) : sm(.22, .94, f), n1 = k => mix(P[k], Q[k], u); let d = Q.to - P.to; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 3.1) d = Math.abs(d);
      const to = (P.to + d * u) * side; G.who.quaternion.multiply(T.setFromEuler(E.set(0, Math.atan2(Math.sin(to), Math.cos(to)) * w * (near || Math.abs(d) > 1 || P.to > 1 ? 1 : .35), 0)));
      B.hips.position.x += n1('hx') * big * w; B.hips.position.y += n1('hy') * (small < 1 ? 1.2 : 1.7) * w - .012 * Math.sin(Math.PI * f) * w; turnBy('hips', 0, (n1('yaw') - n1('cy') * .35) * w, n1('roll') * big * w); turnBy('spine', n1('cx') * .5 * w, n1('cy') * .4 * w, -n1('roll') * big * .75 * w); turnBy('chest', n1('cx') * .5 * w, n1('cy') * .6 * w, -n1('roll') * .4 * w);
      const hd = m3(P.hd, Q.hd, u), look = n1('look') * side * (near ? 1 : .3); turnBy('neck', 0, look * .4 * w, 0); turnBy('head', hd[0] * w, (hd[1] + look * .6) * w, hd[2] * w); const up = [mix(P.up[0], Q.up[0], u), mix(P.up[1], Q.up[1], u)]; turnBy('clavL', 0, 0, up[0] * w); turnBy('clavR', 0, 0, -up[1] * w);
      G.who.updateMatrixWorld(true);
      for (const n of ['L', 'R']) {
        const F = m3(P['F' + n], Q['F' + n], u), lift = Math.max(0, F[1]) * small + .022 * Math.sin(Math.PI * u) * Math.min(1, Math.hypot(P['F' + n][0] - Q['F' + n][0], P['F' + n][2] - Q['F' + n][2]) * 20); tread(n, foot[n].x + F[0] * (small < 1 ? .85 : 1.35), foot[n].y + lift, foot[n].z + F[2] * small * 1.3, w);
        B['shin' + n].updateWorldMatrix(true, false); B['shin' + n].getWorldQuaternion(q1).invert(); G.who.getWorldQuaternion(q2); q1.multiply(q2).multiply(T.setFromEuler(E.set(Math.min(.5, lift * 4), 0, 0))); B['foot' + n].quaternion.slerp(q1, w);
        const h = m3(P[n], Q[n], u), top = sm(1.05, 1.40, h[1]); hold(n, h[0], h[1], h[2], w, mix(.95, 1, top), mix(-1, -.25, top), mix(-.25, -.05, top));
      }
      G.who.updateMatrixWorld(true); for (const n of ['L', 'R']) { const d = ease(n, m3(P[n], Q[n], u)), a = P['a' + n] || d, c = Q['a' + n] || d, k = n === 'L' ? 1 : -1, h = m3(P[n], Q[n], u), palm = (h, a) => Math.abs(h[0]) < .05 ? (a && a[2] > .5 ? [-k, .1, 0] : [0, 0, -1]) : h[1] < .97 && h[2] < .08 ? [-k, 0, -.5] : h[1] > 1.3 ? [-k * .45, 0, .9] : a && a[2] > .7 ? [-k * .2, .95, -.2] : h[1] > 1.0 ? [-k * .55, -.55, .62] : [-k * .8, -.6, 0]; aim(n, ...m3(a, c, u), w, ...m3(palm(P[n], P['a' + n]), palm(Q[n], Q['a' + n]), u)); grasp(n, Math.abs(h[0]) < .07 ? 'flat' : 'soft', w); }
      return (fp + (fq - fp) * u) * w;
    },
  };
}
