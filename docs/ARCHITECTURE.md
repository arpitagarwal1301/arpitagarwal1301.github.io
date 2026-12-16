# Architecture

One page on a sea of 3D keycaps. Each product is a lit screen standing in the keys. Words are plain HTML; the sea is a fixed three.js canvas behind them.

## Files

| Path | What it does |
| --- | --- |
| `index.html` | Static title, description, OG/Twitter tags and `<noscript>` links (crawlers don't run JS). |
| `src/main.tsx` | Loads the Archivo font and the CSS, mounts `App`. |
| `src/content.ts` | **All copy**: `person`, `products`, `more`, `contact`, `hints`. |
| `src/keys/KeyboardPage.tsx` | The page markup. Lazy-loads the scene, and restarts it when the window changes shape. |
| `src/keys/scene.ts` | `startScene()`: keys, water, product screens, lens, scroll engine, typing and touch, frame loop. |
| `src/keys/timeline.ts` | The nine stops, and how the story moves between them. |
| `src/keys/shaders.ts` | Shared GLSL: one keycap, and what surfaces mirror. |
| `src/keys/keys.css` | Tokens and all styles. |
| `public/media/` | Product clips (`.mp4`), smaller clips for phones (`-small.mp4`) and stills (`.webp`). They share a name. |
| `public/resume/` | Web résumé, phone number removed. |
| `public/og.jpg` | 1200×630 link-preview image. |
| `parked/` | Earlier directions. Outside `src/`, so never built. `day-night/` is the previous site. |

## Scroll

1. The page rests at nine **stops**. One swipe moves one stop: it starts the move, its speed drives it (up to 1.8×), and the scene finishes by itself. It never rests halfway. However hard the swipe, it is still one stop: leftover momentum is ignored, and a stop stays up for 0.5 s (`HOLD`) before the next can start.
2. `steer()` turns scrolling into `play` (0 to 8). `point(play)` in `timeline.ts` turns that into a place in the story, and `story()` says what the picture should be there.
3. Wheels and trackpads are read from their own events, because the scrollbar stops at its ends and the hand does not. Fingers and keys are read from the page. The picture is never tied to the scrollbar. It is lined up quietly once the hand is off.

## The sea

- The keys are one instanced mesh. A height field on the CPU (`poke`, `pool`, `push`) makes the ripples.
- The grid is cut for three window shapes: phone, narrow, wide. When a resize crosses a shape, `onReshape` makes `KeyboardPage` mount a new canvas and start again at the same stop. Without this, a window opened narrow and then widened shows a vertical strip of keys.
- Words are drawn to a canvas and read back as a mask of raised keys.

## Phones

Touch devices get a lighter scene (`lean` in `scene.ts`): plain bevelled keys (24 triangles, not 96), no shadows or bloom, fewer lens samples, fewer pixels, half the water points and small clips. It costs about a quarter as much to draw and looks the same at that size. If you add an effect, check it at phone size and leave it out of `lean` unless it shows.

## Loading and failure

- The words show at once; `scene.ts` is a separate chunk (about 150 KB gzipped). The cover (`#load`) hides only the canvas, never the words.
- The scene waits for the font and nothing else. `prepare(stop)` fetches the stills and clips for this stop and the next one.
- `body.live` is set only when the scene runs. Without WebGL the page is plain sticky sections, all captions showing.
- Every listener and fetch takes the `AbortSignal` given to `startScene`. Aborting it frees the WebGL context.
- Slow machines get a lower resolution, then no bloom or shadows. `cadence()` first checks that the browser itself isn't capped (a low battery gives 30 fps).
- With reduced motion, scenes switch at once and the water is still.
