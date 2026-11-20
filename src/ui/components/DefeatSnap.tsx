import { useEffect, useRef } from 'preact/hooks';
import type { CoopState } from '../../engine';
import { spokesperson } from '../../engine';
import { t } from '../../i18n/fr';
import type { Skin } from '../skin';
import { AntagonistTrack } from './AntagonistTrack';
import { Pawn } from './Pawn';
import { TeamTokens } from './TeamTokens';
import { ThemeBar } from './ThemeBar';

interface Props {
  game: CoopState;
  skin: Skin;
  /** Appelé quand tout est tombé en poussière (ou si l'on passe l'animation). */
  onDone: () => void;
}

/** Éléments qui s'effritent, un par un, dans un ordre aléatoire. */
const TARGETS = '.team-token, .team-tokens__title, .turn-banner, .track, .snap__title';
/** Pause avant le premier effritement, durée d'un effritement, écart max entre deux départs. */
const WAIT_MS = 1200;
const DUST_MS = 2200;
const SPREAD_MS = 2600;
/** Temps laissé sur l'écran vide avant l'écran de fin. */
const AFTER_MS = 1200;
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Défaite en mode coopératif : l'interface de l'équipe se désagrège en poussière, élément
 * par élément, puis l'écran de fin prend le relais. Chaque élément reçoit son propre filtre
 * SVG (bruit + déplacement) dont l'intensité croît pendant qu'il dérive et s'efface ;
 * des grains de sa couleur s'en échappent. Purement décoratif : l'écran de fin annonce
 * la défaite en texte. Non affiché si l'utilisateur préfère réduire les animations.
 */
export function DefeatSnap({ game, skin, onDone }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dustRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const speaker = spokesperson(game);

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    const dust = dustRef.current;
    if (!root || !svg || !dust) return;
    const targets = [...root.querySelectorAll<HTMLElement>(TARGETS)];
    // Ordre aléatoire, comme les victimes du claquement de doigts.
    const delays = targets.map(() => WAIT_MS + Math.random() * SPREAD_MS);
    // Le cadre des gemmes, une fois vidé, part en dernier.
    const frameBox = root.querySelector<HTMLElement>('.team-tokens');
    if (frameBox) {
      targets.push(frameBox);
      delays.push(WAIT_MS + SPREAD_MS);
    }
    const start = performance.now();
    const rootBox = root.getBoundingClientRect();

    const filters = targets.map((_el, i) => {
      const filter = document.createElementNS(SVG_NS, 'filter');
      filter.setAttribute('id', `snap-dust-${i}`);
      filter.setAttribute('x', '-50%');
      filter.setAttribute('y', '-50%');
      filter.setAttribute('width', '200%');
      filter.setAttribute('height', '200%');
      const noise = document.createElementNS(SVG_NS, 'feTurbulence');
      noise.setAttribute('type', 'fractalNoise');
      noise.setAttribute('baseFrequency', '0.9');
      noise.setAttribute('numOctaves', '2');
      noise.setAttribute('seed', String(i + 1));
      noise.setAttribute('result', 'bruit');
      const move = document.createElementNS(SVG_NS, 'feDisplacementMap');
      move.setAttribute('in', 'SourceGraphic');
      move.setAttribute('in2', 'bruit');
      move.setAttribute('scale', '0');
      move.setAttribute('xChannelSelector', 'R');
      move.setAttribute('yChannelSelector', 'G');
      filter.append(noise, move);
      svg.append(filter);
      return move;
    });

    // Grains de poussière : quelques points de la couleur de l'élément, qui s'envolent.
    targets.forEach((el, i) => {
      const box = el.getBoundingClientRect();
      const color =
        getComputedStyle(el).getPropertyValue('--c').trim() ||
        getComputedStyle(el).borderTopColor ||
        'currentColor';
      const count = Math.min(40, Math.max(12, Math.round((box.width * box.height) / 900)));
      for (let k = 0; k < count; k++) {
        const grain = document.createElement('span');
        grain.className = 'snap__grain';
        grain.style.left = `${box.left - rootBox.left + Math.random() * box.width}px`;
        grain.style.top = `${box.top - rootBox.top + Math.random() * box.height}px`;
        grain.style.background = color;
        grain.style.setProperty('--dx', `${40 + Math.random() * 140}px`);
        grain.style.setProperty('--dy', `${-30 - Math.random() * 90}px`);
        grain.style.animationDelay = `${delays[i]! + Math.random() * DUST_MS * 0.6}ms`;
        grain.style.animationDuration = `${DUST_MS * (0.7 + Math.random() * 0.6)}ms`;
        dust.append(grain);
      }
    });

    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      targets.forEach((el, i) => {
        const p = Math.min(1, Math.max(0, (elapsed - delays[i]!) / DUST_MS));
        if (p <= 0) return;
        const eased = p * p;
        filters[i]!.setAttribute('scale', String(eased * 120));
        el.style.filter = `url(#snap-dust-${i})`;
        el.style.opacity = String(1 - eased);
        el.style.transform = `translate(${eased * 40}px, ${-eased * 25}px)`;
      });
      if (elapsed < WAIT_MS + SPREAD_MS + DUST_MS + AFTER_MS) frame = requestAnimationFrame(tick);
      else doneRef.current();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div class="game game--coop snap" ref={rootRef} style={{ '--player': speaker.color }}>
      <svg ref={svgRef} class="snap__filters" aria-hidden="true" width="0" height="0" />
      <ThemeBar skin={skin}>
        <button class="btn btn--small" type="button" onClick={() => doneRef.current()}>
          {t.coop.skipSnap}
        </button>
      </ThemeBar>
      <p class="snap__title">
        <span aria-hidden="true">{skin.coop.antagonist.icon} </span>
        {t.coop.snapTitle(skin.coop.antagonist.name)}
      </p>
      <AntagonistTrack game={game} skin={skin} final />
      <TeamTokens game={game} skin={skin} />
      <div class="turn-banner">
        <Pawn color={speaker.color} size={30} />
        <span>
          {t.coop.spokesperson} : {speaker.name}
        </span>
      </div>
      <div class="snap__dust" ref={dustRef} aria-hidden="true" />
    </div>
  );
}
