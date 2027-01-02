/* Little moments for two: they happen only when both are in the field, and only when one asks and the other one says yes.
   Each phone moves both bodies itself, on its own clock, so hands always meet. Change the lines freely (the same file on both phones). */
import * as THREE from 'three';
const s = Math.sin, c = Math.cos, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, span = (x, a, b, e, d) => ease(a, b, x) * (1 - ease(e, d, x)), mix3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const PALM = [-.0115, -.074, .018], GLASS = [.012, -.094, .018];

/* len: seconds; gap: metres between them; y: how high their hands meet; many: how many ways it can go; ask/yes/end: words */
export const TWO = {
  five: { len: 4.8, gap: .72, y: 1.50, many: 1, name: 'Hi-five!', yes: 'Hi-five!', ask: { him: 'Ammu, oru hi-five?', her: 'Bala, oru hi-five?' }, end: [3.0, { him: 'Aiyo, semma adi! Kai sivandhuduchu.', her: 'Haha! Innum konjam practice pannu.' }] },
  rps: { len: 6.4, gap: 1.16, y: 1.10, many: 9, name: 'Kal, kaagidham, kathiri', yes: 'Aadalaam!', ask: { him: 'Kal, kaagidham, kathiri! Oru kai paakalaama?', her: 'Kal, kaagidham, kathiri... thothudadha, Bala!' } },
  round: { len: 8.6, gap: .84, y: 1.02, many: 1, name: 'Raattinam (spin round)', yes: 'Suthalaam!', ask: { him: 'Chinna vayasu maadhiri raattinam suthalaama?', her: 'Bala, raattinam suthalaama?' }, end: [7.3, { him: 'Thala suthudhu... field-um suthudhu!', her: 'Haha, innoru vaati!' }] },
  petals: { len: 6.8, gap: 1.06, y: 1.30, many: 1, name: 'Poo mazhai', yes: 'Poo mazhai!', ask: { him: 'Ammu, poo mazhai vidalaama?', her: 'Poo mazhai vidalaama, Bala?' }, end: [2.5, { him: 'Poo mazhai!', her: 'Aiyo, azhagu!' }] },
  cheers: { len: 7.6, gap: 1.00, y: 1.16, many: 1, name: 'Coffee cheers', yes: 'Cheers!', ask: { him: 'Ammu, oru coffee cheers?', her: 'Bala, coffee cheers?' }, end: [6.0, { him: 'Aaha... filter coffee!', her: 'Mmm... sooda irukku!' }] },
  share: { len: 9.4, gap: .98, y: 1.08, many: 1, name: 'Share a then muttai', yes: 'Kudu, kudu!', ask: { him: 'Oru then muttai irukku. Unakku dhaan!', her: 'Bala, then muttai venuma?' }, end: [7.6, { him: 'Then muttai-na then muttai dhaan!', her: 'Mmm! Semma!' }] },
  pinky: { len: 5.6, gap: .90, y: 1.14, many: 1, name: 'Pinky promise', yes: 'Promise!', ask: { him: 'Pinky promise? Innaikku oru vaatiyaavadhu sirikkanum!', her: 'Pinky promise? Rendu nimisham kalaaikka koodaadhu!' }, end: [3.9, { him: 'Promise-na promise!', her: 'Paakalaam, paakalaam!' }] },
  photo: { len: 6.2, gap: .56, y: 1.2, many: 2, name: 'Take a photo together', yes: 'Smile!', ask: { him: 'Ammu, oru photo edukkalaama?', her: 'Bala, oru photo?' }, end: [4.3, { him: 'Naan kanna moodikittena?', her: 'Super photo!' }] },
};
const SNAP = 3.55, CLINK = 1.95, SIDE = n => n === 'photo';
/* kal beats kathiri, kaagidham beats kal, kathiri beats kaagidham: 0 the same, 1 the first one wins, 2 the other one */
const THROW = ['Kal!', 'Kaagidham!', 'Kathiri!'], won = v => ((v % 3) - Math.floor(v / 3) + 3) % 3;

/* two of the moments use a scene that is already there, on another clock */
export const asOld = (n, a, k) => n === 'cheers' ? ['tea', 2 + Math.max(0, a - 2.7) * 1.2] : n === 'share' && k & 1 ? ['sweet', a - 1.3] : [n, a];

/* how fast they go round, and how far they have come */
const turnAt = a => { const A = 5.4; if (a <= .9) return 0; const u = clamp((a - .9) / (6.9 - .9), 0, 1); return 2 * Math.PI * 2 * (u * u * u * (u * (u * 6 - 15) + 10)) * (A / A); };
/* where each one stands at a moment: role 0 asked, role 1 said yes */
export function standAt(n, role, a, o) {
  const q = TWO[n], yaw = o.yaw + (n === 'round' ? turnAt(a) : 0), k = role ? 1 : -1, r = q.gap / 2; return { x: o.x + s(yaw) * r * k, z: o.z + c(yaw) * r * k, yaw: SIDE(n) ? yaw + Math.PI / 2 : role ? yaw + Math.PI : yaw };
}

