/* The twirl: she gathers her saree, spins until it opens like a flower, and the whole field turns with her. Filmed in five shots. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './world.js';
const V = (...a) => new THREE.Vector3(...a), s = Math.sin, c = Math.cos, TAU = 6.28318;

/* what the cloth needs to know: how far it is open, how much it trails behind, a phase for its waves, how far the pallu flies */
export const SPIN = { value: new THREE.Vector4() };
export const SPIN_N = `if(uSpin.x>.002&&position.y<.80){float w=smoothstep(.74,.04,position.y),A=uSpin.y*w,g=atan(position.x,position.z);objectNormal.xz=mat2(cos(A),sin(A),-sin(A),cos(A))*objectNormal.xz;objectNormal=normalize(objectNormal+vec3(0.,uSpin.x*w*(.95+.55*cos(g*6.+uSpin.z)),0.));}`;
export const SPIN_P = `if(uSpin.x>.002&&position.y<.80){float w=smoothstep(.74,.04,position.y),f=uSpin.x,g=atan(position.x,position.z),A=uSpin.y*w,wv=sin(g*6.+uSpin.z)+.45*sin(g*10.-uSpin.z*1.7);vec2 d=transformed.xz;float R=length(d);d/=max(R,1e-4);R=R*(1.+f*2.30*pow(w,1.12))+f*.055*w*wv;d=mat2(cos(A),sin(A),-sin(A),cos(A))*d;transformed.xz=d*R;transformed.y+=f*(.155*w*w+.040*w*wv);}`;

