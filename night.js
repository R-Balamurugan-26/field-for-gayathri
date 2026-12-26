/* The garden that opens at night: flowers in a heart around her, petals that rise with the beat and
   become her portrait, the golden mandala, butterflies, her name in jasmine, and the blessing.
   The same garden as flowers-gayu, planted wherever she stands in the field. */
import * as THREE from 'three';
import { LAND, SPOT, height, clamp, far } from './world.js';
/* ---- The words and the timing. Change these freely. ---- */
export const STORY = [[0.9, 3.7, 'There is a garden that opens only at night.'], [5.0, 4.2, 'Every flower in it was looking for someone.'], [20.6, 5.2, 'It was you.'], [47, 8, 'Bless you, Gayathri']];
export const T = { land: 6.6, lift: 9.45, gather: 12.2, halo: 14.4, eyes: 16.9, name: 17.9, end: 21.5, wide: 26, free: 30.5 };

export function makeNight({ scene, small, calm, maps, petalData, figures, U: F }) {
const group = new THREE.Group(); group.visible = false; scene.add(group);
let seed = 20261224;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; }, V = (...a) => new THREE.Vector3(...a);
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); }, lerp = (a, b, x) => a + (b - a) * x;
const U = { uT: { value: -9 }, uBeat: { value: 0 }, uMove: { value: calm ? .25 : 1 }, uG: { value: new THREE.Matrix4() }, uX: { value: 0 }, uSnow: { value: 0 }, uBless: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uEyes: { value: maps.eyes }, uO: { value: V() }, uR: { value: new THREE.Vector2(1, 0) }, uMe: { value: new THREE.Vector2() }, uB: { value: -9 }, uPS: { value: 1 },
  uKick: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uTouch: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) } };
