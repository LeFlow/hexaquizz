import { describe, expect, it } from 'vitest';
import { collectImages, parseImagePath } from './personalImages';

describe('images personnelles', () => {
  it('reconnaît le thème et l’emplacement', () => {
    expect(parseImagePath('/content/mcu/perso/fond.jpg')).toEqual({ theme: 'mcu', slot: 'fond' });
    expect(parseImagePath('/content/mcu/autre/fond.jpg')).toBeNull();
  });

  it('range fond, victoire et catégories ; ignore les noms inconnus', () => {
    const images = collectImages([
      ['/content/mcu/perso/fond.webp', 'u1'],
      ['/content/mcu/perso/Victoire.PNG', 'u2'],
      ['/content/mcu/perso/categorie-lieux.jpg', 'u3'],
      ['/content/mcu/perso/categorie-sport.jpg', 'u4'],
      ['/content/mcu/perso/vacances.jpg', 'u5'],
    ]);
    expect(images.mcu).toEqual({ background: 'u1', victory: 'u2', categories: { lieux: 'u3' } });
  });
});
