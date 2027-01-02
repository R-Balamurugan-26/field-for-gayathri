/* What Bala and Ammu say to each other, and the small games they play. Change these lines freely.
   Each line: what is said, the feeling on the face of the one who says it, and two answers.
   Each answer: [what the other one answers, what comes back after it, the feeling of the one who answers].
   Only the number of a line travels between the two phones, never its words: both must have the same version of this file. */
export const LINES = {
  him: [
    { name: 'Kalaai', list: [
      { t: 'Ammu, nee nadandha poo ellam vetkapadudhu. Enakku dhaan velai jaasthi!', m: 'wink', r: [['Podaa!', 'Seri poren... rendu step dhaan. Thirumbi vandhuduven!', 'laugh'], ['Aahaan, appadiya?', 'Aama! Andha sunflower kooda suriyana vittutu unna dhaan paakudhu.', 'shy']] },
      { t: 'Un mela oru complaint, Ammu. Un sirippu romba azhaga irukku.', m: 'think', r: [['Complaint-a?', 'Case potta naan dhaan thothuduven. Judge-um un side!', 'surprise'], ['Siripen, enna pannuva?', 'Naanum siripen. Vera enna velai enakku?', 'laugh']] },
      { t: 'Nee aaduradha paathu mayil leave ketutu poiduchu!', m: 'laugh', r: [['Haha, poi!', 'Sathiyama! Leave letter en kitta dhaan irukku.', 'laugh'], ['Mayil paavam', 'Adhukku dance class edu, Ammu. First student naan dhaan!', 'shy']] },
      { t: 'Ammu, indha poo ellam un height-ku maram maadhiri irukku!', m: 'wink', r: [['Enna sonna?!', 'Onnum illa raani! Poo dhaan romba valandhuduchu.', 'angry'], ['Nee romba tall-a?', 'Illa illa... veshti dhaan ennai tall-a kaatudhu.', 'laugh']] },
      { t: 'Naan oru raja. Raajiyam illa, kudhirai illa... oru cycle irukku. Varriya?', m: 'shy', r: [['Cycle podhum', 'Appo nee ottu, naan pinnaadi odi varren!', 'laugh'], ['Thar venum', 'Adhuvum irukku! Number plate-la yaar peru, paathiya?', 'clap']] },
    ] },
    { name: 'Letter ragasiyam', list: [
      { t: 'Ammu, puraa letter kondu vandhudha? Yaar ezhudhinadhu-nu theriyuma?', m: 'think', r: [['Nee dhaane?', 'Naana? Che che! En handwriting kozhi kirukkal maadhiri irukkum.', 'wink'], ['Theriyala', 'Enakkum theriyaadhu. Puraa, nee vaaya thorakkaadha!', 'think']] },
      { t: 'Letter ezhudhinavan romba nallavan-nu kelvi patten. Azhaganum kooda!', m: 'wink', r: [['Un voice dhaan kekkudhu', 'Idhu kaathu, Ammu. Kaathu dhaan pesudhu!', 'laugh'], ['Evlo nallavan?', 'Unna sirikka vekka dhaan ezhudhuvaan-aam. Vera edhuvum kekka maattaan.', 'shy']] },
      { t: 'Indha puraa-ku naan dhaan dhaaniyam podaren. Aana ragasiyam solla maattengudhu!', m: 'laugh', r: [['Enakku sollum', 'Sonna enakkum sollu. Naanum aavala irukken!', 'wink'], ['Neeyum puraa-vum friends-a?', 'Illa illa! Ippo dhaan first time paakuren. Sathiyama!', 'laugh']] },
    ] },
    { name: 'Manasu', list: [
      { t: 'Nee siricha podhum, Ammu. Vera edhuvum venaam enakku.', m: 'love', r: [['Romba cinema, Bala!', 'Aama! Hero velai kedaikkala, comedy velai dhaan kedaichudhu.', 'laugh'], ['Siripen, po!', 'Paathiya? Ippo dhaan field-ku velicham vandhudhu!', 'shy']] },
      { t: 'Oru pakkam paattu, oru pakkam nee. Naan enga paakuradhu?', m: 'shy', r: [['Paattu kelu', 'Kekkuren... aana kannu pecha kekka maattengudhu.', 'wink'], ['Munnaadi paaru', 'Seri, raani! Munnaadi dhaan... aiyo, maram!', 'laugh']] },
      { t: 'Naan unakku friend-a, driver-a, illa kaavalkaarana? Nee sollu.', m: 'think', r: [['Friend', 'Adhuve periya award! Veshti-la medal kuthikuren.', 'love'], ['Driver', 'Right, madam! Thar ready. Enga polaam?', 'laugh']] },
    ] },
    { name: 'Akkarai', list: [
      { t: 'Ammu, thanni kudichiya? Illana puppy kitta complaint pannuven!', m: 'wink', r: [['Kudichitten', 'Super, raani! Puppy-um happy, naanum happy.', 'clap'], ['Innum illa', 'Ippove oru glass! Naan inga kaavalukku nikkuren.', 'shy']] },
      { t: 'Kaal valikkudha? Bench-la konjam ukkaandhu lake paakalaam.', m: 'namaste', r: [['Seri, vaa', 'Naan oru orama ukkaaren. Idam ellam unakku dhaan.', 'love'], ['Valikkala', 'Appo oru dance? Paattu naan podaren!', 'laugh']] },
      { t: 'Innaikku mood epdi, Ammu?', m: 'think', r: [['Super!', 'Adhu podhum. Innaikku nalla naal!', 'laugh'], ['Konjam dull', 'Seri, edhuvum pesa vendaam. Naan kooda irukken, avlo dhaan.', 'sad']] },
    ] },
  ],
  her: [
    { name: 'Kelvi', list: [
      { t: 'Bala, inga enna panra?', m: 'think', r: [['Poo ennuren', 'Ennu ennu! Aayiram vandha sollu.', 'think'], ['Unakkaga kaathirundhen', 'Appo innum konjam kaathiru, haha!', 'shy']] },
      { t: 'Letter nee dhaane anuppuna?', m: 'think', r: [['Naana? Illave illa!', 'Mm... un kannaadi vera kadhai solludhu.', 'surprise'], ['Puraava kelu', 'Puraa kooda un side-a? Seri seri!', 'wink']] },
      { t: 'Un veshti semma, Bala!', m: 'clap', r: [['Nandri, raani!', 'Romba parakkaadha, keezha vaa!', 'namaste'], ['Un saree-ku munnaadi zero', 'Adhu enakke theriyum!', 'shy']] },
    ] },
    { name: 'Kalaai', list: [
      { t: 'Nee romba over-a pesura, Bala!', m: 'angry', r: [['Mannichidu, raani!', 'Seri, mannichutten. Oru poo kudu.', 'namaste'], ['Innum niraya irukku', 'Aiyo, puppy! Kaappaathu!', 'laugh']] },
      { t: 'Un dance-a paathu puppy siricha satham kettudha?', m: 'laugh', r: [['Adhu kai thattal!', 'Seri, appadiye nenachuko.', 'wink'], ['Nee solli kudu', 'Fees oru chocolate. Okay-va?', 'shy']] },
      { t: 'Nandri, Bala.', m: 'namaste', r: [['Adhu en velai, raani', 'Seri, sambalam oru sirippu!', 'shy'], ['Treat eppo?', 'Thayir saadham, okay-va?', 'laugh']] },
      { t: 'Seri, podhum Bala. Konjam amaidhi!', m: 'sleepy', quiet: 'Seri seri, Ammu. Amaidhi!' },
    ] },
  ],
};
/* when he waits alone, he talks to himself. Only he sees this */
const ALONE = ['Ammu innum varala... poo-ku ellam attendance eduthachu.', 'Puppy, nee sollu. Ammu varuvaala?', 'Dance practice pannanum. Ammu munnaadi vizhundhuda koodaadhu!', 'Poo ready, paattu ready, Thar ready. Raani mattum dhaan baaki.', 'Indha bench-la rendu per ukkaaralaam. Summa sonnen.', 'Kannaadi thodachutten. Ippo Ammu dhoorathula vandhaalum theriyum.'];
const ALL = { him: LINES.him.flatMap(g => g.list), her: LINES.her.flatMap(g => g.list) }, TAG = 40, START = 3;

