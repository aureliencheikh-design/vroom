// Rendu : ciel et lumière du coucher de soleil à la nuit, brume teintée, miroir (lac / chaussée mouillée), lampes.
import * as THREE from 'three';
import { Post } from './post.js';
// Une lampe éteinte ou trop loin, un point à l'ombre : on saute le calcul de reflet, dont le résultat serait nul.
{ const K = 'lights_fragment_begin'; THREE.ShaderChunk[K] = THREE.ShaderChunk[K].replace(/(\n\s*)(RE_Direct\( directLight, geometryPosition[^;]*;)/g, '$1if ( directLight.color.r + directLight.color.g + directLight.color.b > 0. ) { $2 }'); }
// Ombres douces en quatre lectures au lieu d'une vingtaine : même netteté à l'œil, bien moins cher pour une petite carte graphique.
{ const K = 'shadowmap_pars_fragment', s = THREE.ShaderChunk[K], a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a); if (a > 0 && b > a) THREE.ShaderChunk[K] = s.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 px = 1.5 / shadowMapSize, q = shadowCoord.xy / px + .5, f = fract( q ), uv = ( floor( q ) - .5 ) * px; f = f * f * ( 3. - 2. * f );
      shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( px.x, 0. ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0., px.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + px, shadowCoord.z ), f.x ), f.y );
    ` + s.slice(b); }
import { viser } from './trees.js';
import { Loin } from './loin.js';
import { U, noiseTex, glowTex, clamp, damp, lerp, smooth, rng } from './util.js';

export const SUN = new THREE.Vector3(-.82, .1, -.46).normalize(); // lueur du couchant, au nord-ouest
export const MOON = new THREE.Vector3(.45, .62, .5).normalize();
const v3 = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;

// Brouillard : plus dense près du sol, réchauffé vers le couchant
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogD;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogD=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
// fogDensity porte deux valeurs : partie entière = force de la lueur du couchant (sur 20), partie décimale = densité
C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying vec3 vFogD; uniform float fogDensity;
 vec3 fogMix(vec3 c){float gl=floor(fogDensity)*.05,dn=fract(fogDensity);float d=length(vFogD);vec3 r=vFogD/d;float y=cameraPosition.y+vFogD.y;float k=dn*(.5+.95*exp(-max(y,0.)*.075));float f=1.-exp(-k*d);
  float s=max(dot(r,${v3(SUN)}),0.);vec3 fc=fogColor*(1.-.25*gl)+vec3(1.15,.56,.22)*(pow(s,6.)*.75+pow(s,28.)*.9)*gl;return mix(c,fc,f*(1.+0.*s));}
#endif`;
C.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb=fogMix(gl_FragColor.rgb);\n#endif';

export const bakeU = { tBake: { value: null }, tH: { value: null }, uExt: { value: new THREE.Vector4(-1, -1, 1, 1) }, uLampK: U.lamp }; // éclairage des lampes précalculé au sol
export const BAKE_GLSL = `uniform sampler2D tBake,tH;uniform vec4 uExt;uniform float uLampK;
 vec3 bakeAt(vec3 w){vec2 u=(w.xz-uExt.xy)/uExt.zw;float h=texture2D(tH,u).r;return texture2D(tBake,u).rgb*exp(-max(w.y-h-1.5,0.)*.3)*4.*uLampK;}`;
export function withBake(m, extra) { // ajoute la lumière des lampes lointaines à une matière standard
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev && prev.call(m, s, r); Object.assign(s.uniforms, bakeU, { uTime: U.time, uWind: U.wind }, extra?.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime,uWind;' + (extra?.vpars || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra?.vert || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       q=instanceMatrix*q;
      #endif
      vW=(modelMatrix*q).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime;\n' + BAKE_GLSL + (extra?.fpars || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra?.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (extra?.rough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (extra?.norm || ''))
      .replace('#include <opaque_fragment>', (extra?.light || 'outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.32;') + '\n#include <opaque_fragment>');
  };
  const key = extra?.key || 'bake'; m.customProgramCacheKey = () => key; return m;
}

