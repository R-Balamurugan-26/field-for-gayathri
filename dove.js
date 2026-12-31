/* The royal messenger: a white pigeon that brings Ammu a letter, as in the days of the kings. */
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, s = Math.sin, c = Math.cos;

/* ---- When it comes: seconds after she walks in, and seconds from one letter to the next. ---- */
export const FIRST = 30, GAP = 150;

/* ---- The letters. Change these freely, add more, or take some away. They come one after another and then begin again.
   lines: what is written.  ask: the question in bold.  answers: [what she can tap, what the letter says then, how she feels afterwards] ---- */
export const LETTERS = [
  { lines: ['Ammu, epdi irukka? Nalla irukkiya?', 'Innaikku oru kutty smile panniya? Nee siricha, indha field-e innum azhaga aagidum.'], ask: 'Are you happy now?',
    answers: [['Romba happy!', 'Adhu podhum, Ammu. Ippadiye eppovum sirichitte iru.', 'laugh'], ['Konjam okay', 'Paravala, Ammu. Oru deep breath edu. Ellam seri aagidum, nee thaniya illa.', 'love']] },
  { lines: ['Ammu, thanni kudichiya?', 'Field-la suthi suthi tired aagirupa. Un udambu dhaan first, matha ellam apram dhaan.'], ask: 'Oru glass thanni kudikkalaama?',
    answers: [['Kudichitten!', 'Super, Ammu! Ippadi dhaan unna nalla paathukanum.', 'clap'], ['Innum illa', 'Ippove poi oru glass kudichittu vaa. Indha puraa unakkaga wait pannum!', 'shy']] },
  { lines: ['Ammu, nee sandhoshama irukkiya?', 'Nee sandhoshama irundha, adhuve periya gift. Un sirippu dhaan indha raajiyathoda velicham.'], ask: 'Are you happy, Ammu?',
    answers: [['Aama, happy!', 'Yay! Indha sandhosham un kooda eppovum irukkanum.', 'laugh'], ['Happy aaganum', 'Vaa, oru dance podu, illa puppy kooda vilaiyaadu. Un smile seekiram thirumbi varum.', 'love']] },
  { lines: ['Ammu, body pain ippo epdi irukku?', 'Romba neram ukkaandhutto ninnutto irukkaadha. Konjam rest edu, un udambukku adhu venum.'], ask: 'How is your body pain now?',
    answers: [['Ippo paravala', 'Appaada! Kekkave nimmadhiya irukku. Innum konjam rest edu, seriya?', 'love'], ['Innum valikkudhu', 'Aiyo, Ammu! Konjam paduthu rest edu. Valikkara idathula warm-a othadam kudu. Valikka valikka irundha, doctor-a paathudu, please.', 'shy']] },
  { lines: ['Ammu, unakku edhachum venuma?', 'Sollu, raani ketta ellame varum. Chocolate-a, flowers-a, illa oru periya hug-a?'], ask: 'Enna venum, Ammu?',
    answers: [['Chocolate!', 'Oru vandi niraya chocolate, raaniku mattum!', 'laugh'], ['Flowers', 'Indha field-la irukkura ella poovum unakku dhaan, Ammu.', 'love'], ['Oru hug', 'Kanna moodu... idho, oru periya warm hug!', 'shy']] },
  { lines: ['Ammu, nimmadhiya irukkiya?', 'Manasula edhavadhu baaram irundha, adha indha kaathula vittudu. Konja neram indha poo, indha malai, avlo dhaan.'], ask: 'Manasu lesa irukka?',
    answers: [['Nimmadhiya irukken', 'Adhu dhaan venum. Indha amaidhi un kooda eppovum irukkatum.', 'love'], ['Konjam baaram', 'Puriyudhu, Ammu. Mella moochu vidu. Pidicha oruthar kitta pesu, manasu lesa aagum.', 'shy']] },
  { lines: ['Ammu, indha field pudichirukka? Is it good?', 'Ovvoru poovum, ovvoru paattum unna nenachu dhaan vechadhu.'], ask: 'Do you want more?',
    answers: [['Yes, more!', 'Aagattum, raani! Innum neraya surprise varum. Kaathutu iru!', 'clap'], ['Idhuve romba azhagu', 'Azhagu field-la illa, Ammu. Adha paakura un kannula irukku.', 'shy']] },
  { lines: ['Ammu, saaptiya?', 'Velai irukkattum. Unakku pidichadha, soodaa, nimmadhiya saapidu.'], ask: 'Enna saapta?',
    answers: [['Nalla saaptten!', 'Super! Vayiru happy, manasum happy.', 'laugh'], ['Innum illa', 'Mudhalla poi saapidu, Ammu. Field engaiyum odaadhu!', 'shy']] },
  { lines: ['Ammu, innaikku nee romba azhaga irukka.', 'Andha pacha saree, kutty curls, jimikki, andha smile... appadiye oru raani!'], ask: 'Vetkam varudha?',
    answers: [['Konjam...', 'Andha vetkam kooda azhagu dhaan!', 'shy'], ['Enakku theriyum!', 'Adhaane! Raaniku theriyaadha enna?', 'wink']] },
  { lines: ['Ammu, nethu nalla thoonguniya?', 'Nalla thookam irundha, body-um manasum fresh-a irukkum. Phone-a konjam seekiram vechidu!'], ask: 'Nalla thookam-aa?',
    answers: [['Nalla thoongunen', 'Super! Adhaan un mugam ivlo bright-a irukku.', 'laugh'], ['Sariya thoongala', 'Paavam Ammu. Innaikku seekiram thoongu. Nalla kanavu varum.', 'sleepy']] },
  { lines: ['Ammu, un mela romba perumai.', 'Nee evlo strong-nu unakke theriyaadhu. Evlo vandhaalum, siricha mugathoda nikkura paaru, adhu periya vishayam.'], ask: 'Unna neeye appreciate panniya?',
    answers: [['Panniten!', 'Good! Innum oru dharava pannu. Nee adhukku thagudhi.', 'clap'], ['Innum illa', 'Appo ippo sollu: "Naan super!" Unmai dhaan adhu.', 'love']] },
  { lines: ['Ammu, unmaiya sollu, nee happy-aa irukkiya?', 'Happy-na, innum konjam siri. Illana paravala, ella naalum ore maadhiri irukkaadhu. Naalaikku innum nalla irukkum.'], ask: 'Are you really happy?',
    answers: [['Unmaiya happy!', 'Idha kekka dhaan indha puraa ivlo dhooram parandhu vandhuchu!', 'laugh'], ['Konjam dull', 'Seri, Ammu. Pidicha paattu podu, oru cup tea kudi. Nee mukkiyam, marandhudaadha.', 'love']] },
];

