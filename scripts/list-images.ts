/**
 * npm run images
 * Liste, pour chaque thème, les noms d'images reconnus par le jeu et indique lesquels existent
 * déjà (illustrations du jeu dans images/, ou images personnelles dans perso/).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import { CATEGORY_IDS } from '../src/content/categories';
import { workSlot } from '../src/content/imageSlots';
import { validateContent } from '../src/content/validate';
import { readContent } from './readContent';

const contentDir = resolve(import.meta.dirname, '..', 'content');
const { packs } = validateContent(readContent(contentDir));

/** Noms (sans extension) présents dans un dossier. */
function slotsIn(dir: string): Set<string> {
  if (!existsSync(dir)) return new Set();
  return new Set(readdirSync(dir).map((f) => parse(f).name.toLowerCase()));
}

for (const { theme, questions } of packs) {
  const bundled = slotsIn(join(contentDir, theme.id, 'images'));
  const perso = slotsIn(join(contentDir, theme.id, 'perso'));
  const status = (slot: string) =>
    perso.has(slot) ? '✔ perso' : bundled.has(slot) ? '✔ jeu  ' : '·      ';

  console.log(`\n■ ${theme.name} — dépose tes images dans content/${theme.id}/perso/`);
  console.log(
    '  (extensions : jpg, png, webp, gif, avif ou svg ; « ✔ jeu » = illustration fournie)',
  );
  console.log('\n  Général');
  for (const slot of ['fond', 'victoire']) console.log(`    ${status(slot)}  ${slot}`);

  console.log('\n  Catégories');
  for (const id of CATEGORY_IDS) {
    const name = theme.categories.find((c) => c.id === id)?.name ?? id;
    console.log(`    ${status(`categorie-${id}`)}  categorie-${id}`.padEnd(42) + `(${name})`);
  }

  console.log('\n  Jetons (remplacent la forme dessinée : scores, dé, badges)');
  for (const id of CATEGORY_IDS) {
    const name = theme.categories.find((c) => c.id === id)?.name ?? id;
    console.log(`    ${status(`jeton-${id}`)}  jeton-${id}`.padEnd(42) + `(${name})`);
  }

  const works = new Map<string, number>();
  for (const q of questions) {
    for (const tag of q.tags) {
      if (/^(film|serie):/.test(tag)) works.set(tag, (works.get(tag) ?? 0) + 1);
    }
  }
  if (works.size > 0) {
    console.log('\n  Œuvres (image affichée après la réponse)');
    for (const [tag, count] of [...works].sort(([a], [b]) => a.localeCompare(b))) {
      const slot = workSlot(tag);
      console.log(`    ${status(slot)}  ${slot}`.padEnd(56) + `${count} question(s)`);
    }
  }
}
console.log('');
