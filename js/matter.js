// Matières photo : quinze matières (Poly Haven et ambientCG, CC0) rangées dans deux textures empilées, couleur et relief,
// et projetées selon la direction de chaque surface pour que tout le décor ait un vrai grain sans dépliage.
import * as THREE from 'three';
import { U, noiseTex } from './util.js';
import { withBake, bakeU } from './engine.js';

export const LAYER = { cobble: 0, asphalt: 1, grass: 2, gravel: 3, leaves: 4, moss: 5, rock: 6, strata: 7, ashlar: 8, rubble: 9, plaster: 10, concrete: 11, slabs: 12, planks: 13, brick: 14 };
const MEAN = [[.184, .184, .191], [.145, .144, .151], [.130, .145, .038], [.466, .352, .209], [.226, .090, .012], [.273, .181, .072], [.326, .251, .180], [.309, .217, .137], [.621, .573, .461], [.436, .348, .232], [.587, .587, .586], [.383, .367, .328], [.562, .515, .411], [.151, .094, .056], [.156, .098, .081]];
export const TILE = [2.2, 3, 2.4, 2.2, 1.9, 2.2, 3.4, 5.5, 2.6, 2.4, 2.4, 2.8, 2.4, 1.6, 1.12]; // mètres couverts par une image
export const photoU = { tPc: { value: null }, tPn: { value: null }, uWet: U.wet, uNightK: U.night };
const N = 15, SRC = 1024;
async function stack(url, size, srgb, renderer) {
  const b = await (await fetch(url)).blob(), img = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), d = new Uint8Array(size * size * 4 * N), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < N; i++) { x.drawImage(img, 0, i * SRC, SRC, SRC, 0, 0, size, size); d.set(x.getImageData(0, 0, size, size).data, i * size * size * 4); if (i % 4 === 3) await new Promise(r => setTimeout(r)); }
  img.close(); const t = new THREE.DataArrayTexture(d, size, size, N); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); t.image.data = null; return t;
}
let ready = null;
export const loadMatter = (renderer, size = 1024) => ready ||= Promise.all([stack('assets/tex/color.webp', size, true, renderer), stack('assets/tex/normal.webp', size, false, renderer)]).then(([a, b]) => { photoU.tPc.value = a; photoU.tPn.value = b; });

const f = v => v.toFixed(4), vec = a => `vec3(${a.map(f).join(',')})`;
export const PHOTO_GLSL = `uniform sampler2DArray tPc,tPn;uniform sampler2D tN;uniform float uWet,uNightK;varying vec3 vWn;
 float gHt;vec3 gBn;
 // une matière projetée sur ses axes dominants : couleur (rendue), relief dans gBn (normale monde), hauteur dans gHt
 vec3 photo(vec3 w,vec3 n,float l,float s,float sharp){vec3 a=pow(abs(n),vec3(sharp));a/=a.x+a.y+a.z;vec3 dx=dFdx(w)*s,dy=dFdy(w)*s,p=w*s,c=vec3(0.);gBn=vec3(0.);gHt=0.;
  if(a.y>.04){vec3 t=textureGrad(tPn,vec3(p.xz,l),dx.xz,dy.xz).rgb;c+=textureGrad(tPc,vec3(p.xz,l),dx.xz,dy.xz).rgb*a.y;gHt+=t.b*a.y;t=t*2.-1.;gBn+=vec3(t.x,0.,-t.y)*a.y;}
  if(a.x>.04){vec2 k=vec2(1.,-1.);vec3 t=textureGrad(tPn,vec3(p.zy*k,l),dx.zy*k,dy.zy*k).rgb;c+=textureGrad(tPc,vec3(p.zy*k,l),dx.zy*k,dy.zy*k).rgb*a.x;gHt+=t.b*a.x;t=t*2.-1.;gBn+=vec3(0.,t.y,t.x)*a.x;}
  if(a.z>.04){vec2 k=vec2(1.,-1.);vec3 t=textureGrad(tPn,vec3(p.xy*k,l),dx.xy*k,dy.xy*k).rgb;c+=textureGrad(tPc,vec3(p.xy*k,l),dx.xy*k,dy.xy*k).rgb*a.z;gHt+=t.b*a.z;t=t*2.-1.;gBn+=vec3(t.x,t.y,0.)*a.z;}
  float q=dot(step(.04,a),a);gHt/=q;gBn/=q;return c/q;}`;
