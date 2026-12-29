// Les immeubles : murs, fenêtres calculées dans le shader (embrasures, vitres allumées, garde-corps, volets), toits de zinc et cheminées.
// Près de la caméra, les fenêtres se percent vraiment et laissent voir les pièces en relief posées par rue.js.
import { residence } from '../residence.js';
import { est104, centquatre, DEBUT } from './cent.js';
import { allure } from './types.js';
import * as THREE from 'three';
import { U, noiseTex, rng } from '../util.js';
import { withBake } from '../engine.js';
import { photoU, PHOTO_GLSL, LAYER, TILE } from '../matter.js';
import { fresques } from './fresques.js';
import { CURB } from './plan.js';

export const uNear = { value: 50 };
const fr = v => v - Math.floor(v);
/** Dimensions d'une travée : les mêmes règles que dans le shader. f = -1 au rez-de-chaussée. */
export function bay(st, f, nf, bw, H) {
  const top = nf - 1; let hw = .58, si = .42, wh = 2.08; if (f < 0) { si = 1.05; wh = 1.91; } else { if (st === 0 && (f === 1 || f === top)) si = .16; if (f === top && nf > 3) wh *= .88; }
  if (st === 3) { hw = Math.min(bw * .5 - .32, .95); si = f < 0 ? .7 : .92; wh = f < 0 ? 2.3 : 1.42; } if (st === 4) { hw = bw * .5 - .06; si = f < 0 ? .15 : .5; wh = f < 0 ? 3.6 : 2.4; } return [hw, si, wh];
}
export const litOf = (b, f, s) => { const r = fr(b * .7548777 + f * .5698403 + s * 3.17); return r < .4 ? .5 + .75 * fr(r * 7.1) : 0; };
export const doorBay = (nb, s) => Math.floor(nb * fr(s * 5.3)), hasShut = (st, s) => st === 1 && fr(s * 7.3) < .6, SHUT = ['#8a9a94', '#c9c4b4', '#6f8a7a', '#a8a49a', '#5a7084'], shutOf = s => Math.floor(fr(s * 13.7) * 5);
const TINT = [['#c9bca2', '#d3c7ae', '#bfb299', '#d8cfba'], ['#d9cdb6', '#cfc0a4', '#d8c9b8', '#c8b9a6', '#e0d8c8', '#d6c3a0', '#cdb8a8'], ['#c07a58', '#b8694a', '#c98f66', '#a86048'], ['#c9c6bd', '#b8bcbd', '#d2ccbe', '#bdb2a0', '#a9b0b4'], ['#8d979c', '#7c8a92', '#a3a7a6'], ['#cdbf9f', '#c4b698']];
export const TRIM = ['#ddd2ba', '#ddd6c6', '#d9cdb4', '#c8c6be', '#6a7378', '#d8ccae'];
export const tintOf = (st, s) => TINT[st][Math.floor(fr(s * 31.7) * TINT[st].length)];
const C3 = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
export const wallMat = withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .55 }), {
  key: 'coque', uniforms: { ...photoU, tN: { value: noiseTex }, uNear, uLampG: U.lamp, uAmbG: U.amb }, vpars: 'attribute vec4 aU,aS;varying vec4 vU;flat varying vec4 vS;varying vec3 vWn;', vert: 'vU=aU;vS=aS;vWn=normal;',
  fpars: PHOTO_GLSL + `varying vec4 vU;flat varying vec4 vS;uniform float uNear,uLampG;uniform vec3 uAmbG;float gGl,gWs2;vec3 gEm;vec3 pn2;
   float fr(float v){return v-floor(v);}
   vec3 shc(float k){return k<1.?${C3(SHUT[0])}:k<2.?${C3(SHUT[1])}:k<3.?${C3(SHUT[2])}:k<4.?${C3(SHUT[3])}:${C3(SHUT[4])};}`,
  color: `{gGl=0.;gEm=vec3(0.);float st=floor(vS.x+.5),nf=floor(vS.y+.5),kd=vS.z,sd=vS.w,L=vU.z,H=vU.w,ds=distance(vW,cameraPosition);vec3 N=normalize(vWn);vec2 p=vU.xy;
   vec3 trim=st<.5?${C3(TRIM[0])}:st<1.5?${C3(TRIM[1])}:st<2.5?${C3(TRIM[2])}:st<3.5?${C3(TRIM[3])}:st<4.5?${C3(TRIM[4])}:${C3(TRIM[5])};
   vec2 wq=abs(N.y)>.7?vW.xz:abs(N.x)>abs(N.z)?vec2(vW.z+vW.x*.13,vW.y*1.1):vec2(vW.x+vW.z*.13,vW.y*1.1);float big=texture2D(tN,wq*.045).r,mid=texture2D(tN,wq*.31).g;
   if(st>8.5){ // devanture vue de loin : bandeau, vitrine éclairée, montants
    if(ds<uNear-1.)discard;float x=p.x,y=p.y;vec3 wd=diffuseColor.rgb;float g=step(.5,y)*step(y,3.05)*step(abs(x),L*.5-.42)*step(.05,abs(fract(x/1.6)-.5)*1.6-.0);float a=clamp(fwidth(y)*2.,0.,1.);
    vec3 li=vS.y<.5?vec3(.7,.9,1.1):vS.y>3.5&&vS.y<4.5?vec3(.7,1.1,.9):vec3(1.15,.80,.46);float sh=.35+.65*fr(floor(x*2.3)*.37+floor(y*1.7)*.61+sd);gEm=li*g*(.35+.75*smoothstep(3.,1.,y))*sh*(.30+.70*uLampG);gGl=g;
    float sg=step(3.16,y)*step(y,3.6)*step(abs(x),L*.5-.6);float tx=step(.45,texture2D(tN,vec2(x*1.9+sd*7.,y*.6)).r)*step(3.25,y)*step(y,3.5)*step(abs(x),L*.28);gEm+=li*sg*tx*.55*uLampG;diffuseColor.rgb=mix(wd,vec3(.02),g);pn2=vec3(0.);gWs2=0.;
   }else{
   float la=st<.5?8.:st<1.5?10.:st<2.5?14.:st<3.5?11.:st<4.5?11.:8.;if(kd<1.5)la=fr(sd*17.)<.35?14.:10.;float sc=la<8.5?1./2.6:la<10.5?1./2.4:la<11.5?1./2.8:1./1.12;vec3 mean=la<8.5?vec3(.621,.573,.461):la<10.5?vec3(.587):la<11.5?vec3(.383,.367,.328):vec3(.156,.098,.081);
   vec3 pc=photo(vW,N,la,sc,6.)/mean;pn2=gBn;vec3 wc=diffuseColor.rgb;if(kd<1.5&&la<11.)wc=mix(wc,vec3(.50,.47,.42),.4);diffuseColor.rgb=wc*mix(vec3(1.),pc,.85)*(.80+.34*big);
   vec3 pt=la>13.?vec3(.84+.32*mid):pc;
   float nb=max(1.,floor(L/2.45+.5)),bw=L/nb,b=floor((p.x+L*.5)/bw),xb=p.x+L*.5-(b+.5)*bw,g0=4.2,fh=nf>.5?(H-g0)/nf:3.05,f=nf<.5?-1.:floor((p.y-g0)/fh),top=nf-1.,yb=f<0.?p.y:p.y-g0-f*fh,hw=.58,si=.42,wh=2.08;f=max(f,-1.);
   if(f<0.){si=1.05;wh=1.91;}else{if(st<.5&&(f==1.||f==top))si=.16;if(f==top&&nf>3.)wh*=.88;}
   if(st>2.5&&st<3.5){hw=min(bw*.5-.32,.95);si=f<0.?.7:.92;wh=f<0.?2.3:1.42;}if(st>3.5&&st<4.5){hw=bw*.5-.06;si=f<0.?.15:.5;wh=f<0.?3.6:2.4;}
   if(st>4.5){nb=max(1.,floor(L/5.+.5));bw=L/nb;b=floor((p.x+L*.5)/bw);xb=p.x+L*.5-(b+.5)*bw;hw=.8;si=H*.22;wh=H*.5;yb=p.y;f=0.;}
   float on=step(1.5,kd)*step(1.7,L)*step(f,top+.01)*(f<0.?step(p.y,4.1):1.);if(f<0.&&(kd>2.4&&kd<2.6||(kd<2.4&&L>4.6&&b==floor(nb*fr(sd*5.3)))))on=0.;if(kd>2.9&&fr(b*.37+f*.71+sd*9.)<.18)on=0.;
   float aa=max(fwidth(p.x),fwidth(p.y))*.7+.004;vec2 q=vec2(abs(xb),yb);float dw=max(q.x-hw,abs(yb-si-wh*.5)-wh*.5);if(st>4.5)dw=max(dw,length(vec2(xb,max(yb-si-wh+hw,0.)))-hw);
   // moulures, bandeaux, refends, soubassement
   float cor=smoothstep(aa,-aa,abs(p.y-g0-.06)-.14)+smoothstep(aa,-aa,abs(p.y-H+.16)-.12);if(st<2.5&&kd>1.5){diffuseColor.rgb=mix(diffuseColor.rgb,trim*mix(vec3(1.),pt,.5),clamp(cor,0.,1.));pn2*=1.-clamp(cor,0.,1.)*step(13.,la)*.92;diffuseColor.rgb*=1.-.35*smoothstep(.5,0.,g0-.2-p.y)*step(p.y,g0-.12)-.38*smoothstep(.7,0.,H-.3-p.y)*step(p.y,H-.28);
    if(f<0.&&st<1.5&&p.y>.6)diffuseColor.rgb*=1.-.45*smoothstep(.03+aa,.01,abs(fract(p.y*2.)-.5)*.5)*smoothstep(60.,20.,ds)*(st<.5?1.:.35);if(f>.5)diffuseColor.rgb=mix(diffuseColor.rgb,trim*mix(vec3(1.),pt,.5),.8*smoothstep(aa,-aa,abs(yb-.06)-.05));}
   if(st>2.5&&st<3.5&&f>=0.)diffuseColor.rgb*=1.-.3*smoothstep(aa+.02,0.,abs(yb-.02)-.03)-.12*step(si,yb)*step(yb,si+wh);
   diffuseColor.rgb*=mix(1.,.55+.35*mid,smoothstep(1.1,.0,p.y+(mid-.5)*.8));diffuseColor.rgb*=1.-.09*smoothstep(.45,.75,texture2D(tN,vec2(vW.x+vW.z,vW.y*.12)*.22).r);
   if(on>.5){
    if(st<2.5){float tr=smoothstep(aa,-aa,dw-.16)*step(-.0,dw+aa);diffuseColor.rgb*=1.-.40*smoothstep(.028+aa,.0,abs(dw-.17))*step(.16,dw);diffuseColor.rgb=mix(diffuseColor.rgb,trim*mix(vec3(1.),pt,.4),tr*.94);pn2*=1.-tr*step(13.,la)*.92;diffuseColor.rgb*=1.-.45*smoothstep(.3,.0,-(yb-si+.05))*step(yb,si-.05)*step(q.x,hw+.15);
     if(st>.5&&st<1.5&&fr(sd*7.3)<.6&&f>=0.){float s=smoothstep(aa,-aa,max(abs(q.x-hw-.34)-.28,abs(yb-si-wh*.5)-wh*.5));diffuseColor.rgb=mix(diffuseColor.rgb,shc(floor(fr(sd*13.7)*5.))*(.72+.28*step(.45,fract(yb*12.5))),s);}}
    if(dw<aa){
     vec3 V=normalize(cameraPosition-vW),T=vec3(N.z,0.,-N.x);vec3 v=vec3(dot(V,T),V.y,max(dot(V,N),.12));vec2 w=vec2(xb,yb)-v.xy/v.z*(st>3.5&&st<4.5?.04:.2);float in_=max(abs(w.x)-hw,abs(w.y-si-wh*.5)-wh*.5);bool nr=kd<2.9&&st<3.5&&ds<uNear;if(nr){w=vec2(xb,yb)-v.xy/max(dot(V,N),.015)*.2;in_=max(abs(w.x)-hw,abs(w.y-si-wh*.5)-wh*.5);if(in_<=0.)discard;}float m=smoothstep(aa,-aa,dw);
     float r=fr(b*.7548777+f*.5698403+sd*3.17),lit=r<.4?.5+.75*fr(r*7.1):0.;if(st>3.5)lit*=.7;float ap=f>=0.&&kd<2.9?1.:.7;
     if(in_>0.){diffuseColor.rgb=mix(diffuseColor.rgb,trim*(nr?.6:.42),m);}
     else{float fm=max(smoothstep(.07+aa,.04,abs(in_)),smoothstep(.035+aa,.015,abs(w.x)));if(st<2.5)fm=max(fm,smoothstep(.02+aa,.008,abs(fract((w.y-si)/.62)-.02)*.62)*.8);if(st>3.5)fm=smoothstep(.05+aa,.03,abs(in_));fm*=.92;
      vec3 warm=mix(vec3(1.,.58,.26),vec3(1.,.80,.55),fr(r*23.));float cu=smoothstep(hw*(.35+.6*fr(r*41.)),hw*.98,abs(w.x));vec3 em=warm*lit*mix(.62+.45*smoothstep(si,si+wh,w.y),.80,cu)*(.8+.2*step(.3,fract(w.x*3.1+r*9.)))*(.25+.75*uLampG);if(st>4.5)em=mix(vec3(.9,.35,.15),vec3(.25,.4,.9),step(.5,fract(w.x*1.7+floor(w.y*1.3)*.5)))*.55*uLampG;
      vec3 fc=st<2.5?vec3(.72,.70,.64):vec3(.18,.19,.2);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(vec3(.018,.022,.026),vec3(.30,.30,.29)*(.6+.4*smoothstep(0.,.7,si+wh-w.y)),step(fr(r*53.+f*.31),.45)*step(st,3.5)),fc,fm),m);{vec3 Rr=reflect(-V,N);float el=Rr.y+(fr(r*61.)-.5)*.2,F=.11+.8*pow(1.-max(dot(V,N),0.),3.);em+=uAmbG*(1.-.93*uLampG)*F*mix(vec3(.34,.31,.27),mix(vec3(.80,.92,1.08),vec3(.55,.76,1.12),smoothstep(.3,.95,el)),smoothstep(.10,.34,el+.07*sin((vW.x+vW.z)*.9)));}gEm=em*(1.-fm)*m;gGl=m*(1.-fm);}
    }
    // garde-corps en fer
    if(st<2.5&&f>=0.){float full=st<.5&&nf>3.&&(f==1.||f==top)?1.:0.;float y=yb-si-.02;float w=full>.5?L*.5-.2:hw+.05,x=full>.5?abs(p.x):q.x;float bars=mix(.32,step(.62,abs(fract(xb*8.)-.5)*2.),smoothstep(.10,.03,aa));float rl=step(x,w)*(step(0.,y)*step(y,.9)*bars+smoothstep(aa,-aa,abs(y-.92)-.03));if(ds>uNear+8.||kd>2.9){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.013,.015),clamp(rl,0.,1.)*.85);gGl*=1.-clamp(rl,0.,1.)*.8;gEm*=1.-clamp(rl,0.,1.)*.8;if(full>.5)diffuseColor.rgb*=1.-.5*smoothstep(.5,.0,-y)*step(y,0.);}}
   }gWs2=0.;}}`,
  rough: 'roughnessFactor=mix(roughnessFactor,.07,gGl);', norm: 'normal=normalize((viewMatrix*vec4(normalize(normalize(vWn)+pn2*.8*(1.-gGl)*smoothstep(60.,12.,length(vViewPosition))),0.)).xyz);',
  light: 'outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.36*step(distance(vW,cameraPosition),150.)+gEm*(.95-.5*pow(1.-max(dot(normalize(cameraPosition-vW),normalize(vWn)),0.),4.));',
});
export const roofMat = withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .32, envMapIntensity: .85 }), {
  key: 'toit', uniforms: { tN: { value: noiseTex } }, vpars: 'attribute vec3 aR;varying vec3 vR;', vert: 'vR=aR;', fpars: 'uniform sampler2D tN;varying vec3 vR;float gLm;',
  color: `gLm=0.;{float n=texture2D(tN,vW.xz*.11+vW.y*.05).r,a=fwidth(vR.x)+.01;diffuseColor.rgb*=.72+.5*n;if(vR.z>.5&&vR.z<1.5){float s=abs(fract(vR.x/.62)-.5)*.62;diffuseColor.rgb*=1.-.38*smoothstep(.03+a,.0,.31-s)*smoothstep(.5,.1,a);diffuseColor.rgb*=.86+.14*step(.5,fract(floor(vR.x/.62)*.37));}
   if(vR.z>1.5&&vR.z<2.5){float s=fract(vR.y/.3);diffuseColor.rgb*=.72+.36*s;diffuseColor.rgb*=.85+.3*fract(floor(vR.x/.22)*.71+floor(vR.y/.3)*.37);}}`, rough: 'if(vR.z>1.5)roughnessFactor=.85;', light: 'outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.2*step(distance(vW,cameraPosition),150.);' });

