/* the whole screen for the game: when a phone is turned sideways the browser's bars go away, and they come back when it is turned upright */
const D = document, E = D.documentElement, touch = matchMedia('(pointer:coarse)'), flat = matchMedia('(min-aspect-ratio:1/1)');
const can = () => !!(D.fullscreenEnabled || D.webkitFullscreenEnabled), full = () => D.fullscreenElement || D.webkitFullscreenElement;
const playing = () => D.body.classList.contains('play'), sideways = () => touch.matches && flat.matches;
let mine = false, left = false, tries = 0;      // mine: opened by the game; left: the player closed it, so it is not forced again until the next turn
const go = async () => { if (!can() || full()) return; try { await (E.requestFullscreen ? E.requestFullscreen({ navigationUI: 'hide' }) : E.webkitRequestFullscreen()); mine = true; } catch { } };
/* turning the phone is itself allowed to open the full screen on Android; where it is not, the next touch does it */
const turned = () => { if (flat.matches) { if (sideways() && playing() && !left) go(); } else { left = false; tries = 0; if (mine && full()) { mine = false; (D.exitFullscreen || D.webkitExitFullscreen).call(D)?.catch?.(() => {}); } } };
const touched = () => { if (sideways() && playing() && !full() && !left && tries < 6) { tries++; go(); } };
export function makeWide(button) {
  const show = () => { button.hidden = !(can() && touch.matches && !full()); }, change = () => { if (!full()) { if (mine && flat.matches) left = true; mine = false; } show(); };
  button.onclick = () => { left = false; go(); }; D.addEventListener('fullscreenchange', change); D.addEventListener('webkitfullscreenchange', change);
  screen.orientation?.addEventListener('change', turned); flat.addEventListener('change', turned); addEventListener('pointerup', touched, true);
  show(); return { enter() { if (sideways()) go(); }, full: () => !!full() };
}