/** Habille une matière standard. o : layer, tile, k (contraste), bump, sharp, rough [sec, mouillé], dirt (salissure au pied), moss (mousse sur le dessus), layer2 + mix (seconde matière) */
export function photo(m, o) {
  const L = LAYER[o.layer], mean = MEAN[L], s = 1 / (o.tile || TILE[L]), k = o.k ?? 1, sh = o.sharp || 6, two = o.layer2 !== undefined, L2 = LAYER[o.layer2];
  return withBake(m, {
    key: 'ph' + JSON.stringify(o), uniforms: { ...photoU, tN: { value: noiseTex } }, vpars: 'varying vec3 vWn;' + (o.vpars || ''), vert: `{vec3 q=objectNormal;
      #ifdef USE_INSTANCING
       q=mat3(instanceMatrix)*q;
      #endif
      vWn=mat3(modelMatrix)*q;}` + (o.vert || ''), fpars: PHOTO_GLSL + `float gUp,gWs;vec3 gWn;` + (o.fpars || ''),
    color: `gWn=normalize(vWn)*(gl_FrontFacing?1.:-1.);gUp=gWn.y;vec3 pc=photo(vW,gWn,${f(L)},${f(s)},${f(sh)})/${vec(mean)};vec3 pn=gBn;float ph=gHt;
      vec2 wq=abs(gWn.y)>.7?vW.xz:abs(gWn.x)>abs(gWn.z)?vec2(vW.z+vW.x*.13,vW.y*1.1):vec2(vW.x+vW.z*.13,vW.y*1.1);float big=texture2D(tN,wq*.045).r,mid=texture2D(tN,wq*.31).g;
      ${two ? `float m2=${o.mix || 'smoothstep(.42,.6,big*.7+mid*.3)'};if(m2>.01){vec3 p2=photo(vW,gWn,${f(L2)},${f(1 / TILE[L2])},${f(sh)})/${vec(MEAN[L2])};pc=mix(pc,p2,m2);pn=mix(pn,gBn,m2);ph=mix(ph,gHt,m2);}` : ''}
      diffuseColor.rgb*=mix(vec3(1.),pc,${f(k)})*(.84+.32*big);
      ${o.dirt ? `{vec2 du=(vW.xz-uExt.xy)/uExt.zw;float ab=vW.y-texture2D(tH,du).r;diffuseColor.rgb*=mix(1.,.5+.3*mid,${f(o.dirt)}*smoothstep(${o.dirtH || '1.3'},0.,ab+(mid-.5)*.8)*step(-.4,ab));}` : ''}
      ${o.moss ? `{float ms=smoothstep(.45,.75,gUp*.55+mid*.5+(1.-ph)*.25-.12)*smoothstep(.35,.6,big)*${f(o.moss)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.095,.026)*(.5+1.1*ph),ms);}` : ''}
      ${o.post || ''}gWs=uWet*smoothstep(.2,.9,gUp);diffuseColor.rgb*=1.-.35*gWs;`,
    rough: `roughnessFactor=mix(clamp(roughnessFactor+(.5-ph)*.25,.2,1.),${f((o.rough || [])[1] ?? .38)},gWs*.8);`,
    norm: `{float ds=length(vViewPosition);vec3 bn=normalize(gWn+pn*${f(o.bump ?? 1)}*smoothstep(70.,12.,ds)*(1.-.35*gWs));normal=normalize((viewMatrix*vec4(bn,0.)).xyz);}`,
    light: o.light || 'outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.36*(.75+.5*max(dot(normal,normalize(vViewPosition)),0.));',
  });
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .55, ...o });
export const PHOTO_MATS = {
  std: photo(std(), { layer: 'plaster', k: .55, bump: .35, dirt: .5 }),
  two: photo(std({ side: THREE.DoubleSide }), { layer: 'plaster', k: .3, bump: .15 }),
  wood: photo(std({ roughness: .78 }), { layer: 'planks', k: .95, bump: 1, dirt: .3 }),
  stone: photo(std(), { layer: 'ashlar', layer2: 'concrete', k: .95, bump: .9, dirt: .75, moss: .5 }),
  rock: photo(std({ roughness: .92 }), { layer: 'rock', layer2: 'strata', mix: 'smoothstep(.5,.62,big*.65+mid*.2+abs(gWn.x)*.12)*smoothstep(.75,.45,gUp)', k: 1, bump: 1.5, sharp: 4, dirt: .5, moss: .9 }),
  smooth: photo(std({ roughness: .7 }), { layer: 'plaster', k: .8, bump: .5, dirt: .6, moss: .25 }),
  rubble: photo(std(), { layer: 'rubble', k: 1, bump: 1.3, dirt: .7, moss: .5 }),
  brick: photo(std(), { layer: 'brick', k: 1, bump: 1.1, dirt: .7, moss: .3 }),
  concrete: photo(std(), { layer: 'concrete', k: 1, bump: .8, dirt: .7 }),
};

