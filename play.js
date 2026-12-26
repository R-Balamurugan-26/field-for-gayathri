import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LightPass } from './light.js';
import { makeWorld, height, far, road, offRoad, SPOT, WATER, LAKE, clamp, lerp, smooth, rnd } from './world.js';
import { makeGayu, mover } from './gayu.js';
import { makeNight, STORY, T as SHOW } from './night.js';
import { makeBirds } from './birds.js';
import { makeBasket, NAMES } from './basket.js';
import { makeBike } from './bike.js';
import { makePup } from './pup.js';
import { makeSongs } from './songs.js';

/* ---- Words. Change these freely. ---- */
const WORDS = {
  touch: 'Push the round stick to walk. Push it all the way to run.', keys: 'Arrow keys or WASD to walk, Shift to run, Space to jump. Drag to look around.',
  find: 'Twelve flowers are glowing in the field. Can you pick them all?',
  half: 'Halfway there.', portrait: 'Every flower here is for you', night: 'Walk among the flowers, catch the fireflies, light a lantern.',
  swing: 'Tap Push to swing higher.', many: 'Look up.', ride: 'Push the stick to ride. Tap Bell to ring.', road: 'Follow the road to the mountains.',
};
const DO = { dance: 'Dance', jump: 'Jump', sing: 'Sing', smell: 'Smell' };
const NEED = 12;                                                      // glowing flowers

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700, V = (...a) => new THREE.Vector3(...a);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .08, 1900), U = {};
renderer.setClearColor(0x2c3a55);

/* ---- Files ---- */
const AT = '', FL = small ? 'flowers-small.webp' : 'flowers.webp', sizes = { 'gayu-1.txt': 3075000, 'gayu-2.txt': 3075000, 'voice.json': 6000, 'moves.json': 400000, 'dog.json': 505000, 'silk.webp': 560000, 'silk-n.webp': 540000, 'gayu.webp': 235000, 'gayu-face.webp': 288000, 'leaves2.webp': 364000, 'soil.webp': 384000, 'soil-n.webp': 400000, 'meadow.webp': 410000, 'meadow-n.webp': 517000, 'rock.webp': 361000, 'rock-n.webp': 334000, 'wing.png': 142000, 'petals.json': 798000, 'figures.json': 206000, 'beats.json': 7500, 'eyes.png': 163000, 'feather.webp': 90000, [FL]: small ? 247000 : 483000 }, got = {};
async function load(n) {
  const r = await fetch(AT + n); if (!r.ok) throw new Error(n); if (!r.body) return r.blob(); const rd = r.body.getReader(), parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[n] = (got[n] || 0) + value.length; const all = Object.values(sizes).reduce((a, b) => a + b), now = Object.entries(got).reduce((a, [k, v]) => a + Math.min(v, sizes[k]), 0); $('enter').textContent = `Growing the field, ${Math.round(now / all * 100)}%`; }
  return new Blob(parts, { type: r.headers.get('content-type') || '' });
}
async function texture(n, srgb = true) {
  const b = await load(n); let bmp; try { bmp = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { bmp = new Image(); bmp.src = URL.createObjectURL(b); await bmp.decode(); }
  const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---- State ---- */
const START = [1.5, 9];
const me = { p: V(START[0], 0, START[1]), v: V(), yaw: Math.PI, vy: 0, air: false, idle: 0, mode: 'walk', dance: false, reach: 0, lift: 0, joy: 0, turn: 0, sing: false, smell: null, wave: 0, auto: null, touched: 0 };
const cam = { yaw: 0, pitch: .16, dist: 4.4, ty: 0, tp: null, held: 0, at: V(), pos: V(), look: V(), ready: false, show: null, k: 0, film: 0, shot: -1, dy: 0 };   // yaw 0 looks towards the sunset
let BK = null, PUP = null, tunes = null, W, G, M, t = 0, playing = false, hour = 0, hourTo = 0, picked = 0, N = null, B = null, offer = null, beats = null, dip = null, dark = 0, ready = false, swing = null, saidNight = false;

/* ---- Words on the screen ---- */
let sayT = 0; const say = (x, s = 5, big = false) => { const e = $('say'); e.textContent = x; e.classList.toggle('big', big); e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), s * 1000); };
const tell = () => { const n = []; n.push(picked < NEED ? picked ? `Flowers ${picked} of ${NEED}` : `Find ${NEED} flowers` : 'All 12 flowers'); $('count').replaceChildren(...n.map(x => Object.assign(document.createElement('span'), { textContent: x }))); };

/* ---- Small sounds, plucked like a veena string ---- */
let AC = null; const NOTE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28];
function pluck(k, vol = .16, when = 0) { if (!AC || song.muted) return; const f = 392 * Math.pow(2, NOTE[k % 12] / 12), at = AC.currentTime + when; for (const [m, g, d] of [[1, 1, 1.5], [2, .45, .8], [3.01, .18, .45]]) { const o = AC.createOscillator(), a = AC.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = f * m; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(vol * g, at + .006); a.gain.exponentialRampToValueAtTime(.0004, at + d); o.connect(a).connect(AC.destination); o.start(at); o.stop(at + d + .05); } }