/* ---- the bodies; p: where the hands meet, seen from this body; k: role + 2 * way ---- */
export function duoPose(n, { a, k, w, p, t, man, place, hold, aim, grasp, turnBy, lean, up, both, B, F, br, who }) {
  const role = k & 1, way = k >> 1, knees = x => { x *= w; both(m => { turnBy('thigh' + m, -x, 0, 0); turnBy('shin' + m, 2 * x, 0, 0); turnBy('foot' + m, -x, 0, 0); }); B.hips.position.y -= .42 * x * x; };
  if (n === 'five') {
    const on = span(a, .15, .60, 2.75, 3.25), hi = span(a, .98, 1.26, 1.42, 1.78), lo = span(a, 1.98, 2.30, 2.38, 2.75), hop = span(a, 1.02, 1.24, 1.28, 1.55), shake = span(a, 3.05, 3.4, 4.1, 4.6), wind = span(a, .3, .85, .95, 1.15);
    knees(.16 * wind + .10 * ease(1.45, 1.6, a) * (1 - ease(1.6, 1.95, a)) + .12 * lo); B.hips.position.y += .045 * hop * w; turnBy('spine', (-.05 * wind + .07 * hi + .12 * lo) * w, (.16 * wind - .14 * hi) * w, 0); turnBy('chest', 0, (.14 * wind - .12 * hi) * w, 0); turnBy('head', (-.10 * hi - .08 * wind + .12 * lo) * w, 0, .06 * s(a * 5) * shake * w); up();
    if (on > .002) { const P = mix3(mix3([-.235, 1.335, .085], p, hi), [p[0], p[1] - .52, p[2]], lo), f = mix3([.0, .97, .22], [0, .06, 1], lo), g = mix3([.05, -.10, 1], [0, role ? -1 : 1, .05], lo); place('R', P, f, g, PALM, on * w, mix3([.45, -1, -.1], [.4, -1, -.3], lo)); grasp('R', 'open', on * w); }
    if (shake > .002) { const z = s(a * 24) * .012; hold('R', -.155 + z, 1.045, .255, shake * w, .6, -1, -.2); up(); aim('R', .10 + z * 9, .80, .55, shake * w, .75, -.2, .1); grasp('R', 'relax', shake * w); } grasp('L', 'relax', w);
    F.joy = Math.max(.35 * wind, ease(1.2, 1.35, a) * (1 - ease(4.4, 4.8, a))); F.mo = [.5, .1, 0, .35 * span(a, .95, 1.2, 1.4, 1.7)]; F.br = [.55 * hi + .25, .1, 0, 0]; F.gaze = [0, .35 * hi - .5 * lo];
  }
  else if (n === 'rps') {
    const on = span(a, .1, .6, 4.5, 5.1), beat = a < 2.45 ? Math.abs(s((a - .65) / .6 * Math.PI)) * ease(.6, .75, a) : 0, out = span(a, 2.45, 2.66, 4.4, 5.0), mine = role ? Math.floor(way / 3) : way % 3, r = won(way), win = r && (r === 1) === !role, sad = r && !win, after = ease(3.5, 3.9, a) * (1 - ease(5.8, 6.3, a));
    turnBy('spine', (.06 * beat + .09 * out + .05 * (sad ? after : 0)) * w, 0, 0); turnBy('head', (.06 * beat + .10 * out * (1 - after) - (win ? .12 : 0) * after) * w, (sad ? .16 * s(a * 5.5) : 0) * after * w, (r ? 0 : .12) * after * w); if (win) { const j = Math.abs(s(a * 6.2)) * after; B.hips.position.y += .035 * j * w; } up();
    if (on > .002) { place('L', [.055, .925, .285], [-.72, .05, .68], [0, 1, .05], PALM, on * (1 - out) * w, [.5, -1, -.25]); grasp('L', 'flat', on * (1 - out) * w); const P = mix3([-.035, .990 + .135 * beat, .295], [-.03, p[1] - .02 + (role ? .035 : -.035), p[2] - .115], out), f = mix3([.30, .05, .95], [.06, .04, 1], out), g = mine === 1 ? mix3([.95, .10, -.3], [.05, -1, 0], out) : mix3([.95, .10, -.3], mine === 2 ? [.15, -1, 0] : [1, 0, 0], out); place('R', P, f, g, [-.004, -.066, .018], on * w, [.5, -1, -.25]); grasp('R', out > .35 && mine ? (mine === 1 ? 'flat' : 'peace') : 'fist', on * w); }
    if (win && after > .002) { const j = Math.abs(s(a * 6.2)); both((m, g) => { hold(m, g * .335, 1.44 + .06 * j, .10, after * w, 1, -.3, -.1); }); up(); both((m, g) => { aim(m, g * .05, 1, .05, after * w, -g, 0, .2); grasp(m, 'fist', after * w); }); }
    if (sad && after > .002) { both((m, g) => { hold(m, g * .235, .985, .215, after * w, .7, -1, -.3); }); up(); both((m, g) => { aim(m, g * .55, .10, .80, after * w, 0, 1, .1); grasp(m, 'soft', after * w); }); }
    F.gaze = [0, -.6 * Math.max(beat, out) * (1 - after)]; F.joy = Math.max(win ? after : 0, r ? 0 : .8 * after, .3 * beat); F.mo = sad ? [.35 - 1.0 * after, 0, .30 * after, 0] : [.45, .1, 0, .3 * span(a, 2.4, 2.6, 2.9, 3.2)]; F.br = [.25 + .4 * out * (1 - after), sad ? .8 * after : .1, 0, 0];
  }
  else if (n === 'round') {
    const on = span(a, .15, .85, 7.05, 7.6), go = ease(.9, 2.4, a) * (1 - ease(5.6, 6.9, a)), dz = span(a, 7.1, 7.5, 8.1, 8.6); turnBy('hips', -.10 * go * w, 0, 0); turnBy('spine', -.10 * go * w, 0, .03 * s(a * 3.4) * go * w); turnBy('head', (.08 * go - .05) * w, 0, (.08 * s(a * 2.3) * go + .14 * s(a * 7) * dz) * w); if (dz) { turnBy('hips', 0, 0, .05 * s(a * 7) * dz * w); turnBy('spine', .05 * dz * w, 0, .06 * s(a * 7 + .6) * dz * w); } up();
    if (on > .002) both((m, g) => { place(m, [g * .165, p[1] + .02 * s(a * 3.1), p[2]], [-g * .10, .05 - .12 * go, 1], [0, role ? -1 : 1, .05], [PALM[0], -.080, PALM[2]], on * w, [.35, -1, -.15]); grasp(m, [.46, .48, .50, .52, .30, .25, 0, .10], on * w); });
    if (dz > .002) { B.head.localToWorld(V.set(-.135, .035, .05)); W.copy(V); who.worldToLocal(W); hold('R', W.x - .02, W.y - .06, W.z + .02, dz * w, .9, -.7, .1); up(); aim('R', .42, .88, -.1, dz * w, .6, -.1, -.7); grasp('R', 'soft', dz * w); }
    F.joy = Math.max(.35 * on, go, .6 * dz); F.mo = [.4, .1, 0, .45 * go * (.5 + .5 * s(a * 4))]; F.br = [.4 * go + .1, .3 * dz, 0, 0]; F.lid = [.25 * dz, .25 * dz];
  }
  else if (n === 'petals') {
    const cup = span(a, .1, .65, 1.72, 1.95), dip = span(a, 1.25, 1.62, 1.66, 1.92), toss = span(a, 1.72, 2.0, 3.3, 4.1), feel = span(a, 3.4, 4.3, 5.9, 6.6), look = span(a, 1.75, 2.2, 5.0, 6.0), sw = s(a * 2.2);
    knees(.17 * dip); B.hips.position.y += .04 * span(a, 1.78, 1.96, 2.0, 2.3) * w; lean(.6 * sw * feel, w); turnBy('spine', (.12 * dip - .07 * toss) * w, 0, .03 * sw * toss * w); turnBy('chest', -.06 * look * w, 0, 0); turnBy('neck', -.10 * look * w, 0, 0); turnBy('head', (.18 * cup * (1 - dip * .3) - .20 * look) * w, .07 * s(a * 1.3) * look * w, .05 * sw * look * w); up();
    both((m, g) => { if (cup > .002) { place(m, [g * .036, .985 - .10 * dip, .275], [-g * .50, .10, .86], [-g * .22, .96, .10], PALM, cup * w, [.55, -1, -.2]); grasp(m, 'cup', cup * w); } if (toss > .002) { hold(m, g * (.335 + .02 * sw), 1.60 + .02 * s(a * 2.9 + g), .135, toss * w, 1, -.2, .0); up(); aim(m, g * .30, .93, .15, toss * w, -g * .45, .15, .85); grasp(m, 'open', toss * w); } if (feel > .002) { hold(m, g * .225, 1.085 + .02 * s(a * 2.4 + g), .295, feel * w, .6, -1, -.2); up(); aim(m, g * .22, .12, .95, feel * w, -g * .12, 1, .05); grasp(m, 'soft', feel * w); } });
    F.gaze = [.35 * s(a * 1.3) * look, -.7 * cup + .8 * look]; F.joy = Math.max(.25 * cup, look * .95); F.mo = [.5, .1, .05 * cup, .35 * span(a, 1.8, 2.0, 2.4, 2.9)]; F.br = [.5 * look, .2, 0, 0];
  }
  else if (n === 'share') {                                             // the one who gives; the other one eats it
    const on = span(a, .1, .7, 2.35, 2.95), out = span(a, .85, 1.5, 2.2, 2.8), watch = span(a, 2.7, 3.3, 6.4, 6.8), glad = span(a, 6.7, 7.1, 8.6, 9.2), b = Math.pow(Math.abs(c(a * 9.7)), .8);
    turnBy('spine', .08 * out * w, -.06 * out * w, 0); turnBy('head', (.10 * out + .04 * watch) * w, 0, (.13 * watch + .05 * s(a * 5) * glad) * w); lean(.5 * s(a * 1.6) * watch, w); up();
    if (on > .002) { place('R', mix3([-.09, 1.02, .24], [p[0], p[1] - .040, p[2]], out), [.14, .04, .98], [.10, .98, -.05], [-.004, -.086, .020], on * w, [.45, -1, -.25]); grasp('R', [.16, .18, .20, .24, .20, .10, .05, .08], on * w); }
    if (watch > .002) { hold('R', -.022, .985, .225, watch * w, .8, -1, -.2); hold('L', .022, .975, .215, watch * w, .8, -1, -.2); up(); aim('R', .80, .30, .30, watch * w, .1, -.5, -.9); aim('L', -.80, .26, .30, watch * w, -.1, -.5, -.9); both(m => grasp(m, 'soft', watch * w)); }
    if (glad > .002) both((m, g) => { place(m, [g * (.002 + .11 * b), 1.135, .280], [-g * .16, .66, .72], [-g, .10 * g, -.05], PALM, glad * w, [.7, -.9, -.15]); grasp(m, 'flat', glad * w); });
    F.gaze = [0, -.5 * out]; F.joy = Math.max(.55 * out, .45 * watch, glad); F.mo = [.6, .1, 0, 0]; F.br = [.25 + .3 * watch, .2, 0, 0];
  }
  else if (n === 'pinky') {
    const on = span(a, .15, .95, 4.1, 4.8), hook = span(a, .95, 1.3, 3.8, 4.1), sh = s((a - 1.5) * 7.2) * span(a, 1.5, 1.7, 3.2, 3.6), nod = Math.max(0, s((a - 1.5) * 3.6)) * span(a, 1.5, 1.7, 3.3, 3.6);
    turnBy('spine', .06 * on * w, -.05 * on * w, 0); turnBy('head', (.06 * on + .15 * nod) * w, 0, .09 * on * w * (role ? -1 : 1)); lean(.4 * on, w); up();
    if (on > .002) { place('R', [p[0] + .004, p[1] + .035 * sh, p[2] + .004 * hook], [.30, .10, .95], [.95, -.05, -.30], [-.006, -.096, -.030], on * w, [.5, -1, -.25]); grasp('R', [.90, .94, .94, lerp(.06, .42, hook), .92, .8, 0, 0], on * w); } grasp('L', 'relax', w);
    F.gaze = [0, -.45 * span(a, .5, .9, 1.4, 1.9)]; F.joy = Math.max(.45 * hook, .85 * ease(3.3, 3.8, a) * (1 - ease(5.2, 5.6, a))); F.mo = [.65, .1, 0, 0]; F.br = [.35 * on, .25, 0, 0];
  }
  else if (n === 'photo') {
    const g = role ? -1 : 1, O = role ? 'R' : 'L', I = role ? 'L' : 'R', on = span(a, .2, 1.0, 4.0, 4.7), flash = span(a, SNAP + .02, SNAP + .10, SNAP + .14, SNAP + .35), after = span(a, 4.1, 4.6, 5.6, 6.2), sw = s(a * 2.4);   // g: the side of the free hand
    turnBy('hips', 0, 0, .030 * g * on * w); turnBy('spine', 0, g * .10 * on * w, .035 * g * on * w); turnBy('head', -.03 * on * w, (g * -.05 * on - g * .55 * after) * w, (.13 * g * on + .02 * sw) * w); up();
    if (way) { hold(O, g * .285, 1.52 + .012 * sw, .06, on * w, 1, -.2, 0); up(); aim(O, g * .22, .97, .08, on * w, -g * .2, 0, 1); grasp(O, 'open', on * w); } else { hold(O, g * .175, 1.170 + .006 * sw, .175, on * w, .9, -.9, .05); up(); aim(O, g * .10, .98, .08, on * w, -g * .2, 0, 1); grasp(O, 'peace', on * w); }
    grasp(I, 'relax', w);
    F.joy = Math.max((way ? 1 : .72) * on, .9 * after); F.mo = [.5, .15, 0, way ? .25 * on : 0]; F.br = [.25 * on, .1, 0, way ? 0 : .2 * on]; F.lid = [.5 * flash, .5 * flash]; F.gaze = [-g * .6 * after, 0];
  }
}
/* the two glasses meet: over the quiet carrying of the coffee */
export function clink(a, { w, p, upright, turnBy, up, F, role }) {
  const k = span(a, 1.15, CLINK, CLINK + .12, 2.75) * w, d = a > CLINK ? Math.exp(-(a - CLINK) * 9) * s((a - CLINK) * 46) * .006 : 0; if (k < .002) { if (a < 2) F.joy = .3 * ease(.3, 1, a); return; } turnBy('spine', .07 * k, -.05 * k, 0); turnBy('head', -.02 * k, 0, .07 * k * (role ? -1 : 1)); up();
  upright([p[0] - .004, p[1], p[2] - .037 + d], [0, .985, .17], [.42, 0, .90], GLASS, k, [.40, -1, -.20]); F.joy = Math.max(F.joy, .9 * k); F.mo = [.5, .1, 0, 0]; F.gaze = [0, -.25 * k];
}
const V = new THREE.Vector3(), W = new THREE.Vector3();

