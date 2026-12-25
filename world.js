/* The field: land, sky, grass, flowers, trees, pond. Everything shares one clock and one evening light. */
import * as THREE from 'three';
export const SPOT = { tree: [-19, -25], pond: [25, -19], pondR: 8.4, edge: 74 };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 70425; export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

// the shape of the land, written twice: here for walking, below for drawing
export function height(x, z) {
  const r = Math.hypot(x, z), t = Math.hypot(x - SPOT.tree[0], z - SPOT.tree[1]), p = Math.hypot(x - SPOT.pond[0], z - SPOT.pond[1]);
  let h = 1.15 * Math.sin(x * .052 + .4) * Math.cos(z * .047 - .3) + .55 * Math.sin(x * .113 + 1.7) * Math.sin(z * .097) + 1.7 * Math.exp(-t * t / 150);
  h += (6 + 7 * Math.sin(x * .031 + 2) * Math.cos(z * .027)) * smooth(62, 135, r); const k = Math.exp(-Math.pow(p / 12.5, 4)); return lerp(h, -.95 + .55 * smooth(4, 13, p), k);
}
export const WATER = height(SPOT.pond[0] + SPOT.pondR, SPOT.pond[1]) - .02;
export const LAND = /* glsl */`
  float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  const vec2 TREE=vec2(${SPOT.tree.join('.,')}.),POND=vec2(${SPOT.pond.join('.,')}.);
  float land(vec2 w){float r=length(w),t=length(w-TREE),p=length(w-POND);
    float h=1.15*sin(w.x*.052+.4)*cos(w.y*.047-.3)+.55*sin(w.x*.113+1.7)*sin(w.y*.097)+1.7*exp(-t*t/150.);
    h+=(6.+7.*sin(w.x*.031+2.)*cos(w.y*.027))*ss(62.,135.,r);return mix(h,-.95+.55*ss(4.,13.,p),exp(-pow(p/12.5,4.)));}
  float leg(vec2 p,vec2 a,vec2 b,float k){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);vec2 n=normalize(vec2(-d.y,d.x));return length(p-a-d*t-n*sin(t*6.283)*k);}
  float path(vec2 p){return min(min(leg(p,vec2(0.,7.),TREE+vec2(4.4,3.6),2.),leg(p,vec2(0.,-3.),POND+vec2(-9.6,3.),-1.6)),leg(p,TREE+vec2(5.,2.),POND+vec2(-9.,-3.),2.6))+.35*(noise(p*1.7)-.5);}
`;
const AIR = /* glsl */`
  uniform vec3 uSun,uSunC,uAmb,uZen,uHor,uHaze;uniform float uNight,uDay;
  vec3 dome(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y+.03),.62));c+=uSunC*(1.-uNight)*(.32*pow(s,6.)*(1.-y)+.55*pow(s,60.));return c;}
  vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition);float f=1.-exp(-pow(d/145.,1.35));vec3 v=normalize(w-cameraPosition);vec3 h=uHaze+uSunC*.30*(1.-uNight)*pow(max(dot(v,uSun),0.),5.);return mix(c,h,f*.88);}
`;
const COVER = `float cover(float a){return clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.);}`;

