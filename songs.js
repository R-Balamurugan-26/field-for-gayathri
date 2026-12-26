/* Her songs. The first one belongs to the field; she can add her own from her phone or laptop. They stay in this browser.
   To give a song to everyone who opens the page, put the file beside song.mp3 and add a line to SHARED. */
const SHARED = [ /* { title: 'My song', file: 'my-song.mp3' } */ ];
const DB = 'field-for-gayathri-songs', KEY = 'field-for-gayathri-song', el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const base = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, f) => { const d = await base(); try { return await new Promise((ok, no) => { const x = d.transaction('songs', mode), r = f(x.objectStore('songs')); x.oncomplete = () => ok(r.result); x.onerror = x.onabort = () => no(x.error); }); } finally { d.close(); } };

/* listen once to a new song: how fast it is, where it beats, where someone sings */
async function listen(blob) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 8000, ctx = new OC(1, 1, sr), raw = await blob.arrayBuffer(), b = await new Promise((ok, no) => { const p = ctx.decodeAudioData(raw, ok, no); p?.then?.(ok, no); }), n = b.length, d = b.getChannelData(0), e = b.numberOfChannels > 1 ? b.getChannelData(1) : d, R = b.sampleRate, hop = Math.round(R / 40), fps = R / hop, m = Math.floor(n / hop), low = new Float32Array(m), mid = new Float32Array(m), all = new Float32Array(m), kl = 1 - Math.exp(-6.283 * 160 / R), k1 = 1 - Math.exp(-6.283 * 320 / R), k2 = 1 - Math.exp(-6.283 * 2600 / R); let a = 0, h = 0, l = 0;
  for (let i = 0; i < m; i++) { let sl = 0, sm = 0, sa = 0; for (let j = i * hop, z = j + hop; j < z; j++) { const x = (d[j] + e[j]) * .5; a += kl * (x - a); h += k1 * (x - h); l += k2 * (x - h - l); sl += a * a; sm += l * l; sa += x * x; } low[i] = Math.sqrt(sl / hop); mid[i] = Math.sqrt(sm / hop); all[i] = Math.sqrt(sa / hop); if (i % 4000 === 3999) await new Promise(r => setTimeout(r)); }
  const on = new Float32Array(m); for (let i = 1; i < m; i++) on[i] = Math.max(0, low[i] - low[i - 1]) * 1.4 + Math.max(0, all[i] - all[i - 1]); const mean = on.reduce((x, y) => x + y, 0) / m || 1; let best = 0, bpm = 100; const N = Math.min(m, Math.floor(fps * 150)); for (let q = 72; q <= 152; q += .5) { const lag = 60 / q * fps; let s = 0; for (const mu of [1, 2, 4]) { const L = lag * mu, f = L | 0, w = L - f; for (let i = 0; i + f + 1 < N; i++) s += (on[i] - mean) * ((on[i + f] - mean) * (1 - w) + (on[i + f + 1] - mean) * w) / mu; } s *= Math.exp(-(Math.log2(q / 108) ** 2) * .8); if (s > best) { best = s; bpm = q; } }
  const lag = 60 / bpm * fps; let ph = 0, bs = -1; for (let p = 0; p < lag; p += .5) { let s = 0; for (let i = p; i < N; i += lag) s += on[Math.round(i)] || 0; if (s > bs) { bs = s; ph = p; } }
  const norm = (x, q) => { const top = [...x].sort((u, v) => u - v)[Math.floor(m * .96)] || 1; return Uint8Array.from(x, v => Math.max(0, Math.min(255, (v / top - q) / (1 - q) * 255))); }; const env = new Float32Array(m); let v = 0; for (let i = 0; i < m; i++) { v = Math.max(on[i], v * .86); env[i] = v; } const sung = new Float32Array(m); v = 0; for (let i = 0; i < m; i++) { v += (mid[i] - v) * .55; sung[i] = v; }
  return { bpm, phase: ph / fps, fps, env: norm(env, .1), sung: norm(sung, .22) };
}