/* what is carried in a moment: the same glass and the same sweet as at the coffee shop */
export function carryTwo(S, H, n, a, k, turned, stand) {
  const b = asOld(n, a, k)[1]; if (n === 'cheers') { if (a < .2 || a > 7.3) return; const g = S.tea; g.visible = true; H.spot('R', ...GLASS, g.position); g.quaternion.copy(turned('R')).multiply(stand); g.scale.setScalar(.047 * ease(.2, .55, a) * (1 - ease(6.9, 7.25, a)) + .0005); if (g.tea_) g.tea_.scale.y = 1 - .5 * ease(4.9, 5.75, b); }
  else if (n === 'share') { const g = S.sweet0; if (!(k & 1)) { if (a < .12 || a > 2.1) return; g.visible = true; H.spot('R', -.004, -.086, .046, g.position); g.scale.setScalar(.037 * ease(.12, .45, a) + .0005); } else { if (a < 2.08 || b > 5.35) return; g.visible = true; H.spot('R', ...H.sweetAt, g.position); g.scale.setScalar(.037 * (b > 3.02 ? .78 : 1)); } g.quaternion.copy(turned('R')); }
}

/* ---- a rain of petals ---- */
function petalRain(scene, height, n) {
  const o_ = new THREE.Shape(); o_.moveTo(0, -.021); o_.bezierCurveTo(.022, -.008, .021, .016, .006, .021); o_.quadraticCurveTo(0, .014, -.006, .021); o_.bezierCurveTo(-.021, .016, -.022, -.008, 0, -.021); const g = new THREE.ShapeGeometry(o_, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -14 * (P.getX(i) ** 2 + P.getY(i) ** 2)); g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, Object.assign(new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .03 }), { name: 'poomazhai' }), n), L = [], X = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), z = new THREE.Vector3(), C = [0xe8324a, 0xff8f1c, 0xffc23a, 0xffe9ec, 0xff7f9d].map(x => new THREE.Color(x)); m.frustumCulled = false; m.visible = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, C[i % C.length]); scene.add(m); let at = 0;
  return { get on() { return L.length; },
    burst(x, y, z_, k, up_) { for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, r = Math.random(); const o = { x: x + c(a) * .1 * r, y, z: z_ + s(a) * .1 * r, vx: c(a) * (.25 + .9 * r), vz: s(a) * (.25 + .9 * r), vy: up_ * (.72 + .5 * Math.random()), f: Math.random() * 6.283, w: 1.5 + 2.5 * Math.random(), life: 7, s: .8 + .6 * Math.random() }; if (L.length < n) L.push(o); else L[at++ % n] = o; } },
    update(t, dt) { if (!L.length) { m.visible = false; return; } m.visible = true; for (let i = L.length; i--;) { const o = L[i], g_ = height(o.x, o.z) + .025; o.life -= dt; if (o.life <= 0) { L.splice(i, 1); continue; } if (o.y > g_) { o.vy = Math.max(o.vy - 5.2 * dt, -.62 + .18 * s(t * 3 + o.f)); const d = Math.exp(-dt * 1.3); o.vx *= d; o.vz *= d; o.x += (o.vx + .22 * s(t * o.w + o.f)) * dt; o.z += (o.vz + .22 * c(t * o.w * .8 + o.f)) * dt; o.y = Math.max(g_, o.y + o.vy * dt); } }
      L.forEach((o, i) => { const g_ = height(o.x, o.z) + .03, fly = o.y > g_ ? 1 : 0; e.set(-1.45 + fly * (.7 + s(t * o.w * 1.7 + o.f)), o.f, fly * s(t * o.w + o.f * 2)); p.set(o.x, o.y, o.z); z.setScalar(o.s * Math.min(1, o.life)); m.setMatrixAt(i, X.compose(p, q.setFromEuler(e), z)); }); m.count = L.length; m.instanceMatrix.needsUpdate = true; } };
}

