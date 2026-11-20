/** Lecture du dossier content/ depuis le disque (Node). Utilisé par le script et les tests. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { RawContent, RawPack } from '../src/content/types';

function readJson(path: string): unknown {
  const text = readFileSync(path, 'utf8');
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`JSON invalide dans ${path} : ${(e as Error).message}`, { cause: e });
  }
}

export function readContent(contentDir: string): RawContent {
  const packs: RawPack[] = readdirSync(contentDir)
    .filter((name) => statSync(join(contentDir, name)).isDirectory())
    .sort()
    .map((dir) => {
      const questionsDir = join(contentDir, dir, 'questions');
      const files = existsSync(questionsDir)
        ? readdirSync(questionsDir)
            .filter((f) => f.endsWith('.json'))
            .sort()
        : [];
      const themePath = join(contentDir, dir, 'theme.json');
      return {
        dir,
        theme: existsSync(themePath) ? readJson(themePath) : undefined,
        questionFiles: files.map((file) => ({ file, data: readJson(join(questionsDir, file)) })),
      };
    });
  return {
    categories: readJson(join(contentDir, 'categories.json')),
    coop: readJson(join(contentDir, 'coop.json')),
    packs,
  };
}
