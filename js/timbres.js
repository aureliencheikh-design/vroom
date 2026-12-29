// Qui a quelle voix. Une personne garde la même du début à la fin. L'outil snd/voix6.mjs lit ce fichier pour savoir quoi enregistrer.
// f0 = Sarah, h0 = Aurélien, à eux seuls ; les gens se partagent f1 à f4 et h1 à h4.
import { SAY, DUOS, PHONE, MANIF } from './dits.js';
export const NOMS = { AURELIEN: 'h0', SARAH: 'f0', SERVEUR: 'h4', DEMENAGEUR: 'h2', NADIA: 'f1', COMMANDANT: 'h2', CRS: 'h3', GARDIEN: 'h3', MARCEL: 'h1', JOSIANE: 'f2', PLACIER: 'h3', VIGILE: 'h2', VIGILE2: 'f1', SERVEUSE: 'f3', VOISINE: 'f4', VOISIN: 'h2', ANIMATRICE: 'f3', MELENCHON: 'h4', GLUCKSMANN: 'h3', MACRON: 'h1', RETAILLEAU: 'h2', LEPEN: 'f2' };
/** Les chattes et les autres bêtes : des voix à elles, enregistrées par snd/chattes.mjs et snd/chat/. */
export const BETES = { VROOM: 'v0', CHLIBIDI: 'c0', PIGEON: 'z0', CORBAC: 'z0', BRUTUS: 'z0', RITON: 'z0', SIBYLLE: 'z0', ROBERT: 'z0', RAOUL: 'r0', MIMOLETTE: 'r1' };
/** Deux personnes qui se parlent forment une de ces paires de voix, pour toujours. */
export const PAIRES = { ff: [['f1', 'f2'], ['f3', 'f4']], mm: [['h1', 'h2'], ['h3', 'h4']], fm: [['f1', 'h3'], ['f2', 'h4'], ['f3', 'h1'], ['f4', 'h2']] };
/** Les métiers : toujours la même voix, qui connaît toutes les phrases du métier. */
export const ROLES = { brigade: ['f3', 'h3'], serveur: ['f2', 'h4'], pecheur: ['f1', 'h1'], merci: ['f1', 'h2'], chien: ['f1', 'h1'], velo: ['f4', 'h2'], auto: ['f3', 'h4'] };
export const ENFANT = 'f4';
const V4 = [1, 2, 3, 4], cle = d => (d[0] === 'mf' ? 'fm' : d[0]);
/** Pour chaque conversation, les paires de voix qui la connaissent. */
export const DUOP = (() => { const par = {}; DUOS.forEach((d, k) => (par[cle(d) + d[1]] ||= []).push(k)); const R = DUOS.map(() => []); for (const q in par) { const L = par[q], n = PAIRES[q.slice(0, 2)].length; for (let i = 0; i < Math.max(n, L.length); i++) R[L[i % L.length]].push(i % n); } return R; })();
export const FAMILLE = new Map(); for (const k in SAY) for (const t of SAY[k]) FAMILLE.set(t, k); for (const k in MANIF.crs) for (const t of MANIF.crs[k]) FAMILLE.set(t, 'brigade');
/** Les voix (1 à 4) qui disent la phrase i d'une famille de n phrases. */
export const part = (k, i, n) => V4.filter(v => n < 3 || k === 'poursuite' || (i + v) % 2 === 0);
/** Les répliques d'un personnage seul : tout dans une voix. Celles d'un groupe : chacun la sienne. */
export const voixLignes = L => 1 + [...L.join('')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 4;
/** Tout ce qu'il faut enregistrer pour les passants : [phrase, voix]. */
export function repartition() {
  const O = new Map(), put = (t, v) => O.set(v + '|' + t, [t, v]);
  DUOS.forEach((d, k) => { for (const p of DUOP[k]) { const P = PAIRES[cle(d)][p], v = d[0] === 'mf' ? [P[1], P[0]] : P; d.slice(2).forEach((t, i) => put(t, v[i % 2])); } });
  for (const k in SAY) SAY[k].forEach((t, i) => { if (k === 'kid') put(t, ENFANT); else if (ROLES[k]) ROLES[k].forEach(v => put(t, v)); else for (const v of part(k, i, SAY[k].length)) { put(t, 'f' + v); put(t, 'h' + v); } });
  PHONE.forEach((t, i) => { for (const v of V4) if ((i + v) % 2 === 0) { put(t, 'f' + v); put(t, 'h' + v); } });
  for (const k in MANIF.crs) for (const t of MANIF.crs[k]) for (const v of ROLES.brigade) put(t, v); MANIF.foule.forEach((t, i) => { for (const v of V4) if ((i + v) % 3 === 0 || i % 4 + 1 === v) { put(t, 'f' + v); put(t, 'h' + v); } });
  return [...O.values()];
}
