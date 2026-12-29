// Les chats : maillage sculpté, vraie fourrure en couches, squelette de 31 os.
// Marche, course, sauts et regards sont calculés ; assis, couché, toilette et étirements viennent de mouvements enregistrés.
// Corps d'origine : Ragdoll Cat par lin-pycom (CC BY 4.0), resculpté pour ressembler à Vroom et à Chlibidi.
import { octets } from './lib/octets.js';
import * as THREE from 'three';
import { clamp, lerp, damp, smooth, TAU, angDiff, U } from './util.js';
import { Dog, DOG } from './dog.js';
import { furMat, whiskMat, strandGeo, strandMat } from './fur.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const SPECS = {
  vroom: { model: 'vroom', hy: .21, base: '#5f646a', root: '#23262a', tip: '#98a0aa', back: '#51565c', eye: '#f29a16', eye2: '#b8620a', nose: '#26272b', inner: '#5d5c64', dens: 54, long: .90, wild: .9, lie: .64, swing: .115, ton: [.84, .99, 1.20] },
  chlibidi: { model: 'chlibidi', hy: .262, base: '#4e5056', root: '#1c1d20', tip: '#7c7f87', lisse: .45, back: '#424348', eye: '#c3d69a', eye2: '#7f9f66', nose: '#29292d', inner: '#4d454c', dens: 62, long: .92, wild: .6, lie: .92, swing: .15, ton: [.96, 1, 1.05] },
  sibylle: { model: 'sibylle', hy: .23, base: '#f3efe8', root: '#a89c90', tip: '#ffffff', back: '#efe8dd', eye: '#6fb6f2', eye2: '#2c5f9e', nose: '#c98a86', inner: '#c99a94', dens: 26, long: 1, wild: 1, lie: .7, swing: .12, own: true },
  dog: { ...DOG.dog },
};

// ---------- chargement des modèles
const MODELS = {};
export async function loadCats(step = () => {}) {
  await Promise.all(['vroom', 'chlibidi', 'sibylle'].map(async n => {
    const b = (await octets(`models/${n}.glb`)).buffer, dv = new DataView(b), jl = dv.getUint32(12, true);
    const m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, jl))).extras, o = 28 + jl, T = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, i2: Int16Array, u4: Uint32Array };
    m.a = {}; for (const k in m.arrays) { const q = m.arrays[k]; m.a[k] = new T[q.t](b.slice(o + q.off, o + q.off + q.n * T[q.t].BYTES_PER_ELEMENT)); }
    MODELS[n] = m; step();
  }));
}

const eyeV = 'varying vec3 vP,vN,vV;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}';
function eyeMat(spec) { // iris en creux sous une cornée humide : fibres, liseré, pupille douce, ciel et horizon reflétés
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(spec.eye) }, uD: { value: new THREE.Color(spec.eye2) }, uP: { value: .5 }, uGlow: { value: .3 }, uSun: U.sunC, uAmb: U.amb, uSunD: U.sun, uR: { value: 1 } },
    vertexShader: 'varying vec3 vP,vN,vV,vW;void main(){vP=position;vN=normalize(normalMatrix*normal);vW=normalize(mat3(modelMatrix)*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 vP,vN,vV,vW;uniform vec3 uC,uD,uSun,uAmb,uSunD;uniform float uP,uGlow,uR;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 p=normalize(vP), N=normalize(vN), v=normalize(vV); vec3 wv=normalize((vec4(v,0.)*viewMatrix).xyz), W=normalize(vW);
        // réfraction : l'iris est en retrait derrière la cornée
        vec3 q3=p-vec3(0.,0.,.0); vec2 q=p.xy*(1.02+.16*(1.-p.z)); q-=(N.xy-v.xy)*.0; float r=length(q),a=atan(q.y,q.x);
        float fib=n(vec2(a*18.,r*4.))*.5+n(vec2(a*46.,r*7.))*.3+n(vec2(a*95.,r*9.))*.2;
        vec3 c=mix(uC,uD,smoothstep(.34,.92,r+(fib-.5)*.22)); c=mix(c,uC*vec3(1.06,1.10,.80),smoothstep(.52,.24,r)*.55); c*=.30+1.22*fib; c*=mix(1.,.80,smoothstep(.10,.0,abs(r-.46+.03*sin(a*9.)))*.5);
        float w=mix(.12,.60,uP), ph=mix(.68,.63,uP); float yy=abs(q.y)/ph; float pw=w*sqrt(max(0.,1.-pow(yy,mix(1.35,2.,uP)))); float pu=smoothstep(-.022,.030,abs(q.x)-pw); pu=max(pu,smoothstep(.97,1.03,yy)); c*=mix(.012,1.,pu); c*=1.-.45*exp(-pow(max(abs(q.x)-pw,0.)/.045,2.))*step(yy,1.05);
        c*=1.-.92*smoothstep(.84,1.0,r);
        // lumière : ciel, soleil, ombre portée par la paupière, caustique du côté opposé
        float up=W.y*.5+.5, lid=smoothstep(.62,.05,p.y+.12*abs(p.x)); vec3 L=normalize(uSunD); float sn=max(dot(W,L),0.); float ca=pow(max(dot(normalize(vec3(-L.x,-L.y*.6,-L.z)),-reflect(-wv,W)),0.),2.)*.0;
        vec3 li=uAmb*(.55+.75*up)+uSun*(.22+.75*sn)+ca; li=mix(li,vec3(dot(li,vec3(.333))),.45); c*=li*(.55+.45*lid)*1.10+uGlow*1.9*(.45+.55*lid);
        // reflets de la cornée
        vec3 R=reflect(-wv,W); float fr=.028+.55*pow(1.-max(dot(N,v),0.),5.); float hor=smoothstep(-.30,.45,R.y); vec3 env=mix(uAmb*.30,uAmb*1.5+uSun*.35*smoothstep(.55,0.,R.y),hor); c+=env*(fr*1.4+.022);
        float s1=smoothstep(.9925,.9965,dot(R,L)); float win=smoothstep(.945,.965,dot(R,normalize(vec3(L.x*.3+wv.x*.6,1.05,L.z*.3+wv.z*.6)))); c+=uSun*s1*2.6+(uAmb*1.3+uSun*.35)*win*.45;
        float wet=smoothstep(.10,.0,abs(length(vec2(p.x*.98,p.y*1.02))-.80))*smoothstep(.0,-.4,p.y); c+=env*wet*.35;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}

