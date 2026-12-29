// Les commerces de Paris : comment chaque métier se reconnaît de loin (couleurs, store, enseigne, vitrine, terrasse), et les adresses connues refaites une par une.
// lay : intérieur vu à travers la vitrine ; f : modèle de façade ; aw : store ; dr : drapeau ; ne : néon ; ter : terrasse (rangées)
import { marque } from './enseignes.js';
const T = (cat, lay, light, pal, o = {}) => ({ cat, lay, light, pal, ...o });
const VERT = '#1f4a3a', BORD = '#5a1620', NUIT = '#1c2c44', NOIR = '#17181a', CREME = '#e6dcc4', BLANC = '#e9e7e0', ROUGE = '#a3231f', OR = '#c9973a';
export const TYPES = [
  T('autre', 0, '#cfe6ff', ['#2a6a78', '#1f7a8a', BLANC], { f: 'verre', ne: ['LAVERIE', '#7fd8ff'] }),
  T('resto', 1, '#ffd08a', ['#c8371f', '#e0a020', NOIR, '#d8d2c4'], { f: 'verre', ne: ['À EMPORTER', '#ffb040'], ter: 1 }),
  T('pain', 2, '#ffc98a', ['#6a3a1c', '#8a5a24', NUIT, '#2a4a3a', CREME], { aw: 'raye', dr: 'PAIN', awc: ['#8a5a24', '#7a1a20', '#23405a'] }),
  T('bar', 3, '#ffb070', [ROUGE, BORD, NUIT, VERT, '#7a2a14', NOIR, '#b0641c'], { f: 'cafe', aw: 'banne', ter: 2, ne: ['BAR', '#ff3a2a'], ard: 'HAPPY HOUR|Pinte 5 €|Spritz 6 €|17 h - 20 h', deb: 1 }),
  T('autre', 4, '#dcffe8', ['#1f6a4a', BLANC, '#2a7a5a'], { f: 'verre', croix: 1 }),
  T('bar', 5, '#ffd0a0', [BORD, ROUGE, '#3a2a1c'], { f: 'cafe', aw: 'banne', tabac: 1, ne: ['TABAC', '#ff3a1a'], ter: 1, dr: 'TABAC' }),
  T('cafe', 6, '#ffc27a', [BORD, VERT, NUIT, '#6a3a1c', ROUGE, CREME], { f: 'cafe', aw: 'banne', ter: 3, ard: 'FORMULE|Plat + café|14 €|Croque 9 €', ne: ['CAFÉ', '#ffb45a'] }),
  T('autre', 7, '#ffd8a8', [NUIT, VERT, '#2a2a5a', '#8a5a24'], {}),
  T('courses', 8, '#ffe2b8', ['#2f6a3a', VERT, '#7a4a1c'], { aw: 'raye', cag: 1 }),
  T('resto', 9, '#ffc070', [BORD, NOIR, VERT, NUIT, '#7a5a3a', '#8a2a1c', CREME], { f: 'cafe', aw: 'banne', ter: 2, ard: 'LE MIDI|Entrée + plat|19 €|Tarte maison' }),
  T('autre', 10, '#ffe4d8', [NOIR, '#8a2a2a', '#d8d2c4', NUIT], { barbier: 1 }),
  T('mode', 11, '#fff0dc', [NOIR, BLANC, '#4a4a5a', '#8a6a5a', '#c8a0a0'], { f: 'verre' }),
  T('mode', 12, '#ffd8a8', ['#5a7a6a', '#8a5a3a', NUIT, '#c8a45a'], {}),
  T('culture', 13, '#fff4e4', [BLANC, NOIR, '#b8b4aa'], { f: 'verre' }),
  T('autre', 14, '#cfe0ff', ['#23405a', NOIR, '#d8501c'], { f: 'verre' }),
  T('cafe', 15, '#ffbe70', [BORD, '#4a1218', VERT, '#5a3418', NUIT, ROUGE], { f: 'cafe', aw: 'banne', ter: 3, dr: 'BRASSERIE', ard: 'PLAT DU JOUR|Bœuf bourguignon|16 €|Île flottante' }),
  T('bar', 16, '#ffb464', ['#5a1a2c', '#3a1420', '#4a3a24', VERT], { f: 'cafe', aw: 'banne', ter: 1, ard: 'AU VERRE|Chinon 5 €|Morgon 6 €|Planche 14 €', ton: 1, ne: ['VINS', '#ff5a7a'] }),
  T('bar', 17, '#ff8a9a', [NOIR, '#1a1430', '#2a1020', '#10302c'], { ne: ['COCKTAILS', '#ff4ac0'], ter: 1, deb: 1 }),
  T('bar', 18, '#ffb050', ['#14342a', '#1c2c1c', '#3a1c14', NOIR], { aw: 'banne', ne: ['PUB', '#5affa0'], ter: 2, ton: 1, dr: 'BIÈRES', ard: 'À LA PRESSION|Blonde 4 €|IPA 7 €|Match ce soir' }),
  T('resto', 19, '#ffc890', ['#8a1c1c', NOIR, '#c8371f', '#3a2a20', '#d8cfc0'], { ne: ['OUVERT', '#ff4030'], lan: 1, ter: 1, f: 'verre' }),
  T('resto', 20, '#ffc27a', ['#1f5a4a', '#8a2a1c', '#c88a1c', NUIT], { f: 'verre', ne: ['GRILLADES', '#ff7a2a'], ter: 1 }),
  T('resto', 21, '#ffc27a', ['#1f5a34', '#a3231f', '#5a2a1c', CREME], { f: 'cafe', aw: 'raye', awc: ['#1f6a3a', '#a3231f'], ter: 2, ard: 'PIZZE|Margherita 11 €|Regina 13 €|Tiramisù 7 €' }),
  T('resto', 22, '#ffb878', ['#a8501c', '#7a1c4a', '#1c5a6a', '#8a1c1c'], { f: 'verre', ne: ['CURRY', '#ffb020'] }),
  T('cine', 6, '#ffd8a0', [NOIR, '#1a1c24'], { f: 'cine' }),
  T('scene', 6, '#ffc890', ['#6a141c', '#4a1218', NOIR], { f: 'scene' }),
  T('hotel', 15, '#ffe0b0', [NUIT, CREME, '#3a3f44', BORD], { f: 'verre', aw: 'corbeille', dr: 'HÔTEL', awc: [NUIT, BORD, NOIR] }),
  T('autre', 16, '#e4ecff', ['#23405a', '#1f5a4a', '#8a1f2a', BLANC], { f: 'verre' }),
  T('autre', 17, '#ffd8e4', ['#c88a9a', BLANC, NOIR, '#8a5a7a'], { f: 'verre' }),
  T('autre', 29, '#fff0d8', [BLANC, NOIR, '#1f5a6a'], { f: 'verre' }),
  T('courses', 19, '#ffdcd0', [ROUGE, BLANC, BORD], { aw: 'raye', awc: ['#a3231f'] }),
  T('courses', 8, '#ffe8b8', ['#2f6a3a', '#4a7a2a'], { aw: 'raye', awc: ['#2f7a3a'], cag: 2 }),
  T('autre', 20, '#ffe8d8', ['#3a5a4a', '#8a6a7a', '#d8d2c4'], { fleurs: 1, aw: 'raye', awc: ['#2f5a3a'] }),
  T('courses', 21, '#ffc890', ['#4a1a24', VERT, '#5a3a1c'], { ton: 1 }),
  T('courses', 19, '#f4f8ff', ['#b0201c', '#1f6a3a', '#23405a'], { f: 'verre' }),
  T('autre', 22, '#ffe4b0', ['#c8a01c', NOIR, '#2a6a78'], { f: 'verre' }),
  T('cafe', 23, '#ffd8a8', [BLANC, NOIR, '#3a5a5a', '#c8785a', CREME], { f: 'verre', ter: 1, ard: 'BONJOUR|Flat white 4 €|Cookie 3 €|Oui, on a du lait' }),
  T('resto', 24, '#ffb060', ['#c8781c', '#2a6a3a', '#a3231f', '#1c4a6a'], { ne: ['OUVERT', '#ffd020'], ter: 1 }),
  T('mode', 25, '#fff0dc', [NOIR, '#7a4a2a', BLANC], { f: 'verre' }),
  T('autre', 26, '#eaf2ff', ['#1f5a8a', '#c8371f', BLANC], { f: 'verre' }),
  T('culture', 13, '#fff4e4', [BLANC, NOIR, '#8a2a2a'], { f: 'verre' }),
  T('autre', 15, '#fff0dc', [BLANC, '#1f5a6a', '#7a2268'], { f: 'verre' }),
  T('autre', 5, '#ffe0b0', [NOIR, '#2a1a3a'], { f: 'verre', ne: ['VAPE', '#ff8a1a'] }),
];
TYPES[16].lay = 21; TYPES[17].lay = 3; TYPES[18].lay = 6; TYPES[19].lay = 23; TYPES[20].lay = 1; TYPES[21].lay = 9; TYPES[22].lay = 9; TYPES[35].lay = 1; TYPES[36].lay = 23; TYPES[27].lay = 17; TYPES[28].lay = 29; TYPES[29].lay = 19; TYPES[31].lay = 20; TYPES[32].lay = 6; TYPES[33].lay = 19; TYPES[34].lay = 22; TYPES[37].lay = 25; TYPES[38].lay = 26; TYPES[23].lay = 21; TYPES[24].lay = 21;
const nrm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").trim();
/** Un bandeau en relief : fond, lettres, façade, style, drapeau et sa couleur. */
const B = (b, l, f, s, v, vb = b) => ({ b, l, f, s, v, vb });
/** Adresses connues : couleur du bois, store, lettrage et détails tels qu'on les voit sur place, en version dessinée. */
const DEV = {
  'aux folies belleville': { n: 'AUX FOLIES', c: '#7a1218', aw: 'banne', awc: '#8a1418', ne: ['AUX FOLIES', '#ff2a1a'], ter: 3, fo: 1, big: 1 },
  'chez prune': { c: '#c8862a', aw: 'banne', awc: '#5a2a1a', ter: 3, fo: 3 },
  'hotel du nord': { n: 'HÔTEL DU NORD', c: '#e9e7e0', aw: 'banne', awc: '#23405a', ter: 2, fo: 0 },
  'le carillon': { c: '#8a1c1c', aw: 'banne', awc: '#a3231f', ter: 2, fo: 2 },
  'le petit cambodge': { c: '#3a4448', f: 'verre', ter: 2, fo: 4 },
  'la bonne biere': { c: '#a3231f', aw: 'banne', awc: '#b8281f', ter: 3, ne: ['BIÈRES', '#ffb040'], fo: 0 },
  'cafe charbon': { c: '#241a14', ter: 3, fo: 0, ne: ['CAFÉ CHARBON', '#ffa040'] },
  'chez jeannette': { c: '#6a141c', aw: 'banne', awc: '#7a1a20', ter: 3, ne: ['CHEZ JEANNETTE', '#ff5a3a'], fo: 0 },
  'bouillon julien': { c: '#3f7a6a', fo: 0, ne: ['JULIEN', '#9affd0'], ter: 0 },
  'la fontaine de belleville': { c: '#1f4a7a', aw: 'banne', awc: '#23508a', ter: 3, fo: 0 },
  'le floreal': { c: '#d8a02a', aw: 'banne', awc: '#c8371f', ne: ['LE FLORÉAL', '#ff4a8a'], ter: 3, fo: 1 },
  'cannibale cafe': { c: '#4a2a1a', aw: 'banne', awc: '#6a1a1a', ter: 3, fo: 0 },
  "l'atmosphere": { c: '#1f5a4a', ter: 2, fo: 2 }, 'la marine': { c: '#23405a', aw: 'banne', awc: '#1c3450', ter: 3, fo: 0 },
  'pause cafe': { c: '#b8281f', aw: 'banne', awc: '#c8371f', ter: 3, fo: 1 },
  'clown bar': { c: '#c89a3a', ter: 2, fo: 0, ard: 'CLOWN BAR|Vins nature|Carreaux 1920|Complet' },
  'le bistrot du peintre': { n: 'LE BISTROT DU PEINTRE', c: '#5a3418', aw: 'banne', awc: '#2a4a3a', ter: 3, fo: 0 },
  'les triplettes de belleville': { c: '#c8371f', aw: 'banne', awc: '#a3231f', ter: 3, ne: ['LES TRIPLETTES', '#ff8a2a'], fo: 1 },
  'le comptoir general': { c: '#2a3a24', ter: 1, fo: 0, ne: ['LE COMPTOIR GÉNÉRAL', '#5aff8a'] },
  'le perchoir': { c: '#17181a', ne: ['LE PERCHOIR', '#ffe0a0'], ter: 1 }, 'panic room': { c: '#17181a', ne: ['PANIC ROOM', '#c03aff'] },
  'la patache': { c: '#5a2a1a', ter: 1, fo: 2 }, 'le cinquante': { c: '#3a4a5a', ter: 1, ne: ['50', '#ffd060'] }, 'le verre vole': { c: '#8a1c24', ter: 1, fo: 2, ard: 'LE VERRE VOLÉ|Vins nature|Boudin noir|Réserver !' },
  'terminus nord': { c: '#5a1620', aw: 'banne', awc: '#7a1a20', ter: 3, ne: ['TERMINUS NORD', '#ff5a2a'], fo: 0, dr: 'BRASSERIE' },
  'le piston pelican': { c: '#c86a1c', ter: 2, fo: 1, ne: ['PISTON PÉLICAN', '#5ad0ff'] }, 'les peres populaires': { c: '#6a7a4a', ter: 2, fo: 4 },
  'moncoeur belleville': { c: '#d8d2c4', aw: 'banne', awc: '#c8371f', ter: 3, fo: 3 }, 'le relais de belleville': { c: '#1f4a3a', aw: 'banne', awc: '#1f5a3a', ter: 3 },
  'combat': { c: '#23405a', ne: ['COMBAT', '#ff8ab0'], ter: 1 }, 'cafe clochette': { c: '#d8d2c4', ter: 1 }, 'au metro': { c: '#2f6a48', aw: 'banne', awc: '#2f6a48', ter: 2 },
  'le gambetta': { c: '#5a1620', aw: 'banne', awc: '#8a1c1c', ter: 3 }, 'bistrot du metro': { c: '#1f4a3a', aw: 'banne', awc: '#1f4a3a', ter: 3 },
  'la chope': { c: '#8a1c1c', aw: 'banne', awc: '#a3231f', ter: 3, ne: ['LA CHOPE', '#ffb040'] }, 'cafe la chope': { c: '#8a1c1c', aw: 'banne', awc: '#a3231f', ter: 3 },
  'paname brewing company': { n: 'PANAME BREWING COMPANY', c: '#2a3238', ter: 3, ne: ['PANAME', '#5ae0ff'], fo: 1, gr: 1 }, 'rosa bonheur': { c: '#3f7a5a', ter: 3, fo: 3 },
  "l'international": { c: '#17181a', ne: ["L'INTERNATIONAL", '#ff3a5a'] }, 'udo': { c: '#e6dcc4', ne: ['UDO', '#ff5a5a'] }, 'septime': { c: '#5a6a6a', f: 'cafe', ter: 0 }, 'le chateaubriand': { c: '#6a4a2a', ter: 0 },
  'holybelly': { c: '#e9e7e0', f: 'verre' }, 'ten belles': { c: '#1f3a5a', f: 'verre', ter: 1 }, 'du pain et des idees': { n: 'DU PAIN ET DES IDÉES', c: '#1c3a34', fo: 0, dr: 'PAIN' }, 'la feline': { c: '#17181a', ne: ['LA FÉLINE', '#ff3a3a'] },
  'le bar ourcq': { n: 'BAR OURCQ', c: '#2a7a8a', ter: 2, fo: 1 }, 'bar ourcq': { c: '#2a7a8a', ter: 2, fo: 1 }, 'abracadabar': { c: '#5a2a7a', ne: ['ABRACADABAR', '#b05aff'] }, 'la rotonde bastille': { c: '#5a1620', aw: 'banne', awc: '#7a1a20', ter: 3 },
  // le 19e, rue par rue
  'barourcq': { c: '#1fa3a8', aw: 'banne', awc: '#17898f', ter: 2, fo: 1, tr: 1, ne: ['BAR OURCQ', '#7afff0'], ard: 'BAROURCQ|Transats prêtés|Pétanque : demander|les boules au bar' },
  'cafe cheri': { n: 'CAFÉ CHÉRI(E)', c: '#8a1216', aw: 'banne', awc: '#a3181c', ne: ['CAFÉ CHÉRI(E)', '#ff2420'], ter: 3, fo: 1, ch: '#c8241c' },
  'le pavillon des canaux': { c: '#e6dcc4', f: 'cafe', ter: 3, fo: 3, ard: 'COMME À LA MAISON|Brunch au lit|Goûter dans|la baignoire', co: 1 }, 'cafe zoide': { c: '#e8a53a', ter: 1, fo: 4 }, 'caffe marzetto': { c: '#5a3a24', aw: 'banne', awc: '#7a4a2a', ter: 2, fo: 2 },
  'cafe parisien': { c: '#5a1620', aw: 'banne', awc: '#8a1c1c', ter: 3, fo: 0, dr: 'CAFÉ' }, 'la gitane': { c: '#23508a', aw: 'banne', awc: '#2a5a9a', ter: 2, fo: 1 }, 'cafe bolivar': { c: '#1f4a3a', aw: 'banne', awc: '#1f5a3a', ter: 3, fo: 0 }, 'le barlu': { c: '#23405a', aw: 'raye', awc: '#23508a', ter: 2, fo: 3 },
  'le 9b': { c: '#17181a', aw: 'banne', awc: '#1c1c20', ne: ['9b', '#ff3a8a'], ter: 2 }, 'villette bar': { c: '#8a1c1c', aw: 'banne', awc: '#a3231f', ter: 2 }, "le canon d'achille": { c: '#5a3418', aw: 'banne', awc: '#7a1a20', ter: 2 }, 'la cale': { c: '#2a4a6a', ter: 1, ne: ['LA CALE', '#5ab0ff'] }, 'epicerie-cafe la cale': { n: 'LA CALE', c: '#2a4a6a', ter: 1 },
  'le nouveau cosmos': { c: '#2a2a5a', aw: 'banne', awc: '#3a3a7a', ter: 2, ne: ['COSMOS', '#a08aff'] }, 'le mistral': { c: '#1f5a8a', aw: 'banne', awc: '#23609a', ter: 3 }, 'la renaissance': { c: '#5a1620', aw: 'banne', awc: '#7a1a20', ter: 2 }, 'cafe odilon': { c: '#c8501c', aw: 'banne', awc: '#c8501c', ter: 3, fo: 1 }, "l'atalante": { c: '#1f4a5a', aw: 'banne', awc: '#1f5a6a', ter: 3, fo: 3 },
  'le velvet lounge': { c: '#3a1a4a', ne: ['VELVET', '#c05aff'], ter: 1 }, 'le discobar': { c: '#17181a', ne: ['DISCOBAR', '#ffb020'], ter: 1 }, 'kaskad cafe, restaurant buttes-chaumont': { n: 'KASKAD', c: '#2a4a3a', aw: 'banne', awc: '#2a4a3a', ter: 3 }, 'kaskad cafe': { n: 'KASKAD', c: '#2a4a3a', aw: 'banne', awc: '#2a4a3a', ter: 3 }, 'bolibar': { c: '#c8371f', aw: 'banne', awc: '#c8371f', ter: 2, fo: 1 }, 'la mome': { c: '#8a1c3a', ter: 1, ne: ['LA MÔME', '#ff5a7a'] },
  'la cave de belleville': { c: '#5a1a24', ter: 2, fo: 2 }, 'le danube palace cafe': { c: '#23405a', aw: 'banne', awc: '#23508a', ter: 2 }, 'mardi': { c: '#e6dcc4', f: 'verre', ter: 1 }, 'local rock': { c: '#17181a', ne: ['LOCAL ROCK', '#ff3a1a'], gr: 1 }, 'cabaret sauvage': { c: '#a3231f', ne: ['CABARET SAUVAGE', '#ffd040'], chi: 1 }, 'glazart': { c: '#8a1c3a', ne: ['GLAZART', '#ff4a4a'], gr: 1 }, 'la gare': { c: '#7a3a24', ne: ['LA GARE', '#ffa040'] }, 'trabendo': { c: '#c8371f', ne: ['TRABENDO', '#ff5a3a'] }, 'antoine et lili': { c: '#d8488a', aw: 'raye', awc: '#e85a9a' },
  'mk2 quai de seine': { c: '#17181a', ne: ['mk2', '#ffffff'], cin: ['Le Chat du quai', 'Minuit, canal', 'La Péniche rouge'] }, 'mk2 quai de loire': { c: '#17181a', ne: ['mk2', '#ffffff'] }, 'mk2 gambetta': { c: '#17181a', ne: ['mk2', '#ffffff'] }, 'mk2 bastille': { c: '#17181a', ne: ['mk2', '#ffffff'] },
  'pathe la villette': { c: '#c8a01c', ne: ['PATHÉ', '#ffd020'] }, 'cgr paris lilas': { c: '#1c2c5a', ne: ['CGR', '#ff3a5a'] }, 'le louxor': { c: '#d8c08a', ne: ['LOUXOR', '#5ac8ff'], egy: 1 }, 'majestic bastille': { c: '#8a1c1c', ne: ['MAJESTIC', '#ff5a3a'] }, "l'archipel": { c: '#23405a', ne: ["L'ARCHIPEL", '#5ad0ff'] }, 'le brady': { c: '#5a1a5a', ne: ['BRADY', '#ff5aff'] },
  'bataclan': { c: '#c8371f', ne: ['BATACLAN', '#ffd040'], chi: 1 }, 'la bellevilloise': { c: '#23508a', ne: ['LA BELLEVILLOISE', '#ffffff'] }, 'la maroquinerie': { c: '#3a5a4a', ne: ['LA MAROQUINERIE', '#ffd060'] }, "la fleche d'or": { n: "LA FLÈCHE D'OR", c: '#8a5a24', ne: ["FLÈCHE D'OR", '#ffc020'] }, 'new morning': { c: '#17181a', ne: ['NEW MORNING', '#5a9aff'] }, 'la java': { c: '#8a1c3a', ne: ['LA JAVA', '#ff3a6a'] }, 'nouveau casino': { c: '#17181a', ne: ['NOUVEAU CASINO', '#ff3a3a'] }, "cirque d'hiver": { n: "CIRQUE D'HIVER", c: '#b03a24', ne: ["CIRQUE D'HIVER", '#ffd040'], chi: 1 }, 'point ephemere': { c: '#8a8a84', gr: 1, ne: ['POINT ÉPHÉMÈRE', '#ff8a2a'] },
  'la colline': { n: 'LA COLLINE', c: '#3a4a5a', ne: ['LA COLLINE', '#ffffff'] }, 'le splendid': { c: '#8a1c1c', ne: ['LE SPLENDID', '#ffd040'] }, 'la scala paris': { n: 'LA SCALA', c: '#1c3a6a', ne: ['LA SCALA', '#5aa0ff'] }, 'alhambra paris': { n: 'ALHAMBRA', c: '#6a141c', ne: ['ALHAMBRA', '#ff5a3a'] },
'mama shelter paris east': { n: 'MAMA SHELTER', c: '#17181a', ne: ['MAMA', '#ff8a2a'], ter: 2 },
  // autour de la rue Archereau, d'après les photos de rue de 2024 et 2025 (Panoramax) ; mq : bandeau en relief, comme pour les enseignes connues
  "crep'r": { mq: B('#141416', '#ffffff', '#17181a', 'g', 'CRÊPES', '#c8202a') }, 'oriental discount': { mq: B('#b81f1c', '#ffd23a', '#2a2a2c', 'g', 'DISCOUNT') }, 'centre optique & audition': { mq: B('#141416', '#ffffff', '#17181a', 'g', 'OPTIQUE') }, 'centre dentaire archereau': { mq: B('#7a2268', '#ffffff', '#e9e7e0', 'm', 'DENTAIRE') }, "centre d'ophtalmologie": { mq: B('#1c1c22', '#ffffff', '#2a2a2c', 'g', 'OPHTALMO') },
  "l'escale pour la paix": { mq: B('#1c2c5c', '#ffffff', '#8a5a44', 'e', "L'ESCALE"), ter: 1 }, 'pirathiga cash & carry': { mq: B('#d23a1a', '#ffe14a', '#3a3f44', 'g', 'EXOTIQUE'), aw: 'raye', awc: '#e8701c' }, 'cuisine africaine': { c: '#3a2216', aw: 'banne', awc: '#2456a8', ter: 1 }, 'shayan': { mq: B('#c01f26', '#ffffff', '#3a3f44', 'g', 'ÉPICERIE') },
  'optic crimee': { mq: B('#141416', '#ffffff', '#17181a', 'i', 'OPTIC') }, 'tabac': { c: '#c8481a', aw: 'banne', awc: '#d8501c', dr: 'TABAC' }, 'bi vapo': { mq: B('#17181a', '#ff8a1a', '#17181a', 'g', 'VAPE') }, 'restaurant adana': { mq: B('#1a2a5a', '#ffffff', '#1a2446', 'e', 'ADANA'), aw: 'banne', awc: '#1a2a5a', ter: 2 }, 'tasska': { mq: B('#b3201f', '#ffffff', '#6a1a1a', 'g', 'LIBANAIS'), ter: 1 }, 'loft': { mq: B('#141416', '#ffffff', '#17181a', 'e', 'BARBIER') },
  'boucherie al amana': { mq: B('#b0201c', '#ffffff', '#8a1a1c', 'g', 'BOUCHERIE'), aw: 'raye', awc: '#a3231f' }, 'alts': { c: '#17181a', f: 'verre', fo: 4 }, 'chamroeun crimee': { mq: B('#6a1424', '#ffffff', '#2a1a1c', 'g', 'PHỞ'), aw: 'banne', awc: '#6a1424' }, 'sos mobile': { mq: B('#1c3a7a', '#ffffff', '#1c2c4a', 'g', 'MOBILE') }, 'chez meunier': { n: 'CHEZ MEUNIER', c: '#ece6d6', f: 'verre', fo: 3, dr: 'PAIN' },
  'agence immobiliere': { mq: B('#ee6a1c', '#ffffff', '#ee6a1c', 'm', 'IMMO') }, 'srb exotique': { mq: B('#c8401a', '#ffe14a', '#4a2a1a', 'g', 'EXOTIQUE') }, 'crimee exotique': { mq: B('#8a1c1c', '#ffd23a', '#4a1a1a', 'g', 'EXOTIQUE') }, 'il forno': { n: 'IL FORNO', c: '#1a2030', aw: 'banne', awc: '#efe6cf', ter: 1, fo: 0 }, 'pizza nino': { n: 'PIZZA NINO', c: '#8a2a1c', aw: 'banne', awc: '#b8341c', ter: 2, fo: 1 }, 'crepes chaudes': { c: '#5a1420', aw: 'banne', awc: '#7a1a24' },
  'takhedmit ahmed': { n: 'TAKHEDMIT', c: '#8fc4dc', f: 'verre', fo: 3 }, 'tasty tacos': { mq: B('#e4ded0', '#8a0c14', '#e9e7e0', 'g', 'TACOS', '#c8202a') }, 'sushi live': { mq: B('#141416', '#f0d030', '#1f4a2a', 'g', 'SUSHI') }, 'cosy fresh': { mq: B('#17181a', '#ffffff', '#17181a', 'm', 'TRAITEUR') },
  'le curial': { n: 'LE CURIAL', c: '#17181a', aw: 'banne', awc: '#1a1a1e', ne: ['LE CURIAL', '#ff7a1a'], ter: 3, fo: 0, dr: 'BRASSERIE' }, 'pharmacie du 104': { mq: B('#141416', '#ffffff', '#17181a', 'g', 'PHARMACIE', '#0a8a4a') }, 'superette du lido': { c: '#3a5a2a', aw: 'banne', awc: '#e8b820' }, 'coiffure so hair': { n: 'SO HAIR', mq: B('#141416', '#ffffff', '#17181a', 'g', 'COIFFURE') }, 'grande pharmacie riquet': { mq: B('#0f3a2a', '#d8ffe0', '#12301f', 'g', 'PHARMACIE', '#0a8a4a') },
};
const fr = v => v - Math.floor(v), done = new WeakMap(), G2 = { ' - ': 1 };
/** Décide une fois pour toutes de l'allure d'une devanture. */
export function allure(s) {
  let a = done.get(s); if (a) return a; const t = TYPES[s.k] || TYPES[12], d = DEV[nrm(s.n)] || {}, h = fr(s.u * 3.31 + s.b.s * 7.7 + s.w), h2 = fr(h * 91.7), pal = t.pal, bar = t.cat === 'bar' || t.cat === 'cafe' || t.cat === 'resto';
  a = { t, d, k: s.k, n: d.n || s.n, c: d.c || pal[Math.floor(h * pal.length)], f: d.f || t.f || 'bois', lay: t.lay, light: t.light, ter: d.ter ?? t.ter ?? 0, fo: d.fo ?? Math.floor(h2 * 5), known: !!DEV[nrm(s.n)] };
  a.aw = d.aw || (t.aw && (h2 < .78 || s.k === 6 || s.k === 15) ? t.aw : null); a.awc = d.awc || (t.awc ? t.awc[Math.floor(h2 * t.awc.length)] : a.aw === 'banne' ? (h2 < .5 ? a.c : ['#8a1c1c', '#1f4a3a', '#23405a', '#6a3a1c'][Math.floor(h * 4)]) : '#7a1a20'); if (a.aw === 'banne' && !d.awc && clair(a.awc)) a.awc = '#7a1a20';
  a.ne = d.ne || (t.ne && (bar ? h2 < .5 : h2 < .35) ? t.ne : null); a.dr = d.dr || (t.dr && (h < .7 || s.k === 25) ? t.dr : null); a.ard = d.ard || (t.ard && h2 > .3 ? t.ard : null); const q = d.mq || marque(s.n); if (q) Object.assign(a, { mq: q, c: q.f, lay: s.k === 1 || q.v === 'PIZZA' ? 27 : s.k === 33 ? 28 : t.lay, f: 'verre', aw: d.aw || null, ne: null, dr: null, ard: null, ter: d.ter ?? (s.k === 1 || s.k === 35 || s.k === 9 ? 1 : 0), known: false }); done.set(s, a); return a;
}
export const clair = c => { const v = parseInt(c.slice(1), 16); return ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11) > 150; };
export const connu = n => !!DEV[nrm(n)];
/** Catégories de la carte : pastille, nom et commerces concernés. */
export const CATS = [['bar', 'Bars', '#e8483a', '🍺'], ['cafe', 'Cafés', '#a8642a', '☕'], ['resto', 'Restos', '#e08a2a', '🍽'], ['pain', 'Boulangeries', '#c89a4a', '🥖'], ['cine', 'Cinémas', '#5a4ac8', '🎬'], ['scene', 'Spectacles', '#b03a8a', '🎭'], ['hotel', 'Hôtels', '#3a6a9a', '🛏'], ['culture', 'Galeries, musées', '#6a7a8a', '🖼'], ['courses', 'Courses', '#4a8a4a', '🧺'], ['mode', 'Boutiques', '#8a5a9a', '👗']];
export const catDe = k => (TYPES[k] || {}).cat;
