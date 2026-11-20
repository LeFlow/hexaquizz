import { GAME, LIMITS } from '../config';

/**
 * Tous les textes de l'interface. Ne jamais écrire de texte en dur dans les composants.
 * Les textes variables sont des fonctions. Le mot « jeton » est remplacé par le vocabulaire
 * du thème (« gemme »…) : on le reçoit en paramètre (`tok` = singulier, `toks` = pluriel).
 */
export const t = {
  common: {
    back: 'Retour',
    next: 'Suivant',
    cancel: 'Annuler',
    comingSoon: 'Bientôt disponible',
  },

  home: {
    title: GAME.name,
    tagline: GAME.tagline,
    menu: 'Menu principal',
    newGame: 'Nouvelle partie',
    newGameHint: 'Chacun pour soi, de 2 à 6 joueurs',
    coopGame: 'Partie coopérative',
    coopGameHint: "Toute l'équipe contre l'adversaire, de 1 à 6 joueurs",
    resume: 'Reprendre la partie',
    resumeInfo: (players: string, theme: string, date: string) =>
      `${players} · ${theme} · sauvegardée le ${date}`,
    resumeTeam: (enemy: string, players: string) => `Équipe contre ${enemy} : ${players}`,
    newGameWarning: 'Une nouvelle partie remplacera la partie sauvegardée.',
    rules: 'Règles du jeu',
    version: `Version ${GAME.version}`,
  },

  rules: {
    title: 'Règles du jeu',
    intro: `Dans ${GAME.name}, de ${LIMITS.minPlayers} à ${LIMITS.maxPlayers} joueurs partagent le même écran et tentent de réunir les 6 jetons, un par catégorie.`,
    steps: [
      'À ton tour, lance le dé : il désigne une catégorie.',
      'Réponds à une question de cette catégorie.',
      'Bonne réponse : tu gagnes le jeton de la catégorie et tu rejoues (3 questions maximum par tour).',
      'Catégorie déjà gagnée ? Question bonus : une bonne réponse te laisse choisir la catégorie suivante.',
      'Mauvaise réponse : la main passe au joueur suivant.',
      'Le premier à réunir tous ses jetons gagne la partie.',
    ],
    openQuestions:
      'Questions sans choix (ouvertes, énigmes, rébus, avis à chaud) : répondez à voix haute, révélez la réponse, puis l’animateur valide ou non.',
    competitiveTitle: 'Mode compétitif',
    coopTitle: 'Mode coopératif',
    coopIntro:
      'De 1 à 6 joueurs font équipe contre l’adversaire du thème, qui avance sur sa piste à chaque erreur.',
    coopSteps: [
      'L’équipe choisit une catégorie encore à gagner (ou laisse le dé décider).',
      'Tout le monde discute, puis le porte-parole du tour donne la réponse finale. Le rôle tourne à chaque question.',
      'Bonne réponse : l’équipe gagne le jeton de la catégorie.',
      'Mauvaise réponse ou temps écoulé : l’adversaire avance d’une étape.',
      'L’équipe gagne si elle réunit les 6 jetons avant que l’adversaire n’atteigne le bout de sa piste.',
    ],
  },

  themes: {
    title: 'Choisis un ou plusieurs thèmes',
    hint: 'Coche plusieurs thèmes pour les mélanger dans la même partie.',
    mixInfo: (n: number) => `Mélange de ${n} thèmes : les questions alternent entre eux.`,
    pickOne: 'Choisis au moins un thème.',
    questions: (n: number) => `${n} questions`,
    continue: 'Continuer',
    none: 'Aucun thème disponible.',
  },

  setup: {
    title: 'Réglages de la partie',
    playersTitle: 'Joueurs',
    playerName: (n: number) => `Nom du joueur ${n}`,
    defaultName: (n: number) => `Joueur ${n}`,
    color: 'Couleur',
    removePlayer: (name: string) => `Retirer ${name}`,
    addPlayer: 'Ajouter un joueur',
    optionsTitle: 'Options',
    difficulty: 'Difficulté',
    tokensToWin: (toks: string) => `Nombre de ${toks} pour gagner`,
    answersPerToken: (tok: string) => `Bonnes réponses par ${tok}`,
    timer: 'Chrono par question',
    timerOff: 'Désactivé',
    seconds: (n: number) => `${n} secondes`,
    maxPerTurn: 'Questions d’affilée au maximum',
    start: 'Lancer la partie',
    history: (seen: number, total: number) =>
      seen === 0
        ? `${total} questions disponibles, toutes inédites.`
        : `${seen} question(s) sur ${total} déjà vue(s) lors de parties précédentes : elles ne reviendront qu’une fois les inédites épuisées.`,
    forgetHistory: 'Oublier les questions déjà vues',
  },

  difficulty: {
    1: 'Facile',
    2: 'Moyen',
    3: 'Difficile',
  } as Record<number, string>,

  playerColors: {
    '#FF6B6B': 'Corail',
    '#22D3EE': 'Cyan',
    '#A3E635': 'Citron vert',
    '#F472B6': 'Rose',
    '#FBBF24': 'Ambre',
    '#A78BFA': 'Lavande',
  } as Record<string, string>,

  questionTypes: {
    qcm: 'QCM',
    'vrai-faux': 'Vrai ou faux',
    emoji: 'Énigme emoji',
    rebus: 'Rébus',
    resume: 'Avis à chaud',
    ouverte: 'Question ouverte',
  } as Record<string, string>,

  turnIntro: {
    pass: (name: string) => `Passe l’écran à ${name}.`,
    go: 'C’est parti !',
    progress: (n: number, total: number, toks: string) => `${n} ${toks} sur ${total}`,
  },

  die: {
    label: 'Dé des catégories',
    rolling: 'Le dé roule…',
    landed: (cat: string) => `Catégorie : ${cat}`,
    showQuestion: 'Voir la question',
  },

  themeBar: {
    label: 'Thème en cours',
  },

  legend: {
    title: (toks: string) => `Les 6 ${toks}`,
    intro: (toks: string) =>
      `Chaque type de questions rapporte l'une des ${toks}. Le dé choisit la catégorie de la question.`,
    show: (toks: string) => `Les ${toks}`,
    hide: 'Masquer',
  },

  game: {
    quit: 'Quitter',
    quitConfirm: 'Revenir à l’accueil ? La partie reste sauvegardée.',
    quitYes: 'Oui, revenir à l’accueil',
    scoreboard: 'Scores',
    turnOf: (name: string) => `Au tour ${de(name)}`,
    yourTurn: 'à toi',
    tokensCount: (n: number, total: number, toks: string) => `${n} / ${total} ${toks}`,
    playerSummary: (name: string, n: number, total: number, toks: string, cats: string) =>
      `${name} : ${n} ${toks} sur ${total}${cats ? ` (${cats})` : ''}`,
    progress: (n: number, total: number) => `${n}/${total}`,
    roll: 'Lancer le dé',
    rollTitle: 'À toi de lancer le dé !',
    rollHint: 'Le dé choisit la catégorie de ta question.',
    chooseTitle: 'Choisis la catégorie',
    chooseHint: (v: TokenWord) =>
      `Question bonus réussie ! Choisis la catégorie de ta prochaine question. Les catégories marquées « à gagner » te rapportent ${un(v)}.`,
    toWin: 'à gagner',
    owned: 'déjà gagnée',
    questionNumber: (n: number, max: number) => `Question ${n} sur ${max} max ce tour`,
  },

  question: {
    bonus: 'Question bonus',
    themeTag: (name: string) => `Thème : ${name}`,
    bonusHint: (v: TokenWord) =>
      `Tu as déjà ${ce(v)} : une bonne réponse te laisse choisir la suite.`,
    difficulty: (label: string) => `Difficulté : ${label}`,
    fallback: 'Plus de question à la difficulté choisie : difficulté voisine.',
    choicesLabel: 'Choix de réponse',
    true: 'Vrai',
    false: 'Faux',
    showHint: 'Afficher l’indice',
    hint: (h: string) => `Indice : ${h}`,
    reveal: 'Révéler la réponse',
    revealHint: 'Réponds à voix haute, puis révèle la réponse.',
    rebusRule:
      'Rébus : prononce chaque image à voix haute, les sons mis bout à bout donnent la réponse.',
    answerIs: 'Réponse',
    alsoAccepted: (list: string) => `Aussi accepté : ${list}`,
    judgeTitle: 'La réponse donnée était-elle bonne ?',
    judgeYes: 'Bonne réponse',
    judgeNo: 'Mauvaise réponse',
    timeLeft: (s: number) => `${s} s`,
    timerLabel: 'Temps restant',
  },

  result: {
    correct: 'Bonne réponse !',
    wrong: 'Mauvaise réponse…',
    timeout: 'Temps écoulé !',
    yourAnswer: (a: string) => `Ta réponse : ${a}`,
    answerWas: (a: string) => `La bonne réponse : ${a}`,
    tokenWon: (name: string, v: TokenWord, cat: string) => `${name} gagne ${le(v)} « ${cat} » !`,
    progress: (n: number, total: number, cat: string, v: TokenWord) =>
      `Encore ${total - n} bonne(s) réponse(s) en « ${cat} » pour gagner ${ce(v)}.`,
    bonusWon: 'Question bonus réussie : tu choisis la prochaine catégorie.',
    continue: {
      victory: 'Voir la victoire',
      exhausted: 'Voir le classement',
      replay: 'Rejouer',
      choose: 'Choisir la catégorie',
      'next-player': (name: string) => `Au tour ${de(name)}`,
    },
  },

  end: {
    victoryTitle: (name: string) => `${name} a gagné !`,
    exhaustedTitle: 'Plus de questions disponibles',
    exhaustedText: 'La partie s’arrête faute de questions. Voici le classement.',
    rankingTitle: 'Classement',
    rankLine: (rank: number) => (rank === 1 ? '1er' : `${rank}e`),
    stats: (correct: number, asked: number) => `${correct} bonne(s) réponse(s) sur ${asked}`,
    playAgain: 'Rejouer avec les mêmes joueurs',
    home: 'Accueil',
  },

  errors: {
    unexpected: 'Une erreur inattendue est survenue.',
  },

  mode: {
    title: 'Mode de jeu',
    competitive: 'Compétitif',
    competitiveDesc: 'Chacun pour soi : le premier qui réunit ses jetons gagne.',
    coop: 'Coopératif',
    coopDesc: (enemy: string) =>
      `Toute l'équipe contre ${enemy} : validez toutes les catégories avant qu'il n'atteigne son but.`,
  },

  coop: {
    optionsTitle: (enemy: string) => `Réglages contre ${enemy}`,
    level: "Niveau de l'adversaire",
    levels: {
      facile: 'Facile',
      normal: 'Normal',
      difficile: 'Difficile',
      perso: 'Personnalisé',
    } as Record<string, string>,
    levelHint: (steps: number) => `Piste de ${steps} étapes : ${steps - 1} erreur(s) permise(s).`,
    trackLength: 'Longueur de la piste',
    steps: (n: number) => `${n} étapes`,
    pick: 'Choix de la catégorie',
    pickChoice: "L'équipe choisit",
    pickRandom: 'Tirage au hasard',
    answersPerToken: (tok: string) => `Bonnes réponses par ${tok}`,
    teamTitle: 'Équipe',
    teamHint: "De 1 à 6 joueurs : l'équipe discute, le porte-parole du tour donne la réponse.",
    poolShort: (cats: string, needed: number) =>
      `Pas assez de questions pour cette piste dans : ${cats} (il en faut jusqu'à ${needed} par catégorie). Choisis une piste plus courte ou ajoute un thème.`,
    trackValue: (enemy: string, pos: number, total: number, left: number) =>
      `${enemy} est à l'étape ${pos} sur ${total}. Erreurs encore permises : ${left}.`,
    start: 'Départ',
    goal: (goal: string) => `But : ${goal}`,
    errorsLeft: (n: number) =>
      n === 0
        ? 'Plus aucune erreur permise !'
        : `${n} erreur${n > 1 ? 's' : ''} encore permise${n > 1 ? 's' : ''}`,
    spokesperson: 'Porte-parole',
    spokespersonHint: (name: string) => `L'équipe discute, ${name} donne la réponse finale.`,
    tokenOwned: (feminine: boolean) => (feminine ? 'Obtenue' : 'Obtenu'),
    tokenMissing: 'À gagner',
    skipSnap: 'Passer',
    defeatComing: (enemy: string) => `${enemy} atteint son but… La partie est perdue.`,
    snapTitle: (enemy: string) => `${enemy} a atteint son but…`,
    teamTokens: (toks: string) => `${toks.charAt(0).toUpperCase()}${toks.slice(1)} de l'équipe`,
    teamSummary: (n: number, toks: string, cats: string) =>
      `L'équipe a validé ${n} ${toks} sur 6${cats ? ` : ${cats}` : ''}.`,
    chooseTitle: "Quelle catégorie l'équipe tente-t-elle ?",
    chooseHint: 'Visez vos points forts… ou prenez le risque tant que la piste le permet.',
    letDieDecide: 'Laisser le dé décider',
    enemyAdvances: (enemy: string) => `${enemy} avance d'une étape !`,
    teamWins: (tok: string, cat: string) => `L'équipe récupère ${tok} « ${cat} » !`,
    teamProgress: (n: number, total: number, cat: string) =>
      `Encore ${total - n} bonne(s) réponse(s) en « ${cat} ».`,
    continue: {
      victory: 'Voir la victoire',
      defeat: 'Voir la fin',
      exhausted: 'Voir le bilan',
      next: (name: string) => `Question suivante (porte-parole : ${name})`,
    },
    victoryTitle: "Victoire de l'équipe !",
    defeatTitle: (enemy: string) => `${enemy} l'emporte…`,
    exhaustedTitle: 'Plus de questions disponibles',
    exhaustedText: "La partie s'arrête faute de questions : ni victoire, ni défaite.",
    statsTitle: 'Le bilan de la partie',
    statAnswered: (n: number) => `${n} question(s) jouée(s)`,
    statRate: (pct: number) => `${pct} % de bonnes réponses`,
    statStreak: (n: number) => `Meilleure série : ${n} bonne(s) réponse(s) d'affilée`,
    statStrongest: (cat: string) => `Point fort de l'équipe : ${cat}`,
    statWeakest: (cat: string) => `À retravailler : ${cat}`,
    statMention: (names: string) => `Mention spéciale : ${names}, porte-parole en forme !`,
    statFinalTrack: (pos: number, total: number) =>
      `Position finale de l'adversaire : étape ${pos} sur ${total}`,
  },
};