const geoCache = {};
function geometries(m) {
  if (geoCache[m.name]) return geoCache[m.name]; const a = m.a, n = a.position.length / 3, A = {};
  const add = (k, arr, s, norm) => { A[k] = new THREE.BufferAttribute(arr, s, norm); };
  add('position', a.position, 3); add('normal', a.normal, 4, true); add('comb', a.comb, 4, true); add('skinIndex', a.skinIndex, 4); add('skinWeight', a.skinWeight, 4, true); add('fur', a.fur, 4, true); add('mask', a.mask, 4, true); add('blink', a.blink, 4, true);
  add('tint', a.color || new Uint8Array(n * 4).fill(128), 4, true);
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) N[i * 3 + j] = a.normal[i * 4 + j] / 127; A.normal = new THREE.BufferAttribute(N, 3);
  const I = new Uint32Array(a.index0.length + a.index1.length); I.set(a.index0); I.set(a.index1, a.index0.length); const ix = new THREE.BufferAttribute(I, 1);
  const g = new THREE.BufferGeometry(), s = new THREE.InstancedBufferGeometry(); for (const k in A) { g.setAttribute(k, A[k]); s.setAttribute(k, A[k]); } g.setIndex(ix); s.setIndex(ix); s.instanceCount = 16;
  const w = new THREE.BufferGeometry(), h = m.joints[6]; if (m.pads) { const q = new THREE.InterleavedBuffer(a.whisker.slice(), 8); for (let i = 0; i < q.array.length; i += 8) for (let j = 0; j < 3; j++) q.array[i + j] -= h[j]; w.setAttribute('position', new THREE.InterleavedBufferAttribute(q, 3, 0)); w.setAttribute('aDir', new THREE.InterleavedBufferAttribute(q, 3, 3)); w.setAttribute('aW', new THREE.InterleavedBufferAttribute(q, 2, 6)); w.setIndex(new THREE.BufferAttribute(a.whiskerIndex, 1)); return geoCache[m.name] = { g, s, w, h: strandGeo(a, a.index0, 130000, m.furMax), n0: a.index0.length, n1: a.index1.length }; }
  const W = a.whisker.slice(); for (let i = 0; i < W.length; i += 3) { W[i] -= h[0]; W[i + 1] -= h[1]; W[i + 2] -= h[2]; } w.setAttribute('position', new THREE.BufferAttribute(W, 3)); w.setIndex(new THREE.BufferAttribute(a.whiskerIndex, 1)); w.computeVertexNormals();
  return geoCache[m.name] = { g, s, w, n0: a.index0.length, n1: a.index1.length };
}

