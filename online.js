/* The line between two phones. Both keep a connection to free public relays (MQTT over a secure WebSocket) and leave each other small sealed packets there.
   Only movements and moments of the game travel, no names and no words that anyone typed; each packet is encrypted before it leaves the page. */
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder(), sha = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(x))), hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join('');

/* just enough MQTT 3.1.1: connect, listen, publish, stay awake */
function relay(url, topics, heard, changed) {
  const L = { up: false, last: 0, out: 0 }; let ws = null, rest = new Uint8Array(0), wait = 1500, timer = 0, ping = 0, dead = false, seen = 0;
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, frame = (head, body) => { const o = [head]; let n = body.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; o.push(d); } while (n); const r = new Uint8Array(o.length + body.length); r.set(o); r.set(body, o.length); return r; };
  const put = b => { if (ws?.readyState === 1) try { ws.send(b); } catch {} };
  function got(type, b) {
    if (type === 2) { if (b[1]) { ws.close(); return; } put(frame(0x82, [0, 1, ...topics.flatMap(t => [...str(t), 0])])); }
    else if (type === 9) { L.up = true; wait = 1500; changed(); }
    else if (type === 3) { const n = b[0] << 8 | b[1]; if (2 + n <= b.length) heard(dec.decode(b.subarray(2, 2 + n)), b.slice(2 + n), L); }
  }
  function open() {
    if (dead) return; rest = new Uint8Array(0); try { ws = new WebSocket(url, 'mqtt'); } catch { again(); return; } const me = ws; ws.binaryType = 'arraybuffer'; const slow = setTimeout(() => { if (!L.up && me === ws) me.close(); }, 12000);
    ws.onopen = () => put(frame(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('w' + hex(crypto.getRandomValues(new Uint8Array(9))))]));
    ws.onmessage = e => { seen = Date.now(); const a = new Uint8Array(e.data), b = new Uint8Array(rest.length + a.length); b.set(rest); b.set(a, rest.length); let p = 0; while (p + 2 <= b.length) { let n = 0, m = 1, q = p + 1, c; do { if (q >= b.length) { rest = b.slice(p); return; } c = b[q++]; n += (c & 127) * m; m *= 128; } while (c & 128 && m < 3e6); if (n > 65536) { ws.close(); return; } if (q + n > b.length) break; got(b[p] >> 4, b.subarray(q, q + n)); p = q + n; } rest = b.slice(p); };
    ws.onclose = () => { clearTimeout(slow); if (me !== ws) return; L.up = false; changed(); again(); }; seen = Date.now(); clearInterval(ping); ping = setInterval(() => { if (Date.now() - seen > 75000) ws.close(); else put(new Uint8Array([0xC0, 0])); }, 25000);
  }
  function again() { clearTimeout(timer); if (!dead) timer = setTimeout(open, wait * (.8 + .4 * Math.random())); wait = Math.min(30000, wait * 1.8); }
  L.send = (topic, data) => { if (L.up && ws.bufferedAmount < 24000) { const t = str(topic), b = new Uint8Array(t.length + data.length); b.set(t); b.set(data, t.length); put(frame(0x30, b)); } };
  L.close = () => { dead = true; clearTimeout(timer); clearInterval(ping); try { ws?.close(); } catch {} }; open(); return L;
}