/* ---- Things to find and play with ---- */
const toys = {};
function makeToys(maps) {
  const { material, inst, put } = W, quad = () => new THREE.PlaneGeometry(2, 2), dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  /* the twelve glowing flowers */
  const at = [[4.5, 1], [-3.5, -5], [10, -9], [-9, -13.5], [15, 3], [-15.5, -18], [13.5, -19], [-26, -22], [30, -7.5], [3, -27], [-14, 5], [20, -33]].slice(0, NEED), A = dyn(NEED, 4);
  at.forEach(([x, z], i) => A.setXYZW(i, x, height(x, z), z, 1)); toys.glow = { at, A, taken: at.map(() => 0) };
  const kindOf = [4, 0, 3, 5, 7, 4, 2, 0, 3, 5, 4, 6], K = at.map((_, i) => kindOf[i % 12]);
  const cross = new THREE.BufferGeometry(); cross.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1], 3)); cross.setIndex([4, 5, 6, 5, 7, 6, 0, 1, 2, 1, 3, 2]);
  put(inst(cross, { aAt: A, aK: K }, NEED), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.flowers } },
    vertexShader: `attribute vec4 aAt;attribute float aK;varying vec2 vUv;varying float vK,vS;varying vec3 vW;void main(){float g=aAt.w;vec3 root=aAt.xyz,top=root+vec3(sin(uT*1.2+aAt.x)*.04,.82*g+.02*sin(uT*2.+aAt.z),cos(uT+aAt.z)*.04);vec3 cam=normalize(cameraPosition-top),n=normalize(mix(vec3(0.,1.,0.),cam,.72)),r=normalize(cross(vec3(0,1,.001),n)),u=cross(n,r),p;if(position.z>.5){vec3 s=normalize(cross(cam,vec3(0,1,0)));p=mix(root,top,position.y)+s*position.x*.011*g;vS=1.;}else{float a=uT*.25+aAt.x;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;p=top+(r*q.x+u*q.y)*.23*g;vS=0.;}vUv=position.xy*vec2(.5,-.5)+.5;vK=aK;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D map;varying vec2 vUv;varying float vK,vS;varying vec3 vW;void main(){if(vS>.5){gl_FragColor=vec4(vec3(.12,.25,.05)*(uAmb*1.4+uSunC),1.);return;}float k=floor(vK+.5);vec4 t=textureGrad(map,(clamp(vUv,.004,.996)+vec2(mod(k,4.),floor(k/4.)))/vec2(4.,2.),dFdx(vUv)/vec2(4.,2.),dFdy(vUv)/vec2(4.,2.));float a=cover(t.a);if(a<.02)discard;gl_FragColor=vec4(t.rgb/max(t.a,.2)*(1.15+.25*sin(uT*2.4)),a);}` }));
  put(inst(quad(), { aAt: A }, NEED), material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aAt;varying vec2 q;varying float d,g;void main(){q=position.xy;g=aAt.w;vec3 b=aAt.xyz;vec3 c=normalize(vec3(cameraPosition.x-b.x,0.,cameraPosition.z-b.z)),s=vec3(c.z,0.,-c.x);d=length(cameraPosition-b);vec3 p=b-c*.34+s*position.x*.62+vec3(0.,(position.y*.5+.5)*5.6*g+.1,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 q;varying float d,g;void main(){float y=clamp(q.y*.5+.5,0.,1.),x=q.x;float h=.145;vec2 o=vec2(x*.62,(y-h)*5.6);float halo=exp(-dot(o,o)*9.)*.55+exp(-dot(o,o)*2.2)*.12;float beam=exp(-x*x*16.)*smoothstep(.12,.2,y)*pow(1.-y,1.6)*(.30+.35*smoothstep(8.,30.,d));float sp=0.;for(int i=0;i<7;i++){float f=float(i),k=fract(uT*.22+f*.143);vec2 c=vec2(sin(f*7.+uT*.9)*.30,.13+k*.42);vec2 e=vec2(x-c.x,(y-c.y)*9.);sp+=exp(-dot(e,e)*420.)*(1.-k)*1.6;}
      gl_FragColor=vec4(vec3(1.,.70,.25)*(halo+beam+sp)*g*smoothstep(1.,.7,abs(x)),1.);}` }), 6);

  /* butterflies */
  const nb = small ? 26 : 40, bP = dyn(nb, 4), bD = dyn(nb, 4), bc = [], bg_ = [], looks = [['#0b3bff', '#7fd0ff'], ['#c4004f', '#ff9ac4'], ['#b06a00', '#ffe07a'], ['#6a12d8', '#dd9dff'], ['#d0204f', '#ff6d8d'], ['#00845c', '#7dffd2'], ['#8d86a8', '#ffffff']].map(q => q.map(h => new THREE.Color(h)));
  toys.fly = Array.from({ length: nb }, (_, i) => { const [f, g] = looks[i % 7]; bc.push(f.r, f.g, f.b, rnd()); bg_.push(g.r, g.g, g.b); return { p: V(rnd(-20, 20), 2, rnd(-25, 14)), v: V(), goal: V(), next: 0, seat: -1, s: rnd(.085, .135), k: rnd() }; }); toys.bP = bP; toys.bD = bD;
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0, 0, -1, 0, -1, -1, 0, 0, 1, 0, -1, 1, 0], 3)); wing.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
  put(inst(wing, { aP: bP, aD: bD, aF: bc, aG: bg_ }, nb), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.wing } },
    vertexShader: `attribute vec4 aP,aD,aF;attribute vec3 aG;varying vec2 vUv;varying vec3 vF,vG;varying float vL;void main(){vec3 f=normalize(aD.xyz),up=normalize(vec3(0.,1.,0.)-f*f.y+.0001),r=normalize(cross(f,up));up=cross(r,f);float fl=mix(sin(uT*(14.+6.*aF.w)+aF.w*30.)*.95+.3,.75+.35*sin(uT*2.2+aF.w*20.),aD.w);vec3 w=(r*sign(position.x)*cos(fl)+up*sin(fl))*abs(position.x)+f*position.y*.98;vUv=vec2(abs(position.x),.5-position.y*.5);vF=aF.rgb;vG=aG;vL=.8+.35*cos(fl);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+w*aP.w,1.);}`,
    fragmentShader: `uniform sampler2D map;varying vec2 vUv;varying vec3 vF,vG;varying float vL;void main(){vec3 t=texture2D(map,vUv).rgb;float a=cover(t.b);if(a<.02)discard;gl_FragColor=vec4((vF*(t.r*.85+.05)+mix(vF,vG,.62)*t.g*2.3)*vL*(.45+uAmb*.8+uSunC*.35),a);}` }));

  /* fireflies */
  const nf = small ? 60 : 90, fp = new Float32Array(nf * 3), fa = new Float32Array(nf), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aA', new THREE.BufferAttribute(fa, 1));
  toys.fire = { n: nf, fp, fa, fg, list: Array.from({ length: nf }, () => ({ x: rnd(-34, 38), z: rnd(-42, 26), y: rnd(.5, 1.7), k: rnd(0, 60), got: 0, a: rnd(0, 6.28) })) };
  const fire = new THREE.Points(fg, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float aA;varying float a;void main(){vec4 v=viewMatrix*vec4(position,1.);a=aA;gl_PointSize=min(uPx*150./max(-v.z,.4),110.*uPx);gl_Position=projectionMatrix*v;}`, fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.36)*a*(exp(-d*d*42.)*2.4+exp(-d*d*5.)*.34)*step(d,1.),1.);}` })); fire.frustumCulled = false; fire.renderOrder = 7; scene.add(fire); toys.fire.obj = fire;

  /* sky lanterns */
  const nl = small ? 110 : 170, L = dyn(nl, 4), lg = new THREE.CylinderGeometry(1, .72, 2.3, 14, 5, true); toys.lamps = { n: nl, L, list: [], sky: 0 }; for (let i = 0; i < nl; i++) L.setXYZW(i, 0, -99, 0, 0);
  put(inst(lg, { aAt: L, aS: Array.from({ length: nl }, () => rnd()) }, nl), material({ side: THREE.DoubleSide, vertexShader: `attribute vec4 aAt;attribute float aS;varying float y,s;varying vec3 vW,n;void main(){y=position.y/2.3+.5;s=aS;vec3 q=position*vec3(1.,1.,1.);float b=.06*sin(uT*.8+aS*40.);q.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*q.xy;vW=aAt.xyz+q*aAt.w;n=normalize(vec3(position.x,0.,position.z));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `varying float y,s;varying vec3 vW,n;void main(){float f=.85+.15*sin(uT*9.+s*50.)*sin(uT*6.3+s*20.);vec3 c=mix(vec3(1.9,.85,.22),vec3(1.05,.26,.05),smoothstep(0.,1.,y))*f;float rib=smoothstep(.93,1.,abs(sin(atan(n.x,n.z)*4.)));c*=1.-.35*rib;c*=mix(1.,.6,smoothstep(.93,1.,y));vec3 v=normalize(cameraPosition-vW);c*=.75+.35*abs(dot(v,n));float d=length(vW-cameraPosition);gl_FragColor=vec4(mix(c,uHaze,(1.-exp(-d/330.))*.6),1.);}` }));

  /* petals that fall and fly around her */
  const np = small ? 260 : 420, pa = Array.from({ length: np }, () => [rnd(), rnd(), rnd(), rnd()]).flat(); toys.fall = { uDance: { value: 0 }, uTree: { value: V(SPOT.tree[0], height(...SPOT.tree), SPOT.tree[1]) } };
  put(inst(new THREE.PlaneGeometry(2, 2), { aS: pa }, np), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: toys.fall,
    vertexShader: `attribute vec4 aS;uniform float uDance;uniform vec3 uTree;varying vec2 q;varying vec3 c;varying vec3 vW;void main(){q=position.xy;float k=fract(uT*(.045+.05*aS.w)+aS.x);vec3 p;float s=.040+.03*aS.z;
      if(aS.y<.5){float a=aS.z*6.283,r=6.4*sqrt(aS.w);p=uTree+vec3(cos(a)*r+sin(uT*.8+aS.x*30.)*.5+k*1.6,6.2*(1.-k)+.05,sin(a)*r+cos(uT*.7+aS.x*20.)*.5+k*.8);p.y=max(p.y,land(p.xz)+.04);c=mix(vec3(.95,.16,.05),vec3(1.,.42,.08),aS.x);s*=smoothstep(0.,.05,k)*smoothstep(1.,.92,k);}
      else{float a=aS.x*6.283+uT*(1.6+1.4*aS.w),r=.90+1.25*aS.z;float y=fract(uT*(.22+.2*aS.w)+aS.x);p=uHer+vec3(cos(a)*r,.15+y*2.3,sin(a)*r);c=aS.w<.4?vec3(1.,.30,.42):aS.w<.7?vec3(1.,.62,.14):vec3(1.,.92,.80);s*=uDance*sin(y*3.14);}
      float a=uT*(1.+2.*aS.w)+aS.x*30.;vec3 ax=normalize(aS.xyz-.5+.01);vec3 v=vec3(position.xy*vec2(.62,1.)*s,0.);float cs=cos(a),sn=sin(a);v=v*cs+cross(ax,v)*sn+ax*dot(ax,v)*(1.-cs);vW=p+v;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `varying vec2 q;varying vec3 c,vW;void main(){float d=length(vec2(q.x*(1.12+.30*q.y),q.y));float a=clamp((1.-d)/max(fwidth(d),.001)+.5,0.,1.);if(a<.02)discard;gl_FragColor=vec4(air(c*(.8+.25*q.y)*(uAmb*1.3+uSunC*.75),vW),a);}` }));

  /* brass lamps that stand round her while she dances */
  { const n = 10, prof = [[0, 0], [.105, 0], [.110, .02], [.060, .05], [.030, .08], [.022, .16], [.040, .19], [.022, .22], [.018, .40], [.036, .43], [.018, .46], [.020, .58], [.060, .60], [.115, .635], [.122, .655], [.050, .645], [.018, .66], [.014, .74], [.026, .765], [.004, .80]].map(p => new THREE.Vector2(...p));
    const m = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 18), new THREE.MeshStandardMaterial({ color: 0xc98a2b, roughness: .32, metalness: .25, emissive: 0x3a1c04 }), n), X = new THREE.Matrix4(), A = dyn(n * 5, 4), at = []; m.frustumCulled = false; scene.add(m); const glow = new THREE.PointLight(0xffb45a, 0, 5, 1.6); scene.add(glow);
    put(inst(quad(), { aP: A }, n * 5), material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aP;varying vec2 q;varying float k;void main(){q=position.xy;k=aP.w;vec4 v=viewMatrix*vec4(aP.xyz,1.);v.xy+=position.xy*vec2(.13,.17)*aP.w;gl_Position=projectionMatrix*v;}`, fragmentShader: `varying vec2 q;varying float k;void main(){vec2 p=q;p.x+=.05*sin(uT*11.+q.y*4.+k*90.)*(q.y+.5);float w=.17*smoothstep(.62,-.15,p.y)*smoothstep(-.32,-.10,p.y)+.001;float f=smoothstep(w,w*.25,abs(p.x))*step(-.32,p.y)*step(p.y,.62);float h=exp(-dot(q,q)*7.)*.34*(.9+.1*sin(uT*13.+k*50.))*smoothstep(1.,.7,length(q));gl_FragColor=vec4(vec3(1.9,1.05,.32)*f+vec3(1.,.48,.12)*h,1.);}` }), 7);
    toys.ring = { on: 0, place() { at.length = 0; for (let i = 0; i < n; i++) { const a = cam.dy + .314 + i / n * 6.283, r = 1.75, x = me.p.x + Math.sin(a) * r, z = me.p.z + Math.cos(a) * r; at.push([x, height(x, z) - .02, z]); } }, tick(dt) { const R = this; R.on = clamp(R.on + (me.dance ? dt / 1.4 : -dt / .9), 0, 1); m.visible = R.on > 0; glow.intensity = 1.5 * R.on; glow.position.set(me.p.x + Math.sin(cam.dy) * .9, me.p.y + .9, me.p.z + Math.cos(cam.dy) * .9);
      for (let i = 0; i < n; i++) { const u = at.length ? smooth(i * .05, .5 + i * .05, R.on) : 0, p = at[i] || [0, -99, 0], b = u * (1 + .12 * Math.sin(u * 3.14)); X.makeScale(Math.max(b, .001), Math.max(b, .001), Math.max(b, .001)); X.setPosition(...p); m.setMatrixAt(i, X); for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; A.setXYZW(i * 5 + j, p[0] + Math.sin(a) * .105 * b, p[1] + .70 * b, p[2] + Math.cos(a) * .105 * b, u > .9 ? .8 + .2 * Math.sin(t * 7 + i * 3 + j) : 0); } } m.instanceMatrix.needsUpdate = A.needsUpdate = true; } }; }
  /* a flower to hold or wear: two domed layers of the same flowers that grow in the field */
  const skin = new THREE.MeshStandardMaterial({ map: maps.flowers, alphaTest: .45, side: THREE.DoubleSide, roughness: .6, emissiveMap: maps.flowers, color: 0xd8d4d0, emissive: 0xffffff, emissiveIntensity: .08 }), leafy = new THREE.MeshStandardMaterial({ color: 0x3f7a24, roughness: .7, side: THREE.DoubleSide }), stalk = new THREE.CylinderGeometry(.045, .045, 2.3, 6), blade = new THREE.SphereGeometry(1, 8, 6).scale(.16, .02, .42).translate(0, 0, .42), domes = [];
  const dome = k => domes[k] ||= (() => { const g = new THREE.PlaneGeometry(2, 2, 10, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); u.setXY(i, (k % 4 + clamp(x * .5 + .5, .004, .996)) / 4, ((k >> 2) + clamp(.5 - y * .5, .004, .996)) / 2); p.setXYZ(i, x, .34 - .30 * r * r + .10 * Math.sin(Math.atan2(y, x) * 5) * r * r, -y); } g.computeVertexNormals(); return g; })();
  toys.bloom = kind => { const g = new THREE.Group(), a = new THREE.Mesh(dome(kind), skin), b = new THREE.Mesh(dome(kind), skin), s = new THREE.Mesh(stalk, leafy); b.scale.set(.93, .7, .93); b.rotation.y = .6; b.position.y = -.13; s.position.y = -1.15; g.add(a, b, s); for (const k of [-1, 1]) { const l = new THREE.Mesh(blade, leafy); l.position.set(0, -1.2, 0); l.rotation.set(-.5, k * 1.6, 0); g.add(l); } g.kind = kind; g.stem = g.children.slice(2); return g; };
  toys.hold = null; toys.worn = []; toys.kinds = at.map((_, i) => kindOf[i % 12]);
  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 128; { const x = fc.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round';
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, '#fff'); g.addColorStop(.16, '#ffffffcc'); g.addColorStop(.4, '#ffffff2e'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; const head = (a, b) => { x.beginPath(); x.ellipse(a, b, 17, 13, -.35, 0, 7); x.fill(); };
    head(174, 94); x.beginPath(); x.moveTo(188, 90); x.lineTo(188, 26); x.quadraticCurveTo(194, 48, 214, 56); x.stroke(); head(290, 98); head(344, 90); x.beginPath(); x.moveTo(304, 94); x.lineTo(304, 34); x.lineTo(358, 24); x.lineTo(358, 86); x.stroke(); x.lineWidth = 14; x.beginPath(); x.moveTo(306, 40); x.lineTo(356, 31); x.stroke();
    x.beginPath(); x.moveTo(448, 104); x.bezierCurveTo(380, 62, 404, 14, 448, 44); x.bezierCurveTo(492, 14, 516, 62, 448, 104); x.fill(); }
  const nx = 56, xP = dyn(nx, 4), xD = dyn(nx, 4), ft = new THREE.CanvasTexture(fc); toys.fx = { n: nx, P: xP, D: xD, at: 0, list: Array.from({ length: nx }, () => ({ life: 0 })) };
  put(inst(quad(), { aP: xP, aD: xD }, nx), material({ transparent: true, depthWrite: false, uniforms: { map: { value: ft } }, vertexShader: `attribute vec4 aP,aD;varying vec2 vUv;varying vec4 vD;void main(){vec4 v=viewMatrix*vec4(aP.xyz,1.);float a=aD.z;v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aP.w;vUv=vec2((position.x*.5+.5+aD.x)/4.,position.y*.5+.5);vD=aD;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform sampler2D map;varying vec2 vUv;varying vec4 vD;void main(){float a=texture2D(map,vUv).a*vD.y;vec3 c=vD.x<.5?vec3(1.6,1.1,.45):vD.x>2.5?vec3(1.5,.16,.34):vD.w<.34?vec3(1.5,.95,.25):vD.w<.67?vec3(1.5,.45,.6):vec3(1.35,1.3,1.1);gl_FragColor=vec4(c,a);}` }), 8);

  /* the swing */
  const rope = new THREE.MeshStandardMaterial({ color: 0xc9a468, roughness: .9 }), wood = new THREE.MeshStandardMaterial({ color: 0x7a4a28, roughness: .7 }), s = new THREE.Group(), top = W.arm; s.position.copy(top); s.rotation.order = 'YXZ'; s.rotation.y = Math.PI - .25; scene.add(s); const len = top.y - height(top.x, top.z) - .62;
  for (const k of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, len, 7), rope); r.position.set(k * .385, -len / 2, .10); s.add(r); } const seat = new THREE.Mesh(new THREE.BoxGeometry(.90, .035, .30), wood); seat.position.set(0, -len, .08); s.add(seat);
  { const n = 120, m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: .8 }), n), X = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const k = i % 2 ? 1 : -1, u = (i >> 1) / (n / 2), a = u * 40; X.compose(V(k * .385 + Math.cos(a) * .022, -len * (.04 + .90 * u), .10 + Math.sin(a) * .022), new THREE.Quaternion(), V(.040, .030, .040)); m.setMatrixAt(i, X); m.setColorAt(i, c.set((i >> 1) % 6 === 0 ? 0xfff3dc : (i >> 1) % 2 ? 0xff9a1c : 0xffb52e)); } m.frustumCulled = false; s.add(m); }
  toys.swing = { g: s, len, a: 0, v: 0, seat };
}