export function makeSongs({ audio, at, panel, button, opened, playing, note }) {
  const alt = new Audio(), S = { open: false, list: [{ id: 'aasamalli', title: 'Aasamalli', src: audio.src, own: false }, ...SHARED.map(s => ({ id: 'f:' + s.file, title: s.title, src: at + s.file, own: false }))], on: 'aasamalli', next: false }, ul = panel.querySelector('ul'), msg = panel.querySelector('p'), file = panel.querySelector('input'), nextB = panel.querySelector('#next'); alt.preload = 'auto'; let cur = audio, info = null, busy = false;
  const said = x => { msg.textContent = x; msg.hidden = !x; }, item = () => S.list.find(s => s.id === S.on) || S.list[0], keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ on: S.on, next: S.next })); } catch {} };
  /* one song for the whole game, whichever is chosen */
  const song = { get currentTime() { return cur.currentTime; }, set currentTime(x) { try { cur.currentTime = x; } catch {} }, get paused() { return cur.paused; }, get muted() { return cur.muted; }, set muted(x) { audio.muted = alt.muted = x; }, get volume() { return cur.volume; }, set volume(x) { audio.volume = alt.volume = Math.max(0, Math.min(1, x)); }, play: () => cur.play(), pause: () => cur.pause(), get own() { return cur === alt; }, get info() { return info; } };
  const loops = () => { audio.loop = alt.loop = !S.next || S.list.length < 2; };
  function choose(id, start = true) {
    const s = S.list.find(x => x.id === id) || S.list[0]; S.on = s.id; keep(); cur.pause(); const old = cur; cur = s.id === 'aasamalli' ? audio : alt; if (cur === alt) { const u = s.blob ? s.url ||= URL.createObjectURL(s.blob) : s.src; if (alt.src !== u) alt.src = u; } info = cur === audio ? null : s.info || null; cur.volume = old.volume; try { cur.currentTime = 0; } catch {} loops();
    if (cur === alt && !s.info && !s.wait) { s.wait = (s.blob ? Promise.resolve(s.blob) : fetch(s.src).then(r => r.blob())).then(listen).then(i => { s.info = i; if (S.on === s.id) info = i; if (s.own) store(s); }).catch(() => {}); }
    if (start && playing()) cur.play().catch(e => { if (e?.name === 'NotSupportedError') bad(s); }); draw();
  }
  function bad(s) { said(`“${s.title}” will not play in this browser. Try an MP3 or M4A file.`); if (s.own) drop(s, true); else choose('aasamalli'); }
  alt.addEventListener('error', () => { const s = item(); if (cur === alt && alt.src) bad(s); }); const ended = () => { if (!S.next) return; const i = S.list.findIndex(s => s.id === S.on); choose(S.list[(i + 1) % S.list.length].id); }; alt.addEventListener('ended', ended); audio.addEventListener('ended', ended);
  const store = s => ask('readwrite', o => o.put({ id: s.id, title: s.title, blob: s.blob, info: s.info || null })).then(() => true, () => false);
  function drop(s, quiet) { const was = S.on === s.id; S.list = S.list.filter(x => x !== s); ask('readwrite', o => o.delete(s.id)).catch(() => {}); if (was) choose('aasamalli'); if (s.url) URL.revokeObjectURL(s.url); if (!quiet) said(''); loops(); draw(); }
  async function add(files) {
    if (busy) return; busy = true; let last = null, lost = false; for (const f of files) { if (f.type && !/^(audio|video)\//.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4)$/i.test(f.name)) { said(`“${f.name}” is not a song file.`); continue; } const s = { id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 60) || 'My song', blob: f, own: true }; S.list.push(s); if (!await store(s)) lost = true; last = s; } busy = false; file.value = ''; if (last) { said(lost ? 'Added for now. This browser would not keep the song, so add it again next time.' : 'Added. It stays on this device only.'); choose(last.id); note?.(last.title); }
  }
  file.onchange = () => add([...file.files]); nextB.onclick = () => { S.next = !S.next; keep(); loops(); draw(); }; button.onclick = () => toggle(!S.open); panel.querySelector('.go').onclick = () => toggle(false);
  function draw() {
    if (!S.open) return; nextB.textContent = S.next ? 'Playing all in turn' : 'Repeating one song'; nextB.setAttribute('aria-pressed', S.next); nextB.hidden = S.list.length < 2;
    ul.replaceChildren(...S.list.map(s => { const on = s.id === S.on, p = el('button', { type: 'button', className: on ? 'wear on' : 'wear', textContent: on ? 'Playing' : 'Play', onclick: () => choose(s.id) }); p.setAttribute('aria-label', `${on ? 'Playing' : 'Play'}: ${s.title}`); const row = el('li', {}, el('span', {}, el('b', { textContent: s.title }), el('small', { textContent: s.own ? 'Yours' : 'From the field' }))); if (s.own) { const x = el('button', { type: 'button', textContent: 'Remove', onclick: () => drop(s) }); x.setAttribute('aria-label', `Remove: ${s.title}`); row.append(x); } row.append(p); return row; }));
  }
  function toggle(on) { if (on === S.open || (on && !opened(true))) return; S.open = on; panel.hidden = !on; button.setAttribute('aria-expanded', on); if (on) said(''); draw(); if (on) panel.focus({ preventScroll: true }); else { opened(false); if (panel.contains(document.activeElement)) button.focus({ preventScroll: true }); } }
  /* what she added last time */
  (async () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); S.next = !!o.next; const all = await ask('readonly', s => s.getAll()); for (const s of all || []) S.list.push({ ...s, own: true }); if (o.on && S.list.some(s => s.id === o.on) && o.on !== 'aasamalli') choose(o.on); loops(); draw(); } catch {} })();
  return Object.assign(S, { song, choose, add, toggle, draw });
}
