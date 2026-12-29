// Le carnet de bêtises : tout ce que deux chats peuvent faire à Paris, avec une case à cocher et cinq sardines au bout.
import { LIEUX } from './jeu.js';

const nb = o => Object.values(o || {}).filter(Boolean).length, cle = (M, p) => Object.keys(M).filter(k => k.startsWith(p)).length;
/** [identifiant, titre, consigne, avancement, but] */
export const DEFIS = [
  ['griffe', 'Manucure', 'Griffer dix passants', M => M.griffe, 10],
  ['casse', 'Tout doit tomber', 'Vider dix tables en terrasse', M => M.casse, 10],
  ['etal', 'Retour de marché', 'Renverser trois étals', M => M.etal, 3],
  ['brig', 'Introuvables', 'Semer la Brigade trois fois', M => M.brig, 3],
  ['flic', 'Outrage à agent', 'Griffer un agent de la Brigade', M => M.flic, 1],
  ['bain', 'Un chat à la mer', 'Sauter dans le canal', M => M.bain, 1],
  ['peche', 'Pêcheur du dimanche', 'Attraper dix poissons', M => M.poisson, 10],
  ['or', 'La légende du canal', 'Attraper le poisson d’or, la nuit surtout', M => M.or, 1],
  ['taxi', 'Sans ticket', 'Traverser Paris sur trois toits de voiture ou de bus', M => M.taxi, 3],
  ['seme', 'Trop lents', 'Semer trois chiens', M => M.seme, 3],
  ['peur', 'Le regard', 'Faire reculer trois chiens en feulant', M => M.chien, 3],
  ['amis', 'Traité de paix', 'Offrir une sardine aux trois chiens', M => M.amis, 3],
  ['sous', 'Droit d’auteur', 'Chiper une pièce à un musicien', M => M.sous, 1],
  ['adr', 'Habitués partout', 'Entrer dans dix adresses', M => nb(M.adr), 10],
  ['flip', 'Extra-balle', 'Marquer 9 000 points au flipper', M => M.flip, 9000],
  ['bille', 'Tapis vert', 'Rentrer huit billes de billard', M => M.bille, 8],
  ['cine', 'Tête d’affiche', 'Faire de l’ombre à un film', M => cle(M, 'cinS'), 1],
  ['scene', 'Première partie', 'Monter sur scène pendant un concert', M => cle(M, 'scène:'), 1],
  ['art', 'Vie culturelle', 'Piano à l’Hôtel du Nord, danse au Centquatre, ciel à la Cité', M => (M.piano || 0) + (M.danse || 0) + (M.ciel || 0), 3],
  ['pig', 'Plumes', 'Faire s’envoler cinquante pigeons', M => M.pig, 50],
  ['mange', 'Fin gourmet', 'Manger vingt fois sans payer', M => M.mange, 20],
  ['lieux', 'Taxi, tout droit', 'Découvrir tous les lieux de la carte', M => LIEUX.filter(l => M.vu?.[l.id]).length, LIEUX.length],
  ['pique', 'Langue de vipère', 'Lancer cinquante piques', M => M.piques, 50],
  ['bag', 'Boule de nerfs', 'Se bagarrer cinq fois toutes les deux', M => M.bagarre, 5],
  ['crise', 'J’ai dit non', 'Remplir la colère de Vroom et exploser trois fois', M => M.crise, 3],
  ['mord', 'La main qui nourrit', 'Mordre cinq personnes avec Vroom', M => M.mord, 5],
  ['charme', 'Fatale', 'Charmer dix passants avec Chlibidi', M => M.charme, 10],
  ['terr', 'Cadastre', 'Marquer cinq poteaux dans trois quartiers', M => M.conq, 3],
  ['chausse', 'Pied au sec', 'Marquer une chaussure, avec quelqu’un dedans', M => M.chausse, 1],
  ['motion', 'Motion de censure', 'Faire caca sur la chaussure de Macron, en plein débat (place de la République)', M => M.motion, 1],
  ['glisse', 'Le grand glissement', 'Faire glisser cinq passants', M => M.glisse, 5],
  ['propre', 'Bien élevée', 'Enterrer trois fois son affaire dans l’herbe', M => M.enterre, 3],
  ['boule', 'Haute couture', 'Recracher trois boules de poils', M => M.boule, 3],
  ['comp', 'Presque amies', 'Atteindre le palier « Complices »', M => M.comp, 67],
  ['quetes', 'Service rendu', 'Finir douze quêtes', M => nb(M.done), 12],
];
export function carnet(g) {
  const $ = s => document.querySelector(s), but = $('#bCahier'), cah = $('#cahier'); let t = 3, tb = 0, vu = '';
  const fait = (F, d) => F[d[0]] || (d[3](g.M) || 0) >= d[4];
  /** La prochaine bêtise à finir : celle qui est la plus avancée, sinon la première de la liste. */
  const suivante = () => { const F = g.M.carnet || {}; let b = null, m = -1; DEFIS.forEach((d, i) => { if (fait(F, d) || ['lieux', 'quetes', 'comp', 'motion'].includes(d[0])) return; const k = (d[3](g.M) || 0) / d[4] + (i === 0 ? .001 : 0); if (k > m) { m = k; b = d; } }); return b; };
  const etiquette = () => { const F = g.M.carnet || {}, d = suivante(), k = `${nb(F)}|${d?.[0]}|${d && d[3](g.M)}`; if (k === vu) return; vu = k; but.querySelector('b').textContent = `${nb(F)}/${DEFIS.length}`; but.querySelector('em').textContent = d ? `${d[2]}${d[4] > 1 ? ` : ${Math.min(d[4], d[3](g.M) || 0)}/${d[4]}` : ''}` : 'Tout est fait. Bravo.'; };
  const me = {
    on: false,
    /** Ouvre ou ferme le carnet en grand ; le jeu attend pendant ce temps. */
    montre(o) { me.on = !!o; cah.hidden = !o; if (o) { document.exitPointerLock?.(); g.keys = {}; me.dessine('#cahierL', '#cahierN'); cah.scrollTop = 0; $('#cahierX').focus({ preventScroll: true }); g.snd.pick(); } },
    /** Coche ce qui vient d'être réussi, une ligne à la fois pour laisser lire. */
    update(dt) { if ((tb -= dt) < 0) { tb = .5; etiquette(); } if ((t -= dt) > 0 || g.inCine || g.loading) return; t = 1; const M = g.M, F = M.carnet ||= {}; for (const [k, n, , f, b] of DEFIS) if (!F[k] && (f(M) || 0) >= b) { F[k] = 1; t = 6; but.classList.remove('neuf'); void but.offsetWidth; but.classList.add('neuf'); g.wait(2.6).then(() => g.gain(5, 'Défi réussi : ' + n, `Carnet de bêtises, ${nb(F)} sur ${DEFIS.length} · +5 sardines`)); return; } },
    dessine(l = '#carnetL', h = '#carnetN') { const M = g.M, F = M.carnet || {}, e = $(l), s = suivante(); $(h).textContent = `${nb(F)} sur ${DEFIS.length}`; e.textContent = ''; for (const d of [...DEFIS].sort((a, b) => !!fait(F, a) - !!fait(F, b) || (b === s) - (a === s))) { const [k, n, c0, f, b] = d, v = Math.min(b, f(M) || 0), li = document.createElement('li'), a = document.createElement('b'), c = document.createElement('span'), i = document.createElement('i'); if (F[k] || v >= b) li.className = 'ok'; else if (d === s) li.className = 'la'; a.textContent = n; c.textContent = c0 + (b > 1 && li.className !== 'ok' ? ` ·\u00a0${v}\u00a0/\u00a0${b}` : ''); i.style.setProperty('--k', v / b); li.append(a, c, i); e.append(li); } },
  };
  but.onclick = () => g.press('carnet'); but.onpointerdown = e => e.stopPropagation(); $('#cahierX').onclick = () => me.montre(false); return me;
}
