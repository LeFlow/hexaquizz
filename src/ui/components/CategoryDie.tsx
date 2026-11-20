import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORY_IDS, type CategoryId } from '../../content/categories';
import { t } from '../../i18n/fr';
import { motionMs, useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { TokenIcon } from './TokenIcon';

/** Orientation du cube qui amène chaque face devant (dans l'ordre de CATEGORY_IDS). */
const FACE_ROTATIONS: [number, number][] = [
  [0, 0], // devant
  [0, -90], // droite
  [0, 180], // derrière
  [0, 90], // gauche
  [-90, 0], // dessus
  [90, 0], // dessous
];

const ROLL_MS = 1600;
const HOLD_MS = 1100;

interface Props {
  category: CategoryId;
  skin: Skin;
  /** Appelé quand l'animation est finie (ou passée). */
  onDone: () => void;
}

/**
 * Dé 3D à 6 faces (une par catégorie). Le moteur a déjà tiré la catégorie :
 * le dé roule puis s'arrête sur la bonne face, et la catégorie s'affiche en grand.
 */
export function CategoryDie({ category, skin, onDone }: Props) {
  const [landed, setLanded] = useState(false);
  const [rotation, setRotation] = useState('rotateX(-25deg) rotateY(35deg)');
  const titleRef = useAutoFocus<HTMLDivElement>();
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const [x, y] = FACE_ROTATIONS[CATEGORY_IDS.indexOf(category)]!;
    // Plusieurs tours complets avant de s'arrêter sur la bonne face.
    const start = setTimeout(
      () => setRotation(`rotateX(${x + 720}deg) rotateY(${y + 1080}deg)`),
      30,
    );
    const land = setTimeout(() => setLanded(true), motionMs(ROLL_MS));
    const done = setTimeout(() => doneRef.current(), motionMs(ROLL_MS) + motionMs(HOLD_MS));
    return () => [start, land, done].forEach(clearTimeout);
  }, [category]);

  const skinOf = skin.categories[category];
  const image = skin.images.categories[category];

  return (
    <section class="panel panel--center die-panel">
      <div class="sr-only" role="status">
        {landed ? t.die.landed(skinOf.name) : t.die.rolling}
      </div>
      <div class="die-stage" aria-hidden="true">
        <div class={`die${landed ? ' die--landed' : ''}`}>
          <div
            class="die__cube"
            style={{ transform: rotation, transitionDuration: `${motionMs(ROLL_MS)}ms` }}
          >
            {CATEGORY_IDS.map((c, i) => {
              const face = skin.categories[c];
              return (
                <div key={c} class={`die__face die__face--${i}`} style={{ '--c': face.color }}>
                  <TokenIcon skin={skin} category={c} size={skin.images.tokens[c] ? 76 : 44} />
                  {!skin.images.tokens[c] && <span class="die__icon">{face.icon}</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div class="die-shadow" />
      </div>

      <div
        ref={titleRef}
        tabIndex={-1}
        class={`die-result${landed ? ' die-result--shown' : ''}`}
        style={{ '--c': skinOf.color }}
      >
        {image && <img class="die-result__image" src={image} alt="" />}
        <span class="die-result__label">
          {skin.images.tokens[category] ? (
            <TokenIcon skin={skin} category={category} size={48} class="die-result__token" />
          ) : (
            <span aria-hidden="true">{skinOf.icon} </span>
          )}
          {skinOf.name}
        </span>
        {skinOf.description && <span class="muted small">{skinOf.description}</span>}
      </div>

      <button class="btn btn--small" type="button" onClick={() => doneRef.current()}>
        {t.die.showQuestion}
      </button>
    </section>
  );
}
