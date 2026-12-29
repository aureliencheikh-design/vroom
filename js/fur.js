// Fourrure courte et soyeuse : des mèches couchées dans le sens du poil, en couches adoucies, avec le reflet d'un vrai pelage.
import * as THREE from 'three';

/** Bruit 3D filtré : c'est lui qui dessine chaque poil sans scintiller de loin. */
let noise = null;
function noiseTex() {
  if (noise) return noise; const n = 64, d = new Uint8Array(n * n * n * 2); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; }
  noise = new THREE.Data3DTexture(d, n, n, n); noise.format = THREE.RGFormat; noise.type = THREE.UnsignedByteType; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.unpackAlignment = 1; noise.needsUpdate = true; return noise;
}

const VERT = `
  attribute vec4 comb, fur, mask; attribute vec3 blink; attribute vec4 tint;
  uniform float uN, uSh, uBlink, uJaw, uWet, uFurMax, uLong, uBase, uLie; uniform vec3 uHinge, uPush;
  varying vec3 vB, vTint, vT, vTv; varying vec4 vF, vM; varying float vH;`;

const FRAG = `
  precision highp sampler3D;
  varying vec3 vB, vTint, vT, vTv; varying vec4 vF, vM; varying float vH;
  uniform sampler3D tN; uniform float uWet, uDens, uBase, uOwn, uWild, uSoft; uniform vec3 uCol, uRoot, uTip, uBack, uNose, uInner, uRim, uTon; uniform vec4 uPadL, uPadR;
  float fNude=0., fGloss=0., fS=.5, fLight=0.;
  // une mèche : le bruit est étiré le long du poil
  float strand(vec3 p, vec3 t, float f, float st){ float s=0.; for(int i=-3;i<=3;i++) s+=texture(tN,(p+t*(float(i)*st))*f).r; return s/7.; }
  float tuft(vec3 p, vec3 t, float f, float st){ float s=0.; for(int i=-1;i<=1;i++) s+=texture(tN,(p+t*(float(i)*st))*f).g; return s/3.; }
  // racines des moustaches, en rangées sur les babines
  float rows(vec4 pad){ if(pad.w<=0.) return 0.; vec3 d=(vB-pad.xyz)/pad.w; float r=length(d*vec3(.9,1.1,.8)); if(r>1.2) return 0.; float a=(d.y+.10*d.z)*3.7+.5, b=(d.z*.9-abs(d.x)*.5)*3.4+.5*floor(a); vec2 q=vec2(fract(b)-.5,fract(a)-.5); return smoothstep(.34,.12,length(q*vec2(.8,1.25)))*smoothstep(1.15,.7,r)*smoothstep(.75,.35,abs(d.y+.05)); }`;


/** Le museau est peint au pixel près, en unités de tête : truffe en T, narines en virgule, sillon et lèvres. */
const FACE = `
  uniform vec4 uHead, uFace;
  vec3 museau(vec3 p){ if(uHead.w<=0.) return vec3(0.); vec3 f=(p-uHead.xyz)/uHead.w; float x=abs(f.x), w=uFace.z; if(f.z<uFace.y-.42||x>.40) return vec3(0.); vec2 q=vec2(x,f.y-uFace.x);
    float top=q.y-.070+.10*x-.9*max(0.,x-w*.75)*max(0.,x-w*.75)/w, side=(q.x*.80-q.y*.62)*.98-w*.66-.02*smoothstep(-.01,.06,q.y); float d=max(max(top,side),(q.x-w*.80)*.8); float e=.007; float nez=smoothstep(e,-e,d)*smoothstep(uFace.y-.20,uFace.y-.13,f.z);
    vec2 n=q-vec2(w*.62,-.008); n.y-=.42*n.x; float nar=smoothstep(.006,-.006,length(n*vec2(.62,1.25))-.021)*nez;
    float ym=uFace.w+.020-.075*sin(clamp(x/.30,0.,1.)*1.948)+.16*clamp(x-.22,0.,1.); float li=smoothstep(.011,.003,abs(f.y-ym))*smoothstep(.31,.22,x)*smoothstep(uFace.y-.42,uFace.y-.34,f.z);
    li=max(li,smoothstep(.010,.003,x)*step(f.y,uFace.x-.05)*step(uFace.w,f.y)*smoothstep(uFace.y-.24,uFace.y-.16,f.z)); return vec3(nez,nar,li); }`;

