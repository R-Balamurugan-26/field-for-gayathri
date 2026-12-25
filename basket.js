/* Her basket: everything she has collected, and what she is wearing. It is remembered in this browser. */
export const NAMES = ['Rose', 'Daisy', 'Jasmine', 'Lily', 'Camellia', 'Dahlia', 'Morning glory', 'Marigold'];
export const ROOM = { flowers: 9, feathers: 3 };                      // how much her hair can hold
const KEY = 'field-for-gayathri-basket', el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export function makeBasket({ panel, button, sheet, feather, changed, opened }) {
  const S = { have: Array(8).fill(0), feathers: 0, on: [], onFeathers: 0, caught: 0, follow: true, lit: 0, open: false };
  try {                                                               // what she kept last time
    const o = JSON.parse(localStorage.getItem(KEY)), n = x => Math.max(0, Math.min(999, x | 0));
    if (o) { S.have = S.have.map((_, k) => n(o.have?.[k])); S.feathers = n(o.feathers); const left = [...S.have]; S.on = (Array.isArray(o.on) ? o.on : []).filter(k => left[k] > 0 && left[k]--).slice(0, ROOM.flowers); S.onFeathers = Math.min(n(o.onFeathers), S.feathers, ROOM.feathers); }
  } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ have: S.have, feathers: S.feathers, on: S.on, onFeathers: S.onFeathers })); } catch {} };
  const worn = k => S.on.filter(x => x === k).length, total = () => S.have.reduce((a, b) => a + b, 0) + S.feathers;
  const list = panel.querySelector('ul'), note = panel.querySelector('p'), clear = panel.querySelector('#bare');
  const update = () => { save(); changed(S); draw(); };

  function row(id, name, picture, line, wear, off) {                 // wear and off: [label, action or null when it cannot be done]
    const b = ([label, act], kind) => { const x = el('button', { textContent: label, className: kind, disabled: !act }); x.dataset.id = id + kind; x.setAttribute('aria-label', `${label}: ${name}`); x.onclick = act; return x; };
    const pic = el('i'); pic.style.cssText = picture; return el('li', {}, pic, el('span', {}, el('b', { textContent: name }), el('small', { textContent: line })), b(off, 'off'), b(wear, 'wear'));
  }
  function draw() {
    button.lastElementChild.textContent = total() || ''; button.setAttribute('aria-label', total() ? `Basket, ${total()} things` : 'Basket, empty'); if (!S.open) return;
    const at = document.activeElement?.dataset?.id, rows = [], say = (n, m) => n ? `Wearing ${n} of ${m}` : `${m} in the basket`, full = S.on.length >= ROOM.flowers;
    S.have.forEach((m, k) => { if (!m) return; const n = worn(k); rows.push(row('f' + k, NAMES[k], `background:url(${sheet}) ${(k % 4) / 3 * 100}% ${(k >> 2) * 100}%/400% 200%`, say(n, m), ['Wear', n < m && !full ? () => wear(k) : null], ['Take off', n ? () => { S.on.splice(S.on.lastIndexOf(k), 1); update(); } : null])); });
    if (S.feathers) rows.push(row('p', 'Peacock feather', `background:url(${feather}) 50% 6%/64px auto no-repeat`, say(S.onFeathers, S.feathers), ['Wear', S.onFeathers < Math.min(S.feathers, ROOM.feathers) ? wearFeather : null], ['Take off', S.onFeathers ? () => { S.onFeathers--; update(); } : null]));
    if (S.caught) rows.push(row('y', 'Fireflies', 'background:radial-gradient(circle at 34% 40%,#fff3b0 4%,#ffcf4a66 12%,transparent 24%),radial-gradient(circle at 68% 62%,#fff3b0 4%,#ffcf4a66 12%,transparent 24%),#10203a', S.follow ? `${S.caught} around her` : `${S.caught} resting`, ['Follow her', S.follow ? null : () => { S.follow = true; update(); }], ['Rest', S.follow ? () => { S.follow = false; update(); } : null]));
    list.replaceChildren(...rows); note.textContent = !rows.length ? 'Nothing here yet. Walk into a glowing flower, smell a flower, or pick up a peacock feather.' : full ? 'Her hair is full. Take off a flower to wear another.' : ''; note.hidden = !note.textContent; clear.disabled = !S.on.length && !S.onFeathers;
    if (at) { const b = list.querySelector(`[data-id="${at}"]`); (b && !b.disabled ? b : b?.parentElement.querySelector('button:not(:disabled)') || panel).focus?.({ preventScroll: true }); }
  }
  function wear(k) { if (S.on.length >= ROOM.flowers || worn(k) >= S.have[k]) return false; S.on.push(k); update(); return true; }
  function wearFeather() { if (S.onFeathers >= Math.min(S.feathers, ROOM.feathers)) return false; S.onFeathers++; update(); return true; }
  clear.onclick = () => { S.on = []; S.onFeathers = 0; update(); };
  panel.querySelector('#shut').onclick = () => toggle(false); button.onclick = () => toggle(!S.open);
  function toggle(on) { if (on === S.open || (on && !opened(true))) return; S.open = on; panel.hidden = !on; button.setAttribute('aria-expanded', on); draw(); if (on) { list.scrollTop = 0; panel.focus({ preventScroll: true }); } else { opened(false); if (panel.contains(document.activeElement)) button.focus({ preventScroll: true }); } }
  return Object.assign(S, { draw, update, wear, wearFeather, toggle, total, worn, room: () => S.on.length < ROOM.flowers, roomFeather: () => S.onFeathers < ROOM.feathers, add(k) { S.have[k]++; update(); }, addFeather() { S.feathers++; update(); }, addFirefly() { S.caught++; draw(); } });
}
