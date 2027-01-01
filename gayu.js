/* Gayathri: her 3D body and bones, and how she moves.
   Walking, running, standing and the Bharatanatyam steps are recorded human movement (moves.bin);
   sitting, reaching, lifting and jumping are poses blended on top. */
import * as THREE from 'three';
import { makeSteps, LONG } from './steps.js';
import { FACE, faceUniforms, makeLashes, makeStrands, makeActor } from './moods.js';
import { SPIN, SPIN_N, SPIN_P } from './twirl.js';
import { HEM, HEM_P, CURL, CURL_V, addChains, reweigh, makeCloth } from './cloth.js';
const bytes = s => s, i16 = s => new Int16Array(bytes(s).buffer);
export const SWAY = { value: new THREE.Vector4() };
/* silk: green thread one way and gold the other, so it changes as she turns; the zari shines like metal */
function silkMat(map, lie, two) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .60, metalness: 0, side: two ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.tLie = { value: lie };
    /* fine folds that fall with the cloth: many on the skirt, a few long ones down the pallu; they melt away before they could shimmer */
    s.uniforms.uSway = SWAY; s.uniforms.uSpin = SPIN; s.uniforms.uHem = HEM;
    const FOLD = `vec2 fold_(vec3 p){${two ? `float a=(p.x*1.5+p.z*.6)*150.+1.6*sin(p.y*5.+p.x*9.);float k=smoothstep(1.16,1.02,p.y);return vec2(sin(a)*.55+.30*sin(a*2.3+1.7),a)*vec2(k*.00135,1.);` : `float g=atan(p.x,p.z),k=smoothstep(.86,.70,p.y)*(.45+.55*smoothstep(.70,.15,p.y)),a=g*34.+1.9*sin(g*5.+p.y*2.2)+.9*sin(p.y*7.+g*11.);float lo=(sin(g*13.+1.2*sin(p.y*4.+g*3.))+.5*sin(g*21.+2.))*.0052*smoothstep(.62,.12,p.y);return vec2((sin(a)*.60+.28*sin(a*2.17+.8))*k*.00215+lo,a);`}}\n`;
    s.vertexShader = 'varying vec3 vRest;uniform vec4 uSway,uSpin,uHem;\n' + FOLD + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (two ? '{float rk=smoothstep(1.02,.40,position.y)*(.0045+.0085*min(uSway.x,1.)),ra=position.y*15.+position.x*9.+uSway.z*2.4;objectNormal=normalize(objectNormal-vec3(9.,15.,0.)*rk*cos(ra));}' : SPIN_N)).replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest=position;${two ? 'transformed+=objectNormal*(.0022*sin(position.y*31.+position.x*40.+uSway.z*1.3)+.0035*uSway.x*sin(position.y*17.-uSway.z*3.))*smoothstep(1.05,.5,position.y);{float rk=smoothstep(1.02,.40,position.y)*(.0045+.0085*min(uSway.x,1.)),ra=position.y*15.+position.x*9.+uSway.z*2.4;transformed+=objectNormal*rk*sin(ra);}' : 'if(position.y<.80){transformed+=objectNormal*fold_(position).x*1.25;float hm=smoothstep(.62,.05,position.y),g=atan(position.x,position.z);transformed+=objectNormal*hm*(.0025*sin(g*5.+uSway.z*1.1)+uSway.x*.0085*sin(g*4.-uSway.z*4.+position.y*7.)+uSway.y*.010*sin(g+1.));}' + HEM_P + SPIN_P}`);
    s.fragmentShader = `uniform sampler2D tLie;varying vec3 vRest;float zg=1.;\n` + FOLD + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `
      vec3 lie=texture2D(tLie,vMapUv).rgb;float zr=clamp((lie.b-.28)/.72,0.,1.),sk=smoothstep(.06,.20,lie.b);vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);vec2 uX=dFdx(vMapUv),uY=dFdy(vMapUv);
      vec3 n0=normalize(vNormal)*faceDirection;float dt=uX.x*uY.y-uX.y*uY.x;vec3 Tu=(pX*uY.y-pY*uX.y)*sign(dt),Tv=(pY*uX.x-pX*uY.x)*sign(dt);Tu-=n0*dot(n0,Tu);Tv-=n0*dot(n0,Tv);Tu/=max(length(Tu),1e-9);Tv/=max(length(Tv),1e-9);
      vec2 sl=(lie.rg*255.-128.)/127.*1.6;normal=normalize(n0-(Tu*sl.x+Tv*sl.y)*${two ? '1.0' : '1.05'}*(${two ? 'faceDirection' : '1.'}));
      float fv=0.;{vec2 fo=fold_(vRest);float fw=fwidth(fo.y),fk=smoothstep(1.5,.45,fw)*smoothstep(7.,2.5,length(vViewPosition));if(fk>.01){float hx=dFdx(fo.x),hy=dFdy(fo.x);vec3 r1=cross(pY,normal),r2=cross(normal,pX);float de=dot(pX,r1);normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2)*fk${two ? '' : '*1.15'});fv=clamp(-fo.x*560.,0.,1.)*fk;}}diffuseColor.rgb*=1.-.40*fv;
      // threads over and under each other, uneven as hand woven silk is; gold thread glitters by itself
      {vec2 wv=vMapUv*vec2(1280.,1152.);float wf=max(fwidth(wv.x),fwidth(wv.y)),wk=smoothstep(.62,.22,wf);float sl=cn_(vMapUv*vec2(46.,820.))*.5+cn_(vMapUv*vec2(900.,60.))*.5;float on_=max(sk,zr);diffuseColor.rgb*=mix(1.,.86+.28*sl,.75*on_*smoothstep(3.,.8,wf));wk*=on_;diffuseColor.rgb*=mix(mix(vec3(.93,.89,.87),vec3(1.05,1.03,1.01),cn_(vRest.xy*34.+vRest.z*21.)),vec3(1.),on_);if(wk>.01){float a1=sin(wv.x*6.2832),a2=sin(wv.y*6.2832),ov=step(0.,a1*a2);normal=normalize(normal+(Tu*cos(wv.x*6.2832)*mix(.10,.34,ov)+Tv*cos(wv.y*6.2832)*mix(.34,.10,ov))*wk*.60);diffuseColor.rgb*=mix(1.,.84+.20*max(a1*a1,a2*a2),wk);}zg=mix(1.,.45+1.25*cn_(floor(wv*vec2(1.,.30))*3.7),smoothstep(1.3,.4,wf));}
      {float bs=(1.-max(sk,zr))*smoothstep(1.085,1.115,vRest.y)*step(abs(vRest.x),.16);if(bs>.01){float ax=abs(vRest.x),yy=vRest.y;
        float bone=exp(-pow((yy-1.178-.15*ax)/.0064,2.))*smoothstep(.008,.028,ax)*smoothstep(.115,.060,ax),notch=exp(-(ax*ax/.00016+pow(yy-1.174,2.)/.00013)),H=(.0030*bone-.0034*notch)*bs;
        float hx=dFdx(H),hy=dFdy(H);vec3 r1=cross(pY,normal),r2=cross(normal,pX);float de=dot(pX,r1);if(abs(de)>1e-14)normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2));
        float hol=exp(-pow((yy-1.193-.15*ax)/.0085,2.))*smoothstep(.015,.04,ax)*smoothstep(.12,.07,ax);vec3 tone=vec3(.90,.885,.87)*mix(vec3(1.),vec3(.80,.72,.68),max(notch,hol*.75))*mix(vec3(1.),vec3(1.05,1.02,1.),bone)*mix(vec3(1.),vec3(.80,.71,.67),smoothstep(1.196,1.226,yy))*mix(vec3(.93,.90,.89),vec3(1.04,1.03,1.02),cn_(vRest.xy*60.));
        diffuseColor.rgb*=mix(vec3(1.),tone,bs);}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 V=normalize(vViewPosition),R=reflect(-V,normal);float nv=clamp(dot(normal,V),0.,1.);vec3 up=vec3(viewMatrix[1]),base=diffuseColor.rgb;vec3 sky=vec3(.0),gnd=vec3(.0);
        #if NUM_HEMI_LIGHTS > 0
          sky=hemisphereLights[0].skyColor;gnd=hemisphereLights[0].groundColor;up=normalize(hemisphereLights[0].direction);
        #endif
        vec3 sheen=vec3(0.),metal=vec3(0.),thru=vec3(0.);float ry=dot(R,up);vec3 env=mix(gnd*.35,sky,smoothstep(-.25,.75,ry));env*=.62+.55*smoothstep(.25,.95,abs(sin(R.x*5.+R.y*3.)));
        #if NUM_DIR_LIGHTS > 0
          vec3 L,H,lc;float nl,a,b;
          #pragma unroll_loop_start
          for(int i=0;i<NUM_DIR_LIGHTS;i++){L=directionalLights[i].direction;lc=directionalLights[i].color;H=normalize(L+V);nl=clamp(dot(normal,L)*1.3+.12,0.,1.);a=dot(Tu,H);b=dot(Tv,H);thru+=lc*pow(max(-dot(normal,L),0.),1.3);
            sheen+=lc*nl*(pow(max(1.-a*a,0.),34.)*.55+pow(max(1.-b*b,0.),20.)*.30)*pow(max(dot(normal,H),0.),5.);metal+=lc*nl*(pow(max(dot(normal,H),0.),26.)*1.25+pow(max(dot(normal,H),0.),6.)*.32);}
          #pragma unroll_loop_end
        #endif
        float cl=(1.-zr)*sk;vec3 warm=mix(base*2.6+vec3(.012),vec3(.62,.66,.30)*(base.g+base.r*.8)*2.4,.35);
        reflectedLight.directSpecular=reflectedLight.directSpecular*mix(1.,cl*.35,sk)+sheen*warm*cl*.42+metal*mix(base*1.25,vec3(1.,.80,.42),.30)*zr*.34*zg;
        reflectedLight.indirectSpecular+=cl*env*warm*(.05+.55*pow(1.-nv,3.2))*.30+zr*env*mix(base*1.5,vec3(1.,.78,.40),.25)*.20;reflectedLight.directDiffuse*=1.-.42*zr;${two ? 'reflectedLight.directDiffuse+=base*thru*vec3(.30,.27,.20)*(1.-.6*zr);' : ''}reflectedLight.indirectDiffuse*=1.-.30*zr; }`);
  };
  return m;
}
export function makeGayu(data, bodyMap, faceMap, silkMap, silkLie, small) {
  const bones = {}, J = data.joints, list = data.bones.map(n => { const b = new THREE.Bone(); b.name = n; bones[n] = b; return b; }), at = n => new THREE.Vector3(...J[n].slice(1));
  for (const n of data.bones) { const p = J[n][0]; bones[n].position.copy(at(n)); if (p) { bones[n].position.sub(at(p)); bones[p].add(bones[n]); } bones[n].userData.rest = bones[n].position.clone(); }
  /* joints for her fingers (knuckle, middle, tip) and thumb, so that a hand can close round something */
  const D = [.33, -.944], KN = [.028, -.082, .018], TH = [0, -.035, .045], fing = {}; for (const [n, k] of [['L', 1], ['R', -1]]) { const F = [0, .0225, .0425].map(u => new THREE.Vector3(k * (KN[0] + D[0] * u), KN[1] + D[1] * u, KN[2])), id = []; let up = bones['hand' + n]; F.forEach((p, i) => { const b = new THREE.Bone(); b.name = 'fing' + (i + 1) + n; b.position.copy(p); if (i) b.position.sub(F[i - 1]); up.add(b); up = b; bones[b.name] = b; id.push(list.length); list.push(b); }); const b = new THREE.Bone(); b.name = 'thumb' + n; b.position.set(k * TH[0], TH[1], TH[2]); bones['hand' + n].add(b); bones[b.name] = b; id.push(list.length); list.push(b); fing[data.bones.indexOf('hand' + n)] = { k, id, at: at('hand' + n) }; }
  addChains(bones, list); const names0 = list.map(b => b.name);
  const joint = (pos, si, sw) => { const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; for (let i = 0; i < pos.length / 3; i++) for (let j = 0; j < 4; j++) { const f = fing[si[i * 4 + j]], w = sw[i * 4 + j]; if (!f || !w) continue; const x = (pos[i * 3] - f.at.x) * f.k, y = pos[i * 3 + 1] - f.at.y, z = pos[i * 3 + 2] - f.at.z, edge = y > -.05 ? .046 : Math.min(.0585, .046 + .40 * (-.05 - y)); let to = -1, m = 0, own = si[i * 4 + j]; const soft = y > -.058 ? .006 : 0, th = st(edge - soft, edge + soft * .33 + 1e-5, z) * st(0, .020, (z - TH[2]) * .41 - (y - TH[1]) * .91); if (th > 0 && y > -.105 && z > edge - soft) { to = f.id[3]; m = th; } else { const u = (x - KN[0]) * D[0] + (y - KN[1]) * D[1], a = st(-.010, .008, u), b = st(.016, .029, u), c = st(.036, .049, u); if (c > 0) { own = f.id[1]; to = f.id[2]; m = c; } else if (b > 0) { own = f.id[0]; to = f.id[1]; m = b; } else if (a > 0) { to = f.id[0]; m = a; } } if (to < 0) continue; const part = Math.round(w * m); si[i * 4 + j] = own; if (part >= w) { si[i * 4 + j] = to; break; } let free = -1; for (let q = 0; q < 4; q++) if (q !== j && !sw[i * 4 + q]) { free = q; break; } if (free < 0) { if (m > .5) si[i * 4 + j] = to; break; } sw[i * 4 + j] = w - part; si[i * 4 + free] = to; sw[i * 4 + free] = part; break; } };
  const who = new THREE.Group(); who.add(bones.root); who.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(list);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, map: bodyMap, ...o });
  const uFace = faceUniforms(), face = std({ map: faceMap, roughness: .58 }), e = data.eyes, K = data.mouth, F4 = x => x.toFixed(4);
  const eye = q => `vec4(${((q[0] + q[2]) / 2).toFixed(4)},${(Math.abs(q[0] - q[2]) / 2 + .018).toFixed(4)},${(Math.min(q[5], q[1], q[3]) - .004).toFixed(4)},${(Math.max(q[7], q[1], q[3]) + .008).toFixed(4)})`;
  face.onBeforeCompile = s => {
    s.uniforms.uBlink = uFace.blink; s.uniforms.uJoy = uFace.joy; s.uniforms.uOpen = uFace.open; for (const [k, v] of [['uBr', 'br'], ['uMo', 'mo'], ['uLid', 'lid'], ['uGaze', 'gaze'], ['uWide', 'wide'], ['uBlush', 'blush']]) s.uniforms[k] = uFace[v];
    s.vertexShader = 'attribute vec3 joy;varying vec3 vRs;uniform float uJoy,uOpen;uniform vec4 uMo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRs=position;transformed+=joy*uJoy;{float jw=smoothstep(' + K[2].toFixed(4) + ',' + K[3].toFixed(4) + ',uv.y)*(1.-smoothstep(' + (K[3] + .02).toFixed(4) + ',' + (K[3] + .10).toFixed(4) + ',uv.y))*smoothstep(.34,.12,abs(uv.x-.5));transformed.y-=(.011*uOpen+.013*uMo.w)*jw;float pk=smoothstep(.20,.05,abs(uv.x-.5))*smoothstep(.62,.655,uv.y)*smoothstep(.73,.695,uv.y);transformed.z+=.007*uMo.z*pk;}');
    s.fragmentShader = 'varying vec3 vRs;uniform float uBlink,uJoy,uOpen;\n' + FACE + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 b0=bend(vMapUv),b1=look(b0);vec2 q=vec2(clamp(b1.x,.002,.998)/3.,b1.y),q0=vec2(clamp(b0.x,.002,.998)/3.,b0.y);eyes(b0);vec2 gx=dFdx(vMapUv)*vec2(1./3.,1.),gy=dFdy(vMapUv)*vec2(1./3.,1.);if(abs(gx.x)>.1)gx=vec2(0.);if(abs(gy.x)>.1)gy=vec2(0.);
      vec3 f=mix(textureGrad(map,q,gx,gy).rgb,textureGrad(map,q+vec2(2./3.,0.),gx,gy).rgb,smoothstep(.30,.66,uJoy));if(uMo.w>.01)f=mix(f,gasp(map,b1,vec2(1./3.,1.),gx,gy),smoothstep(.5,.2,uJoy));
      if(uOpen>.01&&uJoy>.02){   // singing: the lower lip drops and there is a mouth behind it
        float mx=(vMapUv.x-${F4((K[0] + K[1]) / 2)})/${F4(Math.abs(K[0] - K[1]) / 2 * .86)},h=.052*uOpen*uJoy*sqrt(max(0.,1.-mx*mx)),y0=${F4(K[2] - .008)}-.022*mx*mx,dy=vMapUv.y-y0;
        if(dy>0.&&vMapUv.y<${F4(K[3] + .02)}){float fall=1.-smoothstep(0.,${F4(K[3] - K[2] + .03)},dy);vec3 low=textureGrad(map,q+vec2(2./3.,-h*fall*step(h,dy)),gx,gy).rgb;vec3 in_=mix(vec3(.10,.012,.014),vec3(.42,.075,.075),smoothstep(.35,1.,dy/max(h,.001))*smoothstep(.9,.2,abs(mx)));float cav=smoothstep(h+.0035,h-.0035,dy)*step(.004,h)*step(abs(mx),1.);f=mix(f,mix(low,in_,cav),uJoy);}}
      float bk=max(uBlink,b0.x>.5?uLid.y:uLid.x);if(bk>.001){vec3 shut=textureGrad(map,q0+vec2(1./3.,0.),gx,gy).rgb;vec4 E=vMapUv.x>.5?${eye(e[0])}:${eye(e[1])};float dx=abs(vMapUv.x-E.x)/E.y;
        float edge=mix(E.z-.004,E.w,bk)-.006*dx*dx*(1.-bk);float lid=smoothstep(edge+.004,edge-.004,vMapUv.y)*smoothstep(E.z-.035,E.z-.012,vMapUv.y)*smoothstep(1.25,.95,dx);lid*=mix(smoothstep(0.,.35,bk),1.,step(E.z,vMapUv.y));f=mix(f,shut,lid);eyeK*=1.-lid;f*=1.-.34*smoothstep(.022,.0,vMapUv.y-edge)*step(edge,vMapUv.y)*eyeK*step(bk,.97);}   // the lid slides down over the eye
      // warm blood under the cheeks and the tip of the nose, and lips that are a little moist
      {float ck=exp(-dot((vMapUv-vec2(.285,.590))/vec2(.090,.062),(vMapUv-vec2(.285,.590))/vec2(.090,.062)))+exp(-dot((vMapUv-vec2(.722,.590))/vec2(.090,.062),(vMapUv-vec2(.722,.590))/vec2(.090,.062)));float ns=exp(-dot((vMapUv-vec2(.504,.585))/vec2(.07,.04),(vMapUv-vec2(.504,.585))/vec2(.07,.04)));f*=mix(vec3(1.),vec3(1.16,.74,.70),min(ck*(.16+.62*uBlush)+ns*(.08+.16*uBlush),.85)*(1.-eyeK));}
      lipK*=(1.-cavK)*(1.-.8*smoothstep(.05,.4,uOpen*uJoy))*smoothstep(.10,.30,(f.r-f.g)/max(f.r,.02));if(eyeK>.01){float wh=smoothstep(.26,.52,min(f.r,min(f.g,f.b)));f=mix(f,mix(f,vec3(dot(f,vec3(.33)))*vec3(1.03,.985,.955),.45),wh*eyeK);}
      {float nk=smoothstep(1.246,1.236,vRs.y),ln=exp(-pow((vRs.y-1.2235-.004*sin(vRs.x*60.))/.0011,2.))*.5;f*=mix(vec3(1.),mix(vec3(.93,.90,.88),vec3(1.05,1.03,1.02),cn_(vRs.xy*70.+vRs.z*40.))*(1.-.10*ln),nk);f*=mix(vec3(1.),vec3(.80,.71,.67),smoothstep(1.219,1.200,vRs.y));}
      diffuseColor.rgb*=f;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.06,eyeK);roughnessFactor=mix(roughnessFactor,.33,lipK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);vec2 uX=dFdx(vMapUv),uY=dFdy(vMapUv);float dt=uX.x*uY.y-uX.y*uY.x;if(abs(dt)>1e-12){vec3 Tu=normalize((pX*uY.y-pY*uX.y)*sign(dt)),Tv=normalize((pY*uX.x-pX*uY.x)*sign(dt));if(eyeK>.01)normal=normalize(normal+(Tu*eyeD.x*.62+Tv*eyeD.y*.50)*eyeK);if(lipK>.01){float cr=cn_(vec2(vMapUv.x*210.,vMapUv.y*26.));normal=normalize(normal+Tu*(cr-.5)*.42*lipK);}}}`);
  };
  const flesh = m => { m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;'); s.fragmentShader = 'varying vec3 vRest;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 r=vRest;float sp=cn_(r.xy*34.+r.z*21.)*.6+cn_(r.zy*90.+r.x*60.)*.4;diffuseColor.rgb*=mix(vec3(.90,.86,.84),vec3(1.06,1.04,1.02),sp);float chin=smoothstep(1.165,1.232,r.y)*smoothstep(-.075,.02,r.z)*step(abs(r.x),.12);diffuseColor.rgb*=1.-.40*chin;float col=exp(-pow((r.y-1.128+.30*abs(r.x)*0.-.10*abs(r.x))/.0075,2.))*smoothstep(.012,.035,abs(r.x))*smoothstep(.115,.07,abs(r.x))*step(0.,r.z);diffuseColor.rgb*=1.-.13*col;float hd=smoothstep(.76,.70,r.y)*smoothstep(.27,.30,abs(r.x));diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.93,.90),hd*(.4+.6*cn_(r.xy*160.)));}`); }; return m; };
  /* each lock is made of many hairs: they cut the light into fine lines, and between them it is dark */
  const loose = s => { s.uniforms.uCurl = CURL; s.vertexShader = 'uniform vec4 uCurl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CURL_V); };
  const strandy = m => { m.onBeforeCompile = s => { loose(s); s.fragmentShader = 'vec3 hT=vec3(0.);float hN=.5;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      if(dot(hT,hT)>.5){vec3 V=normalize(vViewPosition),L,H,sp=vec3(0.),T1=normalize(hT+normal*(-.10+.34*(hN-.5))),T2=normalize(hT+normal*(.14+.40*(hN-.5)));float a1,a2,nl;
        #pragma unroll_loop_start
        for(int i=0;i<NUM_DIR_LIGHTS;i++){L=directionalLights[i].direction;H=normalize(L+V);nl=smoothstep(-.25,.55,dot(normal,L));a1=dot(T1,H);a2=dot(T2,H);sp+=directionalLights[i].color*nl*(vec3(.020,.0195,.020)*pow(max(1.-a1*a1,0.),70.)+vec3(.0095,.0062,.0050)*pow(max(1.-a2*a2,0.),16.)*(.45+1.1*hN));}
        #pragma unroll_loop_end
        reflectedLight.directSpecular=reflectedLight.directSpecular*.45+sp;}
      #endif`).replace('#include <map_fragment>', `#include <map_fragment>
      float hs=0.;{vec2 hu=vMapUv;hu.x+=.0035*sin(vMapUv.y*95.);float w1=fwidth(hu.x*560.),k1=smoothstep(1.6,.5,w1);hs=mix(.5,cn_(vec2(hu.x*560.,hu.y*26.))*.62+cn_(vec2(hu.x*1500.,hu.y*40.))*.38,k1);diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.10))*vec3(.74,.66,.61)*(.42+1.15*hs);}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);vec2 uX=dFdx(vMapUv),uY=dFdy(vMapUv);float dt=uX.x*uY.y-uX.y*uY.x;vec3 Tu=(pX*uY.y-pY*uX.y)*sign(dt);{vec3 q=(pY*uX.x-pX*uY.x)*sign(dt);q-=normal*dot(normal,q);float ql=length(q);if(ql>1e-12)hT=q/ql;hN=hs;}Tu-=normal*dot(normal,Tu);float tl=length(Tu),hw=smoothstep(1.5,.45,fwidth(vMapUv.x*560.));if(tl>1e-12&&hw>.01){vec2 hu=vMapUv;hu.x+=.0035*sin(vMapUv.y*95.);float e=.35,q0=cn_(vec2(hu.x*560.-e,hu.y*26.)),q1=cn_(vec2(hu.x*560.+e,hu.y*26.));normal=normalize(normal-Tu/tl*(q1-q0)*.95*hw);}}`); }; return m; };
  const mats = { cloth: Object.assign(silkMat(silkMap, silkLie, false), { side: THREE.DoubleSide }), skin: flesh(std({ roughness: .60 })), skin2: std({ roughness: .62, side: THREE.DoubleSide }), face, hair: strandy(std({ roughness: .50 })), fuzz: std({ roughness: .44, side: THREE.DoubleSide, color: 0xe6d2c4 }), pallu: silkMat(silkMap, silkLie, true), bits: std({ map: null, vertexColors: true, roughness: .4 }) };
  /* what is gold on her behaves like gold; flowers and stones stay as they are */
  mats.fuzz.onBeforeCompile = loose; mats.bits.onBeforeCompile = s => { s.uniforms.uCurl = CURL; s.vertexShader = 'uniform vec4 uCurl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float ew=smoothstep(1.352,1.272,position.y)*step(1.25,position.y)*step(.100,abs(position.x))*step(-.07,position.z);transformed+=uCurl.xyz*vec3(.75,.1,.75)*ew;}'); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    float au=smoothstep(.22,.42,vColor.r-vColor.b)*smoothstep(.02,.14,vColor.g);metalnessFactor=mix(metalnessFactor,.88,au);roughnessFactor=mix(roughnessFactor,.24,au);diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*vec3(1.28,1.30,1.35)+.03,vec3(1.)),au);diffuseColor.rgb*=mix(1.,.70,smoothstep(.55,.85,vColor.b));`); }; mats.bits.userData.metal = .95;
  for (const p of data.parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(i16(p.pos), v => v / 18000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(p.nor).buffer), 3, true));
    if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(p.uv).buffer), 2, true));
    if (p.joy) g.setAttribute('joy', new THREE.BufferAttribute(Float32Array.from(i16(p.joy), v => v / 18000), 3));
    if (p.col) { const c = bytes(p.col), f = new Float32Array(c.length), k = new THREE.Color(); for (let i = 0; i < c.length; i += 3) { k.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace); f[i] = k.r; f[i + 1] = k.g; f[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); }
    joint(g.attributes.position.array, bytes(p.si), bytes(p.sw)); reweigh(g.attributes.position.array, bytes(p.si), bytes(p.sw), names0); g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(p.si), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(p.sw), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(p.idx).buffer), 1));
    const m = new THREE.SkinnedMesh(g, mats[p.mat]); m.frustumCulled = false; m.name = p.name; who.add(m); m.bind(skeleton, new THREE.Matrix4());
  }
  for (const k in mats) mats[k].userData.hers = true; mats.skin.userData.skin = mats.skin2.userData.skin = mats.face.userData.skin = true; mats.hair.userData.hair = mats.fuzz.userData.hair = true;
  { const part = n => who.children.find(o => o.name === n), h = at('head'); const strands = makeStrands(part('hair').geometry, skeleton, mats.fuzz, small), lashes = makeLashes(part('face').geometry, h, uFace); who.add(strands); bones.head.add(lashes); who.userData.fine = [strands, lashes]; }
  return { who, bones, mats, face: uFace };
}

export function mover(G, moves) {
  let ST = null;
  const B = G.bones, names = moves.bones, nb = names.length, s = Math.sin, c = Math.cos, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = {};
  const clip = {}; for (const q of moves.clips) clip[q.name] = { ...q, q: i16(q.q), p: i16(q.p), len: q.n / q.fps };
  const near = (k, to, dt, rate = 7) => (mix[k] = (mix[k] || 0) + (to - (mix[k] || 0)) * (1 - Math.exp(-dt * rate)));
  const acc = new Float32Array(nb * 4), pos = [0, 0, 0], cur = new THREE.Quaternion(), tmp = new THREE.Quaternion(), E = new THREE.Euler(), v = new THREE.Vector3(); let total = 0;
  function add(k, at, w, loop = true) {                                // one recording, at a moment (0..1), with a weight
    if (w < .002) return; const n = k.n, f = (loop ? ((at % 1) + 1) % 1 : clamp(at, 0, .9999)) * (loop ? n : n - 1), i = Math.floor(f) % n, j = loop ? (i + 1) % n : Math.min(n - 1, i + 1), u = f - Math.floor(f), Q = k.q, P = k.p;
    for (let b = 0; b < nb; b++) { const a = (i * nb + b) * 4, d = (j * nb + b) * 4, o = b * 4; let x = 0; for (let m = 0; m < 4; m++) x += Q[a + m] * Q[d + m]; const g = x < 0 ? -u : u; const q0 = Q[a] * (1 - u) + Q[d] * g, q1 = Q[a + 1] * (1 - u) + Q[d + 1] * g, q2 = Q[a + 2] * (1 - u) + Q[d + 2] * g, q3 = Q[a + 3] * (1 - u) + Q[d + 3] * g; const sg = acc[o] * q0 + acc[o + 1] * q1 + acc[o + 2] * q2 + acc[o + 3] * q3 < 0 ? -w : w; acc[o] += q0 * sg; acc[o + 1] += q1 * sg; acc[o + 2] += q2 * sg; acc[o + 3] += q3 * sg; }
    for (let m = 0; m < 3; m++) pos[m] += w * (P[i * 3 + m] * (1 - u) + P[j * 3 + m] * u) / 10000; total += w;
  }
  const pose = (n, x, y, z, w) => { if (w > .002) B[n].quaternion.slerp(tmp.setFromEuler(E.set(x, y, z)), w); }, turnBy = (n, x, y, z) => B[n].quaternion.multiply(tmp.setFromEuler(E.set(x, y, z)));
  const S_ = {}, T_ = new THREE.Vector3(), Eb = new THREE.Vector3(), Sh = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), qp = new THREE.Quaternion(), qn = new THREE.Quaternion(), rest = {}, len = {};
  for (const n of ['L', 'R']) { rest['arm' + n] = B['fore' + n].userData.rest.clone().normalize(); rest['fore' + n] = B['hand' + n].userData.rest.clone().normalize(); len['a' + n] = B['fore' + n].userData.rest.length(); len['f' + n] = B['hand' + n].userData.rest.length() + .035; }
  function hold(n, x, y, z, w, ex = .75, ey = -1, ez = -.15, wrist = 0) {       // put a hand at a place on or near her (her own space), elbow falling out and down
    if (w < .003) return; const k = n === 'L' ? 1 : -1; B['clav' + n].updateWorldMatrix(true, true); T_.set(x, y, z); G.who.localToWorld(T_); B['arm' + n].getWorldPosition(Sh); const a = len['a' + n], f = len['f' + n] - wrist, sc = 1; dir.copy(T_).sub(Sh); const d = clamp(dir.length(), .08, (a + f) * .998); dir.normalize(); pole.set(k * ex, ey, ez).applyQuaternion(G.who.getWorldQuaternion(qp)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const ca = clamp((a * a + d * d - f * f) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); Eb.copy(dir).multiplyScalar(ca).addScaledVector(pole, sa); B['clav' + n].getWorldQuaternion(qp).invert(); v.copy(Eb).applyQuaternion(qp); qn.setFromUnitVectors(rest['arm' + n], v); B['arm' + n].quaternion.slerp(qn, w); B['arm' + n].updateWorldMatrix(false, true);
    dir.multiplyScalar(d).add(Sh); B['fore' + n].getWorldPosition(Eb); v.copy(dir).sub(Eb).normalize(); B['arm' + n].getWorldQuaternion(qp).invert(); v.applyQuaternion(qp); qn.setFromUnitVectors(rest['fore' + n], v); B['fore' + n].quaternion.slerp(qn, w);
  }
  for (const n of ['L', 'R']) { rest['thigh' + n] = B['shin' + n].userData.rest.clone().normalize(); rest['shin' + n] = B['foot' + n].userData.rest.clone().normalize(); len['t' + n] = B['shin' + n].userData.rest.length(); len['s' + n] = B['foot' + n].userData.rest.length(); }
  function tread(n, x, y, z, w) {                                    // put a foot at a place (her own space), knee forward
    if (w < .003) return; B.hips.updateWorldMatrix(true, true); T_.set(x, y, z); G.who.localToWorld(T_); B['thigh' + n].getWorldPosition(Sh); const a = len['t' + n], f = len['s' + n]; dir.copy(T_).sub(Sh); const d = clamp(dir.length(), .1, (a + f) * .998); dir.normalize(); pole.set(n === 'L' ? .10 : -.10, .25, 1).applyQuaternion(G.who.getWorldQuaternion(qp)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const ca = clamp((a * a + d * d - f * f) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); Eb.copy(dir).multiplyScalar(ca).addScaledVector(pole, sa); B.hips.getWorldQuaternion(qp).invert(); v.copy(Eb).applyQuaternion(qp); qn.setFromUnitVectors(rest['thigh' + n], v); B['thigh' + n].quaternion.slerp(qn, w); B['thigh' + n].updateWorldMatrix(false, true);
    dir.multiplyScalar(d).add(Sh); B['shin' + n].getWorldPosition(Eb); v.copy(dir).sub(Eb).normalize(); B['thigh' + n].getWorldQuaternion(qp).invert(); v.applyQuaternion(qp); qn.setFromUnitVectors(rest['shin' + n], v); B['shin' + n].quaternion.slerp(qn, w);
  }
  const aim = (n, x, y, z, w) => { if (w < .003) return; B['fore' + n].getWorldQuaternion(qp).invert(); v.set(x, y, z).normalize().applyQuaternion(G.who.getWorldQuaternion(qn)).applyQuaternion(qp); qn.setFromUnitVectors(rest['fore' + n], v); B['hand' + n].quaternion.slerp(qn, w); };
  const lerp_ = (a, b, x) => a + (b - a) * x, PACE = 1.0, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const DANCES = [clip.dance0, clip.dance1, clip.dance2]; for (const k of DANCES) k.pace = (k.b[k.b.length - 1] - k.b[0]) / (k.b.length - 1);
  const when = (k, u) => { u /= k.m; const b = k.b, n = b.length; if (u <= 0) return Math.max(0, b[0] + u * (b[1] - b[0])); if (u >= n - 1) return b[n - 1]; const i = Math.floor(u), f = u - i, p1 = b[i], p2 = b[i + 1], d = p2 - p1, m1 = i ? (p2 - b[i - 1]) / 2 : d, m2 = i < n - 2 ? (b[i + 2] - p1) / 2 : d, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * p1 + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * p2 + (f3 - f2) * m2; };
  ST = makeSteps({ G, B, hold, aim, turnBy, tread });
  const drape = makeCloth(G); const actor = makeActor({ G, near, hold, aim, turnBy, B, mix }); let beat0 = null, bpWas = 0;
  let push = 0, was = 0, legs = 0, legV = 0, land = 0, flew = false, lead = 0, step = 0, open = 0, danceAt = 0, blinkAt = 2, lag = 0, lagV = 0, side = 0, sideV = 0, joy = 0, bend = 0;
  return {
    mix, get phase() { return step * 6.283; }, get start() { return beat0; }, when, DANCES,
    /* q: speed (m/s), turn (rad/s), and wishes: air, sit, dance, reach, lift, swing (speed), look [yaw, pitch], joy */
    update(t, dt, q) {
      const pace = Math.max(q.speed, q.speed < .6 && !q.air ? Math.min(.55, Math.abs(q.turn || 0) * .17) : 0), go = near('go', clamp(pace / .9, 0, 1), dt, 6.5), run = near('run', clamp((q.speed - 1.75) / 1.1, 0, 1), dt, 6), sit = near('sit', q.sit ? 1 : 0, dt, 4.5), dance = near('dance', q.dance ? 1 : 0, dt, 3.5), reach = near('reach', q.reach ? 1 : 0, dt, 7), lift = near('lift', q.lift ? 1 : 0, dt, 4.5), air = near('air', q.air ? 1 : 0, dt, 11);
      // the feet keep pace with the ground
      const W = clip.walk, R = clip.run, stride = W.speed * W.len * (1 - run) + R.speed * R.len * 1.32 * run; step += dt * pace / stride; if (q.dance) danceAt += dt; else if (dance < .02) danceAt = 0;
      acc.fill(0); pos[0] = pos[1] = pos[2] = total = 0; const a = go * (1 - dance), pray = q.dance ? ease(0, .7, danceAt) * (1 - ease(1.7, 2.6, danceAt)) : 0;
      // the dance: every accent of her steps falls on a beat of the song, and she begins on the first beat of a bar
      const bp = q.bp ?? t / .5217, per = q.per || .5217; if (!q.dance && dance < .02) beat0 = null; if (beat0 !== null && Math.abs(bp - bpWas - dt / per) > 1) beat0 += Math.round((bp - bpWas) / 4) * 4; bpWas = bp; if (q.dance && beat0 === null) beat0 = q.from ?? Math.ceil((bp + 1.75 / per) / 4) * 4;
      const u = beat0 === null ? -1 : bp - beat0, set = DANCES, adv = set.map(k => { let m = 1, w = 9; for (const z of [.5, 1, 2, 4]) { const e = Math.abs(Math.log(k.pace / (z * per)) - .06); if (e < w) { w = e; m = z; } } k.m = m; return Math.max(4, Math.floor(((k.b.length - 1) * m - 2) / 4) * 4); }); let x = u, di = 0, turnNo = 0; if (u >= 0) { x = u % (adv[0] + adv[1] + adv[2]); turnNo = u - x; while (di < 2 && x >= adv[di]) { x -= adv[di]; di++; } }
      if (q.steps) mix.st = q.steps; const own = G.man ? 1 : near('own', q.steps && q.steps.of(Math.floor(bp / LONG)) ? 1 : 0, dt, 5);   // counted steps: always his, and hers when they dance together
      const D = set[di], Dp = set[(di + 2) % 3], old = u >= 0 && (di || turnNo) ? 1 - ease(0, 2, x) : 0, at = (k, z) => when(k, z + .07) * k.fps / (k.n - 1);
      add(clip.idle, t / (clip.idle.len * 1.35), (1 - go) * (1 - dance) + dance * own); add(W, step, a * (1 - run)); add(R, step + .02, a * run); if (dance > .002) { add(D, at(D, Math.max(x, -1)), dance * (1 - own) * (1 - old), false); add(Dp, at(Dp, adv[(di + 2) % 3] + x), dance * (1 - own) * old, false); }
      for (let b = 0; b < nb; b++) { const o = b * 4; B[names[b]].quaternion.set(acc[o], acc[o + 1], acc[o + 2], acc[o + 3]).normalize(); }
      const r = B.hips.userData.rest; B.hips.position.set(r.x + pos[0], r.y + pos[1], r.z + pos[2]);
      // poses
      const br = s(t * 1.6), S = sit, sw = clamp((q.swing || 0) * 1.6, -1, 1);
      if (S > .002) { B.hips.position.lerp(r, S); pose('hips', -.06, 0, 0, S); pose('spine', .03 + .10 * sw, 0, 0, S); pose('chest', .05, 0, 0, S); pose('neck', .04, 0, 0, S); pose('head', -.04 - .05 * sw, 0, 0, S); }
      for (const [n, k] of [['L', 1], ['R', -1]]) {
        if (S > .002) { pose('thigh' + n, -1.36, k * .02, 0, S); pose('shin' + n, 1.22 + .42 * sw, 0, 0, S); pose('foot' + n, .22 - .15 * sw, 0, 0, S); const u = S * (1 - lift); pose('clav' + n, 0, 0, 0, u); pose('arm' + n, -.30, 0, -k * .12, u); pose('fore' + n, -1.95, 0, k * .10, u); pose('hand' + n, .15, 0, 0, u); }
        if (air > .002) { pose('thigh' + n, k > 0 ? -.55 : .10, 0, 0, air); pose('shin' + n, k > 0 ? .85 : .45, 0, 0, air); pose('foot' + n, .45, 0, 0, air); pose('arm' + n, -.25, 0, k * .42, air * .85); pose('fore' + n, -.55, 0, 0, air * .8); }
        if (lift > .002) { pose('clav' + n, 0, 0, k * .10, lift); pose('arm' + n, -1.95, 0, -k * .16, lift); pose('fore' + n, -.55, 0, 0, lift); pose('hand' + n, -.25, 0, 0, lift); }
        if (reach > .002) { const u = reach * (k < 0 ? 1 : .35); pose('arm' + n, -1.05, 0, -k * .16, u); pose('fore' + n, -.30, 0, 0, u); pose('thigh' + n, -.34, 0, 0, reach * .8); pose('shin' + n, .58, 0, 0, reach * .8); pose('foot' + n, -.24, 0, 0, reach * .8); }
      }
      if (reach > .002) { B.hips.position.y -= .045 * reach; turnBy('spine', .30 * reach, 0, 0); turnBy('chest', .22 * reach, -.10 * reach, 0); turnBy('head', -.20 * reach, 0, 0); }
      if (lift > .002) { turnBy('chest', -.08 * lift, 0, 0); turnBy('head', -.24 * lift, 0, 0); }
      // the pulse of the song in her knees, shoulders and head
      if (dance > .002 && u > -6) { const w = dance * clamp((u + 6) / 4, 0, 1) * (1 - pray) * (.75 + .5 * clamp(q.env ?? .5, 0, 1)), fb = bp - Math.floor(bp), hit = Math.pow(.5 + .5 * c(fb * 6.2832), 2.2), sw_ = c(bp * 3.14159), k = .23 * hit * w; for (const n of ['L', 'R']) { turnBy('thigh' + n, -k, 0, 0); turnBy('shin' + n, 2 * k, 0, 0); turnBy('foot' + n, -k, 0, 0); turnBy('clav' + n, 0, 0, (n === 'L' ? 1 : -1) * .05 * (1 - hit) * w); } B.hips.position.y -= .62 * (1 - c(k)); turnBy('spine', .035 * hit * w, 0, .030 * sw_ * w); turnBy('chest', -.03 * hit * w, 0, .022 * sw_ * w); turnBy('head', .055 * hit * w, 0, -.075 * sw_ * w); }
      // leaning into a turn, breathing, and looking about
      bend += (clamp((q.turn || 0) * .05 * (.4 + run), -.13, .13) - bend) * (1 - Math.exp(-dt * 5)); 
      // her weight: she leans into a start and sits back into a stop, her head turns first and her body follows, and a jump ends in soft knees
      const free = (1 - sit) * (1 - dance) * (1 - (mix.ride || 0)) * (1 - (mix.pet || 0)) * (1 - (mix.play || 0)); push += (clamp((q.speed - was) / Math.max(dt, .001), -9, 7) * free - push) * (1 - Math.exp(-dt * 7)); was = q.speed; if (flew && !q.air) land = 1; flew = !!q.air; land *= Math.exp(-dt * 5.5); lead += (clamp((q.turn || 0) * .11, -.42, .42) * free - lead) * (1 - Math.exp(-dt * 6));
      turnBy('spine', .05 * run * a + push * .016, lead * .22, -bend); turnBy('chest', .012 * br - push * .005, lead * .28, 0); turnBy('neck', -push * .005, lead * .35, 0); turnBy('head', -push * .004, lead * .45, bend * .5);
      { const k = a * free; if (k > .01) { const d = (B.thighL.quaternion.x - B.thighR.quaternion.x) * 2, dv = clamp((d - legs) / Math.max(dt, .004) / 7, -1, 1); legs = d; legV += (dv - legV) * (1 - Math.exp(-dt * 14)); const y = clamp(d, -1, 1) * -.115 * k, z = -.034 * legV * k; turnBy('spine', 0, y * .45, z); turnBy('chest', .02 * Math.abs(d) * k, y * .75, -z * .35); turnBy('neck', 0, -y * .55, -z * .35); turnBy('head', -.02 * Math.abs(d) * k, -y * .50, -z * .30);
        for (const n of ['L', 'R']) { const f = clamp(n === 'L' ? d : -d, -1, 1), v_ = n === 'L' ? legV : -legV; turnBy('arm' + n, -.10 * f * k, 0, 0); turnBy('fore' + n, -.24 * Math.max(0, f) * k, 0, 0); turnBy('hand' + n, .20 * v_ * k, 0, 0); } } }
      { const b = (1 - go) * free; if (b > .01) for (const n of ['L', 'R']) turnBy('clav' + n, 0, 0, (n === 'L' ? 1 : -1) * .020 * br * b); }
      if (land > .01) { const k = .42 * land * free; for (const n of ['L', 'R']) { turnBy('thigh' + n, -k, 0, 0); turnBy('shin' + n, 2 * k, 0, 0); turnBy('foot' + n, -k, 0, 0); } B.hips.position.y -= .62 * (1 - c(k)); turnBy('spine', .20 * land * free, 0, 0); } const lk = q.look || [0, 0];
      mix.ly = (mix.ly || 0) + (lk[0] - (mix.ly || 0)) * (1 - Math.exp(-dt * 4)); mix.lx = (mix.lx || 0) + (lk[1] - (mix.lx || 0)) * (1 - Math.exp(-dt * 4)); turnBy('neck', mix.lx * .35, mix.ly * .4, 0); turnBy('head', mix.lx * .65 + .02 * s(t * .7) * (1 - go), mix.ly * .6 + .05 * s(t * .37) * (1 - go) * (1 - dance), .02 * s(t * .53) * (1 - go));
      // the little moments: smelling a flower (0..1 over the whole scene), singing, waving
      const sm = q.smell || 0, down = sm ? ease(.02, .16, sm) * (1 - ease(.20, .32, sm)) : 0, nose = sm ? ease(.22, .36, sm) * (1 - ease(.70, .78, sm)) : 0, tuck = sm ? ease(.72, .82, sm) * (1 - ease(.92, 1, sm)) : 0, sniff = nose * (.5 + .5 * s(t * 3.1)), sing = near('sing', q.sing ? 1 : 0, dt, 4), wave = near('wave', q.wave ? 1 : 0, dt, 7);
      if (down > .002) { const u = down; for (const n of ['L', 'R']) { pose('thigh' + n, -.95, 0, 0, u); pose('shin' + n, 1.45, 0, 0, u); pose('foot' + n, -.46, 0, 0, u); } B.hips.position.y -= .165 * u; B.hips.position.z -= .05 * u; turnBy('spine', .52 * u, 0, 0); turnBy('chest', .34 * u, -.12 * u, 0); turnBy('head', -.26 * u, 0, 0); }
      if (nose > .002) { turnBy('chest', -.07 * sniff, 0, 0); turnBy('neck', .10 * nose - .05 * sniff, 0, 0); turnBy('head', .10 * nose - .10 * sniff, .06 * nose * s(t * .9), -.08 * nose); }
      if (sing > .002) { const b = q.beat || t * 1.45; turnBy('hips', 0, 0, .035 * sing * s(b)); turnBy('chest', -.05 * sing, .16 * sing * s(b * .5), -.05 * sing * s(b)); turnBy('head', (-.07 - .05 * (q.voice || 0)) * sing, .14 * sing * s(b * .5 + .6), .09 * sing * s(b)); }
      if (wave > .002) turnBy('head', 0, 0, .10 * wave);
      const grip = dance * own > .002 && mix.st ? ST.pose(bp, dance * own * (1 - pray), mix.st, G.man ? 1 : .6) : 0;
      if (pray > .002) { hold('R', -.042, .975, .175, pray, .95, -.5, -.2); hold('L', .042, .975, .175, pray, .95, -.5, -.2); G.who.updateMatrixWorld(true); aim('R', .22, 1, .22, pray); aim('L', -.22, 1, .22, pray); const bow = pray * ease(.5, 1.1, danceAt) * (1 - ease(1.2, 1.9, danceAt)); turnBy('spine', .16 * bow, 0, 0); turnBy('head', .22 * bow, 0, 0); }   // the greeting before a dance
      if (down + nose + tuck > .002) { hold('R', -.10, .34 + .02 * s(t * 7), .33, down, .6, .2, -.6); hold('L', .15, .50, .27, down * .9, 1, .2, -.4); G.who.updateMatrixWorld(true); B.head.localToWorld(v.set(-.062, -.062, .150)); G.who.worldToLocal(v); hold('R', v.x, v.y, v.z, nose, .9, -1, .1); pose('handR', -.35, .2, .35, nose); hold('L', .03, .96, .17, nose * .8, .9, -1, -.1); B.head.localToWorld(v.set(-.165, .165, -.02)); G.who.worldToLocal(v); hold('R', v.x, v.y, v.z, tuck, 1, .1, .25); }
      if (sing > .002) { const g = clamp(1 - (q.speed || 0), .25, 1) * sing * (1 - dance), b = (q.beat || t * 1.45) * .5, u = .5 + .5 * s(b), w = .5 + .5 * s(b + 2.2); hold('R', -.05 - .33 * u, 1.02 + .16 * u, .16 + .15 * s(b + .5) * u, g, .8, -1, -.1); hold('L', .05 + .33 * w, 1.00 + .18 * w, .16 + .13 * s(b + 2.8) * w, g, .8, -1, -.1); }
      const dv = near('dove', q.dove ? 1 : 0, dt, 4.5); if (dv > .002) { hold('R', -.335, .985 + .006 * s(t * 1.6), .235, dv, .9, -1, -.25); G.who.updateMatrixWorld(true); aim('R', .10, .10, 1, dv); turnBy('neck', .05 * dv, -.12 * dv, 0); turnBy('head', .10 * dv, -.20 * dv, -.05 * dv); }
      if (q.queen) { hold('R', -.265, 1.175, .165, 1, .9, -1, -.25); hold('L', .175, .930, .245, 1, .9, -1, -.25); G.who.updateMatrixWorld(true); aim('R', -.10, 1, .12, 1); aim('L', -.10, .22, 1, 1); }
      if (wave > .002) { hold('R', -.33 + .055 * s(t * 9), 1.42, .10, wave, 1, -.7, 0); }
      const pet = near('pet', q.pet ? 1 : 0, dt, 4), arms = near('arms', q.arms ? 1 : 0, dt, 5), ride = near('ride', q.ride ? 1 : 0, dt, 5);
      if (ride > .002) {                                                // on the cycle: q.ride holds the bars and pedals in her own space
        if (q.ride) mix.last = q.ride; const k = mix.last, w = ride; B.hips.position.lerp(r, w); pose('hips', .06, 0, .035 * s(k.crank) * w, w); pose('spine', .12, 0, 0, w); pose('chest', .05, 0, 0, w); pose('neck', -.06, 0, 0, w); pose('head', -.10 + mix.lx * .5, mix.ly * .9 + clamp((q.turn || 0) * .22, -.4, .4), 0, w);
        for (const n of ['L', 'R']) { const f = k['foot' + n], h = k['hand' + n]; tread(n, f[0], f[1], f[2], w); pose('foot' + n, .10 + f[3], 0, 0, w); if (k.car) { hold(n, h[0], h[1], h[2], w, .9, -1, -.35, .035); B['fore' + n].updateWorldMatrix(false, false); B['fore' + n].getWorldQuaternion(qp).invert(); B['hand' + n].quaternion.slerp(qp.multiply(h.q), w); } else if (!(q.wave && n === 'R')) { hold(n, h[0], h[1], h[2], w, .8, -.8, -.5); pose('hand' + n, .30, 0, 0, w); } }
      }
      if (pet > .002 && q.pet) mix.pat = q.pet; if (pet > .002) {       // kneeling to stroke the dog
        const u = pet, k = mix.pat, st = s(t * 3.4); for (const n of ['L', 'R']) { pose('thigh' + n, -.95, 0, 0, u); pose('shin' + n, 1.45, 0, 0, u); pose('foot' + n, -.46, 0, 0, u); } B.hips.position.y -= .165 * u; B.hips.position.z -= .05 * u; turnBy('spine', .46 * u, 0, 0); turnBy('chest', .24 * u, -.08 * u, 0); turnBy('head', -.12 * u, 0, .06 * u * s(t * 1.1));
        hold('R', k[0] - .02, k[1] + .035 * Math.max(0, st), k[2] - .04 + .055 * s(t * 3.4 + 1.6), u, .7, .1, -.6); hold('L', .13, .52, .24, u * .9, 1, .2, -.4);
      }
      const play = near('play', q.play ? 1 : 0, dt, 6); if (q.play) mix.pl = q.play; if (play > .002) {   // in the pond: scoop and throw, spin, slap the water
        const { m, u, y } = mix.pl, low = k => { for (const n of ['L', 'R']) { pose('thigh' + n, -.82, (n === 'L' ? .10 : -.10), 0, k); pose('shin' + n, 1.25, 0, 0, k); pose('foot' + n, -.40, 0, 0, k); } B.hips.position.y -= .125 * k; B.hips.position.z -= .05 * k; turnBy('spine', .46 * k, 0, 0); turnBy('chest', .34 * k, 0, 0); turnBy('head', -.42 * k, 0, 0); };
        if (m === 1) { const o = play * ease(0, .14, u) * (1 - ease(.86, 1, u)), b = s(u * 25); turnBy('spine', -.06 * o, 0, .06 * o * b); turnBy('head', -.22 * o, .12 * o, .06 * o * b); hold('L', .46, 1.02 + .05 * b, .10, o, .5, -1, -.4); hold('R', -.46, 1.02 - .05 * b, .10, o, .5, -1, -.4); pose('handL', 0, 0, .35, o); pose('handR', 0, 0, -.35, o); }
        else if (m === 2) { const p = u * 5, k = Math.floor(p), f = p - k, d = ease(.05, .42, f) * (1 - ease(.46, .95, f)), o = play * ease(0, .10, u) * (1 - ease(.92, 1, u)); low(o * .78); const h = (n, a) => { const g = n === 'L' ? 1 : -1; hold(n, g * lerp_(.26, .15, a), lerp_(.98, y + .01, a), lerp_(.22, .40, a), o, .9, -.3, -.4); }; h('L', k % 2 ? .12 : d); h('R', k % 2 ? d : .12); }
        else { const d = ease(0, .20, u) * (1 - ease(.34, .47, u)), a = ease(.35, .47, u) * (1 - ease(.80, 1, u)); low(d * play); turnBy('spine', -.10 * a * play, 0, 0); turnBy('head', -.34 * a * play, .10 * a * s(t * 2), 0); for (const n of ['L', 'R']) { const g = n === 'L' ? 1 : -1; hold(n, g * (.12 + .02 * s(t * 9)), y + .005, .37, d * play, .8, -.2, -.5); hold(n, g * (.27 + .03 * s(t * 5 + g)), 1.50, .16, a * play, 1, -.5, .1); } }
      }
      const fst = near('fists', q.fists ? 1 : 0, dt, 5); if (fst > .002) { hold('R', -.155, 1.045 + .008 * s(t * 2.4), .315, fst, .9, -1, -.3); hold('L', .155, 1.045 + .008 * s(t * 2.4 + 2), .315, fst, .9, -1, -.3); G.who.updateMatrixWorld(true); aim('R', .1, .15, 1, fst); aim('L', -.1, .15, 1, fst); turnBy('head', .06 * fst, 0, .08 * fst * s(t * 1.3)); }
      const fist = near('fist', (q.ride && q.ride.car) || q.fists ? 1 : 0, dt, 7) + grip; for (const n of ['L', 'R']) { const k = n === 'L' ? -fist : fist; B['fing1' + n].rotation.z = k * .85 + (n === 'L' ? -1 : 1) * .22 * (mix.lap || 0); B['fing2' + n].rotation.z = k * 1.05; B['fing3' + n].rotation.z = k * .95; B['thumb' + n].rotation.z = k * .45; }
      const lap = near('lap', q.lap ? 1 : 0, dt, 4); if (lap > .002) {
        const w = lap * (1 - .92 * actor.arms), slow = s(t * .33), side_ = .05 + .012 * slow; pose('hips', -.10, -.07, .012 * slow, w); pose('spine', -.05 + .010 * br, .04, -.010 * slow, w); pose('chest', .085 + .018 * br, .03, .016 * slow, w); pose('neck', .05 + mix.lx * .35, mix.ly * .40, 0, w); pose('head', -.02 + mix.lx * .65 + .02 * s(t * .7), mix.ly * .60 + .05 * s(t * .37), .035 + .025 * s(t * .29), w);
        G.who.updateMatrixWorld(true); tread('L', side_ + .078, .346, .372, w); tread('R', side_ - .034, .352, .300, w); pose('footL', .06, .10, 0, w); pose('footR', .30, .04, 0, w);
        G.who.updateMatrixWorld(true); hold('L', .088, .800 + .003 * br, .172, w, 1, -.75, -.55); hold('R', -.060, .822 + .003 * br, .196, w, 1, -.75, -.55); G.who.updateMatrixWorld(true); aim('L', -.80, -.20, .52, w); aim('R', .84, -.24, .42, w); }
      if (arms > .002) { hold('R', -.10, .90, .25, arms, .9, -.7, -.3); hold('L', .11, .84, .24, arms, .9, -.7, -.3); turnBy('chest', -.05 * arms, 0, 0); turnBy('head', .16 * arms * (.6 + .4 * s(t * .5)), .08 * arms * s(t * .6), 0); }
      const tw = q.twirl ? q.twirl.pose({ hold, aim, turnBy, B, near, t, dt }) : 0; actor.act(t, dt, q.mood || null, { stand: !q.sit && !q.ride });
      if (actor.arms < .25 && tw < .25) for (const n of ['L', 'R']) {                                     // hands go round her head, never through it
        G.who.updateMatrixWorld(true); B['hand' + n].getWorldPosition(v); B.head.worldToLocal(v); v.y -= .155; v.z -= .0; const R2 = .205, l = v.length(); if (l < R2 && !(sm && n === 'R') && !(sm && nose > .01)) { v.multiplyScalar(R2 / Math.max(l, .02)); v.y += .155; B.head.localToWorld(v); G.who.worldToLocal(v); hold(n, v.x, v.y, v.z, 1, 1, -.4, .3); }
      }
      if (G.live) G.live({ t, dt, q, go, run, free: free * (1 - reach) * (1 - lift) * (1 - air) * (1 - down), B, hold, aim, turnBy, G, br, arms: actor.arms });   // his own manner
      // both feet stay on the ground: one knee gives on a slope, and when she stands her weight moves slowly from leg to leg
      { const calm = (1 - sit) * (1 - dance) * (1 - ride) * (1 - air) * (1 - pet) * (1 - play) * (1 - down) * (1 - reach); if (q.ground && calm > .02) {
        const w = G.who.position, y0 = q.ground(w.x, w.z), F_ = {}, idle = calm * (1 - go) * (1 - lift); G.who.updateMatrixWorld(true); for (const n of ['L', 'R']) { B['foot' + n].getWorldPosition(v); const d = clamp(q.ground(v.x, v.z) - y0, -.16, .16); G.who.worldToLocal(v); F_[n] = [v.x, v.y, v.z, d]; }
        const sway = s(t * .43) + .35 * s(t * .97 + 1), dn = Math.min(F_.L[3], F_.R[3], 0) * calm; B.hips.position.y += dn - .006 * idle * Math.abs(sway); B.hips.position.x += .020 * sway * idle; turnBy('hips', 0, .030 * s(t * .31) * idle, .038 * sway * idle); turnBy('spine', 0, -.02 * s(t * .31) * idle, -.030 * sway * idle); turnBy('chest', 0, 0, -.016 * sway * idle); turnBy('neck', 0, 0, .012 * sway * idle);
        for (const n of ['L', 'R']) { const f = F_[n], k = Math.max(idle, calm * ease(.004, .025, Math.abs(f[3] - dn))); tread(n, f[0], f[1] + f[3] * calm, f[2], k); } } }
      // her pallu and hair trail behind and settle
      const F = step * 12.566, want = clamp(q.speed * .10 + (q.air ? .25 : 0) - (q.swing || 0) * .8 - (q.wind ? q.wind[0] * .30 : 0), -.45, .55) + .03 * s(t * 1.3) + .018 * s(t * 2.9); lagV += ((want - lag) * 40 - lagV * 6.5) * dt; lag += lagV * dt;
      const ws = clamp(-(q.turn || 0) * .09, -.35, .35) + dance * .14 * s(t * 2.6) + .025 * s(t * .9) + (q.wind ? q.wind[1] * .34 : 0); sideV += ((ws - side) * 38 - sideV * 6) * dt; side += sideV * dt;
      E.setFromQuaternion(B.spine.quaternion); const lean = E.x + B.chest.quaternion.x * 2;                // cloth hangs straight down even when she leans
      B.pal1.rotation.set(Math.max(-.03, lag * .6) - lean * .75, 0, side * .5); B.pal2.rotation.set(lag * .45 + .035 * s(t * 2.1) * (.3 + go), 0, side * .5 + .025 * s(t * 1.9)); const wg = q.wind ? Math.hypot(q.wind[0], q.wind[1]) : 0; B.pal3.rotation.set(lag * .35 + .07 * s(t * 4.7) * go * (.4 + run) + .09 * wg * s(t * 5.3), 0, side * .45 + .07 * wg * s(t * 4.1 + 1)); if (lap > .002) { B.pal1.rotation.x = lerp_(B.pal1.rotation.x, .03, lap); B.pal2.rotation.set(lerp_(B.pal2.rotation.x, .0, lap), 0, .30 * lap); B.pal3.rotation.set(lerp_(B.pal3.rotation.x, -.42, lap), 0, 1.12 * lap); }
      if (q.twirl && q.twirl.open > .01) { const f = q.twirl.open, z = clamp(q.twirl.tw, -.8, .8), wv = s(t * 9), w2 = s(t * 9 - 1.1); B.pal1.rotation.x += .50 * f; B.pal1.rotation.z += -.55 * z; B.pal2.rotation.x += .42 * f + .07 * f * wv; B.pal2.rotation.z += -.60 * z; B.pal3.rotation.x += .30 * f + .13 * f * w2; B.pal3.rotation.z += -.55 * z; }
      const nod = B.head.quaternion.x * 2; B.pony1.rotation.set(Math.max(-.04, lag * .5 - nod * .5 + .035 * s(F) * go), 0, side * .8 + .03 * s(F * .5) * go); B.pony2.rotation.set(lag * .35 + .06 * s(F - 1) * go, 0, side * .7 + .05 * s(F * .5 - .8) * go); if (q.twirl && q.twirl.open > .01) { const f = q.twirl.open, z = clamp(q.twirl.tw, -.8, .8); B.pony1.rotation.x += .46 * f; B.pony1.rotation.z += -.60 * z; B.pony2.rotation.x += .40 * f + .08 * f * s(t * 8); B.pony2.rotation.z += -.62 * z; }
      if (!q.still) drape(t, dt, { gust: q.wind, hold: q.ride && (q.ride.car || q.ride.seat) ? 1 : lap, sit: Math.max(sit, ride), open: q.twirl ? q.twirl.open : 0, ground: q.ground });
      // her face
      if (t > blinkAt + .24) blinkAt = t + 1.6 + 3.4 * Math.random(); const bk = (t - blinkAt) / .24; G.face.blink.value = bk > 0 && bk < 1 ? (bk < .38 ? bk / .38 : 1 - (bk - .38) / .62) : 0; if (nose > .3) { G.face.blink.value = Math.max(G.face.blink.value, ease(.36, .42, sm) * (1 - ease(.64, .69, sm))); }
      const lg = actor.face(t, dt, q.mood || null, q), vo = Math.max(sing * (q.voice || 0), lg); SWAY.value.set(Math.min(1, q.speed / 2.4) + .35 * dance, clamp(-(q.turn || 0) * .12, -.6, .6), t * 1.6 + step * 6.283, 0); open += (vo - open) * (1 - Math.exp(-dt * 22)); G.face.open.value = open;
      joy += ((q.mood ? 0 : q.joy ? 1 : 0) - joy) * (1 - Math.exp(-dt * 4)); G.face.joy.value = Math.max(joy, actor.joy, sing * clamp(.82 + .4 * open, 0, 1));
    },
  };
}
