/* Light: the sun's real shadows, a drawn map of the ground, metal that mirrors the sky, soft dark in every corner, and rays through the trees. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V = (...a) => new THREE.Vector3(...a);
export const SHADE = /* glsl */`
  precision highp sampler2DShadow;uniform sampler2DShadow uShS,uShD;uniform mat4 uShSM,uShDM;uniform vec3 uLit;uniform vec4 uShK;
  float tapS(vec3 p,vec2 o){return texture(uShS,vec3(p.xy+o*uShK.yz,p.z));}
  float tapD(vec3 p,vec2 o){return texture(uShD,vec3(p.xy+o*uShK.w,p.z));}
  bool in01(vec3 p){return p.x>.002&&p.x<.998&&p.y>.002&&p.y<.998&&p.z>0.&&p.z<1.;}
  float litV(vec3 w,float b){float s=1.;vec3 p=(uShSM*vec4(w+uLit*b,1.)).xyz;if(in01(p))s=tapS(p,vec2(0.))*.4+.15*(tapS(p,vec2(2.,0.))+tapS(p,vec2(-2.,0.))+tapS(p,vec2(0.,2.))+tapS(p,vec2(0.,-2.)));p=(uShDM*vec4(w+uLit*.02,1.)).xyz;if(in01(p))s*=tapD(p,vec2(0.));return mix(1.,s,uShK.x);}
  float litF(vec3 w,float b){float s=1.;vec3 p=(uShSM*vec4(w+uLit*b,1.)).xyz;if(in01(p)){s=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=tapS(p,vec2(i,j)*1.7)*(i==0?2.:1.)*(j==0?2.:1.);s/=16.;}
    p=(uShDM*vec4(w+uLit*.012,1.)).xyz;if(in01(p)){float d=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)d+=tapD(p,vec2(i,j)*1.6)*(i==0?2.:1.)*(j==0?2.:1.);s*=d/16.;}return mix(1.,s,uShK.x);}
`;
export function makeShadows({ renderer, scene, U, small }) {
  const box = [-136, 168, -136, 344], still = new THREE.Scene(), blank = new THREE.DepthTexture(1, 1); blank.compareFunction = THREE.LessEqualCompare;
  const target = (w, h) => { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const r = new THREE.WebGLRenderTarget(w, h, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); renderer.initRenderTarget(r); return r; };
  const max = Math.min(renderer.capabilities.maxTextureSize, small ? 2048 : 6144), S = target(max, Math.round(max * .62)), D = target(small ? 1024 : 2048, small ? 1024 : 2048), cS = new THREE.OrthographicCamera(), cD = new THREE.OrthographicCamera(-8, 8, 8, -8, 1, 60), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  Object.assign(U, { uShS: { value: S.depthTexture }, uShD: { value: D.depthTexture }, uShSM: { value: new THREE.Matrix4() }, uShDM: { value: new THREE.Matrix4() }, uLit: { value: V(-.15, .40, -.91).normalize() }, uShK: { value: new THREE.Vector4(1, 1 / S.width, 1 / S.height, 1 / D.width) }, uCamW: { value: new THREE.Matrix4() } });
  cD.layers.set(3); let drawn = '';
  const under = (cam, t, sc) => { const o = renderer.getRenderTarget(), a = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(t); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(o); renderer.autoClear = a; };
  return {
    still, flat, S, D,
    cast(root) { root.traverse(o => { if (o.isMesh && !o.userData.noShadow) o.layers.enable(3); }); },
    // trees and pines: drawn once for every place of the sun
    fix(L, k) { U.uLit.value.copy(L); U.uShK.value.x = k; const key = L.toArray().map(x => x.toFixed(3)).join(); if (key === drawn) return; drawn = key;
      const mid = V((box[0] + box[1]) / 2, 2, (box[2] + box[3]) / 2); cS.position.copy(mid).addScaledVector(L, 420); cS.up.set(0, 1, 0); cS.lookAt(mid); cS.updateMatrixWorld(true); const inv = cS.matrixWorld.clone().invert(), p = V(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const x of [box[0], box[1]]) for (const z of [box[2], box[3]]) for (const y of [-2, 26]) { p.set(x, y, z).applyMatrix4(inv); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      Object.assign(cS, { left: x0, right: x1, top: y1, bottom: y0, near: 1, far: 900 }); cS.updateProjectionMatrix(); under(cS, S, still); U.uShSM.value.multiplyMatrices(bias, cS.projectionMatrix).multiply(inv); },
    // everyone who moves: drawn every frame, close to her
    step(at) { if (U.uShK.value.x < .02) return; const L = U.uLit.value, q = V().copy(at), m = V().crossVectors(V(0, 1, 0), L).normalize(), n = V().crossVectors(L, m), e = 16 / D.width; { const a = q.dot(m), b = q.dot(n); q.addScaledVector(m, Math.round(a / e) * e - a).addScaledVector(n, Math.round(b / e) * e - b); }
      cD.position.copy(q).addScaledVector(L, 30); cD.lookAt(q); cD.updateMatrixWorld(true); const f = scene.overrideMaterial, g = scene.fog, b = scene.background, au = renderer.info.autoReset; scene.overrideMaterial = flat; scene.fog = null; under(cD, D, scene); scene.overrideMaterial = f; scene.fog = g; U.uShDM.value.multiplyMatrices(bias, cD.projectionMatrix).multiply(cD.matrixWorld.clone().invert()); },
  };
}
/* everything made of an ordinary material learns about the same shadows */
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
		#if defined( SUNLIT ) && ( UNROLLED_LOOP_INDEX == 0 )
			{ vec3 wp = ( uCamW * vec4( - vViewPosition, 1. ) ).xyz, wn = normalize( mat3( uCamW ) * geometryNormal ); sunK = litF( wp + wn * .018, .02 ); directLight.color *= sunK; }
		#endif`);
export function sunlit(root, U, env) {
  root.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) { if (!m.isMeshStandardMaterial || m.userData.sun) continue; m.userData.sun = true; const was = m.onBeforeCompile, key = was ? was.toString().length + (m.name || '') + (m.side || 0) : '';
    m.defines = { ...(m.defines || {}), SUNLIT: '' }; m.onBeforeCompile = (s, r) => { if (was) was.call(m, s, r); for (const k of ['uShS', 'uShD', 'uShSM', 'uShDM', 'uLit', 'uShK', 'uCamW']) s.uniforms[k] = U[k]; s.fragmentShader = SHADE + 'uniform mat4 uCamW;float sunK=1.;\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 'sun' + key; m.needsUpdate = true;
    const metal = m.userData.metal || (m.metalness > .1 ? 1 : 0) || (m.roughness < .3 ? .6 : 0); if (metal) env.push([m, metal]); } });
}
/* after the picture is drawn: corners grow dark, the sun reaches through the leaves */
const quad = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class LightPass extends Pass {
  constructor(camera, U) {
    super(); this.camera = camera; this.U = U; this.q = new FullScreenQuad(); this.needsSwap = true; const rt = t => new THREE.WebGLRenderTarget(4, 4, { type: t, depthBuffer: false });
    this.a = rt(THREE.HalfFloatType); this.b = rt(THREE.HalfFloatType); this.c = rt(THREE.HalfFloatType); this.d = rt(THREE.HalfFloatType); const M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: quad, fragmentShader: f, depthTest: false, depthWrite: false });
    const Z = `uniform sampler2D tD;uniform vec2 uN;float lz(float d){return uN.x*uN.y/(uN.y-d*(uN.y-uN.x));}`;
    this.ao = M({ tD: { value: null }, uN: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }, Z + /* glsl */`uniform vec2 uP,px;varying vec2 v;vec3 at(vec2 q){float z=lz(texture2D(tD,q).r);return vec3((q*2.-1.)*uP*z,-z);}
      void main(){vec3 p=at(v);if(p.z<-70.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}vec3 r=at(v+vec2(px.x,0.))-p,l=p-at(v-vec2(px.x,0.)),u=at(v+vec2(0.,px.y))-p,d=p-at(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
        float R=mix(.34,1.1,smoothstep(3.,30.,-p.z)),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;vec2 k=R/(-p.z*uP);k=min(k,vec2(.16));
        for(int i=0;i<12;i++){float a=g+float(i)*2.39996,q=sqrt((float(i)+.5)/12.);vec3 w=at(v+vec2(cos(a),sin(a))*q*k*.5)-p;float h=dot(w,w);s+=max(0.,dot(w,n)-.012-.0016*-p.z)/(h+.012)*smoothstep(R*R*1.6,0.,h);}
        gl_FragColor=vec4(clamp(1.-s*R*.42/3.4,0.,1.),-p.z,0.,1.);}`);
    this.soft = M({ t: { value: null }, o: { value: new THREE.Vector2() } }, `uniform sampler2D t;uniform vec2 o;varying vec2 v;void main(){vec4 c=texture2D(t,v);float s=c.r,w=1.;for(int i=-3;i<4;i++){if(i==0)continue;vec4 q=texture2D(t,v+o*float(i));float k=exp(-float(i*i)*.16)*max(0.,1.-abs(q.g-c.g)/(.05*c.g+.02));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.sky = M({ t: { value: null }, tD: { value: null } }, `uniform sampler2D t,tD;varying vec2 v;void main(){float d=texture2D(tD,v).r;vec3 c=min(texture2D(t,v).rgb,vec3(2.2));gl_FragColor=vec4(c*smoothstep(.99985,.99999,d),1.);}`);
    this.ray = M({ t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } }, `uniform sampler2D t;uniform vec2 s;uniform float k;varying vec2 v;void main(){vec2 d=(s-v)*k;float g=k>.1?fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))):.5;vec3 c=vec3(0.);float w=0.;for(int i=0;i<12;i++){float f=(float(i)+g)/12.,q=1.-.55*f;c+=texture2D(t,v+d*f).rgb*q;w+=q;}gl_FragColor=vec4(c/w,1.);}`);
    this.mix = M({ t: { value: null }, tA: { value: null }, tR: { value: null }, uR: { value: V() }, s: { value: new THREE.Vector2() }, as: { value: 1 } }, `uniform sampler2D t,tA,tR;uniform vec3 uR;uniform vec2 s;uniform float as;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;vec2 a=texture2D(tA,v).rg;float o=mix(1.,a.r,.88*smoothstep(75.,18.,a.g));float l=dot(c,vec3(.3,.59,.11));o=mix(o,1.,smoothstep(.55,1.4,l)*.7);c*=mix(vec3(o),vec3(1.),(1.-o)*vec3(.10,.03,.0));vec2 q=(v-s)*vec2(as,1.);c+=texture2D(tR,v).rgb*uR*(.35+.65*exp(-dot(q,q)*1.6));gl_FragColor=vec4(c,1.);}`);
  }
  setSize(w, h) { for (const t of [this.a, this.b]) t.setSize(w >> 1, h >> 1); for (const t of [this.c, this.d]) t.setSize(w >> 2, h >> 2); this.w = w; this.h = h; }
  go(r, m, t) { this.q.material = m; r.setRenderTarget(t); this.q.render(r); }
  render(r, write, read) {
    const c = this.camera, D = read.depthTexture, U = this.U, s = V().copy(U.uSun.value).multiplyScalar(500).add(c.position).project(c), f = V(); c.getWorldDirection(f); const face = f.dot(U.uSun.value), x = s.x * .5 + .5, y = s.y * .5 + .5;
    const A = this.ao.uniforms; A.tD.value = D; A.uN.value.set(c.near, c.far); A.uP.value.set(c.aspect * Math.tan(c.fov * Math.PI / 360), Math.tan(c.fov * Math.PI / 360)); A.px.value.set(1 / this.a.width, 1 / this.a.height); this.go(r, this.ao, this.a);
    const S = this.soft.uniforms; S.t.value = this.a.texture; S.o.value.set(1 / this.a.width, 0); this.go(r, this.soft, this.b); S.t.value = this.b.texture; S.o.value.set(0, 1 / this.a.height); this.go(r, this.soft, this.a);
    const k = Math.max(0, Math.min(1, (face - .15) / .5)) * (1 - .75 * U.uNight.value); if (k > .01) { this.sky.uniforms.t.value = read.texture; this.sky.uniforms.tD.value = D; this.go(r, this.sky, this.c); const R = this.ray.uniforms; R.s.value.set(x, y); R.t.value = this.c.texture; R.k.value = .85; this.go(r, this.ray, this.d); R.t.value = this.d.texture; R.k.value = .85 / 12; this.go(r, this.ray, this.c); }
    const m = this.mix.uniforms; m.t.value = read.texture; m.tA.value = this.a.texture; m.tR.value = this.c.texture; m.s.value.set(x, y); m.as.value = c.aspect; m.uR.value.copy(V(1, .86, .66)).multiplyScalar(k * .30); this.go(r, this.mix, this.renderToScreen ? null : write);
  }
}
