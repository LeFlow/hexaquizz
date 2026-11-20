/**
 * npm run validate-content
 * Vérifie tous les packs de content/. Code de sortie 1 en cas d'erreur.
 */
import { resolve } from 'node:path';
import { CATEGORY_IDS } from '../src/content/categories';
import { packStats, validateContent, type ValidationResult } from '../src/content/validate';
import { readContent } from './readContent';

const contentDir = resolve(import.meta.dirname, '..', 'content');

let result: ValidationResult;
try {
  result = validateContent(readContent(contentDir));
} catch (e) {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
}

for (const pack of result.packs) {
  const stats = packStats(pack);
  console.log(`\n■ ${pack.theme.name} (${pack.theme.id}) : ${stats.total} questions`);
  console.log('  catégorie      d1  d2  d3  total');
  for (const c of CATEGORY_IDS) {
    const row = stats.byCategory[c]!;
    const counts = [row[1]!, row[2]!, row[3]!];
    const cells = counts.map((n) => String(n).padStart(3)).join(' ');
    const total = counts.reduce((a, b) => a + b, 0);
    console.log(`  ${c.padEnd(13)} ${cells}  ${String(total).padStart(4)}`);
  }
  const types = Object.entries(stats.byType).map(([t, n]) => `${t} ${n}`);
  console.log(`  types : ${types.join(', ')}`);
}

for (const w of result.warnings) console.warn(`⚠ ${w.where} : ${w.message}`);

if (result.errors.length > 0) {
  console.error(`\n✖ ${result.errors.length} erreur(s) :`);
  for (const e of result.errors) console.error(`  - ${e.where} : ${e.message}`);
  process.exit(1);
}

console.log(`\n✔ Contenu valide (${result.packs.length} pack(s)).`);
