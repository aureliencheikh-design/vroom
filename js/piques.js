// Les piques : ce que Vroom et Chlibidi se lancent selon ce qu'elles font, l'endroit, l'heure et leur complicité.
// Chaque échange est assemblé (observation ou comparaison, relance, riposte, dernier mot) et rien ne se répète avant longtemps.
const R = Math.random, V = 'VROOM', C = 'CHLIBIDI';
/** Observations : v = Vroom parle de Chlibidi, c = Chlibidi parle de Vroom. */
const OBS = {
  rien: {
    v: ['Tu respires fort.', 'Tu es encore là.', 'Je ne boude pas. C’est ma tête.', 'Arrête de sourire, on va croire qu’on s’amuse.', 'Tes oreilles captent quoi, là ? Radio Pantin ?', 'J’ai fait la liste de tes qualités. J’ai gardé la feuille, elle est comme neuve.', 'Si on nous demande, on ne se connaît pas.', 'Tu prends toute la place sur le trottoir. Lui aussi, il te le dirait.', 'Je pensais à toi. J’ai arrêté.', 'Ne me regarde pas avec ta gentillesse.', 'Chez moi, à cette heure-ci, je dors. Seule.', 'Tu sens la gouttière. Avec une note de pluie.', 'Tu as remué la queue. Tu te crois où ?', 'Aurélien m’a choisie. Toi, tu étais livrée avec Sarah.'],
    c: ['Tu fais la tête, ou c’est ta tête ?', 'Souris un peu. Non, arrête, ça fait peur.', 'Avec tes oreilles repliées, on dirait que tu t’es fermée pour travaux.', 'Je t’ai gardé un compliment. Je l’ai perdu en route.', 'Tu boudes depuis Stalingrad.', 'Respire. Pense à un endroit calme. Sans toi, par exemple.', 'Tu sais que tu peux dire bonjour ? C’est gratuit.', 'On m’avait dit « une scottish fold adorable ». J’attends la livraison.', 'Tu as mangé quelque chose, ou c’est ton caractère ?', 'J’ai croisé un hérisson plus câlin.', 'Un jour tu vas rire, et on n’aura pas de témoin.', 'Tu tires la même tête que le contrôleur de la ligne 7.', 'C’est fou comme tu occupes l’espace. Et le temps.'] },
  course: {
    v: ['Doucement. Rien ne mérite qu’on coure.', 'On te poursuit, ou c’est ta personnalité ?', 'Je ne cours pas. Je laisse la ville venir à moi.', 'Tant d’énergie. Pour si peu d’idées.', 'Va devant. Si ça mord, crie.', 'Du sport, maintenant. Quelle époque.'],
    c: ['Attention, le canapé a pris de la vitesse.', 'Tu cours ? Quelqu’un a ouvert le frigo ?', 'C’est la première fois que je vois tes pattes.', 'Ton ventre arrive cinq secondes après toi. Je vous attends tous les deux.', 'Respire par le nez. Enfin, par ce qu’il en reste.', 'Une championne. De quoi, je ne sais pas encore.'] },
  saut: {
    v: ['Oui, oui, tu sautes. On a compris. Descends.', 'De là-haut, on voit mieux tes défauts.', 'Tu fais ça pour m’humilier. Ça marche moyen.', 'Un ressort. Avec des oreilles.', 'Quand tu auras fini de survoler le débat.', 'Va, vole. Loin.'],
    c: ['Oh ! Elle a décollé !', 'Tout Paris a senti l’atterrissage.', 'Dix sur dix. Le jury est ému. Le jury, c’est moi.', 'Tu as sauté. Note la date.', 'La gravité t’aime beaucoup. C’est réciproque.', 'Fais attention, c’est un monument classé. Toi, pas encore.'] },
  chute: {
    v: ['Les chats retombent sur leurs pattes, il paraît.', 'Joli. Tu l’avais répété ?', 'J’ai tout vu. Je raconterai.', 'Le trottoir n’a rien, rassure-toi.', 'Neuf vies. Plus que six.'],
    c: ['Ça va ? Le trottoir demande.', 'Tu viens de créer une station Vélib.', 'Sept sur l’échelle de Richter.', 'Tu es tombée avec beaucoup de conviction.', 'C’était voulu ? Dis que c’était voulu.'] },
  eau: {
    v: ['Tu nages. Il n’y a donc aucune limite.', 'Ne m’éclabousse pas, je suis en tissu précieux.', 'Une serpillière à grandes oreilles.', 'Reste dedans. L’eau te va bien. Loin.'],
    c: ['Tu flottes ! Ça, je m’y attendais.', 'On dirait une moufle au fond d’une bassine.', 'Tu as rétréci. C’est donc ça, en dessous ?', 'Vroom, dans l’eau. Il faut que je m’assoie.'] },
  mouille: {
    v: ['Tu gouttes.', 'Tu sens le canal. C’est mieux qu’avant.', 'Ne te secoue pas. Ne te sec… Merci.'],
    c: ['Tu as perdu la moitié de ton volume et toute ta dignité.', 'Séchage à plat uniquement, c’est écrit sur l’étiquette.', 'On t’essore, ou tu préfères bouder mouillée ?'] },
  griffe: {
    v: ['Tu griffes comme on dit bonjour.', 'C’était une caresse, ça ? Regarde, je te montre.', 'Mets-y le poignet. Franchement.', 'Trop gentille. Il va t’envoyer une carte.'],
    c: ['Personne ne t’avait rien fait. Quelqu’un existait, c’est tout.', 'Tu pourrais dire « pardon ». C’est un mot. Ça ne mord pas.', 'Encore un mollet innocent.', 'Un jour, quelqu’un va porter plainte contre tes pattes.', 'Tu as essayé le yoga ?', 'Et voilà. On va encore nous faire payer les pansements.'] },
  morsure: {
    v: ['Mordre ? Toi ? Fais voir. Non, arrête, c’est attendrissant.'],
    c: ['C’était une caresse, Vroom. Une CARESSE.', 'Tu mords la main qui te gratte. Au sens propre.', 'Trois secondes de tendresse. Ton record.', 'Tu as des croquettes, tu sais. Tu n’es pas obligée de goûter les gens.'] },
  charme: {
    v: ['Tu te frottes à des mollets inconnus. Devant moi.', 'Des yeux doux. Beurk.', 'Tu ronronnes pour une demi-sardine. Aucune fierté.', 'Vas-y, donne la patte, pendant que tu y es.', 'Moi, on me nourrit parce qu’on a peur. C’est plus sain.'],
    c: ['Tu fais les yeux doux ? Ne bouge pas, je cherche un témoin.'] },
  caresse: {
    v: ['Tu te vends pour une caresse ?', 'Cette main a touché un kebab juste avant. J’ai tout vu.', 'Quand tu auras fini ton spectacle.', 'Encore une ? On n’est pas couchées.', 'Je ne suis pas jalouse. Je suis consternée.'],
    c: ['Tu te laisses toucher ? Il faut appeler quelqu’un ?', 'Compte ses doigts. Avant, après.', 'Profite, ça ne va pas durer. Je te connais.', 'Oh, elle ronronne. Non. Elle prévient.'] },
  casse: {
    v: ['Il y avait du café dedans. Il y en avait.', 'Travail d’amateur. On pousse lentement, en regardant dans les yeux.', 'Pas mal. Il manquait le mépris.'],
    c: ['Tu l’as regardé, et tu as poussé. J’ai vu.', 'La vaisselle ne t’a jamais insultée, tu sais.', 'Un service pour six. Pour cinq. Pour quatre.', 'Tu ranges toujours par terre, toi.'] },
  mange: {
    v: ['Tu mâches fort. Très fort.', 'C’était par terre. Tu l’as mangé quand même. Voilà qui tu es.', 'Et moi, je regarde. Comme d’habitude.', 'Tu en as sur la moustache. Non, je ne dirai pas laquelle.'],
    c: ['Tu manges plus vite que ton ombre. Elle aussi, elle a faim.', 'Et la part de l’autre ? L’autre, c’est moi.', 'Tu as respiré, entre le début et la fin ?', 'Je comprends mieux le canapé. Il s’affaisse d’un côté.', 'Garde de la place pour la rancune.'] },
  police: {
    v: ['La Brigade. C’est toi qu’ils cherchent. Tu as une tête à fourrière.', 'Cours. Je les ralentis en ne faisant rien.', 'Dis que tu ne me connais pas. Je dirai pareil.', 'Un filet. Pour DEUX chats. C’est vexant.'],
    c: ['Tu as griffé la mauvaise personne. Les mauvaises personnes.', 'Cache-toi derrière quelque chose. De large.', 'Ils ont ta photo. Tu fais la tête dessus. C’est comme ça qu’ils t’ont reconnue.', 'Je peux leur parler. Toi, non. Surtout, non.'] },
  seme: {
    v: ['Voilà. J’ai plissé les yeux et ils sont partis.', 'On les a semés. Enfin, moi. Toi, tu faisais du bruit.'],
    c: ['Semés ! Avec toi ! Je n’en reviens pas.', 'Tu vois, quand tu ne boudes pas, on est efficaces.'] },
  prise: {
    v: ['Attrapée. Par un filet à papillons.', 'J’aurais couru dans l’autre sens. Je l’ai fait, d’ailleurs.'],
    c: ['Il a fallu deux agents pour te porter. J’ai compté.', 'Tu as mordu le filet. Le FILET.'] },
  chien: {
    v: ['Un chien. Ça bave, ça obéit. Un peu comme toi avec Sarah.', 'Parle-lui, vous avez le même niveau.', 'Il a remué la queue. Tu lui plais.', 'Ne cours pas. Méprise. C’est plus long, mais ça dure.'],
    c: ['Ne le regarde pas comme ça, il va pleurer.', 'Laisse, je m’en occupe. Toi, tu ferais une guerre.', 'Il veut jouer. JOUER. Tu veux que je t’explique le mot ?', 'Il est plus gros que toi. D’accord, pas beaucoup.'] },
  pigeon: {
    v: ['Un pigeon. On sait comment ça finit, avec toi.', 'Tu en as attrapé combien, depuis ta naissance ? Voilà.', 'La dernière fois que tu as suivi un pigeon, on a fini en camionnette.'],
    c: ['Tu leur as fait peur juste en arrivant. Un don.', 'Ils s’envolent. Même eux, ils ont senti l’ambiance.', 'C’est toi qui m’as suivie dans la camionnette. Je le rappelle. Tous les jours.'] },
  toit: {
    v: ['Le transport en commun. Avec toi. Quelle chute.', 'Tiens-toi bien. Ou pas.'],
    c: ['On voyage sur le toit. Tu fais la même tête qu’en première classe.', 'Le vent dans le poil ! Enfin, dans ce que tu appelles un poil.'] },
  nuit: {
    v: ['La nuit, tous les chats sont gris. Toi, tu l’étais déjà.', 'Il fait nuit. Je te vois moins. Ça s’arrange.', 'À cette heure-ci, j’ai un coussin qui m’attend.'],
    c: ['Il fait nuit et tu luis de mauvaise humeur.', 'Dans le noir, on ne voit que tes yeux. Ils jugent.', 'Tu as peur du noir ? Lui, il a peur de toi.'] },
  chapeau: {
    v: ['Ce truc, sur toi. Il n’y avait plus ta taille, ou ta dignité ?', 'Tu es déguisée en quelqu’un qui a bon goût ?'],
    c: ['Élégante ! De loin, on dirait que tu es contente.', 'Ça te va bien. Ça cache.', 'Avec ça, tu ressembles à un meuble de bonne famille.'] },
  sardine: {
    v: ['Des sardines. Je les garde. J’ai une tête à garder des choses.', 'On partage. Quatre-vingt-dix, dix.'],
    c: ['On partage. Je sais que tu connais le mot, tu l’as déjà craché.', 'Cache-les, elles ont vu ta tête et elles transpirent.'] },
  boulangerie: { v: ['Ça sent le beurre. Pour une fois que l’air fait un effort.'], c: ['Une boulangerie. Ne dis pas « chocolatine », on a assez d’ennemis.', 'Le croissant. Mou, doré, vexé. On dirait toi le dimanche.'] },
  resto: { v: ['Ils mangent dehors en plein courant d’air. Et c’est moi qui ai un problème.', 'Trois étoiles. J’en mets une. Pour la chaise.'], c: ['Tu ferais une très bonne critique. Tu n’aimes rien.', 'Commande pour deux. Je sais que tu ne partageras pas.'] },
  fastfood: { v: ['Un fast-food. Enfin une cuisine qui comprend le poisson carré.', 'Ça sent la frite jusqu’à Pantin. Je ne me plains pas.'], c: ['Tu as les yeux qui brillent. C’est l’amour, ou c’est les nuggets ?', 'On mange, on ne vole pas. Bon. On vole, mais poliment.'] },
  pharmacie: { v: ['Une pharmacie. Demande s’ils ont quelque chose contre toi.'], c: ['La croix verte clignote plus joyeusement que toi.'] },
  coiffeur: { v: ['Un coiffeur. Entre. Prends ton temps.'], c: ['« Coupe et brushing ». Pour toi, il faut un devis.'] },
  banque: { v: ['Une banque. Ils gardent l’argent des autres et font la tête. Je pourrais.'], c: ['Tu devrais y travailler. Tu refuses déjà tout.'] },
  sport: { v: ['Une salle de sport. Ils payent pour courir sur place. Et c’est nous, les animaux.'], c: ['Inscris-toi. Il y a un tapis. Tu aimes les tapis.'] },
  livre: { v: ['Des livres. Ça se griffe très bien.'], c: ['« Le savoir-vivre en dix leçons ». Regarde, il y a ton nom dessus.'] },
  fleur: { v: ['Des fleurs. Tout ce que je peux mordre et regretter.'], c: ['Respire. C’est joli. Tu as le droit de trouver ça joli.'] },
  cinema: { v: ['Un cinéma. Deux heures dans le noir sans t’entendre. Je prends.'], c: ['On va voir quoi ? Une comédie ? Il faudrait t’expliquer.'] },
  velo: { v: ['Quarante Vélib, et pas un qui marche. On dirait nous.'], c: ['Celui-là a la selle à l’envers. Ça veut dire cassé. Comme tes oreilles.'] },
  metro: { v: ['Le métro. Des gens serrés qui se détestent. Je me sens chez moi.'], c: ['Si on le prenait ? Tu ferais fuir la rame, on aurait des places.'] },
  parc: { v: ['De l’herbe. Humide. Merveilleux. Je boude jusqu’à la sortie.'], c: ['Un parc ! Des feuilles ! Des oiseaux ! Et toi.', 'Allez, touche l’herbe. Tout le monde le dit, ça fait du bien.'] },
  canal: { v: ['Le canal. Une grande gamelle où personne ne lave rien.'], c: ['Recule du bord. Je ne plonge pas pour toi. Enfin, si. Mais je râlerai.'] },
  tp: { v: ['Tu as cliqué où, encore ?', 'J’ai laissé mon estomac à l’autre bout de Paris.'], c: ['Hop ! Tu as vu ? On va plus vite que ta bonne humeur.', 'Nouveau quartier, même tête.'] },
  pipi: {
    v: ['Toute la rue sait maintenant que tu bois trop.', 'Derrière un poteau. Quelle pudeur. On t’a vue de Montreuil.', 'Tu marques ? C’est mignon. J’étais passée avant.', 'C’est ça, ton territoire ? Un horodateur ?'],
    c: ['Encore un poteau ? Tu as une carte de fidélité ?', 'Tu fais ça en me regardant. C’est très gênant.', 'Un arrondissement entier qui sent la rancune.', 'La reine a signé. Rangez le décret.', 'Tu sais qu’on peut aussi dire bonjour ?'] },
  caca: {
    v: ['C’est TOI qui as fait ça ? Avec ces petites pattes ?', 'Et ça se dit « bien élevée ».', 'J’ai vu des œuvres d’art moins sincères.', 'Ne me regarde pas. Je n’ai rien senti. Si.'],
    c: ['Au milieu du trottoir. Tu as mesuré ?', 'Il y a des gens qui habitent ici, tu sais.', 'C’est exactement ton caractère, mais en plus petit.', 'Et maintenant, tu cours ? Comme si de rien n’était ?', 'Le pire, c’est que tu as l’air soulagée. Pour la première fois.'] },
  boule: {
    v: ['Tu viens de recracher ma cousine ?', 'Range ça. Ou épouse-le.', 'Voilà ce qui arrive quand on lèche n’importe qui.'],
    c: ['À tes souhaits ? On dit quoi, dans ces cas-là ?', 'Félicitations, c’est un garçon.', 'Elle est plus aimable que toi. Gardons-la.', 'Tu avais ÇA en toi ? Ça explique l’humeur.'] },
  grille: {
    v: ['Je suis passée. En force. La grille s’en souviendra.', 'Ce n’est pas moi qui suis large. C’est la fonte qui est étroite.', 'Des barreaux. Pour QUI, au juste ?', 'Recule. Je prends de l’élan.'],
    c: ['Rentre le ventre. Encore. Encore. Voilà.', 'Les moustaches passent, donc tout passe. En théorie.', 'Moi je glisse, toi tu négocies.', 'Tu as laissé des poils sur chaque barreau. Un par un.'] },
  mcdo: {
    v: ['On dit « McDo ». Ceux qui disent « Macdo » finissent dehors.', 'La borne ne me reconnaît pas. Moi non plus.', 'Je commande un pavé. Entier. Sans salade, sans amis.', 'La machine à glaces est en panne. Elle est née en panne.'],
    c: ['On partage des frites ? … D’accord. JE partage des frites.', 'Un menu enfant, pour le jouet. Le jouet, c’est toi.', 'Il est onze heures une. C’est fini, le petit déjeuner. Comme ta bonne humeur.', 'Sur place ou à emporter ? À emporter très loin de toi.'] },
  kfc: {
    v: ['Un seau entier. Enfin un humain qui a compris les proportions.', 'Onze épices et aucune excuse. Je respecte.', 'Le poulet est à l’intérieur. Nous sommes à l’extérieur. C’est provisoire.'],
    c: ['Tu crois qu’ils ont besoin d’une goûteuse ?', 'Ça sent si bon que je pourrais presque te supporter.', 'Un seau pour deux ? Non ? Un seau chacune, alors.'] },
  picard: {
    v: ['Un magasin plus froid que moi. Impossible.', 'Des congélateurs sur vingt mètres. J’envisage le bail.', 'Voilà. L’ambiance chez moi.'],
    c: ['Regarde, ta température idéale : moins dix-huit.', 'C’est ton cœur, mais avec des promotions.', 'Le poisson est carré. Vroom. Le poisson est CARRÉ.'] },
  poste: {
    v: ['Un avis de passage. J’étais là. J’étais LÀ.', 'Le colis est chez le voisin. Le voisin est chez le voisin.', 'Fermé entre midi et la semaine prochaine.'],
    c: ['On pourrait t’envoyer en recommandé.', 'Prends un ticket. Voilà, le 412. Ils en sont au 9.', 'Je t’aurais bien timbrée, mais tu l’es déjà.'] },
  supermarche: {
    v: ['« Caisse automatique : article inattendu. » C’est moi, l’article.', 'Le rayon chat fait trois mètres. Le rayon chien, six. J’ai porté plainte.', 'Pas de carte de fidélité. Je ne suis fidèle à personne.'],
    c: ['Tu as pris un sac ? Tu ne prends JAMAIS un sac.', 'On vient pour des croquettes, on ressort avec une plante. Classique.', 'Deux achetées, une offerte. Je garde les deux, je t’offre.'] },
  parfum: {
    v: ['On y entre chat, on en ressort bouquet.', 'Ils appellent ça « notes de tête ». Moi, une agression.'],
    c: ['Tu devrais essayer. Vraiment. Je dis ça pour nous tous.', 'Un petit pschitt et tu sentirais presque la gentillesse.'] },
  meubles: {
    v: ['Un seul tournevis et le divorce est inclus.', 'On vient pour une vis. On ressort avec une véranda.'],
    c: ['Tu as griffé le canapé d’exposition. On y est depuis dix secondes.', 'Aurélien a la même perceuse. Neuve. Elle le restera.'] },
  muscu: {
    v: ['Ils paient pour courir sans être poursuivis. J’ai besoin de m’asseoir.', 'J’ai soulevé une paupière ce matin. Séance faite.'],
    c: ['Abonnement en janvier, remords en février.', 'Il y a un cours pour toi : « respirer sans juger ». Débutants.'] },
  cafeusa: {
    v: ['Ils ont écrit « Vroum » sur le gobelet. On ne s’en remettra pas.', 'Six euros de mousse. Je produis la même en mangeant de l’herbe.'],
    c: ['Un latte citrouille pour moi, un verre d’amertume pour madame.', 'Ils demandent le prénom. Invente. Le tien fait peur.'] },
  glisse: {
    v: ['Dix sur dix. Belle amplitude. La réception, c’est non.', 'Je n’ai jamais autant aimé les humains.', 'Voilà. Ça, c’est du cinéma.', 'Il est tombé. Je vais mieux.'],
    c: ['Oh non ! Oh, pardon ! … C’était quand même très drôle.', 'Tu as SOURI. Je l’ai vu ! Tu as souri !', 'On devrait l’aider. Après. Quand j’aurai fini de rire.', 'Il a volé. Un vrai petit pigeon.'] },
  attente: {
    v: ['J’attends. Je note l’heure. Je n’ai pas de montre, mais je note.', 'Il y a quelqu’un ? Ou on est en grève ?', 'On bouge, ou on devient une statue ? La place est prise, à la République.', 'Je pourrais dormir. Je POURRAIS. Si tu arrêtais d’exister bruyamment.'],
    c: ['On joue à un, deux, trois, soleil ? Tu es très forte.', 'Tu bouges encore ? Cligne une fois pour oui.', 'Si on attend assez longtemps, on aura un socle et une plaque.', 'Je m’ennuie. Raconte-moi quelque chose. Non, pas une plainte.'] },
};
/** Verbes pour les comparaisons : tu…, il… */
const VERBE = { course: ['cours', 'court'], saut: ['sautes', 'saute'], chute: ['tombes', 'tombe'], eau: ['nages', 'nage'], griffe: ['griffes', 'griffe'], mange: ['manges', 'mange'], rien: ['marches', 'marche'], attente: ['attends', 'attend'], chien: ['négocies', 'négocie'], police: ['te caches', 'se cache'], charme: ['ronronnes', 'ronronne'] };
const COMME = ['une armoire normande', 'un caddie de Franprix', 'une trottinette sans batterie', 'une imprimante en panne', 'un sac de croquettes percé', 'un parapluie retourné', 'un tiroir mal fermé', 'une raclette sans fromage', 'un ascenseur en panne', 'un colis marqué « fragile »', 'un rideau de douche', 'une valise à trois roues', 'un lundi matin', 'un Vélib du dimanche soir', 'une chaise de jardin', 'un pigeon en réunion', 'un touriste qui cherche le Louvre', 'un stagiaire le premier jour', 'une plante de bureau', 'un canapé dans un escalier', 'une notice suédoise', 'un croissant de la veille', 'une porte de saloon', 'un GPS sans réseau', 'un oncle au mariage', 'un sapin en février', 'une chaussette seule', 'un wagon de la ligne 13'];
const QUI = ['Un géranium', 'Même Corbac', 'Un nain de jardin', 'Mon ombre', 'Une moufle', 'Même Brutus', 'Un Parisien en retard', 'Un kebab froid', 'Le canapé', 'Une péniche', 'Ta gamelle', 'Un radiateur', 'La statue de la République', 'Un passage piéton', 'Une baguette sous un bras', 'Un pot de fleurs', 'Un horodateur'];
const NOM = ['coussin', 'paillasson', 'chou-fleur', 'plumeau', 'cactus', 'tabouret', 'pigeon', 'bibelot', 'pouf', 'brocoli', 'navet', 'courant d’air', 'cornichon', 'balai-brosse', 'abat-jour', 'moulin à paroles', 'gratin', 'parapluie'];
const ADJ = ['à moustaches', 'mal rangé', 'de brocante', 'en solde', 'de salle d’attente', 'livré sans notice', 'périmé', 'à piles', 'du dimanche', 'de seconde main', 'hors sol', 'sans gluten', 'en rodage', 'de catégorie B', 'à crédit', 'non remboursé'];
/** Relances, selon qui parle et où en est la complicité (0 guerre froide, 1 trêve, 2 complices). */
const RELANCE = {
  v: [['Je note.', 'Ça ira dans ton dossier.', 'Et on s’étonne que je boude.', 'Voilà. C’est dit.', 'Ne réponds pas. C’était rhétorique.', 'Recule.', 'Je dis ça, je ne dis rien. Si. Je dis.'], ['Enfin. Je dis ça.', 'Mais continue, ça m’occupe.', 'Je ne juge pas. Si.', 'C’est presque un compliment. Presque.', 'Ne le répète pas.'], ['Mais bon. Reste.', 'C’est affectueux. À ma façon.', 'Si quelqu’un d’autre te le dit, je le mords.', 'J’ai failli sourire. Oublie.', 'Tu m’aurais manqué. Un peu. Dix minutes.']],
  c: [['Je dis ça gentiment.', 'Sans rancune. Enfin, un peu.', 'C’est pour toi que je le dis.', 'Il fallait que ça sorte.', 'Pardon. Non, en fait.'], ['Mais je t’écoute, hein.', 'Tu vois, je reste polie.', 'Allez, avance, grognon.', 'On progresse, toi et moi.'], ['Et je ne changerais rien.', 'Viens là, ronchonne.', 'Je t’aime bien quand tu râles. Donc tout le temps.', 'Tu es ma râleuse préférée. Tu es la seule, mais quand même.']] };