const TURNS = 5, PREP = 1.35, END = 3.1;
export function makeTwirl({ scene, W, U, G, small, calm }) {
  const { material, inst, put } = W, S = { on: null, k: 0, len: 9, open: 0, vo: 0, tw: 0, vt: 0, ph: 0, w: 0, last: 0 }; let seed = 4242; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
  /* petals and golden dust that rise in a spiral */
  const n = small ? 220 : 600, a = []; for (let i = 0; i < n; i++) a.push(rnd(), rnd(), rnd(), rnd()); const uK = { value: 0 }, uA = { value: 0 }, uP = { value: V() };
  const petals = put(inst(new THREE.PlaneGeometry(2, 2), { aS: a }, n), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { uK, uA, uP }, vertexShader: `attribute vec4 aS;uniform float uK,uA;uniform vec3 uP;varying vec2 q;varying vec3 vC,vW;varying float vSh;void main(){q=position.xy;float u=fract(aS.x+uA*(.030+.022*aS.w)),y=u*u*3.0+.04,r=(.62+1.9*aS.z*(.35+u))*(1.+.10*sin(uT*1.7+aS.w*20.)),g=aS.y*6.283+uA*(1.15-.42*aS.z)+u*2.2;vec3 p=uP+vec3(sin(g)*r,y,cos(g)*r);p.y=max(p.y,gm(p.xz).x+.03);float z=(.022+.024*aS.w)*smoothstep(0.,.10,u)*smoothstep(1.,.80,u)*step(aS.w*.98,uK)*min(uK*1.6,1.)*smoothstep(.75,1.7,length(p-cameraPosition));if(z<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
      float b=uT*(2.+3.*aS.w)+aS.x*40.;vec3 ax=normalize(aS.wzy-.5+.01),v=vec3(position.xy*vec2(.66,1.)*z,0.);float cs=cos(b),sn=sin(b);v=v*cs+cross(ax,v)*sn+ax*dot(ax,v)*(1.-cs);vC=aS.z<.30?vec3(.90,.10,.20):aS.z<.55?vec3(1.,.50,.08):aS.z<.78?vec3(1.,.74,.80):vec3(1.,.90,.62);vW=p+v;vSh=litV(p,.1);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `varying vec2 q;varying vec3 vC,vW;varying float vSh;void main(){float d=length(vec2(q.x*(1.12+.30*q.y),q.y));float a=clamp((1.-d)/max(fwidth(d),.001)+.5,0.,1.);if(a<.02)discard;vec3 v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uLit),0.),3.);gl_FragColor=vec4(air(vC*(.80+.25*q.y)*(uAmb*1.35+uSunC*(.25+vSh*(.45+.9*back))),vW),a);}` })); petals.visible = false;
  const m = small ? 70 : 220, e = []; for (let i = 0; i < m; i++) e.push(rnd(), rnd(), rnd(), rnd());
  const gold = put(inst(new THREE.PlaneGeometry(2, 2), { aS: e }, m), material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK, uA, uP }, vertexShader: `attribute vec4 aS;uniform float uK,uA;uniform vec3 uP;varying vec2 q;varying float k;void main(){q=position.xy;float u=fract(aS.x+uA*(.045+.03*aS.w)),r=.45+1.25*aS.z*(.5+u),g=aS.y*6.283+uA*1.25+u*4.;vec3 p=uP+vec3(sin(g)*r,.05+u*2.5,cos(g)*r);k=uK*sin(u*3.1416)*(.55+.45*sin(uT*9.+aS.w*60.));vec4 c=viewMatrix*vec4(p,1.);c.xy+=position.xy*(.012+.022*aS.w);gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*c;}`, fragmentShader: 'varying vec2 q;varying float k;void main(){float d=length(q);gl_FragColor=vec4(vec3(1.,.74,.32)*k*(exp(-d*d*16.)*1.7+exp(-d*d*4.)*.22)*smoothstep(1.,.7,d),1.);}' }), 6); gold.visible = false;
  /* what is worn under a saree, seen only when it flies up; and the round shadow of the open skirt */
  const hips = G.bones.hips, under = new THREE.Mesh(new THREE.LatheGeometry([[.085, -.20], [.112, -.30], [.125, -.44], [.136, -.60]].map(p => new THREE.Vector2(...p)), 28), new THREE.MeshStandardMaterial({ color: 0x5a0a1c, roughness: .75, side: THREE.DoubleSide })); under.visible = false; hips.add(under);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); disc.layers.set(3); disc.position.y = .16; disc.visible = false; G.who.add(disc);

  const E = u => { const p = .20, q = .34, v = 1 / (1 - (p + q) / 2); return u <= 0 ? 0 : u < p ? v * u * u / (2 * p) : u < 1 - q ? v * (u - p / 2) : u < 1 ? 1 - v * (1 - u) * (1 - u) / (2 * q) : 1; };   // speeds up, runs, slows down
  Object.defineProperty(S, 'a', { get: () => S.on ? S.now - S.on.at : 0 });
  Object.assign(S, {
    begin(t, yaw, per, front) { S.now = t; const turn = Math.atan2(s(front - yaw), c(front - yaw)); const rev = clamp(per * 2, .86, 1.16), T = TURNS * rev * 1.26; S.on = { at: t, yaw, T, rev, turn }; S.len = PREP + T + END; S.last = yaw; return S.len; },
    stop() { S.on = null; },
    /* only her saree opens; when he plays, it follows what her own phone says */
    cloth(f, tw, ph) { SPIN.value.set(f < .003 ? 0 : f, tw, ph, f); under.visible = disc.visible = f > .06; disc.scale.setScalar(.20 + .58 * f); },
    /* time runs slower while the camera hangs above her */
    slow() { if (!S.on || calm) return 1; const u = (S.a - PREP) / S.on.T; return lerp(1, .36, smooth(.40, .46, u) * (1 - smooth(.60, .70, u))); },
    /* turns her and gives the cloth its swing; returns her angle, or null */
    step(t, dt) {
      S.now = t; let yaw = null, w = 0; if (S.on && t - S.on.at > S.len) S.on = null; if (S.on) { const a = S.a, u = clamp((a - PREP) / S.on.T, 0, 1), back = .62 * smooth(.35, 1.15, a) * (1 - smooth(PREP - .05, PREP + .5, a)), over = .22 * Math.exp(-Math.max(0, a - PREP - S.on.T) * 2.6) * s(Math.max(0, a - PREP - S.on.T) * 5.5); yaw = S.on.yaw + S.on.turn * smooth(0, 1.1, a) + E(u) * TURNS * TAU - back + over; w = dt > 0 ? (yaw - S.last) / dt : 0; S.last = yaw; }
      S.w = w; const h = Math.min(dt, .033), N = 3; for (let i = 0; i < N; i++) { const z = h / N, to = clamp((Math.abs(w) - .7) / 5.2, 0, 1.08), tt = clamp(-w * .115, -.85, .85); S.vo += ((to - S.open) * (to > S.open ? 17 : 11) - S.vo * 4.4) * z; S.open += S.vo * z; S.vt += ((tt - S.tw) * 30 - S.vt * 3.6) * z; S.tw += S.vt * z; } S.open = clamp(S.open, 0, 1.2); S.ph += dt * (2.2 + Math.abs(w) * .55);
      const f = S.open; if (!S.him) S.cloth(f, S.tw, S.ph);
      const k = S.on ? smooth(PREP - .4, PREP + 1.4, S.a) * (1 - smooth(S.len - 2.4, S.len - .2, S.a)) : 0; S.k += (k - S.k) * (1 - Math.exp(-dt * 3)); uK.value = S.k; uA.value += dt * (1.2 + 3.6 * f); uP.value.copy(G.who.position); petals.visible = gold.visible = S.k > .01; if (S.on) U.uTw.value.set(f * 1.05, 0); else U.uTw.value.x *= Math.exp(-dt * 1.6); return yaw;
    },
    /* the pose. h: hold, aim, turnBy, B of the mover */
    pose({ hold, aim, turnBy, grasp, B, near, t, dt }) {
      const go = near('twirl', S.on ? 1 : 0, dt, 6); if (go < .003) { return 0; } const a = S.on ? S.a : S.len, T = S.on ? S.on.T : 5, u = clamp((a - PREP) / T, 0, 1), end = smooth(PREP + T - .35, PREP + T + .55, a), wide = smooth(.10, .30, u) * (1 - end), grip = (1 - smooth(.10, .30, u)) * smooth(0, .55, a), up_ = () => G.who.updateMatrixWorld(true), f = S.open, turn = u * TURNS * TAU, dz = end * Math.exp(-Math.max(0, a - PREP - T) * 1.1);
      const bow = smooth(PREP + T + .5, PREP + T + 1.1, a) * (1 - smooth(PREP + T + 1.9, PREP + T + 2.6, a)), dip = .30 * smooth(.3, 1.0, a) * (1 - smooth(1.0, PREP + .25, a)) + .34 * bow; for (const n of ['L', 'R']) { turnBy('thigh' + n, -dip * go, 0, 0); turnBy('shin' + n, 2 * dip * go, 0, 0); turnBy('foot' + n, -dip * go, 0, 0); } B.hips.position.y += (-.62 * (1 - c(dip)) + .030 * wide) * go;
      turnBy('hips', 0, 0, (.045 * s(turn) * wide + .05 * s(t * 5.2) * dz) * go); turnBy('spine', (-.07 * wide + .16 * bow) * go, 0, (-.05 * s(turn) * wide + .06 * s(t * 4.4 + 1) * dz) * go); turnBy('chest', (-.08 * wide + .06 * bow) * go, 0, .10 * s(turn * .5) * wide * go); turnBy('neck', (-.05 * wide) * go, .10 * wide * go, 0); turnBy('head', (-.16 * wide + .10 * grip + .10 * bow) * go, (.22 * wide - .20 * grip * smooth(.4, 1.1, a)) * go, (.12 * s(turn * .5 + .6) * wide + .13 * end + .08 * s(t * 4.8) * dz) * go);
      up_(); const g = grip * go; if (g > .003) for (const [n, k] of [['L', 1], ['R', -1]]) hold(n, k * (.235 + .07 * f), .735 + .09 * f, .055, g, 1, .1, -.55);
      const o = wide * go, lift = .5 + .5 * s(turn * .25 - .6); if (o > .003) { hold('L', .455 - .10 * lift, 1.12 + .30 * lift, .06, o, .4, -.9, -.4); hold('R', -.455 + .10 * (1 - lift), 1.12 + .30 * (1 - lift), .06, o, .4, -.9, -.4); }
      const z = end * go; if (z > .003) { hold('R', -.005, 1.030, .168, z, .95, -.9, -.2); hold('L', .355, .865 + .05 * bow, .02, z, 1, -.2, -.6); } up_();
      if (g > .003) for (const [n, k] of [['L', 1], ['R', -1]]) { aim(n, k * .22, -.95, .20, g, -k, -.2, 0); grasp(n, 'pinch', g); } if (o > .003) { aim('L', .72 - .3 * lift, .30 + .5 * lift, .12, o); aim('R', -.72 + .3 * (1 - lift), .30 + .5 * (1 - lift), .12, o); } if (z > .003) { aim('R', .88, .34, .10, z, .08, 0, -1); aim('L', .74, -.45, .30, z, 0, -.8, .6); grasp('R', 'soft', z); grasp('L', 'open', z); } if (o > .003) { grasp('L', 'open', o); grasp('R', 'open', o); } return go;
    },
    /* five shots; cam: position and point to look at */
    film(out, at, her, front, tall) {
      if (!S.on || calm) return 0; const a = S.a, T = S.on.T, u = (a - PREP) / T, L = tall ? 1.34 : 1, set = (ang, d, h, y, side = 0) => { at.set(her.x + c(ang) * side, her.y + y, her.z - s(ang) * side); out.set(at.x + s(ang) * d * L, her.y + h, at.z + c(ang) * d * L); };
      if (u < .02) { const e = smooth(0, PREP, a); set(front + lerp(.30, .12, e), lerp(2.5, 1.95, e), lerp(1.12, 1.02, e), .98); }
      else if (u < .42) { const e = (u - .02) / .40; set(front + lerp(-.55, .55, e), lerp(3.1, 2.55, e), lerp(.42, .58, e), .74); }
      else if (u < .72) { const e = smooth(0, 1, (u - .42) / .30); set(front + lerp(.5, 1.9, e), lerp(1.25, 1.65, e), lerp(3.15, 2.75, e), .55); }
      else if (u < 1) { const e = (u - .72) / .28; set(front + lerp(-.35, -.05, e), lerp(1.75, 1.45, e), lerp(1.32, 1.28, e), 1.20); }
      else { const e = clamp((a - PREP - T) / END, 0, 1); set(front + lerp(.42, -.10, smooth(0, 1, e)), lerp(2.7, 3.7, smooth(0, 1, e)), lerp(.86, 1.10, e), .86); } return smooth(0, .5, a) * (1 - smooth(S.len - .7, S.len, a));
    },
  });
  return S;
}