const LEG = [['L', 1, 1], ['R', -1, 1], ['L', 1, 0], ['R', -1, 0]], KEY = ['fl', 'fr', 'hl', 'hr'];
export class Cat {
  hairK = 1;
  constructor(name, spec, shells = 18) {
    if (spec.dog) return new Dog(name, spec, shells);
    this.name = name; this.spec = spec; this.root = new THREE.Group(); this.root.name = name; this.root.userData.chatte = !!MODELS[spec.model]?.pads; const m = this.m = MODELS[spec.model];
    this.pos = V(); this.yaw = 0; this.speed = 0; this.phase = 0; this.t = Math.random() * 9; this.sit = 0; this.lie = 0; this.air = 0; this.mode = 'stand'; this.act = null; this.actT = 0; this.quiet = 0;
    this.meowT = 0; this.talk = 0; this.scratchT = 0; this.pitch = 0; this.lookW = 0; this.blinkT = 2; this.lean = 0; this.pawT = 0; this.crouch = 0; this.earT = 0; this.vyaw = 0; this.acc = 0; this.shells = shells;
    this.J = m.joints.map(p => V(...p)); this.I = {}; m.bones.forEach((b, i) => this.I[b] = i); this.k = m.scale / .385;
    this.P = this.J.map(p => p.clone()); this.R = this.J.map(Q); this.S = this.J.map(() => V(1, 1, 1)); this.W = {}; for (const c in m.clips) this.W[c] = 0; this.ct = 0;
    this.build();
  }
  build() {
    const s = this.spec, m = this.m, G = geometries(m), C = h => ({ value: new THREE.Color(h) }), g = this.body = new THREE.Group(); this.root.add(g);
    this.bones = this.J.map(p => { const b = new THREE.Bone(); b.position.copy(p); g.add(b); return b; });
    this.head = this.bones[6]; this.skel = new THREE.Skeleton(this.bones, this.J.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    const u = this.u = { uN: { value: 16 }, uSh: { value: 1 }, uBlink: { value: 0 }, uJaw: { value: 0 }, uWet: U.wet, uFurMax: { value: m.furMax }, uLong: { value: s.long }, uWild: { value: s.wild }, uLie: { value: s.lie }, uSoft: { value: .05 }, uPadL: { value: new THREE.Vector4(...(m.pads || [0, 0, 0, 0])) }, uPadR: { value: new THREE.Vector4(...(m.pads || [0, 0, 0, 0])) }, uHead: { value: new THREE.Vector4(...(m.face || [0, 0, 0, 0]).slice(0, 4)) }, uFace: { value: new THREE.Vector4(...(m.face || [0, 0, 0, 0, 0, 0, 0, 0]).slice(4)) }, uHinge: { value: V(...m.hinge) }, uPush: { value: V() }, uDens: { value: s.dens }, uCol: C(s.base), uRoot: C(s.root), uTip: C(s.tip), uBack: C(s.back), uNose: C(s.nose), uInner: C(s.inner), uRim: { value: new THREE.Color(.34, .35, .38) }, uOwn: { value: s.own ? 1 : 0 }, uTon: { value: V(...(s.ton || [.985, 1, 1.02])) }, uLoin: { value: 1 }, uVar: { value: s.lisse ?? 1 } }; if (m.pads) u.uPadR.value.x *= -1;
    this.blinkK = m.blinkMax; const mk = (geo, sh) => { const o = new THREE.SkinnedMesh(geo, furMat(s, u, sh)); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; g.add(o); return o; };
    const skin = this.skin = mk(G.g, false), fur = this.fur = mk(G.s, true); skin.castShadow = true; fur.renderOrder = 1; const wp = V();
    // poils un par un, d'autant plus nombreux que la caméra est proche
    if (G.h) { const h = Object.assign(new THREE.InstancedBufferGeometry(), {}); for (const k in G.h.attributes) h.setAttribute(k, G.h.attributes[k]); h.setIndex(G.h.index); h.instanceCount = 130000; Object.assign(u, { uPx: { value: .0005 }, uSW: { value: .00030 } }); const o = this.hair = new THREE.SkinnedMesh(h, strandMat(s, u)); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 1; g.add(o); o.onAfterRender = r => r.getContext().colorMask(true, true, true, true); const sz = new THREE.Vector2();
      o.onBeforeRender = (r, sc, cam) => { r.getContext().colorMask(true, true, true, false); const d = lod(cam); r.getDrawingBufferSize(sz); u.uPx.value = .55 * 2 * Math.tan((cam.fov || 45) * Math.PI / 360) / (r.getRenderTarget()?.height || sz.y); u.uLoin.value = clamp(d * u.uPx.value * 1.2 / u.uSW.value, 1, 4.5); h.instanceCount = cam.userData.mirror || d > (this.flat ? 4 : 7) ? 0 : Math.round(130000 * this.hairK * clamp(1.25 - d * .12, .3, 1) / u.uLoin.value ** .96); if (this.uw) this.uw.uPx.value = u.uPx.value; }; }
    const lod = (cam) => { const d = wp.setFromMatrixPosition(this.root.matrixWorld).distanceTo(cam.position) * (cam.fov ? cam.fov / 45 : 1); return d; };
    skin.onBeforeRender = (r, sc, cam) => { const d = lod(cam); if (d > (m.pads ? 1.05 : 2) || cam.userData.mirror) skin.geometry.setDrawRange(G.n0, G.n1); else skin.geometry.setDrawRange(0, G.n0); };
    skin.onBeforeShadow = () => skin.geometry.setDrawRange(G.n0, G.n1);
    fur.onAfterRender = r => r.getContext().colorMask(true, true, true, true); fur.onBeforeRender = (r, sc, cam) => { r.getContext().colorMask(true, true, true, false); // l'alpha ne sert qu'au lissage des poils
      const d = lod(cam), near = d < (m.pads ? .7 : 1.8) && !cam.userData.mirror; u.uSh.value = m.pads ? clamp(.5 + (d - 1.4) * .2, .5, 1) : 1; const n = cam.userData.mirror ? 4 : m.pads && this.hair && d < 4 ? Math.min(this.shells, d < 1 ? 8 : 6) : Math.round(clamp(this.shells * (m.pads && d < 1.6 ? .6 : d < 1.6 ? 1 : 1.6 / d + .18), 5, this.shells)); fur.geometry.setDrawRange(near ? 0 : G.n0, near ? G.n0 : G.n1); fur.geometry.instanceCount = n; u.uN.value = n; };
    const h = this.J[6], head = this.head; this.eyes = m.eyes.map((e, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(e.r, 28, 20), eyeMat(s)); o.position.set(...e.p).sub(h); const y = e.yaw ?? .2; o.userData = { rx: -.03, ry: (i ? -1 : 1) * y }; o.rotation.set(-.03, (i ? -1 : 1) * y, 0, 'YXZ'); head.add(o); return o; });
    this.whisk = new THREE.Mesh(G.w, m.pads ? whiskMat(this.uw = { uPx: { value: .0009 } }) : new THREE.MeshStandardMaterial({ color: '#dfe3ea', roughness: .35, emissive: '#525a68', emissiveIntensity: .35, side: THREE.DoubleSide })); head.add(this.whisk); this.whisk.renderOrder = 2; if (m.pads) { this.whisk.frustumCulled = false; this.whisk.onBeforeRender = r => r.getContext().colorMask(true, true, true, false); this.whisk.onAfterRender = r => r.getContext().colorMask(true, true, true, true); }
    // intérieur de la gueule, visible quand elle s'ouvre
    const hg = V(...m.hinge).sub(h), k = m.scale, mo = this.mouth = new THREE.Group(); mo.position.copy(hg); head.add(mo); const jaw = this.jaw = new THREE.Group(); mo.add(jaw); mo.visible = false;
    const M = (c, r = .4) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), sp = (mat, x, y, z, a, b, c, p) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat); o.position.set(x * k, y * k, z * k); o.scale.set(a * k, b * k, c * k); p.add(o); return o; };
    if (m.pads) { const q = V(...m.mouth).sub(V(...m.hinge)), a = m.unit / k, X_ = 0, Y_ = q.y / k, Z_ = q.z / k; sp(M('#c97f86', .4), X_, Y_ - .045 * a, Z_ - .05 * a, .105 * a, .030 * a, .19 * a, jaw); for (const e of [-1, 1]) { const T = (x, y, z, L, p, up) => { const o = new THREE.Mesh(new THREE.ConeGeometry(.020 * a * k, L * a * k, 7), M('#f4efe2', .3)); o.position.set(x * a * k, (Y_ + y * a) * k, (Z_ + z * a) * k); if (!up) o.rotation.x = Math.PI; p.add(o); }; T(e * .105, .005, .115, .10, mo, 0); T(e * .085, -.03, .095, .07, jaw, 1); } } else {
    sp(M('#3a1216', .6), 0, -.022, .055, .040, .020, .060, mo); sp(M('#d98a90', .35), 0, -.030, .066, .021, .006, .052, jaw);
    const tooth = (x, y, z, L, p) => { const o = new THREE.Mesh(new THREE.ConeGeometry(.0042 * k, L * k, 7), M('#f4efe2', .3)); o.position.set(x * k, y * k, z * k); if (L > 0 && p === mo) o.rotation.x = Math.PI; p.add(o); };
    for (const e of [-1, 1]) { tooth(e * .019, -.022, .117, .024, mo); tooth(e * .016, -.022, .108, .017, jaw); } }
    this.tail = Array.from({ length: 6 }, () => [0, 0]); this.pose(0);
  }
  paint() {}
  setShells(n) { this.flat = n > 2; this.u.uSoft.value = this.flat ? .5 : .05; this.hairK = n > 2 ? .35 : n > 1.5 ? .52 : n > 1.3 ? .65 : 1; if (this.u.uSW) this.u.uSW.value = .00030 / Math.sqrt(this.hairK); this.shells = Math.max(6, Math.round(20 / n)); }
  meow() { this.meowT = .75; }
  /** Une syllabe : la gueule s'ouvre et se referme en d secondes, k = ampleur. */
  say(d, k = .8) { this.sy = { t: 0, d: Math.max(.09, d), k }; }
  /** Une phrase dite à voix haute : la gueule suit l'enveloppe du son. */
  parle(e, r = 1) { this.sy = null; this.mots = { e, r, t: 0 }; }
  /** Position de la gueule dans le monde. */
  mouthW(v) { return this.mouth.getWorldPosition(v); }
  // ---------- pose calculée : debout, marche, course, saut, griffades
  proc(dt) {
    const J = this.J, I = this.I, P = this.P, R = this.R, k = this.k, t = this.t, sp = this.speed, ph = this.phase, A = TAU * ph, air = this.air, w = this.spec.swing;
    const mv = smooth(.05, .5, sp), trot = smooth(1.3, 2.3, sp), run = smooth(2.9, 4.6, sp), scr = this.scratchT > 0 ? 1 : 0, br = Math.sin(t * 1.9) * .002 * k, cr = this.crouch * .055 * k;
    const jh = J[1], jc = J[4]; const flex = Math.cos(A - TAU * .93) * run; // +1 : ramassé, -1 : étendu
    let hy = jh.y + br * .5 - cr - run * .014 * k, cy = jc.y + br - cr * 1.25 - run * .020 * k - mv * (1 - run) * .004 * k, hz = jh.z, cz = jc.z;
    hy += mv * (1 - run) * Math.sin(A * 2 + .4) * .004 * k + run * Math.cos(A - TAU * .80) * .024 * k; cy += mv * (1 - run) * Math.sin(A * 2 + 1.9) * .004 * k + run * Math.cos(A - TAU * .36) * .024 * k;
    hz += flex * .040 * k - run * .008 * k; cz += -flex * .020 * k + run * .010 * k;
    const ap = this.airPitch || 0; if (air) { const L = (jc.z - jh.z) * .5; hy += -ap * L * .9 * air; cy += ap * L * .9 * air; hz -= .016 * k * air; cz += .022 * k * air; }
    if (scr) { cy = jh.y * 1.66; hy = jh.y * .82; cz = jc.z * .55; hz = jh.z * .55; }
    const ds = this.dresse || 0; if (ds) { const l = jc.distanceTo(jh) * 1.02, Y = clamp((this.appuiY ?? .4) - .035 * k, jh.y + l * .35, jh.y * .9 + l * .985), dy = Y - jh.y * .9, dz = Math.sqrt(Math.max(1e-4, l * l - dy * dy)); hy = lerp(hy, jh.y * .9, ds); cy = lerp(cy, Y, ds); hz = lerp(hz, jh.z * .62, ds); cz = lerp(cz, jh.z * .62 + dz, ds); }
    const sway = Math.sin(A) * mv * (1 - run), H = V(-Math.sin(A) * .003 * mv * k, hy, hz), C = V(sway * .003 * k - this.lean * .014, cy, cz), M = H.clone().add(C).multiplyScalar(.5);
    M.y += (flex * .030 + this.arch * .035) * k - cr * .1; M.x += this.lean * .012; const M2 = M.clone().multiplyScalar(2).addScaledVector(H, -.5).addScaledVector(C, -.5);
    const bez = u => T1.set(0, 0, 0).addScaledVector(H, (1 - u) * (1 - u)).addScaledVector(M2, 2 * u * (1 - u)).addScaledVector(C, u * u).clone(), tan = u => T1.set(0, 0, 0).addScaledVector(H, -2 * (1 - u)).addScaledVector(M2, 2 - 4 * u).addScaledVector(C, 2 * u).clone().normalize();
    const L0 = jc.z - jh.z; for (let i = 1; i <= 4; i++) { const u = (J[i].z - jh.z) / L0; P[i].copy(bez(u)); R[i].setFromUnitVectors(T2.copy(this.tan0(i)), tan(u)); R[i].multiply(QA.setFromAxisAngle(Z, sway * .05 * (1 - 2 * u))); }
    R[1].multiply(QA.setFromAxisAngle(X, -flex * .20)); P[0].set(0, 0, 0); R[0].identity();
    const cp = Math.atan2(tan(1).y, tan(1).z);
    // cou, tête
    const hO = J[6].clone().sub(jc).applyAxisAngle(X, -cp * .35); hO.z += run * .030 * k + trot * .008 * k; hO.y += -run * .030 * k - trot * .010 * k - this.crouch * .03 * k + Math.sin(A * 2 + 2.6) * .003 * mv * k + (scr ? .03 * k : 0); hO.y -= run * Math.cos(A - TAU * .36) * .014 * k + (this.boude || 0) * .009 * k; if (this.joie) hO.y += this.joie * (.010 + mv * (1 - run) * Math.abs(Math.sin(A)) * .008) * k; hO.x = -this.lean * .03;
    P[6].copy(C).add(hO); P[5].copy(C).add(T2.copy(J[5]).sub(jc).applyAxisAngle(X, -cp * .7)); R[5].setFromUnitVectors(T2.copy(J[6]).sub(J[5]).normalize(), T3.copy(P[6]).sub(P[5]).normalize()); R[6].setFromEuler(EU.set(run * .04, -this.lean * .12, 0, 'YXZ'));
    // queue : suit le corps avec du retard, haute quand il est content, tendue en course
    const base = T2.copy(J[9]).sub(jh).applyQuaternion(R[1]).add(H), bo = this.boude || 0, up = lerp(lerp(.30 + (this.mood || 0) * .75 * (1 - bo * .6) - bo * .22 + (this.joie || 0) * .5, .45 - bo * .3 + (this.joie || 0) * .4, trot), .62, run) + air * .45 + (this.qMur || 0) * 1.15 - (this.angry || 0) * .3 + (this.queueK || 0) * (1.25 + Math.sin(t * 46) * .05); let px = 0, py = -1.02, p = base.clone();
    for (let i = 0; i < 6; i++) { const f = i / 5, puff = (Math.sin(t * (1.5 + trot * 2) - f * 2.3) * (.30 * f + .05) + bo * Math.pow(Math.max(0, Math.sin(t * 1.05)), 6) * Math.sin(t * 9 - f * 2) * .55 * f) * (1 - run * .55) - this.vyaw * .10 * (1 - f * .5), e = i === 0 ? up * .55 : up * (.30 - f * .10) + Math.sin(t * 1.1 - f * 2.6) * .07 + run * Math.sin(A - f * 2.) * .12 + (i > 2 ? .10 + .12 * (1 - run) : 0); px += puff; py = clamp(py + e, -1.3, 1.45); const d = T3.set(Math.sin(px) * Math.cos(py * .4), Math.sin(py), -Math.cos(px) * Math.max(.06, Math.cos(py))).normalize(), L = J[9 + Math.min(i + 1, 5)].distanceTo(J[9 + Math.min(i, 4)]); P[9 + i].copy(p); R[9 + i].setFromUnitVectors(this.tail0, d); p = p.clone().addScaledVector(d, L); p.y = Math.max(p.y, .02 * k); }
    // pattes
    const duty = this.duty, S = this.stride * mv, off = [lerp(lerp(.25, .5, trot), .50, run), lerp(lerp(.75, 0, trot), .40, run), 0, lerp(.5, .90, run)];
    for (let l = 0; l < 4; l++) {
      const [sd, sx, f] = LEG[l]; let q = (ph + off[l]) % 1, u = 0, fz, fy = 0; const st = q < duty;
      if (st) fz = lerp(S * .5, -S * .5, q / duty); else { u = (q - duty) / (1 - duty); const e = u * u * (3 - 2 * u); fz = lerp(-S * .5, S * .5, e); fy = Math.sin(Math.PI * Math.pow(u, .8)) * lerp(lerp(.022, .040, trot), f ? .075 : .06, run) * k * mv; }
      const swing = st ? 0 : Math.sin(u * Math.PI) * mv; fz += run * (f ? -flex * .02 + .012 : flex * .05) * k;
      if (f) {
        const sc = I['scap' + sd], a = I['arm' + sd], b = I['fore' + sd], c = I['hand' + sd], ft = T4.copy(J[c]); ft.x *= 1 - run * .30 - trot * .12; ft.y += fy; ft.z += fz + (cz - jc.z) * .3;
        const reach = fz / (S * .5 + 1e-5) * mv; P[sc].copy(J[sc]).sub(jc).applyAxisAngle(X, -cp * .6).add(C); P[sc].y += (st ? .008 * mv * (1 - Math.abs(reach)) : -.004 * mv) * k + .006 * k * this.crouch; P[sc].z += reach * .010 * k; R[sc].setFromAxisAngle(X, -reach * .16 - cp * .6);
        P[a].copy(J[a]).sub(J[sc]).applyQuaternion(R[sc]).add(P[sc]);
        if (air) ft.lerp(T5.set(J[c].x * .9, cy - (jc.y - J[c].y) * (ap > 0 ? .52 : .84), cz + (ap > 0 ? .10 : .15) * k), air);
        if (scr) { const g = Math.sin(this.t * 13 + (sx > 0 ? 0 : Math.PI)); ft.set(J[c].x * .8, jh.y * 1.86 + g * .05 * k, jc.z + .125 * k); }
        if (this.pawT > 0 && sx < 0) { const g = Math.sin(clamp(1 - this.pawT / .45) * Math.PI); ft.y += g * .12 * k; ft.z += g * .11 * k; } if (this.hold) ft.set(J[c].x, J[c].y + .1 * k, J[c].z + .06 * k);
        const K = ik(P[a], ft, J[a].distanceTo(J[b]), J[b].distanceTo(J[c]), T5.set(sx * .12, 0, -1)); P[b].copy(K); P[c].copy(ft); R[a].setFromUnitVectors(T2.copy(J[b]).sub(J[a]).normalize(), T3.copy(K).sub(P[a]).normalize()); R[b].setFromUnitVectors(T2.copy(J[c]).sub(J[b]).normalize(), T3.copy(ft).sub(K).normalize());
        const late = st ? smooth(.72, 1, q / duty) * mv : 0; R[c].setFromAxisAngle(X, swing * 1.15 * smooth(1, .55, u) + late * .55 + air * (ap > 0 ? 1.1 : .25) - (scr ? 1.35 : 0) - (this.pawT > 0 && sx < 0 ? .5 : 0));
      } else {
        const a = I['thigh' + sd], b = I['shin' + sd], h = I['meta' + sd], c = I['foot' + sd], ft = T4.copy(J[c]); ft.x *= 1 - run * .22 - trot * .10; ft.y += fy; ft.z += fz + (hz - jh.z) * .4;
        P[a].copy(J[a]).sub(jh).applyQuaternion(R[1]).add(H); if (air) ft.lerp(T5.set(J[c].x * .9, hy - (jh.y - J[c].y) * (ap > -.05 ? .92 : .66), hz + (ap > -.05 ? -.13 : .05) * k), air); if (scr) { ft.copy(J[c]); ft.z += .02 * k; }
        const late = st ? smooth(.45, 1, q / duty) * mv : 0; let ang = late * lerp(.45, .85, run) + swing * .55 + air * (ap > -.05 ? .55 : .1) - (st ? smooth(.4, 0, q / duty) * .22 * mv : 0) - cr / k * 2.2;
        const hk = T6.copy(J[h]).sub(J[c]).applyAxisAngle(X, ang).add(ft); const K = ik(P[a], hk, J[a].distanceTo(J[b]), J[b].distanceTo(J[h]), T5.set(sx * .22, .15, 1)); P[b].copy(K); P[h].copy(hk); P[c].copy(ft);
        R[a].setFromUnitVectors(T2.copy(J[b]).sub(J[a]).normalize(), T3.copy(K).sub(P[a]).normalize()); R[b].setFromUnitVectors(T2.copy(J[h]).sub(J[b]).normalize(), T3.copy(hk).sub(K).normalize()); R[h].setFromUnitVectors(T2.copy(J[c]).sub(J[h]).normalize(), T3.copy(ft).sub(hk).normalize()); R[c].setFromAxisAngle(X, late * .5 + swing * .9 * smooth(1, .5, u) + air * .9);
      }
    }
    for (const s of this.S) s.set(1, 1, 1);
  }
  /** Un point du monde vu depuis le corps. */
  loc(p, o = V()) { return o.copy(p).sub(this.root.position).applyAxisAngle(Y1, -this.yaw); }
  /** Une patte avant menée vers un point : bras.L / bras.R = { p: point du monde, k: 0..1, t: cassé du poignet }. L'épaule suit, la patte ne s'étire pas. */
  tend() {
    const J = this.J, I = this.I, P = this.P, R = this.R, B = this.bras; for (const sd of ['L', 'R']) { const b0 = B[sd], w = b0 && b0.k; if (!(w > .002)) continue; const sx = sd === 'L' ? 1 : -1, sc = I['scap' + sd], a = I['arm' + sd], b = I['fore' + sd], c = I['hand' + sd], F = this.loc(b0.p, T4), l1 = J[a].distanceTo(J[b]), l2 = J[b].distanceTo(J[c]);
      T5.copy(F).sub(P[a]); const far = T5.length() - (l1 + l2) * .96; if (far > 0) { T5.setLength(Math.min(far, .05 * this.k) * w); P[a].add(T5); P[sc].addScaledVector(T5, .6); }
      const K = ik(P[a], F, l1, l2, T5.set(sx * .30, -.25, -1)); P[b].lerp(K, w); P[c].lerp(F, w); T2.copy(J[b]).sub(J[a]).normalize(); T3.copy(P[b]).sub(P[a]).normalize(); R[a].slerp(QA.setFromUnitVectors(T2, T3), w); T2.copy(J[c]).sub(J[b]).normalize(); T3.copy(P[c]).sub(P[b]).normalize(); R[b].slerp(QA.setFromUnitVectors(T2, T3), w);
      const av = Math.atan2(T3.z, -T3.y); R[c].slerp(QA.setFromEuler(EU.set(-av * .55 + (b0.t || 0), sx * -(b0.in || 0), 0, 'YXZ')), w); }
  }
  /** La gueule va chercher quelque chose : tete = { p: point du monde, k, nez: 0..1 penche le museau }. */
  avance() {
    const q = this.tete, w = q && q.k; if (!(w > .002)) return; const J = this.J, P = this.P, R = this.R; QA.setFromEuler(EU.set((q.nez ?? .5) * w, 0, 0)); R[6].multiply(QA); QA.setFromEuler(EU.set((q.nez ?? .5) * .4 * w, 0, 0)); R[5].multiply(QA);
    const m = T2.set(...this.m.mouth).sub(J[6]).applyQuaternion(R[6]).add(P[6]), d = this.loc(q.p, T3).sub(m), l = d.length(), mx = (q.max ?? .15) * this.k; if (l > mx) d.setLength(mx); P[6].addScaledVector(d, w); P[5].addScaledVector(d, w * .55); P[4].addScaledVector(d, w * .12);
  }
  tan0(i) { this._t0 ??= [1, 2, 3, 4].map(j => { const a = this.J[Math.max(1, j - 1)], b = this.J[Math.min(4, j + 1)]; return b.clone().sub(a).normalize(); }); return this._t0[i - 1]; }
  get tail0() { return this._tl ??= this.J[10].clone().sub(this.J[9]).normalize(); }
  mixClip(name, w, acc) { // mélange une image du mouvement enregistré dans la pose
    const c = this.m.clips[name], A = this.m.a.clips, f = (this.ct / c.dur % 1) * c.n, i0 = Math.floor(f) % c.n, i1 = (i0 + 1) % c.n, u = f - Math.floor(f), k = w / acc, o0 = (c.off + i0) * 310, o1 = (c.off + i1) * 310;
    for (let b = 0; b < 31; b++) { const a = o0 + b * 10, d = o1 + b * 10, g = (j, s) => (A[a + j] * (1 - u) + A[d + j] * u) / s; T1.set(g(0, 8000), g(1, 8000), g(2, 8000)); QA.set(A[a + 3], A[a + 4], A[a + 5], A[a + 6]).normalize(); QB.set(A[d + 3], A[d + 4], A[d + 5], A[d + 6]).normalize(); QA.slerp(QB, u); T2.set(g(7, 8000), g(8, 8000), g(9, 8000)); this.P[b].lerp(T1, k); this.R[b].slerp(QA, k); this.S[b].lerp(T2, k); }
    return lerp(c.blink[i0], c.blink[i1], u) * w;
  }
  pose(dt) {
    let tot = 0; for (const c in this.W) tot += this.W[c]; tot = Math.min(1, tot); let acc = 1 - tot, cb = 0; this.proc(dt); for (const c in this.W) if (this.W[c] > .001) { acc += this.W[c]; cb += this.mixClip(c, this.W[c], acc); }
    // regard, miaou, parole
    const meow = this.meowT > 0 ? Math.sin(clamp(1 - this.meowT / .75) * Math.PI) : 0, talk = this.talk; this.meowV = Math.max(meow, talk); const t = this.t, mv = smooth(.05, .5, this.speed), rest = 1 - this.W.sleep, groom = 1 - this.W.groom;
    let ly = clamp(this.lookYaw || 0, -1.2, 1.2) * this.lookW, lp = clamp(this.lookPitch || 0, -.6, .7) * this.lookW + meow * .32 + talk * .10; ly += (Math.sin(t * .43) * .20 + Math.sin(t * .17 + 2) * .18) * (1 - mv) * (1 - this.lookW); lp += Math.sin(t * .31 + 1) * .06 * (1 - mv);
    ly *= rest * groom; lp *= rest * groom; const tilt = ((this.tilt || 0) + Math.sin(t * .37) * .05 * (1 - mv) + talk * Math.sin(t * 5.1) * .05) * rest;
    QA.setFromEuler(EU.set(-lp * .35, ly * .35, 0, 'YXZ')); this.R[5].premultiply(QA); QA.setFromEuler(EU.set(-lp, ly, tilt, 'YXZ')); this.R[6].premultiply(QA); this.P[6].x += Math.sin(ly) * .022 * this.k; this.P[6].z -= (1 - Math.cos(ly)) * .03 * this.k;
    if (this.bras) this.tend(); if (this.tete) this.avance();
    // oreilles
    const ang = Math.max(this.angry || 0, (this.boude || 0) * .26), run = smooth(3, 5, this.speed), fold = this.spec.model === 'vroom' ? .4 : 1;
    for (const [i, e] of [[7, 1], [8, -1]]) { const tw = this.earT > 0 && e > 0 ? Math.sin(this.earT * 40) * .25 : 0, idle = Math.sin(t * .9 + e * 2) > .92 ? .25 : 0; QA.setFromEuler(EU.set((-run * .45 - ang * .75 + (this.listen || 0) * .1) * fold, (e * ang * .5 + e * ((this.listen || 0) * .35 * Math.sin(t * 5)) - e * idle) * fold, -e * (ang * .45 + run * .12) * fold + tw * fold, 'YXZ')); this.P[i].copy(this.J[i]).sub(this.J[6]).applyQuaternion(this.R[6]).add(this.P[6]); this.R[i].copy(this.R[6]).multiply(QA); this.S[i].set(1, 1, 1); }
    for (let i = 0; i < 31; i++) { const b = this.bones[i]; b.position.copy(this.P[i]); b.quaternion.copy(this.R[i]); b.scale.copy(this.S[i]); }
    // visage
    const m0 = this.m.pads ? .05 + .04 * Math.sin(t * .23) : 0;
    const bl = this.blinkT < .16 ? Math.sin(this.blinkT / .16 * Math.PI) : 0, close = this.sleep ? 1 : this.happy ? .78 : 0; const B = Math.max(bl, m0, close * smooth(0, .6, this.sleep ? this.W.sleep + this.W.lie : 1), cb, meow * .40, ang * .34, (this.boude || 0) * .30); this.u.uBlink.value = B * this.blinkK;
    const jaw = this.jawV = damp(this.jawV || 0, Math.max(meow * .62, talk * .46 * (this.mord ? .5 : 1), (this.mord || 0) * .24, (this.mache || 0) * (.10 + .20 * Math.max(0, Math.sin(t * 17)))), 32, dt || .001); this.u.uJaw.value = jaw; this.jaw.rotation.x = jaw; this.mouth.visible = jaw > .02;
    for (const e of this.eyes) { e.visible = B < .97; const ey = clamp((this.lookYaw || 0) * this.lookW - ly, -.3, .3) + Math.sin(Math.floor(t * .7) * 7.3) * .10 * (1 - this.lookW), ex = Math.sin(Math.floor(t * .7) * 3.1) * .04; e.rotation.x = damp(e.rotation.x, e.userData.rx + ex, 18, dt); e.rotation.y = damp(e.rotation.y, e.userData.ry + ey, 18, dt); e.material.uniforms.uP.value = damp(e.material.uniforms.uP.value, clamp((this.pupil ?? .62 + .22 * U.night.value) + ang * .4 + this.air * .3), 4, dt); }
    this.u.uPush.value.set(-this.vyaw * .06, -.10 - (this.acc || 0) * .01, -clamp(this.speed * .05, 0, .3));
  }
  update(dt) {
    if (this.mots) { const m = this.mots, i = (m.t += dt * m.r) * 60, a = m.e[i | 0] ?? 0, b = m.e[(i | 0) + 1] ?? 0; this.talk = i > m.e.length ? 0 : Math.pow(a + (b - a) * (i % 1), .8) * (.92 + .16 * Math.sin(m.t * 23)); if (i > m.e.length + 3) { this.mots = null; this.talk = 0; } } else if (this.sy) { const y = this.sy; y.t += dt; const u = y.t / y.d; this.talk = u < 1 ? Math.sin(Math.PI * Math.pow(u, .7)) * y.k : 0; if (u >= 1.3) { this.sy = null; this.talk = 0; } }
    this.t += dt; const sp = this.speed, run = smooth(2.9, 4.6, sp), trot = smooth(1.3, 2.3, sp), sw = this.spec.swing; this.duty = lerp(lerp(.64, .5, trot), .30, run); this.stride = Math.max(.02, lerp(lerp(Math.min(sw * 1.35, .05 + sp * .1), sw * 1.75, trot), sw * 2.35, run)); this.arch = damp(this.arch || 0, this.arched ? 1 : 0, 6, dt);
    const fr = Math.min(sp * this.duty / this.stride, lerp(5, 4.1, run)); this.phase = (this.phase + dt * fr) % 1; this.acc = damp(this.acc, (sp - (this.ps ?? sp)) / Math.max(dt, .001), 8, dt); this.ps = sp;
    const m = this.mode, still = sp < .1 && !this.air; this.queueK = damp(this.queueK || 0, this.queue || 0, 7, dt); this.sit = damp(this.sit, m === 'sit' && still ? this.squat || 1 : 0, 7, dt); this.lie = damp(this.lie, m === 'lie' && still ? 1 : 0, 4, dt); if (this.sit < .002) this.sit = 0; if (this.lie < .002) this.lie = 0;
    // petites habitudes : toilette, étirement
    if (still && !this.busy && !this.sleep && !this.talk && this.scratchT <= 0) { this.quiet += dt; if (!this.act && this.quiet > 5.5 && m === 'sit' && !this.lookAtHard) { this.act = 'groom'; this.actT = 4.8; this.ct = 0; this.quiet = -6 - Math.random() * 9; } } else { if (this.quiet > 0) this.quiet = 0; if (!still) this.act = null; }
    if (this.act) { this.actT -= dt; if (this.actT <= 0 || (this.act === 'groom' && m !== 'sit')) this.act = null; }
    const want = !still ? null : m === 'lie' ? (this.sleep ? 'sleep' : 'lie') : m === 'sit' ? (this.act === 'groom' ? 'groom' : 'sit') : this.act === 'stretch' ? 'stretch' : null; this.ct += dt;
    for (const c in this.W) { this.W[c] = damp(this.W[c], c === want ? (c === 'sit' && this.squat) || 1 : 0, still ? 5.5 : 14, dt); if (this.W[c] < .002) this.W[c] = 0; else if (c === want && !this.squat && this.W[c] > .995) this.W[c] = 1; }
    let tot = 0; for (const c in this.W) tot += this.W[c]; if (tot > 1) for (const c in this.W) this.W[c] /= tot;
    this.meowT = Math.max(0, this.meowT - dt); this.scratchT = Math.max(0, this.scratchT - dt); this.pawT = Math.max(0, this.pawT - dt); this.earT = Math.max(0, this.earT - dt); this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.5 + Math.random() * 4; if (Math.random() < .5) this.earT = .4; }
    if (this.lookAt) { const d = T1.copy(this.lookAt).sub(this.pos); this.lookYaw = damp(this.lookYaw || 0, angDiff(this.yaw, Math.atan2(d.x, d.z)), 6, dt); this.lookPitch = damp(this.lookPitch || 0, Math.atan2(d.y - this.spec.hy * 1.25, Math.hypot(d.x, d.z)), 6, dt); }
    this.lookW = damp(this.lookW, this.lookAt && Math.abs(this.lookYaw) < 2 ? 1 : 0, 5, dt);
    const dy = angDiff(this.prevYaw ?? this.yaw, this.yaw) / Math.max(dt, .001); this.prevYaw = this.yaw; this.vyaw = damp(this.vyaw, clamp(dy, -6, 6), 8, dt); this.lean = damp(this.lean, clamp(this.vyaw * .14, -.6, .6) * smooth(.2, 2, sp), 8, dt);
    this.root.position.copy(this.pos); if (this.solOk) { this.root.position.y = this.sol; this.solOk = 0; } if (this.mince > .001 || this.fin) { this.fin = this.mince > .001; this.root.scale.x = this.root.scale.z * (1 - .5 * this.mince); } this.root.rotation.set(-this.pitch, this.yaw, -this.lean * .24 * smooth(2, 5, sp), 'YXZ'); this.pose(dt);
  }
}
const T1 = V(), T2 = V(), T3 = V(), T4 = V(), T5 = V(), T6 = V(), X = V(1, 0, 0), Z = V(0, 0, 1), Y1 = V(0, 1, 0), QA = Q(), QB = Q(), EU = new THREE.Euler();
function ik(A, F, l1, l2, bend) { // deux os ; F est ramenée à portée si besoin
  const d = F.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * .998; if (L > mx) { d.multiplyScalar(mx / L); F.copy(A).add(d); L = mx; } L = Math.max(L, Math.abs(l1 - l2) + .001); d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), b = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
  return A.clone().addScaledVector(d, a).addScaledVector(b, h);
}
