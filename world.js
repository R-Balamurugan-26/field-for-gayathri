/* The field: land, sky, grass, flowers, trees, pond. Everything shares one clock and one evening light. */
import * as THREE from 'three';
import { SHADE, makeShadows, sunlit } from './light.js';
export const SPOT = { tree: [-19, -25], pond: [25, -19], pondR: 8.4, edge: 74, lake: [30, 232], lakeR: 30, bench: [12.6, 201.5] };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 70425; export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

// the valley runs from the field to the mountain lake; far() is the distance from its middle line, road() is where the cycle road lies
export const far = (x, z) => { const [a, b] = SPOT.lake, k = clamp((x * a + z * b) / (a * a + b * b), 0, 1); return Math.hypot(x - a * k, z - b * k); };
export const road = z => 1.5 + 16 * Math.sin((z - 12) * .030) * smooth(12, 70, z) + 26 * smooth(90, 190, z);
export const offRoad = (x, z) => z < 9 || z > 199 ? Math.hypot(x - road(clamp(z, 9, 199)), z - clamp(z, 9, 199)) : Math.abs(x - road(z)) * .88;
const hash = (x, y) => { const f = v => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = f(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
// the peaks stand only where nobody walks, so only this copy knows them
export function peaks(x, z, q = far(x, z)) {
  if (q < 112) return 0; let a = 1, f = .0052, s = 0, w = 1; const bx = x + 40 * noise(x * .006 + 3, z * .006), bz = z + 40 * noise(x * .006, z * .006 + 9);
  for (let i = 0; i < 7; i++) { let n = 1 - Math.abs(noise(bx * f + i * 17.3, bz * f - i * 9.1) * 2 - 1); n *= n; s += n * a * w; w = clamp(n * 1.6, 0, 1); a *= .5; f *= 2.05; }
  return Math.pow(smooth(112, 430, q), 1.15) * (22 + 205 * Math.pow(s / 1.55, 1.35) * (.62 + .52 * smooth(-260, 330, z))) * (1 - .25 * smooth(620, 900, q));
}
// the shape of the land, written twice: here for walking, below for drawing
export function height(x, z) {
  const r = far(x, z), t = Math.hypot(x - SPOT.tree[0], z - SPOT.tree[1]), p = Math.hypot(x - SPOT.pond[0], z - SPOT.pond[1]);
  let h = 1.15 * Math.sin(x * .052 + .4) * Math.cos(z * .047 - .3) + .55 * Math.sin(x * .113 + 1.7) * Math.sin(z * .097) + 1.7 * Math.exp(-t * t / 150);
  h += (6 + 7 * Math.sin(x * .031 + 2) * Math.cos(z * .027)) * smooth(62, 135, r); const dx = x - SPOT.lake[0], dz = z - SPOT.lake[1], d = Math.hypot(dx, dz); h = lerp(h, -1.7 + 1.9 * smooth(24, 37, d), Math.exp(-Math.pow(d / 47, 4))); { const a = Math.atan2(dx, dz), e = d - 1.9 * Math.sin(a * 11 + 1) - 1.1 * Math.sin(a * 26 + 2) - 1.6; h += (29 + 6 * Math.sin(a * 7 + .4) + 2.4 * Math.sin(a * 19)) * (.42 * smooth(32, 35.5, e) + .58 * smooth(37, 41, e)) * smooth(.70, .93, (dx * .26 + dz * .966) / Math.max(d, 1)); } h += peaks(x, z, r);
  const k = Math.exp(-Math.pow(p / 12.5, 4)); return lerp(h, -.95 + .55 * smooth(4, 13, p), k);
}
export const WATER = height(SPOT.pond[0] + SPOT.pondR, SPOT.pond[1]) - .02, LAKE = height(SPOT.lake[0] - SPOT.lakeR * .8, SPOT.lake[1] - SPOT.lakeR * .6) - .02;
export const LAND = /* glsl */`
  float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  const vec2 TREE=vec2(${SPOT.tree.join('.,')}.),POND=vec2(${SPOT.pond.join('.,')}.),MERE=vec2(${SPOT.lake.join('.,')}.);
  float far(vec2 w){return length(w-MERE*clamp(dot(w,MERE)/dot(MERE,MERE),0.,1.));}
  float road(float z){return 1.5+16.*sin((z-12.)*.030)*ss(12.,70.,z)+26.*ss(90.,190.,z);}
  float land(vec2 w){float r=far(w),t=length(w-TREE),p=length(w-POND);
    float h=1.15*sin(w.x*.052+.4)*cos(w.y*.047-.3)+.55*sin(w.x*.113+1.7)*sin(w.y*.097)+1.7*exp(-t*t/150.);
    h+=(6.+7.*sin(w.x*.031+2.)*cos(w.y*.027))*ss(62.,135.,r);vec2 m=w-MERE;float d=length(m);h=mix(h,-1.7+1.9*ss(24.,37.,d),exp(-pow(d/47.,4.)));if(d>30.&&d<60.){float a=atan(m.x,m.y),e=d-1.9*sin(a*11.+1.)-1.1*sin(a*26.+2.)-1.6;h+=(29.+6.*sin(a*7.+.4)+2.4*sin(a*19.))*(.42*ss(32.,35.5,e)+.58*ss(37.,41.,e))*ss(.70,.93,dot(m,vec2(.26,.966))/d);}return mix(h,-.95+.55*ss(4.,13.,p),exp(-pow(p/12.5,4.)));}
  float leg(vec2 p,vec2 a,vec2 b,float k){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);vec2 n=normalize(vec2(-d.y,d.x));return length(p-a-d*t-n*sin(t*6.283)*k);}
  float path(vec2 p){float cz=clamp(p.y,9.,199.);float rd=length(vec2((p.x-road(cz))*.88,p.y-cz))-.85;return min(rd+.30*(noise(p*1.3)-.5),min(min(leg(p,vec2(0.,7.),TREE+vec2(4.4,3.6),2.),leg(p,vec2(0.,-3.),POND+vec2(-9.6,3.),-1.6)),leg(p,TREE+vec2(5.,2.),POND+vec2(-9.,-3.),2.6))+.35*(noise(p*1.7)-.5));}
`;
const AIR = /* glsl */`
  uniform vec3 uSun,uSunC,uAmb,uZen,uHor,uHaze;uniform float uNight,uDay;
  vec3 dome(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y+.03),.62));c+=uSunC*(1.-uNight)*(.32*pow(s,6.)*(1.-y)+.55*pow(s,60.));return c;}
  vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition);float f=1.-exp(-pow(d/430.,1.45));f*=mix(1.,.42,ss(20.,150.,w.y));vec3 v=normalize(w-cameraPosition);float fs=max(dot(v,uSun),0.);vec3 h=uHaze*mix(vec3(.78,.88,1.22),vec3(1.12,1.,.86),fs*fs)+uSunC*.34*(1.-uNight)*pow(fs,6.);h=mix(h,uAmb*.62+uZen*.55+uHor*.10,ss(6.,95.,w.y)*.80);return mix(c,h,f*.84);}
`;
const COVER = `float cover(float a){return clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.);}`;

export function makeWorld({ scene, small, U, maps, renderer }) {
  const W = {}, V = (...a) => new THREE.Vector3(...a);
  Object.assign(U, { uT: { value: 0 }, uHer: { value: V() }, uPup: { value: V(0, -99, -999) }, uCyc: { value: V(0, 0, -999) }, uSpeed: { value: 0 }, uSun: { value: V() }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uBed: { value: V() }, uNight: { value: 0 }, uDay: { value: 0 }, uPx: { value: 1 }, uMoon: { value: V(.55, .52, -.65).normalize() } });
  const SH = W.sh = makeShadows({ renderer, scene, U, small }), GM = [-136, -136, 304, 480]; U.uGm = { value: null }; U.uUp = { value: 1 };
  const material = o => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'uniform float uT,uPx,uSpeed;uniform vec3 uHer,uBed,uPup,uCyc;uniform sampler2D uGm;vec4 gm(vec2 w){return textureLod(uGm,(w-vec2(-136.))/vec2(304.,480.),0.);}\nfloat flat_(vec2 w){vec2 a=w-uPup.xz,b=w-uCyc.xz;return max(exp(-dot(a,a)*7.),exp(-dot(b,b)*2.6)*.85);}\n' + LAND + AIR + SHADE + o.vertexShader, fragmentShader: 'uniform float uT;uniform vec3 uHer,uMoon,uPup,uCyc;\nfloat under(vec2 w){vec2 a=w-uPup.xz,b=w-uCyc.xz;return exp(-dot(a,a)*16.)*.5+exp(-dot(b,b)*4.)*.34;}\n' + LAND + AIR + SHADE + COVER + o.fragmentShader });
  const inst = (geo, at, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in at) g.setAttribute(k, at[k].isBufferAttribute ? at[k] : new THREE.InstancedBufferAttribute(new Float32Array(at[k]), at[k].length / n)); g.instanceCount = n; return g; };
  const put = (g, m, o = 0) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; scene.add(q); return q; };
  W.material = material; W.inst = inst; W.put = put;
  { // the ground, drawn once from above: height, distance to the path, slope
    const lin = renderer.extensions.has('OES_texture_float_linear') && renderer.extensions.has('EXT_color_buffer_float'), t = new THREE.WebGLRenderTarget(small ? 1024 : 2048, small ? 1536 : 3072, { type: lin ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + LAND + 'void main(){vec2 w=v*vec2(304.,480.)-136.;float h=land(w);gl_FragColor=vec4(h,path(w),(h-land(w+vec2(.6,0.)))/.6,(h-land(w+vec2(0.,.6)))/.6);}' })); q.frustumCulled = false; sc.add(q); const o = renderer.getRenderTarget(); renderer.setRenderTarget(t); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(o); q.geometry.dispose(); q.material.dispose(); U.uGm.value = t.texture;
  }

  /* ---- sky, clouds, hills on the horizon ---- */
  put(new THREE.SphereGeometry(420, 48, 28), material({ side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.999999;}`,
    fragmentShader: /* glsl */`varying vec3 d;
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${small ? 4 : 5};i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);vec3 c=dome(v);float y=v.y;
        // the sun, and at night the moon
        float s=dot(v,uSun);c+=vec3(1.,.80,.50)*smoothstep(.99935,.9996,s)*3.*(1.-uNight)*smoothstep(-.03,.0,uSun.y);
        vec3 r=normalize(cross(uMoon,vec3(0,1,0))),u=cross(r,uMoon);vec2 q=vec2(dot(v,r),dot(v,u))/.034;float ds=smoothstep(1.02,.95,length(q))*step(0.,dot(v,uMoon));c+=(vec3(1.,.96,.86)*ds*(1.15-.45*smoothstep(.42,.72,noise(q*1.7+3.)*.6+noise(q*4.+9.)*.4))+vec3(.30,.38,.75)*.28*exp(-acos(clamp(dot(v,uMoon),-1.,1.))*11.))*uNight;
        // stars
        if(y>0.&&uNight>.02){vec2 g=vec2(atan(v.x,v.z)*62.,asin(y)*62.);vec2 i=floor(g);float h=hash(i);vec2 o=fract(g)-.5-(vec2(hash(i+3.),hash(i+7.))-.5)*.7;o.x*=cos(asin(y));float st=step(.80,h)*exp(-dot(o,o)*(90.+500.*hash(i+1.)))*(.5+.5*sin(uT*(1.+3.*h)+h*90.));c+=vec3(.85,.9,1.)*st*uNight*1.1*smoothstep(0.,.18,y)*(1.-ds);}
        // clouds lit from below by the evening sun
        if(y>.015){vec2 p=v.xz/(y+.16)*1.15+vec2(uT*.0045,0.);float n=fbm(p),m=fbm(p*1.1+vec2(.16*uSun.x,.16*uSun.z)*1.6);float a=smoothstep(.50,.80,n)*smoothstep(.015,.14,y)*(1.-.35*smoothstep(.5,1.,y));float lit=clamp(.55+(n-m)*3.6,0.,1.);
          vec3 cl=mix(uHor*.42+uZen*.75,uHor*1.0+uSunC*.42,lit*(.55+.45*pow(max(s,0.),1.5)));c=mix(c,cl,a*.78*(1.-.86*uNight));}
        // three rows of far hills
        vec2 az=normalize(v.xz+.00001);for(int i=0;i<3;i++){float f=float(i);float e=(.075-.018*f)+(.050-.010*f)*(fbm(az*(2.2+1.7*f)+vec2(f*9.+7.,f*3.+5.))-.42)*2.;vec3 hc=mix(uHaze*(.98-.13*f),uZen*.55+uAmb*.10,.18+.20*f);hc+=uSunC*.16*(1.-uNight)*pow(max(s,0.),8.);c=mix(c,hc,smoothstep(e+.0022,e-.0022,y));}
        gl_FragColor=vec4(c,1.);}` }), .8);

  /* ---- ground and mountains ---- */
  {
    const GROUND = material({ side: THREE.DoubleSide, uniforms: { tSo: { value: maps.soil }, tSn: { value: maps.soilN }, tMe: { value: maps.meadow }, tMn: { value: maps.meadowN }, tRo: { value: maps.rock }, tRn: { value: maps.rockN } }, vertexShader: `varying vec3 w,vN;void main(){w=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: /* glsl */`varying vec3 w,vN;uniform sampler2D tSo,tSn,tMe,tMn,tRo,tRn;
        float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
        void main(){vec2 p=w.xz;float n=noise(p*.09)*.6+noise(p*.31)*.4,f=noise(p*5.)*.5+noise(p*13.)*.5;float d=length(w-cameraPosition);
        vec3 nn=normalize(vN);float fine=smoothstep(60.,14.,d),wide=noise(p*.17+20.);
        // meadow floor, and trodden earth where the path runs: the stones stand proud of the grass at its edge
        vec2 m1=p*.46,m2=mat2(.83,.56,-.56,.83)*p*.29+.37;float mk=smoothstep(.35,.65,noise(p*.55));vec3 me=mix(texture2D(tMe,m1).rgb,texture2D(tMe,m2).rgb,mk),mn=mix(texture2D(tMn,m1).rgb,texture2D(tMn,m2).rgb,mk);
        vec3 c=mix(vec3(.050,.098,.018),vec3(.135,.180,.036),n)*mix(vec3(.55+.55*f),me/vec3(.043,.098,.010)*.80,.30+.55*fine);
        vec2 s1=p*.56,s2=mat2(.6,.8,-.8,.6)*p*.37+.61;float sk=smoothstep(.38,.62,noise(p*.41+7.));vec3 so=mix(texture2D(tSo,s1).rgb,texture2D(tSo,s2).rgb,sk),sn=mix(texture2D(tSn,s1).rgb,texture2D(tSn,s2).rgb,sk);
        float pw=path(p),pt=1.-smoothstep(.55,1.05,pw+(mn.b-sn.b)*.42);so*=mix(vec3(1.18,1.22,1.28),vec3(1.62,1.62,1.60),smoothstep(.75,-.35,pw)*(.6+.4*wide));so*=.80+.36*wide;so=mix(so,vec3(dot(so,vec3(.36,.5,.14)))*vec3(1.22,1.,.80),.22);c=mix(c,so,pt*.97);
        vec2 bump=mix((mn.xy-.5)*.9,(sn.xy-.5)*1.5,pt)*smoothstep(38.,6.,d);nn=normalize(nn-vec3(bump.x,0.,-bump.y));float cave=mix(1.,mix(smoothstep(-.1,.75,mn.b),.72+.45*sn.b,pt),fine);
        float pd=length(p-POND);c=mix(c,vec3(.10,.085,.05)*(.6+.6*f),smoothstep(${(SPOT.pondR + 1.1).toFixed(2)},${(SPOT.pondR - .3).toFixed(2)},pd+.5*(noise(p*.9)-.5)));
        float ld=length(p-MERE)+1.6*(noise(p*.35)-.5);c=mix(c,mix(vec3(.21,.18,.14),vec3(.36,.32,.27),f)*(.7+.5*noise(p*2.6)),smoothstep(${(SPOT.lakeR + 4.4).toFixed(1)},${(SPOT.lakeR + 1.2).toFixed(1)},ld));
        // drifts of flowers, seen from far away as colour
        float hill=ss(16.,34.,w.y);float far_=smoothstep(14.,38.,d),k=noise(p*.075+4.),dn=smoothstep(.40,.72,noise(p*.13+11.))*(1.-pt);vec3 fl=k<.36?vec3(.95,.50,.10):k<.48?vec3(.92,.90,.84):k<.60?vec3(.90,.22,.38):k<.74?vec3(.42,.20,.75):vec3(.95,.45,.12);{float q1=noise(p*6.5),q2=noise(p*2.3+5.);float near2=smoothstep(110.,45.,d);float sp=mix(.42,smoothstep(.50,.66,q1),near2)*smoothstep(.30,.62,q2);c=mix(c,fl*.50*(.75+.5*f),far_*dn*sp*.62*(1.-hill));c*=mix(1.,.72+.56*noise(p*vec2(1.7,2.2)),far_*.6*(1.-pt)*(1.-hill));}
        float l;
        // the slopes: forest, then rock, then snow
        float cliff=smoothstep(.80,.62,nn.y);float up=max(hill,cliff*smoothstep(${LAKE.toFixed(2)}+.1,${LAKE.toFixed(2)}+2.2,w.y));if(up>.01){
          float e=.9+.0035*d;float wl=smoothstep(.72,.45,nn.y);vec2 rp=mix(p,vec2(p.x*.92-p.y*.38,w.y*1.25),wl);float a=fbm(p*.055),b0=fbm(rp*.30),bx=fbm((rp+vec2(e,0.))*.30),bz=fbm((rp+vec2(0.,e))*.30);vec3 bn=normalize(nn+vec3(b0-bx,0.,b0-bz)*(1.5/e)*.9*up);
          float st=fbm(vec2(w.y*.22+a*7.,(p.x+p.y)*.03));float ck=smoothstep(.02,.16,abs(fbm(vec2(rp.x*.42,rp.y*.30+a*3.))-.47));float u2=p.x*.92-p.y*.38;if(wl>.01){float fi=fbm(vec2(u2*.85,w.y*.62));st=mix(st,fbm(vec2(w.y*.26+2.2*fbm(vec2(u2*.05,3.)),u2*.035)),wl);ck=mix(ck,smoothstep(0.,.055,abs(fbm(vec2(u2*.36,w.y*.055+2.))-.48)),wl);b0=mix(b0,.18+.75*fi,wl);}vec3 rock=mix(vec3(.070,.064,.072),vec3(.27,.235,.215),st)*(.30+1.05*b0)*mix(.42,1.,ck);rock=mix(rock,vec3(dot(rock,vec3(.36)))*vec3(1.02,1.,.98)+vec3(.02),wl*.65);rock=mix(rock,vec3(.055,.085,.030)*(.6+b0),wl*smoothstep(.50,.72,bn.y+.35*(b0-.5))*.75);
          float tr=noise(p*.42)*.55+noise(p*1.1)*.45;vec3 wood=mix(vec3(.018,.040,.018),vec3(.075,.115,.035),tr)*(.7+.5*a);float line=52.+34.*(a-.45)*2.;
          vec3 m=mix(wood,mix(vec3(.13,.15,.055),vec3(.22,.21,.10),b0),ss(line-14.,line+4.,w.y));m=mix(m,rock,max(ss(line+2.,line+26.,w.y)*.85,smoothstep(.76,.58,bn.y)));
          float sn=ss(74.,112.,w.y+(a-.5)*64.+(bn.y-.62)*44.)*smoothstep(.36,.60,bn.y+.10*b0);{vec2 tu=wl>.5?vec2(p.x*.92-p.y*.38,w.y):p;vec3 k1=texture2D(tRo,tu*.021).rgb,k2=texture2D(tRo,tu*.083+.3).rgb,q1=texture2D(tRn,tu*.021).rgb,q2=texture2D(tRn,tu*.083+.3).rgb;float ro=max(ss(line+2.,line+26.,w.y)*.85,smoothstep(.76,.58,bn.y));m*=mix(vec3(1.),pow(k1/.175*k2/.175,vec3(.62)),ro*.85);vec2 bb=((q1.xy-.5)*1.3+(q2.xy-.5)*.8*smoothstep(260.,60.,d))*ro;bn=normalize(bn+(wl>.5?vec3(.92*bb.x,bb.y*.8,-.38*bb.x):vec3(-bb.x,0.,bb.y))*.8);sn*=mix(1.,smoothstep(.15,.55,q1.b+.25*b0),.65);}
          m=mix(m,vec3(.50,.54,.64)*(.82+.26*b0),sn);
          c=mix(c,m,up);nn=normalize(mix(nn,bn,up));}
        l=max(dot(nn,uLit),0.);float cs=max(exp(-dot(p-uHer.xz,p-uHer.xz)*7.)*.42,under(p)*.75),sh=d<190.?litF(w,.05):1.;
        vec3 sky=uAmb*(1.02+.55*up*(nn.y*.5+.5))*cave;float gl=pow(max(dot(normalize(uLit-normalize(w-cameraPosition)),nn),0.),24.)*pt*.10;c=c*(sky+uSunC*(.11*(1.-.5*up)+mix(1.42,.78,up)*l*sh))*(1.-cs)+uSunC*gl*sh*fine;gl_FragColor=vec4(air(c,w),1.);}` });
    const sheet = (x0, x1, z0, z1, s, skip, skirt) => { const nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s), p = new Float32Array((nx + 1) * (nz + 1) * 3), ix = []; let o = 0;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; p[o++] = x; p[o++] = height(x, z) - (skirt && (!i || !j || i === nx || j === nz) ? 9 : 0); p[o++] = z; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; if (skip && x > skip[0] && x + s < skip[1] && z > skip[2] && z + s < skip[3]) continue; const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return put(g, GROUND, .5); };
    const near = [-136, 168, -136, 344]; W.ground = [sheet(...near, small ? 2.6 : 2, null, true), sheet(-740, 800, -720, 980, small ? 13 : 8.5, near)];
  }

  /* ---- grass that parts as she walks: fine blades close to her, broader ones behind ---- */
  {
    const blade = k => { const P = [], I = []; for (let i = 0; i < k; i++) { const y = i / k, w = 1 - .62 * Math.pow(y, 1.7); P.push(-w, y, 0, w, y, 0); } P.push(0, 1, 0); for (let i = 0; i < k - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(k * 2 - 2, k * 2 - 1, k * 2); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); return b; };
    const G = (n, L, hole, k, wide) => { const a = []; for (let i = 0; i < n; i++) a.push(rnd(0, L), rnd(0, L), rnd(), rnd());
      return put(inst(blade(k), { aAt: a }, n), material({ side: THREE.DoubleSide, uniforms: { uL: { value: L }, uHole: { value: hole }, uWide: { value: wide } },
      vertexShader: /* glsl */`attribute vec4 aAt;uniform float uL,uHole,uWide;varying vec3 vW,vN;varying vec4 vC;varying vec2 vX;
        void main(){vec2 c=cameraPosition.xz+(uHer.xz-cameraPosition.xz)*.7;vec2 w=c+mod(aAt.xy-c,uL)-uL*.5;vec2 ce=floor(w/.42),cc=(ce+.2+.6*vec2(hash(ce),hash(ce+7.)))*.42;w=mix(w,cc,.34*step(aAt.z,.8));float cl=hash(ce+3.);float r=length(w-c),e=r/(uL*.5);
          vec4 g=gm(w);float pt=g.y,pd=length(w-POND);float keep=smoothstep(.60,1.12,pt+(aAt.w-.5)*.35)*smoothstep(${SPOT.pondR.toFixed(1)},${(SPOT.pondR + .9).toFixed(1)},pd)*smoothstep(1.,.80,e)*smoothstep(.55,.9,length(w-TREE));if(uHole>0.)keep*=smoothstep(uHole*.72,uHole,r);
          float tall=noise(w*.16+3.);vec3 root=vec3(w.x,g.x,w.y);float cd=length(root+vec3(0.,.2,0.)-cameraPosition);float stalk=step(.955,aAt.w)*step(.3,tall);float h=(.15+.36*aAt.z*(.35+.65*tall)+.12*cl)*(1.+.75*stalk)*keep*smoothstep(.35,1.5,cd)*(1.-.62*uBed.z*smoothstep(11.,8.,length(w-uBed.xy)));if(h<.03){gl_Position=vec4(2.,2.,2.,1.);return;}
          float a=aAt.w*37.7;vec2 s=vec2(cos(a),sin(a));vec3 view=normalize(cameraPosition-root);vec2 face=normalize(vec2(view.z,-view.x));s=normalize(mix(s,face*sign(dot(s,face)+.001),.45));
          float y=position.y,wd=(.0062+.0050*aAt.z)*uWide*(1.+e*1.1)*(1.-.45*stalk)*(1.+cd*.028);vec3 p=root;
          float gust=noise(w*.12-vec2(uT*.55,uT*.25)),wv=sin(uT*(1.6+aAt.z)+w.x*.8+w.y*.5)*.10+gust*.42-.12;vec2 b=vec2(.85,.45)*wv+(vec2(aAt.z,fract(aAt.w*13.))-.5)*.85+(w-cc)*.9;
          vec2 q=w-uHer.xz;float pr=exp(-dot(q,q)*3.2)*smoothstep(.9,.0,uHer.y-g.x);b+=normalize(q+.001)*pr*1.9;float hh=h*(1.-.55*pr)*(1.-.80*flat_(w));
          float bb=dot(b,b);p.xz+=b*y*y*hh;p.y+=y*hh*(1.-.26*min(bb,2.)*y);vec3 up=normalize(vec3(b.x*y*2.,1.-.4*bb*y,b.y*y*2.)),sd=vec3(s.x,0.,s.y);vN=normalize(cross(sd,up));if(dot(vN,view)<0.)vN=-vN;vN=normalize(vN+sd*position.x*.75+vec3(0.,.55,0.));p.xz+=s*position.x*wd;
          vW=p;vX=vec2(position.x,y);vC=vec4(noise(w*.09)*.6+noise(w*.31)*.4,aAt.z*.6+cl*.4,litV(vec3(w.x,g.x+hh*(.25+.6*y),w.y),.05),stalk+.6*step(.90,cl)*step(.5,aAt.z));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */`varying vec3 vW,vN;varying vec4 vC;varying vec2 vX;void main(){vec2 p=vW.xz;float n=vC.x,y=vX.y;
        vec3 root=mix(vec3(.022,.050,.010),vec3(.055,.082,.018),n),tip=mix(vec3(.120,.265,.034),vec3(.330,.400,.080),n*.7+.42*vC.y);tip=mix(tip,vec3(.52,.42,.18),vC.w*.75*smoothstep(.25,1.,y));vec3 c=mix(root,tip,y*y*.45+y*.55);c*=1.-.22*smoothstep(.30,.0,abs(vX.x))*(1.-y);
        vec3 v=normalize(vW-cameraPosition),nn=normalize(vN);float back=pow(max(dot(v,uLit),0.),2.5)*(.25+.75*y),l=max(dot(nn,uLit),0.),sp=pow(max(dot(normalize(uLit-v),nn),0.),18.)*y;float sh=vC.z*(1.-exp(-dot(p-uHer.xz,p-uHer.xz)*5.)*.4*(1.-y*.6));
        c=c*(uAmb*(.42+.88*y)*(.8+.35*nn.y)+uSunC*(.07+.05*y)+uSunC*sh*(.30+.75*l+2.3*back)*(.30+.70*y))+(uSunC*sp*.075+uAmb*.018*y)*sh;gl_FragColor=vec4(air(c,vW),1.);}` })); };
    const list = small ? [G(17000, 17, 0, 3, 1.5), G(17000, 40, 8.0, 2, 2.6)] : [G(130000, 25, 0, 4, 1), G(120000, 74, 12, 3, 1.75), G(70000, 170, 35, 1, 4.6)]; W.grasses = list; W.grass = { set visible(v) { list.forEach(g => { g.visible = v; }); }, get visible() { return list[0].visible; } };
  }

  /* ---- flowers ---- */
  {
    const n = small ? 5200 : 21000, L = small ? 46 : 88, a = [], b = []; for (let i = 0; i < n; i++) { a.push(rnd(0, L), rnd(0, L), rnd(), rnd()); b.push(rnd(), rnd()); }
    const g = new THREE.BufferGeometry(), P = [], I = [], m = small ? 2 : 4; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) P.push(i / m * 2 - 1, j / m * 2 - 1, 0); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1; I.push(a, b, c, b, c + 1, c); } const o = P.length / 3; P.push(-1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1); I.unshift(o, o + 1, o + 2, o + 1, o + 3, o + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    W.flowers = put(inst(g, { aAt: a, aB: b }, n), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.flowers }, uL: { value: L } },
      vertexShader: /* glsl */`attribute vec4 aAt;attribute vec2 aB;uniform float uL;varying vec2 vUv,vP;varying vec3 vW,vN;varying float vK,vS,vR,vSh;
        void main(){vec2 c=cameraPosition.xz+(uHer.xz-cameraPosition.xz)*.6;vec2 w=c+mod(aAt.xy-c,uL)-uL*.5;float e=length(w-c)/(uL*.5);vec4 g=gm(w);float pt=g.y,pd=length(w-POND);
          float dn=smoothstep(.36,.68,noise(w*.13+11.))+.75*smoothstep(2.4,1.2,pt)+.8*smoothstep(${(SPOT.pondR + 3.5).toFixed(1)},${(SPOT.pondR + 1).toFixed(1)},pd)+.7*smoothstep(8.,3.,length(w-TREE))+.05;
          float keep=step(aB.x,dn)*smoothstep(.75,1.1,pt)*smoothstep(${(SPOT.pondR + .5).toFixed(1)},${(SPOT.pondR + 1.1).toFixed(1)},pd)*smoothstep(1.,.86,e)*step(.9,length(w-TREE))*smoothstep(.9,2.3,length(vec3(w.x,g.x+.35,w.y)-cameraPosition))*(1.-uBed.z*smoothstep(10.5,9.,length(w-uBed.xy)));if(keep<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
          float k=noise(w*.075+4.)+(aB.y-.5)*.20;vK=k<.30?7.:k<.38?0.:k<.45?1.:k<.50?2.:k<.60?(aAt.z<.6?4.:3.):k<.74?(aAt.z<.65?5.:6.):(aAt.z<.5?7.:3.);
          float sz=(vK==7.?.105:vK==1.?.085:vK==2.?.080:vK==6.?.085:.110)*(.75+.65*aAt.w)*keep,h=(.24+.36*aAt.z)*(.7+.3*keep);vec3 root=vec3(w.x,g.x,w.y);
          float gust=noise(w*.12-vec2(uT*.55,uT*.25));vec2 b=vec2(.85,.45)*(gust*.34-.08+.05*sin(uT*2.+aAt.w*40.))+(vec2(aAt.z,aB.y)-.5)*.35;vec2 q=w-uHer.xz;float pr=exp(-dot(q,q)*3.4)*smoothstep(.9,0.,uHer.y-g.x);b+=normalize(q+.001)*pr*1.5;h*=(1.-.35*pr)*(1.-.75*flat_(w));
          vN=vec3(0.,1.,0.);vec3 top=root+vec3(b.x*h,h*(1.-.18*dot(b,b)),b.y*h);vR=aAt.w;vec3 p;vec3 cam=normalize(cameraPosition-top);
          if(position.z>.5){vec3 s=normalize(cross(cam,vec3(0,1,0)));float y=position.y;p=mix(root,top,y);p.xz-=b*h*(1.-y)*y*.6;p+=s*position.x*.0065*(1.+e*1.5);vS=1.;vP=vec2(position.x,y);vUv=vec2(.5);}
          else{vec3 lean=vec3(b.x*.8+(aB.y-.5)*.9,.85,b.y*.8+(aAt.w-.5)*.9);vec3 n=normalize(mix(lean,cam*1.1,.60));vec3 r=normalize(cross(vec3(0,1,.001),n)),u=cross(n,r);float a=aAt.w*6.283;vec2 z=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;float r2=dot(position.xy,position.xy),cup=(vK==1.||vK==5.||vK==6.)?.30:vK==3.?-.16:.20;cup*=.6+.8*aAt.z;float S=sz*(1.+.25*e);p=top+(r*z.x+u*z.y)*S*(1.-.12*r2*cup)+n*(.01+S*cup*(r2-.25));vN=normalize(n-(r*z.x+u*z.y)*cup*1.5);vS=0.;vP=position.xy;vUv=position.xy*vec2(.5,-.5)+.5;}
          vW=p;vSh=litV(top+vec3(0.,.02,0.),.06);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv,vP;varying vec3 vW,vN;varying float vK,vS,vR,vSh;void main(){vec3 v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uLit),0.),3.);vec3 c;float a=1.;
        if(vS>.5){c=mix(vec3(.045,.10,.02),vec3(.14,.26,.05),vP.y)*(uAmb*(.5+.7*vP.y)+uSunC*vSh*(.5+1.4*back)*(.35+.65*vP.y));}
        else{float k=floor(vK+.5);vec2 tl=vec2(mod(k,4.),floor(k/4.)),uv=clamp(vUv,.004,.996);vec4 t=textureGrad(map,(uv+tl)/vec2(4.,2.),dFdx(vUv)/vec2(4.,2.),dFdy(vUv)/vec2(4.,2.));a=cover(t.a);if(a<.02)discard;c=t.rgb/max(t.a,.2);
          float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14)*(.86+.28*vR);vec3 nn=normalize(vN);if(dot(nn,v)>0.)nn=-nn;float r2=dot(vP,vP);c*=mix(.62,1.,smoothstep(.0,.45,r2))*(uAmb*(.95+.35*nn.y)+uSunC*.10+uSunC*vSh*(.34+.62*max(dot(nn,uLit),0.)+1.05*back*(.35+.65*r2)));}
        gl_FragColor=vec4(air(c,vW),a);}` }));
  }

  /* ---- trees ---- */
  const woodMat = material({ vertexShader: `attribute mat4 instanceMatrix2;varying vec3 vN,vW;varying float vS;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;vS=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}`.replace('attribute mat4 instanceMatrix2;', ''),
    fragmentShader: /* glsl */`varying vec3 vN,vW;varying float vS;float bk(vec2 q){float a=noise(q*vec2(5.,1.6)),r=1.-abs(noise(q*vec2(9.,1.1)+a*1.5)*2.-1.);return r*.65+noise(q*vec2(26.,7.))*.35;}
      void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float an=atan(n.x,n.z);vec2 q=vec2(an*1.6,vW.y);float b=bk(q),e=.02;vec3 sd=vec3(n.z,0.,-n.x);float near=smoothstep(30.,6.,length(cameraPosition-vW));n=normalize(n+(sd*(b-bk(q+vec2(e,0.)))+vec3(0.,1.,0.)*(b-bk(q+vec2(0.,e))))*2.2*near);
        vec3 c=mix(vec3(.045,.030,.021),vec3(.255,.190,.135),b*b*.7+b*.3);c=mix(c,vec3(.105,.135,.050),smoothstep(.62,.82,noise(vW.xz*3.+vW.y*1.7))*.45*max(-n.z*.5+.6,0.));float rim=pow(1.-clamp(dot(v,n),0.,1.),3.),sh=litF(vW+n*.05,.12);c*=uAmb*(.75+.45*n.y+.2)+uSunC*(.05+sh*(1.35*max(dot(n,uLit),0.)+.9*rim*max(-dot(v,uLit),0.)));gl_FragColor=vec4(air(c,vW),1.);}` });
  const woodInst = woodMat.clone(); woodInst.uniforms = woodMat.uniforms; woodInst.vertexShader = woodMat.vertexShader.replace('vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal)', 'vec4 w=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal)');
  function grow(o) {                                                  // a trunk that forks until it is thin
    const P = [], N = [], T = [], I = [], tips = [], limb = (a, b, c, r0, r1, seg, sides) => { const base = P.length / 3; for (let i = 0; i <= seg; i++) { const u = i / seg, p = V().copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u), d = V().copy(b).sub(a).multiplyScalar(1 - u).add(V().copy(c).sub(b).multiplyScalar(u)).normalize(), s = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), q = V().crossVectors(s, d), r = lerp(r0, r1, u) * (o.flare && a.y < .05 ? 1 + 1.1 * Math.exp(-u * 9) : 1); for (let j = 0; j < sides; j++) { const g = j / sides * 6.283, k = o.flare && a.y < .05 ? 1 + .16 * Math.sin(g * 5) * Math.exp(-u * 5) : 1, n = V().copy(s).multiplyScalar(Math.cos(g)).addScaledVector(q, Math.sin(g)); P.push(p.x + n.x * r * k, p.y + n.y * r * k, p.z + n.z * r * k); N.push(n.x, n.y, n.z); T.push(j / sides, u); } } for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const x = base + i * sides + j, y = base + i * sides + (j + 1) % sides; I.push(x, x + sides, y, y, x + sides, y + sides); } };
    const go = (a, d, len, r, k) => { const c = V().copy(a).addScaledVector(d, len), m = V().copy(a).lerp(c, .5).add(V(rnd(-1, 1), rnd(0, .6), rnd(-1, 1)).multiplyScalar(len * .14)), e = r * (k ? .62 : .4); limb(a, m, c, r, e, k ? 6 : 4, k > 1 ? 10 : 6); if (!k) { tips.push(c.toArray()); return; } if (k < 2) tips.push(V().copy(m).lerp(c, .6).toArray()); const n = o.fork || 3, t0 = rnd(0, 6.283); for (let i = 0; i < n; i++) { const g = t0 + i / n * 6.283 + rnd(-.4, .4), w = o.wide * rnd(.75, 1.2), q = V(Math.cos(g) * w, 1 - .32 * w + (o.lift || 0), Math.sin(g) * w).normalize().lerp(d, .30).normalize(); go(c, q, len * rnd(.62, .84), e, k - 1); } };
    go(V(0, -.2, 0), V(rnd(-.08, .08), 1, rnd(-.08, .08)).normalize(), o.trunk, o.r, o.depth); if (o.extra) o.extra(limb, tips);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return { g, tips };
  }
  const leafAt = [], leafB = [], leafN = [];                                      // x y z size | sway, tone, kind, crown height
  const crown = (tips, m, n, size, kind) => { const c = V(), e = V(); tips.forEach(t => c.add(V(...t))); c.multiplyScalar(1 / tips.length); c.y -= .35; const w = V().copy(c).applyMatrix4(m), k = m.getMaxScaleOnAxis(); for (const t of tips) for (let i = 0; i < n; i++) { const g = rnd(0, 6.283), y = rnd(-1, 1), R = size * .92 * Math.pow(rnd(), .45), q = Math.sqrt(1 - y * y), p = V(t[0] + Math.cos(g) * q * R, t[1] + y * .72 * R, t[2] + Math.sin(g) * q * R).applyMatrix4(m); e.copy(p).sub(w).normalize(); e.y += .18; e.normalize(); leafAt.push(p.x, p.y, p.z, size * rnd(.62, 1.02) * k); leafB.push(rnd(0, 6.283), rnd(.80, 1.18), kind, k); leafN.push(e.x, e.y, e.z); } };
  // the old gulmohar with the swing
  const arm = V(3.5, 4.55, 1.15), big = grow({ trunk: 3.0, r: .52, depth: 3, wide: .95, lift: .05, flare: true, extra: (limb, tips) => { limb(V(0, 2.5, 0), V(1.7, 4.15, .4), arm, .24, .13, 9, 9); limb(arm, V(4.6, 4.75, 1.7), V(5.5, 5.2, 1.9), .13, .05, 5, 7); tips.push([5.5, 5.3, 1.9], [4.5, 5.2, 1.5], [3.2, 5.5, .9]); } });
  const ty = height(...SPOT.tree), tm = new THREE.Matrix4().makeTranslation(SPOT.tree[0], ty, SPOT.tree[1]), bw = put(big.g, woodMat); bw.position.set(SPOT.tree[0], ty, SPOT.tree[1]); { const q = new THREE.Mesh(big.g, SH.flat); q.position.copy(bw.position); SH.still.add(q); } crown(big.tips, tm, small ? 5 : 11, .92, 1); W.arm = arm.clone().applyMatrix4(tm);
  W.solids = [[SPOT.tree[0], SPOT.tree[1], .95]];
  {
    const kinds = [grow({ trunk: 2.1, r: .25, depth: 3, wide: .82, flare: true }), grow({ trunk: 2.6, r: .23, depth: 3, wide: .58, lift: .28, flare: true }), grow({ trunk: 1.8, r: .29, depth: 3, wide: 1.02, flare: true })], lists = [[], [], []];
    const plant = (x, z, s) => { const k = Math.floor(rnd(0, 3)), m = new THREE.Matrix4().compose(V(x, height(x, z), z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd(0, 6.283)), V(s, s * rnd(.92, 1.12), s)); lists[k].push(m); const nr = far(x, z) < 66 || offRoad(x, z) < 30; crown(kinds[k].tips, m, small ? 1 : nr ? 4 : 2, small ? 1.15 : nr ? .80 : 1.05, rnd() < .16 ? 1 : 0); return [x, z, .34 * s]; };
    for (const [x, z, s] of [[13, 9, 1.1], [-15, 12, 1.25], [34, 6, 1.2], [-37, -7, 1.3], [8, -40, 1.2], [-6, 36, 1.2], [38, -36, 1.3], [-42, -38, 1.35], [46, 22, 1.2], [-30, 34, 1.15], [22, 38, 1.25], [-9, -52, 1.3], [-54, 14, 1.3], [58, -10, 1.3]]) W.solids.push(plant(x, z, s));
    for (let i = 0; i < (small ? 46 : 84); i++) { const a = i / (small ? 46 : 84) * 6.283 + rnd(-.05, .05), r = rnd(78, 124), x = Math.cos(a) * r, z = Math.sin(a) * r, q = rnd(1.2, 2.1); if (offRoad(x, z) > 7) { const o = plant(x, z, q); if (far(x, z) < 92) W.solids.push(o); } }
    for (let i = 0; i < (small ? 26 : 46); i++) { const z = rnd(60, 205), x = road(z) + (rnd() < .5 ? -1 : 1) * rnd(6, 56), q = rnd(1.0, 1.7); if (Math.hypot(x - SPOT.lake[0], z - SPOT.lake[1]) > SPOT.lakeR + 6) W.solids.push(plant(x, z, q)); }
    kinds.forEach((k, i) => { const m = new THREE.InstancedMesh(k.g, woodInst, lists[i].length); lists[i].forEach((q, j) => m.setMatrixAt(j, q)); m.frustumCulled = false; scene.add(m); const q = new THREE.InstancedMesh(k.g, SH.flat, lists[i].length); q.instanceMatrix = m.instanceMatrix; q.frustumCulled = false; SH.still.add(q); });
  }
  {
    const at = `vec3 c=aAt.xyz;c.x+=.07*sin(uT*.9+aB.x*3.+c.z*.2);c.y+=.04*sin(uT*1.3+aB.x*5.);`, g = inst(new THREE.PlaneGeometry(2, 2), { aAt: leafAt, aB: leafB, aN: leafN }, leafAt.length / 4);
    W.leaves = put(g, material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.leaves } },
      vertexShader: /* glsl */`attribute vec4 aAt,aB;attribute vec3 aN;varying vec2 vUv;varying vec3 vW,vN;varying vec3 vT;void main(){${at}float d=length(cameraPosition-c);vec3 v=(cameraPosition-c)/d,n=normalize(v+aN*.55*step(3.,d)),r=normalize(cross(vec3(0,1,0),n)),u=cross(n,r);float a=aB.x+.05*sin(uT*1.1+aB.x*9.);vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        vec3 o=(r*q.x+u*q.y)*aAt.w*smoothstep(.5,2.4,d),p=c+o;vUv=position.xy*vec2(.5,-.5)+.5;vT=vec3(aB.y,aB.z,litV(c+o*.7+aN*.12,.55*aB.w));vN=normalize(aN+normalize(o+.0001)*.55);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv;varying vec3 vW,vN;varying vec3 vT;void main(){vec2 uv=clamp(vUv,.01,.99);vec4 t=textureGrad(map,vec2((uv.x+vT.y)*.5,uv.y),dFdx(vUv)*vec2(.5,1.),dFdy(vUv)*vec2(.5,1.));float d=length(vW-cameraPosition);float a=clamp((t.a-mix(.45,.22,smoothstep(12.,80.,d)))/max(fwidth(t.a),.0001)+.5,0.,1.);if(a<.02)discard;
        vec3 v=normalize(vW-cameraPosition),n=normalize(vN);float hue=noise(vW.xz*.03+3.);vec3 c=t.rgb*vT.x*mix(vec3(1.9,1.75,1.5),vec3(1.12,1.10,1.05),vT.y);c*=mix(mix(vec3(.80,1.,.95),vec3(1.38,1.10,.72),hue),vec3(1.),vT.y);
        float back=pow(max(dot(v,uLit),0.),2.2),l=max(dot(n,uLit)*.75+.25,0.),up=.5+.5*n.y,g=pow(max(dot(normalize(uLit-v),n),0.),14.)*.10*t.g*8.;
        c=c*(uAmb*(.34+1.05*up)+uSunC*vT.z*(1.28*l+1.35*back)+uSunC*.05)+uSunC*g*vT.z*.12;gl_FragColor=vec4(air(c,vW),a);}` }));
    // their shadow: the same sprays, seen from the sun
    SH.still.add(new THREE.Mesh(g, material({ side: THREE.DoubleSide, uniforms: { map: { value: maps.leaves } }, vertexShader: `attribute vec4 aAt,aB;varying vec2 vUv;varying float vK;void main(){vec3 c=aAt.xyz,n=normalize(uLit),r=normalize(cross(vec3(0,1,0),n)),u=cross(n,r);float a=aB.x;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;vUv=position.xy*vec2(.5,-.5)+.5;vK=aB.z;gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*q.x+u*q.y)*aAt.w*.92,1.);}`, fragmentShader: `uniform sampler2D map;varying vec2 vUv;varying float vK;void main(){if(texture2D(map,vec2((clamp(vUv.x,.01,.99)+vK)*.5,vUv.y)).a<.4)discard;gl_FragColor=vec4(1.);}` }))); SH.still.children[SH.still.children.length - 1].frustumCulled = false;
  }

  /* ---- pines on the slopes ---- */
  {
    const P = [], N = [], C = [], I = [], tri = (a, b, c, k0, k1) => { const n = V().subVectors(b, a).cross(V().subVectors(c, a)).normalize(), o = P.length / 3; for (const [q, k] of [[a, k0], [b, k1], [c, k1]]) { P.push(q.x, q.y, q.z); N.push(n.x * .5 + q.x * .5, n.y * .5 + .35, n.z * .5 + q.z * .5); C.push(k); } I.push(o, o + 1, o + 2); };
    const tiers = small ? 8 : 12, arms = small ? 9 : 13; for (let i = 0; i < tiers; i++) { const u = i / tiers, y = .10 + .86 * u, r = .235 * Math.pow(1 - u, .82) + .012, t0 = i * 2.4; for (let j = 0; j < arms; j++) { const g = t0 + j / arms * 6.283, h = 3.1416 / arms * 1.25, rr = r * rnd(.80, 1.18), top = V(0, y + .115 * (1 - u * .55), 0), tip = V(Math.cos(g) * rr, y - .050 * (1 - u) - rnd(0, .012), Math.sin(g) * rr), l = V(Math.cos(g - h) * rr * .55, y + .012, Math.sin(g - h) * rr * .55), q = V(Math.cos(g + h) * rr * .55, y + .012, Math.sin(g + h) * rr * .55); tri(top, tip, l, .12, 1); tri(top, q, tip, .12, 1); } }
    for (let j = 0; j < 5; j++) { const a = j / 5 * 6.283, b = (j + 1) / 5 * 6.283; tri(V(0, .3, 0), V(Math.cos(b) * .020, -.02, Math.sin(b) * .020), V(Math.cos(a) * .020, -.02, Math.sin(a) * .020), -1, -1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I);
    const at = [], want = small ? 330 : 900; for (let i = 0; i < want * 14 && at.length / 4 < want; i++) { const b = i % 5 ? rnd(-140, 175) : rnd(-60, 120), z = i % 5 ? rnd(-140, 350) : rnd(80, 330), q = far(b, z); if (q < 60 || q > 172 || rnd() > smooth(56, 104, q) || offRoad(b, z) < 9) continue; const y = height(b, z); if (y > 74 || Math.abs(height(b + 2, z) - y) > 3.4) continue; if (q < 90) W.solids.push([b, z, .30]); at.push(b, y - .2, z, rnd(5.5, 12.5) * (q < 78 ? .75 : 1)); }
    const pg = inst(g, { aAt: at }, at.length / 4), turn = `attribute vec4 aAt;attribute float aK;varying vec3 vW,vN;varying float vK,vT,vSh;`; const pm = put(pg, material({ side: THREE.DoubleSide, vertexShader: turn + /* glsl */`void main(){float a=aAt.x*7.+aAt.z*3.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 p=position*aAt.w;p.xz=m*p.xz;p.x+=.03*aAt.w*position.y*position.y*sin(uT*.8+aAt.x);vN=normal;vN.xz=m*vN.xz;vK=aK;vT=fract(a*3.7);vW=p+aAt.xyz;vSh=litV(vW+normalize(vN)*.15,.5);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: /* glsl */`varying vec3 vW,vN;varying float vK,vT,vSh;void main(){float g=noise(vW.xz*9.+vW.y*5.);vec3 c=vK<-.5?vec3(.12,.08,.055):mix(vec3(.010,.028,.016),mix(vec3(.050,.115,.045),vec3(.115,.165,.050),vT),clamp(vK,0.,1.)*(.55+.6*g));vec3 n=normalize(vN),v=normalize(vW-cameraPosition);c*=uAmb*(.9+.5*n.y)+uSunC*(.06+vSh*(1.45*max(dot(n,uLit),0.)+.9*pow(max(dot(v,uLit),0.),3.)*max(vK,0.)));gl_FragColor=vec4(air(c,vW),1.);}` }));
    { const q = new THREE.Mesh(pg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `attribute vec4 aAt;void main(){float a=aAt.x*7.+aAt.z*3.;vec3 p=position*aAt.w;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p+aAt.xyz,1.);}`, fragmentShader: `void main(){gl_FragColor=vec4(1.);}` })); q.frustumCulled = false; SH.still.add(q); }
  }

  /* ---- the mountain lake, its waterfall, mist and a bench ---- */
  {
    const [LX, LZ] = SPOT.lake, cube = new THREE.WebGLCubeRenderTarget(small ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(.5, 1500, cube); eye.position.set(LX - 4, LAKE + 1.2, LZ - 8);
    const g = new THREE.CircleGeometry(SPOT.lakeR + 4, 90).rotateX(-Math.PI / 2), w = put(g, material({ transparent: true, uniforms: { env: { value: cube.texture } }, vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: /* glsl */`uniform samplerCube env;varying vec3 vW;float wv(vec2 q,float t){return noise(q+t)+.5*noise(q*2.3-t*1.4)+.25*noise(q*5.1+t*2.);}void main(){vec2 p=vW.xz;float e=.03,t=uT*.45,d=length(vW-cameraPosition);vec2 q=p*1.1;float n0=wv(q,t);vec3 n=normalize(vec3(-(wv(q+vec2(e,0.),t)-n0)/e*.030,1.,-(wv(q+vec2(0.,e),t)-n0)/e*.030));vec2 fp=vec2(MERE)+vec2(.26,.966)*31.;float fd=length(p-fp);n=normalize(n+vec3(0.,0.,1.)*sin(fd*3.2-uT*5.)*.09*exp(-fd*.16));
        vec3 v=normalize(vW-cameraPosition),r=reflect(v,n);r.y=max(abs(r.y),.012);float fr=.06+.94*pow(1.-max(dot(-v,n),0.),3.6);vec3 rr=normalize(vec3(vW.x-(MERE.x-4.),0.,vW.z-(MERE.y-8.))*.9+r*190.);vec3 sky=textureCube(env,rr).rgb;vec3 deep=mix(vec3(.006,.070,.082),vec3(.03,.18,.17),smoothstep(9.,0.,${SPOT.lakeR.toFixed(1)}-length(p-MERE)))*(uAmb*2.3+uSunC*.55);vec3 c=mix(deep,sky,fr);
        float s=max(dot(r,uNight>.5?uMoon:uSun),0.);c+=mix(uSunC,vec3(.6,.7,1.),uNight)*(pow(s,500.)*4.+pow(s,60.)*.22);c+=vec3(.7,.75,.8)*(uAmb*1.6+uSunC*.4)*exp(-fd*.42)*(.4+.6*noise(p*2.+uT*2.));
        float sh=length(p-MERE)+.9*(noise(p*.6)-.5)+.12*sin(uT*.9+noise(p*.4)*9.);float foam=smoothstep(.55,.0,abs(sh-${(SPOT.lakeR + 1.6).toFixed(1)}))*.25*noise(p*4.+uT*.5);c+=foam*(uAmb*1.5+uSunC*.4);gl_FragColor=vec4(air(c,vW),smoothstep(${(SPOT.lakeR + 2.1).toFixed(1)},${(SPOT.lakeR + .9).toFixed(1)},sh)*.98);}` }), 1); w.position.set(LX, LAKE, LZ); W.mere = w;
    // the waterfall follows the cliff down
    const fx = LX + .26 * 32, fz = LZ + .966 * 32, FP = [], FU = [], FI = [], m = 40, sx = .966, sz = -.26; for (let i = 0; i <= m; i++) { const u = i / m, k = 11.5 * Math.pow(1 - u, 1.6), y0 = height(fx + .26 * k, fz + .966 * k), y = Math.max(LAKE - .1, i ? Math.min(y0 + .55, lerp(height(fx + .26 * 11.5, fz + .966 * 11.5) + .5, LAKE - .2, Math.pow(u, 1.25)) + 1.2) : y0 + .35), wd = lerp(2.2, 4.3, u); for (let j = 0; j <= 6; j++) { const s = j / 6 * 2 - 1; FP.push(fx + .26 * (k - 1.1 * u) + sx * s * wd, y, fz + .966 * (k - 1.1 * u) + sz * s * wd - .25 * (1 - s * s)); FU.push(s, u); } }
    for (let i = 0; i < m; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j, b = a + 7; FI.push(a, b, a + 1, a + 1, b, b + 1); } for (let r = 0; r < 6; r++) for (let i = 2; i < m; i++) { const g = Math.max((FP[(i - 1) * 21 + 1] + FP[(i + 1) * 21 + 1]) / 2, height(FP[i * 21 + 9], FP[i * 21 + 11]) + .3); for (let j = 0; j < 7; j++) FP[(i * 7 + j) * 3 + 1] = lerp(FP[(i * 7 + j) * 3 + 1], g, .7); } const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(FP, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(FU, 2)); fg.setIndex(FI);
    put(fg, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec2 q;varying vec3 vW;void main(){q=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: /* glsl */`varying vec2 q;varying vec3 vW;void main(){float y=q.y*5.-uT*(1.25+.2*q.y);float a=noise(vec2(q.x*9.,y*1.3))*.55+noise(vec2(q.x*22.+3.,y*3.2))*.45;float edge=smoothstep(1.,.55,abs(q.x)+.35*(noise(vec2(q.y*9.-uT*1.5,q.x*2.))-.5));float al=edge*smoothstep(.22,.62,a+.22);vec3 c=mix(vec3(.45,.62,.72),vec3(.98,.99,1.),smoothstep(.35,.75,a+.25*q.y));gl_FragColor=vec4(air(c*(uAmb*1.7+uSunC*.75),vW),al*.95);}` }), 3);
    const ms = [], mk = []; for (let i = 0; i < 9; i++) { ms.push(fx - .26 * rnd(0, 6) + rnd(-5, 5), LAKE + rnd(.3, 3), fz - .966 * rnd(0, 6), rnd(3, 6)); mk.push(rnd(), .55); } for (let i = 0; i < (small ? 10 : 20); i++) { const a = rnd(0, 6.283), r = rnd(150, 300), x = LX * .5 + Math.cos(a) * r, z = 110 + Math.sin(a) * r * 1.25; ms.push(x, height(x, z) + rnd(4, 20), z, rnd(40, 80)); mk.push(rnd(), .30); }
    put(inst(new THREE.PlaneGeometry(2, 2), { aAt: ms, aB: mk }, ms.length / 4), material({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 aAt;attribute vec2 aB;varying vec2 q,b;varying vec3 vW;void main(){q=position.xy;b=aB;vec3 c=aAt.xyz;c.x+=sin(uT*.05+aB.x*20.)*aAt.w*.25;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*aAt.w*vec2(aB.y<.5?1.7:1.,aB.y<.5?.42:1.);vW=c;gl_Position=projectionMatrix*v;}`, fragmentShader: `varying vec2 q,b;varying vec3 vW;void main(){float n=noise(q*2.+b.x*50.+uT*.06)*.6+noise(q*5.+b.x*20.-uT*.1)*.4;float d=length(vW-cameraPosition);float a=smoothstep(1.,.1,length(q))*smoothstep(.25,.8,n)*b.y*smoothstep(3.,14.,d);gl_FragColor=vec4(b.y<.5?mix(uHaze*1.15,uAmb*1.1+uSunC*.22,.4):uAmb*1.5+uSunC*.5,a);}` }), 4);
    W.fallAt = [fx, LAKE + 4, fz];
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: .85 }), B = new THREE.Group(), box = (x, y, z, a, b, c, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), wood); o.position.set(x, y, z); o.rotation.x = rx; B.add(o); }; for (const z of [-.15, 0, .15]) box(0, .44, z, 1.7, .035, .13); for (const y of [.66, .82]) box(0, y, -.27, 1.7, .11, .03, -.16); for (const x of [-.7, .7]) { box(x, .22, .13, .07, .44, .07); box(x, .45, -.23, .07, .92, .06, -.12); box(x, .40, 0, .06, .05, .38); }
    B.position.set(SPOT.bench[0], height(...SPOT.bench), SPOT.bench[1]); B.rotation.y = Math.atan2(LX - SPOT.bench[0], LZ + 12 - SPOT.bench[1]); scene.add(B); W.bench = B; W.solids.push([SPOT.bench[0], SPOT.bench[1], .45]);
    W.mirror = renderer => { const off = [W.grass, W.flowers, w]; off.forEach(o => { o.visible = false; }); const u = U.uHer.value.clone(); eye.update(renderer, scene); U.uHer.value.copy(u); off.forEach(o => { o.visible = true; }); W.shine(); }; W.cube = cube.texture;
  }

  /* ---- pond with lotus ---- */
  {
    const w = put(new THREE.CircleGeometry(SPOT.pondR + 1.6, 64).rotateX(-Math.PI / 2), material({ transparent: true,
      vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: /* glsl */`varying vec3 vW;void main(){vec2 p=vW.xz;float e=.02;vec2 q=p*1.6;float t=uT*.35;float n0=noise(q+t)+.5*noise(q*2.3-t*1.4),nx=noise(q+vec2(e,0.)+t)+.5*noise((q+vec2(e,0.))*2.3-t*1.4),ny=noise(q+vec2(0.,e)+t)+.5*noise((q+vec2(0.,e))*2.3-t*1.4);vec3 n=normalize(vec3(-(nx-n0)/e*.035,1.,-(ny-n0)/e*.035));
        vec3 v=normalize(vW-cameraPosition),r=reflect(v,n);r.y=abs(r.y);float fr=.10+.90*pow(1.-max(dot(-v,n),0.),4.);vec3 sky=dome(r);float az=atan(r.x,-r.z);float tr=.10+.06*noise(vec2(az*14.,2.))+.05*noise(vec2(az*40.,5.));sky=mix(uHaze*.30+uAmb*.05,sky,smoothstep(tr-.02,tr+.03,r.y));
        vec3 c=mix(vec3(.012,.045,.040)*(uAmb*2.+uSunC*.6),sky,fr);float s=max(dot(r,uNight>.5?uMoon:uSun),0.);c+=mix(uSunC,vec3(.6,.7,1.),uNight)*(pow(s,420.)*5.+pow(s,60.)*.35);
        float sh=length(p-POND);float a=smoothstep(${(SPOT.pondR + .35).toFixed(2)},${(SPOT.pondR - .7).toFixed(2)},sh+.45*(noise(p*.9)-.5));gl_FragColor=vec4(air(c,vW),a*.97);}` }), 1); w.position.set(SPOT.pond[0], WATER, SPOT.pond[1]);
    const lit = o => new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide, ...o }), pad = new THREE.CircleGeometry(1, 26, .22, 6.0).rotateX(-Math.PI / 2), pads = new THREE.InstancedMesh(pad, lit({ color: 0x3f7a34 }), 30), petal = new THREE.PlaneGeometry(1, 1, 4, 6), pp = petal.attributes.position;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i) + .5; pp.setXYZ(i, x * Math.sin(Math.PI * Math.pow(y, .75)) * .62, y * .92 + .02, .42 * y * y - .30 * y - .5 * x * x * -1 * (1 - y)); } petal.computeVertexNormals();
    const np = 22, lotus = new THREE.InstancedMesh(petal, lit({ color: 0xffffff, roughness: .5, emissive: 0x5a1630, emissiveIntensity: .35 }), 9 * np), hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), lit({ color: 0xffc53a, emissive: 0x8a5200, emissiveIntensity: .5 }), 9), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color();
    for (let i = 0; i < 30; i++) { const a = i * 2.399, r = 1.6 + 5.6 * Math.sqrt((i + .5) / 30), s = rnd(.32, .62); M.compose(V(SPOT.pond[0] + Math.cos(a) * r, WATER + .012 + i * .0006, SPOT.pond[1] + Math.sin(a) * r), Q.setFromEuler(E.set(0, rnd(0, 6.28), 0)), V(s, 1, s)); pads.setMatrixAt(i, M); pads.setColorAt(i, col.setHSL(.29 + rnd(-.03, .02), .45, rnd(.22, .34))); }
    for (let i = 0; i < 9; i++) { const a = i * 2.399 * 1.7 + .6, r = 1.2 + 5.4 * Math.sqrt((i + .5) / 9), s = rnd(.26, .40), c = V(SPOT.pond[0] + Math.cos(a) * r, WATER + .05, SPOT.pond[1] + Math.sin(a) * r); hearts.setMatrixAt(i, M.compose(V(c.x, c.y + s * .24, c.z), Q.identity(), V(s * .17, s * .15, s * .17)));
      for (let j = 0; j < np; j++) { const ring = j < 9 ? 0 : j < 16 ? 1 : 2, k = [9, 7, 6][ring], g = (j - [0, 9, 16][ring]) / k * 6.283 + ring * .4; E.set([1.02, .62, .28][ring], g, 0, 'YXZ'); lotus.setMatrixAt(i * np + j, M.compose(c, Q.setFromEuler(E), V(s * [1, .92, .78][ring], s * [1, .95, .8][ring], s))); lotus.setColorAt(i * np + j, col.setHSL(.93, .75, [.84, .78, .70][ring])); } }
    for (const m of [pads, lotus, hearts]) { m.frustumCulled = false; scene.add(m); }
  }

  /* ---- the light of the hour: 0 golden evening, 1 dusk, 2 night ---- */
  const C = (r, g, b) => new THREE.Color(r, g, b), KEY = {
    uSunC: [C(2.05, 1.26, .62), C(.62, .26, .22), C(.16, .22, .42)], uAmb: [C(.40, .46, .62), C(.27, .25, .42), C(.105, .145, .29)], uZen: [C(.085, .215, .56), C(.045, .07, .24), C(.0045, .007, .044)], uHor: [C(1.02, .50, .20), C(.82, .30, .26), C(.030, .019, .092)], uHaze: [C(.60, .46, .40), C(.34, .20, .29), C(.022, .020, .070)] };
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a6040, 1), sun = new THREE.DirectionalLight(0xffffff, 1), fill = new THREE.DirectionalLight(0xfff1e0, 1); scene.add(hemi, sun, sun.target, fill, fill.target); W.fill = fill; scene.fog = new THREE.FogExp2(0xffffff, .0045);
  const evening = V(-.15, .175, -.97).normalize(), low = V(-.15, -.06, -.98).normalize();
  W.hour = h => {
    const i = Math.min(1, Math.floor(h)), f = h - i, e = f * f * (3 - 2 * f); for (const k in KEY) U[k].value.copy(KEY[k][i]).lerp(KEY[k][i + 1], e); U.uNight.value = smooth(1.05, 1.9, h); U.uDay.value = h;
    U.uSun.value.copy(evening).lerp(low, smooth(0, 1.1, h)).normalize(); if (h > 1.1) U.uSun.value.lerp(U.uMoon.value, smooth(1.35, 1.7, h)).normalize();
    hemi.color.copy(U.uAmb.value).multiplyScalar(5.0); hemi.groundColor.copy(U.uAmb.value).multiply(C(.75, .72, .5)).multiplyScalar(4.4); hemi.intensity = 1; sun.color.copy(U.uSunC.value); sun.intensity = 1.65; sun.position.copy(U.uHer.value).addScaledVector(U.uSun.value, 20); sun.target.position.copy(U.uHer.value); fill.intensity = lerp(2.5, 1.15, clamp(h / 2, 0, 1)); fill.color.setRGB(lerp(1, .72, h / 2), lerp(.90, .78, h / 2), lerp(.78, 1, h / 2)); scene.fog.color.copy(U.uHaze.value); scene.fog.density = .0032;
    U.uUp.value = 1 + .15 * smooth(1.2, 1.9, h); if (h < 1.25) SH.fix(V(-.15, .40, -.91).normalize(), lerp(1, .35, smooth(0, 1.1, h))); else SH.fix(U.uMoon.value, .72 * smooth(1.3, 1.8, h));
  };
  const env = [], pm = new THREE.PMREMGenerator(renderer); let sky = null; W.sunlit = root => sunlit(root, U, env);
  W.shine = () => { const t = pm.fromCubemap(W.cube); for (const [m, k] of env) { m.envMap = t.texture; m.envMapIntensity = k; } if (sky) sky.dispose(); sky = t; };
  return W;
}