/* role: 'her' or 'him'. hello: what to tell every few seconds. on: here(hello), moved(bytes, when), event(e), gone(why), twin(yes), line(up) */
export async function makeLine({ room, role, hello, on, relays = RELAYS }) {
  const base = 'r/' + hex((await sha('place:' + room)).subarray(0, 16)), key = await crypto.subtle.importKey('raw', await sha('seal:' + room), 'AES-GCM', false, ['encrypt', 'decrypt']), other = role === 'her' ? 'him' : 'her', TALK = base + '/t', mine = base + (role === 'her' ? '/a' : '/b'), theirs = base + (role === 'her' ? '/b' : '/a');
  const id = crypto.getRandomValues(new Uint32Array(1))[0] >>> 0, S = { id, peer: null, up: false, twin: false }, links = []; let seq = 1, fastSeq = 0, twinAt = 0, closed = false; const known = new Map();
  const seal = async (type, n, body) => { const p = new Uint8Array(9 + body.length), v = new DataView(p.buffer), iv = crypto.getRandomValues(new Uint8Array(12)); v.setUint8(0, type); v.setUint32(1, id); v.setUint32(5, n); p.set(body, 9); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, p)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; };
  const json = o => enc.encode(JSON.stringify(o)), all = (topic, b) => links.forEach(l => l.send(topic, b)), fresh = l => l.up && Date.now() - l.last < 8000;
  const leave = why => { if (!S.peer) return; S.peer = null; on.gone?.(why); };
  async function heard(topic, data, link) {
    if (data.length < 38 || data.length > 4096) return; let p; try { p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12))); } catch { return; } const v = new DataView(p.buffer), type = v.getUint8(0), from = v.getUint32(1), n = v.getUint32(5), body = p.subarray(9); if (from === id || closed) return;
    if (type === 1) { if (S.peer?.id !== from) return; link.last = S.peer.at = Date.now(); if (n <= fastSeq) return; fastSeq = n; on.moved?.(body); return; }
    const K = known.get(from) || { top: 0, had: new Set() }; if (type !== 4) { if (K.had.has(n) || n < K.top - 300) { if (S.peer?.id === from) link.last = Date.now(); return; } K.had.add(n); K.top = Math.max(K.top, n); if (K.had.size > 400) K.had = new Set([...K.had].slice(-200)); known.set(from, K); if (known.size > 40) known.delete(known.keys().next().value); } let m; try { m = JSON.parse(dec.decode(body)); } catch { return; } if (!m || typeof m !== 'object') return;
    if (type === 2) { if (m.r === role) { if (!S.twin) { S.twin = true; on.twin?.(true); } twinAt = Date.now(); return; } if (m.r !== other) return; if (S.peer && S.peer.id !== from && Date.now() - S.peer.at < 6000) return; const first = S.peer?.id !== from; if (first) { S.peer = { id: from, at: 0 }; fastSeq = 0; say(); } S.peer.at = link.last = Date.now(); on.here?.(m.s || {}, first); }
    else if (S.peer?.id === from) { S.peer.at = Date.now(); if (type === 3) on.event?.(m); else if (type === 4) leave('bye'); }
  }
  const say = async () => { if (!closed && !document.hidden) all(TALK, await seal(2, ++seq, json({ r: role, s: hello() }))); };
  const bye = await seal(4, 0xffffffff, json({ r: role })), off = () => all(TALK, bye), vis = () => { if (document.hidden) off(); else say(); };
  for (const u of relays) links.push(relay(u, [TALK, theirs], heard, () => { const up = links.some(l => l.up); if (up !== S.up) { S.up = up; on.line?.(up); } if (up) say(); }));
  const beat = setInterval(() => { say(); if (S.peer && Date.now() - S.peer.at > 9000) leave('quiet'); if (S.twin && Date.now() - twinAt > 9000) { S.twin = false; on.twin?.(false); } }, 2500); addEventListener('pagehide', off); document.addEventListener('visibilitychange', vis);
  return Object.assign(S, { async move(b) { if (!S.peer || closed) return; const d = await seal(1, ++seq, b), l = links.find(fresh); if (l) l.send(mine, d); else all(mine, d); }, async event(e) { if (!closed) all(TALK, await seal(3, ++seq, json(e))); }, say, close() { off(); closed = true; clearInterval(beat); removeEventListener('pagehide', off); document.removeEventListener('visibilitychange', vis); setTimeout(() => links.forEach(l => l.close()), 300); } });
}
