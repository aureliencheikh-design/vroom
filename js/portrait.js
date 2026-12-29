// Portraits des chats : une vraie photo de chacun, prise au chargement, pour l'interface et les affiches « perdus ».
import * as THREE from 'three';
export function portrait(eng, cat, size = 360, o = {}) {
  const s = new THREE.Scene(), r = eng.r, parent = cat.root.parent; s.environment = eng.env.texture; s.environmentIntensity = .9; s.background = new THREE.Color(o.bg || '#39465c');
  const k = new THREE.DirectionalLight('#ffd9ac', 3.4), f = new THREE.DirectionalLight('#9fc0ff', 1.5), h = new THREE.HemisphereLight('#cfdcf4', '#6a5a4c', 1.1); k.position.set(1.4, 1.6, 2); f.position.set(-2, 1, -1); s.add(k, f, h, cat.root);
  const p = cat.pos.clone(), y = cat.yaw, m = cat.mode; cat.pos.set(0, 0, 0); cat.yaw = 0; cat.mode = 'sit'; cat.sit = 1; for (let i = 0; i < 30; i++) cat.update(.04); cat.root.updateMatrixWorld(true);
  const hd = cat.head.getWorldPosition(new THREE.Vector3()), c = new THREE.PerspectiveCamera(24, 1, .02, 20), a = o.a ?? .42; hd.y += .012; hd.z += .02; const d = o.d ?? .62; c.position.set(hd.x + Math.sin(a) * d, hd.y + .05, hd.z + Math.cos(a) * d); c.lookAt(hd); c.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(size * size * 4), sh = r.shadowMap.enabled; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, size, size, px); r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const q = ((size - 1 - j) * size + i) * 4, w = (j * size + i) * 4; for (let n = 0; n < 3; n++) im.data[w + n] = px[q + n]; im.data[w + 3] = 255; } x.putImageData(im, 0, 0);
  cat.pos.copy(p); cat.yaw = y; cat.mode = m; cat.sit = 0; if (parent) parent.add(cat.root); else s.remove(cat.root); return cv;
}
/** L'affiche « PERDUS » collée dans le quartier. */
export function lostPoster(c, w, h, P) {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6efdf'); g.addColorStop(1, '#e6dcc6'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#b3261e'; c.font = '900 108px Arial,sans-serif'; c.fillText('PERDUS', w / 2, 116);
  for (const [k, x] of [['vroom', 26], ['chlibidi', w / 2 + 8]]) { const s = w / 2 - 34; if (P?.[k]) c.drawImage(P[k], x, 150, s, s * 1.18 > 270 ? 270 : s * 1.18); c.strokeStyle = '#2a2622'; c.lineWidth = 3; c.strokeRect(x, 150, s, Math.min(270, s * 1.18)); }
  c.fillStyle = '#1c1c1c'; c.font = '700 44px Arial,sans-serif'; c.fillText('VROOM', w * .26, 474); c.fillText('CHLIBIDI', w * .75, 474); c.font = '27px Arial,sans-serif'; c.fillText('grise, ronde, vexée', w * .26, 510); c.fillText('grise, grandes oreilles', w * .75, 510); c.font = '30px Arial,sans-serif'; c.fillText('Elles nous manquent beaucoup.', w / 2, 574); c.fillText('Aurélien & Sarah', w / 2, 618); c.font = '700 32px Arial,sans-serif'; c.fillText('Rue Archereau', w / 2, 664);
}
