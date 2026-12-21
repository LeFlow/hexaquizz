# CLAUDE.md — Hexaquiz

Web app de quiz de société (type « collecte de jetons »), jouable à 2–6 joueurs sur un même écran.
Tout en **français**. Aucun backend : site statique, sauvegarde en `localStorage`.

## Commandes (Windows / PowerShell compatibles)

| Commande                   | Rôle                                                      |
| -------------------------- | --------------------------------------------------------- |
| `npm install`              | Installer les dépendances (Node ≥ 20)                     |
| `npm run dev`              | Serveur de développement (http://localhost:5173)          |
| `npm test`                 | Tests Vitest (moteur, contenu, config)                    |
| `npm run check`            | typecheck + lint + format + tests (à lancer avant commit) |
| `npm run build`            | Build statique dans `dist/`                               |
| `npm run validate-content` | Valider tous les packs de questions (stats + erreurs)     |
| `npm run images`           | Lister les noms d'images reconnus (images/ et perso/)     |

## Stack

Vite + TypeScript (strict) + Preact (UI uniquement) + Vitest. Zod pour la validation du contenu,
**uniquement côté outillage** (script/tests) : ne pas l'importer dans le code exécuté par le navigateur.
Pas de dépendance supplémentaire sans raison claire.

## Architecture : 3 couches indépendantes

- `src/engine/` — **moteur pur** : règles, tours, scores. Aucun import de `ui/`, du DOM, de `localStorage`
  ni d'un thème précis. Aléatoire via RNG à graine injectée (tests reproductibles). Tout est testé.
- `content/<id-theme>/` — **packs JSON** (`theme.json` + `questions/*.json`). Découverts automatiquement :
  ajouter un thème = ajouter un dossier, sans toucher au code.
- `src/ui/` — écrans et composants Preact. Couleurs/noms/icônes du thème via variables CSS.

Autres fichiers clés :

- `src/config.ts` — **seule source du nom du jeu** (`GAME.name`). Ne jamais écrire « Hexaquiz » ailleurs
  dans le code (le titre HTML est injecté par `vite.config.ts`).
- `src/i18n/fr.ts` — **tous les textes d'interface**. Pas de texte en dur dans les composants.
- `src/content/` — schéma, validation et chargement des packs.
- `src/storage/save.ts` — sauvegarde `localStorage` (clés préfixées par `STORAGE_PREFIX`) : partie en
  cours (`saveGame` à chaque coup, `loadGame` vérifie qu'elle est encore jouable avec le contenu
  actuel, sinon l'ignore) et préférences (thèmes, joueurs, réglages, mode et options coop).
  Tout accès est en try/catch. Format de partie **v2** (`SAVE_VERSION`) pour les deux modes ;
  `migrateSave` convertit une sauvegarde v1 (compétitive, sans `mode`).

## Modèle de jeu (décisions validées)

- 6 **catégories universelles** : `personnages`, `lieux`, `objets`, `intrigue`, `chronologie`, `enigmes`.
  Chaque thème les « habille » (nom, couleur, icône). En mélange de thèmes : habillage neutre
  (`content/categories.json`) + badge du thème sur chaque question.
- Tour : dé de catégorie → question. Bonne réponse = jeton + rejoue (max 3 questions/tour).
  Catégorie déjà possédée = question bonus ; bonne réponse = choix libre de la catégorie suivante.
  Mauvaise réponse = main suivante. Premier à réunir les jetons requis gagne.
- Pas de répétition de question dans une partie. Difficulté réglable (1 à 3).
- Questions ouvertes / emoji / rébus / résumé sans choix : « Révéler la réponse » puis validation par l'animateur
  (pas de saisie texte en v1).
- Chrono facultatif (désactivé par défaut) ; temps écoulé = mauvaise réponse.
- Mélange de thèmes : le tirage choisit d'abord un thème au hasard (parmi ceux qui ont des
  questions éligibles), puis une question : un petit pack n'est pas écrasé par un gros.
- **Mode coopératif** (`state.mode === 'coop'`) : équipe de 1 à 6 contre un adversaire qui avance
  d'une étape par erreur ou temps écoulé ; victoire = 6 jetons d'équipe avant le bout de la piste
  (victoire testée avant défaite). L'équipe choisit la catégorie (ou tirage), porte-parole tournant
  à chaque question. Pas de bonus ni de rejouer.
- Difficulté épuisée dans une catégorie : repli sur la difficulté la plus proche (`difficultyFallback`).
  Plus aucune question nulle part : fin de partie `endReason: 'exhausted'` (sans vainqueur).

## Moteur (`src/engine/`)

- Point d'entrée : `src/engine/index.ts`. L'UI n'importe que depuis là.
- Modes : `game.ts` (compétitif), `coop.ts` (coopératif), logique de tour commune dans `turn.ts`
  (tirage, évaluation d'une réponse). `modes.ts` aiguille `gameReducer` selon `state.mode`
  (`AnyGameState = GameState | CoopState`, garde `isCoop`). Ajouter un mode = un fichier +
  une entrée dans `modes.ts`.
- **Équilibrage coopératif : uniquement `src/engine/balance.ts`** (pistes 8 / 6 / 5, bornes du niveau
  perso, seuils des messages). `pool.ts` : stock nécessaire = réponses par jeton + piste − 1 par
  catégorie, vérifié avant la partie (`checkCoopPool`).
- Le moteur ne contient aucun mot d'un thème (test : pas de « Thanos » ni « gant » dans `src/engine`).
  Adversaire, but, messages : bloc `coop` facultatif de `theme.json`, sinon `content/coop.json`.
- `createGame(config, players, bank, seed)` puis `gameReducer(state, action, bank)` ; la banque
  (`createQuestionBank(packs, themeIds)`) est passée en paramètre et **ne fait pas partie de l'état**.
- L'état (`GameState`) est 100 % JSON (ids de questions + graine RNG) : sauvegardable tel quel.
- Phases : `roll` → `question` → `result` → `roll` | `choose` (après bonus réussi) | joueur suivant |
  `finished`. Actions : `ROLL`, `CHOOSE_CATEGORY`, `ANSWER` (questions à choix, le moteur vérifie),
  `JUDGE` (questions à révéler, l'animateur valide), `TIMEOUT`, `CONTINUE`.
- Action hors phase ou incohérente → `GameError` (message en français).
- Vocabulaire du code : « token » (jeton) ; le mot affiché (« gemme »…) vient du thème.
- Tests : `src/engine/*.test.ts`, outils dans `testUtils.ts` ; simulation de parties complètes
  sur le vrai contenu avec vérification d'invariants.
- Sélecteurs pour l'UI : `activePlayer`, `currentQuestion`, `needsJudgement`, `missingCategories`,
  `nextStep` (ce qui suit un résultat), `ranking` (classement de fin, ex aequo gérés).

## Interface (`src/ui/`)

- Mode coopératif : `CoopGameScreen` (piste `AntagonistTrack` en `role="progressbar"`, `TeamTokens`,
  porte-parole, `CoopPanels` pour le choix et le résultat « l'adversaire avance ») et `CoopEndScreen`
  (bilan `coopStats`). Défaite : le résultat reste 3 s (`DEFEAT_DELAY_MS`, sans clic), puis `DefeatSnap` fait tomber l'interface en poussière (filtre SVG
  par élément + grains, ~7 s, bouton « Passer », désactivé en mouvement réduit). Gemmes d'équipe :
  obtenues = contour plein + halo + « ✓ Obtenue », manquantes = pointillés + gris + « À gagner ». `QuestionPanel` est commun aux deux modes. `skin.coop` = adversaire du thème.
- `App.tsx` : navigation entre écrans (`home`, `rules`, `themes`, `setup`, `game`) et branchement
  du moteur (`dispatch` = `gameReducer` ; une action invalide est ignorée et loguée, jamais d'écran cassé).
- `screens/` : un composant par écran. `components/` : panneaux de tour (`TurnPanels`,
  `QuestionPanel`, `ResultPanel`), `Scoreboard`, `Timer`, `Shape` (formes SVG originales), `CategoryBadge`.
- `skin.ts` : habillage (noms/couleurs/icônes de catégories, vocabulaire, forme du jeton) et
  application de la palette du thème via variables CSS. Mélange de thèmes → habillage neutre.
- Accessibilité : chaque nouvel écran/panneau place le focus sur son titre (`useAutoFocus`),
  composants remontés via `key` à chaque étape.
- Styles : `styles/tokens.css` (variables), `base.css`, `game.css`. Pas de texte sur fond coloré de
  catégorie : la couleur sert de liseré, le texte reste sur la surface (contraste garanti).
- Test de bout en bout : `tests/ui.test.tsx` (happy-dom, dépendance de dev) joue une partie complète
  en cliquant sur les vrais boutons (minuteries simulées pour le dé et le verdict). À maintenir quand
  on change les libellés ou les écrans.
  `tests/ui-pool.test.tsx` : message de stock insuffisant du mode coopératif, avec un chargeur
  simulé (5 questions par catégorie) pour ne pas dépendre du volume réel de contenu.
- Déroulé d'un tour à l'écran : `TurnIntro` (transition plein cadre au changement de joueur) →
  `RollPanel` → `CategoryDie` (dé 3D, le moteur a déjà tiré la catégorie ; état local `rolling`)
  → `QuestionPanel` (verdict visible ~1 s avant `ANSWER`) → `ResultPanel`.
- Joueurs : pion = silhouette « utilisateur » (`Pawn`) à la couleur du joueur ; seule la couleur se
  choisit et elle doit être unique (contrôlé par le moteur). Le nom est toujours affiché à côté du pion,
  donc un joueur n'est jamais identifié par la seule couleur. Le champ `pawn` n'est gardé que pour
  la compatibilité des sauvegardes.
- Joueur actif toujours visible : variable CSS `--player` sur `.game` → cadre `.player-frame`,
  `.turn-banner`, carte de score agrandie.
- Ambiance : `ThemeBar` (emblème + nom du thème, toujours visible), `Backdrop` (fond `cosmos` /
  `aurore` / `uni` en CSS, ou image perso), aperçu d'ambiance sur l'écran de choix du thème.
- Animations dans `styles/effects.css` ; durées JS via `motionMs()`. Tout est neutralisé par
  `prefers-reduced-motion`.
- Images : `content/<theme>/images/` = illustrations ORIGINALES du jeu (SVG dessinés à la main,
  versionnés) ; `content/<theme>/perso/` = images de l'utilisateur (ignoré par git), prioritaires.
  Noms : `fond.*`, `victoire.*`, `categorie-<id>.*` (bandeau), `jeton-<id>.*` (jeton en image via
  `TokenIcon`, sinon forme `Shape`), `film-<slug>.*` / `serie-<slug>.*` (d'après les tags).
  Images lourdes : en faire des copies optimisées (256 px suffisent pour un jeton). Logique pure dans `src/content/imageSlots.ts`, chargement Vite dans `personalImages.ts`.
  L'image d'œuvre ne s'affiche qu'APRÈS la réponse (sinon elle donnerait la solution).
  `npm run images` liste les noms attendus. Ne jamais télécharger ni ajouter d'images sous droit
  d'auteur : seul l'utilisateur alimente `perso/`.

## Pistes futures

(Ne pas les coder maintenant, mais ne pas les bloquer.)

- Duel chronométré, cartes bonus,
  équipes, tournoi, plateau circulaire, saisie avec correspondance approximative, sons.

## Conventions de code

- TypeScript strict, pas de `any`. Fonctions pures dans le moteur (état immuable, reducer d'actions).
- Noms de code en anglais, textes et commentaires en français.
- Prettier (simple quotes, 100 colonnes). ESLint doit passer.
- Un commit par jalon (ou par lot de contenu), message clair en français.
- Accessibilité : navigation clavier complète, focus visible, cibles tactiles ≥ 48 px, contrastes AA,
  **jamais d'information portée par la seule couleur** (toujours icône + nom), `prefers-reduced-motion`.

## Règles de contenu (OBLIGATOIRES pour tout ajout de questions)

1. **Exactitude avant tout.** Chaque fait doit être vrai. Ne jamais inventer d'indice ni de détail.
   En cas de doute : **ne pas mettre la question**.
2. Pas d'ambiguïté : si la réponse dépend du film, **nommer le titre exact** dans l'énoncé
   (une saga = un seul titre désigné).
3. Énigmes emoji : emojis **pertinents et uniques** (pas de doublon, pas d'emoji sans lien clair,
   pas de drapeau réel pour un pays fictif). L'`explanation` justifie chaque emoji.
4. **Rébus** (type `rebus`) : images séparées par « + », chacune se **prononce** ; les sons bout à
   bout doivent donner **exactement** la réponse en français (vérifier chaque syllabe ; « chat + eau »
   ne donne pas « château »). L'`explanation` détaille la lecture de chaque image. N'utiliser que des
   emojis affichés en couleur partout (pas de cartes à jouer 🂡 ni d'emojis très récents).
5. Résumés « avis à chaud » : ton familier et drôle (« J'ai trop kiffé… ») mais **détails vrais
   et identifiables**.
6. Œuvres non sorties ou mal connues : pas de questions détaillées. (MCU : aucune question sur
   _Spider-Man: Brand New Day_ ; seulement des faits certains sur _Brave New World_, _Thunderbolts\*_,
   _Les 4 Fantastiques : Premiers pas_.)
7. Chaque question a une `explanation` courte, vraie et utile.
8. **Aucune image sous droit d'auteur** (affiches, captures, personnages officiels) : texte, emojis et
   visuels originaux uniquement.
9. Pas de longues citations de dialogues : reformuler.
10. Termes de la **VF** dans les énoncés (ex. MCU : « Pierres d'Infinité »). Le mot du jeton
    (« gemme ») vient de `vocabulary` du thème.
11. **Aucun nom de marque** dans le nom, le titre ou le logo du jeu : seulement dans le contenu des questions.
12. `id` de question unique et **stable** (`<theme>-NNNN`), ne jamais réutiliser un id supprimé.
    Nouvel id = **plus grand id existant du thème + 1**, tous fichiers confondus (les anciennes
    tranches par catégorie, 00xx, 01xx…, sont pleines : ne plus s'y fier). Le validateur refuse
    les doublons.
13. Toujours lancer `npm run validate-content` après un ajout.

## Jalons

- [x] 1. Fondations
- [x] 2. Contenu & validation
- [x] 3. Moteur
- [x] 4. UI jouable
- [x] 5. Finition visuelle
- [x] 6. Mélange de thèmes & sauvegarde
- [ ] 7. Qualité & build
- [x] Mode coopératif contre l'adversaire (jalons C1 à C4)
- [ ] 8. Contenu étendu (lots) — lots 1 à 22 faits : MCU 1411 questions, Culture générale 287 (dont des rébus)
