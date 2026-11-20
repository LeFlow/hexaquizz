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
| `npm run validate-content` | Valider tous les packs de questions _(jalon 2)_           |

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
- `src/storage/` — sauvegarde/reprise (format versionné, on stocke des ids, pas le texte des questions).

## Modèle de jeu (décisions validées)

- 6 **catégories universelles** : `personnages`, `lieux`, `objets`, `intrigue`, `chronologie`, `enigmes`.
  Chaque thème les « habille » (nom, couleur, icône). En mélange de thèmes : habillage neutre
  (`content/categories.json`) + badge du thème sur chaque question.
- Tour : dé de catégorie → question. Bonne réponse = jeton + rejoue (max 3 questions/tour).
  Catégorie déjà possédée = question bonus ; bonne réponse = choix libre de la catégorie suivante.
  Mauvaise réponse = main suivante. Premier à réunir les jetons requis gagne.
- Pas de répétition de question dans une partie. Difficulté réglable (1 à 3).
- Questions ouvertes / emoji / résumé sans choix : « Révéler la réponse » puis validation par l'animateur
  (pas de saisie texte en v1).
- Chrono facultatif (désactivé par défaut) ; temps écoulé = mauvaise réponse.
- Pistes futures (ne pas coder, ne pas bloquer) : coop contre un boss, duel chronométré, cartes bonus,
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
4. Résumés « avis à chaud » : ton familier et drôle (« J'ai trop kiffé… ») mais **détails vrais
   et identifiables**.
5. Œuvres non sorties ou mal connues : pas de questions détaillées. (MCU : aucune question sur
   _Spider-Man: Brand New Day_ ; seulement des faits certains sur _Brave New World_, _Thunderbolts\*_,
   _Les 4 Fantastiques : Premiers pas_.)
6. Chaque question a une `explanation` courte, vraie et utile.
7. **Aucune image sous droit d'auteur** (affiches, captures, personnages officiels) : texte, emojis et
   visuels originaux uniquement.
8. Pas de longues citations de dialogues : reformuler.
9. Termes de la **VF** dans les énoncés (ex. MCU : « Pierres d'Infinité »). Le mot du jeton
   (« gemme ») vient de `vocabulary` du thème.
10. **Aucun nom de marque** dans le nom, le titre ou le logo du jeu : seulement dans le contenu des questions.
11. `id` de question unique et **stable** (`<theme>-NNNN`), ne jamais réutiliser un id supprimé.
12. Toujours lancer `npm run validate-content` après un ajout.

## Jalons

1. ✅ Fondations — 2. Contenu & validation — 3. Moteur — 4. UI jouable — 5. Finition visuelle —
2. Mélange de thèmes & sauvegarde — 7. Qualité & build — 8. Contenu étendu (lots).
