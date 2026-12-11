# Architecture

One page, one scroll: **Day job** on paper turns into **Night builds** under a navy sky. Words are DOM; the sky, the marquee and the glass phone are a fixed three.js canvas behind them.

## Files

| Path | What it does |
| --- | --- |
| `index.html` | Static title, description and OG/Twitter tags (crawlers don't run JS). |
| `src/main.tsx` | Loads the font and global CSS, mounts `App`. |
| `src/App.tsx` | Renders `DayNight`. |
| `src/index.css` | Reset, base type, global focus ring. |
| `src/content.ts` | **All copy and data**: `person`, `projects`, `milestones`, `secrets` (skills), `services`, `dayNight`. |
| `src/components/icons.tsx` | `Chevron`. |
| `src/daynight/DayNight.tsx` | The page: header, hero, Day job, Dusk, Ring, Services, Contact, Switch. Also computes `night`. Holds `Lines` (mask-rise reveal), `Fade`, `CopyEmail`, the `Optional` error boundary. |
| `src/daynight/Ring.tsx` | Night builds: project cards on a CSS 3D ring turned by scroll, with name, line and link for the card in front. |
| `src/daynight/Sky.tsx` | Lazy three.js canvas: `Backdrop` (sky shader), `Stars`, `Headline` (canvas-texture marquee), `Phone` (glass `MeshTransmissionMaterial` with a night glow), studio `Environment`. |
| `src/daynight/daynight.css` | Tokens and all styles for the page. |
| `public/work/` | Project screenshots. |
| `public/resume/` | Web résumé, phone number removed. |
| `public/og.jpg` | 1200×630 link-preview image (JPEG, kept under 300 KB for WhatsApp). |
| `parked/` | Rejected directions (Apple-style film, map journey, night park). Outside `src/`, so never built. |

## Data flow

1. **Scroll → `night`.** `DayNight` measures `#dusk` on every scroll and sets `night` (0→1, smoothstepped). `night > 0.5` sets `data-tone="night"`, which flips the CSS `--t-*` tokens.
2. **`night` → 3D.** `Sky` reads `night` every frame: sky colours, star opacity, marquee colour, phone glow.
3. **Sections → phone.** Each section has `data-anchor` (and `data-anchor-m` for narrow screens). `Phone` weights each anchor by how much of its section is on screen and damps towards the blend.
4. **Scroll → ring.** `Ring` maps its own scroll progress through a spring to `rotateY`, and the nearest card becomes active.

## Loading and failure

- `Sky` is `React.lazy`, so the words paint before three.js (about 250 KB gzipped) arrives.
- `Sky` sits in `Optional`, an error boundary that renders nothing on failure: no WebGL, a blocked GPU or a failed download leaves a working page. The body background turns navy at night, so night text stays readable without the canvas.
- The hero `h1` is visible text until `Sky` reports its first frame, then fades so the 3D marquee takes over.

## Motion

- `MotionConfig reducedMotion="user"` disables transform animations for people who ask for less motion. JS scrolls use `behavior: "auto"` then, and the phone stops drifting.
- Reveals: `Lines` (parent `whileInView` + child variants) and `Fade`. The switch knob is a spring that stretches with its own velocity.