const K3 = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
export const KT = [ // les heures clés ; tout le reste est interpolé (négatif : plein jour)
  { t: -1, zen: K3('#2f6fc4', .95), mid: K3('#8fb8e2', 1.02), hor: K3('#dfe8f0', 1.1), sun: K3('#ffe9c6'), sunI: 6.8, el: 40, sky: K3('#c6d8ec'), gnd: K3('#b8a68c'), hemiI: 1.92, env: .66, fog: K3('#b3c6da', .95), dens: .0030, glow: .1, exp: .86, lamp: 0 },
  { t: -.45, zen: K3('#3a75c2', .95), mid: K3('#9dbde0', 1.02), hor: K3('#f4e2c4', 1.15), sun: K3('#ffd8a0'), sunI: 6.8, el: 27, sky: K3('#c8d4e8'), gnd: K3('#ae9a7e'), hemiI: 1.72, env: .64, fog: K3('#bac4d3', .9), dens: .0032, glow: .28, exp: .90, lamp: .05 },
  { t: 0, zen: K3('#4a78b8', .95), mid: K3('#a9bfda', 1), hor: K3('#ffbe7a', 1.25), sun: K3('#ffb062'), sunI: 5.4, el: 13, sky: K3('#d6d2d4'), gnd: K3('#987c5a'), hemiI: 1.4, env: .76, fog: K3('#c4ab96', .82), dens: .0040, glow: .62, exp: .95, lamp: .22 },
  { t: .2, zen: K3('#35589c', .8), mid: K3('#a4a3bd', .85), hor: K3('#ff9a4e', 1.4), sun: K3('#ff8f42'), sunI: 4.2, el: 7, sky: K3('#bcc2dc'), gnd: K3('#806048'), hemiI: 1.05, env: .9, fog: K3('#b08f86', .66), dens: .0052, glow: .75, exp: 1.02, lamp: .5 },
  { t: .4, zen: K3('#22386f', .7), mid: K3('#77759c', .62), hor: K3('#ff7638', 1.3), sun: K3('#ff6a34'), sunI: 2.4, el: 1.5, sky: K3('#a3a6cc'), gnd: K3('#5c4a42'), hemiI: 1.05, env: .95, fog: K3('#6d6684', .52), dens: .0066, glow: .8, exp: 1.2, lamp: .85 },
  { t: .6, zen: K3('#0d1c44'), mid: K3('#2f4d7e', .9), hor: K3('#d9824a', .85), sun: K3('#ff8a4c'), sunI: 0, el: -4, sky: K3('#7f9cd4'), gnd: K3('#4a3828'), hemiI: 1.0, env: 1, fog: K3('#2c3f60'), dens: .0078, glow: .45, exp: 1.5, lamp: 1 },
  { t: 1, zen: K3('#060d22'), mid: K3('#1a2b4d', .9), hor: K3('#6d4c44', .55), sun: K3('#ff8a4c'), sunI: 0, el: -14, sky: K3('#6d8ac6'), gnd: K3('#352b28'), hemiI: 1.25, env: 1.1, fog: K3('#22324f'), dens: .0088, glow: .1, exp: 1.62, lamp: 1 },
];
export class Engine {
  constructor(canvas, q) {
    this.q = q;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2('#2f415f', .0078);
    this.cam = new THREE.PerspectiveCamera(52, 1, .06, 1400); this.cam.layers.enable(1); this.scene.add(this.cam);
    this.fogU = { fogColor: { value: this.scene.fog.color }, fogDensity: { value: 0 } }; this.shU = { tSh: { value: null }, mSh: { value: new THREE.Matrix4() } }; this.sky(); this.lights(); this.mirror(); this.post = new Post(this.r, { samples: q.msaa, ao: q.ao }); this.final = this.post.end; this.loin = new Loin(this.scene); this.pool = []; this.lamps = []; this.ind = 0; this.setTime(.6, true);
    for (let i = 0; i < 5; i++) { const p = new THREE.PointLight('#ffb35c', 0, 15, 1.7); this.pool.push({ p, lamp: null, k: 0 }); this.scene.add(p); }
    this.dpr = this.plafond(); this.resize();
  }
  sky() {
    this.skyU = { uT: U.time, uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: SUN.clone() }, uCloud: { value: .5 }, uStars: { value: 1 }, uDisc: { value: 1 }, uMoon: { value: 1 }, tN: { value: noiseTex } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD;uniform float uT,uCloud,uStars,uDisc,uMoon;uniform vec3 uZen,uMid,uHor,uSunC,uSunD;uniform sampler2D tN;
      float fb(vec2 p){return texture2D(tN,p).r*.56+texture2D(tN,p*2.7+.3).g*.27+texture2D(tN,p*7.1+.7).g*.17;}
      void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec2 dh=normalize(d.xz+1e-5);float az=max(dot(dh,normalize(uSunD.xz)),0.),sd=max(dot(d,uSunD),0.);
       vec3 c=mix(uMid,uZen,pow(smoothstep(0.,.85,y),.62));vec3 hz=mix(uMid*.92,uHor,pow(az,1.7));c=mix(hz,c,smoothstep(0.,.20+.20*az,y));c+=uHor*(.55*pow(az,6.)*exp(-y*6.5)+.35*pow(sd,18.)+.8*pow(sd,160.));
       vec2 u=d.xz/(d.y+.13);vec2 q=u*vec2(.028,.042)+vec2(uT*.00035,0.);float n=fb(q),n2=fb(q+normalize(uSunD.xz)*.018);float T=.66-uCloud*.30;float cl=smoothstep(T,T+.16,n)*smoothstep(.0,.13,d.y);float th=clamp((n-n2)*6.+.55,0.,1.);float edge=1.-smoothstep(T+.05,T+.24,n);
       vec3 lit=mix(uMid*.8,uHor*1.15+uSunC*.42,.35+.65*pow(az,1.2)*exp(-y*1.1)),sh=mix(uMid*.42,uZen*1.1,.4);vec3 cc=mix(sh,lit,th*(.55+.45*edge))+uSunC*pow(sd,10.)*edge*.55;c=mix(c,cc,cl*.86);
       float ci=smoothstep(.50,.78,texture2D(tN,u*vec2(.013,.05)+.2).r)*smoothstep(.08,.4,d.y);c=mix(c,mix(uMid,uHor+uSunC*.3,.3+.6*az),ci*.22*(1.-cl));
       vec3 g=floor(d*260.);float st=fract(sin(dot(g,vec3(12.98,78.23,37.71)))*43758.5);vec3 fr=fract(d*260.)-.5;c+=step(.9978,st)*smoothstep(.5,.1,length(fr))*(1.-cl)*smoothstep(.10,.5,y)*uStars*(.35+1.3*fract(st*977.))*(.7+.3*sin(uT*2.4+st*900.))*vec3(.85,.92,1.1);
       float mo=dot(d,${v3(MOON)});float disc=smoothstep(.99952,.99964,mo);float cr=.82+.3*texture2D(tN,d.xy*9.).r;c+=(vec3(1.,.97,.9)*disc*2.2*cr*(1.-cl*.75)+vec3(.35,.45,.72)*(pow(max(mo,0.),220.)*.55+pow(max(mo,0.),24.)*.06))*uMoon;
       c+=uSunC*smoothstep(.99935,.9997,sd)*14.*uDisc*(1.-cl*.8);
       if(d.y<0.)c=mix(c,uMid*.22,smoothstep(0.,-.3,d.y));gl_FragColor=vec4(c,1.);}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.scene.add(this.dome);
  }
  /** Heure du jeu : 0 = soleil couchant, .35 = dernier rayon, .6 = heure bleue, 1 = pleine nuit. */
  setTime(t, force) {
    if (!force && Math.abs(t - this.T) < 1e-4) return; this.T = t = clamp(t, -1, 1); let i = 0; while (i < KT.length - 2 && KT[i + 1].t <= t) i++; const a = KT[i], b = KT[i + 1], f = clamp((t - a.t) / (b.t - a.t)), S = this.skyU, col = (k, o) => o.lerpColors(a[k], b[k], f), num = k => lerp(a[k], b[k], f);
    col('zen', S.uZen.value); col('mid', S.uMid.value); col('hor', S.uHor.value); const day = 1 - smooth(.34, .46, t), moon = smooth(.5, .66, t), el = num('el') * Math.PI / 180;
    const c = Math.cos(el) / Math.hypot(SUN.x, SUN.z); S.uSunD.value.set(SUN.x * c, Math.sin(el), SUN.z * c); col('sun', S.uSunC.value).multiplyScalar(Math.max(day, .12)); S.uStars.value = smooth(.45, .85, t); S.uDisc.value = day; S.uMoon.value = smooth(.4, .7, t);
    this.keyDir = day > .01 ? S.uSunD.value.clone().setY(Math.max(Math.sin(el), .16)).normalize() : MOON.clone(); this.key.color.copy(day > .01 ? col('sun', new THREE.Color()) : new THREE.Color('#a9c4ff')); this.keyI = day > .01 ? num('sunI') * day : 2.3 * moon; this.key.castShadow = true; U.sun.value.copy(this.keyDir);
    this.hemiI = num('hemiI'); this.warmI = (1 - smooth(.35, .5, t)) * 0 + smooth(.4, .5, t) * (1 - smooth(.62, .95, t)) * .8; col('sky', this.hemi.color); col('gnd', this.hemi.groundColor); this.envI = num('env');
    col('fog', this.scene.fog.color); const dens = num('dens') * (this.fogK || 1); this.scene.fog.density = Math.floor(num('glow') * 20) + dens; this.fogU.fogDensity.value = this.scene.fog.density;
    U.night.value = smooth(.3, .8, t); this.lampK = num('lamp'); this.exp = num('exp'); this.shade();
    if (force || Math.abs(t - (this.envT ?? -9)) > .03) { this.envT = t; this.bakeEnv(); }
  }
  shade() { // applique la lumière du moment, atténuée sous terre (ind = 0 dehors, 1 dedans)
    const k = this.ind; this.key.intensity = this.keyI * lerp(1, this.indK ?? .5, k); this.hemi.intensity = this.hemiI * lerp(1, this.fill ?? .34, k); this.warm.intensity = this.warmI * (1 - k); this.scene.environmentIntensity = this.envI * lerp(1, this.fill ?? .38, k); U.lamp.value = lerp(this.lampK, 1, k); this.expNow = lerp(this.exp, 1.32, k);
    U.sunC.value.copy(this.key.color).multiplyScalar(this.key.intensity / 3.14); U.amb.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity * .5); this.post.night = lerp(U.night.value, 1, k); this.post.jour = clamp(-.1 - this.T * 1.4) * (1 - k);
  }
  bakeEnv() { // reflets d'environnement tirés du ciel
    const s = new THREE.Scene(), d = new THREE.Mesh(this.dome.geometry, this.dome.material.clone()); d.material.uniforms = { ...this.skyU, uDisc: { value: 0 } }; d.material.vertexShader = 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}'; s.add(d);
    const g = new THREE.PMREMGenerator(this.r); this.env?.dispose(); this.env = g.fromScene(s, .01, .1, 50); this.scene.environment = this.env.texture; g.dispose();
  }
  lights() {
    this.hemi = new THREE.HemisphereLight('#7f9cd4', '#4a3828', 1.0); this.scene.add(this.hemi);
    const k = this.key = new THREE.DirectionalLight('#a9c4ff', 1.5); k.castShadow = true; const m = this.q.shadow, R = this.shR = this.q.shadowR || 32; k.shadow.mapSize.set(m, m); const c = k.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 150; k.shadow.normalBias = .04; k.shadow.bias = -.0005; k.shadow.radius = 3; this.scene.add(k, k.target);
    this.warm = new THREE.DirectionalLight('#ff9a55', .7); this.warm.position.copy(SUN).multiplyScalar(50); this.warm.position.y = 14; this.scene.add(this.warm);
  }
  mirror() { // rendu réfléchi par rapport au plan y = c
    const n = this.q.mirror; this.mCam = new THREE.PerspectiveCamera(); this.mMat = new THREE.Matrix4(); this.mRT = new THREE.WebGLRenderTarget(n || 4, n ? n * .5625 | 0 : 4, { type: THREE.HalfFloatType, generateMipmaps: !!n, minFilter: n ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
    this.mU = { tMir: { value: this.mRT.texture }, uMir: { value: this.mMat }, uHas: { value: n ? 1 : 0 } }; this.mObjs = []; this.mY = 0; this.mOn = false;
  }
  renderMirror() {
    if (!this.q.mirror || !this.mOn) { this.mTour = 1; return; } const net = this.mRT.width; if (net !== this.mNet) { this.mNet = net; this.mTour = 1; } const C = this.cam, L = this.mVu ||= { p: C.position.clone(), q: C.quaternion.clone() }; if (L.p.distanceToSquared(C.position) > .16 || Math.abs(L.q.dot(C.quaternion)) < .9988) this.mTour = 1; if (this.tic % 2 || !this.mTour && this.tic % 4) return; if (!this.eauVue()) return; this.mTour = 0; L.p.copy(C.position); L.q.copy(C.quaternion); /* une image sur deux suffit au reflet */ const c = this.cam, m = this.mCam, y = this.mY; if (c.position.y < y) return;
    m.copy(c, false); m.layers.set(0); m.userData = { mirror: true }; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).add(c.position), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    m.position.set(c.position.x, 2 * y - c.position.y, c.position.z); f.y = 2 * y - f.y; m.up.set(-up.x, up.y, -up.z); m.lookAt(f); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix);
    this.mMat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y + .0).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = m.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1 - .003; P[14] = cp.w;
    this.mFait = 1; this.mU.tMir.value = noiseTex; for (const o of this.mObjs) o.visible = false; const T = performance.now(); if (!this.mTri || T - this.mTri.t > 1500 || this.mTri.s !== this.mObjs.length) this.trier(T); const cache = this.mTri.petit.filter(o => o.visible); for (const o of cache) o.visible = false; for (const o of this.mTri.feuilles) o.geometry.setDrawRange(0, Math.floor(o.geometry.index.count / 6) * 3); const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.mRT); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(null); this.r.shadowMap.autoUpdate = sh; this.mU.tMir.value = this.mRT.texture; for (const o of this.mObjs) o.visible = true; for (const o of cache) o.visible = true; for (const o of this.mTri.feuilles) o.geometry.setDrawRange(0, Infinity);
  }
  /** Y a-t-il de l'eau (ou un sol mouillé) dans le champ ? Sinon, inutile de calculer un reflet. */
  eauVue() { if (!this.mObjs.length || this.solMire) return true; const f = this.mFr ||= new THREE.Frustum(); f.setFromProjectionMatrix((this.mPM ||= new THREE.Matrix4()).multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); return this.mObjs.some(o => o.visible && (!o.frustumCulled || !o.geometry?.attributes.position || f.intersectsObject(o))); }
  /** Définition la plus haute permise : au-delà d'un certain nombre de pixels à remplir, une grande fenêtre coûterait le double d'une petite. */
  plafond() { const b = this.q.pix; return Math.max(.8, Math.min(devicePixelRatio || 1, this.q.dpr, b ? Math.sqrt(b * 1e6 / (innerWidth * innerHeight)) : 9)); }
  /** Définition en dessous de laquelle on ne descend jamais. */
  plancher() { const mx = this.plafond(); return Math.min(mx, Math.max(.8, Math.min(this.q.min || 1, mx * .9))); }
  /** Le reflet ondule : on n'y dessine ni les petits objets, ni les passants, et seulement la moitié du feuillage. */
  trier(t) {
    const petit = [], feuilles = []; this.scene.traverse(o => { if (!o.isMesh || !o.geometry?.index || o.layers.mask === 2) return; if (o.userData.feuille) { feuilles.push(o); return; } if (o.userData.feuille === false) return; if (o.isSkinnedMesh && o.parent?.parent?.userData.chatte && o.material.transparent) return; if (!o.isInstancedMesh && o.parent?.type !== 'LOD' && !(o.isSkinnedMesh && !o.parent?.parent?.userData.chatte)) return; const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); if (g.boundingSphere.radius < 2.2) petit.push(o); }); this.mTri = { t, s: this.mObjs.length, petit, feuilles };
  }
  resize() { const w = innerWidth, h = innerHeight; this.dpr = this.taille && this.taille !== w * h ? this.plafond() : Math.min(this.dpr, this.plafond()); this.taille = w * h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 66 : 52; this.cam.updateProjectionMatrix(); }
  updateLamps(p, dt) { // les réverbères les plus proches deviennent de vraies lumières
    const n = this.lamps.filter(l => l.on !== false).map(l => [l, l.pos.distanceToSquared(p) / (l.pri || 1)]).sort((a, b) => a[1] - b[1]).slice(0, this.nL || 5).map(a => a[0]);
    for (const s of this.pool) { if (s.lamp && !n.includes(s.lamp)) { s.k -= dt * 3; if (s.k <= 0) { s.lamp = null; s.k = 0; } } else if (s.lamp) s.k = Math.min(1, s.k + dt * 3); }
    for (const l of n) if (!this.pool.some(s => s.lamp === l)) { const f = this.pool.find((s, i) => !s.lamp && i < (this.nL || 5)); if (f) { f.lamp = l; f.k = 0; } }
    for (const s of this.pool) { const l = s.lamp; if (!l) { s.p.intensity = 0; continue; } s.p.position.copy(l.pos); s.p.color.set(l.color); s.p.distance = l.range || 14; const fl = l.flicker ? (.75 + .25 * Math.sin(U.time.value * 31 + l.pos.x) * Math.sin(U.time.value * 13)) : 1; s.p.intensity = (l.i || 14) * s.k * fl * (l.pri ? 1 : U.lamp.value); }
  }
  follow(p) { // l'ombre portée suit le joueur, calée sur la grille de texels
    const k = this.key, s = this.shR * 4 / this.q.shadow; const x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s, y = Math.round(p.y / s) * s; k.target.position.set(x, y, z); k.position.set(x, y, z).addScaledVector(this.keyDir || MOON, 70);
  }
  render(dt) {
    this.tic = (this.tic || 0) + 1; /* ombres une image sur deux, reflet une sur quatre, jamais les deux ensemble : chaque image coûte à peu près pareil */
    this.loin.bias = this.affiche ? 3.2 : 1; this.loin.update(this.cam, dt); viser(this.cam); this.arbres?.(this.cam.position); this.r.info.reset(); const sm = this.key.shadow; this.shU.tSh.value = sm.map?.texture || noiseTex; this.shU.mSh.value = sm.matrix; this.dome.position.copy(this.cam.position); this.mFait = 0; this.renderMirror(); { const p = this.key.position, o = this.omP ||= p.clone().set(0, 0, 0), S = this.r.shadowMap; /* les ombres se redessinent une image sur deux, celle où le reflet se repose */ this.omT = !this.key.shadow.map || this.tic % (this.affiche ? 4 : 2) === 1 || p.distanceToSquared(o) > .5; S.autoUpdate = false; S.needsUpdate = this.omT; if (this.omT) o.copy(p); } this.end = this.post.end.uniforms; this.end.uExp.value = this.expNow; this.end.uT.value = U.time.value % 100;
    this.post.render(this.scene, this.cam, { sun: this.keyDir, sunK: clamp(this.key.intensity * .3) * .8, raySun: this.T < .47 ? this.skyU.uSunD.value : MOON, rayK: (this.T < .47 ? lerp(1, .5, smooth(.2, .47, this.T)) : .32 * smooth(.55, .8, this.T)) * (1 - this.ind * .4) });
  }
  /** Résolution adaptative. `lim` : le temps par image, en millisecondes, au-delà duquel on allège. Les à-coups isolés (chargement d'un quartier) ne comptent pas. */
  adapt(ms, lim = 20.5) {
    if (ms > 90) return; this.acc = (this.acc || 0) + ms; this.cnt = (this.cnt || 0) + 1; if (this.acc < 1500) return; const a = this.acc / this.cnt; this.acc = this.cnt = 0; const mx = this.plafond(); let d = this.dpr;
    const bas = this.plancher(); this.slow = a > lim && d <= bas + .02 ? (this.slow || 0) + 1 : 0; if (a > lim) { d = Math.max(bas, d * .88); this.haut = 0; } else if (a < lim * .84 && d < mx && (this.essais || 0) < 2 && (this.haut = (this.haut || 0) + 1) > 6) { this.essais = (this.essais || 0) + 1; d = Math.min(mx, d * 1.06); this.haut = 0; } if (Math.abs(d - this.dpr) > .02) { this.dpr = d; this.resize(); }
  }
  /** Combien de vraies lampes à la fois. À changer seulement pendant un chargement : tous les programmes en dépendent. */
  lampes(n) { this.nL = n; this.pool.forEach((s, i) => { s.p.visible = i < n; if (i >= n) { s.lamp = null; s.k = 0; } }); }
  simplifie(ms) { this.scene.updateMatrixWorld(); this.cam.updateMatrixWorld(); this.loin.avance(this.cam, ms); }
  /** Prépare tous les programmes de la carte graphique pendant l'écran de chargement : sinon chaque nouvel objet donne un à-coup. */
  async chauffe() { this.lampes(5); this.simplifie(500); const r = this.r, t = r.getRenderTarget(), M = [], fini = performance.now() + 6000; r.setRenderTarget(this.post.main); try { r.compile(this.scene, this.cam).forEach(m => { const p = r.properties.get(m).currentProgram; if (p) M.push(p); }); } catch (e) { console.warn('programmes', e.message); } r.setRenderTarget(t); while (M.length && performance.now() < fini) { try { while (M.length && M[M.length - 1].isReady()) M.pop(); } catch { M.pop(); } if (M.length) await new Promise(f => setTimeout(f, 12)); } }
}