/* ---- What happens ---- */
function pick(i) {
  toys.glow.taken[i] = t; picked++; me.reach = .7; me.joy = 1.6; pluck(picked + 1); pluck(picked + 3, .10, .10); tell(); const k = toys.kinds[i]; bag.add(k); if (bag.room()) offer = { label: `Wear the ${NAMES[k].toLowerCase()}`, act: () => bag.wear(k), till: t + 7 };
  if (picked === NEED / 2) say(WORDS.half, 3); if (picked === NEED) { for (let k = 0; k < 8; k++) pluck(k + 2, .13, .25 + k * .11); setTimeout(bloomSky, 900); }
}
function bloomSky() { say(WORDS.portrait, 3.2, true); setTimeout(() => setHour(2, true), 2600); }   // the last flower opens the night garden
/* the little moments */
const BLOOMS = [4, 3, 5, 1, 0, 6, 7, 2], WEAR = [...[-74, 74, -48, 48, -23, 23, 0].map(a => { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); return [s * .146, .150 + c * .176, .078 - .038 * Math.abs(s), s, c * .75, .95]; }), [-.150, .108, -.012, -1, 0, .45], [.150, .108, -.012, 1, 0, .45]];   // place and direction of each flower: by the ears, then over the crown
const puff = (kind, x, y, z, o = {}) => { const F = toys.fx, p = F.list[F.at = (F.at + 1) % F.n]; Object.assign(p, { kind, x, y, z, vx: rnd(-.12, .12), vy: rnd(.22, .42), vz: rnd(-.12, .12), life: 1, len: 2.2, size: .07, spin: rnd(-.3, .3), k: rnd() }, o); };
const show = (yaw, dist, pitch, sec) => { cam.show = { yaw, dist, pitch, till: t + sec }; };
function smell() { if (me.smell || me.air) return; if (me.mode !== 'walk') leave(); me.dance = false; toys.next = ((toys.next ?? -1) + 1) % BLOOMS.length; me.smell = { at: t, keep: !me.auto, tuck: !me.auto && bag.room() }; const f = toys.hold = toys.bloom(BLOOMS[toys.next]); f.visible = false; f.scale.setScalar(.050); scene.add(f); show(me.yaw + .55, 2.15, .06, 6.2); }
function keep() {                                                    // the flower goes to her hair, or into the basket, or back to the field
  const f = toys.hold, q = me.smell; toys.hold = null; me.smell = null; scene.remove(f); if (!q.keep) return; bag.have[f.kind]++; if (!bag.wear(f.kind)) bag.update(); pluck(6, .12); pluck(9, .10, .1); }
function dress(S) {                                                   // put on exactly what the basket says
  if (!B) return; toys.worn.forEach(f => G.bones.head.remove(f)); toys.worn = S.on.map((k, i) => { const f = toys.bloom(k), [x, y, z, nx, ny, nz] = WEAR[i]; f.stem.forEach(m => { m.visible = false; }); f.position.set(x, y, z); f.quaternion.setFromUnitVectors(V(0, 1, 0), V(nx, ny, nz).normalize()); f.rotateY(i * 1.3); f.scale.setScalar(i < 2 || i > 6 ? .054 : .048); G.bones.head.add(f); return f; }); B.wear(S.onFeathers); }
const bag = makeBasket({ panel: $('basket'), button: $('bag'), sheet: AT + FL, feather: AT + 'feather.webp', changed: dress, opened(on) {
  if (!on) { if (cam.show) cam.show.till = t; me.touched = t; return true; } if (!playing || dip || (N.on && N.t < SHOW.gather)) return false; if (N.on) N.free = true; shutOthers('bag'); if (me.mode !== 'walk') leave(); done(); me.dance = me.sing = false; me.auto = null; offer = null; show(me.yaw + .35, 1.62, .04, 1e6); $('say').classList.remove('on'); return true; } });
function sing() { if (!me.auto) done(); me.sing = !me.sing; if (me.sing) me.dance = false; if (me.sing) { me.auto = null; me.pet = 0; if (me.mode === 'walk') show(me.yaw - .45, 2.7, .05, 9); if (song.muted) sound(true); } else if (cam.show) cam.show.till = t; }
function greet() { me.wave = 2.2; me.joy = 2.6; pluck(5, .12); pluck(8, .10, .12); G.bones.head.getWorldPosition(v1); for (let i = 0; i < 7; i++) puff(3, v1.x + rnd(-.25, .25), v1.y + rnd(.1, .35), v1.z + rnd(-.25, .25), { size: rnd(.035, .07), len: rnd(1.4, 2.4) }); }
let voices = null; const own = k => { const i = song.info; if (!i) return null; const x = Math.max(0, song.currentTime * i.fps), n = x | 0, a = i[k]; return lerp(a[n] || 0, a[n + 1] || 0, x - n) / 255; }, voice = () => { if (song.own) { const q = own('sung'); if (q !== null && !song.paused) return q; return .4 + .4 * Math.sin(t * 9) * Math.sin(t * 2.3); } if (!voices || song.paused) return playing ? .5 + .5 * Math.sin(t * 9) * Math.sin(t * 2.3) : 0; const x = song.currentTime * voices.fps, i = Math.floor(x), a = voices.v; return lerp(a[i] || 0, a[i + 1] || 0, x - i) / 255; };
function setHour(h, again) { if (dip || (h === hourTo && !again)) return; dip = { t: 0, h }; $('hour').textContent = h > 1 ? 'Evening' : 'Night'; }
function turn() {                                                     // in the dark moment between: evening becomes the night garden, or the other way
  hour = hourTo = dip.h; shutOthers(); if (me.mode !== 'walk') leave(); me.pet = 0; me.hop = 0; W.hour(hour); W.mirror(renderer); done(); me.dance = me.sing = false; me.lift = 0; me.auto = null; me.touched = t; cam.show = null; cam.k = cam.film = 0; $('say').classList.remove('on'); clearTimeout(sayT); told = 0; const bed = U.uBed.value;
  if (hour > 1) { const [x, z, yaw] = N.plant(me.p.x, me.p.z, cam.yaw, W.solids, camera.aspect < 1); me.p.set(x, height(x, z), z); me.v.set(0, 0, 0); me.yaw = yaw + Math.PI; bed.set(x, z, 1); N.begin(0); cam.yaw = yaw; cam.pitch = .13; cam.ready = false; B.place(stage()); PUP.reset(x - Math.cos(me.yaw) * 1.05, z + Math.sin(me.yaw) * 1.05, me.yaw); try { song.currentTime = 0; } catch {} if (playing) song.play().catch(() => {}); }
  else { N.end(); bed.z = 0; U.uMoon.value.set(.55, .52, -.65).normalize(); }
}
const stage = () => N.on ? { x: U.uBed.value.x, z: U.uBed.value.y, yaw: N.yaw, wide: 1, still: !me.dance } : me.dance && me.mode === 'walk' ? { x: me.p.x, z: me.p.z, yaw: cam.dy } : null;
let told = 0; const beatNow = () => { if (!beats || song.paused) return 0; if (song.own) return own('env') ?? .3 + .3 * Math.sin(t * 12); return (beats.env[Math.floor(song.currentTime * beats.rate) % beats.env.length] || 0) / 255; };
function light() {                                                    // she lifts a lantern and lets it go
  if (me.lift > 0 || me.smell) return; me.lift = 2.6; me.joy = 3; me.dance = false; const l = { x: 0, y: 0, z: 0, s: .15, age: 0, held: 1, k: rnd(0, 60) }; toys.lamps.list.unshift(l); if (toys.lamps.list.length > 40) toys.lamps.list.length = 40; pluck(4, .12, .9); pluck(7, .12, 1.15); pluck(9, .12, 1.4);
  if (++bag.lit === 3 && !toys.lamps.sky) { toys.lamps.sky = t + 4; setTimeout(() => say(WORDS.many, 4, true), 5200); }
}
function sit() { stand(); cam.show = null; swing = { since: t }; me.mode = 'swing'; me.dance = false; toys.swing.v += .5; cam.ty = null; cam.yaw = toys.swing.g.rotation.y + .75; cam.pitch = .08; $('jump').lastChild.textContent = 'Push'; say(WORDS.swing, 3.5); }
/* the cycle, the bench and the puppy */
const label = x => { const e = $('jump').lastChild; if (e.textContent !== x) e.textContent = x; $('jump').classList.toggle('rings', x === 'Bell'); }, stand = () => { done(); me.dance = me.sing = false; me.pet = 0; offer = null; cam.show = null; };
function ride() { stand(); me.mode = 'ride'; me.hop = 1; me.from = G.who.position.clone(); BK.v = 0; me.yaw = BK.yaw; label('Bell'); ring(); if (!me.rode) { me.rode = 1; say(WORDS.ride, 4.5); setTimeout(() => { if (me.mode === 'ride') say(WORDS.road, 4); }, 9000); } }
function rest() { stand(); me.mode = 'bench'; me.hop = 1; me.from = G.who.position.clone(); cam.yaw = W.bench.rotation.y + Math.PI - .5; cam.pitch = .10; label(DO.jump); }
function pet() { if (me.air) return; if (me.mode !== 'walk') leave(); stand(); me.pet = t + 5; const d = PUP.p; me.yaw = Math.atan2(d.x - me.p.x, d.z - me.p.z); PUP.say('pet', { quiet: true }); cam.show = { yaw: me.yaw + (camera.aspect < 1 ? .8 : 1.05), dist: camera.aspect < 1 ? 2.7 : 2.25, pitch: .12, y: -.55, till: t + 5 }; }
function bring() { const a = me.yaw - .9; let x = me.p.x + Math.sin(a) * 1.9, z = me.p.z + Math.cos(a) * 1.9; const p = { x, z }; bounds(p, [me.p.x, me.p.z]); BK.p.set(p.x, 0, p.z); BK.yaw = me.yaw + .35; BK.v = 0; ring(); for (let i = 0; i < 9; i++) puff(0, p.x + rnd(-.6, .6), height(p.x, p.z) + rnd(.2, 1), p.z + rnd(-.5, .5), { size: rnd(.03, .06) }); }
function ring() { BK.ring = 1; if (!AC || song.muted) return; for (const [when, k] of [[0, 1], [.13, .8], [.26, .9]]) for (const [f, g, d] of [[2093, .10, .9], [3322, .06, .6], [5480, .035, .35]]) { const o = AC.createOscillator(), a = AC.createGain(), at = AC.currentTime + when; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g * k, at + .003); a.gain.exponentialRampToValueAtTime(.0003, at + d); o.connect(a).connect(AC.destination); o.start(at); o.stop(at + d + .02); } }
let hush_ = null; const noise = () => { if (!AC) return null; if (!hush_) { hush_ = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = hush_.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .96 + w * .04; d[i] = w * .35 + b * 2.2; } } return hush_; };
let fallG = null; function water() { if (!AC || !W.fallAt) return; const d = Math.hypot(me.p.x - W.fallAt[0], me.p.z - W.fallAt[2]); if (!fallG) { if (d > 110) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(); fallG = AC.createGain(); fallG.gain.value = 0; s.buffer = noise(); s.loop = true; f.type = 'lowpass'; f.frequency.value = 1500; s.connect(f).connect(fallG).connect(AC.destination); s.start(); } fallG.gain.setTargetAtTime(song.muted ? 0 : .34 * Math.pow(clamp(1 - d / 110, 0, 1), 2.2), AC.currentTime, .3); }
const sheet = () => bag.open || PUP?.open || tunes?.open, shutOthers = k => { if (k !== 'bag') bag.toggle(false); if (k !== 'pup') PUP?.toggle(false); if (k !== 'songs') tunes?.toggle(false); };
function leave() { if (me.mode === 'ride' || me.mode === 'bench') { const r = me.mode === 'ride', o = r ? BK : W.bench, a = r ? BK.yaw : o.rotation.y, p = r ? BK.p : o.position, was = [p.x, p.z]; me.from = G.who.position.clone(); me.mode = 'walk'; me.hop = 1; if (r) { me.p.set(p.x + Math.cos(a) * .72, 0, p.z - Math.sin(a) * .72); BK.v = 0; BK.roll = BK.steer = 0; bounds(me.p, was); } else me.p.set(p.x + Math.sin(a) * .85, 0, p.z + Math.cos(a) * .85); me.p.y = height(me.p.x, me.p.z); me.yaw = a; me.v.set(0, 0, 0); me.vy = 0; label(DO.jump); return; } const s = toys.swing; swing = null; me.mode = 'walk'; const f = s.g.rotation.y; me.p.set(s.g.position.x + Math.sin(f) * .9, 0, s.g.position.z + Math.cos(f) * .9); me.p.y = height(me.p.x, me.p.z); me.yaw = f; me.vy = 0; $('jump').lastChild.textContent = DO.jump; }
function jump() { if (me.mode === 'ride') { ring(); return; } if (me.mode === 'bench') leave(); if (me.pet) me.pet = 0; done(); if (me.dance) me.dance = false; if (me.mode === 'swing') { const s = toys.swing; s.v += (s.v >= 0 ? 1 : -1) * .42; me.joy = 2; pluck(3 + Math.floor(rnd(0, 4)), .07); return; } if (!me.air && !me.smell) { me.vy = 4.3; me.air = true; me.dance = false; } }
const done = () => { if (me.smell) keep(); }, dance = () => { if (me.mode !== 'walk') leave(); me.pet = 0; done(); me.dance = !me.dance; if (me.dance) { me.sing = false; cam.show = null; if (N.on && Math.hypot(me.p.x - U.uBed.value.x, me.p.z - U.uBed.value.y) < 9) { N.free = true; me.yaw = N.yaw; } cam.dy = me.yaw; cam.from2 = t; cam.shot = -1; cam.free = false; cam.yaw = me.yaw + .1; cam.pitch = .10; cam.held = t; toys.ring.place(); if (song.muted) sound(true); } };
function nearby() {                                                   // up to two things she can do right here
  const s = toys.swing, d = (x, z) => Math.hypot(me.p.x - x, me.p.z - z), L = []; if (offer && t > offer.till) offer = null; const slow = Math.hypot(me.v.x, me.v.z) < .5, dogNear = PUP.where === 'ground' && d(PUP.p.x, PUP.p.z) < 2.2, nm = PUP.called(), free = !me.dance && !me.sing && !me.smell && !me.pet;
  if (me.mode === 'swing') L.push(['Get down', leave]); else if (me.mode === 'bench') L.push(['Stand up', leave]);
  else if (me.mode === 'ride') { if (BK.v < 2.6) L.push(['Get off', leave]); if (PUP.where === 'basket') { if (BK.v < 2.6) L.push([`Put ${nm} down`, () => PUP.hopDown()]); } else if (BK.v < 1.6 && dogNear) L.push([`Carry ${nm}`, () => PUP.hopUp()]); }
  else if (!me.air) {
    if (offer) L.push([offer.label, () => { const o = offer; offer = null; if (o.act()) { me.joy = 1.6; pluck(6, .12); pluck(9, .10, .1); show(me.yaw + (o.side ?? .4), 2.1, .05, 2.8); } }]);
    if (d(s.g.position.x, s.g.position.z) < 2.6) L.push(['Sit on the swing', sit]); if (d(BK.p.x, BK.p.z) < 1.9) L.push(['Ride the cycle', ride]); if (d(W.bench.position.x, W.bench.position.z) < 1.9) L.push(['Sit on the bench', rest]);
    if (dogNear && slow && free && !PUP.name) L.push(['Name the puppy', () => PUP.toggle(true)]); if (hour > .8 && me.lift <= 0 && !me.pet && (N.free || N.t > SHOW.free)) L.push(['Light a lantern', light]); if (dogNear && slow && free && PUP.name && (!N.on || N.free)) L.push([`Pet ${nm}`, pet]);
  }
  const box = $('near'); nearAct = L.slice(0, 2); [...box.children].forEach((b, i) => { const k = nearAct[i]?.[0] || ''; if (b.textContent !== k) b.textContent = k; b.hidden = !k; }); box.hidden = !nearAct.length || !playing || !!sheet();
}
let nearAct = []; [...$('near').children].forEach((b, i) => { b.onclick = () => { woke(); const a = nearAct[i]; if (a) { a[1](); nearby(); } }; });