/** Matière du pelage. shells : couches de poils ; sinon la peau et le sous-poil. */
export function furMat(spec, u, shells) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: .35, side: shells ? THREE.FrontSide : THREE.DoubleSide }); m.alphaToCoverage = shells;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uBase: { value: shells ? 0 : 1 }, tN: { value: noiseTex() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vH=uBase>.5?0.:(float(gl_InstanceID)+1.)/uN; vec3 lay=normalize(comb.xyz+vec3(1e-5)); objectNormal=normalize(normal+lay*.22*vH);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vB=position; vF=fur; vM=mask; vT=lay; vTint=tint.rgb;
      transformed+=blink*uBlink; if(mask.y>.001&&uJaw>.001){ vec3 r=transformed-uHinge; float a=uJaw*mask.y,c=cos(a),s=sin(a); transformed=uHinge+vec3(r.x,c*r.y-s*r.z,s*r.y+c*r.z); }
      float len=fur.x*uFurMax*uLong*uSh*mix(1.,.6,uWet*.8); vF.x=fur.x*uFurMax;
      transformed+=(normal*(1.-uLie*vH*.6)+lay*uLie*(.5+.6*vH)+uPush*vH)*len*vH;`)
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
      vec3 tO=lay;
      #ifdef USE_SKINNING
        tO=(skinMatrix*vec4(tO,0.)).xyz;
      #endif
      vTv=normalMatrix*tO;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FRAG + FACE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 T=normalize(vT); float px=length(fwidth(vB))*uDens*64.; float fade=1./(1.+px*px*.16);
      float s0=strand(vB,T,uDens,.0006+.0002*uWild), c0=tuft(vB,T,uDens*.075,.004), c1=tuft(vB+.37,T,uDens*.22,.002);
      float S=clamp(.5+(s0-.5)*4.2,0.,1.), Cl=clamp(.5+(c0-.5)*2.2,0.,1.), C1=clamp(.5+(c1-.5)*2.,0.,1.); fS=S;
      vec3 mu=museau(vB); float nude=max(smoothstep(.0012,.0004,vF.x),max(mu.x,mu.z*.9)); fNude=nude; float cov=1.;
      if(uBase<.5){ float H=.60+.62*(S-.5)+.30*(C1-.5)*uWild+.26*(Cl-.5)*uWild; H=mix(.62,H,mix(.35,1.,fade)); float w=.10+.55*(1.-fade)+.10*vH; cov=clamp((H-vH)/w+.5,0.,1.)*(1.-nude); if(cov<uSoft) discard; }
      vec3 mid=mix(uCol,uBack,smoothstep(.2,.8,Cl)*(1.-vM.w)); if(uOwn>.5) mid=pow(vTint,vec3(2.2)); else mid*=vTint.g*1.992; vec3 tip=uOwn>.5?mix(mid,vec3(1.),.25):uTip;
      float padD=min(uPadL.w>0.?length((vB-uPadL.xyz)*vec3(.8,1.,.8))/uPadL.w:9.,uPadR.w>0.?length((vB-uPadR.xyz)*vec3(.8,1.,.8))/uPadR.w:9.); fLight=smoothstep(2.5,.7,padD)*(1.-uOwn);
      vec3 c=mix(mix(uRoot,mid,.42),mid,smoothstep(0.,.55,vH)); c=mix(c,tip,smoothstep(.35,1.,vH)*(.18+.30*S)+.13*fLight);
      c*=1.+(.42*(S-.5)*mix(.5,1.,fade)+.22*(C1-.5)+.26*(Cl-.5)*uWild)*(uBase>.5?.6:1.);
      float occ=vF.y; if(uBase>.5&&!gl_FrontFacing) occ=.8; float tone=mix(.52,1.,smoothstep(0.,.75,vH))*mix(.40,1.05,smoothstep(.12,.95,occ));
      float dots=max(rows(uPadL),rows(uPadR)); c*=1.-.55*dots*(1.-.35*vH);
      vec3 bare=mix(uNose*1.6,uInner,vM.x); float nz=uHead.w>0.?mu.x:clamp(vF.z*1.3,0.,1.); bare=mix(uHead.w>0.?mix(uRoot*1.4,uInner,vM.x):bare,uNose*1.5,nz); bare=mix(bare,uNose*.42,clamp(vF.w*1.25,0.,1.)); bare=mix(bare,uNose*.12,max(mu.y,mu.z)); bare*=.86+.28*texture(tN,vB*uDens*1.7).g;
      if(uBase>.5){ float b=max(nude,clamp((uHead.w>0.?0.:vF.z)+vF.w,0.,1.)); c=mix(c*mix(vec3(1.),uInner*2.4,vM.x*.5),bare,b); tone=mix(tone,mix(.55,1.,occ),b); fGloss=clamp((uHead.w>0.?mu.x*(1.-mu.y)*.75:vF.z*1.2)+vF.w*.7,0.,1.)*b; }
      c*=.80+.40*texture(tN,vB*2.4).r; c*=mix(1.,.6,uWet*(1.-nude)); diffuseColor.rgb=c*tone;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor=mix(mix(.86,.5,uWet*.8),.30,fGloss);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 tv=normalize(vTv), sd=normalize(cross(normal,tv)); normal=normalize(normal+sd*(fS-.5)*.55*(1.-fNude)); }`)
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition); float nv=saturate(dot(vv,normal)); float fz=1.-fNude;
      // reflet allongé le long des poils (deux lobes)
      #if NUM_DIR_LIGHTS > 0
        { vec3 L=directionalLights[0].direction, hv=normalize(L+vv), tv=normalize(vTv+normal*.10*(fS-.5)); float th=dot(tv,hv), sn=sqrt(max(0.,1.-th*th)); float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),1e-3),0.,1.6); outgoingLight+=directionalLights[0].color*lit*fz*(.012*pow(sn,90.)+diffuseColor.rgb*.10*pow(sn,18.))*(.4+.6*vH)*vF.y; }
      #endif
      { float hb=dot(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.)); outgoingLight+=(diffuseColor.rgb*1.1+.055)*uTon*pow(1.-nv,2.2)*smoothstep(-.35,.7,hb)*fz*.30*(.3+.7*vF.y); }
      float rim=pow(1.-nv,3.); outgoingLight+=diffuseColor.rgb*uRim*rim*fz*(.5+1.3*vH)*(.3+.7*vF.y); outgoingLight+=diffuseColor.rgb*vec3(.050,.051,.055);
      { float up=dot(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.)); outgoingLight*=mix(.56,1.14,smoothstep(-.75,.8,up)); } // le dessous reste dans l’ombre
      float lm=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=mix(outgoingLight,vec3(lm)*uTon,.68*fz*(1.-uOwn)); // le pelage reste gris quelle que soit la lumière
      #include <opaque_fragment>
      gl_FragColor.a=uBase>.5?.4:cov;`);
  };
  m.customProgramCacheKey = () => 'poil3' + shells; return m;
}

/** Moustaches et longs poils d'oreille : rubans tournés vers la caméra, jamais plus fins qu'un pixel. */
export function whiskMat(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#d4d8df', roughness: .45, side: THREE.DoubleSide }); m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDir; attribute vec2 aW; varying vec3 vW; uniform float uPx;')
      .replace('#include <beginnormal_vertex>', 'vec3 eyeO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vec3 toE=normalize(eyeO-position); vec3 objectNormal=normalize(toE+vec3(0.,.6,0.));')
      .replace('#include <begin_vertex>', 'float ds=length(eyeO-position), mw=ds*uPx, hw=max(abs(aW.y),mw), ear=step(1.5,aW.x); vec3 transformed=position+normalize(cross(aDir,toE)+vec3(1e-6))*hw*sign(aW.y); vW=vec3(aW.x-2.*ear,min(1.,abs(aW.y)/mw),ear);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(1.,.60,vW.z);')
      .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(.07,.075,.085);\n#include <opaque_fragment>\n gl_FragColor.a=min(1.,vW.y*1.7)*(1.-.7*vW.x*vW.x)*smoothstep(0.,.05,vW.x)*mix(1.,.75,vW.z); if(gl_FragColor.a<.1) discard;');
  };
  return m;
}

/** Tire au hasard n poils sur la peau : plus serrés là où le pelage est court. Le même maillage sert à tous. */
export function strandGeo(a, tris, n, furMax) {
  const T = tris.length / 3, cum = new Float32Array(T), P = a.position, F = a.fur; let s = 0; const R = (() => { let x = 987654321; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); })();
  for (let t = 0; t < T; t++) { const i = tris[t * 3] * 3, j = tris[t * 3 + 1] * 3, k = tris[t * 3 + 2] * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]; const A = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), f = (F[tris[t * 3] * 4] + F[tris[t * 3 + 1] * 4] + F[tris[t * 3 + 2] * 4]) / 765 * furMax; s += f < .0009 ? 0 : A / Math.max(f, .0035); cum[t] = s; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), com = new Int8Array(n * 4), fur = new Uint8Array(n * 4), mask = new Uint8Array(n * 4), bl = new Int16Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), tint = new Uint8Array(n * 4);
  for (let q = 0; q < n; q++) {
    const u = R() * s; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < u) lo = m + 1; else hi = m; } let b = R(), c = R(); if (b + c > 1) { b = 1 - b; c = 1 - c; } const w = [1 - b - c, b, c], v = [tris[lo * 3], tris[lo * 3 + 1], tris[lo * 3 + 2]], top = w[0] > w[1] ? (w[0] > w[2] ? 0 : 2) : (w[1] > w[2] ? 1 : 2);
    const mix = (src, st, d) => w[0] * src[v[0] * st + d] + w[1] * src[v[1] * st + d] + w[2] * src[v[2] * st + d];
    for (let d = 0; d < 3; d++) { pos[q * 3 + d] = mix(P, 3, d); nor[q * 4 + d] = mix(a.normal, 4, d); com[q * 4 + d] = mix(a.comb, 4, d); bl[q * 4 + d] = mix(a.blink, 4, d); }
    for (let d = 0; d < 4; d++) { fur[q * 4 + d] = mix(F, 4, d); mask[q * 4 + d] = mix(a.mask, 4, d); si[q * 4 + d] = a.skinIndex[v[top] * 4 + d]; sw[q * 4 + d] = a.skinWeight[v[top] * 4 + d]; tint[q * 4 + d] = a.color ? mix(a.color, 4, d) : 128; }
    nor[q * 4 + 3] = R() * 254 - 127; com[q * 4 + 3] = R() * 254 - 127;
  }
  // touffes : les pointes voisines se rejoignent
  const cl = new Int8Array(n * 4), cells = new Map(), key = q => { const S = 1 / .0075; return Math.round(pos[q * 3] * S) * 73856093 ^ Math.round(pos[q * 3 + 1] * S) * 19349663 ^ Math.round(pos[q * 3 + 2] * S) * 83492791; };
  for (let q = 0; q < n; q++) { const k = key(q); let c = cells.get(k); if (!c) cells.set(k, c = [0, 0, 0, 0, R()]); for (let d = 0; d < 3; d++) c[d] += pos[q * 3 + d]; c[3]++; }
  for (let q = 0; q < n; q++) { const c = cells.get(key(q)); for (let d = 0; d < 3; d++) cl[q * 4 + d] = Math.max(-127, Math.min(127, (c[d] / c[3] - pos[q * 3 + d]) / .008 * 127)); cl[q * 4 + 3] = c[4] * 254 - 127; }
  const g = new THREE.InstancedBufferGeometry(), K = 3, st = new Float32Array(K * 2 * 3), ix = []; for (let i = 0; i < K; i++) { st.set([0, i / (K - 1), -1, 0, i / (K - 1), 1], i * 6); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  g.setAttribute('position', new THREE.BufferAttribute(st, 3)); g.setIndex(ix); const I = (k, arr, z, nm) => g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, z, nm)); I('aP', pos, 3); I('aN', nor, 4, true); I('comb', com, 4, true); I('aC', cl, 4, true); I('fur', fur, 4, true); I('mask', mask, 4, true); I('blink', bl, 4, true); I('skinIndex', si, 4); I('skinWeight', sw, 4, true); I('tint', tint, 4, true); g.instanceCount = n; return g;
}

/** Les poils dessinés un par un : rubans courbes, plus clairs au bout, avec les deux reflets d'un vrai cheveu. */
export function strandMat(spec, u) {
  const m = new THREE.MeshStandardMaterial({ roughness: .75, metalness: 0, envMapIntensity: .35, side: THREE.DoubleSide }); m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aP, blink; attribute vec4 aN, comb, fur, mask, aC, tint;
      uniform float uBlink, uJaw, uWet, uFurMax, uLong, uLie, uPx, uSW, uWild, uLoin; uniform vec3 uHinge, uPush; varying vec4 vS; varying vec3 vTv, vTn, vB; varying vec3 vR;` + FACE)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(aN.xyz);')
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
      float t=position.y, L=fur.x*uFurMax*uLong*(1.+.12*(uLoin-1.))*(.95+.25*aN.w+.14*aN.w*aN.w*aN.w)*(1.+.22*aC.w)*mix(1.,.62,uWet*.8); vec3 n0=normalize(aN.xyz), cb=normalize(comb.xyz+vec3(1e-5)), sd=normalize(cross(n0,cb)); float lie=clamp(uLie+.16*comb.w,.1,1.15);
      vec3 d0=normalize(n0*(1.05-lie*.62)+cb*lie+sd*comb.w*.20*uWild), d1=normalize(n0*(.62-lie*.50)+cb*(lie+.30)+sd*(aN.w*.26*uWild)+uPush);
      vec3 rt=aP+blink*uBlink; if(mask.y>.001&&uJaw>.001){ vec3 r=rt-uHinge; float a=uJaw*mask.y,c=cos(a),s=sin(a); rt=uHinge+vec3(r.x,c*r.y-s*r.z,s*r.y+c*r.z); }
      vec3 hp=rt+(d0*t*(1.-.5*t)+d1*t*t*.5)*L+aC.xyz*.008*t*t*min(1.,L*70.)*.85*uWild, tg=normalize(mix(d0,d1,t));
      #ifdef USE_SKINNING
        tg=(skinMatrix*vec4(tg,0.)).xyz;
      #endif
      vTv=normalize(normalMatrix*tg); vB=aP; vS=vec4(t,fur.y,mask.w,mask.x); vR=vec3(aN.w,comb.w,aC.w)*.5+.5; vTn=tint.rgb;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=hp;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      { float mw=-mvPosition.z*uPx, sw=uSW*uLoin*(.65+.6*abs(aN.w))*(1.-.80*t*t), hw=max(sw,mw); vec3 ex=normalize(cross(vTv,normalize(mvPosition.xyz))+vec3(1e-6)); mvPosition.xyz+=ex*hw*position.z; gl_Position=projectionMatrix*mvPosition; vS.x=t; vec3 mu=museau(aP); vS.w=min(1.,sw/mw)*step(max(mu.x,mu.z*.6),.5)*step(.0009,fur.x*uFurMax)*(1.-mask.x*.6); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vS; varying vec3 vTv, vTn, vB; varying vec3 vR; uniform float uWet, uOwn, uLoin, uVar; uniform vec3 uCol, uRoot, uTip, uRim, uTon; uniform vec4 uPadL, uPadR;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float t=vS.x; vec3 mid=uOwn>.5?pow(vTn,vec3(2.2)):uCol*(vTn.g*1.992), tip=uOwn>.5?mix(mid,vec3(1.),.3):uTip; float pd=min(length((vB-uPadL.xyz)*vec3(.8,1.,.8))/max(uPadL.w,1e-4),length((vB-uPadR.xyz)*vec3(.8,1.,.8))/max(uPadR.w,1e-4));
      vec3 c=mix(mix(uRoot,mid,.35),mid,smoothstep(0.,.45,t)); c=mix(c,tip,smoothstep(.40,1.,t)*(.10+.34*vR.x*uVar)+.12*smoothstep(2.5,.7,pd)*(1.-uOwn)); float vk=min(1.25,1.+.12*(uLoin-1.))*uVar; c*=max(.25,1.+(vR.y-.5)*.40*vk)*max(.25,1.+(vR.z-.5)*.44*vk);
      float occ=mix(.42,1.05,smoothstep(.12,.95,vS.y))*mix(.34,1.12,smoothstep(0.,.85,t)); diffuseColor.rgb=c*occ*mix(1.,.6,uWet);`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);')
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition), tv=normalize(vTv);
      #if NUM_DIR_LIGHTS > 0
        { vec3 L=directionalLights[0].direction, hv=normalize(L+vv); float a1=dot(tv+normal*.08,hv), a2=dot(tv-normal*.12,hv), s1=sqrt(max(0.,1.-a1*a1)), s2=sqrt(max(0.,1.-a2*a2)); float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),1e-3),0.,1.6);
          outgoingLight+=directionalLights[0].color*lit*(.020*pow(s1,110.)+diffuseColor.rgb*.16*pow(s2,22.))*vS.y; outgoingLight+=directionalLights[0].color*mix(diffuseColor.rgb,vec3(.4),.10)*.8*pow(max(dot(-L,vv),0.),2.)*pow(1.-saturate(dot(vv,normal)),1.5)*t*vS.y; }
      #endif
      float nv=saturate(dot(vv,normal)); { float hb=dot(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.)); outgoingLight+=(diffuseColor.rgb*1.1+.055)*uTon*pow(1.-nv,2.2)*smoothstep(-.35,.7,hb)*.34*(.25+.75*t)*(.3+.7*vS.y); } outgoingLight+=diffuseColor.rgb*uRim*pow(1.-nv,3.)*(.5+1.2*t)*(.3+.7*vS.y)+diffuseColor.rgb*vec3(.050,.051,.055);
      { float up=dot(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.)); outgoingLight*=mix(.56,1.14,smoothstep(-.75,.8,up)); } // le dessous reste dans l’ombre
      float lm=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=mix(outgoingLight,vec3(lm)*uTon,.68*(1.-uOwn));
      #include <opaque_fragment>
      gl_FragColor.a=vS.w; if(gl_FragColor.a<.08) discard;`);
  };
  m.customProgramCacheKey = () => 'meche' + (spec.own ? 1 : 0); return m;
}
