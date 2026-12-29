// Le chien Brutus : corps organique (champ de distance), fourrure rase en coquilles, squelette et animation procédurale.
import * as THREE from 'three';
import { sdfMesh, primDist, primBounds, P, clamp, lerp, damp, smooth, noise, fbm, TAU, angDiff, U } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const DOG = {
  dog: { hy: .36, L: .21, bodyR: .15, belly: .0, headR: .12, headH: .1, headF: .17, legR: .046, tailLen: .08, tailR: .024, ears: 'dog', eye: '#4a2c14', eyeR: .021, fur: .006, cheeks: .055, base: '#b98a5c', dark: '#5d3d25', light: '#efe2cf', stripes: .0, nose: '#141214', dog: true },
};

function furMat(shell) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, envMapIntensity: .55 });
  const u = { uH: { value: shell }, uRim: { value: new THREE.Color('#7fa4d8') }, uWet: U.wet };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aLen; varying vec3 vB; varying float vL; uniform float uH, uWet;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vB=position; vL=aLen; vec3 cd=normalize(normal+vec3(0.,-.35,-1.)*(uH*.95+.1)); transformed+=cd*aLen*uH*mix(1.,.86,uWet);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying float vL; uniform float uH, uWet; uniform vec3 uRim;
      vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(uH>0.){ vec3 q=vB*vec3(330.,330.,210.); q+=.6*sin(q.zxy*.31); vec3 c=floor(q),f=fract(q)-.5; vec3 r=h33(c+50.);
        float w=length(f-(r-.5)*.45); float len=.45+.55*r.x; if(vL<.0008||uH>len||w>.62*(1.-uH*.72/len)) discard;
        diffuseColor.rgb*=.82+.36*r.y; }
      diffuseColor.rgb*=mix(.42,1.12,pow(uH,.8))*mix(1.,.82,uWet);
      if(vL<.0008) diffuseColor.rgb*=2.;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.55,uWet);`)
      .replace('#include <opaque_fragment>', `float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); outgoingLight+=diffuseColor.rgb*(vec3(.12,.14,.19)+vec3(.10,.08,.05)*max(normal.y,0.)); outgoingLight+=uRim*rim*diffuseColor.rgb*(.25+.75*uH)*.55;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fur'; m.userData.u = u; return m;
}

function eyeMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uP: { value: .72 }, uBlink: { value: 0 }, uGlow: { value: .3 }, uLid: { value: new THREE.Color('#3a3028') } },
    vertexShader: 'varying vec3 vP,vN,vV;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 vP,vN,vV;uniform vec3 uC,uLid;uniform float uP,uBlink,uGlow;void main(){vec3 p=normalize(vP);vec2 q=p.xy;float r=length(q);
      vec3 c=mix(uC*1.15,uC*.35,smoothstep(.35,.86,r));c*=.8+.35*sin(atan(q.y,q.x)*22.)*smoothstep(.1,.6,r);c=mix(c,uC*vec3(.6,1.1,.6),.25*smoothstep(.5,.1,r));
      float pu=length(q*vec2(1./mix(.16,.66,uP),1./.7));c*=smoothstep(.92,1.04,pu);c=mix(c,vec3(.01),smoothstep(.8,.92,r));
      vec3 n=normalize(vN),v=normalize(vV);float s=pow(max(dot(reflect(-v,n),normalize(vec3(.25,.75,.6))),0.),70.);float s2=pow(max(dot(reflect(-v,n),normalize(vec3(-.5,.35,.8))),0.),40.);
      c*=.42+uGlow;c+=vec3(1.2)*s+vec3(.35,.45,.7)*s2;float lid=1.-uBlink*2.;if(p.y>lid*.98+.12*(1.-p.x*p.x)-.1||p.y<-lid)c=uLid*.35;gl_FragColor=vec4(c,1.);}` });
}

function earGeo(kind, R) {
  const pos = [], idx = [], uv = [], n = 9, m = 12;
  const S = { big: [.06, .084, .022], small: [.044, .044, .015], fold: [.066, .06, .014], dog: [.07, .075, .018] }[kind];
  for (let i = 0; i <= m; i++) { const t = i / m; // t : base -> pointe
    for (let j = 0; j <= n; j++) { const s = j / n * 2 - 1; const w = S[0] * .5 * Math.pow(1 - t, .62) * (1 + .25 * Math.sin(t * 3)) + .0012;
      let x = s * w, y = t * S[1], z = -(1 - s * s) * S[2] * (1 - t * .7);
      if (kind === 'fold' || kind === 'dog') { const fo = kind === 'fold'; const y0 = S[1] * (fo ? .2 : .3); if (y > y0) { const L = y - y0, r = S[1] * (fo ? .24 : .16), a = Math.min(L / r, fo ? 2.5 : 2.35), rest = Math.max(0, L - a * r); const yy = y0 + r * Math.sin(a) + Math.cos(a) * rest, zz = r * (1 - Math.cos(a)) + Math.sin(a) * rest; y = yy; z = z * .4 + zz; } }
      pos.push(x, y, z); uv.push(s, t); } }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function earMat(spec) {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .85, side: THREE.DoubleSide, envMapIntensity: .5 });
  const u = { uO: { value: new THREE.Color(spec.base) }, uI: { value: new THREE.Color(spec.dog ? '#8a5a48' : '#d08f86') } }; m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;uniform vec3 uO,uI;')
      .replace('#include <color_fragment>', `float edge=max(abs(vE.x),vE.y*.6);float n=fract(sin(floor(vE.x*34.)*12.9+floor(vE.y*9.)*3.)*4375.5);vec3 inr=mix(uI*.7,uO,smoothstep(.55,.98,edge+n*.16));inr=mix(inr,uO*1.25,step(.72,n)*step(vE.y,.5)*.6);
      diffuseColor.rgb=gl_FrontFacing?inr:uO*(.75+.4*n);`); };
  m.customProgramCacheKey = () => 'ear'; return m;
}

const LEGS = [['fl', 1, 1], ['fr', -1, 1], ['hl', 1, 0], ['hr', -1, 0]];
export class Dog {
  constructor(name, spec, shells = 5) {
    this.name = name; this.spec = spec; this.root = new THREE.Group(); this.root.name = name;
    this.pos = V(0, 0, 0); this.yaw = 0; this.speed = 0; this.phase = 0; this.t = Math.random() * 9; this.sit = 0; this.lie = 0; this.air = 0; this.mode = 'stand';
    this.meowT = 0; this.scratchT = 0; this.pitch = 0; this.look = V(0, 0, 1); this.lookW = 0; this.blinkT = 2; this.lean = 0; this.pawT = 0; this.crouch = 0; this.earT = 0; this.rollT = 0; this.vyaw = 0;
    this.build(shells);
  }
  build(shells) {
    const s = this.spec, { hy, L, bodyR: R, headR: H, legR: l } = s, dog = !!s.dog, k = dog ? 1.75 : 1;
    const B = this.bind = []; const bone = (p, d) => { B.push({ p: V(...p), d: V(...d).normalize() }); return B.length - 1; };
    const hd = [0, hy + s.headH, L + s.headF + .04 * k];
    bone([0, hy, -L], [0, 0, 1]); bone([0, hy, 0], [0, 0, 1]); bone([0, hy, L], [0, 0, 1]);
    bone([0, hy + .035 * k, L + .05 * k], [0, hd[1] - hy - .035 * k, hd[2] - L - .05 * k]); bone(hd, [0, 0, 1]);
    const tn = 6, ts = this.ts = s.tailLen / tn, tb = [0, hy + R * .45, -L - R * .62]; this.tb = tb;
    for (let i = 0; i < tn; i++) bone([0, tb[1], tb[2] - i * ts], [0, 0, -1]);
    const w = this.w = R * .55; const legs = this.legs = {};
    const ank = .024 * k, elbowY = hy * .52;
    for (const [n, sx, f] of LEGS) {
      if (f) { const a = [sx * w, hy - .025 * k, L], b = [sx * w * .98, elbowY, L - .022 * k], c = [sx * w * .85, ank, L + .004]; const i = bone(a, sub(b, a)); bone(b, sub(c, b)); bone(c, [0, 0, 1]); legs[n] = { i, sx, f, a, b, c, l1: dist(a, b), l2: dist(b, c) }; }
      else { const a = [sx * w * .95, hy - .005, -L], b = [sx * w * 1.15, hy * .56, -L + .045 * k], c = [sx * w, hy * .36, -L - .045 * k], d = [sx * w * .95, ank, -L - .012 * k]; const i = bone(a, sub(b, a)); bone(b, sub(c, b)); bone(c, sub(d, c)); bone(d, [0, 0, 1]); legs[n] = { i, sx, f, a, b, c, d, l1: dist(a, b), l2: dist(b, c), l3: dist(c, d) }; }
    }
    // --- primitives du corps
    const pr = []; const add = (...a) => { const p = P(...a); pr.push(p); return p; };
    add([0, hy + .004, -L], [0, hy - s.belly, -L * .3], R * .95, R * .98, 0, .04 * k, .9);
    add([0, hy - s.belly, -L * .35], [0, hy - s.belly * .8, L * .45], R * .97, R * .99, 1, .04 * k, .9);
    add([0, hy - .002, L * .4], [0, hy + .006, L + .012 * k], R * 1.0, R * .88, 2, .04 * k, .88);
    add([0, hy + .012 * k, L + .02 * k], [0, hd[1] - H * .35, hd[2] - H * .45], R * .74, H * .72, 3, .045 * k);
    const h = (x, y, z) => [hd[0] + x * H, hd[1] + y * H, hd[2] + z * H];
    add(h(0, .05, -.08), h(0, .0, .12), H, H * .93, 4, .02 * k, 1.06);
    for (const e of [1, -1]) { add(h(e * .42, -.3, .28), h(e * .35, -.38, .5), H * .48 + s.cheeks * .5, H * .36 + s.cheeks * .3, 4, .025 * k); add(h(e * .17, -.36, dog ? 1.0 : .86), h(e * .2, -.42, dog ? .95 : .82), H * .25, H * .21, 4, .012); }
    if (dog) { add(h(0, -.2, .5), h(0, -.25, .95), H * .55, H * .42, 4, .03); for (const e of [1, -1]) add(h(e * .35, -.4, .8), h(e * .42, -.72, .7), H * .26, H * .2, 4, .02); }
    add(h(0, .12, .6), h(0, -.14, .9), H * .3, H * .17, 4, .02); add(h(0, -.58, .62), h(0, -.6, .7), H * .19, H * .16, 4, .016);
    for (let i = 0; i < tn; i++) { const t0 = i / tn, t1 = (i + 1) / tn, r = t => s.tailR * (1 - .35 * t) * (s.ears === 'fold' ? 1 + .15 * Math.sin(t * 3) : 1); add([0, tb[1], tb[2] - i * ts + (i ? 0 : .03)], [0, tb[1], tb[2] - (i + 1) * ts], r(t0), r(t1), 5 + i, .012); }
    for (const n in legs) { const g = legs[n], i = g.i, x = g.sx;
      if (g.f) { add(g.a, g.b, l * 1.55, l * 1.02, i, .035 * k); add(g.b, g.c, l * 1.0, l * .78, i + 1, .012); add([g.c[0], ank * .82, g.c[2] + .002], [g.c[0], ank * .72, g.c[2] + .026 * k], l * .95, l * .92, i + 2, .012); }
      else { add(g.a, g.b, l * 2.35, l * 1.4, i, .035 * k, .8); add(g.b, g.c, l * 1.25, l * .78, i + 1, .015); add(g.c, g.d, l * .76, l * .74, i + 2, .012); add([g.d[0], ank * .8, g.d[2] - .004], [g.d[0], ank * .72, g.d[2] + .032 * k], l * .88, l * .95, i + 3, .012); } }
    const f = (x, y, z) => { let d = 1e3; for (const p of pr) { const e = primDist(p, x, y, z); if (e > .12 && d < .12) continue; if (d > 1) d = e; else { const q = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.min(d, e) - q * q * p.k * .25; } } return d; };
    const [mn, mx] = primBounds(pr, .02 * k); const geo = sdfMesh(f, mn, mx, (dog ? .013 : .0078));
    const ps = geo.attributes.position, nv = ps.count, SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), LEN = new Float32Array(nv), nm = geo.attributes.normal;
    const eR = s.eyeR, eyeP = this.eyeP = [1, -1].map(e => dog ? h(e * .42, .22, .93) : h(e * .42, .1, s.ears === 'big' ? .835 : .785)); const noseP = h(0, dog ? -.08 : -.17, dog ? 1.4 : 1.115);
    this.region = [];
    for (let v = 0; v < nv; v++) {
      const x = ps.getX(v), y = ps.getY(v), z = ps.getZ(v); const W = {};
      let main = 0, best = 9; for (const p of pr) { const d = primDist(p, x, y, z); if (d < best) { best = d; main = p.bone; } W[p.bone] = Math.max(W[p.bone] || 0, Math.exp(-Math.max(d + .012, 0) / (p.bone < 5 ? .02 : .0085) / k)); }
      const o = Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 4); let t = 0; for (const a of o) t += a[1]; if (t < 1e-9) { o.length = 0; o.push([main, 1]); t = 1; }
      o.forEach((a, i) => { SI[v * 4 + i] = +a[0]; SW[v * 4 + i] = a[1] / t; });
      let len = s.fur; const de = Math.min(...eyeP.map(e => Math.hypot(x - e[0], y - e[1], z - e[2]))), dn = Math.hypot(x - noseP[0], y - noseP[1], z - noseP[2]);
      if (main === 4) { len *= lerp(.75, .22, smooth(-.1, .75, (z - hd[2]) / H)); len *= smooth(eR * .9, eR * 2.1, de) * smooth(H * .1, H * .26, dn); if (s.cheeks > .01 && Math.abs(x) > H * .75 && y < hd[1]) len *= 1.5; }
      if (main === 3) len *= 1.25; if (main >= 5 && main < 11) len *= s.ears === 'big' ? 1 : 1.45; if (main >= 11) len *= y < .05 * k ? .3 : .55;
      LEN[v] = len; this.region.push(main);
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); geo.setAttribute('aLen', new THREE.BufferAttribute(LEN, 1)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    this.geo = geo; this.hd = hd; this.H = H; this.noseP = noseP;
    this.bones = B.map(b => { const o = new THREE.Bone(); o.position.copy(b.p); return o; });
    this.skel = new THREE.Skeleton(this.bones, B.map(b => new THREE.Matrix4().makeTranslation(-b.p.x, -b.p.y, -b.p.z)));
    const g = this.body = new THREE.Group(); this.root.add(g); this.bones.forEach(b => g.add(b));
    this.shells = [];
    for (let i = 0; i <= shells; i++) { const m = new THREE.SkinnedMesh(geo, furMat(i / shells)); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.renderOrder = 1; if (i % 5) m.layers.set(1); g.add(m); this.shells.push(m); }
    // --- tête : yeux, truffe, oreilles, moustaches
    const head = this.bones[4], local = p => V(p[0] - hd[0], p[1] - hd[1], p[2] - hd[2]);
    this.eyes = eyeP.map((e, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(eR, 20, 16), eyeMat(s.eye)); m.position.copy(local(e)); m.rotation.y = (i ? -1 : 1) * .3; m.rotation.x = -.06; head.add(m); return m; });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(H * (dog ? .19 : .125), 12, 10), new THREE.MeshStandardMaterial({ color: s.nose, roughness: .35 })); nose.scale.set(1.25, .85, .7); nose.position.copy(local(noseP)); head.add(nose);
    const mouth = new THREE.Group(), mm = new THREE.MeshBasicMaterial({ color: '#2a1614' });
    for (const e of [1, -1]) { const c = new THREE.QuadraticBezierCurve3(local(h(0, -.3, dog ? 1.33 : 1.09)), local(h(e * .08, -.47, dog ? 1.3 : 1.085)), local(h(e * .27, -.44, dog ? 1.18 : 1.0))); mouth.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, H * .013, 5), mm)); } head.add(mouth);
    this.jaw = new THREE.Mesh(new THREE.SphereGeometry(H * .16, 12, 10), new THREE.MeshStandardMaterial({ color: '#7a2f33', roughness: .5 })); this.jaw.position.copy(local(h(0, -.47, dog ? 1.12 : .93))); this.jaw.scale.set(1, .01, .55); head.add(this.jaw);
    this.earMat = earMat(s); this.ears = [1, -1].map(e => { const m = new THREE.Mesh(earGeo(s.ears, H), this.earMat); const big = s.ears === 'big', fold = s.ears === 'fold'; m.position.copy(local(h(e * (big ? .56 : dog ? .72 : .58), big ? .66 : fold ? .7 : .7, big ? -.02 : fold ? .1 : .06))); m.rotation.set(fold ? -.12 : -.08, e * (big ? .45 : fold ? .42 : .3), -e * (big ? .44 : fold ? .62 : .5)); m.userData = { e, rx: m.rotation.x, rz: m.rotation.z, ry: m.rotation.y }; m.castShadow = true; head.add(m); return m; });
    if (!dog) { const wp = []; for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const a = local(h(e * .3, -.32 - i * .045, .9)), len = H * (1.5 + .3 * Math.sin(i * 2.1)); let px = a.x, py = a.y, pz = a.z; for (let j = 1; j <= 5; j++) { const t = j / 5, nx = a.x + e * len * t, ny = a.y + (2 - i) * .2 * H * t - t * t * .16 * H, nz = a.z - t * t * .5 * H; wp.push(px, py, pz, nx, ny, nz); px = nx; py = ny; pz = nz; } }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); this.whisk = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .16 })); head.add(this.whisk); }
    this.paint(); this.tail = Array.from({ length: tn }, () => [0, 0]); this.J = {}; this.pose(0);
  }
  paint(coat) { // couleurs par sommet : tigrures, ventre clair, masque
    if (coat) Object.assign(this.spec, { patch: false }, coat);
    const s = this.spec, ps = this.geo.attributes.position, C = this.geo.attributes.color, base = col(s.base), dark = col(s.dark), light = col(s.light), { hd, H } = this, dog = s.dog, pink = col('#c98078');
    for (let v = 0; v < ps.count; v++) {
      const x = ps.getX(v), y = ps.getY(v), z = ps.getZ(v), r = this.region[v], ax = Math.abs(x); let c = base, st = 0, li = 0; const n = fbm(x * 40 + 9, y * 40 + z * 33, 3);
      if (r < 4) { const up = (y - s.hy) / s.bodyR; st = smooth(.18, .62, Math.sin(z * 118 + n * 5 + up * 1.4)) * smooth(-.75, .1, up); st = Math.max(st, smooth(.8, .95, up + n * .2) * .9); li = smooth(-.35, -.95, up + n * .3); if (r === 3 || (r === 2 && z > s.L)) li = Math.max(li, smooth(.35, -.4, up) * .8); }
      else if (r === 4) { const X = x / H, Y = (y - hd[1]) / H, Z = (z - hd[2]) / H, a = Math.abs(X); const M = smooth(.05, .16, Math.sin(a * 17 + 1.2) * .5) * smooth(.28, .5, Y) * smooth(-.2, .5, Z); const cheek = smooth(.3, .7, Math.sin((Y + a * .35) * 17)) * smooth(.55, .8, a) * smooth(.45, .0, Y); const top = smooth(.35, .7, Math.sin(a * 13 + 1.6)) * smooth(.0, -.4, Z) * smooth(.3, .6, Y); st = Math.max(M, cheek, top);
        li = smooth(-.12, -.36, Y) * smooth(.15, .6, Z); const de = Math.min(...this.eyeP.map(e => Math.hypot(x - e[0], y - e[1], z - e[2]))); li = Math.max(li, .75 * smooth(s.eyeR * 1.9, s.eyeR * 1.35, de)); if (de < s.eyeR * 1.14) { st = 1; li = 0; } }
      else if (r < 11) { const d = (this.tb[2] - z) / s.tailLen; st = Math.max(smooth(.1, .6, Math.sin(d * 34 + n)), smooth(.82, .92, d)); if (y < this.tb[1] - .008) st *= .8; }
      else { const h = y / s.hy; st = smooth(.25, .6, Math.sin(y * 150 + n * 3)) * smooth(.2, .4, h); if (ax < this.w * .6) li = .5; if (h < .17) li = s.stripes < 1 ? .9 : .25; }
      let sk = st * s.stripes; if (dog) { sk = 0; if (r === 4) { const Z = (z - hd[2]) / H; sk = smooth(.55, .9, Z) * smooth(.4, .0, (y - hd[1]) / H); li = smooth(.12, .02, ax / H) * smooth(-.2, .3, (y - hd[1]) / H); } else if (r === 2 || r === 3) li = smooth(.2, -.4, (y - s.hy) / s.bodyR); }
      if (s.patch) { const q = fbm(x * 14 + 3, y * 14 + z * 12 + 5, 2); sk = q > .52 ? 1 : 0; if (r === 4) sk = x > .004 ? 1 : sk * .4; if (r >= 11 && y < .06) li = 1; }
      c = mix3(mix3(base, dark, clamp(sk)), light, clamp(li * (1 - sk * .55))); const g = .86 + n * .28; C.setXYZ(v, c[0] * g, c[1] * g, c[2] * g);
    }
    C.needsUpdate = true; this.earMat.userData.u.uO.value.setRGB(...mix3(base, dark, s.stripes * .3)); this.eyes.forEach(e => e.material.uniforms.uLid.value.setRGB(...mix3(base, dark, .5)));
  }
  meow() { this.meowT = .75; }
  // ---- pose : calcule chaque articulation dans l'espace du chat
  pose(dt) {
    const s = this.spec, { hy, L } = s, B = this.bind, k = s.dog ? 1.75 : 1, t = this.t, sp = this.speed, run = smooth(3.2, 6, sp), mv = smooth(.05, .5, sp), trot = smooth(1.2, 2.2, sp);
    const ph = this.phase, sit = this.sit, lie = this.lie, air = this.air, br = Math.sin(t * 1.9) * .0025 * (1 + lie);
    const scr = this.scratchT > 0 ? 1 : 0, gal = Math.sin(ph * TAU);
    const cr = this.crouch * .055 * k;
    let hipY = hy + br - cr, chY = hy + br - cr * 1.25, hipZ = -L, chZ = L;
    hipY += mv * (1 - run) * Math.sin(ph * TAU * 2) * .005 * k + run * Math.sin(ph * TAU + .4) * .022 * k; chY += mv * (1 - run) * Math.sin(ph * TAU * 2 + 1.5) * .005 * k + run * Math.sin(ph * TAU + 2.6) * .026 * k;
    const flex = run * Math.sin(ph * TAU + .9); hipZ += flex * .03 * k; chZ += -flex * .012 * k;
    // assis, couché
    hipY = lerp(hipY, hy * .44, sit); hipZ = lerp(hipZ, -L * .62, sit); chY = lerp(chY, hy * 1.12 + br, sit); chZ = lerp(chZ, L * .42, sit);
    hipY = lerp(hipY, hy * .42 + br * 2, lie); chY = lerp(chY, hy * .43 + br * 2, lie); hipZ = lerp(hipZ, -L * .85, lie); chZ = lerp(chZ, L * .85, lie);
    if (air) { const a = this.airPitch || 0; hipY += -a * L * .9 * air; chY += a * L * .9 * air; hipZ -= .02 * k * air; chZ += .03 * k * air; }
    if (scr) { chY = hy * 1.65; hipY = hy * .8; chZ = L * .55; hipZ = -L * .5; }
    const hips = V(0, hipY, hipZ), chest = V(Math.sin(ph * TAU) * .003 * mv - this.lean * .02, chY, chZ);
    const mid = hips.clone().add(chest).multiplyScalar(.5); mid.y += (flex * .02 + .0) * k + sit * .02 * k; mid.x += this.lean * .012; if (sit > 0) mid.z -= sit * .012 * k;
    const set = (i, p, d, roll = 0) => { const b = this.bones[i]; b.position.copy(p); b.quaternion.setFromUnitVectors(B[i].d, T1.copy(d).normalize()); if (roll) b.quaternion.multiply(QA.setFromAxisAngle(B[i].d, roll)); };
    set(0, hips, T2.copy(mid).sub(hips), Math.sin(ph * TAU) * .05 * mv); set(1, mid, T2.copy(chest).sub(hips)); set(2, chest, T2.copy(chest).sub(mid), -Math.sin(ph * TAU) * .05 * mv);
    // tête et cou
    const meow = this.meowT > 0 ? Math.sin(clamp(1 - this.meowT / .75) * Math.PI) : 0; this.meowV = meow;
    const cd = T3.copy(chest).sub(mid).normalize(); const pit = Math.atan2(cd.y, cd.z);
    const hOff = V(0, s.headH, s.headF + .04 * k); hOff.applyAxisAngle(X, -pit * .35 * (1 - sit * .7)); hOff.z += run * .025 * k - sit * .045 * k; hOff.y += -run * .018 * k + sit * .012 * k - lie * .028 * k * (this.sleep ? 1.6 : 1) - this.crouch * .02 * k + Math.sin(ph * TAU * 2 + 2) * .003 * mv; hOff.x = -this.lean * .03;
    const head = chest.clone().add(hOff), neck = chest.clone().add(V(0, .035 * k, .05 * k).applyAxisAngle(X, -pit * .5)); set(3, neck, T2.copy(head).sub(neck));
    let ly = clamp(this.lookYaw || 0, -1.15, 1.15) * this.lookW - this.lean * .3, lp = clamp(this.lookPitch || 0, -.7, .7) * this.lookW + meow * .38 - (this.sleep ? .35 * lie : 0); if (this.sleep) ly += .5 * lie;
    ly += Math.sin(t * .43) * .16 * (1 - mv) * (1 - this.lookW); lp += Math.sin(t * .31 + 1) * .05 * (1 - mv);
    this.bones[4].position.copy(head); this.bones[4].quaternion.setFromEuler(EU.set(-lp, ly, Math.sin(t * .37) * .05 * (1 - mv) + (this.tilt || 0), 'YXZ'));
    // queue
    let px = 0, py = 0; const base = T2.copy(V(0, B[5].p.y - hy, B[5].p.z + L)).applyAxisAngle(X, -Math.atan2(mid.y - hips.y, mid.z - hips.z) * (1 - sit * .6)).add(hips); let p = base.clone(); if (sit) p.y = lerp(p.y, .03 * k, sit * .8);
    const up = lerp(lerp(.55 + (this.mood || 0) * .55, .25, trot), .05, run) * (1 - sit) * (1 - lie) + air * .5;
    for (let i = 0; i < 6; i++) { const f = i / 5; const w = Math.sin(t * (1.6 + trot * 2) - f * 2.4) * (.32 * f + .06) * (1 - run * .5) - this.vyaw * .1 * (1 - f), e = up * (i < 3 ? 1 - i * .18 : .35 - f * .9 * (1 - trot)) - .34 * (1 - trot) * (i === 0 ? 1 : .1); this.tail[i][0] = w; this.tail[i][1] = e; }
    for (let i = 0; i < 6; i++) { px += this.tail[i][0]; py = lerp(py + this.tail[i][1] * .8, 0, .15); const curl = (sit + lie) * (i * .42 + .25); const d = V(Math.sin(px + curl), Math.sin(py) * (1 - sit) * (1 - lie * .9), -Math.cos(px + curl) * Math.max(.2, Math.cos(py))).normalize(); if (i === 0 && lie > .5) d.y = -.5; set(5 + i, p, d); p = p.clone().addScaledVector(d, this.ts); p.y = Math.max(p.y, .016 * k); }
    // pattes
    const duty = lerp(.64, .42, run), stride = this.stride || .2, off = { hl: 0, fl: lerp(lerp(.25, .5, trot), .52, run), hr: lerp(.5, .1, run), fr: lerp(lerp(.75, 0, trot), .62, run) };
    for (const n in this.legs) {
      const g = this.legs[n], f = g.f, bz = f ? chZ : hipZ, by = f ? chY : hipY; const ank = f ? g.c[1] : g.d[1]; let q = (ph + off[n]) % 1, fz, fy = 0;
      const amp = stride * .5 * mv; if (q < duty) { fz = lerp(amp, -amp, q / duty); } else { const u = (q - duty) / (1 - duty); fz = lerp(-amp, amp, u * u * (3 - 2 * u)); fy = Math.sin(u * Math.PI) * lerp(.026, .055, trot) * k * mv; }
      const restZ = f ? L + .004 : -L - .012 * k; const foot = V((f ? g.c[0] : g.d[0]) * (1 - run * .25), ank + fy, restZ + fz);
      if (sit) { foot.lerp(f ? V(g.c[0] * .8, ank, L * .52) : V(g.d[0] * 1.35, ank, L * -.18), sit); }
      if (lie) { foot.lerp(f ? V(g.c[0] * .75, ank, L * 1.3) : V(g.d[0] * 1.5, ank, -L * .35), lie); }
      if (air) { const a = this.airPitch || 0; foot.lerp(f ? V(g.c[0], by - hy * .62, chZ + .075 * k + Math.max(0, a) * .05) : V(g.d[0], by - hy * .68, hipZ - .085 * k * (a > -.1 ? 1 : .2)), air); }
      if (scr && f) { const u = Math.sin(this.t * 13 + (g.sx > 0 ? 0 : Math.PI)); foot.set(g.sx * this.w * .8, hy * 1.75 + u * .05, L + .1 * k); }
      if (this.pawT > 0 && n === 'fr') { const u = Math.sin(clamp(1 - this.pawT / .45) * Math.PI); foot.y += u * .11 * k; foot.z += u * .1 * k; }
      if (this.hold && f) foot.set(g.c[0], ank + .1 * k, L + .06 * k);
      if (f) { const A = V(g.a[0], g.a[1] - hy, 0).applyAxisAngle(X, -pit * .5).add(V(0, chY, chZ)); const K = ik(A, foot, g.l1, g.l2, V(0, 0, -1)); set(g.i, A, T2.copy(K).sub(A)); set(g.i + 1, K, T2.copy(foot).sub(K)); const fl = q >= duty && !sit && !lie ? Math.sin((q - duty) / (1 - duty) * Math.PI) * mv : 0; set(g.i + 2, foot, T2.set(0, -fl * 1.3 - air * .8 - (scr ? -1 : 0), 1)); }
      else { const A = V(g.a[0], hipY - .005, hipZ); let ang = lerp(.42, .75, mv * .5) + (q >= duty ? .5 * mv * Math.sin((q - duty) / (1 - duty) * Math.PI) : 0) + (fz < 0 ? -fz * 1.6 / k : 0) * mv; ang = lerp(ang, 1.42, Math.max(sit, lie)); ang = lerp(ang, .2, air); const hock = V(foot.x, foot.y + Math.cos(ang) * g.l3, foot.z - Math.sin(ang) * g.l3); const K = ik(A, hock, g.l1, g.l2, V(g.sx * .25 * (1 + sit + lie), .25, 1)); set(g.i, A, T2.copy(K).sub(A)); set(g.i + 1, K, T2.copy(hock).sub(K)); set(g.i + 2, hock, T2.copy(foot).sub(hock)); const fl = q >= duty ? Math.sin((q - duty) / (1 - duty) * Math.PI) * mv : 0; set(g.i + 3, foot, T2.set(0, -fl * 1.2 - air * 1.2, 1)); }
    }
    // visage
    const bl = this.blinkT < .14 ? Math.sin(this.blinkT / .14 * Math.PI) : 0; const close = this.sleep ? 1 : this.happy ? .72 : 0;
    this.eyes.forEach(e => { e.material.uniforms.uBlink.value = Math.max(bl, close, meow * .45, .1 + (this.angry || 0) * .22); });
    this.jaw.scale.y = .01 + meow * 1.05; this.jaw.position.y = this.noseP[1] - this.hd[1] - this.H * (.3 + meow * .12);
    this.ears.forEach(e => { const u = e.userData, tw = this.earT > 0 && u.e > 0 ? Math.sin(this.earT * 40) * .22 : 0; e.rotation.set(u.rx - run * .5 - (this.angry || 0) * .7 + (this.listen || 0) * .12, u.ry + (this.listen || 0) * u.e * .25 * Math.sin(t * 5), u.rz - u.e * ((this.angry || 0) * .45) + tw); });
  }
  update(dt) {
    if (this.spec.dog && (this.pelT = (this.pelT || 0) - dt) < 0) { this.pelT = .3; const d = this.pos.distanceTo(OEIL), n = d > 26 ? 99 : d > 13 ? 3 : d > 7 ? 2 : 1; if (n !== this.pelN) this.setShells(this.pelN = n); }
    this.t += dt; const sp = this.speed; const stride = this.stride = clamp(.13 + sp * .062, .13, .42) * (this.spec.dog ? 1.7 : 1) * (this.spec.hy / .24); this.phase = (this.phase + dt * sp / (stride * 1.75)) % 1;
    const m = this.mode; this.sit = damp(this.sit, m === 'sit' && sp < .1 ? 1 : 0, 7, dt); this.lie = damp(this.lie, m === 'lie' && sp < .1 ? 1 : 0, 4, dt);
    if (this.sit < .002) this.sit = 0; if (this.lie < .002) this.lie = 0;
    this.meowT = Math.max(0, this.meowT - dt); this.scratchT = Math.max(0, this.scratchT - dt); this.pawT = Math.max(0, this.pawT - dt); this.earT = Math.max(0, this.earT - dt); this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.5 + Math.random() * 4; if (Math.random() < .5) this.earT = .4; }
    if (this.lookAt) { const d = T1.copy(this.lookAt).sub(this.pos); this.lookYaw = damp(this.lookYaw || 0, angDiff(this.yaw, Math.atan2(d.x, d.z)), 6, dt); this.lookPitch = damp(this.lookPitch || 0, Math.atan2(d.y - this.spec.hy, Math.hypot(d.x, d.z)), 6, dt); }
    this.lookW = damp(this.lookW, this.lookAt && Math.abs(this.lookYaw) < 2 ? 1 : 0, 5, dt);
    const dy = angDiff(this.prevYaw ?? this.yaw, this.yaw) / Math.max(dt, .001); this.prevYaw = this.yaw; this.vyaw = damp(this.vyaw, clamp(dy, -6, 6), 8, dt); this.lean = damp(this.lean, clamp(this.vyaw * .14, -.6, .6) * smooth(.2, 2, sp), 8, dt);
    this.root.position.copy(this.pos); this.root.rotation.set(-this.pitch, this.yaw, -this.lean * .22 * smooth(2, 5, sp), 'YXZ');
    this.pose(dt);
  }
  setShells(n) { this.shells.forEach((m, i) => { m.visible = i === 0 || i % n === 0; }); }
}
/** Où se trouve l'œil : de loin, un chien se contente de moins de couches de poils. */
export const OEIL = V(0, 0, 0);
const T1 = V(0, 0, 0), T2 = V(0, 0, 0), T3 = V(0, 0, 0), X = V(1, 0, 0), QA = Q(), EU = new THREE.Euler();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dist = (a, b) => Math.hypot(...sub(a, b));
function ik(A, F, l1, l2, bend) { // deux os ; F est ramenée à portée si besoin
  const d = F.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * .998; if (L > mx) { d.multiplyScalar(mx / L); F.copy(A).add(d); L = mx; } L = Math.max(L, Math.abs(l1 - l2) + .002); d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); const b = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
  return A.clone().addScaledVector(d, a).addScaledVector(b, h);
}