// ---- Halos (billboards additifs) regroupés
export class Glows {
  constructor(n) { const g = this.g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; this.p = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aP', this.p); g.setAttribute('aC', this.c); g.instanceCount = 0; this.max = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: glowTex }, uLampK: U.lamp }, vertexShader: 'uniform float uLampK;attribute vec4 aP;attribute vec3 aC;varying vec2 vUv;varying vec3 vC;void main(){vUv=uv;vec4 m=viewMatrix*vec4(aP.xyz,1.);float d=-m.z;vC=aC*smoothstep(.3,1.6,d)*exp(-d*.006)*(.12+.88*uLampK);m.xy+=position.xy*aP.w;m.z+=min(.4,d*.3);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform sampler2D t;varying vec2 vUv;varying vec3 vC;void main(){gl_FragColor=vec4(vC*texture2D(t,vUv).a*texture2D(t,vUv).a*1.6,1.);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; }
  add(x, y, z, s, color, k = 1) { const i = this.g.instanceCount; if (i >= this.max) return -1; this.g.instanceCount++; this.set(i, x, y, z, s, color, k); return i; }
  set(i, x, y, z, s, color, k = 1) { const c = new THREE.Color(color); this.p.setXYZW(i, x, y, z, s); this.c.setXYZ(i, c.r * k, c.g * k, c.b * k); this.p.needsUpdate = this.c.needsUpdate = true; }
}
