# Hexaquiz

> Nom provisoire : il est défini dans `src/config.ts` (et `package.json`).

Jeu de société de culture générale dans le navigateur : de 2 à 6 joueurs, sur un même écran
(ordinateur, tablette ou téléphone), répondent à des questions pour réunir 6 jetons, un par catégorie.
En **mode coopératif**, de 1 à 6 joueurs font équipe contre l'adversaire du thème.
Le jeu est conçu pour accueillir plusieurs **thèmes** et les mélanger dans une même partie.

## Fonctionnalités

- 2 à 6 joueurs sur le même écran, dé de catégorie, 5 types de questions (QCM, vrai/faux,
  énigme emoji, rébus, « avis à chaud », question ouverte validée par l'animateur), chrono facultatif.
- **Mode coopératif** : toute l'équipe contre l'adversaire du thème (Thanos pour le MCU,
  « Le Chaos » sinon). Chaque erreur le fait avancer sur sa piste ; l'équipe gagne si elle réunit
  les 6 jetons avant qu'il n'arrive au bout. Un porte-parole tournant donne la réponse finale.
  Niveaux Facile / Normal / Difficile / Personnalisé ; bilan de fin de partie.
- **Mélange de thèmes** : coche plusieurs thèmes ; le dé tire équitablement dans chacun et chaque
  question affiche le badge de son thème.
- **Sauvegarde automatique** : la partie en cours est enregistrée dans le navigateur à chaque coup.
  Si l'onglet se ferme, « Reprendre la partie » apparaît sur l'accueil. Les derniers joueurs,
  thèmes et réglages sont mémorisés.

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus récent (avec npm)

## Installation et lancement

```powershell
npm install
npm run dev        # puis ouvrir http://localhost:5173
```

## Commandes utiles

| Commande                   | Rôle                                               |
| -------------------------- | -------------------------------------------------- |
| `npm run dev`              | Serveur de développement avec rechargement         |
| `npm test`                 | Lancer les tests                                   |
| `npm run check`            | Vérification complète (types, lint, format, tests) |
| `npm run build`            | Construire le site statique dans `dist/`           |
| `npm run preview`          | Prévisualiser le build                             |
| `npm run validate-content` | Vérifier tous les packs de questions               |

## Structure

```
content/            Packs de thèmes (JSON) : questions et habillage
  categories.json   Les 6 catégories universelles (habillage neutre)
  <id-du-theme>/    Un dossier par thème
src/content/        Schéma, validation et chargement des packs
src/engine/         Moteur de jeu (règles, tours, scores), sans interface
  balance.ts        Équilibrage du mode coopératif (longueurs de piste…), seul fichier à retoucher
src/ui/             Écrans, composants et styles
src/i18n/fr.ts      Tous les textes de l'interface
src/config.ts       Nom du jeu et réglages globaux
scripts/            Outils (validation du contenu)
```

## Ajouter un thème

Ajouter un thème = ajouter un dossier dans `content/`. **Aucun code à modifier** : le jeu le
découvre automatiquement.

### 1. Créer le dossier

```
content/
  mon-theme/              # l'id du thème : minuscules, chiffres, tirets
    theme.json
    questions/
      personnages.json    # autant de fichiers .json que voulu (conseil : un par catégorie)
      lieux.json
      ...
```

### 2. Écrire `theme.json`

Tous les thèmes partagent **6 catégories universelles** : `personnages`, `lieux`, `objets`,
`intrigue`, `chronologie`, `enigmes`. Chaque thème leur donne son propre nom, sa couleur et son icône
(c'est ce qui permet de mélanger les thèmes dans une partie).

```jsonc
{
  "id": "mon-theme",
  "name": "Mon thème",
  "shortName": "Thème",
  "description": "Une phrase de présentation.",
  "version": "1.0.0",
  "categories": [
    { "id": "personnages", "name": "Héros", "color": "#F28C28", "icon": "🦸", "description": "…" },
    { "id": "lieux", "name": "Mondes", "color": "#2F7BFF", "icon": "🌍" },
    // … les 6 catégories, chacune une seule fois
  ],
  "style": {
    "background": "#0B0D17",
    "surface": "#161A2B",
    "text": "#F2F4FA",
    "accent": "#F5C518",
    "token": "gemme",
    "backdrop": "cosmos",
    "emblem": "💎",
  },
  "vocabulary": { "token": "gemme", "tokens": "gemmes", "winTitle": "Tu as tout réuni !" },
}
```

- `style.token` : forme du jeton à collecter : `gemme`, `cercle` ou `etoile`.
- `style.backdrop` (facultatif) : fond d'ambiance dessiné par le jeu : `cosmos`, `aurore` ou `uni`.
- `style.emblem` (facultatif) : emoji affiché à côté du nom du thème dans le bandeau.
- `shortName` (facultatif) : nom court affiché sur les questions en mode mélange et dans le bandeau.

#### Bloc `coop` (facultatif) : l'adversaire du mode coopératif

```jsonc
"coop": {
  "antagonist": { "name": "Thanos", "description": "Le Titan fou…", "icon": "🟣" },
  "goalLabel": "le Gant de l'Infini",
  "goalIcon": "🧤",
  "trackLabel": "La marche de Thanos",
  "stageMessages": {
    "start": "…",   // début de piste
    "middle": "…",  // à partir d'un tiers
    "danger": "…",  // à partir des deux tiers
    "last": "…"     // plus qu'une erreur permise
  },
  "victoryMessage": "…",
  "defeatMessage": "…"
}
```

Sans ce bloc (ou en mélange de thèmes), l'adversaire générique de `content/coop.json` est utilisé.
Icônes : emojis uniquement (aucune image sous droit d'auteur).

### 3. Écrire les questions

Chaque fichier de `questions/` contient un **tableau** de questions. Champs communs :

| Champ             | Obligatoire | Description                                                       |
| ----------------- | ----------- | ----------------------------------------------------------------- |
| `id`              | oui         | `<id-du-theme>-NNNN`, unique et **stable** (ne jamais réutiliser) |
| `theme`           | oui         | l'id du thème                                                     |
| `category`        | oui         | une des 6 catégories universelles                                 |
| `difficulty`      | oui         | `1` (facile), `2` (moyen) ou `3` (difficile)                      |
| `type`            | oui         | `qcm`, `vrai-faux`, `emoji`, `rebus`, `resume` ou `ouverte`       |
| `prompt`          | oui         | l'énoncé (ou la suite d'emojis)                                   |
| `answer`          | oui         | la bonne réponse (`true`/`false` pour `vrai-faux`)                |
| `explanation`     | oui         | courte explication, vraie, affichée après la réponse              |
| `acceptedAnswers` | non         | variantes acceptées de la réponse                                 |
| `tags`            | non         | pour filtrer (ex. `film:iron-man`)                                |

Selon le type :

- **`qcm`** : `choices` avec exactement 4 choix ; `answer` doit en faire partie.
- **`vrai-faux`** : `answer` vaut `true` ou `false`.
- **`emoji`** : `prompt` = les emojis (sans doublon) ; `hint` (indice) facultatif ;
  `choices` facultatif (sinon : « Révéler la réponse » puis validation par les joueurs).
- **`rebus`** : `prompt` = des images séparées par « + » ; chaque image se prononce, les sons
  bout à bout donnent la réponse (ex. `🐱 + 🍯` → « chapeau »). `hint` facultatif ; l'`explanation`
  détaille la lecture de chaque image. Révélation puis validation par l'animateur.
- **`resume`** : résumé familier façon « avis à chaud » ; `choices` facultatif.
- **`ouverte`** : réponse à voix haute, puis « Révéler la réponse » et validation par l'animateur.

Exemple :

```jsonc
[
  {
    "id": "mon-theme-0001",
    "theme": "mon-theme",
    "category": "lieux",
    "difficulty": 1,
    "type": "qcm",
    "prompt": "Quelle est la capitale de l'Italie ?",
    "choices": ["Rome", "Milan", "Naples", "Turin"],
    "answer": "Rome",
    "explanation": "Rome est la capitale de l'Italie depuis 1871.",
    "tags": ["geographie"],
  },
]
```

### 4. Valider

```powershell
npm run validate-content
```

Le script affiche le nombre de questions par catégorie et par difficulté, puis la liste précise des
erreurs (`fichier › id › champ : message`). Le build et les tests échouent si le contenu est invalide.
Prévoir **au moins 5 questions par catégorie** (sinon un avertissement s'affiche), et **au moins 8**
pour jouer en mode coopératif sur la piste la plus longue (sinon le jeu propose une piste plus courte).

Les règles de qualité du contenu (exactitude, emojis, droits d'auteur…) sont détaillées dans
[`CLAUDE.md`](CLAUDE.md#règles-de-contenu-obligatoires-pour-tout-ajout-de-questions).

## Images

Chaque thème peut avoir des images, dans deux dossiers :

- `content/<thème>/images/` : **illustrations originales fournies avec le jeu** (versionnées).
  Le thème MCU en a une par gemme et une pour la victoire.
- `content/<thème>/perso/` : **tes images personnelles**, pour un usage privé. Elles remplacent
  celles du jeu. Ce dossier est **ignoré par git** : il n'est jamais versionné.

Noms reconnus (formats : jpg, jpeg, png, webp, gif, avif, svg) :

```
fond.jpg                    image de fond pendant la partie
victoire.jpg                image de l'écran de victoire
categorie-lieux.jpg         image de la catégorie (personnages, lieux, objets, intrigue,
                            chronologie, enigmes) : dé, question
jeton-lieux.png             jeton de la catégorie (gemme…) : remplace la forme dessinée
                            dans les scores, sur le dé et dans les badges (PNG transparent,
                            256 px suffisent)
film-iron-man.jpg           image d'un film ou d'une série, affichée APRÈS la réponse
serie-loki.png              (pour ne pas donner la solution)
```

Pour connaître **la liste exacte des noms attendus** (un par film ou série présent dans les
questions) et voir lesquels existent déjà :

```powershell
npm run images
```

Chaque image est facultative. Relance `npm run dev` après en avoir ajouté.

Le jeu n'embarque **aucune image sous droit d'auteur**. Les images du dossier `perso/` sont sous
ta responsabilité (par exemple tes propres captures, pour un usage privé). Attention : si tu
construis le site (`npm run build`) avec ces images puis que tu le publies, elles seront publiées
aussi. Pour un site public, construis-le sans dossier `perso/`.

## Déploiement

Le build (`dist/`) est un site statique à chemins relatifs, publiable tel quel sur GitHub Pages
ou n'importe quel hébergeur de fichiers statiques.

## Contenu et droits

Le jeu ne contient aucune image sous droit d'auteur : uniquement du texte, des emojis et des visuels
originaux. Les noms d'œuvres n'apparaissent que dans le contenu des questions.