const RIPOSTE = {
  v: [['Mords-toi la queue.', 'Je vais compter jusqu’à trois. Deux. Voilà.', 'Approche, pour voir.', 'Je t’ai entendue. Je préférais avant.', 'Pff.', 'Mes griffes ont une réponse.', 'Tu parles trop. Le sais-tu ? Tu parles trop.', 'Un mot de plus et je te range derrière le radiateur.', 'Chez moi, les gouttières, c’est dehors.', 'C’est ça. Et ta sœur, elle bat le beurre ?', 'Je boude. À partir de maintenant. Voilà, c’est commencé.', 'Je ne réponds pas aux oreilles.', 'Ça ne m’atteint pas. J’ai le poil dense.'], ['Très drôle. Je ris à l’intérieur. Très loin à l’intérieur.', 'C’est noté, Grandes-Oreilles.', 'Tu as répété devant un miroir ?', 'Je te laisse dire. Je suis au-dessus. Pas physiquement.', 'Mmh. Sept sur dix.', 'Ça, c’est petit. Comme mes pattes, oui, merci.', 'J’ai connu mieux. J’ai connu pire. C’était toi aussi.', 'Attends que je trouve une réponse. … Plus tard.'], ['Tu as de la chance que je t’aime b… Que je te supporte.', 'Continue. Ça me tient chaud.', 'D’accord. Celle-là était bonne. Ne t’habitue pas.', 'Tu me fatigues. Ne pars pas.', 'Si tu le répètes à Aurélien, je nie.', 'Sois drôle, et marche à côté de moi. Il y a du vent.']],
  c: [['Aïe. Heureusement que je suis bien élevée.', 'Tu as fini ? Bois un coup.', 'C’est l’heure de ta sieste, je crois.', 'Je t’entends très bien. J’ai des oreilles, moi.', 'Garde ta salive, il fait sec.', 'Tu veux un câlin, ou un exorciste ?', 'Sarah dit que tu as bon fond. Elle n’a pas précisé la profondeur.', 'Oh, une phrase entière. Tu dois être fatiguée.', 'Je pardonne. Mais je me souviens.', 'Quelqu’un a mal dormi. Seize heures seulement ?'], ['Touchée. Bon, à moi, après.', 'Tu t’améliores !', 'C’est méchant, mais bien écrit.', 'Mais oui, mais oui.', 'Avoue, tu l’avais préparée.', 'Dis-le avec un sourire. Même un petit. Même faux.', 'Je le prends comme un « bonjour ».', 'Tu râles, donc tu vas bien.'], ['Moi aussi, je t’aime bien.', 'Tu vois, on rigole !', 'Tu as dit ça avec presque de la douceur. Ça va ?', 'Je garde celle-là. Je la raconterai à Sarah.', 'Viens, on se dispute en marchant.', 'Personne ne m’insulte aussi bien que toi.']] };