/* ---- Hands: left thumb walks, right thumb looks; or the keyboard and mouse ---- */
const keys = {}, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, look = { id: null, x: 0, y: 0 }; const view = $('view');
const base = $('stick'), knob = base.firstElementChild, woke = () => { me.touched = t; me.auto = null; };
view.addEventListener('pointerdown', e => {
  if (!playing) return; woke(); try { view.setPointerCapture(e.pointerId); } catch {}
  const b = base.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, on = Math.hypot(e.clientX - bx, e.clientY - by) < 84;
  if (stick.id === null && (on || (e.pointerType !== 'mouse' && e.clientX < innerWidth * .46 && e.clientY > innerHeight * .35))) { Object.assign(stick, { id: e.pointerId, x: on ? bx : e.clientX, y: on ? by : e.clientY, from: t, far: 0 }); base.style.left = stick.x + 'px'; base.style.top = stick.y + 'px'; base.classList.add('on'); push(e); }
  else if (look.id === null) { Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, from: t }); petalsAt(e, 1.15); }
});
function push(e) { let x = e.clientX - stick.x, y = e.clientY - stick.y; const l = Math.hypot(x, y), m = 46; stick.far = Math.max(stick.far, l); if (l > m) { x *= m / l; y *= m / l; } stick.dx = x / m; stick.dy = y / m; knob.style.transform = `translate(${x}px,${y}px)`; base.classList.toggle('run', l > m * .9); }
view.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { push(e); woke(); }
  else if (e.pointerId === look.id && sheet() && cam.show) { cam.show.yaw -= (e.clientX - look.x) * .008; look.far += 9; look.x = e.clientX; look.y = e.clientY; }
  else if (e.pointerId === look.id) { const k = e.pointerType === 'mouse' ? .0042 : .0062; look.far += Math.abs(e.clientX - look.x) + Math.abs(e.clientY - look.y); if (look.far > 8 && me.dance) cam.free = true; if (look.far > 8 && N.t > SHOW.end) N.free = true; if (look.far > 8 && cam.show) { cam.yaw = cam.now; cam.show = null; cam.k = 0; } cam.yaw -= (e.clientX - look.x) * k; cam.pitch = clamp(cam.pitch + (e.clientY - look.y) * k * .8, -.62, 1.15); look.x = e.clientX; look.y = e.clientY; cam.held = t; cam.tp = null; woke(); petalsAt(e, .5); }
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let touchT = 0; function petalsAt(e, k) { if (!N.on || (k < 1 && t - touchT < .13)) return; touchT = t; ray.setFromCamera(ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); N.touch(ray.ray, k); }
const onHer = e => { G.bones.head.getWorldPosition(v1).project(camera); G.bones.hips.getWorldPosition(v2).project(camera); const X = v => (v.x * .5 + .5) * innerWidth, Y = v => (.5 - v.y * .5) * innerHeight, h = Math.abs(Y(v2) - Y(v1)); return v1.z < 1 && Math.abs(e.clientX - X(v1)) < Math.max(34, h * .6) && e.clientY > Y(v1) - Math.max(30, h * .7) && e.clientY < Y(v2) + h; };
for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, e => {
  const h = e.pointerId === stick.id ? stick : e.pointerId === look.id ? look : null; if (!h) return; if (k === 'pointerup' && h.far < 8 && t - h.from < .4 && onHer(e)) greet(); h.id = null;
  if (h === stick) { stick.dx = stick.dy = 0; base.classList.remove('on', 'run'); base.style.left = base.style.top = knob.style.transform = ''; }
});
view.addEventListener('wheel', e => { cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0011), 2.1, 9); e.preventDefault(); }, { passive: false }); view.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!playing || e.metaKey || e.ctrlKey) return; if (e.target.matches?.('input')) { if (e.key === 'Escape') shutOthers(); return; } woke(); const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (e.repeat) return; keys[k] = 1; if (k === ' ') jump(); if (k === 'e' || k === 'c') { const b = $('near').children[k === 'c' ? 1 : 0]; $('near').hidden || b.hidden || b.click(); } if (k === 't') PUP.toggle(!PUP.open); if (k === 'm') tunes.toggle(!tunes.open); if (k === 'q') dance(); if (k === 'f') smell(); if (k === 'r') sing(); if (k === 'b') bag.toggle(!bag.open); if (k === 'escape') shutOthers(); });
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
for (const [b, f] of [['jump', jump], ['dance', dance], ['sing', sing], ['smell', smell]]) $(b).onclick = () => { woke(); f(); }; for (const b of ['jump', 'dance', 'sing', 'smell', 'hour', 'sound']) $(b).addEventListener('pointerup', () => $(b).blur());
$('hour').onclick = () => woke() || setHour(hourTo > 1 ? 0 : 2);

/* ---- Where she can go: the field, the valley and the shore ---- */
function bounds(p, was) {
  const [a, b] = SPOT.lake, k = clamp((p.x * a + p.z * b) / (a * a + b * b), 0, 1), q = Math.hypot(p.x - a * k, p.z - b * k), m = 88; if (q > m) { p.x = a * k + (p.x - a * k) * m / q; p.z = b * k + (p.z - b * k) * m / q; }
  const dx = p.x - a, dz = p.z - b, l = Math.hypot(dx, dz), r = SPOT.lakeR + 1.9; if (l < r) { p.x = a + dx / l * r; p.z = b + dz / l * r; }
  const s = Math.hypot(p.x - was[0], p.z - was[1]); if (s > 1e-4 && height(p.x, p.z) - height(...was) > s * 1.05) { p.x = was[0]; p.z = was[1]; }
}