/* ---- asking, saying yes, and the clock; C is what the page lends ---- */
export function makeMoments(C) {
  const S = { ask: null, out: null, snap: false }, role_ = () => C.him() ? 'him' : 'her', whole = (x, n) => Number.isInteger(x) && x >= 0 && x < n, num = (x, m) => typeof x === 'number' && Math.abs(x) <= m; let t = 0, rest = 0, rain = null, nTry = 0, soon = [], sec = -1, last = null, far = 0, waved = -99, smiled = -99, spun = false, back = 0;
  const later = (d, f) => soon.push([t + d, f]), other = () => C.him() ? 'her' : 'him', poos = () => rain ||= petalRain(C.scene, C.height, C.small ? 70 : 130);
  /* level, dry, free ground between them, the same on both phones because one of them chooses it */
  function spot(n) { const a = C.me.p, b = C.mate().p, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, yaw = Math.atan2(a.x - b.x, a.z - b.z), r = Math.max(.35, TWO[n].gap / 2 + .12), good = (X, Z) => { const h = C.height(X, Z); if (!C.clear(X, Z)) return false; for (let i = 0; i < 6; i++) { const A = yaw + i * Math.PI / 3, u = X + s(A) * r, v = Z + c(A) * r; if (Math.abs(C.height(u, v) - h) > .16 || !C.clear(u, v)) return false; } return true; }; for (const d of [0, .5, 1, 1.6, 2.3, 3]) for (let i = 0; i < (d ? 8 : 1); i++) { const X = x + d * s(i * Math.PI / 4), Z = z + d * c(i * Math.PI / 4); if (good(X, Z)) return { x: X, z: Z, yaw }; } return null; }
  function start(n, v, role, o) {
    S.ask = S.out = null; sec = -1; const d = Math.max(.6, Math.hypot(C.me.p.x - o.x, C.me.p.z - o.z), Math.hypot(C.mate().p.x - o.x, C.mate().p.z - o.z)), at = t + clamp(.9 + d / 1.15, 1.5, 4.2), mine = standAt(n, role, 0, o), two = { ...o, role, v }; C.begin({ n, k: role + 2 * v, spot: [mine.x, mine.z], yaw: mine.yaw, start: at, two }, { n, k: (1 - role) + 2 * v, at, two: { ...o, role: 1 - role, v } }); last = null;
  }
  const no = soft => { const a = S.ask; S.ask = null; if (!a) return; C.send({ k: 'two', a: 'no', w: soft ? 1 : 0 }); if (!soft) C.speak('me', 'Ippo venaam, appuram!'); };
  function yes() { const a = S.ask; if (!a) return; const m = C.mate(); if (!m?.seen || m.mode !== 'walk' || m.p.distanceTo(C.me.p) > 7 || !C.free()) { no(true); C.say('Come nearer to each other first.', 3); return; } const o = spot(a.n); if (!o) { no(true); C.say('There is no room here. Try a little further away.', 3.5); return; } C.send({ k: 'two', a: 'yes', n: a.n, v: a.v, x: o.x, z: o.z, yaw: o.yaw }); start(a.n, a.v, 1, o); }
  const act = () => C.me.act?.two ? C.me.act : null;
  function invite(n) {
    const m = C.mate(); if (!C.on() || !m?.seen) { C.say(C.him() ? 'Ammu innum varala, Bala.' : 'Bala is not here now.', 3.5); return false; } if (C.calm()) { C.say('Ammu asked for a quiet minute.', 3); return false; } if (S.ask?.n === n) { yes(); return true; } if (t < rest) { C.say('Konjam neram kazhichu kekkalaam.', 3); return false; } if (!C.free()) return false; if (m.mode !== 'walk' || m.flags & 2 || m.p.distanceTo(C.me.p) > 6) { C.say('Stand closer to each other first.', 3); return false; }
    const v = Math.floor(Math.random() * TWO[n].many); S.ask = null; S.out = { n, v, till: t + 21 }; C.face(); C.speak('me', TWO[n].ask[role_()]); C.send({ k: 'two', a: 'ask', n, v }); rest = t + 3; return true;
  }
  const idea = () => { const p = C.near(); if (p === 'coffee') return nTry % 2 ? 'share' : 'cheers'; if (p === 'garden') return 'petals'; const L = ['five', 'rps', 'photo', 'round', 'pinky', 'petals']; return L[(Math.floor(t / 14) + nTry) % L.length]; };
  function photo(cv) {                                                   // the picture that was just drawn, in a white frame
    const w = cv.width, h = cv.height, high = h > w, q = high ? w * .9 : h * .92, e = document.createElement('canvas'), x = e.getContext('2d'), Z = 720; e.width = Z + 60; e.height = Z + 150; x.fillStyle = '#fffaf0'; x.fillRect(0, 0, e.width, e.height); x.drawImage(cv, (w - q) / 2, high ? Math.min(h - q, h * .39) : (h - q) * .36, q, q, 30, 30, Z, Z); x.fillStyle = '#3a2a22'; x.textAlign = 'center'; x.font = '500 44px "Baloo Thambi 2",system-ui,sans-serif'; x.fillText('Ammu & Bala', e.width / 2, Z + 88); x.font = '500 25px "Baloo Thambi 2",system-ui,sans-serif'; x.fillStyle = '#8a7263'; x.fillText(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), e.width / 2, Z + 126); S.last = e;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'snap'; b.setAttribute('aria-label', 'Save the photo'); document.getElementById('snap')?.remove(); e.style.cssText = 'display:block;position:static;inset:auto;width:100%;height:auto;opacity:1;border-radius:3px;pointer-events:none'; const l = document.createElement('span'); l.textContent = 'Save photo'; l.style.cssText = 'position:absolute;left:50%;bottom:-16px;translate:-50%;background:#0f6b45;color:#fff6e4;border-radius:99px;padding:6px 14px;font-size:14px;white-space:nowrap;box-shadow:0 0 0 1.5px #ffc45a'; b.append(e, l); b.style.cssText = 'position:fixed;z-index:6;left:calc(18px + env(safe-area-inset-left));top:50%;width:min(34vw,26vh,210px);padding:0;border:0;background:none;transform:translateY(-50%) rotate(-5deg) scale(.4);opacity:0;transition:transform .5s cubic-bezier(.2,1.4,.4,1),opacity .4s;box-shadow:0 10px 34px #0008;cursor:pointer'; document.body.append(b);
    requestAnimationFrame(() => { b.style.transform = 'translateY(-50%) rotate(-5deg) scale(1)'; b.style.opacity = 1; }); const bye = () => { b.style.opacity = 0; setTimeout(() => b.remove(), 500); }; b.onclick = () => { e.toBlob(z => { if (!z) return; const a = document.createElement('a'); a.href = URL.createObjectURL(z); a.download = 'ammu-bala.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, 'image/jpeg', .92); bye(); }; setTimeout(bye, 15000);
  }
  return Object.defineProperties(S, Object.getOwnPropertyDescriptors({
    list: Object.entries(TWO).map(([n, q]) => [q.name, () => invite(n)]), invite, yes, no, idea: () => { const n = idea(); return [TWO[n].name, () => { if (invite(n)) nTry++; }]; },
    choices() { if (S.ask && t > S.ask.till) S.ask = null; if (!S.ask || act()) return null; return [[TWO[S.ask.n].yes, yes], ['Not now', () => no()]]; },
    event(e) {
      if (e.a === 'ask') { if (!Object.hasOwn(TWO, e.n) || !whole(e.v, TWO[e.n].many)) return; S.ask = { n: e.n, v: e.v, till: t + 20 }; if (!C.free() || (!C.him() && C.calm())) { no(true); return; } S.out = null; C.speak('mate', TWO[e.n].ask[other()]); C.face(); C.pluck(7, .08); C.pluck(9, .08, .12); }
      else if (e.a === 'no') { if (!S.out) return; S.out = null; rest = t + (e.w ? 6 : 45); if (e.w) C.say(C.him() ? 'Ammu is busy just now.' : 'Bala is busy just now.', 3); else { C.speak('mate', 'Ippo venaam, appuram!'); later(1.8, () => C.speak('me', 'Seri seri, eppo venaalum!')); } }
      else if (e.a === 'yes') { const o = S.out; if (!o || o.n !== e.n || o.v !== e.v || !num(e.x, 2000) || !num(e.z, 2000) || !num(e.yaw, 99) || Math.hypot(e.x - C.me.p.x, e.z - C.me.p.z) > 9 || !C.mate()?.seen || !C.free()) { S.out = null; C.send({ k: 'place', w: 'act', n: '' }); return; } start(e.n, e.v, 0, { x: e.x, z: e.z, yaw: e.yaw }); }
    },
    gone() { S.ask = S.out = null; soon = []; },
    /* the middle of the two, for the camera, and from which side it looks */
    centre(v) { const A = act(); if (!A) { back = Math.max(0, back - .04); } else { back = Math.min(1, back + .05); S.mid = A.two; } if (S.mid && back > 0) { const k = back * back * (3 - 2 * back); v.x = lerp(v.x, S.mid.x, k); v.z = lerp(v.z, S.mid.z, k); } },
    view(A, yaw, tall) { const o = A.two; if (A.n === 'photo') return [o.yaw + Math.PI / 2, tall ? 2.35 : 1.95, .02, .10]; const d = x => Math.abs(Math.atan2(s(x - yaw), c(x - yaw))), p = o.yaw + 1.42, q = o.yaw - 1.42; return [d(p) < d(q) ? p : q, (A.n === 'round' ? 3.5 : A.n === 'petals' ? 3.1 : 2.6) * (tall ? 1.1 : 1), A.n === 'round' ? .16 : .06, A.n === 'petals' ? .12 : -.06]; },
    meet: (n, o) => [o.x, C.height(o.x, o.z) + TWO[n].y, o.z],
    /* this player's own part, each frame after the moment has begun */
    play(A, a, dt) {
      const n = A.n, o = A.two, me = C.me, past = x => a >= x && a - dt < x; A.to = S.meet(n, o); const p = standAt(n, o.role, a, o); A.spot = [p.x, p.z]; A.yaw = p.yaw; A.pace = n === 'round' ? Math.abs(turnAt(a + .05) - turnAt(a - .05)) * 10 * TWO[n].gap / 2 * .62 : 0; if (n === 'round' && a > .9) { me.p.x = p.x; me.p.z = p.z; me.yaw = p.yaw; me.w = 0; }
      const Y = C.height(o.x, o.z), at = [o.x, Y, o.z], who = o.role ? other() : role_(), says = i => (i === o.role ? 'me' : 'mate'), E = TWO[n].end; if (E && past(E[0])) C.speak('me', E[1][role_()]); if (E && past(E[0] + 1.3) && n !== 'share') C.speak('mate', E[1][other()]);
      if (n === 'five') { if (past(1.27)) { C.slap(1); C.spark(o.x, Y + 1.52, o.z, 9); } if (past(2.30)) { C.slap(.7); C.spark(o.x, Y + .96, o.z, 5); } }
      else if (n === 'rps') { const i = a < .65 ? -1 : Math.floor((a - .65) / .6); if (i !== sec && i < 3) { sec = i; if (i >= 0) { C.pluck(3 + i, .09); C.say(['Kal...', 'Kaagidham...', 'Kathiri!'][i], .7); } } if (past(2.68)) { C.pluck(9, .10); C.speak(says(0), THROW[o.v % 3]); C.speak(says(1), THROW[Math.floor(o.v / 3)]); } if (past(3.75)) { const r = won(o.v), mine = r && (r === 1) === !o.role; C.say(!r ? 'Same same! Innoru vaati?' : mine ? 'You win!' : `${C.him() ? 'Ammu' : 'Bala'} wins!`, 2.6); if (r) { C.pluck(7, .10); C.pluck(11, .10, .12); C.spark(o.x, Y + 1.7, o.z, 8); } } }
      else if (n === 'petals') { if (past(1.9)) { for (const r of [0, 1]) { const q = standAt(n, r, a, o); poos().burst(lerp(q.x, o.x, .5), Y + 1.35, lerp(q.z, o.z, .5), C.small ? 32 : 58, 3.3); } for (let i = 0; i < 6; i++) C.pluck([4, 7, 9, 11, 9, 7][i], .07, i * .14); } }
      else if (n === 'cheers') { if (past(CLINK)) { C.clink(); C.spark(o.x, Y + 1.2, o.z, 5); } }
      else if (n === 'share') { if (past(2.1)) C.pluck(7, .07); if (past(4.3) || past(6.65)) C.pluck(11, .05); }
      else if (n === 'pinky') { if (past(1.25)) { C.pluck(7, .09); C.pluck(11, .08, .14); C.spark(o.x, Y + 1.15, o.z, 5); } }
      else if (n === 'photo') { const i = a < .9 ? -1 : Math.floor((a - .9) / .85); if (i !== sec && i < 3) { sec = i; if (i >= 0) { C.say(`${3 - i}`, .7); C.pluck(5 + i, .07); } } if (past(SNAP)) { S.snap = t; C.shutter(); } }
      else if (n === 'round') { if (a > 1.6 && a < 6.2 && Math.random() < dt * 7) poos().burst(o.x + (Math.random() - .5) * 1.6, Y + .15, o.z + (Math.random() - .5) * 1.6, 1, 2.2); if (past(1) || past(3) || past(5)) for (let i = 0; i < 4; i++) C.pluck([4, 7, 9, 11][i], .06, i * .16); }
    },
    shoot(cv) { if (!S.snap) return; const late = t - S.snap > .6; S.snap = false; if (!late) try { photo(cv); } catch {} },
    /* small things that happen by themselves when they are near each other */
    look() { const m = C.mate(), me = C.me; if (!m?.seen || !C.on() || me.dance || me.view || me.act || (m.mode !== 'walk' && m.mode !== 'bench' && m.mode !== 'swing')) return null; const d = m.p.distanceTo(me.p); if (d > 5.5 || d < .3) return null; const a = Math.atan2(m.p.x - me.p.x, m.p.z - me.p.z) - me.yaw, x = Math.atan2(s(a), c(a)), v = Math.hypot(me.v.x, me.v.z); if (Math.abs(x) > 1.5) return null; const say = C.talks(), g = say ? 1 : ease(-.35, .15, s(t * .42 + (C.him() ? 0 : 1.3)) + .45 * s(t * .97)); return g < .02 ? null : [clamp(x * .9, -1.15, 1.15) * g * (v > 2 ? .5 : 1), clamp((C.him() ? .10 : -.10) + (m.mode === 'bench' && me.mode !== 'bench' ? .25 : 0), -.2, .3) * g]; },
    tick(now, dt) {
      t = now; for (let i = soon.length; i--;) if (t >= soon[i][0]) { const [, f] = soon.splice(i, 1)[0]; f(); } if (S.out && t > S.out.till) S.out = null; rain?.update(t, dt); const m = C.mate(), me = C.me, A = act(); if (A && !C.partner() && t < A.start + TWO[A.n].len - .6) { C.end(); return; }
      if (!m?.seen || !C.on()) { far = 0; return; } const d = m.p.distanceTo(me.p), calm = C.calm(); if (d > 16) far = t; if (calm || A) return;
      if (far && d < 9 && m.mode === 'walk' && t - waved > 60 && C.free()) { far = 0; waved = t; me.wave = 2.2; me.joy = 2.6; }                // hello again
      if (d < 3.2 && t - smiled > 14 && C.free() && m.mode === 'walk') { const f = (yaw, a, b) => c(Math.atan2(b.x - a.x, b.z - a.z) - yaw) > .6; if (f(me.yaw, me.p, m.p) && f(m.yaw, m.p, me.p)) { smiled = t; me.joy = Math.max(me.joy, 1.8); } }   // their eyes meet
      const sp = !!(m.flags & 4); if (spun && !sp && d < 7 && C.free()) C.feel('clap'); spun = sp;
      if (d < 2.6 && me.idle > 1.6 && m.mode === 'walk' && C.free()) { const a = Math.atan2(m.p.x - me.p.x, m.p.z - me.p.z) - me.yaw, x = Math.atan2(s(a), c(a)); if (Math.abs(x) > .75 || S.turning) { S.turning = Math.abs(x) > .2; me.yaw += clamp(x * 3, -2, 2) * dt; } } else S.turning = false;
    },
  }));
}
