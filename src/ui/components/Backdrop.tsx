import type { Skin } from '../skin';

/**
 * Fond d'ambiance du thème, derrière toute l'interface (purement décoratif).
 * Image perso si l'utilisateur en a fourni une, sinon un décor original dessiné en CSS.
 */
export function Backdrop({ skin }: { skin: Skin | null }) {
  if (!skin) return <div class="backdrop backdrop--uni" aria-hidden="true" />;
  const image = skin.images.background;
  return (
    <div class={`backdrop backdrop--${image ? 'image' : skin.backdrop}`} aria-hidden="true">
      {image ? (
        <img class="backdrop__image" src={image} alt="" />
      ) : (
        <>
          <div class="backdrop__layer backdrop__layer--far" />
          <div class="backdrop__layer backdrop__layer--near" />
        </>
      )}
      <div class="backdrop__veil" />
    </div>
  );
}