/* ---- Every moment ---- */
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), q1 = new THREE.Quaternion(), UP = V(0, 1, 0), BEAT = 3.011; let noteAt = 0;
function wander(dt) {                                                 // left alone, she enjoys the field by herself
  let A = me.auto; if (!A) { A = me.auto = { n: 0 }; if (me.sing) sing(); if (me.dance) me.dance = false; }
  if (A.wait > t || me.smell || me.lift > 0) return null; if (A.doing) { if (A.doing === 'dance') me.dance = false; if (A.doing === 'sing' && me.sing) sing(); A.doing = null; A.goal = null; if (cam.show) cam.show.till = t; }
  if (!A.goal) { for (let i = 0; i < 24; i++) { const a = me.yaw + rnd(-1.5, 1.5) * (1 + i / 12), r = rnd(4, 9), x = me.p.x + Math.sin(a) * r, z = me.p.z + Math.cos(a) * r; if (far(x, z) < 52 && Math.hypot(x - SPOT.lake[0], z - SPOT.lake[1]) > SPOT.lakeR + 4 && Math.hypot(x - SPOT.pond[0], z - SPOT.pond[1]) > SPOT.pondR + 2 && Math.hypot(x - SPOT.tree[0], z - SPOT.tree[1]) > 3 && toys.glow.at.every(([gx, gz], j) => toys.glow.taken[j] || Math.hypot(x - gx, z - gz) > 2)) { A.goal = [x, z]; break; } } A.till = t + 9; A.fast = A.n % 3 === 1; if (!A.goal) A.goal = [me.p.x, me.p.z]; }
  const dx = A.goal[0] - me.p.x, dz = A.goal[1] - me.p.z, d = Math.hypot(dx, dz); if (d < .7 || t > A.till) { const k = ['smell', 'sing', 'smell', 'dance'][A.n++ % 4]; A.doing = k; A.wait = t + { smell: 7.4, sing: 11, dance: 26 }[k]; if (k === 'smell') smell(); else if (k === 'sing') { sing(); me.auto = A; } else dance(); return null; }
  return { go: A.fast ? 1.01 : .62, yaw: Math.atan2(dx, dz) };
}
/* her ankle bells ring when a foot comes down */
const foot = { L: [0, 0, 0], R: [0, 0, 0] };
function bells() { for (const n of ['L', 'R']) { G.bones['foot' + n].getWorldPosition(v1); const y = v1.y - me.p.y, f = foot[n], d = y - f[0]; if (f[1] < -.006 && d > -.002 && t - f[2] > .16) { f[2] = t; jingle(Math.min(1, -f[1] * 30)); } f[1] = d; f[0] = y; } }
let hiss = null; function jingle(k) { if (!AC || song.muted) return; if (!hiss) { hiss = AC.createBuffer(1, AC.sampleRate * .3, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / AC.sampleRate * 26) * (.5 + .5 * Math.sin(i / AC.sampleRate * 6.283 * 38)); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss; s.playbackRate.value = rnd(.94, 1.08); f.type = 'bandpass'; f.frequency.value = 7200; f.Q.value = 1.6; g.gain.value = .10 + .12 * k; s.connect(f).connect(g).connect(AC.destination); s.start(); }
/* the dance is filmed: each shot lasts eight beats of the song */
const SHOTS = [                                                       // angle from her front, distance, height, what it looks at; from -> to
  { a: [-.30, .12], d: [5.0, 3.9], h: [1.55, 1.15], y: .92 }, { a: [.55, -.15], d: [2.9, 2.6], h: [1.20, 1.25], y: 1.06 }, { a: [.34, .10], d: [1.50, 1.32], h: [1.44, 1.42], face: 1 }, { a: [-.75, -.40], d: [3.3, 2.9], h: [.62, .78], y: 1.02 },
  { sun: 1, a: [-.25, .25], d: [3.9, 3.5], h: [.95, 1.0], y: .98 }, { a: [.2, 1.0], d: [4.4, 3.4], h: [3.1, 1.9], y: .85 }, { a: [-.15, -.50], d: [1.75, 1.55], h: [1.36, 1.32], face: 1 }, { a: [1.3, .35], d: [3.4, 3.0], h: [1.0, 1.1], y: .98 } ];
const BAR = 60 / 115 * 8;
function film(dt, tall) {
  const on = me.dance && me.mode === 'walk' && !cam.free; cam.film = clamp(cam.film + (on ? dt / 1.1 : -dt / .7), 0, 1); document.body.classList.toggle('film', on); if (cam.film <= 0) return; const u0 = t - cam.from2, n = Math.floor(u0 / BAR); if (on) { cam.shot = n % SHOTS.length; cam.u = u0 / BAR - n; }
  const S = SHOTS[Math.max(0, cam.shot)], e = cam.u, nt = N.on && !S.face, up = nt ? .33 * lerp(S.d[0], S.d[1], e) : 0, a = (S.sun && !N.on ? 0 : cam.dy) + lerp(S.a[0], S.a[1], e), d = lerp(S.d[0], S.d[1], e) * (tall ? (S.face ? 1.12 : nt ? 1.12 : 1.30) : 1) * (nt ? 1.62 : 1), hd = G.bones.head.getWorldPosition(v4); if (!cam.f || cam.fs !== cam.shot) { cam.f = hd.clone(); cam.fs = cam.shot; } cam.f.lerp(hd, 1 - Math.exp(-dt * 5));
  v1.set(me.p.x, me.p.y + (S.y || 0) + up, me.p.z); if (S.face) v1.copy(cam.f).setY(cam.f.y + .07); else { v1.x = lerp(v1.x, cam.f.x, .4); v1.z = lerp(v1.z, cam.f.z, .4); } if (tall && !S.face) v1.y -= .10; v2.set(v1.x + Math.sin(a) * d, me.p.y + lerp(S.h[0], S.h[1], e), v1.z + Math.cos(a) * d); const g = height(v2.x, v2.z) + .55; if (v2.y < g) v2.y = g;
  const k = smooth(0, 1, cam.film); q1.copy(camera.quaternion); camera.position.lerp(v2, k); v3.copy(camera.position); camera.position.copy(v2); camera.lookAt(v1); camera.quaternion.slerp(q1, 1 - k); camera.position.copy(v3);
}
let show_ = 0; function opening(dt, tall) {                           // the night garden's own camera, until she walks or it is over
  const on = N.on && !N.free && N.t < SHOW.free; show_ = on ? 1 : Math.max(0, show_ - dt / 1.6); document.body.classList.toggle('show', on); document.body.classList.toggle('hush', on && N.t < SHOW.gather); document.body.classList.toggle('night', N.on); document.body.classList.toggle('bagged', !!sheet()); if (show_ <= 0 || !N.on) return;
  N.film(v2, v1, tall, camera.fov, camera.aspect); const k = smooth(0, 1, show_); q1.copy(camera.quaternion); v3.copy(camera.position).lerp(v2, k); camera.position.copy(v2); camera.lookAt(v1); camera.quaternion.slerp(q1, 1 - k); camera.position.copy(v3);
}
function feather(i) { me.reach = .7; me.joy = 2; pluck(7, .12); pluck(10, .09, .12); bag.addFeather(); if (bag.feathers === 1) say('A peacock left you a feather.', 4); if (bag.roomFeather()) offer = { label: 'Wear the feather', act: () => bag.wearFeather(), side: 2.6, till: t + 7 }; return true; }
function moments(dt, sm, vo) {
  G.who.updateMatrixWorld(true); const F = toys.fx, H = G.bones.head;
  if (me.smell && toys.hold) {                                        // from the grass, to her nose, to her hair
    const f = toys.hold; if (sm >= (me.smell.tuck ? 1 : .71)) { keep(); me.joy = 1.5; }
    else { G.bones.handR.getWorldPosition(v1); v1.y += .085; v2.set(0, 1, 0).addScaledVector(v3.set(Math.sin(me.yaw), 0, Math.cos(me.yaw)), .25); const n = smooth(.22, .36, sm) * (1 - smooth(.70, .78, sm)), k = smooth(.72, .84, sm), w = WEAR[Math.min(bag.on.length, WEAR.length - 1)];
      H.localToWorld(v3.set(.004, .048, .196)); v1.lerp(v3, n); H.getWorldQuaternion(q1); v2.lerp(v4.set(0, .92, .38).applyQuaternion(q1), n); H.localToWorld(v3.set(w[0], w[1], w[2])); if (k > 0) { v1.lerp(v3, k); v2.lerp(v4.set(w[3], w[4], w[5]).normalize().applyQuaternion(q1), k); }
      f.position.copy(v1); f.quaternion.setFromUnitVectors(UP, v2.normalize()); f.visible = sm > .13; f.scale.setScalar(.050 * smooth(.13, .19, sm) * (1 - .14 * k)); f.stem.forEach(m => { m.visible = k < .4; });
      if (sm > .36 && sm < .68 && Math.random() < dt * 11) { H.localToWorld(v3.set(rnd(-.12, .02), .045, .22)); puff(0, v3.x, v3.y, v3.z, { vx: rnd(-.08, .08), vy: rnd(.06, .22), size: rnd(.014, .032), len: rnd(1.2, 2) }); } if (f.said !== 1 && sm > .15) { f.said = 1; pluck(4, .10); } if (f.said !== 2 && sm > .40) { f.said = 2; pluck(7, .06); pluck(9, .05, .2); } }
  }
  if (me.sing && t > noteAt && vo > .22) { noteAt = t + rnd(.24, .5); const a = me.yaw + rnd(-.7, .7); H.localToWorld(v3.set(0, .05, .17)); puff(1 + (Math.random() < .5 ? 0 : 1), v3.x, v3.y, v3.z, { vx: Math.sin(a) * .34 + rnd(-.1, .1), vz: Math.cos(a) * .34 + rnd(-.1, .1), vy: rnd(.20, .40), size: rnd(.055, .085), len: rnd(2, 3.2) }); }
  F.list.forEach((p, i) => { if (p.life <= 0) { F.P.setW(i, 0); return; } p.life -= dt / p.len; const a = 1 - p.life; p.x += (p.vx + .12 * Math.sin(t * 3 + p.k * 9)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; F.P.setXYZW(i, p.x, p.y, p.z, p.size * smooth(0, .12, a) * (1 + a * .5)); F.D.setXYZW(i, p.kind, smooth(1, .55, a), p.spin + .22 * Math.sin(t * 2.2 + p.k * 20), p.k); }); F.P.needsUpdate = F.D.needsUpdate = true;
  if (playing) song.volume += ((me.sing || me.dance ? 1 : .62) * (PUP.talking ? .4 : 1) - song.volume) * Math.min(1, dt * 1.5);
  for (const [b, on] of [['dance', me.dance], ['sing', me.sing], ['smell', !!me.smell]]) if ($(b).classList.contains('on') !== on) { $(b).classList.toggle('on', on); $(b).setAttribute('aria-pressed', on); }
}
function step(dt) {
  t += dt; U.uT.value = t;
  if (dip) { dip.t += dt; if (dip.t > .5 && !dip.done) { dip.done = true; turn(); } dark = dip.t < .5 ? smooth(0, .45, dip.t) : 1 - smooth(.6, 1.5, dip.t); if (dip.t > 1.5) dip = null; }
  W.hour(hour); if (N.on) { W.fill.intensity = 3.5; W.fill.color.setRGB(1, .90, .86); }
  if (N.on) {                                                         // the show keeps step with the song
    N.t += dt; if (!song.paused && N.t < 200) { const d = song.currentTime - N.t; if (Math.abs(d) < 3) N.t += clamp(d * .12, -dt * .9, .2); }
    if (told < STORY.length && N.t > STORY[told][0]) { const q = STORY[told++]; if (N.t < q[0] + 1) say(q[2], q[1], told > 2); } if (!saidNight && N.t > SHOW.free + 1.5) { saidNight = true; say(WORDS.night, 6); }
  }
  /* walking */
  let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.dx, iz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + stick.dy, il = Math.min(1, Math.hypot(ix, iz)); if (il < .12) il = 0; if (N.on && il) { if (N.t < SHOW.gather) il = 0; else N.free = true; } const run = keys.shift || (stick.id !== null && il > .86);
  if (me.mode === 'swing' && il > .5 && t - swing.since > .8) leave(); if (me.mode === 'bench' && il > .5 && me.hop <= 0) leave(); if (me.pet && (il > .3 || t > me.pet)) me.pet = 0; me.hop = Math.max(0, (me.hop || 0) - dt / .5); if (il) me.touched = t; let auto = 0, aim = 0;
  if (sheet()) { me.touched = t; if (il) shutOthers(); } if (playing && !il && !me.pet && me.mode === 'walk' && t - me.touched > 13 && (me.auto || (!me.dance && !me.sing)) && look.id === null && (!N.on || N.t > 62)) { const w = wander(dt); if (w) { auto = w.go; aim = w.yaw; il = auto; } } const sm = me.smell ? (t - me.smell.at) / 6.2 : 0; if (me.smell) { if (il && sm > .30 && !auto) keep(); else il = 0; } if (me.lift > .6 || me.wave > .5 && auto) il = 0; if (il && me.dance) me.dance = false;
  const want = il ? (run || auto > 1 ? 3.1 : .70 + .85 * il) : 0; let sp = Math.hypot(me.v.x, me.v.z);
  if (me.mode === 'walk') {
    if (il) { const a = auto ? aim : Math.atan2(ix, iz) + (cam.now ?? cam.yaw), d = Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)), r = d * (1 - Math.exp(-dt * (auto ? 3 : 9))); me.yaw += r; me.turn = lerp(me.turn, r / Math.max(dt, .001), .2); } else me.turn *= .85;
    sp += (want - sp) * (1 - Math.exp(-dt * (want > sp ? 6 : 9))); me.v.set(Math.sin(me.yaw) * sp, 0, Math.cos(me.yaw) * sp); const was = [me.p.x, me.p.z]; me.p.addScaledVector(me.v, dt);
    for (const [x, z, r] of W.solids) { const dx = me.p.x - x, dz = me.p.z - z, l = Math.hypot(dx, dz), m = r + .30; if (l < m) { me.p.x = x + dx / l * m; me.p.z = z + dz / l * m; } }
    { const dx = me.p.x - SPOT.pond[0], dz = me.p.z - SPOT.pond[1], l = Math.hypot(dx, dz), m = SPOT.pondR + .35; if (l < m) { me.p.x = SPOT.pond[0] + dx / l * m; me.p.z = SPOT.pond[1] + dz / l * m; } bounds(me.p, was); }
    const g = height(me.p.x, me.p.z); if (me.air) { me.vy -= 10.5 * dt; me.p.y += me.vy * dt; if (me.p.y <= g) { me.p.y = g; me.air = false; me.vy = 0; } } else me.p.y = g;
  } else sp = 0;
  /* riding: the cycle leans into its turns and rolls on when she stops pushing */
  let push_ = false; if (me.mode === 'ride') {
    const b = BK, a = il ? Math.atan2(ix, iz) + (cam.now ?? cam.yaw) : b.yaw, d = Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)), back = Math.abs(d) > 2.3, top = Math.abs(offRoad(b.p.x, b.p.z)) < 3 ? 7.2 : 5.4, want_ = !il ? 0 : back ? 1.3 : run ? top : 1.4 + 2.4 * il; push_ = il > 0 && b.v < want_ + .3; const slope = (height(b.p.x + Math.sin(b.yaw), b.p.z + Math.cos(b.yaw)) - height(b.p.x, b.p.z)); b.v += (want_ - b.v) * (1 - Math.exp(-dt * (want_ > b.v ? 1.5 : il ? 2.2 : 1.1))); b.v = clamp(b.v - slope * dt * 1.6, 0, 8.5); if (!il && b.v < .12) b.v = 0;
    const w = il ? clamp(d * 2.1, -1, 1) * lerp(1.7, 1.05, clamp(b.v / 7, 0, 1)) * clamp(b.v / .8, 0, 1) : 0; me.rate = lerp(me.rate || 0, w, 1 - Math.exp(-dt * 6)); b.yaw += me.rate * dt; b.roll = lerp(b.roll, clamp(-me.rate * b.v * .062, -.38, .38), 1 - Math.exp(-dt * 5)); b.steer = lerp(b.steer, clamp(me.rate / Math.max(b.v, .9) * .95, -.6, .6), 1 - Math.exp(-dt * 7));
    const was = [b.p.x, b.p.z]; b.p.x += Math.sin(b.yaw) * b.v * dt; b.p.z += Math.cos(b.yaw) * b.v * dt; for (const [x, z, r] of W.solids) { const ex = b.p.x - x, ez = b.p.z - z, l = Math.hypot(ex, ez), m = r + .55; if (l < m) { b.p.x = x + ex / l * m; b.p.z = z + ez / l * m; b.v *= Math.exp(-dt * 6); } } { const ex = b.p.x - SPOT.pond[0], ez = b.p.z - SPOT.pond[1], l = Math.hypot(ex, ez), m = SPOT.pondR + .7; if (l < m) { b.p.x = SPOT.pond[0] + ex / l * m; b.p.z = SPOT.pond[1] + ez / l * m; b.v *= Math.exp(-dt * 6); } } bounds(b.p, was);
    me.p.copy(b.p); me.p.y = height(b.p.x, b.p.z); me.yaw = b.yaw; me.v.set(Math.sin(b.yaw) * b.v, 0, Math.cos(b.yaw) * b.v); sp = 0; me.turn = me.rate;
  }
  BK.update(dt, hour, me.mode === 'ride', push_); { const s = U.uCyc.value; s.set(BK.p.x, 0, BK.p.z); }
  me.wave = Math.max(0, me.wave - dt); const wow = N.on && N.t > SHOW.lift - .1 && N.t < 12.9 && !me.sing && !me.dance && !me.smell; if (N.on && N.t > SHOW.lift && N.t < SHOW.free) me.joy = 1; me.idle = il || sheet() || me.pet || me.air || (N.on && N.t < SHOW.free) || me.dance || me.sing || me.smell || me.mode !== 'walk' || me.lift > 0 ? 0 : me.idle + dt; me.reach = Math.max(0, me.reach - dt); me.lift = Math.max(0, me.lift - dt); me.joy = Math.max(0, me.joy - dt);
  /* the swing */
  const s = toys.swing; s.v += (-9.8 / s.len * Math.sin(s.a) - .10 * s.v) * dt; s.a = clamp(s.a + s.v * dt, -.85, .85); s.g.rotation.x = -s.a;
  if (me.mode === 'swing') { s.g.updateMatrixWorld(true); v1.set(0, -s.len + .095, .02).applyMatrix4(s.g.matrixWorld); G.who.quaternion.copy(s.g.quaternion); v2.set(0, -.715, -.03).applyQuaternion(G.who.quaternion); G.who.position.copy(v1).add(v2); me.p.set(v1.x, v1.y - .69, v1.z); U.uHer.value.copy(me.p); U.uHer.value.y += .6; }
  else if (me.mode === 'ride' || me.mode === 'bench') {
    if (me.mode === 'ride') { v1.copy(BK.seat()); BK.turn.getWorldQuaternion(G.who.quaternion); } else { v1.set(0, .53, .02).applyMatrix4(W.bench.matrixWorld); G.who.quaternion.copy(W.bench.quaternion); me.p.set(v1.x, height(v1.x, v1.z), v1.z); me.yaw = W.bench.rotation.y; }
    G.who.position.copy(v1).add(v2.set(0, -.715, -.03).applyQuaternion(G.who.quaternion)); U.uHer.value.copy(me.p);
  }
  else { G.who.position.copy(me.p); G.who.rotation.set(0, me.yaw, 0, 'YXZ'); U.uHer.value.copy(me.p); }
  if (me.hop > 0 && me.from) { const k = smooth(0, 1, 1 - me.hop); v1.copy(G.who.position); G.who.position.copy(me.from).lerp(v1, k); G.who.position.y += .16 * Math.sin(k * Math.PI); }
  // she looks where the camera looks when she stands, and up at her portrait
  const cy_ = cam.now ?? cam.yaw, rel = clamp(Math.atan2(Math.sin(cy_ + Math.PI - me.yaw), Math.cos(cy_ + Math.PI - me.yaw)), -.6, .6), facing = Math.abs(Math.atan2(Math.sin(cy_ - me.yaw), Math.cos(cy_ - me.yaw))) < 1.1;
  const vo = me.sing ? voice() : 0; M.update(t, dt, { smell: me.smell ? clamp(sm, .001, 1) : 0, sing: me.sing, voice: vo, beat: song.own && song.info ? song.info.bpm / 60 * Math.PI / 2 * (song.currentTime - song.info.phase) : BEAT * (song.paused ? t : song.currentTime), wave: me.wave > .3, speed: sp, turn: me.turn, air: me.air, sit: me.mode === 'swing' || me.mode === 'bench', lap: me.mode === 'bench', ride: me.mode === 'ride' ? (G.who.updateMatrixWorld(true), BK.limbs(G.who)) : null, pet: me.pet && PUP.petted ? petAt() : null, dance: me.dance, reach: me.reach > .2, lift: me.lift > .5 || wow, swing: me.mode === 'swing' ? -s.v * .5 : 0, joy: me.joy > 0 || me.dance || (me.smell && sm > .70) || sp > 2.4 || !!me.pet || (me.mode === 'ride' && BK.v > 4) || (me.mode === 'swing' && Math.abs(s.v) > .6), look: me.idle > .8 && !facing ? [rel * .7, clamp(cam.pitch, -.4, .3)] : N.on && N.t > SHOW.lift && !il && !me.dance && !me.sing && Math.cos(me.yaw - N.yaw) < -.5 ? [0, -.34] : [0, 0] });
  if (me.pet && PUP.petted && Math.random() < dt * 2.6) { v1.copy(PUP.p); puff(3, v1.x + rnd(-.2, .2), v1.y + .5, v1.z + rnd(-.2, .2), { size: rnd(.03, .055), len: rnd(1.2, 2) }); } PUP.update(t, dt); water();
  B.update(t, dt, me.p, stage()); N.update(dt, me.p, sp, beatNow(), innerHeight * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)));
  toys.ring.tick(dt); if (me.dance && me.mode === 'walk') bells(); toys.fall.uDance.value += ((me.dance ? 1 : 0) - toys.fall.uDance.value) * (1 - Math.exp(-dt * 3));
  moments(dt, sm, vo);
  /* glowing flowers */
  toys.glow.at.forEach(([x, z], i) => { const k = toys.glow.taken[i]; if (!k) { if (playing && Math.hypot(me.p.x - x, me.p.z - z) < .95) pick(i); } else { const u = clamp((t - k) / .6, 0, 1); if (toys.glow.A.getW(i) > 0) { toys.glow.A.setW(i, (1 - u) * (1 + .6 * Math.sin(u * 3.14))); toys.glow.A.needsUpdate = true; } } });
  /* butterflies: they roam, and settle on her when she is still */
  const seats = [['head', .03, .185, .03], ['armL', .02, .06, .01], ['handR', .02, -.02, .04], ['head', -.075, .13, .02], ['clavR', -.09, .06, .01], ['handL', -.02, -.02, .04], ['pony1', .02, .04, -.05]], rest = me.idle > 2.2 && hour < 1.5;
  toys.fly.forEach((b, i) => {
    if (rest && i < seats.length && me.idle > 2.2 + i * .7) { const [n, x, y, z] = seats[i]; v1.set(x, y, z); G.bones[n].localToWorld(v1); if (b.seat < 0 && b.p.distanceTo(v1) > 14) b.p.copy(v1).add(v2.set(rnd(-6, 6), 3, rnd(-6, 6))); b.seat = i; const d = b.p.distanceTo(v1); if (d < .05) { b.p.copy(v1); b.v.set(0, 0, 0); } else { v2.copy(v1).sub(b.p).multiplyScalar(Math.min(2.4, d * 2.2 + .25) / d); if (d > .5) v2.y += Math.sin(t * 6 + i) * .7; b.v.lerp(v2, 1 - Math.exp(-dt * 5)); b.p.addScaledVector(b.v, dt); } }
    else {
      if (b.seat >= 0) { b.seat = -1; b.next = 0; b.v.set(rnd(-1, 1), 1.6, rnd(-1, 1)); } if (t > b.next || b.p.distanceTo(b.goal) < .5) { b.next = t + rnd(2, 6); const a = rnd(0, 6.283), r = i % 3 ? rnd(2.5, 9) : rnd(6, 22); b.goal.set(me.p.x + Math.cos(a) * r, 0, me.p.z + Math.sin(a) * r); b.goal.y = height(b.goal.x, b.goal.z) + rnd(.6, 2.2); }
      v2.copy(b.goal).sub(b.p); const d = v2.length(); if (d > 34) b.p.copy(b.goal).add(v3.set(rnd(-9, 9), 1, rnd(-9, 9))); v2.multiplyScalar((1.1 + b.k) / Math.max(d, .4)); v2.x += Math.sin(t * 2.3 + b.k * 40) * .8; v2.y += Math.sin(t * 5.1 + b.k * 60) * .7; v2.z += Math.cos(t * 2.7 + b.k * 50) * .8; b.v.lerp(v2, 1 - Math.exp(-dt * 2.4)); b.p.addScaledVector(b.v, dt); const g = height(b.p.x, b.p.z) + .35; if (b.p.y < g) b.p.y = g;
    }
    const at = b.seat >= 0 && b.v.lengthSq() < .001 ? 1 : 0, size = b.s * (1 - smooth(1.2, 1.7, hour)); toys.bP.setXYZW(i, b.p.x, b.p.y, b.p.z, size); if (at) v1.set(Math.sin(me.yaw + b.k * 5), .35, Math.cos(me.yaw + b.k * 5)); else v1.copy(b.v).setY(b.v.y * .4 + .15); v1.normalize(); toys.bD.setXYZW(i, v1.x, v1.y, v1.z, at);
  }); toys.bP.needsUpdate = toys.bD.needsUpdate = true;
  /* fireflies: run through them and they follow her */
  const F = toys.fire, on = smooth(1.1, 1.7, hour); F.obj.visible = on > .01; if (on > .01) {
    F.list.forEach((f, i) => { let x, y, z, a; if (f.got) { const u = Math.min(1, (t - f.got) / 1.2), g = t * (.9 + (i % 5) * .12) + f.a, r = .55 + (i % 7) * .10; x = lerp(f.px, me.p.x + Math.cos(g) * r, u); y = lerp(f.py, me.p.y + .5 + (i % 9) * .17 + .12 * Math.sin(t * 1.7 + i), u); z = lerp(f.pz, me.p.z + Math.sin(g) * r, u); f.px = lerp(f.px, x, .1); f.py = lerp(f.py, y, .1); f.pz = lerp(f.pz, z, .1); a = bag.follow ? .75 + .25 * Math.sin(t * 3 + i) : 0; }
      else { x = f.x + Math.sin(t * .4 + f.k) * 1.3; z = f.z + Math.cos(t * .33 + f.k * 2) * 1.3; const dx = x - me.p.x, dz = z - me.p.z; if (dx * dx + dz * dz > 900) { f.x = me.p.x + rnd(-22, 22); f.z = me.p.z + rnd(-22, 22); } y = height(x, z) + f.y + .3 * Math.sin(t * .9 + f.k); a = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * 1.5 + f.k * 3), 2); if (on > .6 && playing && Math.hypot(dx, dz) < .85 && me.mode === 'walk') { f.got = t; f.px = x; f.py = y; f.pz = z; bag.addFirefly(); pluck(bag.caught + 2, .08); } }
      F.fp[i * 3] = x; F.fp[i * 3 + 1] = y; F.fp[i * 3 + 2] = z; F.fa[i] = a * on; }); F.fg.attributes.position.needsUpdate = F.fg.attributes.aA.needsUpdate = true; }
  /* lanterns */
  const L = toys.lamps; let j = 0; for (const l of L.list) { l.age += dt; if (l.held) { G.bones.handL.getWorldPosition(v1); G.bones.handR.getWorldPosition(v2); v1.add(v2).multiplyScalar(.5); l.x = v1.x + Math.sin(me.yaw) * .10; l.y = v1.y + .20; l.z = v1.z + Math.cos(me.yaw) * .10; l.s = .165 * smooth(0, .6, l.age); if (me.lift < .9) l.held = 0; } else { l.y += dt * (.35 + Math.min(1.3, l.age * .10)); l.x += dt * (.22 + .25 * Math.sin(t * .3 + l.k)); l.z -= dt * (.30 + .2 * Math.cos(t * .27 + l.k)); l.s = lerp(l.s, .30, dt * .3); if (l.y > 75) l.y = 75; } L.L.setXYZW(j++, l.x, l.y, l.z, l.s); }
  if (L.sky && t > L.sky) { if (!L.far) L.far = Array.from({ length: L.n - 40 }, (_, i) => { const a = i * 2.399, r = 22 + 75 * Math.sqrt(i / (L.n - 40)); return [me.p.x + Math.cos(a) * r, me.p.z + Math.sin(a) * r, rnd(0, 9), rnd(.6, 1.3), rnd(0, 60)]; }); L.far.forEach(([x, z, w, sp_, k], i) => { const a = t - L.sky - w; if (a < 0) return; const y = height(x, z) - 1 + 46 * (1 - Math.exp(-a * .035 * sp_)) + (i % 13) * 1.6 * smooth(0, 30, a) + Math.sin(t * .4 + k) * .4; L.L.setXYZW(40 + i, x + Math.sin(t * .11 + k) * 2, y, z + Math.cos(t * .09 + k) * 2, .42 * smooth(0, 3, a)); }); }
  for (; j < 40; j++) L.L.setW(j, 0); L.L.needsUpdate = true;
  /* camera */
  if (cam.tp !== null && cam.tp !== undefined) { cam.pitch += (cam.tp - cam.pitch) * (1 - Math.exp(-dt * 1.4)); if (t > cam.tpT) cam.tp = null; }
  if (me.mode === 'ride' && t - cam.held > 1.1 && look.id === null && BK.v > .4) { const d = Math.atan2(Math.sin(BK.yaw + Math.PI - cam.yaw), Math.cos(BK.yaw + Math.PI - cam.yaw)); cam.yaw += d * (1 - Math.exp(-dt * 1.7 * clamp(BK.v / 3, .3, 1.2))); cam.pitch += (.13 - cam.pitch) * (1 - Math.exp(-dt * .5)); } cam.far = lerp(cam.far || 0, me.mode === 'ride' ? .55 + BK.v * .14 : 0, 1 - Math.exp(-dt * 2));
  if (il && me.mode === 'walk' && t - cam.held > .7 && look.id === null) { const d = Math.atan2(Math.sin(me.yaw + Math.PI - cam.yaw), Math.cos(me.yaw + Math.PI - cam.yaw)); if (Math.abs(d) < 2.5) cam.yaw += d * (1 - Math.exp(-dt * (auto ? .8 : 1.35) * clamp(sp / 2, .45, 1.2))); }
  if (cam.show && (t > cam.show.till || (il && !auto))) cam.show = null; if (cam.show) cam.last = cam.show; cam.k += ((cam.show ? 1 : 0) - cam.k) * (1 - Math.exp(-dt * 2.2)); if (cam.k < .004) cam.k = 0; const S = cam.last, ck = S ? cam.k * cam.k * (3 - 2 * cam.k) : 0, yaw_ = S ? cam.yaw + Math.atan2(Math.sin(S.yaw - cam.yaw), Math.cos(S.yaw - cam.yaw)) * ck : cam.yaw, pit_ = S ? lerp(cam.pitch, S.pitch, ck) : cam.pitch; cam.now = yaw_;
  const tall = camera.aspect < 1, bed = N.on ? smooth(15, 9, Math.hypot(me.p.x - U.uBed.value.x, me.p.z - U.uBed.value.y)) * smooth(1.3, .6, Math.abs(Math.atan2(Math.sin(yaw_ - N.yaw), Math.cos(yaw_ - N.yaw)))) * (1 - ck) : 0, dist = lerp(lerp(cam.dist, S ? S.dist : cam.dist, ck), Math.max(cam.dist, tall ? 7.4 : 8.6), bed) * (tall ? 1.18 : 1) * (me.mode === 'swing' ? 1.1 : 1) + cam.far, cp = Math.cos(pit_); v1.copy(me.p); v1.y += me.mode === 'swing' || me.mode === 'bench' ? 1.02 : 1.20 + (S?.y ?? .04) * ck; if (!cam.ready) cam.at.copy(v1); cam.at.x = lerp(cam.at.x, v1.x, 1 - Math.exp(-dt * 14)); cam.at.z = lerp(cam.at.z, v1.z, 1 - Math.exp(-dt * 14)); cam.at.y = lerp(cam.at.y, v1.y, 1 - Math.exp(-dt * 7));
  v2.set(Math.sin(yaw_) * cp, Math.sin(pit_), Math.cos(yaw_) * cp); let dd = dist; for (let k = 0; k < 6; k++) { v3.copy(cam.at).addScaledVector(v2, dd); if (v3.y > height(v3.x, v3.z) + .32) break; if (pit_ < .02) break; dd *= .86; } cam.pos.copy(cam.at).addScaledVector(v2, dd); const g = height(cam.pos.x, cam.pos.z) + .32, low = g - cam.pos.y; if (low > 0) cam.pos.y = g; cam.ready = true;
  if (!playing) { if (t % 9 > 1.2 && t % 9 < 1.3) { me.wave = 2.4; me.joy = 3; } const a = .55 * Math.sin(t * .12) + .35, r = tall ? 3.9 : 3.5; cam.pos.set(me.p.x + Math.sin(me.yaw + a) * r, me.p.y + 1.15, me.p.z + Math.cos(me.yaw + a) * r); camera.position.copy(cam.pos); v1.set(me.p.x, me.p.y + (tall ? .60 : .66), me.p.z); camera.lookAt(v1); }
  else { const k = smooth(0, 1.6, t - begun); camera.position.copy(k < 1 ? v3.copy(cam.from).lerp(cam.pos, k) : cam.pos); v1.copy(cam.at).addScaledVector(v2, -6); v1.y += (low > 0 ? low * 1.6 : 0) + bed * ((tall ? 2.2 : 2.5) + .16 * clamp(-N.into(me.p.x, me.p.z)[1], 0, 7)); if (k < 1) v1.lerp(v3.set(me.p.x, me.p.y + .9, me.p.z), 1 - k); camera.lookAt(v1); }
  film(dt, tall); opening(dt, tall); { const k = cam.side = clamp((cam.side || 0) + (sheet() ? dt : -dt) / .6, 0, 1), e = smooth(0, 1, k), w = innerWidth, h = innerHeight; if (k > 0) camera.setViewOffset(w, h, tall ? 0 : w * .17 * e, tall ? h * .235 * e : 0, w, h); else if (camera.view?.enabled) camera.clearViewOffset(); } camera.updateMatrixWorld(); W.fill.target.position.copy(me.p).setY(me.p.y + 1); W.fill.position.copy(camera.position).setY(camera.position.y + 1.5); if (((t * 6) | 0) !== last6) { last6 = (t * 6) | 0; nearby(); }
}
let begun = 0, last6 = -1;