export function makeWorld({ scene, small, U, maps, renderer }) {
  const W = {}, V = (...a) => new THREE.Vector3(...a);
  Object.assign(U, { uT: { value: 0 }, uHer: { value: V() }, uSpeed: { value: 0 }, uSun: { value: V() }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uBed: { value: V() }, uNight: { value: 0 }, uDay: { value: 0 }, uPx: { value: 1 }, uMoon: { value: V(.55, .52, -.65).normalize() } });
  const material = o => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'uniform float uT,uPx,uSpeed;uniform vec3 uHer,uBed;\n' + LAND + AIR + o.vertexShader, fragmentShader: 'uniform float uT;uniform vec3 uHer,uMoon;\n' + LAND + AIR + COVER + o.fragmentShader });
  const inst = (geo, at, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in at) g.setAttribute(k, at[k].isBufferAttribute ? at[k] : new THREE.InstancedBufferAttribute(new Float32Array(at[k]), at[k].length / n)); g.instanceCount = n; return g; };
  const put = (g, m, o = 0) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; scene.add(q); return q; };
  W.material = material; W.inst = inst; W.put = put;

  /* ---- sky, clouds, hills on the horizon ---- */
  put(new THREE.SphereGeometry(420, 48, 28), material({ side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: /* glsl */`varying vec3 d;
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}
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
        gl_FragColor=vec4(c,1.);}` }), -10);

  /* ---- ground ---- */
  {
    const R = 170, nr = small ? 110 : 150, na = small ? 144 : 200, p = [], ix = [];
    for (let i = 0; i <= nr; i++) { const r = R * Math.pow(i / nr, 1.45); for (let j = 0; j < na; j++) { const a = j / na * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x, height(x, z), z); } }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na, c = a + na, d = b + na; ix.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    put(g, material({ side: THREE.DoubleSide, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: /* glsl */`varying vec3 w;void main(){vec2 p=w.xz;float n=noise(p*.09)*.6+noise(p*.31)*.4,f=noise(p*5.)*.5+noise(p*13.)*.5;float d=length(w-cameraPosition);
        vec3 c=mix(vec3(.060,.115,.022),vec3(.150,.195,.040),n)*(.55+.55*f);
        float pt=1.-smoothstep(.55,1.05,path(p));c=mix(c,mix(vec3(.24,.155,.085),vec3(.33,.23,.13),f),pt*.92);
        float pd=length(p-POND);c=mix(c,vec3(.10,.085,.05)*(.6+.6*f),smoothstep(${(SPOT.pondR + 1.1).toFixed(2)},${(SPOT.pondR - .3).toFixed(2)},pd+.5*(noise(p*.9)-.5)));
        // drifts of flowers, seen from far away as colour
        float far=smoothstep(14.,38.,d),k=noise(p*.075+4.),dn=smoothstep(.40,.72,noise(p*.13+11.))*(1.-pt);vec3 fl=k<.36?vec3(.95,.50,.10):k<.48?vec3(.92,.90,.84):k<.60?vec3(.90,.22,.38):k<.74?vec3(.42,.20,.75):vec3(.95,.45,.12);c=mix(c,fl*.62,far*dn*(.30+.45*step(.52,noise(p*3.4))));
        vec3 nn=normalize(cross(dFdx(w),dFdy(w)));if(nn.y<0.)nn=-nn;float l=max(dot(nn,uSun),0.);float sh=exp(-dot(p-uHer.xz,p-uHer.xz)*5.)*.6;float ts=.55*exp(-pow(length((p-TREE)*vec2(1.,.9))/6.6,4.));
        c*=(uAmb*1.15+uSunC*(.35+1.1*l))*(1.-sh)*(1.-ts);gl_FragColor=vec4(air(c,w),1.);}` }));
  }

  /* ---- grass that parts as she walks ---- */
  {
    const n = small ? 26000 : 78000, L = small ? 30 : 44, a = []; for (let i = 0; i < n; i++) a.push(rnd(0, L), rnd(0, L), rnd(), rnd());
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.72, .45, 0, .72, .45, 0, 0, 1, 0], 3)); b.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    W.grass = put(inst(b, { aAt: a }, n), material({ side: THREE.DoubleSide, uniforms: { uL: { value: L } },
      vertexShader: /* glsl */`attribute vec4 aAt;uniform float uL;varying vec3 vW;varying float vY,vR,vD;
        void main(){vec2 c=cameraPosition.xz+(uHer.xz-cameraPosition.xz)*.6;vec2 w=c+mod(aAt.xy-c,uL)-uL*.5;float e=length(w-c)/(uL*.5);
          float pt=path(w),pd=length(w-POND);float keep=smoothstep(.55,1.15,pt)*smoothstep(${SPOT.pondR.toFixed(1)},${(SPOT.pondR + .9).toFixed(1)},pd)*smoothstep(1.,.78,e)*smoothstep(.55,.9,length(w-TREE));
          float tall=noise(w*.16+3.);float cd=length(vec3(w.x,land(w)+.2,w.y)-cameraPosition);float h=(.20+.34*aAt.z*tall+.12*aAt.w)*keep*smoothstep(.35,1.6,cd)*(1.-.62*uBed.z*smoothstep(11.,8.,length(w-uBed.xy)));if(h<.03){gl_Position=vec4(2.,2.,2.,1.);return;}
          float a=aAt.w*6.283;vec2 s=vec2(cos(a),sin(a));vec3 view=normalize(cameraPosition-vec3(w.x,0.,w.y));vec2 face=normalize(vec2(view.z,-view.x));s=normalize(mix(s,face*sign(dot(s,face)+.001),.55));
          float y=position.y,wd=(.013+.010*aAt.z)*(1.+e*2.2);vec3 p=vec3(w.x,land(w),w.y);p.xz+=s*position.x*wd;
          float gust=noise(w*.12-vec2(uT*.55,uT*.25)),wv=sin(uT*(1.6+aAt.z)+w.x*.8+w.y*.5)*.10+gust*.42-.12;vec2 b=vec2(.85,.45)*wv+(aAt.zw-.5)*.5;
          vec2 q=w-uHer.xz;float pr=exp(-dot(q,q)*3.2)*smoothstep(.9,.0,uHer.y-land(uHer.xz));b+=normalize(q+.001)*pr*1.9;float hh=h*(1.-.55*pr);
          p.xz+=b*y*y*hh;p.y+=y*hh*(1.-.22*dot(b,b)*y);vW=p;vY=y;vR=aAt.z;vD=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */`varying vec3 vW;varying float vY,vR,vD;void main(){vec2 p=vW.xz;float n=noise(p*.09)*.6+noise(p*.31)*.4;
        vec3 root=mix(vec3(.030,.065,.012),vec3(.075,.105,.022),n),tip=mix(vec3(.150,.300,.045),vec3(.42,.46,.105),n*.75+.35*vR);vec3 c=mix(root,tip,vY*vY*.55+vY*.45);
        vec3 v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uSun),0.),3.)*vY;float sh=exp(-dot(p-uHer.xz,p-uHer.xz)*4.)*.55*(1.-vY*.5);float ts=.5*exp(-pow(length((p-TREE)*vec2(1.,.9))/6.6,4.));
        c*=(uAmb*1.2+uSunC*(.42+.45*vY+1.7*back))*(1.-sh)*(1.-ts);gl_FragColor=vec4(air(c,vW),1.);}` }));
  }

  /* ---- flowers ---- */
  {
    const n = small ? 5200 : 12500, L = small ? 46 : 66, a = [], b = []; for (let i = 0; i < n; i++) { a.push(rnd(0, L), rnd(0, L), rnd(), rnd()); b.push(rnd(), rnd()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1], 3)); g.setIndex([4, 5, 6, 5, 7, 6, 0, 1, 2, 1, 3, 2]);
    W.flowers = put(inst(g, { aAt: a, aB: b }, n), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.flowers }, uL: { value: L } },
      vertexShader: /* glsl */`attribute vec4 aAt;attribute vec2 aB;uniform float uL;varying vec2 vUv,vP;varying vec3 vW;varying float vK,vS,vR;
        void main(){vec2 c=cameraPosition.xz+(uHer.xz-cameraPosition.xz)*.6;vec2 w=c+mod(aAt.xy-c,uL)-uL*.5;float e=length(w-c)/(uL*.5);float pt=path(w),pd=length(w-POND);
          float dn=smoothstep(.36,.68,noise(w*.13+11.))+.75*smoothstep(2.4,1.2,pt)+.8*smoothstep(${(SPOT.pondR + 3.5).toFixed(1)},${(SPOT.pondR + 1).toFixed(1)},pd)+.7*smoothstep(8.,3.,length(w-TREE))+.05;
          float keep=step(aB.x,dn)*smoothstep(.75,1.1,pt)*smoothstep(${(SPOT.pondR + .5).toFixed(1)},${(SPOT.pondR + 1.1).toFixed(1)},pd)*smoothstep(1.,.86,e)*step(.9,length(w-TREE))*smoothstep(.9,2.3,length(vec3(w.x,land(w)+.35,w.y)-cameraPosition))*(1.-uBed.z*smoothstep(10.5,9.,length(w-uBed.xy)));if(keep<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
          float k=noise(w*.075+4.)+(aB.y-.5)*.20;vK=k<.30?7.:k<.38?0.:k<.45?1.:k<.50?2.:k<.60?(aAt.z<.6?4.:3.):k<.74?(aAt.z<.65?5.:6.):(aAt.z<.5?7.:3.);
          float sz=(vK==7.?.105:vK==1.?.085:vK==2.?.080:vK==6.?.085:.110)*(.75+.65*aAt.w)*keep,h=(.24+.36*aAt.z)*(.7+.3*keep);vec3 root=vec3(w.x,land(w),w.y);
          float gust=noise(w*.12-vec2(uT*.55,uT*.25));vec2 b=vec2(.85,.45)*(gust*.34-.08+.05*sin(uT*2.+aAt.w*40.))+(vec2(aAt.z,aB.y)-.5)*.35;vec2 q=w-uHer.xz;float pr=exp(-dot(q,q)*3.4)*smoothstep(.9,0.,uHer.y-land(uHer.xz));b+=normalize(q+.001)*pr*1.5;h*=1.-.35*pr;
          vec3 top=root+vec3(b.x*h,h*(1.-.18*dot(b,b)),b.y*h);vR=aAt.w;vec3 p;vec3 cam=normalize(cameraPosition-top);
          if(position.z>.5){vec3 s=normalize(cross(cam,vec3(0,1,0)));float y=position.y;p=mix(root,top,y);p.xz-=b*h*(1.-y)*y*.6;p+=s*position.x*.0065*(1.+e*1.5);vS=1.;vP=vec2(position.x,y);vUv=vec2(.5);}
          else{vec3 lean=vec3(b.x*.8+(aB.y-.5)*.9,.85,b.y*.8+(aAt.w-.5)*.9);vec3 n=normalize(mix(lean,cam*1.1,.60));vec3 r=normalize(cross(vec3(0,1,.001),n)),u=cross(n,r);float a=aAt.w*6.283;vec2 z=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;p=top+(r*z.x+u*z.y)*sz*(1.+.25*e)+n*.01;vS=0.;vP=position.xy;vUv=position.xy*vec2(.5,-.5)+.5;}
          vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv,vP;varying vec3 vW;varying float vK,vS,vR;void main(){vec3 v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uSun),0.),3.);vec3 c;float a=1.;
        if(vS>.5){c=mix(vec3(.045,.10,.02),vec3(.14,.26,.05),vP.y)*(uAmb*1.2+uSunC*(.5+back));}
        else{float k=floor(vK+.5);vec2 tl=vec2(mod(k,4.),floor(k/4.)),uv=clamp(vUv,.004,.996);vec4 t=textureGrad(map,(uv+tl)/vec2(4.,2.),dFdx(vUv)/vec2(4.,2.),dFdy(vUv)/vec2(4.,2.));a=cover(t.a);if(a<.02)discard;c=t.rgb/max(t.a,.2);
          float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14)*(.86+.28*vR);c*=(uAmb*1.25+uSunC*(.62+.95*back*(.5+.5*dot(vP,vP))));}
        gl_FragColor=vec4(air(c,vW),a);}` }));
  }

  /* ---- trees ---- */
  const woodMat = material({ vertexShader: `attribute mat4 instanceMatrix2;varying vec3 vN,vW;varying float vS;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;vS=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}`.replace('attribute mat4 instanceMatrix2;', ''),
    fragmentShader: `varying vec3 vN,vW;varying float vS;void main(){float b=noise(vec2(atan(vN.x,vN.z)*5.,vW.y*2.2))*.6+noise(vec2(atan(vN.x,vN.z)*14.,vW.y*7.))*.4;vec3 c=mix(vec3(.085,.055,.036),vec3(.25,.175,.115),b);vec3 v=normalize(cameraPosition-vW);float rim=pow(1.-clamp(dot(v,normalize(vN)),0.,1.),3.);c*=uAmb*1.25+uSunC*(.25+.9*max(dot(normalize(vN),uSun),0.)+1.4*rim*max(-dot(v,uSun),0.));gl_FragColor=vec4(air(c,vW),1.);}` });
  const woodInst = woodMat.clone(); woodInst.uniforms = woodMat.uniforms; woodInst.vertexShader = woodMat.vertexShader.replace('vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal)', 'vec4 w=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal)');
  function grow(o) {                                                  // a trunk that forks until it is thin
    const P = [], N = [], T = [], I = [], tips = [], limb = (a, b, c, r0, r1, seg, sides) => { const base = P.length / 3; for (let i = 0; i <= seg; i++) { const u = i / seg, p = V().copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u), d = V().copy(b).sub(a).multiplyScalar(1 - u).add(V().copy(c).sub(b).multiplyScalar(u)).normalize(), s = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), q = V().crossVectors(s, d), r = lerp(r0, r1, u) * (o.flare && a.y < .05 ? 1 + 1.1 * Math.exp(-u * 9) : 1); for (let j = 0; j < sides; j++) { const g = j / sides * 6.283, k = o.flare && a.y < .05 ? 1 + .16 * Math.sin(g * 5) * Math.exp(-u * 5) : 1, n = V().copy(s).multiplyScalar(Math.cos(g)).addScaledVector(q, Math.sin(g)); P.push(p.x + n.x * r * k, p.y + n.y * r * k, p.z + n.z * r * k); N.push(n.x, n.y, n.z); T.push(j / sides, u); } } for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const x = base + i * sides + j, y = base + i * sides + (j + 1) % sides; I.push(x, x + sides, y, y, x + sides, y + sides); } };
    const go = (a, d, len, r, k) => { const c = V().copy(a).addScaledVector(d, len), m = V().copy(a).lerp(c, .5).add(V(rnd(-1, 1), rnd(0, .6), rnd(-1, 1)).multiplyScalar(len * .14)), e = r * (k ? .62 : .4); limb(a, m, c, r, e, k ? 6 : 4, k > 1 ? 10 : 6); if (!k) { tips.push(c.toArray()); return; } if (k < 2) tips.push(V().copy(m).lerp(c, .6).toArray()); const n = o.fork || 3, t0 = rnd(0, 6.283); for (let i = 0; i < n; i++) { const g = t0 + i / n * 6.283 + rnd(-.4, .4), w = o.wide * rnd(.75, 1.2), q = V(Math.cos(g) * w, 1 - .32 * w + (o.lift || 0), Math.sin(g) * w).normalize().lerp(d, .30).normalize(); go(c, q, len * rnd(.62, .84), e, k - 1); } };
    go(V(0, -.2, 0), V(rnd(-.08, .08), 1, rnd(-.08, .08)).normalize(), o.trunk, o.r, o.depth); if (o.extra) o.extra(limb, tips);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return { g, tips };
  }
  const leafAt = [], leafB = [];                                      // x y z size | sway, tone, kind, crown height
  const crown = (tips, m, n, size, kind) => { const c = V(); tips.forEach(t => c.add(V(...t))); c.multiplyScalar(1 / tips.length); for (const t of tips) for (let i = 0; i < n; i++) { const p = V(t[0] + rnd(-1, 1) * size * .62, t[1] + rnd(-.55, .7) * size * .62, t[2] + rnd(-1, 1) * size * .62), o = clamp(V().copy(p).sub(c).dot(V(-.12, .85, -.5)) / 3.4 + .48, .04, 1.05); p.applyMatrix4(m); leafAt.push(p.x, p.y, p.z, size * rnd(.75, 1.2) * m.getMaxScaleOnAxis()); leafB.push(rnd(0, 6.283), o * rnd(.8, 1.15), kind, 0); } };
  // the old gulmohar with the swing
  const arm = V(3.5, 4.55, 1.15), big = grow({ trunk: 3.0, r: .52, depth: 3, wide: .95, lift: .05, flare: true, extra: (limb, tips) => { limb(V(0, 2.5, 0), V(1.7, 4.15, .4), arm, .24, .13, 9, 9); limb(arm, V(4.6, 4.75, 1.7), V(5.5, 5.2, 1.9), .13, .05, 5, 7); tips.push([5.5, 5.3, 1.9], [4.5, 5.2, 1.5], [3.2, 5.5, .9]); } });
  const ty = height(...SPOT.tree), tm = new THREE.Matrix4().makeTranslation(SPOT.tree[0], ty, SPOT.tree[1]), bw = put(big.g, woodMat); bw.position.set(SPOT.tree[0], ty, SPOT.tree[1]); crown(big.tips, tm, small ? 4 : 6, 1.25, 1); W.arm = arm.clone().applyMatrix4(tm);
  W.solids = [[SPOT.tree[0], SPOT.tree[1], .95]];
  {
    const kinds = [grow({ trunk: 2.6, r: .24, depth: 2, wide: .8 }), grow({ trunk: 3.4, r: .22, depth: 2, wide: .55, lift: .3 }), grow({ trunk: 2.1, r: .28, depth: 2, wide: 1.0 })], lists = [[], [], []];
    const plant = (x, z, s) => { const k = Math.floor(rnd(0, 3)), m = new THREE.Matrix4().compose(V(x, height(x, z), z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd(0, 6.283)), V(s, s * rnd(.92, 1.12), s)); lists[k].push(m); crown(kinds[k].tips, m, small ? 1 : 2, 1.5, rnd() < .16 ? 1 : 0); return [x, z, .34 * s]; };
    for (const [x, z, s] of [[13, 9, 1.1], [-15, 12, 1.25], [34, 6, 1.2], [-37, -7, 1.3], [8, -40, 1.2], [-6, 36, 1.2], [38, -36, 1.3], [-42, -38, 1.35], [46, 22, 1.2], [-30, 34, 1.15], [22, 38, 1.25], [-9, -52, 1.3], [-54, 14, 1.3], [58, -10, 1.3]]) W.solids.push(plant(x, z, s));
    for (let i = 0; i < (small ? 46 : 84); i++) { const a = i / (small ? 46 : 84) * 6.283 + rnd(-.05, .05), r = rnd(78, 124); plant(Math.cos(a) * r, Math.sin(a) * r, rnd(1.2, 2.1)); }
    kinds.forEach((k, i) => { const m = new THREE.InstancedMesh(k.g, woodInst, lists[i].length); lists[i].forEach((q, j) => m.setMatrixAt(j, q)); m.frustumCulled = false; scene.add(m); });
  }
  put(inst(new THREE.PlaneGeometry(2, 2), { aAt: leafAt, aB: leafB }, leafAt.length / 4), material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: maps.leaves } },
    vertexShader: /* glsl */`attribute vec4 aAt,aB;varying vec2 vUv,vP;varying vec3 vW;varying float vT,vK;void main(){vec3 c=aAt.xyz;c.x+=.07*sin(uT*.9+aB.x*3.+c.z*.2);c.y+=.04*sin(uT*1.3+aB.x*5.);vec3 n=normalize(cameraPosition-c),r=normalize(cross(vec3(0,1,0),n)),u=cross(n,r);float a=aB.x+.05*sin(uT*1.1+aB.x*9.);vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;float d=length(cameraPosition-c);
      vec3 p=c+(r*q.x+u*q.y)*aAt.w*smoothstep(.5,2.4,d);vP=q;vUv=position.xy*vec2(.5,-.5)+.5;vT=aB.y;vK=aB.z;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv,vP;varying vec3 vW;varying float vT,vK;void main(){vec2 uv=clamp(vUv,.01,.99);vec4 t=textureGrad(map,vec2((uv.x+vK)*.5,uv.y),dFdx(vUv)*vec2(.5,1.),dFdy(vUv)*vec2(.5,1.));float d=length(vW-cameraPosition);float a=clamp((t.a-mix(.45,.28,smoothstep(15.,70.,d)))/max(fwidth(t.a),.0001)+.5,0.,1.);if(a<.02)discard;
      vec3 c=pow(t.rgb,vec3(1.))*1.05,v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uSun),0.),3.);float side=max(dot(normalize(vec3(uSun.x,0.,uSun.z)),vec3(vP.x*.0+.0,0.,0.)),0.);c*=(uAmb*1.15*(.38+.80*vT)+uSunC*(.06+.85*vT*vT+1.5*back*(.35+.65*vT)));gl_FragColor=vec4(air(c,vW),a);}` }));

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
    uSunC: [C(1.75, 1.02, .46), C(.62, .26, .22), C(.16, .22, .42)], uAmb: [C(.44, .47, .56), C(.27, .25, .42), C(.105, .145, .29)], uZen: [C(.085, .215, .56), C(.045, .07, .24), C(.0045, .007, .044)], uHor: [C(1.02, .50, .20), C(.82, .30, .26), C(.030, .019, .092)], uHaze: [C(.74, .45, .27), C(.34, .20, .29), C(.022, .020, .070)] };
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a6040, 1), sun = new THREE.DirectionalLight(0xffffff, 1), fill = new THREE.DirectionalLight(0xfff1e0, 1); scene.add(hemi, sun, sun.target, fill, fill.target); W.fill = fill; scene.fog = new THREE.FogExp2(0xffffff, .0045);
  const evening = V(-.15, .175, -.97).normalize(), low = V(-.15, -.06, -.98).normalize();
  W.hour = h => {
    const i = Math.min(1, Math.floor(h)), f = h - i, e = f * f * (3 - 2 * f); for (const k in KEY) U[k].value.copy(KEY[k][i]).lerp(KEY[k][i + 1], e); U.uNight.value = smooth(1.05, 1.9, h); U.uDay.value = h;
    U.uSun.value.copy(evening).lerp(low, smooth(0, 1.1, h)).normalize(); if (h > 1.1) U.uSun.value.lerp(U.uMoon.value, smooth(1.35, 1.7, h)).normalize();
    hemi.color.copy(U.uAmb.value).multiplyScalar(5.0); hemi.groundColor.copy(U.uAmb.value).multiply(C(.75, .72, .5)).multiplyScalar(4.4); hemi.intensity = 1; sun.color.copy(U.uSunC.value); sun.intensity = 1.65; sun.position.copy(U.uHer.value).addScaledVector(U.uSun.value, 20); sun.target.position.copy(U.uHer.value); fill.intensity = lerp(2.5, 1.15, clamp(h / 2, 0, 1)); fill.color.setRGB(lerp(1, .72, h / 2), lerp(.90, .78, h / 2), lerp(.78, 1, h / 2)); scene.fog.color.copy(U.uHaze.value); scene.fog.density = .0042;
  };
  return W;
}