const GLSL = LAND + /* glsl */`
  uniform float uT, uBeat, uMove, uX, uSnow, uBless; uniform vec2 uGaze,uR,uMe; uniform vec4 uKick[12]; uniform sampler2D uEyes; uniform mat4 uG; uniform vec3 uO; uniform vec4 uTouch[10];
  vec3 wld(vec3 p){return uO+vec3(uR.x*p.x+uR.y*p.z,p.y,-uR.y*p.x+uR.x*p.z);}
  float ease(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
  float hash(float n){return fract(sin(n*127.1)*43758.5453);}
  mat3 spin(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
  #define LIFT ${T.lift.toFixed(2)}
  #define GATHER ${T.gather.toFixed(2)}
  #define HALO ${T.halo.toFixed(2)}
  #define EYES ${T.eyes.toFixed(2)}
  #define NAME ${T.name.toFixed(2)}
`;
const cover = `float cover(float a){return clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.);}`;
const material = o => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: GLSL + o.vertexShader, side: THREE.DoubleSide });
const instanced = (geo, attrs, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attrs) g.setAttribute(k, attrs[k] instanceof THREE.BufferAttribute ? attrs[k] : new THREE.InstancedBufferAttribute(new Float32Array(attrs[k]), attrs[k].length / n)); g.instanceCount = n; return g; };
const add_ = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---------- The garden ---------- */
const HS = 0.62;                                                   // heart size
const heart = a => [16 * Math.sin(a) ** 3 * HS, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * HS - 1.2];
const outline = Array.from({ length: 220 }, (_, i) => heart(i / 220 * Math.PI * 2));
const inHeart = (x, z) => { let c = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [a, b] = outline[i], [d, e] = outline[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const starts = [];                                                 // where petals rise from

function flowers(map) {
  const at = [], look = [], kind = [];
  // kinds: 0 rose 1 daisy 2 jasmine 3 lily 4 camellia 5 cosmos 6 blue 7 marigold
  const add = (x, y, z, s, k, light) => { at.push(x, y, z, s); look.push(rnd(0, 6.283), light, rnd(), rnd(-1, 1)); kind.push(k); };
  const mix = [0, 0, 7, 7, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 1, 1, 2];
  const pick = () => mix[Math.floor(rnd(0, mix.length))];
  const step = small ? 0.36 : 0.30;
  for (let x = -10.5; x < 10.5; x += step) for (let z = -11; z < 10; z += step) {
    const a = x + rnd(-.17, .17), b = z + rnd(-.17, .17); if (!inHeart(a, b)) continue;
    const near = Math.hypot(a, b - 2.5) < 1.0;                      // keep a little clearing for the camera
    const s = rnd() < .12 ? rnd(.42, .60) : rnd(.17, .35), y = rnd(.25, .8) * (near ? .55 : 1);
    add(a, y, b, near ? s * .6 : s, pick(), rnd() < .3 ? rnd(.2, .45) : rnd(.7, 1.15));
    starts.push([a, y, b]);
  }
  for (let i = 0; i < 1700; i++) {                                  // the white border: jasmine and daisies
    const [x, z] = heart(i / 1700 * Math.PI * 2 * 1.0 + rnd(-.004, .004)), o = rnd(-.42, .42);
    add(x + o, rnd(.3, .72), z + rnd(-.42, .42), rnd(.18, .36), rnd() < .68 ? 2 : 1, rnd(.72, 1.0));
  }
  for (let i = 0; i < (small ? 1300 : 1900); i++) {                                  // the wild meadow beyond
    const r = 9 + 44 * Math.pow(rnd(), 1.35), a = rnd(0, 6.283), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (inHeart(x * .93, z * .93)) continue;
    add(x, rnd(.2, .8), z, rnd(.16, .38) * (1 + r * .014), pick(), rnd(.2, .8));
  }
  const g = instanced(new THREE.PlaneGeometry(2, 2), { aAt: at, aLook: look, aKind: kind }, kind.length);
  add_(g, material({
    uniforms: { map: { value: map } }, alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec4 aAt, aLook; attribute float aKind; varying vec2 vUv, vP; varying float vK, vL, vFar, vY, vTop, vX;
      void main(){
        vec3 c=aAt.xyz; float t=uT*uMove;
        c.xz+=vec2(sin(t*.9+c.x*.7+c.z*.4),cos(t*.75+c.z*.8))*.045*c.y*1.6;
        vec2 lc=c.xz,hv=c.xz-uMe;float front=0., path=exp(-dot(hv,hv)*1.5); c.y*=.62*(1.-.45*path);c.xz+=normalize(hv+.001)*path*.12; float spinK=0.;
        if(uX>.01){float h=hash(aLook.z*91.+aLook.x);for(int i=0;i<12;i++){vec4 k=uKick[i];float g=(uT-k.z)/(1.5+.9*h);if(g<0.||g>1.||k.w<.05)continue;vec2 v=c.xz-k.xy;float w=k.w*exp(-dot(v,v)*1.5)*(v.y>0.?.42:1.);if(w<.12)continue;
          float s=4.*g*(1.-g);c.y+=w*s*(.8+1.15*h);c.xz+=normalize(v+.001)*w*sin(g*3.1416)*(.5+.7*h);spinK+=w*g*(8.*h-4.);}}
        c=wld(c);float gy=land(c.xz);c.y+=gy-uO.y;float dry=smoothstep(9.,10.,length(c.xz-POND));vec3 cam=normalize(cameraPosition-c);
        vec3 lean=vec3(sin(aLook.x*3.)*.42,.55,cos(aLook.x*5.)*.42);
        vec3 n=normalize(mix(lean,cam*1.15,.68));
        vec3 r=normalize(cross(abs(n.y)>.985?vec3(0,0,-1):vec3(0,1,0),n)),u=cross(n,r);
        float a=aLook.x+sin(t*.6+aLook.z*9.)*.06+spinK; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        float open=mix(.35,1.,ease(-.2+aLook.z*.6,1.6+aLook.z,uT+1.6));
        float d=length(cameraPosition-c), nearFade=smoothstep(.7,2.6,d);
        float pulse=1.+.07*uBeat*step(uT,LIFT+4.);
        float tiny=mix(.46,.92,smoothstep(3.,15.,cameraPosition.y-uO.y));vec3 p=c+(r*q.x+u*q.y)*aAt.w*1.18*tiny*(1.+.55*smoothstep(8.,42.,cameraPosition.y-uO.y))*dry*open*nearFade*pulse*(1.-.22*front-.18*path*(1.-min(1.,abs(spinK)*2.))); vTop=q.y;
        vP=position.xy; vUv=position.xy*vec2(.5,-.5)+.5; vK=aKind; vX=uSnow;
        float tw=.72+.34*sin(t*(1.6+aLook.z*4.)+aLook.x*7.);
        float ring=exp(-pow((length(lc)-mod(uT*4.,16.))*.55,2.))*uBeat;
        vL=aLook.y*tw*(1.+ring*.8); vFar=smoothstep(12.,50.,length(c.xz-cameraPosition.xz)); vY=mix(.42,1.,smoothstep(.0,.55,p.y-gy+.25*smoothstep(3.,12.,cameraPosition.y-uO.y)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; varying vec2 vUv,vP; varying float vK,vL,vFar,vY,vTop,vX; ${cover}
      void main(){
        vec2 uv=clamp(vUv,.004,.996); float k=floor(vK+.5);vec2 tile=vec2(mod(k,4.),floor(k/4.));
        vec4 t=textureGrad(map,(uv+tile)/vec2(4.,2.),dFdx(vUv)/vec2(4.,2.),dFdy(vUv)/vec2(4.,2.));
        float a=cover(t.a); if(a<.02)discard;
        vec3 c=t.rgb/max(t.a,.2); float l=dot(c,vec3(.3,.59,.11));
        c=mix(vec3(l),c,1.18); c*=mix(.30,1.45,smoothstep(.03,.60,l)); // deep folds, bright edges
        c+=c*vec3(1.,.62,.45)*.75*exp(-dot(vP,vP)*2.2);                  // lit from within
        float edge=smoothstep(.98,.55,textureLod(map,(uv+tile)/vec2(4.,2.),5.).a);
        c+=c*edge*1.1; c*=vL*vY*mix(1.,.62,smoothstep(.55,.9,l)*smoothstep(.75,.95,min(c.r,min(c.g,c.b))/max(max(c.r,c.g),max(c.b,.01))));                                       // rims catch the light
        c=mix(c,vec3(.70,.79,1.)*(.50+.38*l),vX*.86*smoothstep(.02,.62,vTop+.35*(l-.5)));   // snow resting on the petals
        c=mix(c,mix(vec3(.010,.007,.034),vec3(.035,.045,.11),vX)+c*.42,vFar);
        gl_FragColor=vec4(c,a);
      }`,
  }));
}


/* ---------- Butterflies ---------- */
function butterflies(map) {
  const n = 230, a = [], b = [], c = [], e = [];
  const looks = [['#0b3bff', '#7fd0ff'], ['#0b3bff', '#ffd35a'], ['#00845c', '#7dffd2'], ['#c4004f', '#ff9ac4'], ['#d0204f', '#ff6d8d'], ['#8d86a8', '#ffffff'], ['#b06a00', '#ffe07a'], ['#6a12d8', '#dd9dff']].map(q => q.map(h => new THREE.Color(h)));
  const eyes = [[-.74, 1.20], [.06, 1.12]];
  for (let i = 0; i < n; i++) {
    const role = i < 8 ? 2 : i < 88 ? 1 : 0;                          // 2 covers the eyes, 1 stays near her, 0 lives in the garden
    const k = role === 2 ? [6, 5, 3, 5][i % 4] : role === 1 ? [3, 4, 3, 6, 5, 7][i % 6] : i % 8, [f, g] = looks[k];
    a.push(rnd(), rnd(), rnd(), rnd()); b.push(f.r, f.g, f.b, role); c.push(g.r, g.g, g.b);
    const q = eyes[i % 2], j = Math.floor(i / 2) % 4;
    e.push(q[0] + [-.17, .17, .0, .02][j] + rnd(-.02, .02), q[1] + [.03, .02, -.13, .12][j], j * .035, [.2, -.25, .1, -.05][j]);
  }
  const g = new THREE.BufferGeometry();                               // two wings, hinged on the body
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0, 0, -1, 0, -1, -1, 0, 0, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
  add_(instanced(g, { aS: a, aF: b, aGl: c, aE: e }, n), material({
    uniforms: { map: { value: map } }, alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec4 aS,aF,aE; attribute vec3 aGl; varying vec2 vUv; varying vec3 vF,vG; varying float vL;
      vec3 roam(float t){float a=aS.x*6.283+t*(.10+.16*aS.y)*(aS.w>.5?1.:-1.),r=1.5+11.*sqrt(aS.z);
        vec3 p=vec3(cos(a)*r,1.1+3.6*aS.w*aS.w,sin(a)*r-1.); if(aS.z<.32)p=vec3((fract(aS.x*7.)-.5)*(3.4+aS.z*16.),1.15+2.6*aS.w,1.6-24.*aS.z);p+=vec3(sin(t*.9+aS.x*40.),sin(t*1.7+aS.y*50.)*.5,cos(t*.8+aS.z*30.))*.6;
        p.y+=ease(LIFT-1.6,LIFT+2.5,uT)*(2.+6.*aS.y);return wld(p);}
      vec3 near(float t){float a=mix(-.75,3.89,aS.x)+sin(t*.12+aS.y*9.)*.25,k=mix(1.,1.45,aS.z);
        vec3 q=vec3(cos(a)*3.5*k,.35+sin(a)*3.9*k,-.6+1.4*aS.w);q+=vec3(sin(t*.7+aS.x*30.)*.45,sin(t*1.1+aS.y*40.)*.35,cos(t*.6+aS.z*20.)*.4);return (uG*vec4(q,1.)).xyz;}
      vec3 rest(float t){return (uG*vec4(aE.xy,1.32+aE.z+.012*sin(t*2.+aS.x*9.),1.)).xyz;}
      vec3 path(float t){
        vec3 p=roam(t); if(aF.w<.5)return p;
        p=mix(p,near(t),ease(LIFT+1.+aS.y*1.5,GATHER+1.6+aS.y*1.2,t));
        if(aF.w>1.5){float k=ease(GATHER-.6+aS.x*.5,GATHER+1.7+aS.x*.5,t)*(1.-ease(EYES+aS.y*.35,EYES+2.4+aS.y*.6,t));p=mix(p,rest(t),k);}
        return p;}
      void main(){
        float t=uT*mix(1.,uMove,step(20.,uT)); vec3 p=path(uT),v=path(uT+.06)-p;
        float held=aF.w>1.5?ease(GATHER+1.,GATHER+1.8,uT)*(1.-ease(EYES,EYES+.4,uT)):0.;
        vec3 cam=normalize(cameraPosition-p), f=normalize(v+vec3(0,.012,0)+cam*.0001);
        vec3 up=normalize(mix(vec3(0,1,0),cam,.72)-f*.2), r=normalize(cross(f,up)); up=cross(r,f);
        vec3 gr=normalize((uG*vec4(1,0,0,0)).xyz),gu=normalize((uG*vec4(0,1,0,0)).xyz),gn=normalize((uG*vec4(0,0,1,0)).xyz);
        float ta=aE.w; f=normalize(mix(f,gu*cos(ta)+gr*sin(ta),held)); r=normalize(mix(r,gr*cos(ta)-gu*sin(ta),held)); up=normalize(mix(up,gn,held));
        float fl=sin(uT*uMove*(11.+7.*aS.y)+aS.x*20.)*.95+.25; fl=mix(fl,.10+.10*sin(uT*2.4+aS.x*9.),held);
        float s=mix(.13,.30,aS.y*aS.y); if(aF.w>.5)s=mix(s,mix(.17,.27,aS.y),ease(GATHER,GATHER+2.,uT)); if(aF.w>1.5)s=mix(s,.36,held);
        s*=smoothstep(.25,.8,length(cameraPosition-p)); if(aF.w<.5)s*=1.-ease(GATHER-.5,GATHER+2.5,uT); s*=1.-.75*uBless;
        vec3 w=(r*sign(position.x)*cos(fl)+up*sin(fl))*abs(position.x)+f*position.y*.98;
        vUv=vec2(abs(position.x),.5-position.y*.5); vF=aF.rgb; vG=aGl; vL=(.85+.35*sin(uT*3.+aS.x*30.))*(.7+.3*cos(fl))*(1.+.3*uBeat);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+w*s,1.);
      }`,
    fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv;varying vec3 vF,vG;varying float vL;${cover}
      void main(){vec3 t=texture2D(map,vUv).rgb;float a=cover(t.b);if(a<.02)discard;
      gl_FragColor=vec4((vF*(t.r*.85+.05)+mix(vF,vG,.62)*t.g*2.5)*vL,a);}`,
  }));
}


/* ---------- Petals: the storm, the portrait, the mandala, the name ---------- */
function petals(d) {
  const n = d.n, i16 = new Int16Array(bytes(d.pos).buffer), pos = Float32Array.from(i16, v => v / 1000);
  const from = new Float32Array(n * 3), s = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const q = starts[Math.floor(rnd(0, starts.length))]; from.set([q[0] + rnd(-.2, .2), q[1], q[2] + rnd(-.2, .2)], i * 3); for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd(); }
  const A = (a, k, norm) => new THREE.InstancedBufferAttribute(a, k, norm);
  add_(instanced(new THREE.PlaneGeometry(2, 2), { aTo: A(pos, 3), aRgb: A(bytes(d.rgb), 3, true), aM: A(bytes(d.misc), 4, false), aFrom: A(from, 3), aS: A(s, 4) }, n), material({
    alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec3 aTo,aRgb,aFrom; attribute vec4 aM,aS; varying vec2 vP; varying vec3 vC; varying float vK,vL,vF;
      vec3 garden(float h){return h<.34?vec3(1.,.16,.42):h<.56?vec3(1.,.42,.08):h<.72?vec3(1.,.50,.55):h<.86?vec3(.55,.14,.95):h<.94?vec3(.15,.35,1.):vec3(1.,.92,.82);}
      void main(){
        float kind=aM.z, late=aM.w/255.;
        float go=LIFT+aS.x*1.5*aS.y, up=ease(go,go+1.7,uT);
        if(uT<go){gl_Position=vec4(2.,2.,2.,1.);return;}
        bool halo=kind==2.||kind==6.;
        float fine=smoothstep(34.,18.,aM.x)*(kind<1.5?1.:0.);
        float at=halo?HALO+late*1.7:kind==3.?NAME+late*1.7:kind==1.?EYES-.9+late*.5:GATHER+late*2.1;
        float here=ease(at,at+(kind==1.?.8:1.75),uT);
        // storm: a slow whirl around the place where she will appear
        vec3 mid=(uG*vec4(0.,-.6,0.,1.)).xyz; float wait=(halo||kind==3.||kind==1.)?ease(GATHER,GATHER+2.2,uT):0.;
        float a=aS.x*6.283+(uT-LIFT)*(1.25-.6*aS.y)+aS.z*2., r=mix(.8+9.2*sqrt(aS.y),6.5+4.*aS.y,wait);
        vec3 st=mid+vec3(cos(a)*r,(aS.z-.5)*15.+sin(uT*.8+aS.w*20.)*.9,sin(a)*r);
        vec3 p=mix(vec3(0.,land(wld(aFrom).xz)-uO.y,0.)+wld(aFrom),st,up); p.y+=sin(up*3.14159)*1.5*aS.w;
        // the place this petal belongs
        vec3 q=aTo; float ang=-aM.y/255.*6.28318;
        if(halo){vec2 c=vec2(-.32,.25);float w=(uT-HALO)*.035*uMove+(1.-here)*1.2;mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w));q.xy=c+R*(q.xy-c);ang=ang+w;}
        if(kind==3.)q.y-=4.95; else q.x+=.16;
        float m=uT*uMove; q.z+=(.045*sin(q.x*1.7+m*1.25)+.03*sin(q.y*2.3-m*.9))*(halo?2.:1.);
        float rad=length(q.xy-vec2(-.4,.7)); q.z+=.04*uBeat*exp(-pow(rad-mod(uT*3.2,6.5),2.)*2.);
        // touch: petals blow away from the finger, then return
        float blown=0.; for(int i=0;i<10;i++){vec4 k=uTouch[i];float g=uT-k.z;if(g<0.||g>3.)continue;vec2 v=q.xy-k.xy;float w=k.w*exp(-dot(v,v)/(.09+.11*aS.w))*smoothstep(0.,.22,g)*(1.-ease(.45+aS.x*.5,1.9+aS.y,g));
          q.xy+=(normalize(v+.001)+(aS.xy-.5)*1.4)*w*(.45+.8*aS.z);q.z+=w*(.4+1.8*aS.w);blown=max(blown,w);}
        vec3 home=(uG*vec4(q,1.)).xyz; p=mix(p,home,here);
        float loose=max(1.-here,blown);
        float size=aM.x/12./100.; float fly=mix(.08,.19,aS.w*aS.w)*(1.-.72*wait); fly*=1.-.45*fine; if(kind==1.)fly*=1.-wait;
        size=mix(fly*mix(.4,1.,up),size,here); if(kind==1.)size*=mix(1.,here,step(GATHER+1.5,uT));
        size*=smoothstep(.5,1.6,length(cameraPosition-p));
        bool flower=kind==3.||kind==4.||kind==6.;
        vec2 e=position.xy*size*(flower?vec2(kind==3.?.72:.95):vec2(.62,.86)); if(!flower)ang-=1.5708;
        e=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*e;
        vec3 ax=normalize(aS.xyz-.5+.001); float tilt=(aS.w-.5)*.7;
        vec3 o=spin(ax,loose*(aS.y*9.+uT*(1.5+2.5*aS.z)))*(vec3(e,0.));
        vec3 nn=spin(ax,loose*(aS.y*9.+uT*(1.5+2.5*aS.z)))*vec3(sin(tilt),0.,cos(tilt));
        o=(uG*vec4(o,0.)).xyz;
        vec3 own=pow(aRgb,vec3(2.2));
        if(kind<1.5&&uX>0.){vec2 im=vec2(aTo.x*100.+500.,430.-aTo.y*100.);float e=im.x<450.?0.:1.;vec2 o=e<.5?vec2(386.,290.):vec2(458.,297.),ctr=e<.5?vec2(416.6,308.8):vec2(493.3,316.9);vec2 u=(im+.5-o)/vec2(64.,48.);
          if(u.x>.01&&u.x<.99&&u.y>.01&&u.y<.99){float row=e*.5;float open=texture2D(uEyes,vec2((u.x+1.)/3.,row+u.y*.5)).r;if(open>.4){vec3 bs=texture2D(uEyes,vec2(u.x/3.,row+u.y*.5)).rgb;vec2 dl=im-ctr-uGaze;float r=length(dl);
            vec2 iu=(dl+13.)/vec2(64.,48.);vec3 ir=texture2D(uEyes,vec2((iu.x+2.)/3.,row+clamp(iu.y,0.,.53)*.5)).rgb;vec3 nw=pow(mix(bs,ir,smoothstep(9.0,8.0,r)),vec3(2.2));own=mix(own,nw,smoothstep(0.,.35,length(uGaze)));}}}
        if(halo&&uSnow>0.){float h=fract(aS.x*17.+aS.y*3.);vec3 lamp=h<.34?vec3(1.,.05,.06):h<.67?vec3(.04,.75,.16):vec3(1.,.72,.22);own=mix(own,lamp*(.55+1.1*pow(.5+.5*sin(uT*2.4+h*40.),2.)),uSnow*.85);}
        vF=fine*here; vC=mix(garden(fract(aS.z*7.31+aS.x*3.))*mix(.45,1.15,aS.w),own,smoothstep(.15,.9,here));
        float lit=.62+.5*abs(dot(nn,normalize(vec3(-.3,.5,.8))));
        float glint=pow(.5+.5*sin(uT*uMove*(1.+aS.x*2.)+aS.y*40.),14.)*.35;
        vL=mix(lit*1.05,(kind==3.?1.25:halo?1.0:1.06)*mix(mix(.93,1.05,aS.w),1.,fine)+(1.-fine)*glint*((halo||kind==3.)?1.:.12),here)*(1.+.10*uBeat);
        vL*=1.+1.1*exp(-pow((uT-EYES-.35-rad*.22)*3.2,2.))*step(kind,1.5);   // a wave of light as her eyes appear
        vC*=1.+uBless*(halo?.5:kind==3.?.2:.10)*vec3(1.15,1.,.8); vP=position.xy; vK=flower?1.:0.; if(kind==3.)vK=2.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.);
      }`,
    fragmentShader: /* glsl */`varying vec2 vP;varying vec3 vC;varying float vK,vL,vF;
      void main(){
        float d,sh; 
        if(vK<.5){d=length(vec2(vP.x*(1.12+.30*vP.y),vP.y));sh=.86+.20*vP.y-.12*exp(-vP.x*vP.x*60.)+.14*smoothstep(.6,.95,d);}
        else{float a=atan(vP.y,vP.x),r=length(vP);d=r/(.60+.40*sqrt(abs(cos(a*2.5))));sh=.72+.42*smoothstep(.1,.8,r);}
        sh=mix(sh,1.,vF*.8); float w=fwidth(d),al=clamp((1.-d)/max(w,.001)+.5,0.,1.);if(al<.02)discard;
        vec3 c=vC*sh; if(vK>.5)c=mix(c,vK>1.5?vec3(1.,.55,.08):vC*1.45,smoothstep(.30,.18,length(vP))*.85);
        gl_FragColor=vec4(c*vL,al);
      }`,
  }), 2);
}


flowers(maps.flowers); butterflies(maps.wing); petals(petalData);
/* ---- the blessing: Mother Mary and Jesus, made of light ---- */
  const FN = figures.n, fp = Float32Array.from(new Int16Array(bytes(figures.pos).buffer), v => v / 30000), fm = bytes(figures.misc), fg = new THREE.BufferGeometry(), fpos = new Float32Array(FN * 3), fs = new Float32Array(FN * 4);
  for (let i = 0; i < FN; i++) { fpos.set([fp[i * 2], fp[i * 2 + 1], fm[i * 2]], i * 3); fs.set([rnd(), rnd(), rnd(), fm[i * 2 + 1] / 20000], i * 4); }
  fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fg.setAttribute('aC', new THREE.BufferAttribute(bytes(figures.rgb), 3, true)); fg.setAttribute('aS', new THREE.BufferAttribute(fs, 4));
  const fu = { uK: U.uB, uPS: U.uPS, uRt: { value: V(1, 0, 0) }, uMary: { value: V() }, uJesus: { value: V() }, uH: { value: 5 }, uUp: { value: V(0, 1, 0) } };
  const holy = new THREE.Points(fg, material({ uniforms: fu, alphaToCoverage: true,
    vertexShader: `attribute vec3 aC;attribute vec4 aS;uniform float uK,uPS,uH;uniform vec3 uMary,uJesus,uUp,uRt;varying vec3 c;varying float a;
      void main(){float who=position.z,s0=21.4+who*.5+aS.x*1.3+(.5-position.y)*.9,in_=ease(s0,s0+2.1,uK),go=34.9+aS.y*1.2+(.5+position.y)*1.3,out_=ease(go,go+2.2,uK);
      vec2 q=position.xy;float t=uT*uMove;q.x+=sin(t*.8+q.y*5.)*.004*(1.-q.y);vec3 b=who<.5?uMary:uJesus;b+=uUp*sin(t*.7+who*2.)*.05;
      vec3 p=b+uRt*q.x*uH+uUp*q.y*uH;float an=aS.x*6.28+uK*1.4;float w=1.-in_;p+=vec3(cos(an)*(.4+aS.z*1.1)*w,0.,sin(an)*w)+uUp*w*(3.+4.*aS.y);
      p+=out_*(vec3(sin(aS.x*40.+uK)*.6,0.,0.)+uUp*(2.5+5.*aS.z));
      vec4 v=viewMatrix*vec4(p,1.);float loose=max(w,out_);a=min(in_*1.6,1.)*(1.-out_);float tw=pow(.5+.5*sin(t*(1.+aS.x*2.)+aS.y*40.),12.);
      c=mix(pow(aC,vec3(2.2))*1.12,vec3(1.,.78,.38)*1.5,clamp(loose*1.3,0.,1.))*(1.+.25*tw);gl_PointSize=max(1.3,uPS*uH*aS.w*mix(1.95,3.2,loose)*a/-v.z);if(a<.02)gl_PointSize=0.;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.,w=fwidth(d);float al=clamp((1.-d)/max(w,.001)+.5,0.,1.);if(al<.02||a<.02)discard;gl_FragColor=vec4(c,al);}` })); holy.frustumCulled = false; holy.renderOrder = 5; group.add(holy);
  const beamMat = who => material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...fu, uC: { value: who ? fu.uJesus.value : fu.uMary.value } },
    vertexShader: `uniform float uH;uniform vec3 uC,uUp,uRt;varying vec2 q;void main(){q=position.xy;vec3 p=uC+uRt*q.x*uH*.95+uUp*(q.y*.5+.32)*uH*1.95;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uK,uT;varying vec2 q;void main(){float on=smoothstep(20.8,23.,uK)*(1.-smoothstep(35.8,38.6,uK));float y=q.y*.5+.5,w=mix(.62,.26,y);float x=q.x/w;
      float b=exp(-x*x*2.2)*smoothstep(0.,.75,y)*(.75+.25*sin(q.x*26.+sin(uT*.4)*2.))*smoothstep(1.,.75,abs(q.x));float halo=exp(-dot(q*vec2(1.,1.75)+vec2(0.,.42),q*vec2(1.,1.75)+vec2(0.,.42))*2.6)*smoothstep(1.,.6,abs(q.x))*smoothstep(-1.,-.7,q.y);
      gl_FragColor=vec4(vec3(1.,.70,.30)*(b*.13+halo*.22)*on,1.);}` });
  for (const who of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), beamMat(who)); m.frustumCulled = false; m.renderOrder = 4; group.add(m); }


