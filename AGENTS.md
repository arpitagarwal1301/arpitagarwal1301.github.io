# AGENTS.md — project guide for AI coding agents

> Canonical context file for any AI agent (Claude Code, Codex, Cursor, …) working in this repo.
> `CLAUDE.md` imports this file; `.cursorrules` points here. Keep this the single source of truth.

**What:** A single-page portfolio for **Arpit Agarwal**, Android engineer taking freelance work, with Mac and AI products of his own. The page scrolls from **Day job** (paper) to **Night builds** (navy sky), with a 3D glass phone that follows the reader.
**Live:** https://arpit.shipronin.com · **Repo:** https://github.com/arpitagarwal1301/arpitagarwal1301.github.io

---

## 🚦 Onboarding ritual (read this first)

When the user says something like *"I want to read and understand the project first then I will give you a task"* — **do not change anything yet.** Instead:

1. Read, in order: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) → [`docs/STATE.md`](docs/STATE.md) → [`PRODUCT.md`](PRODUCT.md).
2. Skim [`src/content.ts`](src/content.ts) (all the words) and [`src/daynight/DayNight.tsx`](src/daynight/DayNight.tsx) (section order).
3. Reply with a short summary of: **what the project is**, **its architecture**, and **current state + open TODOs** (from `docs/STATE.md`).
4. Then **wait** for the user's task. Verify any doc claim against the code / `git log` before acting — docs can drift.

---

## Stack

React 18 · Vite 6 · TypeScript (strict) · Motion (`motion/react`) · three.js + @react-three/fiber + @react-three/drei · Google Sans Flex (fontsource). Plain CSS, no Tailwind.

## Commands

```sh
npm install        # first time (also: gh auth login, if using gh)
npm run dev        # dev server → http://localhost:5173
npm run build      # tsc -b && vite build  → dist/   (this is the source-of-truth check)
npm run preview    # serve the production build
npm run typecheck  # tsc -b --noEmit
```

## 🥇 Golden rule: words live in one file

All copy lives in **[`src/content.ts`](src/content.ts)**: `person` (name, email, GitHub, LinkedIn, résumé path, headline, intro), `projects` (the Night builds ring, any number), `milestones`, `secrets` (shown as skills), `services` (what clients can hire for, plus the availability line) and `dayNight` (section copy). Change words there, not in components. Add a project by adding an entry and a screenshot in `public/work/`.

The browser title, description and link-preview (OG/Twitter) tags are static in [`index.html`](index.html), because crawlers don't run JS. The preview image is `public/og.jpg` (JPEG keeps it under WhatsApp's ~600 KB preview limit).

## Architecture at a glance

`src/main.tsx` → `App.tsx` → [`src/daynight/DayNight.tsx`](src/daynight/DayNight.tsx), which renders, in order:

header → hero → `#day` (Day job) → `#dusk` → `#night` (Ring) → `#services` → `#contact`, plus the fixed Day/Night switch.

The 3D layer is [`src/daynight/Sky.tsx`](src/daynight/Sky.tsx), lazy-loaded behind an error boundary, so the page works without WebGL. Full map in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Key patterns (know these before editing)

- **`night` (0→1)** — a MotionValue computed from how far `#dusk` has scrolled. It drives the sky shader, the stars, text colour and `data-tone="night"` on `.dn`.
- **Phone anchors** — each section says where the glass phone should sit with `data-anchor="x y scale"` (and `data-anchor-m` for phones under 760px). `x`/`y` are in half-viewport units; `y ≥ 1.8` parks it off-screen. The phone blends between visible sections.
- **Text first, 3D second** — the hero `h1` is real text; `Sky` calls `onReady` on its first frame and the text hands over to the 3D marquee. If WebGL fails, the text stays.
- **Reduced motion** — `MotionConfig reducedMotion="user"`, plus `useReducedMotion()` for JS scrolls and the 3D drift.
- **Design tokens** — in [`src/daynight/daynight.css`](src/daynight/daynight.css): day ink `#151714`, night ink `#efe8d8`, amber `#f2b872`, and `--t-*` tone variables that switch under `[data-tone=night]`.

## Conventions

- Strict TS with `noUnusedLocals` + `noUnusedParameters` — **no unused imports/vars** or the build fails.
- 2-space indent, double quotes, named function components, relative imports (the `@/` alias → `src/` also exists).
- Copy style: plain words, short sentences, no em dashes in user-facing text.

## Deploy

Push to `main` → [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes `dist/` to GitHub Pages (user site, served at the domain root). No manual steps. A `404.html` copy of `index.html` is generated.

## Working agreements

- **Commit/push only when the user asks.** This repo's default branch is `main`; the redesign lives on `revamp`.
- **Never add a `Co-Authored-By: Claude` trailer** to commits or PRs.
- **Never publish the phone number.** The web résumé (`public/resume/`) is a copy with it removed; regenerate it the same way if the résumé changes.
- **Verify before claiming done:** run `npm run build` and, for UI changes, the preview/dev server at phone and laptop sizes.
- Keep [`docs/STATE.md`](docs/STATE.md) updated when you finish work so the next agent inherits accurate context.

## Deeper docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — file-by-file map, data flow, design system.
- [`docs/STATE.md`](docs/STATE.md) — current status, open TODOs, decisions (**the resume enabler**).
- [`PRODUCT.md`](PRODUCT.md) — who the site is for and what it must do.
- [`docs/BUILD_SPEC.md`](docs/BUILD_SPEC.md) — the spec of the **old** template site, kept for history only.