/** Le sol : quatre matières mélangées selon leur relief, roche sur les pentes, flaques et reflets.
 *  kind 'park' : herbe, feuilles mortes sous les arbres, gravier sur les allées, roche et strates.
 *  kind 'rue' : comme 'city', en plein jour et sans tunnel.
 *  kind 'city' : masque r = chaussée (goudron), sinon trottoir en dalles ; g = voie ferrée. */
export function groundMat(eng, maskTex, o = {}) {
  const monde = o.kind === 'monde', rue = o.kind === 'rue', park = o.kind !== 'city' && !rue && !monde, m = new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: monde ? .5 : .8 });
  const u = { ...photoU, uNightG: U.night, tM: { value: maskTex }, tN: { value: noiseTex }, ...eng.mU, uWaterY: { value: o.waterY ?? -99 } }, S = l => `texture(tPc,vec3(U,${f(LAYER[l])})).rgb`, G = (l, t) => `{vec2 U=vW.xz*${f(1 / (t || TILE[LAYER[l]]))};vec3 c1=${S(l)},t1=texture(tPn,vec3(U,${f(LAYER[l])})).rgb;`;
  const mixIn = (w, tint, soft = .3) => `float a_=${w},k_=smoothstep(0.,1.,(a_*2.-1.+(t1.b-gH)*.9)/${f(2 * soft)}+.5);k_=a_>.995?1.:a_<.005?0.:k_;gc=mix(gc,c1*${tint},k_);gn=mix(gn,(t1*2.-1.).xy,k_);gH=mix(gH,t1.b,k_);}`;
  const un = (l, tint, t) => `${G(l, t)}gc=c1*${tint};gH=t1.b;gn=(t1*2.-1.).xy;`; // une matière seule, selon le numéro porté par le sommet
  const body = monde ? `
     float wet0=uWet;gRock=0.;float under=mk.b;
     if(vLa<1.5){${un('asphalt', 'mix(vec3(.80,.78,.75),vec3(1.10,1.07,1.02),big*.6+mid*.4)', 1.7)}vec3 c0=texture(tPc,vec3(U.yx*.23+.3,1.)).rgb;gc=mix(gc,c0*.95,.4);gc=mix(gc,vec3(.128,.126,.124)*(.74+.55*big),.42);gn*=.8;gH=mix(gH,.5,.5);float us=smoothstep(.54,.72,texture2D(tN,vW.zx*.043+.13).r*.7+mid*.3);gc*=mix(1.,.70,us);float ta=smoothstep(.66,.74,texture2D(tN,vW.xz*.37+.5).g)*smoothstep(.5,.7,big2);gc*=1.-.35*ta;}}
     else if(vLa<2.5){${un('cobble', 'mix(vec3(.96,.93,.90),vec3(1.34,1.27,1.16),big)')}gc=mix(max(gc,vec3(.07,.066,.06)),vec3(.20,.19,.175),.28);gn*=.8;}}
     else if(vLa<4.5){${un('gravel', 'mix(vec3(.70,.74,.82),vec3(.95,.96,1.02),big)')}vec3 c0=texture(tPc,vec3(U*.31+.4,3.)).rgb;gc=mix(gc,c0*.8,.4);}}
     else if(vLa<5.5){${un('concrete', 'mix(vec3(.62,.36,.28),vec3(.40,.52,.40),step(.5,big))')}}}
     else if(vLa<6.5){${un('grass', 'mix(vec3(.70,.92,.70),vec3(1.24,1.16,.74),big*1.1)', 2.2)}vec3 c0=texture(tPc,vec3(U.yx*.37+.21,2.)).rgb;gc=mix(gc,c0,.3);}
       float lf=clamp(under*1.3+smoothstep(.6,.76,big*.6+mid*.42)*.6,0.,1.);if(lf>.002)${G('leaves')}${mixIn('lf', 'mix(vec3(.62,.86,1.7),vec3(.86,1.02,1.5),fine)')}}
     else if(vLa<7.5){${un('gravel', 'vec3(.36,.33,.32)', 1.6)}}}
     else if(vLa<8.5){${un('asphalt', 'vec3(1.)', 1.05)}float lu=dot(c1,vec3(.333))/.147;float fi=smoothstep(.52,.70,texture2D(tN,vW.xz*.031+.7).r*.75+mid*.25);lu=max(lu,mix(.84,.34,fi));vec3 c0=texture(tPc,vec3(vW.zx*.21+.6,11.)).rgb/.36;float us=smoothstep(.40,.68,texture2D(tN,vW.xz*.017+.4).r*.6+mid*.4);
       gc=mix(vec3(.262,.254,.242),vec3(.345,.334,.314),us)*mix(1.,lu,.62)*mix(vec3(1.),c0,.45)*(.90+.2*fine);gn*=mix(.20,.42,fi);gH=mix(gH,.5,.6);
       float so=smoothstep(.60,.76,texture2D(tN,vW.zx*.071+.2).r*.7+texture2D(tN,vW.xz*.43).g*.3);gc*=1.-.24*so;}}
     else if(vLa<9.5){${un('slabs', 'mix(vec3(.66,.63,.58),vec3(.86,.82,.75),big*.5+mid*.5)', 1.5)}}}
     else{${un('asphalt', 'mix(vec3(1.16,1.06,.92),vec3(1.62,1.46,1.24),big*.6+mid*.4)', 2.1)}gn*=.4;gH=mix(gH,.5,.7);vec3 c0=texture(tPc,vec3(U.yx*.23+.6,3.)).rgb;gc=mix(gc,c0*.72,.42);gc=mix(gc,vec3(.30,.27,.23)*(.8+.4*big),.35);gc*=.94+.12*fine;}}
     {float dG=distance(cameraPosition,vW);if(dG<30.&&(vLa<1.5||(vLa>7.5&&vLa<8.5))){float nr=smoothstep(30.,10.,dG),tr=step(7.5,vLa);
       vec2 r=vW.xz*.17,ri=floor(r);vec3 rh=fract(sin(vec3(dot(ri,vec2(12.9,78.2)),dot(ri,vec2(39.3,11.1)),dot(ri,vec2(73.1,52.2))))*43758.5);float ra=(rh.x-.5)*.5+step(.5,rh.y)*1.5708;vec2 rp=mat2(cos(ra),sin(ra),-sin(ra),cos(ra))*(fract(r)-.5-(rh.xy-.5)*.3)+(mid-.5)*.012;float rd=max(abs(rp.x)-.09-.17*rh.x,abs(rp.y)-.045-.09*rh.y),rk=step(.58,rh.z)*nr;gc=mix(gc,gc*mix(vec3(.60,.61,.65),vec3(1.22,1.2,1.16),step(.86,rh.z)),smoothstep(.002,-.002,rd)*rk);gc*=1.-.45*rk*smoothstep(.007,.001,abs(rd));gn*=1.-.35*rk*step(rd,0.);
       vec2 q=vW.xz*.52+(texture2D(tN,vW.xz*.11).rg-.5)*1.2+(texture2D(tN,vW.xz*.9).rg-.5)*.05,ic=floor(q),fc=fract(q);float f1=9.,f2=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(a,b),k=ic+o,h=fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5453);float d=length(o+h-fc);if(d<f1){f2=f1;f1=d;}else f2=min(f2,d);}
       float cr=(1.-smoothstep(.001,.010+.0009*dG,f2-f1))*smoothstep(.52,.68,texture2D(tN,vW.xz*.041+.7).g)*nr;gc*=1.-.52*cr;gH-=.25*cr;
       if(tr>.5){vec2 g=vW.xz*3.1,gi=floor(g);vec3 gh=fract(sin(vec3(dot(gi,vec2(12.9,78.2)),dot(gi,vec2(39.3,11.1)),dot(gi,vec2(73.1,52.2))))*43758.5);float gm=step(.66,gh.z)*(1.-smoothstep(.026,.044,length((fract(g)-.15-.7*gh.xy)*vec2(1.,.85+.3*gh.x))));gc=mix(gc,mix(vec3(.05,.05,.052),vec3(.34,.33,.31),step(.88,gh.z)),gm*.7*smoothstep(12.,5.,dG));}
       else{float hu=smoothstep(.60,.74,texture2D(tN,vW.xz*.21+.3).r*.75+fine*.25);gc*=1.-.42*hu*nr;}}}` : park ? `
     float wet0=uWet;float under=mk.b;vec3 nF=normalize(cross(dFdx(vW),dFdy(vW)));nF*=nF.y<0.?-1.:1.;gRock=smoothstep(.84,.66,vNo.y+(mid-.5)*.2)*(1.-mk.r*.85);gRock=max(gRock,mk.g);gRock=max(gRock,smoothstep(.80,.60,nF.y));
     ${G('grass')}vec3 c0=texture(tPc,vec3(U.yx*.37+.21,2.)).rgb;gc=mix(c1,c0,.35)*mix(vec3(.62,.82,.62),vec3(1.12,1.04,.66),big*1.1)*1.15;gH=t1.b;gn=(t1*2.-1.).xy;}
     ${G('moss')}${mixIn('smoothstep(.44,.66,big2+(mid-.5)*.5)*.9', 'vec3(.62,.70,.50)')}
     float lf=clamp(under*1.5+smoothstep(.55,.72,big*.6+mid*.42)*.75,0.,1.)*(1.-.75*mk.r);
     if(lf>.002)${G('leaves')}${mixIn('lf', 'mix(vec3(.62,.86,1.7),vec3(.86,1.02,1.5),fine)')}
     float pa=smoothstep(.30,.70,mk.r+(mid-.5)*.28*step(.02,mk.r)*step(mk.r,.98));
     if(pa>.002)${G('gravel')}vec3 c0=texture(tPc,vec3(U*.31+.4,3.)).rgb;c1=mix(c1,c0,.4);${mixIn('pa', 'mix(vec3(.66,.74,.90),vec3(.92,.98,1.12),big)')}` : `
     float wet0=uWet;gRock=0.;float under=mk.b;float inT=${rue ? '0.' : 'smoothstep(-63.,-61.,vW.z)'};
     ${G('slabs', 1.9)}gc=c1*vec3(.40,.43,.50);gH=t1.b;gn=(t1*2.-1.).xy;}
     float pa=mk.r*(1.-inT);
     if(pa>.002)${G('asphalt')}vec3 c0=texture(tPc,vec3(U.yx*.29+.3,1.)).rgb;c1=mix(c1,c0,.4);${mixIn('pa', 'mix(vec3(.55),vec3(.95),big)', .06)}
     float pv=${rue ? '0.*' : ''}(smoothstep(.62,.66,big2)*pa*.0+smoothstep(4.05,3.95,abs(vW.x))*smoothstep(3.45,3.55,abs(vW.x))*step(vW.z,-62.)*(1.-smoothstep(-111.,-110.,vW.z)*0.));
     if(pv>.002)${G('cobble')}${mixIn('pv', 'vec3(.85)', .05)}
     if(inT>.002)${G('gravel', 1.6)}${mixIn('inT', 'vec3(.30,.33,.40)')}`;
  return withBake(m, {
    key: 'ground3' + (o.kind || ''), uniforms: u, vpars: 'varying vec3 vNo;uniform mat4 uMir;varying vec4 vMu;' + (monde ? 'attribute float aL;flat varying float vLa;' : ''), vert: (monde ? 'vLa=aL;' : '') + 'vNo=normal;vMu=uMir*modelMatrix*vec4(position,1.);',
    fpars: PHOTO_GLSL.replace('varying vec3 vWn;', '') + (monde ? 'flat varying float vLa;' : '') + 'varying vec3 vNo;varying vec4 vMu;uniform sampler2D tM,tMir;uniform float uWaterY,uHas,uNightG;float gH,gPud,gRock,gSh;vec2 gn;vec3 gR;',
    color: `vec4 mk=texture2D(tM,(vW.xz-uExt.xy)/uExt.zw);float big=texture2D(tN,vW.xz*.021).r,big2=texture2D(tN,vW.zx*.034+.37).r,mid=texture2D(tN,vW.xz*.13).g,fine=texture2D(tN,vW.xz*.71).g;vec3 gc=vec3(.1);gn=vec2(0.);gH=.5;gR=vec3(0.);
     ${body}
     ${monde ? 'if(false)' : ''}if(gRock>.004){vec3 nP=${park ? 'normalize(vNo*.3+nF*.7)' : 'vNo'};vec3 r1=photo(vW,nP,6.,.29,4.);vec3 n1=gBn;float h1=gHt;float st=smoothstep(.46,.60,big2+(mid-.5)*.3)*smoothstep(.8,.5,vNo.y);if(st>.01){vec3 r2=photo(vW,nP,7.,.17,4.);r1=mix(r1,r2,st);n1=mix(n1,gBn,st);h1=mix(h1,gHt,st);}
      r1*=mix(vec3(.62,.66,.70),vec3(1.0,.96,.90),big)*mix(.7,1.15,texture2D(tN,vec2(vW.x+vW.z,vW.y*2.)*.06).r);float ms=smoothstep(.42,.72,vNo.y*.6+mid*.5+(1.-h1)*.2-.05)*.8;float pl=smoothstep(.86,.97,vNo.y);ms*=1.-.72*pl;r1=mix(r1,vec3(.07,.09,.025)*(.5+h1),ms);
      if(pl>.01){vec3 sb=mix(texture(tPc,vec3(vW.xz*.45,3.)).rgb,texture(tPc,vec3(vW.zx*.13+.4,3.)).rgb,.35);float ts=texture(tPn,vec3(vW.xz*.45,3.)).b,sk=pl*smoothstep(.36,.62,mid*.55+big2*.45+(ts-h1)*.35);r1=mix(r1,sb*vec3(.80,.74,.66)*(.75+.4*fine),sk);n1=mix(n1,n1*.25,sk);h1=mix(h1,ts,sk);}
      float k=smoothstep(.35,.65,gRock+(h1-gH)*.35);k=gRock>.98?1.:k;gc=mix(gc,r1,k);gR=n1*k;gn*=1.-k;gH=mix(gH,h1,k);gRock=k;}
     gSh=smoothstep(uWaterY+.42,uWaterY-.05,vW.y);gc*=mix(1.,.42,gSh);${monde ? 'gc*=1.-.40*uNightG;' : ''}
     gPud=${o.pud || 'smoothstep(.62,.70,texture2D(tN,vW.xz*.052).r*.6+mid*.3+mk.r*.12-(gH-.5)*.12)*smoothstep(.975,.995,vNo.y)*(1.-gRock)'}*smoothstep(.2,1.,wet0);gPud=max(gPud,gSh*.8);gc*=mix(1.,.55,max(wet0*.55,gPud));gc*=.62+.6*smoothstep(.15,.75,gH);gc*=1.-.5*under*(1.-uNightK*.4);diffuseColor.rgb=gc;`,
    rough: 'roughnessFactor=mix(mix(.96-.12*gH,.62-.12*gH,uWet),.12,gPud);roughnessFactor=max(roughnessFactor,gSh);roughnessFactor=mix(roughnessFactor,.55,gRock*uWet*.6);',
    norm: `{float ds=length(vViewPosition);float s=1.1*(1.-gPud)*smoothstep(60.,8.,ds);vec3 wn=normalize(vNo+vec3(gn.x,0.,-gn.y)*s+gR*1.7*smoothstep(110.,14.,ds));
      if(gPud>.3&&uWet>.5&&ds<14.){vec2 c=floor(vW.xz*2.2),q=fract(vW.xz*2.2)-.5;float r=fract(sin(dot(c,vec2(12.7,78.1)))*4375.),t=fract(uTime*.9+r),d=length(q);wn=normalize(wn+vec3(q.x,0.,q.y)/(d+.01)*sin((d-t*.5)*60.)*smoothstep(.1,0.,abs(d-t*.5))*(1.-t)*.10*gPud);}
      normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
    light: `outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.42;
     ${monde ? 'if(false)' : ''}if(uHas>.5&&uWet>.02${park ? '&&uWaterY<-50.' : ''}){vec2 mu=vMu.xy/vMu.w+gn*.02*(1.-gPud);float bl=mix(3.2,.0,gPud);vec3 rf=textureLod(tMir,mu,bl).rgb;vec3 vv=normalize(vViewPosition);float fr=.03+.97*pow(1.-saturate(dot(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),vv)),4.);outgoingLight=mix(outgoingLight,rf,clamp(fr*mix(.45,1.,gPud)+gPud*.1,0.,.85)*uWet*smoothstep(.95,1.,vNo.y));}`,
  });
}