/* ---- where it stands, and how it is filmed ---- */
const P0 = V(0, 7.3, -9.6), TILT = .30, S = { t: -9, on: false, free: true, yaw: 0, inv: new THREE.Matrix4() }, a1 = V(), a2 = V(), a3 = V(), m1 = new THREE.Matrix4(), gz = new THREE.Vector2();
const out = (p, q = p) => { const [c, s] = [U.uR.value.x, U.uR.value.y], x = c * p.x + s * p.z, z = -s * p.x + c * p.z; return q.set(x + U.uO.value.x, p.y + U.uO.value.y, z + U.uO.value.z); }, into = (x, z) => { const [c, s] = [U.uR.value.x, U.uR.value.y]; x -= U.uO.value.x; z -= U.uO.value.z; return [c * x - s * z, s * x + c * z]; };
let kick = 0, ti = 0;
return Object.assign(S, {
  group, U, out, into,
  /* choose clear ground near her, with open sky in front */
  plant(x, z, yaw, solids, tall) {
    let best = 1e9, B = [x, z, yaw];
    for (const [r, n] of [[0, 1], [4, 6], [9, 10], [15, 12], [26, 12], [40, 16], [56, 18]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, R = Math.hypot(X, Z), lk = Math.hypot(X - SPOT.lake[0], Z - SPOT.lake[1]); if (R > 50 && (far(X, Z) > 46 || lk < SPOT.lakeR + 17)) continue; let c0 = r * .12 + Math.max(0, 15 - Math.hypot(X - SPOT.pond[0], Z - SPOT.pond[1])) * 2; for (const [sx, sz] of solids) c0 += Math.max(0, 8 - Math.hypot(sx - X, sz - Z)) * 1.2;
      for (let j = 0; j < 16; j++) { const w = yaw + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .39; let c = c0 + Math.ceil(j / 2) * .10; for (const [sx, sz, sr] of solids) { const dx = sx - X, dz = sz - Z, along = -(dx * Math.sin(w) + dz * Math.cos(w)), side = Math.abs(dx * Math.cos(w) - dz * Math.sin(w)), big = sr > .8 ? 10 : 4; if (along > -1 && along < 34) c += Math.max(0, big + along * .34 - side) * (along < 16 ? 2.4 : .8); if (along < 0 && along > -11) c += Math.max(0, big - 1 - side) * 1.5; } if (c < best) { best = c; B = [X, Z, w]; } } }
    [x, z, yaw] = B; U.uO.value.set(x, height(x, z), z); U.uR.value.set(Math.cos(yaw), Math.sin(yaw)); S.yaw = yaw; F.uMoon.value.set(tall ? .10 : .50, tall ? .84 : .60, -.80).normalize().applyAxisAngle(a1.set(0, 1, 0), yaw);
    fu.uUp.value.set(0, Math.cos(TILT), Math.sin(TILT)).applyAxisAngle(a1.set(0, 1, 0), yaw); fu.uRt.value.set(Math.cos(yaw), 0, -Math.sin(yaw)); fu.uH.value = tall ? 4.2 : 6.6; for (const [u, k] of [[fu.uMary, -1], [fu.uJesus, 1]]) out(a2.set(k * (tall ? 3.0 : 7.3), tall ? 6.4 : 6.6, -8.6), u.value); return B;
  },
  begin(t0 = 0) { S.t = t0; S.on = true; S.free = false; group.visible = true; U.uTouch.value.forEach(q => q.set(0, 0, -99, 0)); U.uKick.value.forEach(q => q.set(0, 0, -99, 0)); U.uBless.value = 0; },
  end() { S.on = false; S.free = true; group.visible = false; S.t = -9; },
  update(dt, her, speed, beat, ps) {
    if (!S.on) return; const t = S.t; U.uT.value = t; U.uBeat.value = beat; U.uX.value = smooth(T.wide, T.wide + 2, t); U.uPS.value = ps; const b = t - 20.5; U.uB.value = b; U.uBless.value = smooth(23, 26, b) * (1 - smooth(35, 38, b)); holy.visible = b > 20 && b < 41;
    const [x, z] = into(her.x, her.z); U.uMe.value.set(x, z); const bob = calm ? 0 : Math.sin(t * .5) * .06 * smooth(T.end, T.end + 3, t); m1.makeTranslation(P0.x, P0.y + 1.15 + bob, P0.z); U.uG.value.makeTranslation(U.uO.value.x, U.uO.value.y, U.uO.value.z).multiply(new THREE.Matrix4().makeRotationY(S.yaw)).multiply(m1).multiply(new THREE.Matrix4().makeRotationX(TILT)); S.inv.copy(U.uG.value).invert();
    kick -= dt; if (kick < 0 && t > T.wide && speed > .3 && Math.hypot(x, z) < 11) { kick = .2; const u = U.uKick.value; ti = (ti + 1) % 12; u[ti].set(x, z + .1, t, clamp(speed * .36, .2, 1.1)); }
    // her portrait's eyes follow her through the flowers
    gz.x = lerp(gz.x, t > T.wide ? clamp(x / 4.5, -1, 1) : 0, 1 - Math.exp(-dt * 5)); gz.y = lerp(gz.y, t > T.wide ? -.75 : 0, 1 - Math.exp(-dt * 5)); U.uGaze.value.set(gz.x < 0 ? gz.x * 7.4 : gz.x * 4.6, gz.y > 0 ? -gz.y * 2.3 : -gz.y * 1.9);
  },
  /* the opening: down from above the heart, into the flowers, up with the petals */
  film(pos, look, tall, fov, aspect) {
    const t = S.t, tan = Math.tan(fov * Math.PI / 360), H0 = Math.max(12.2 / tan, 10.9 / (tan * aspect)), s = smooth(-.6, T.land + .3, t), a = (1 - s) * Math.PI * 2, r = lerp(.02, 6.4, Math.pow(s, 1.7)), h = Math.exp(lerp(Math.log(H0), Math.log(1.7), s)), st = (tall ? .6 : 0) * (1 - s);
    pos.set(Math.sin(a) * r, h, Math.cos(a) * r + st); look.set(0, lerp(0, 1.0, s), lerp(-.02, -1, s) + st); const g = smooth(T.land - 1.4, T.lift + 1.2, t), w = smooth(T.land - 1.4, T.land + .6, t);
    pos.lerp(a1.set(Math.sin(g * 3.4) * 1.0, 1.62 + .1 * g, lerp(6.4, tall ? 5.2 : 4.4, g)), w); look.lerp(a2.set(Math.sin(g * 3.4 + .9) * .5, lerp(1.0, 2.6, g * g), lerp(-1, -6.5, g)), w);
    const e = smooth(T.lift - .3, T.gather + 1.1, t), k = smooth(T.wide, T.free, t), z = lerp(tall ? 7.2 : 4.6, tall ? 9.4 : 7.4, k), y = lerp(2.0, 2.15, k), el = lerp(tall ? .28 : .265, tall ? .23 : .205, k); pos.lerp(a1.set(Math.sin(t * .31) * .2, y + Math.sin(t * .23) * .08, z), e); look.lerp(a2.set(0, y + Math.tan(el) * 10, z - 10), e);
    out(pos); out(look); const gy = height(pos.x, pos.z) + .9; if (pos.y < gy) pos.y = gy;
  },
  touch(ray, power) { if (!S.on || S.t < T.eyes + 1.6) return false; const o = a1.copy(ray.origin).applyMatrix4(S.inv), d = a2.copy(ray.direction).transformDirection(S.inv), k = (.3 - o.z) / d.z, x = o.x + d.x * k, y = o.y + d.y * k; if (k < 0 || Math.abs(x) > 4.6 || Math.abs(y) > 6.2) return false; ti = (ti + 1) % 10; U.uTouch.value[ti].set(x, y, S.t, power); return true; },
});
}
