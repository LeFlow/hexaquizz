import { describe, expect, it } from 'vitest';
import { collectImages, parseImagePath, workImage, workSlot } from './imageSlots';

describe('images des thèmes', () => {
  it('reconnaît le thème et l’emplacement, dans images/ comme dans perso/', () => {
    expect(parseImagePath('/content/mcu/perso/fond.jpg')).toEqual({ theme: 'mcu', slot: 'fond' });
    expect(parseImagePath('/content/mcu/images/fond.svg')).toEqual({ theme: 'mcu', slot: 'fond' });
    expect(parseImagePath('/content/mcu/autre/fond.jpg')).toBeNull();
  });

  it('range fond, victoire, catégories et œuvres ; ignore les noms inconnus', () => {
    const images = collectImages([
      ['/content/mcu/perso/fond.webp', 'u1'],
      ['/content/mcu/perso/Victoire.PNG', 'u2'],
      ['/content/mcu/perso/categorie-lieux.jpg', 'u3'],
      ['/content/mcu/perso/categorie-sport.jpg', 'u4'],
      ['/content/mcu/perso/vacances.jpg', 'u5'],
      ['/content/mcu/perso/film-iron-man.jpg', 'u6'],
      ['/content/mcu/perso/serie-loki.png', 'u7'],
      ['/content/mcu/images/jeton-objets.png', 'u8'],
    ]);
    expect(images.mcu).toEqual({
      background: 'u1',
      victory: 'u2',
      categories: { lieux: 'u3' },
      tokens: { objets: 'u8' },
      works: { 'film:iron-man': 'u6', 'serie:loki': 'u7' },
    });
  });

  it('les images perso remplacent celles fournies avec le jeu', () => {
    const images = collectImages([
      ['/content/mcu/images/categorie-lieux.svg', 'jeu'],
      ['/content/mcu/perso/categorie-lieux.jpg', 'perso'],
    ]);
    expect(images.mcu!.categories.lieux).toBe('perso');
  });

  it('trouve l’image d’une œuvre d’après les tags d’une question', () => {
    const images = collectImages([['/content/mcu/perso/film-thor.jpg', 'u']]).mcu!;
    expect(workSlot('film:thor')).toBe('film-thor');
    expect(workImage(images, ['film:avengers', 'film:thor'])).toBe('u');
    expect(workImage(images, ['film:avengers'])).toBeUndefined();
  });
});
