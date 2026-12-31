/* In the air: hot air balloons over the valley, birds that cross the sky together, mist round the waist of the mountains,
   and a small rainbow in the spray of the waterfall. */
import * as THREE from 'three';
import { LAKE } from './world.js';

/* where each balloon hangs: x, height, z, size, colours (0 maroon with a gold heart, 1 green and gold, 2 sunset, 3 blue and white) */
const BALLOONS = [[-34, 40, -78, 5.6, 0], [-52, 50, 128, 6.4, 1], [78, 60, 150, 6.0, 2], [2, 72, 214, 6.6, 0], [92, 48, 40, 5.6, 3]];

export function makeSky({ W, small }) {
  const { material, inst, put } = W, S = {}; let s0 = 40127; const rnd = (a = 0, b = 1) => { s0 = (s0 * 16807) % 2147483647; return a + (b - a) * s0 / 2147483647; };

  /* ---- balloons ---- */
  { const P = [], N = [], K = [], I = [], seg = small ? 32 : 64, R = [[.17, -1.30], [.24, -1.18], [.42, -.97], [.62, -.74], [.80, -.48], [.93, -.20], [.995, .08], [.97, .34], [.86, .60], [.67, .80], [.42, .94], [.18, .995], [.001, 1.01]];
    R.forEach(([r, y], j) => { const a = R[Math.max(0, j - 1)], b = R[Math.min(R.length - 1, j + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty); for (let i = 0; i <= seg; i++) { const g = i / seg * 6.28319; P.push(Math.sin(g) * r, y, Math.cos(g) * r); N.push(Math.sin(g) * ty / l, -tx / l, Math.cos(g) * ty / l); K.push(0); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const add = (g, x, y, z, k) => { g.translate(x, y, z); const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(k); for (const i of g.index.array) I.push(i + o); };
    add(new THREE.BoxGeometry(.21, .17, .21), 0, -1.80, 0, 1); add(new THREE.BoxGeometry(.235, .03, .235), 0, -1.71, 0, 2);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const g = new THREE.BoxGeometry(.007, .43, .007); g.rotateX(z * .06); g.rotateZ(-x * .06); add(g, x * .112, -1.50, z * .112, 2); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); b.setIndex(I);
    const L = small ? BALLOONS.slice(0, 4) : BALLOONS;
    S.balloons = put(inst(b, { aAt: L.flatMap(l => l.slice(0, 4)), aC: L.map(l => l[4]) }, L.length), material({ side: THREE.DoubleSide,
      vertexShader: `attribute float aK;attribute vec4 aAt;attribute float aC;varying vec3 vW,vN,q;varying float vK,vC;
        void main(){float s=aAt.x*.37+aAt.z*.11;q=position;vK=aK;vC=aC;float a=uT*.018+s,sw=.030*sin(uT*.33+s);mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)),t=mat2(cos(sw),sin(sw),-sin(sw),cos(sw));vec3 p=position;p.xz=r*p.xz;p.xy=t*p.xy;vN=normal;vN.xz=r*vN.xz;vN.xy=t*vN.xy;
          vec3 c=aAt.xyz+vec3(13.*sin(uT*.0125+s),2.4*sin(uT*.07+s*2.)+1.1*sin(uT*.19+s),11.*sin(uT*.0098+s*1.7));vW=c+p*aAt.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `varying vec3 vW,vN,q;varying float vK,vC;
        float heart(vec2 p){p.y-=.05;p.x=abs(p.x)*1.05;float y=p.y*1.0-sqrt(max(p.x,0.))*.42;return length(vec2(p.x,y))-.42;}
        void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);vec3 c;float g=atan(q.x,q.z)/6.28319,fire=smoothstep(.62,.95,sin(uT*.42+vC*2.6+vW.x*.01))*(.85+.15*sin(uT*31.));
          if(vK<.5){float u=g*16.,f=fract(u),e=abs(f-.5)*2.;vec3 t=normalize(vec3(cos(atan(vN.x,vN.z)),0.,-sin(atan(vN.x,vN.z))));n=normalize(n+t*(f-.5)*.62);
            vec3 A=vC<.5?vec3(.250,.012,.030):vC<1.5?vec3(.010,.135,.060):vC<2.5?vec3(.86,.20,.035):vec3(.035,.12,.30),B=vC<.5?vec3(.62,.36,.085):vC<1.5?vec3(.58,.37,.10):vC<2.5?vec3(.95,.62,.10):vec3(.60,.60,.57);
            float alt=step(.5,fract(u*.5));c=vC<.5?A:mix(A,B,alt);if(vC>1.5&&vC<2.5)c=mix(vec3(.34,.030,.075),mix(vec3(.55,.13,.030),vec3(.62,.38,.085),smoothstep(.0,.75,q.y)),smoothstep(-.9,.1,q.y+.10*(1.-e)));
            float zz=abs(fract(u)-.5)*.16;float band=smoothstep(.012,.0,abs(q.y+.52-zz)-.030)+smoothstep(.012,0.,abs(q.y-.70+zz)-.026);c=mix(c,B,min(band,1.)*step(vC,1.5));
            if(vC<.5){vec2 h=vec2((fract(g*2.+.5)-.5)*3.1416,q.y-.10)*1.25;c=mix(c,B,smoothstep(.02,-.02,heart(h)));}
            c*=1.-.42*smoothstep(.86,1.,e);c*=.90+.16*noise(vec2(u*3.,q.y*9.));c*=1.-.22*smoothstep(.03,.0,abs(fract(q.y*4.)-.5));c*=mix(.62,1.,smoothstep(-1.28,-.95,q.y));}
          else c=vK<1.5?vec3(.20,.105,.042)*(.72+.45*step(.5,fract(q.y*46.+floor((q.x+q.z)*60.)*.5))):vec3(.09,.045,.02);
          if(dot(n,v)<0.)n=-n;float l=max(dot(n,uLit),0.),thru=vK<.5?pow(max(dot(-v,uSun),0.),2.)*.55+.10:0.;vec3 o=c*(uAmb*skyR(n)*mix(.62,1.05,smoothstep(-.8,.7,n.y))+uSunC*(l*l*.35+l*.72+thru));
          if(vK<.5)o+=c*vec3(3.0,1.35,.45)*fire*(.10+1.15*uNight)*smoothstep(1.05,-1.25,q.y)+c*vec3(.9,.42,.15)*uNight*.35;
          float d=length(vW-cameraPosition);vec3 a=air(o,vW);gl_FragColor=vec4(mix(a,o,.35*uNight),1.);}` })); }

  /* ---- a flock on its way home, in a loose V ---- */
  { const n = small ? 13 : 19, a = []; for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2), d = i % 2 ? 1 : -1; a.push(d * k * 2.7 + rnd(-.5, .5), rnd(-.7, .7), -k * 2.3 + rnd(-.6, .6), rnd()); }
    const P = [], I = [0, 1, 2, 1, 3, 2]; P.push(0, 0, .62, .055, 0, 0, -.055, 0, 0, 0, 0, -.42); for (const k of [-1, 1]) { const o = P.length / 3; P.push(0, .02, .17, 0, .02, -.14, k * .62, .02, .20, k * .56, .02, -.08, k * 1.18, .02, -.10); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    S.flock = put(inst(g, { aAt: a }, n), material({ side: THREE.DoubleSide, vertexShader: `attribute vec4 aAt;varying vec3 vW;varying float y;
        void main(){float T=uT+22.,lap=floor(T/84.),s=fract(T/84.)*620.-310.,h=hash(vec2(lap,3.));if(uNight>.5){gl_Position=vec4(2.,2.,2.,1.);return;}float a=1.05+(h-.5)*1.1+step(.5,hash(vec2(lap,9.)))*3.14159+.10*sin(uT*.07);vec2 f=vec2(sin(a),cos(a)),r=vec2(f.y,-f.x);
          float ph=uT*(7.2+aAt.w)+aAt.w*17.-abs(aAt.x)*.5,gl=smoothstep(.1,.6,sin(uT*.5+aAt.w*3.)),w=abs(position.x);vec3 p=position;float fl=mix(sin(ph),.22,gl*.8),tip=mix(sin(ph-.9),.30,gl*.8);p.y+=min(w,.6)*fl*.62+max(w-.6,0.)*tip*.95;p.x*=1.-.10*abs(fl);p*=1.05;p.y-=.04*sin(ph);y=position.x;
          vec3 o=vec3(aAt.x+.7*sin(uT*.4+aAt.w*9.),aAt.y+.6*sin(uT*.31+aAt.w*20.),aAt.z+.5*sin(uT*.23+aAt.w*5.));vec2 c=vec2(12.,70.)+f*s;vW=vec3(c.x,64.+18.*h+5.*sin(s*.012),c.y)+vec3(r.x*(o.x+p.x)+f.x*(o.z+p.z),o.y+p.y,r.y*(o.x+p.x)+f.y*(o.z+p.z));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `varying vec3 vW;varying float y;void main(){vec3 c=mix(vec3(.10,.085,.085),vec3(.24,.21,.20),smoothstep(.2,.9,abs(y)));gl_FragColor=vec4(air(c*(uAmb*1.1+uSunC*.30),vW),1.);}` })); }

  /* ---- mist that hangs round the waist of the mountains and moves on slowly ---- */
  { const a = [], b = [], n = small ? 9 : 17; for (let i = 0; i < n; i++) { const g = (i + rnd(-.3, .3)) / n * 6.283, r = rnd(168, 225), x = 15 + Math.sin(g) * r, z = 110 + Math.cos(g) * r * 1.22; a.push(x, rnd(26, 58), z, rnd(58, 98)); b.push(rnd(), rnd(.55, .80)); }
    S.mist = put(inst(new THREE.PlaneGeometry(2, 2), { aAt: a, aB: b }, n), material({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 aAt;attribute vec2 aB;varying vec2 q,b;varying vec3 vW;void main(){q=position.xy;b=aB;vec3 c=aAt.xyz;c.xz+=normalize(vec2(c.z-110.,15.-c.x))*22.*sin(uT*.011+aB.x*6.283);c.y+=2.*sin(uT*.03+aB.x*30.);vec3 s=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));vW=c+s*position.x*aAt.w+vec3(0.,position.y*aAt.w*(.13+.08*aB.x),0.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `varying vec2 q,b;varying vec3 vW;void main(){vec2 p=vec2(q.x*3.2,q.y*1.1)+b.x*50.;float n=noise(p+vec2(uT*.022,0.))*.55+noise(p*2.3-vec2(uT*.03,0.))*.30+noise(p*5.1)*.15;float top=q.y+.55*(noise(vec2(q.x*4.+b.x*9.,uT*.02))-.5);float a=smoothstep(1.,.25,abs(q.x))*smoothstep(.62,-.25,top)*smoothstep(-1.,-.35,q.y)*smoothstep(.22,.66,n)*b.y;vec3 v=normalize(vW-cameraPosition);float f=pow(max(dot(v,uSun),0.),3.);vec3 c=mix(uHaze*1.12+uAmb*.35,uAmb*1.15+uSunC*.30,.55+.35*q.y)+uSunC*.30*f*(1.-uNight);gl_FragColor=vec4(c,a*(1.-.45*uNight));}` }), 3.5); }

  /* ---- the bow in the spray: it stands there because the sun is behind whoever looks at the fall ---- */
  { const [x, , z] = W.fallAt, g = new THREE.PlaneGeometry(26, 13); g.translate(0, 6.5, 0); g.rotateY(Math.atan2(-.26, -.966));
    S.bow = put(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 q;void main(){q=vec2((uv.x-.5)*26.,uv.y*13.);gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(${(x - .26 * 9).toFixed(2)},${(LAKE - .2).toFixed(2)},${(z - .966 * 9).toFixed(2)}),1.);}`,
      fragmentShader: `varying vec2 q;void main(){float r=length(q-vec2(1.5,-3.4)),x=(r-11.2)/2.0;vec3 s=clamp(vec3(smoothstep(.45,.80,x)+.3*smoothstep(.2,.0,x),smoothstep(.18,.48,x)*smoothstep(.98,.66,x),smoothstep(.54,.24,x)),0.,1.)*smoothstep(0.,.16,x)*smoothstep(1.,.84,x);float n=noise(q*.42+vec2(uT*.10,-uT*.42))*.6+noise(q*1.1-vec2(0.,uT*.8))*.4;gl_FragColor=vec4(s*.27*smoothstep(.22,.70,n)*smoothstep(0.,1.2,q.y)*smoothstep(12.5,8.,abs(q.x))*(1.-uNight)*smoothstep(1.,.3,uDay),1.);}` }), 5); }
  { const m = W.mirror; W.mirror = r => { S.bow.visible = S.flock.visible = false; m(r); S.bow.visible = S.flock.visible = true; }; }
  return S;
}