class Buf { constructor(n) { this.a = new Float32Array(n); this.n = 0; } push(...v) { if (this.n + v.length > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } for (let i = 0; i < v.length; i++) this.a[this.n++] = v[i]; } get() { return this.a.slice(0, this.n); } }
const { triangulateShape } = THREE.ShapeUtils, lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, ZN = ['#7d8a96', '#8794a0', '#727e8a', '#8b97a0'].map(lin), TU = ['#80584a', '#6f4c40', '#8a6450'].map(lin), PL = ['#b3a58c', '#9a6450', '#bdb09a', '#8a5b4a'].map(lin), FL = lin('#77756f'), PO = lin('#a0624a');
/** Chez elles : reconnu à son plan, à la rue Archereau. */
const dans = (q, x, z) => { let o = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > z) !== (q[j + 1] > z) && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) o = !o; return o; }, estMais = h => Math.abs(h.r[0][0] + 490) < 60 && Math.abs(h.r[0][1] + 1260) < 70 && dans(h.r[0], -480, -1256);
/** Immeubles d'une tuile. Calcule aussi le niveau de référence de chaque immeuble (h.y0) et range ses faces sur rue. */
export function* buildCoque(P, t, G) {
  const w = { p: new Buf(60000), n: new Buf(60000), c: new Buf(60000), u: new Buf(80000), s: new Buf(80000), i: [] }, r = { p: new Buf(60000), n: new Buf(60000), c: new Buf(60000), u: new Buf(60000), i: [] }; t.faces = [];
  const rq = (a, b, c, d, col, u = [0, 0, 0], v = u, x = u, y = u) => { const o = r.p.n / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; r.p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) { r.n.push(nx, ny, nz); r.c.push(...col); } r.u.push(...u, ...v, ...x, ...y); r.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  let cnt = 0; for (const h of t.b) {
    const col = lin(tintOf(h.st, h.s)), R0 = h.r[0]; let hi = -1e9, lo = 1e9, hp = -1e9; h.r.forEach((q, k) => { for (let i = 0; i < q.length; i += 2) { const y = P.h(q[i], q[i + 1]); hi = Math.max(hi, y); lo = Math.min(lo, y); const K = h.k[k], e = i / 2; if (K[e] === 2 || K[(e + K.length - 1) % K.length] === 2) hp = Math.max(hp, y); } }); const y0 = h.y0 = (hp > -1e8 ? hp : hi) + CURB, H = h.h, top = y0 + H, nu = Math.max(0, h.nf - 1), bot = lo - .8;
    if (estMais(h)) { h.res = 1; const RMais = residence(h, y0, y0 - bot, [-486.2, -1242.6], rng(13)); RMais.g.traverse(o => { o.matrixAutoUpdate = false; }); G.add(RMais.g); P.maison = RMais; if (++cnt % 14 === 0) yield; continue; }
    const hasS = h.shops ? new Set(h.shops.map(s => s.r + '|' + s.e)) : null;
    h.r.forEach((q, k) => { const m = q.length / 2; for (let e = 0; e < m; e++) { const j = (e + 1) % m, ax = q[e * 2], az = q[e * 2 + 1], bx = q[j * 2], bz = q[j * 2 + 1], L = Math.hypot(bx - ax, bz - az), kd = h.k[k][e]; if (L < .05 || kd === 0) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L, o = w.p.n / 3, sh = hasS?.has(k + '|' + e), K = kd === 2 ? (sh ? 2.5 : 2) : kd === 3 ? 3 : 1, cent = kd === 2 && est104(ax, az, bx, bz, L), pan = (o, u0, u1, K) => { const X = u => ax + (bx - ax) * u / L, Z = u => az + (bz - az) * u / L; w.p.push(X(u0), bot, Z(u0), X(u1), bot, Z(u1), X(u1), top, Z(u1), X(u0), top, Z(u0)); for (let i = 0; i < 4; i++) { w.n.push(nx, 0, nz); w.c.push(...col); w.s.push(h.st, nu, K, h.s); } w.u.push(L / 2 - u0, bot - y0, L, H, L / 2 - u1, bot - y0, L, H, L / 2 - u1, H, L, H, L / 2 - u0, H, L, H); w.i.push(o, o + 2, o + 1, o, o + 3, o + 2); };
      if (cent) { pan(o, 0, DEBUT, K); pan(o + 4, DEBUT, L, 1); G.add(centquatre(ax, az, bx, bz, y0, H, u => P.h(ax + (bx - ax) * u / L + nx * .6, az + (bz - az) * u / L + nz * .6) + CURB - y0, rng(104))); } else pan(o, 0, L, K); if (kd === 2 && L > 1.6) t.faces.push({ h, k, e, ax, az, bx, bz, L, nx, nz, sh, x0: cent ? DEBUT : 1e9 }); } });
    // toit
    const zinc = h.st < 3 && h.nf > 2, low = h.nf <= 2 && h.st < 3, church = h.st === 5, ins = church ? 4 : zinc ? 1.15 : low ? 2.2 : 0, rh = church ? 6 : zinc ? 2.75 : low ? 1.5 : .0, sl = low && h.s < .5 || church, rc = sl ? TU[(h.s * 97 | 0) % 3] : low || zinc ? ZN[(h.s * 89 | 0) % 4] : FL, kind = church ? 1 : sl ? 2 : zinc || low ? 1 : 0, ch = church ? lin('#56606a') : rc;
    let up = h.r; if (ins) for (const f of [1, .45, 0]) { up = f ? inset(h, ins * f) : h.r; if (up) break; }
    const yA = top + (ins ? .12 : -.35), yB = top + rh; if (ins) h.r.forEach((q, k) => { const g = up[k], m = q.length / 2; let s = 0; for (let e = 0; e < m; e++) { const j = (e + 1) % m, a = [q[e * 2], yA, q[e * 2 + 1]], b = [q[j * 2], yA, q[j * 2 + 1]], c = [g[j * 2], yB, g[j * 2 + 1]], d = [g[e * 2], yB, g[e * 2 + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), party = h.k[k][e] < 2; if (L < .05) continue; const v = Math.hypot(rh, ins); if (party && Math.hypot(d[0] - a[0], d[2] - a[2]) < .1) { if (h.k[k][e] === 1 || true) rq(b, a, d, c, PL[(h.s * 71 | 0) % 4]); } else rq(b, a, d, c, ch, [s + L, 0, kind], [s, 0, kind], [s, v, kind], [s + L, v, kind]); s += L; } });
    { const V = g => { const a = []; for (let i = 0; i < g.length; i += 2) a.push(new THREE.Vector2(g[i], g[i + 1])); return a; }, con = V(up[0]), hol = up.slice(1).map(V), pts = con.concat(...hol), o = r.p.n / 3, y = ins ? yB : yA; let f = []; try { f = triangulateShape(con, hol); } catch { } for (const p of pts) { r.p.push(p.x, y, p.y); r.n.push(0, 1, 0); r.c.push(...(ins ? ch : FL)); r.u.push(p.x, p.y, ins && kind === 1 ? 1 : 0); } for (const [a, b, c] of f) { const A = pts[a], B = pts[b], C = pts[c]; (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) > 0 ? r.i.push(o + a, o + c, o + b) : r.i.push(o + a, o + b, o + c); } }
    // souches de cheminées sur les murs mitoyens, édicules sur les toits plats
    if (zinc) { let n = 0; const q = h.r[0], m = q.length / 2; for (let e = 0; e < m && n < 2; e++) { if (h.k[0][e] > 1) continue; const j = (e + 1) % m, dx = q[j * 2] - q[e * 2], dz = q[j * 2 + 1] - q[e * 2 + 1], L = Math.hypot(dx, dz); if (L < 5.5) continue; n++; const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, l = Math.min(1.7, L * .24), cx = q[e * 2] + dx * (.4 + .2 * h.s) + nx * .32, cz = q[e * 2 + 1] + dz * (.4 + .2 * h.s) + nz * .32, yb = yB - .5, yt = yB + 1.2 + h.s * .8, c = PL[(h.s * 53 + e | 0) % 4]; cube(rq, cx, cz, ux, uz, l, .26, yb, yt, c); cube(rq, cx, cz, ux, uz, l + .06, .32, yt, yt + .1, FL); const np = Math.max(2, Math.round(l * 2 / .75)); for (let i = 0; i < np; i++) { const s = (i + .5) / np * 2 * l - l; cube(rq, cx + ux * s, cz + uz * s, ux, uz, .11, .11, yt + .1, yt + .48 + (i % 3) * .1, PO, 1); } } }
    else if (!ins && h.nf > 4) { const b = R0; let cx = 0, cz = 0; for (let i = 0; i < b.length; i += 2) { cx += b[i]; cz += b[i + 1]; } cx /= b.length / 2; cz /= b.length / 2; const dx = b[2] - b[0], dz = b[3] - b[1], L = Math.hypot(dx, dz) || 1; cube(rq, cx, cz, dx / L, dz / L, 2.2, 1.7, yA, yA + 2.8, FL); }
    if (++cnt % 14 === 0) yield;
  }
  // fresques sur les pignons qui dépassent
  { const F = [], toit = (x, z) => { let y = -1e9; for (const b of t.b) if (!b.res && dans(b.r[0], x, z)) y = Math.max(y, b.y0 + b.h); return y; }; for (const h of t.b) if (!h.res && h.h > 9) h.r.forEach((q, k) => { const m = q.length / 2; for (let e = 0; e < m; e++) { if (h.k[k][e] !== 1) continue; const j = (e + 1) % m, ax = q[e * 2], az = q[e * 2 + 1], bx = q[j * 2], bz = q[j * 2 + 1], L = Math.hypot(bx - ax, bz - az), s = fr(h.s * 91.7 + e * .618 + k * .37); if (L < 6 || s > .62) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L; let y = -1e9; for (const c of [.2, .5, .8]) y = Math.max(y, toit(ax + (bx - ax) * c + nx * .9, az + (bz - az) * c + nz * .9)); const x = (ax + bx) / 2 + nx, z = (az + bz) / 2 + nz, sol = P.h(x, z) + CURB; const bas = Math.max(y > -1e8 ? y + 2.4 : sol + 1.6, sol + 1.6), haut = h.y0 + h.h; if (haut - bas > 7) F.push([ax, az, bx, bz, nx, nz, bas, haut, fr(s * 17.3)]); } }); t.nf = F.length; const m = fresques(F); if (m) G.add(m); }
  // devantures vues de loin
  for (const s of t.shops) { const q = s.b.r[s.r], m = q.length / 2, j = (s.e + 1) % m, ax = q[s.e * 2], az = q[s.e * 2 + 1], dx = q[j * 2] - ax, dz = q[j * 2 + 1] - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, x = ax + ux * s.u, z = az + uz * s.u; s.x = x; s.z = z; s.nx = nx; s.nz = nz; s.y = P.h(x + nx * .6, z + nz * .6) + CURB; const al = allure(s); s.wood = al.mq ? al.mq.vb || al.mq.b : al.c; const o = w.p.n / 3, hw = s.w / 2, e = .1, c = lin(s.wood); for (const [a, y] of [[-hw, 0], [hw, 0], [hw, 3.85], [-hw, 3.85]]) { w.p.push(x + ux * a + nx * e, s.y + y, z + uz * a + nz * e); w.n.push(nx, 0, nz); w.c.push(...c); w.s.push(9, al.lay, 0, fr(s.u * .73 + s.b.s)); w.u.push(-a, y, s.w, 3.85); } w.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  yield; const mk = (B, mat, ex) => { if (!B.i.length) return; const g = new THREE.BufferGeometry(); for (const [n, b, k] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ...ex]) g.setAttribute(n, new THREE.BufferAttribute(b.get(), k)); g.setIndex(B.i); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); };
  mk(w, wallMat, [['aU', w.u, 4], ['aS', w.s, 4]]); yield; mk(r, roofMat, [['aR', r.u, 3]]);
}
export const WOOD = ['#23382f', '#1c2f4a', '#5a1f18', '#3a2a1c', '#15181c', '#6a2430', '#2a4a52', '#7a5a2c', '#e6dfcf', '#20443a', '#40304a', '#8a3a1c'];
function cube(rq, cx, cz, ux, uz, a, b, y0, y1, c, low) { const nx = -uz, nz = ux, P = (s, t, y) => [cx + ux * s * a + nx * t * b, y, cz + uz * s * a + nz * t * b]; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) rq(P(...q, y0), P(...p, y0), P(...p, y1), P(...q, y1), c); if (!low) rq(P(-1, 1, y1), P(1, 1, y1), P(1, -1, y1), P(-1, -1, y1), c); }
function inset(h, d) { // rentre chaque bord sur rue ou sur cour, jamais les murs mitoyens
  const out = []; for (let k = 0; k < h.r.length; k++) { const q = h.r[k], m = q.length / 2, g = new Float32Array(m * 2), N = []; for (let e = 0; e < m; e++) { const j = (e + 1) % m, dx = q[j * 2] - q[e * 2], dz = q[j * 2 + 1] - q[e * 2 + 1], L = Math.hypot(dx, dz) || 1; N.push([-dz / L, dx / L, h.k[k][e] < 2 ? 0 : d]); }
    for (let i = 0; i < m; i++) { const a = N[(i + m - 1) % m], b = N[i], D = a[0] * b[1] - a[1] * b[0]; let x, z; if (Math.abs(D) < .2) { const s = (a[2] + b[2]) / 2; x = b[0] * s; z = b[1] * s; } else { x = (a[2] * b[1] - b[2] * a[1]) / D; z = (a[0] * b[2] - b[0] * a[2]) / D; } const l = Math.hypot(x, z); if (l > d * 2.2) { x *= d * 2.2 / l; z *= d * 2.2 / l; } g[i * 2] = q[i * 2] + x; g[i * 2 + 1] = q[i * 2 + 1] + z; }
    let A = 0, A0 = 0; for (let e = 0; e < m; e++) { const j = (e + 1) % m; if ((g[j * 2] - g[e * 2]) * (q[j * 2] - q[e * 2]) + (g[j * 2 + 1] - g[e * 2 + 1]) * (q[j * 2 + 1] - q[e * 2 + 1]) < -.02) return null; A += g[e * 2] * g[j * 2 + 1] - g[j * 2] * g[e * 2 + 1]; A0 += q[e * 2] * q[j * 2 + 1] - q[j * 2] * q[e * 2 + 1]; } if (A * A0 <= 0 || (k === 0 && Math.abs(A) < Math.abs(A0) * .12)) return null; out.push(g); } return out;
}