/** Libellé « Vrai » / « Faux » pour une réponse booléenne. */
export const boolLabel = (b: boolean) => (b ? t.question.true : t.question.false);

const startsWithVowel = (name: string) => /^[aeiouyhàâäéèêëîïôöùûü]/i.test(name.trim());

/** « d'Alice » / « de Bruno » (élision devant une voyelle ou un h). */
export const de = (name: string) => (startsWithVowel(name) ? `d’${name}` : `de ${name}`);

/** Mot du jeton fourni par le thème (« gemme », féminin ; « jeton », masculin). */
export interface TokenWord {
  token: string;
  feminine?: boolean;
}

/** « la gemme » / « le jeton » (élision devant une voyelle : « l'étoile »). */
export const le = (v: TokenWord) =>
  startsWithVowel(v.token) ? `l’${v.token}` : `${v.feminine ? 'la' : 'le'} ${v.token}`;
/** « une gemme » / « un jeton ». */
export const un = (v: TokenWord) => `${v.feminine ? 'une' : 'un'} ${v.token}`;
/** « cette gemme » / « ce jeton » / « cet étoile ». */
export const ce = (v: TokenWord) =>
  `${v.feminine ? 'cette' : startsWithVowel(v.token) ? 'cet' : 'ce'} ${v.token}`;