/* ---- Picture ---- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: small ? null : new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) })); composer.addPass(new RenderPass(scene, camera)); let glow = null; const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .30, .7, .85); composer.addPass(bloom);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uFade: { value: 0 }, uUp: { value: 1 }, uPix: { value: new THREE.Vector2() }, uSharp: { value: small ? 0 : .13 } }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uPix;uniform float uSeed,uFade,uSharp,uUp;varying vec2 v;vec3 film(vec3 c){c*=uUp;vec3 h=max(c-.62,0.);return min(c,.62)+h/(1.+h/.40);}
    void main(){vec3 c=film(texture2D(tDiffuse,v).rgb);if(uSharp>0.){vec3 a=film(texture2D(tDiffuse,v+vec2(uPix.x,0.)).rgb),b=film(texture2D(tDiffuse,v-vec2(uPix.x,0.)).rgb),d=film(texture2D(tDiffuse,v+vec2(0.,uPix.y)).rgb),e=film(texture2D(tDiffuse,v-vec2(0.,uPix.y)).rgb);vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*uSharp,lo*.92,hi*1.06);}
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);vec2 q=v-.5;c*=1.-.30*smoothstep(.42,.92,length(q));c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));vec3 k=clamp(c,0.,1.);k=k*k*(3.-2.*k);c=mix(c,k,.34*(2.4-1.4*uUp)*step(uUp,1.7));c+=vec3(-.010,-.002,.014)*(1.-smoothstep(0.,.45,l))+vec3(.012,.004,-.010)*smoothstep(.35,.9,l);c+=(fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5)-.5)*.010;gl_FragColor=vec4(mix(vec3(.027,.039,.141),c,uFade),1.);}` }); composer.addPass(grade);
const sharp = Math.min(devicePixelRatio || 1, small ? 2 : 1.6), least = Math.min(sharp, small ? 1.1 : .8); let dpr = Math.min(sharp, small ? 1.6 : 1.4), fade = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); bloom.setSize(w * dpr / 2, h * dpr / 2); grade.uniforms.uPix.value.set(1 / (w * dpr), 1 / (h * dpr)); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); if (U.uPx) U.uPx.value = h * dpr / 900; }
function draw() { grade.uniforms.uUp.value = U.uUp.value; grade.uniforms.uSeed.value = (t * 60 % 97) | 0; grade.uniforms.uFade.value = fade * (1 - dark); { const q = N.on ? smooth(SHOW.gather, SHOW.gather + 3, N.t) : 0; bloom.strength = hour > 1 ? lerp(.38, .24, q) : .26; bloom.threshold = hour > 1 ? lerp(.74, .80, q) : .92; } U.uCamW.value.copy(camera.matrixWorld); W.sh.step(me.p); composer.render(); }
let last = 0, slow = 0, fast = 0, count = 0;
function frame(now) {
  requestAnimationFrame(frame); if (!ready || document.hidden) { last = now; return; } const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now; fade = Math.min(1, fade + dt); step(dt); draw();
  if (raw > 27) slow++; else if (raw < 19) fast++; if (++count === 50) { if (slow > 28 && ease < 2) { ease++; if (glow && ease === 1) W.grasses.forEach(g => { g.geometry.instanceCount = Math.round(g.geometry.instanceCount * .6); }); else if (glow) glow.enabled = false; else { dpr = Math.max(least, dpr * .85); resize(); } tried = true; } else if (slow > 28 && dpr > least) { dpr = Math.max(least, dpr * .85); resize(); } else if (fast > 47 && dpr < sharp && !tried) { tried = true; dpr = sharp; resize(); } slow = fast = count = 0; }
}
let tried = false, ease = 0;

/* ---- Begin ---- */
const heads = V(), petAt = () => { PUP.dog.bones.head.getWorldPosition(v1); v1.y += .115; G.who.worldToLocal(v1); return [v1.x, v1.y, v1.z]; };
const nearest = (H, L) => { let b = null, m = 1e9; for (const [x, z] of L) { const d = Math.hypot(x - H.x, z - H.z); if (d < m) { m = d; b = [x, z]; } } return b; };
const pupWorld = () => ({ at: AT,                                             // what the puppy can see and do
  her: () => { const wide = N.on && !N.free; return { x: me.p.x, z: me.p.z, yaw: me.yaw, speed: me.mode === 'ride' ? BK.v : Math.hypot(me.v.x, me.v.z), riding: me.mode === 'ride', pet: !!me.pet, dance: me.dance, busy: me.dance || me.sing || !!me.smell || wide || !!dip || me.lift > 0, stage: me.dance && me.mode === 'walk' ? [me.p.x - Math.cos(cam.dy) * 1.28, me.p.z + Math.sin(cam.dy) * 1.28, cam.dy + .9] : wide ? [me.p.x - Math.cos(me.yaw) * 1.05, me.p.z + Math.sin(me.yaw) * 1.05, me.yaw] : null }; },
  flower: H => nearest(H, toys.glow.at.filter((_, i) => !toys.glow.taken[i])), feather: H => nearest(H, B.lost.filter(q => q.s > .5).map(q => [q.x, q.z])), swing: () => { const g = toys.swing.g; return [g.position.x + Math.sin(g.rotation.y) * 1.3, g.position.z + Math.cos(g.rotation.y) * 1.3]; }, bird: H => Math.min(...B.list.map(b => Math.hypot(b.x - H.x, b.z - H.z))), kinds: () => BLOOMS[Math.floor(rnd(0, 8))], bloom: k => toys.bloom(k),
  give: k => { bag.add(k); pluck(6, .12); pluck(9, .10, .1); if (bag.room()) offer = { label: `Wear the ${NAMES[k].toLowerCase()}`, act: () => bag.wear(k), till: t + 8 }; }, cycle: bring, pet, dance: () => { if (!me.dance) dance(); }, sing: () => { if (!me.sing) sing(); }, hour: h => setHour(h), found: () => picked, playing: () => playing, since: () => t - begun, night: () => hour > 1 && (!N.on || N.free),
  muted: () => song.muted, audio: () => AC, noise, bounds, camera, shade: U.uPup.value, head: v => G.bones.head.getWorldPosition(v), hide: () => bag.open || tunes.open || document.body.classList.contains('film') || document.body.classList.contains('hush'), hearts: p => { for (let i = 0; i < 9; i++) puff(3, p.x + rnd(-.3, .3), p.y + rnd(.3, .6), p.z + rnd(-.3, .3), { size: rnd(.035, .07), len: rnd(1.4, 2.4) }); },
  seat: (p, q) => { BK.basket.updateWorldMatrix(true, false); p.set(0, .045, -.035); BK.basket.localToWorld(p); BK.basket.getWorldQuaternion(q); },
  opened(on) { if (!on) { if (cam.show) cam.show.till = t; me.touched = t; return true; } if (!playing || dip || (N.on && N.t < SHOW.gather)) return false; if (N.on) N.free = true; shutOthers('pup'); offer = null; $('say').classList.remove('on'); if (me.mode === 'walk') { stand(); const d = PUP.p; if (Math.hypot(d.x - me.p.x, d.z - me.p.z) < 6) me.yaw = Math.atan2(d.x - me.p.x, d.z - me.p.z); const T = camera.aspect < 1; cam.show = { yaw: me.yaw + (T ? .62 : 1.0), dist: T ? 3.3 : 2.6, pitch: .12, y: T ? -.42 : -.50, till: 1e9 }; } return true; },
});
tunes = makeSongs({ audio: $('song'), at: AT, panel: $('tunes'), button: $('songs'), playing: () => playing, opened(on) { if (!on) { me.touched = t; return true; } if (!playing || dip || (N.on && N.t < SHOW.gather)) return false; shutOthers('songs'); return true; } });
const song = tunes.song, sound = on => { song.muted = !on; $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); if (on && song.paused && playing) song.play().catch(() => {}); };
$('sound').onclick = () => sound(song.muted);
$('enter').onclick = () => {
  playing = true; begun = t; cam.from = camera.position.clone(); cam.yaw = 0; me.yaw = Math.PI; me.joy = 2; $('gate').classList.add('gone'); $('gate').inert = true; document.body.classList.add('play'); try { AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch {}
  PUP.wake(); song.volume = .62; me.touched = t; me.wave = 0; song.play().catch(() => sound(false)); tell(); say(matchMedia('(pointer:coarse)').matches ? WORDS.touch : WORDS.keys, 6); setTimeout(() => { if (!picked && !N.on && !dip) say(WORDS.find, 6); }, 7500);
};
{ const v = window.visualViewport, f = () => document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) + 'px'); if (v) { v.addEventListener('resize', f); v.addEventListener('scroll', f); } }   // the sheet rises above the keyboard
document.addEventListener('visibilitychange', () => { if (!playing) return; if (document.hidden) song.pause(); else song.play().catch(() => {}); });
(async () => {
  try {
    const [data, body, face, silk, lie, leaves, wing, petals, flowers, moves, figures, bj, eyes, plume, pupData] = await Promise.all([Promise.all([load('gayu-1.txt'), load('gayu-2.txt')]).then(q => Promise.all(q.map(b => b.text()))).then(q => q.join('')), texture('gayu.webp'), texture('gayu-face.webp'), texture('silk.webp'), texture('silk-n.webp', false), Promise.all([texture('leaves2.webp'), ...['soil', 'meadow', 'rock'].flatMap(n => [texture(n + '.webp'), texture(n + '-n.webp', false)])]), texture('wing.png', false), load('petals.json').then(b => b.text()), texture(FL), load('moves.json').then(b => b.text()), load('figures.json').then(b => b.text()), load('beats.json').then(b => b.text()), texture('eyes.png', false), texture('feather.webp'), load('dog.json').then(b => b.text()), load('voice.json').then(b => b.text()).then(x => { x = JSON.parse(x); voices = { fps: x.fps, v: bytes(x.v) }; })]);
    W = makeWorld({ scene, small, U, maps: (() => { const [l, soil, soilN, meadow, meadowN, rock, rockN] = leaves; for (const q of [soil, soilN, meadow, meadowN, rock, rockN]) q.wrapS = q.wrapT = THREE.RepeatWrapping; return { flowers, leaves: l, soil, soilN, meadow, meadowN, rock, rockN }; })(), renderer }); G = makeGayu(JSON.parse(data), body, face, silk, lie); M = mover(G, JSON.parse(moves)); scene.add(G.who); makeToys({ flowers, wing }); beats = JSON.parse(bj); beats.env = bytes(beats.env); eyes.generateMipmaps = false; eyes.minFilter = THREE.LinearFilter; N = makeNight({ scene, small, calm, maps: { flowers, wing, eyes }, petalData: JSON.parse(petals), figures: JSON.parse(figures), U }); B = makeBirds({ scene, W, U, map: plume, small, G, onFeather: i => playing && feather(i) }); BK = makeBike({ scene, flower: toys.bloom }); BK.p.set(4.3, 0, 6.1); BK.yaw = 2.35; PUP = makePup({ scene, W, data: JSON.parse(pupData), small, $, C: pupWorld() }); dress(bag); bag.draw(); me.p.y = height(me.p.x, me.p.z); me.yaw = .25;
    W.sunlit(scene); for (const o of [G.who, BK.g || BK.group, PUP.dog && PUP.dog.g, toys.swing && toys.swing.g, W.bench]) if (o) W.sh.cast(o); if (!small) { glow = new LightPass(camera, U); composer.insertPass(glow, 1); }
    resize(); let w; addEventListener('resize', () => { resize(); clearTimeout(w); w = setTimeout(resize, 350); }); N.group.visible = true; W.hour(0); renderer.compile(scene, camera); N.group.visible = false; W.mirror(renderer);
    ready = true; $('enter').disabled = false; $('enter').textContent = 'Walk into the field'; requestAnimationFrame(frame);
  } catch (e) { console.error(e); $('enter').textContent = 'The field did not load. Refresh the page.'; }
})();
// for looking at any moment
window.field = { get BK() { return BK; }, get PUP() { return PUP; }, get song() { return song; }, get AC() { return AC; }, tunes, ride, rest, leave, pet, bring, height, road, far, see(x, y, z, a, b, c, fov) { if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.updateMatrixWorld(); }, bag, feather, sing, smell, dance, greet, wander, get voices() { return voices; }, renderer, scene, camera, composer, THREE, me, cam, toys, U, get W() { return W; }, get G() { return G; }, pick, sit, light, bloomSky, setHour, keys, get hour() { return hour; }, get N() { return N; }, get B() { return B; }, set hour(h) { hour = hourTo = h; }, run(sec, dt = 1 / 30) { ready = false; fade = 1; for (let i = 0; i < sec / dt; i++) step(dt); draw(); }, draw, info: () => renderer.info.render, get t() { return t; } };