/* C: what the page lends: him(), mate() (the other one, seen), heads, send(event), feel(name), face() (turn to the other), say, pluck, camera, near(metres) … */
export function makeDuet(C) {
  const $ = i => document.getElementById(i), panel = $('chat'), list = $('chatList'), S = { open: false, ask: null, game: null, hush: 0 }, other = r => r === 'him' ? 'her' : 'him', mine = () => C.him() ? 'him' : 'her', soon = []; let t = 0, alone = 0, nAlone = 0, last = -99;
  const whole = (x, n) => Number.isInteger(x) && x >= 0 && x < n, later = (sec, f) => soon.push([t + sec, f]), B = { me: { e: $('b-me'), till: 0 }, mate: { e: $('b-mate'), till: 0 } };
  const speak = (who, x) => { const b = B[who]; b.e.textContent = x; b.till = t + Math.min(8, 2.4 + x.length * .065); b.e.classList.add('on'); last = t; C.pluck(who === 'me' ? 6 : 8, .07); }, whose = role => role === mine() ? 'me' : 'mate', feel = (role, m) => { if (role === mine() && m) C.feel(m); };

  /* ---- a line, its answers, and what comes back ---- */
  function line(role, i) { const q = ALL[role][i]; speak(whose(role), q.t); feel(role, q.m); S.ask = null; if (q.quiet) { S.hush = t + 60; S.game = null; later(1.8, () => speak(whose(other(role)), q.quiet)); } else if (role !== mine()) S.ask = { role, i, till: t + 24 }; }
  function reply(role, i, j) { const q = ALL[role][i], r = q.r[j]; S.ask = null; speak(whose(other(role)), r[0]); feel(other(role), r[2]); later(1.3 + r[0].length * .045, () => { speak(whose(role), r[1]); feel(role, j ? 'shy' : 'laugh'); }); }
  const tell = i => { toggle(false); if (!C.mate()) { C.say(C.him() ? 'Ammu innum varala, Bala.' : 'Bala is not here now.', 3.5); return; } C.face(); line(mine(), i); C.send({ k: 'line', i }); };

  /* ---- catch me: the one who asks runs, the other one catches ---- */
  const end = () => { S.game = null; };
  function tag(runner) { S.ask = null; S.game = { n: 'tag', runner, at: t, sec: -1 }; const me = runner === mine(); speak(whose(runner), runner === 'him' ? 'Mudinja ennai pudi, Ammu!' : 'Mudinja ennai pudi, Bala!'); C.say(me ? 'Odu! Three seconds start.' : 'Ready... pudikka po!', 2.8); }
  function caught(runner) { end(); speak(whose(runner), runner === 'him' ? 'Aiyo, maatikitten! Vendumnu dhaan slow-a odinen.' : 'Seri seri, pudichutta!'); later(2.2, () => speak(whose(other(runner)), runner === 'him' ? 'Nambiten, nambiten!' : 'Raaniya pudichadhukku parisu undaa?')); C.cheer(); C.feel(runner === mine() ? 'surprise' : 'clap'); }
  function away(runner) { end(); speak(whose(runner), runner === 'him' ? 'Naan dhaan jeichen! Parava illa Ammu, aduthu nee jeippa.' : 'Jeichutten! Bala, konjam exercise pannu!'); C.feel(runner === mine() ? 'laugh' : 'sad'); }

  /* ---- which hand: a flower is hidden in one of two fists ---- */
  function hide(role, h, f) { S.ask = null; S.game = { n: 'hand', role, h, f, at: t }; speak(whose(role), 'Endha kai-la poo irukku? Sollu paakalaam!'); if (role !== mine()) C.face(); }
  function pick(g, h) { end(); const win = h === g.h, pick_ = other(g.role); speak(whose(pick_), 'Indha kai!'); later(1.5, () => { speak(whose(g.role), win ? (g.role === 'him' ? 'Correct! Poo unakku dhaan, raani.' : 'Correct! Indha poo unakku.') : 'Haha, kaathu dhaan irukku! Innoru vaati?'); if (pick_ === mine()) { if (win) C.gift(g.f); else C.feel('surprise'); } else C.feel(win ? 'clap' : 'laugh'); }); }

  const GAMES = [
    ['Dance together', () => { C.dance(); }],
    ['Pudi paakalaam (catch me)', () => { if (!C.near(25)) { C.say('Go nearer first.', 3); return; } tag(mine()); C.send({ k: 'tag', a: 0 }); }],
    ['Endha kai? (which hand)', () => { if (!C.near(3.2)) { C.say('Stand close to each other first.', 3); return; } const h = Math.random() < .5 ? 0 : 1, f = Math.floor(Math.random() * 8); C.face(); hide(mine(), h, f); C.send({ k: 'hand', a: 0, h, f }); }],
  ];
  function draw() {
    const on = C.mate(), calm = C.him() && t < S.hush; panel.querySelector('h2').textContent = C.him() ? 'Talk to Ammu' : 'Talk to Bala'; $('chatNote').textContent = !on ? (C.him() ? 'Ammu is not here yet. When she opens the field, you can talk and play.' : 'Bala is not here now. When he comes, you can talk and play.') : calm ? 'Ammu asked for a quiet minute.' : ''; $('chatNote').hidden = on && !calm; let n = 0;
    const el = (tag_, p, ...k) => { const e = Object.assign(document.createElement(tag_), p); e.append(...k); return e; }, row = (name, b) => el('div', { className: 'talks' }, el('h3', { textContent: name }), ...b);
    list.replaceChildren(row('Play', GAMES.map(([x, f]) => el('button', { type: 'button', className: 'wear', textContent: x, disabled: !on || calm, onclick: () => { toggle(false); if (C.mate()) f(); } }))), row('Together', C.two().map(([x, f]) => el('button', { type: 'button', className: 'wear', textContent: x, disabled: !on || calm, onclick: () => { toggle(false); if (C.mate()) f(); } }))), ...LINES[mine()].map(g => row(g.name, g.list.map(q => { const i = n++; return el('button', { type: 'button', textContent: q.t, disabled: !on || calm, onclick: () => tell(i) }); }))));
  }
  function toggle(on) { if (on === S.open || (on && !C.opened(true))) return; S.open = on; panel.hidden = !on; $('chatb').setAttribute('aria-expanded', on); if (on) { draw(); list.scrollTop = 0; panel.focus({ preventScroll: true }); } else { C.opened(false); if (panel.contains(document.activeElement)) $('chatb').focus({ preventScroll: true }); } }
  $('chatb').onclick = () => toggle(!S.open); panel.querySelector('.go').onclick = () => toggle(false);

  const place = (b, who) => {                                            // each bubble stays above its own head
    const e = b.e; if (!b.e.classList.contains('on')) return; const p = C.head(who); if (t > b.till) { e.classList.remove('on'); return; } const away_ = !p || S.open || C.hidden(); e.style.visibility = away_ ? 'hidden' : ''; if (away_) return;
    p.y += .36; p.project(C.camera); const w = innerWidth, h = innerHeight, bw = e.offsetWidth, bh = e.offsetHeight, back = p.z > 1, x = back ? (p.x > 0 ? 0 : w) : (p.x * .5 + .5) * w, out = back || Math.abs(p.x) > 1.05, y = out ? h * .40 : (.5 - p.y * .5) * h, nb = $('near'), low = (nb.hidden ? h - 150 : nb.getBoundingClientRect().top || h - 150) - 16, X = Math.min(w - 10 - bw / 2, Math.max(10 + bw / 2, x)), Y = Math.min(low, Math.max(bh + 16, y)); b.box = [X - bw / 2, Y - bh, X + bw / 2, Y]; const o = who === 'me' ? B.mate : null; let dy = 0; if (o?.e.classList.contains('on') && o.e.style.visibility !== 'hidden' && o.box && b.box[0] < o.box[2] && b.box[2] > o.box[0] && b.box[1] < o.box[3] && b.box[3] > o.box[1]) dy = o.box[1] - 14 - Y < 10 - Y + bh ? o.box[3] + 14 + bh - Y : o.box[1] - 14 - Y;
    e.style.setProperty('--tip', Math.min(88, Math.max(12, 50 + (x - X) / bw * 100)) + '%'); e.style.transform = `translate(${(X - bw / 2).toFixed(1)}px,${(Y - bh + dy).toFixed(1)}px)`;
  };
  return Object.defineProperties(S, Object.getOwnPropertyDescriptors({
    toggle, tell, speak, turn: () => C.face(), tag: () => GAMES[1][1](), hand: () => GAMES[2][1](),
    /* up to two answers, shown where the other buttons are */
    choices() {
      if (S.ask && t > S.ask.till) S.ask = null; const g = S.game; if (g?.n === 'hand' && g.role !== mine()) return [['This one (left)', 1], ['This one (right)', 0]].map(([x, h]) => [x, () => { pick(g, h); C.send({ k: 'hand', a: 1, h }); }]);   // they stand face to face: the hand on the left of the screen is the right hand
      if (!S.ask) return null; const a = S.ask; return ALL[a.role][a.i].r.map((r, j) => [r[0], () => { reply(a.role, a.i, j); C.send({ k: 're', i: a.i, j }); }]);
    },
    get says() { return t < B.me.till; }, get hears() { return t < B.mate.till; }, get calm() { return t < S.hush; },
    get talking() { return t < B.me.till || t < B.mate.till; },
    get fists() { return S.game?.n === 'hand' && S.game.role === mine(); },
    /* the one who runs is a little slower, so that the game can end */
    get pace() { const g = S.game; if (g?.n !== 'tag') return 1; return g.runner === mine() ? .84 : t - g.at < START ? 0 : 1; },
    event(e) {
      const o = other(mine()); if (e.k === 'line') { if (whole(e.i, ALL[o].length)) line(o, e.i); } else if (e.k === 're') { if (whole(e.i, ALL[mine()].length) && whole(e.j, 2) && ALL[mine()][e.i].r) reply(mine(), e.i, e.j); }
      else if (e.k === 'tag') { if (e.a === 0) tag(o); else if (e.a === 1 && S.game?.n === 'tag' && S.game.runner === mine()) caught(mine()); }
      else if (e.k === 'hand') { if (e.a === 0 && whole(e.h, 2) && whole(e.f, 8)) hide(o, e.h, e.f); else if (e.a === 1 && whole(e.h, 2) && S.game?.n === 'hand' && S.game.role === mine()) pick(S.game, e.h); } else return false; return true;
    },
    gone() { S.ask = S.game = null; soon.length = 0; B.mate.till = 0; if (S.open) draw(); },
    here() { if (S.open) draw(); alone = t; },
    tick(now, dt, idle) {
      t = now; for (let i = soon.length; i--;) if (t >= soon[i][0]) { const [, f] = soon.splice(i, 1)[0]; f(); } const g = S.game;
      if (g?.n === 'tag') { const a = t - g.at, left = Math.ceil(TAG + START - a); if (g.runner !== mine() && a > START && C.near(1.15)) { C.send({ k: 'tag', a: 1 }); caught(g.runner); } else if (a > TAG + START + (g.runner === mine() ? .6 : 0)) away(g.runner); else if (left !== g.sec && a > START) { g.sec = left; if (left % 10 === 0 || left <= 5) C.say(`${left}`, 1.1); } }
      if (g?.n === 'hand' && t - g.at > 22) end();
      if (C.him() && !C.mate()) { if (!idle) alone = Math.max(alone, t - 20); else if (t - alone > 34 && t - last > 12) { alone = t; speak('me', ALONE[nAlone++ % ALONE.length]); } }
      if (S.open && S.was !== `${!!C.mate()}${t < S.hush}`) { S.was = `${!!C.mate()}${t < S.hush}`; draw(); } place(B.mate, 'mate'); place(B.me, 'me');
    },
  }));
}