const DERNIER = { v: ['Bref.', 'Et j’ai le dernier mot. Voilà. C’était lui.', 'On en reste là.', 'Circulez.', 'Fin de la discussion.', 'Passe devant, que je te surveille.'], c: ['Allez, on avance.', 'Je t’attends, hein.', 'Bisou.', 'Tu gagnes. Comme d’habitude.', 'On fait la paix ? Non ? D’accord.', 'Un partout.'] };
/** Petits sketchs entiers, avec ce qui traîne sur internet depuis des années. t : complicité minimale. */
export const SKETCH = [
  { l: [[V, 'Quoi ?'], [C, 'Feur.'], [V, 'Je te hais.']] }, { l: [[V, 'Pourquoi ?'], [C, 'Pour feur.'], [V, 'Ça ne marche même pas.']] },
  { l: [[C, 'Quoicoubeh.'], [V, 'On est en 2026.'], [C, 'Quoicoubeh quand même.']] }, { l: [[C, 'Apagnan ?'], [V, 'Apa… Non. NON. J’ai failli.']] },
  { l: [[C, 'C’est pas faux.'], [V, 'C’est quel mot que tu n’as pas compris ?'], [C, '« Tendresse ». Tu l’as mal prononcé.']] },
  { l: [[V, 'Le gras, c’est la vie.'], [C, 'Tu parles de toi ?'], [V, 'Je parle en général. De moi en général.']] },
  { l: [[C, 'Six-sept.'], [V, 'Six-sept quoi ?'], [C, 'Personne ne sait. C’est ça qui est beau.']] },
  { l: [[V, 'Mon cortisol est très haut.'], [C, 'Tu dors dix-huit heures par jour.'], [V, 'Et si on me réveille, il monte.']] },
  { l: [[V, 'Je fais du canapé-maxxing.'], [C, 'Tu fais une sieste.'], [V, 'Une sieste optimisée.']] },
  { l: [[C, 'Tu es delulu.'], [V, 'Je suis scottish.']] }, { l: [[V, 'C’est mon ère de méchante.'], [C, 'Elle a commencé quand ?'], [V, 'À la naissance.']] },
  { l: [[C, 'Bebew, ou pas bebew ?'], [V, 'Pas bebew. Rien n’est bebew.'], [C, 'Moi, un peu.'], [V, '… Un peu.']], t: 1 },
  { l: [[C, 'Souris si tu veux qu’on rentre.'], [V, '…'], [C, 'Bon. On va finir la soirée ici.']] },
  { l: [[V, 'J’ai un gros glaçon sur la tête.'], [C, 'C’est un pigeon qui t’a visée.'], [V, 'Alors, bientôt, j’aurai un gros pigeon sous la patte.']] },
  { l: [[C, 'Oups, la boulette.'], [V, 'Où ça, une boulette ?']] }, { l: [[C, 'Wesh, pelo !'], [V, 'On est à Paris. Et on ne parle pas la bouche pleine.']] },
  { l: [[V, 'Ah !'], [C, 'Quoi, « Ah ! » ?'], [V, 'Rien. Ça installe un silence. Comme à la télé.']] },
  { l: [[C, 'Tu bluffes, Martoni.'], [V, 'Je m’appelle Vroom.'], [C, 'Laisse. C’est une référence.']] },
  { l: [[V, 'J’aime me beurrer la biscotte.'], [C, 'Tu n’as même pas de biscotte.'], [V, 'C’est bien le drame.']] },
  { l: [[C, 'On vit une époque formidable.'], [V, 'Tu dis ça parce que tu as trouvé une frite.'], [C, 'DEUX frites.']] },
  { l: [[V, 'Bref. J’ai perdu l’appartement.'], [C, 'Bref. J’ai suivi un pigeon.'], [V, 'Bref. On est à pied.']] },
  { l: [[C, 'Je suis le personnage principal.'], [V, 'Pardon ?'], [C, 'Dans ma tête. Il y a une musique et du vent.'], [V, 'C’est le métro.']] },
  { l: [[V, 'Red flag.'], [C, 'Quoi ?'], [V, 'Toi. L’ensemble.']] }, { l: [[C, 'Green flag : elle ne m’a pas mordue depuis dix minutes.'], [V, 'Neuf.']] },
  { l: [[C, 'Skibidi.'], [V, 'À tes souhaits.']] }, { l: [[V, 'Sigma.'], [C, 'Tu ne sais pas ce que ça veut dire.'], [V, 'Toi non plus. Personne. C’est grec.']] },
  { l: [[C, 'Tu as vu le chat qui tourne en rond sur internet ?'], [V, 'Oui.'], [C, 'Il a fait des millions de vues.'], [V, 'Moi, je tourne en rond depuis des années. Gratuitement.']] },
  { l: [[V, 'Il paraît qu’il y a un chat rond, sur internet. Tout rond. Très célèbre.'], [C, 'Maxwell ?'], [V, 'Il m’a tout pris.']] },
  { l: [[C, 'Et le chat arc-en-ciel, avec la tartelette ?'], [V, 'Une époque plus simple.'], [C, 'Tu avais quel âge ?'], [V, 'J’étais déjà fatiguée.']] },
  { l: [[C, 'Une queue de cent mètres pour un matcha.'], [V, 'C’est de l’herbe tiède.'], [C, 'Il y en a un qui lit. Debout. Pour qu’on le voie.'], [V, 'Le livre est à l’envers.']] },
  { l: [[V, 'Ils font la queue pour du chocolat de Dubaï.'], [C, 'On habite à Paris.'], [V, 'Ils font la queue pour ne pas être ici.']] },
  { l: [[C, 'Tu es une vraie Labubu.'], [V, 'C’est quoi ?'], [C, 'Une petite chose poilue, avec des dents, que tout le monde s’arrache.'], [V, '… Je garde.']] },
  { l: [[V, 'Je suis en burn-out.'], [C, 'De quoi ?'], [V, 'De toi.']] }, { l: [[C, 'Tu veux qu’on parle de tes émotions ?'], [V, 'J’en ai une. Tu es en train de la voir.']] },
  { l: [[V, 'Rendez les bijoux de la couronne !'], [C, 'On n’a rien pris, nous.'], [V, 'Je m’entraîne.']] },
  { l: [[C, 'On va dire qu’on est des influenceuses.'], [V, 'J’influence déjà. Les gens s’en vont.']] },
  { l: [[C, 'Mets un pouce bleu et abonne-toi.'], [V, 'Je mets une griffe rouge et je pars.']] },
  { l: [[V, 'Non mais allô.'], [C, 'Quoi ?'], [V, 'Tu es un chat, et tu n’as pas de rancune ?']] },
  { l: [[C, 'Ça va aller.'], [V, 'Tu dis ça depuis ce matin.'], [C, 'Et on est toujours là.'], [V, 'C’est bien ce que je reproche.']] },
  { l: [[C, 'Tu ferais quoi, avec un million de sardines ?'], [V, 'Je les compterais.'], [C, 'Et après ?'], [V, 'Je les recompterais. Devant toi.']] },
  { l: [[V, 'Tu crois qu’ils nous cherchent ?'], [C, 'Bien sûr.'], [V, 'Toutes les deux ?'], [C, 'Toutes les deux.'], [V, 'Bon.']], t: 1 },
  { l: [[C, 'Je peux marcher contre toi ? J’ai froid.'], [V, 'Non.'], [C, '…'], [V, 'Du côté gauche. Et tu ne parles pas.']], t: 2 },
  { l: [[V, 'Si on rentre, tu auras le coin droit du canapé.'], [C, 'C’est vrai ?'], [V, 'Le petit coin droit.'], [C, 'Je prends.']], t: 2 },
  { l: [[C, 'On fait une bonne équipe.'], [V, 'On fait une équipe.'], [C, 'Bonne ?'], [V, 'Ne pousse pas.']], t: 1 },
  { l: [[V, 'Tu m’as regardée.'], [C, 'J’ai le droit.'], [V, 'Je n’ai pas dit le contraire.']], t: 2 },
];
const vus = [], frais = s => !vus.includes(s), garde = s => { vus.push(s); if (vus.length > 260) vus.splice(0, 40); return s; };
/** Tant qu'une phrase n'est pas enregistrée, on préfère celles qui le sont : OUIE.f(v ou c, phrase). */
export const OUIE = { f: null }; const enr = w => t => !OUIE.f || OUIE.f(w, t), dits = (l, w) => { const f = l.filter(enr(w)); return f.length ? f : l; };
const tire = l => { if (!l?.length) return null; const f = l.filter(frais); return garde(f.length ? f[f.length * R() | 0] : l[l.length * R() | 0]); };
/** Les comparaisons : une liste arrêtée par chatte, pour que chacune soit vraiment dite par sa voix. */
export const COMPARE = (() => {
  let g = 97; const r = n => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648 * n | 0, o = { v: {}, c: {} };
  for (const w of ['v', 'c']) { const vu = new Set(), neuf = f => { let s; do s = f(); while (vu.has(s)); vu.add(s); return s; }; for (const k in VERBE) { const v = VERBE[k], n = k === 'rien' ? 16 : 5; o[w][k] = Array.from({ length: n }, (_, i) => neuf(() => i % 5 < 2 ? `Tu ${v[0]} comme ${COMME[r(COMME.length)]}.` : i % 5 < 4 ? `${QUI[r(QUI.length)]} ${v[1]} mieux que toi.` : w === 'v' ? `Espèce de ${NOM[r(NOM.length)]} ${ADJ[r(ADJ.length)]}.` : `Mon petit ${NOM[r(NOM.length)]} ${ADJ[r(ADJ.length)]}.`)); } }
  return o;
})();
function compare(k, w) { const L = dits(COMPARE[w][VERBE[k] ? k : 'rien'], w), f = L.filter(frais); return garde(f.length ? f[f.length * R() | 0] : L[L.length * R() | 0]); }
/** Un échange complet. qui : celle qui lance ; k : ce qui vient de se passer ; t : complicité 0, 1 ou 2. */
export function pique(qui, k, t) {
  if ((k === 'rien' || k === 'attente') && R() < .5) { const l = SKETCH.filter(s => (s.t || 0) <= t && s.l[0][0] === qui && frais(s.l[0][1] + s.l[1][1]) && s.l.every(x => enr(x[0] === V ? 'v' : 'c')(x[1]))); if (l.length) { const s = l[l.length * R() | 0]; garde(s.l[0][1] + s.l[1][1]); return s.l.map(x => [...x]); } }
  const a = qui === V ? 'v' : 'c', b = a === 'v' ? 'c' : 'v', o = a === 'v' ? C : V, O = OBS[k] || OBS.rien, fr = O[a]?.filter(enr(a)).filter(frais) || []; let s = fr.length && (R() < .62 || !VERBE[k]) ? tire(fr) : compare(k, a); if (R() < .3) s += '|' + tire(dits(RELANCE[a][t], a));
  const l = [[qui, s]]; if (R() < .8) l.push([o, R() < .22 ? compare('rien', b) : tire(dits(RIPOSTE[b][t], b))]); if (l.length > 1 && R() < .28) l.push([qui, tire(dits(DERNIER[a], a))]); return l;
}
export const CONTEXTES = Object.keys(OBS);
/** Tout ce qui peut sortir d'ici, pour l'enregistrement des voix : [v ou c, phrase]. */
export function tout() { const o = []; for (const w of ['v', 'c']) { for (const k in OBS) for (const t of OBS[k][w] || []) o.push([w, t]); for (const T of [RELANCE, RIPOSTE]) for (const l of T[w]) for (const t of l) o.push([w, t]); for (const t of DERNIER[w]) o.push([w, t]); for (const k in COMPARE[w]) for (const t of COMPARE[w][k]) o.push([w, t]); } return o; }
