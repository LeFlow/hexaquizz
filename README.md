# Hexaquiz

> Nom provisoire : il est défini dans `src/config.ts` (et `package.json`).

Jeu de société de culture générale dans le navigateur : de 2 à 6 joueurs, sur un même écran
(ordinateur, tablette ou téléphone), répondent à des questions pour réunir 6 jetons, un par catégorie.
Le jeu est conçu pour accueillir plusieurs **thèmes** et les mélanger dans une même partie.

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus récent (avec npm)

## Installation et lancement

```powershell
npm install
npm run dev        # puis ouvrir http://localhost:5173
```

## Commandes utiles

| Commande          | Rôle                                               |
| ----------------- | -------------------------------------------------- |
| `npm run dev`     | Serveur de développement avec rechargement         |
| `npm test`        | Lancer les tests                                   |
| `npm run check`   | Vérification complète (types, lint, format, tests) |
| `npm run build`   | Construire le site statique dans `dist/`           |
| `npm run preview` | Prévisualiser le build                             |

## Structure

```
content/        Packs de thèmes (JSON) : questions et habillage
src/engine/     Moteur de jeu (règles, tours, scores), sans interface
src/ui/         Écrans, composants et styles
src/i18n/fr.ts  Tous les textes de l'interface
src/config.ts   Nom du jeu et réglages globaux
```

## Ajouter un thème

_Section complétée au jalon 2 (format des packs et validation)._

## Déploiement

Le build (`dist/`) est un site statique à chemins relatifs, publiable tel quel sur GitHub Pages
ou n'importe quel hébergeur de fichiers statiques.

## Contenu et droits

Le jeu ne contient aucune image sous droit d'auteur : uniquement du texte, des emojis et des visuels
originaux. Les noms d'œuvres n'apparaissent que dans le contenu des questions.
