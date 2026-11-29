import { WorldScene } from './WorldScene';

/**
 * The world every public page sits on, fixed behind the page: a game drive across the plains at golden
 * hour, drawn live (see WorldScene). This file is only its frame: the plain gradient it fades in over,
 * which is also what shows without WebGL.
 *
 * History: a drawn SVG landscape (rejected as a cartoon) and a set of photographs (rejected: the owner's
 * other sites have a live world, not pictures) came before this.
 */
export function LivingBackdrop() {
  return (
    <div id="living-backdrop" aria-hidden="true" className="world">
      <WorldScene />
    </div>
  );
}