export function makeDove({ scene }) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.visible = false; scene.add(g);
  const mat = (color, roughness = .72, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o }), white = mat(0xb9b4ac, .86, { side: THREE.DoubleSide }), cream = mat(0x9c968e, .88, { side: THREE.DoubleSide }), coral = mat(0xc8554a, .6), beak = mat(0xd9a08a, .5), eye = mat(0x1a0c08, .18), gold = mat(0xe0a637, .28, { metalness: .75 }), paper = mat(0xc9b27c, .85), red = mat(0x8c1226, .5);
  const add = (geo, m, x = 0, y = 0, z = 0, up = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); up.add(o); return o; };
  /* one skin from the tail to the crown: [z, y, half width, half height] */
  { const R = [[-.118, .098, .004, .003], [-.100, .098, .022, .012], [-.070, .094, .040, .027], [-.030, .089, .052, .042], [.012, .090, .056, .050], [.048, .100, .050, .050], [.072, .118, .038, .042], [.083, .140, .028, .032], [.087, .160, .0245, .025], [.093, .176, .0255, .0245], [.104, .186, .0235, .0215], [.118, .186, .015, .014], [.127, .183, .003, .003]].reduce((L, r, i, A) => { if (i === A.length - 1) return [...L, r]; const p = A[Math.max(0, i - 1)], q = A[i + 1], z = A[Math.min(A.length - 1, i + 2)]; for (let k = 0; k < 4; k++) { const u = k / 4; L.push(r.map((v, j) => Math.max(j > 1 ? .002 : -9, .5 * (2 * v + (q[j] - p[j]) * u + (2 * p[j] - 5 * v + 4 * q[j] - z[j]) * u * u + (3 * v - p[j] - 3 * q[j] + z[j]) * u * u * u)))); } return L; }, []), P = [], I = [], n = 28;
    R.forEach(([z, y, w, h], j) => { const a = R[Math.max(0, j - 1)], b = R[Math.min(R.length - 1, j + 1)], q = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i <= n; i++) { const u = i / n * 6.28319, v = c(u) * h; P.push(s(u) * w, y + v * c(q), z - v * s(q)); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); k.setIndex(I); k.computeVertexNormals(); add(k, white); }
  { const k = new THREE.ConeGeometry(.0062, .026, 8); k.rotateX(Math.PI / 2 + .22); add(k, beak, 0, .181, .136); add(new THREE.SphereGeometry(.0052, 8, 6), mat(0xb5aea6), 0, .1865, .126); }
  for (const k of [-1, 1]) { add(new THREE.SphereGeometry(.0044, 10, 8), eye, k * .0212, .190, .108); add(new THREE.TorusGeometry(.0050, .0011, 6, 14).rotateY(Math.PI / 2), coral, k * .0212, .190, .108); }
  add(new THREE.TorusGeometry(.0290, .0032, 8, 26).rotateX(1.15), gold, 0, .147, .084); add(new THREE.SphereGeometry(.0062, 10, 8), red, 0, .135, .112);       // the collar of the palace
  const legs = new THREE.Group(); body.add(legs); for (const k of [-1, 1]) { add(new THREE.CylinderGeometry(.0034, .0030, .046, 7), coral, k * .019, .025, .008, legs); for (const a of [-.5, 0, .5, Math.PI]) { const t = new THREE.CylinderGeometry(.0024, .0014, .026, 5); t.rotateX(Math.PI / 2); t.translate(0, 0, .012); t.rotateY(a); add(t, coral, k * .019, .003, .008, legs); } }
  /* the letter: a small scroll, tied under its breast with a red ribbon and a seal */
  const roll = new THREE.Group(); roll.position.set(0, .040, .034); body.add(roll); add(new THREE.CylinderGeometry(.0100, .0100, .086, 14).rotateZ(Math.PI / 2), paper, 0, 0, 0, roll); for (const k of [-1, 1]) add(new THREE.CylinderGeometry(.0118, .0118, .006, 14).rotateZ(Math.PI / 2), gold, k * .045, 0, 0, roll); add(new THREE.CylinderGeometry(.0112, .0112, .011, 14).rotateZ(Math.PI / 2), red, 0, 0, 0, roll); add(new THREE.CylinderGeometry(.0080, .0080, .004, 14).rotateX(Math.PI / 2), red, 0, -.002, .0115, roll);
  /* a feather lies flat, its root at 0, its tip towards -z, a little hollow */
  const feather = (L, w, dx = 0) => { const P = [], I = [], n = 7; for (let i = 0; i <= n; i++) { const u = i / n, h = w * Math.sqrt(Math.max(0, s(Math.PI * Math.pow(.10 + .90 * u, .72)))) * (u > .99 ? .15 : 1); for (const k of [-1, 0, 1]) P.push(k * h + dx * u * u, (k ? 0 : .0022) - .010 * u * u, -L * u); } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setIndex(I); f.computeVertexNormals(); return f; };
  const tail = new THREE.Group(); tail.position.set(0, .099, -.082); body.add(tail); const fan = []; for (let i = 0; i < 11; i++) { const o = add(feather(.108, .0125), i % 2 ? cream : white, 0, -Math.abs(i - 5) * .0008, 0, tail); fan.push([o, (i - 5) / 5]); }
  const wings = [-1, 1].map(k => { const root = new THREE.Group(), out = new THREE.Group(), shut = new THREE.Group(); root.position.set(k * .040, .116, .030); body.add(root); out.position.set(k * .112, 0, 0); root.add(out);
    const arm = new THREE.SphereGeometry(1, 12, 8); arm.scale(.066, .0085, .021); add(arm, white, k * .056, .001, -.004, root); const hand = new THREE.SphereGeometry(1, 10, 6); hand.scale(.050, .0060, .013); add(hand, white, k * .040, .001, 0, out);
    for (let i = 0; i < 8; i++) { const o = add(feather(.094 - .002 * i, .0150), i % 2 ? cream : white, k * (.006 + i * .0150), -.002 - i * .0002, -.006, root); o.rotation.y = -k * .03 * i; add(feather(.050, .0130), white, k * (.010 + i * .0145), .0045, -.003, root); }
    for (let i = 0; i < 9; i++) { const u = i / 8, o = add(feather(.096 + .050 * s(u * 2.4), .0125 - .0025 * u), i % 2 ? cream : white, k * (.004 + u * .076), -.002, -.004 + .004 * u, out); o.rotation.y = -k * (.10 + 1.12 * u); }
    /* the closed wing */
    shut.position.set(k * .046, .108, .040); shut.rotation.set(-.10, -k * .13, -k * 1.02); body.add(shut); const sh = new THREE.SphereGeometry(1, 14, 10); sh.scale(.038, .011, .062); add(sh, white, 0, 0, -.040, shut); for (let i = 0; i < 7; i++) { const o = add(feather(.118 + .008 * i, .0150), i % 2 ? cream : white, k * (.020 - i * .0062), .004 + i * .0009, -.048, shut); o.rotation.y = k * .05 * (i - 3); }
    return { k, root, out, shut }; });
  g.scale.setScalar(1.04);

  const D = { g, where: 'away', next: 1e9, open: false, hand: false, p: g.position, v: V(), at: 0, landed: 0, wait: 0, off: 0, flaps: 0 }, to = V(), pw = V(), d = V(); let yaw = 0, pitch = 0, fold = 0, ph = 0, quiet = 0, beat = 0, head = 0;
  const go = (w, t) => { D.where = w; D.at = t; };
  Object.defineProperty(D, 'near', { get: () => D.where !== 'away' && D.where !== 'go' }); Object.defineProperty(D, 'here', { get: () => D.where === 'hover' || D.where === 'land' || D.where === 'sit' });
  D.call = () => { if (D.where === 'away') D.next = 0; };
  D.send = (t, gap = GAP) => { if (D.where === 'away') { D.next = t + gap; return; } D.gap = gap; D.hand = false; D.v.set(s(yaw) * 1.2, 2.2, c(yaw) * 1.2); go('go', t); D.flutter?.(1); };
  /* o: p and yaw of her, view: where the camera stands from her, ok: she has time, still: she stands quietly, perch(v): the place on her hand */
  D.update = (t, dt, o) => {
    if (D.where === 'away') { g.visible = false; if (o.ok && t > D.next) { const a = o.view + Math.PI + .42; g.position.set(o.p.x + s(a) * 30, o.p.y + 13, o.p.z + c(a) * 30); D.v.set(-s(a) * 6, -1, -c(a) * 6); yaw = a + Math.PI; go('come', t); D.off = 0; D.wait = 0; D.hand = false; fold = 0; g.visible = true; D.onCome?.(); } return; }
    if (dt <= 0) return; D.off = o.ok || D.open ? 0 : D.off + dt; if (D.near && D.off > 14) { D.send(t, 40); } if (D.here && !D.open) { D.wait += dt; if (D.wait > 55) D.send(t, 60); }
    quiet = o.still || D.open ? quiet + dt : 0; let flap = 1, rate = 8.6, want = yaw, tip = 0;
    if (D.where === 'come' || D.where === 'hover') {
      const a = o.yaw - .55, r = 1.05; to.set(o.p.x + s(a) * r, o.p.y + 1.42 + .05 * s(t * 2.3), o.p.z + c(a) * r); d.copy(to).sub(D.p); const l = d.length(); if (D.where === 'come' && l > 6) to.y += (l - 6) * .30; d.copy(to).sub(D.p); const sp = Math.min(9.5, l * 1.7 + .15); d.setLength(Math.min(sp, d.length() * 4)); D.v.lerp(d, 1 - Math.exp(-dt * (l > 6 ? 1.8 : 4.2))); D.p.addScaledVector(D.v, dt);
      if (l > 1.6) want = Math.atan2(D.v.x, D.v.z); else want = Math.atan2(o.p.x - D.p.x, o.p.z - D.p.z); const glide = l > 9 && s(t * 1.25) > .25; flap = glide ? .10 : 1; rate = l > 6 ? 7.4 : 10.5; tip = l > 5 ? clamp(D.v.y * .06, -.35, .2) : .62 * smooth(5, 1.2, l);
      if (D.where === 'come' && l < .55) { go('hover', t); D.onHere?.(); } if (D.where === 'hover') { D.hand = quiet > .25; if (quiet > .85 && l < .8) { go('land', t); D.from = D.p.clone(); } } }
    else if (D.where === 'land' || D.where === 'sit') { o.perch(pw); if (quiet <= 0) { go('hover', t); D.hand = false; D.v.set(0, .9, 0); D.flutter?.(.6); } else if (D.where === 'land') { const u = clamp((t - D.at) / .85, 0, 1), e = smooth(0, 1, u); D.p.lerpVectors(D.from, pw, e); D.p.y += .13 * s(u * Math.PI) * (1 - u * .4); rate = 11; flap = 1 - .5 * u; tip = .55 * (1 - e); want = o.yaw + .95; if (u >= 1) { go('sit', t); D.landed = t; D.onSit?.(); } } else { D.p.copy(pw); flap = 0; want = o.yaw + .95; } }
    else if (D.where === 'go') { const u = t - D.at; D.v.x += (s(yaw) * 7 - D.v.x) * dt * 1.1; D.v.z += (c(yaw) * 7 - D.v.z) * dt * 1.1; D.v.y += (3.4 - D.v.y) * dt * 1.4; D.p.addScaledVector(D.v, dt); rate = 9; tip = .25 * (1 - smooth(0, 1.5, u)); want = o.view + Math.PI - .5; if (u > 7) { go('away', t); D.next = t + (D.gap ?? GAP); g.visible = false; return; } }
    yaw += Math.atan2(s(want - yaw), c(want - yaw)) * (1 - Math.exp(-dt * (D.where === 'go' ? 2 : 5))); pitch += (tip - pitch) * (1 - Math.exp(-dt * 6)); const sit = D.where === 'sit' ? 1 : 0; fold += (sit - fold) * (1 - Math.exp(-dt * 9)); ph += dt * rate * 6.283 * .55;
    g.rotation.set(0, yaw, 0); body.rotation.x = -pitch + (sit ? .03 * s(t * 1.7) : 0); body.position.y = sit ? 0 : -.010 * s(ph) * flap;
    const shut = fold > .55, sweep = smooth(0, .55, fold); for (const w of wings) { w.root.visible = !shut; w.shut.visible = shut; const a = .16 + s(ph) * .86 * flap, b = s(ph - .95) * .70 * flap - .10; w.root.rotation.set(-.10 * c(ph) * flap, -w.k * sweep * 1.1, w.k * a * (1 - sweep)); w.out.rotation.set(0, -w.k * sweep * 1.2, w.k * b * (1 - sweep)); w.root.scale.setScalar(1 - .35 * sweep); }
    if (flap > .5 && D.near) { const k = Math.floor(ph / 6.283); if (k !== beat) { beat = k; if (D.p.distanceTo(o.p) < 6) D.flutter?.(.5); } }
    const open = shut ? .10 : lerp_(.20, .62, smooth(.1, .5, pitch)); for (const [f, k] of fan) { const y = k * open; f.rotation.y += (y - f.rotation.y) * (1 - Math.exp(-dt * 8)); } tail.rotation.x = sit ? .16 : -.25 * pitch; legs.rotation.x = sit ? 0 : lerp_(1.25, -.35, smooth(.15, .5, pitch)); roll.visible = !D.given; roll.rotation.z = .10 * s(t * 3.1) * (1 - sit);
    if (sit) { const q = Math.floor(t * 1.3); if (q !== head) { head = q; D.nod = (s(q * 12.9898) * 43758.5453 % 1) * .20; } body.rotation.z += ((D.nod || 0) * .35 - body.rotation.z) * (1 - Math.exp(-dt * 12)); if (t - (D.cooed || 0) > 7) { D.cooed = t; D.coo?.(); } } else body.rotation.z += (-clamp(Math.atan2(s(want - yaw), c(want - yaw)), -.6, .6) * .5 - body.rotation.z) * (1 - Math.exp(-dt * 5));
  };
  const lerp_ = (a, b, x) => a + (b - a) * x; return D;
}
