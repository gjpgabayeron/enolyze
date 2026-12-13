import paperTexture from '../assets/home/paper-texture.png';
import topoTexture from '../assets/home/texture-topo-b.png';

/**
 * The burgundy field's grain.
 *
 * The reference frame carries it as two tiled images stacked on the fill: white
 * paper speckle at ten percent, then the contour drawing at full strength (the
 * PNG is dark red lines on transparency, so it needs no opacity of its own).
 * Every element that wears the field — the hero, the header while it floats over
 * the hero, the closing call to action — draws this same pair from the same
 * origin, so the pattern runs continuously from the browser's top edge.
 */
export function FieldTexture() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url(${paperTexture})`,
          backgroundSize: '1024px 1024px',
          backgroundRepeat: 'repeat',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${topoTexture})`,
          backgroundSize: '1024px 1024px',
          backgroundRepeat: 'repeat',
        }}
      />
    </div>
  );
}
