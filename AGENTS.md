# AGENTS.md — project guide for AI coding agents

> Canonical context file for any AI agent (Claude Code, Codex, Cursor, …) working in this repo.
> `CLAUDE.md` imports this file; `.cursorrules` points here. Keep this the single source of truth.

**What:** A single-page portfolio for **Arpit Agarwal**, Android lead taking freelance work, with Mac and AI products of his own. The page is a sea of 3D keycaps that ripples under the cursor, with each product standing in it as a lit screen.
**Live:** https://arpit.shipronin.com · **Repo:** https://github.com/arpitagarwal1301/arpitagarwal1301.github.io

---

## 🚦 Onboarding ritual (read this first)

When the user says something like *"I want to read and understand the project first then I will give you a task"* — **do not change anything yet.** Instead:

1. Read, in order: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) → [`docs/STATE.md`](docs/STATE.md) → [`PRODUCT.md`](PRODUCT.md).
2. Skim [`src/content.ts`](src/content.ts) (all the words) and [`src/keys/KeyboardPage.tsx`](src/keys/KeyboardPage.tsx) (section order).
3. Reply with a short summary of: **what the project is**, **its architecture**, and **current state + open TODOs** (from `docs/STATE.md`).
4. Then **wait** for the user's task. Verify any doc claim against the code / `git log` before acting — docs can drift.

---

## Stack

React 18 · Vite 6 · TypeScript (strict) · three.js · Archivo with its width axis (fontsource). Plain CSS, no Tailwind.

## Commands

```sh
npm install        # first time (also: gh auth login, if using gh)
npm run dev        # dev server → http://localhost:5173
npm run build      # tsc -b && vite build  → dist/   (this is the source-of-truth check)
npm run preview    # serve the production build
npm run typecheck  # tsc -b --noEmit
```

## 🥇 Golden rule: words live in one file

All copy lives in **[`src/content.ts`](src/content.ts)**: `person`, `products` (the four with a scene of their own), `more` (the More work list, any number), `contact` and `hints`. Change words there, not in components. A new entry in `more` needs no code. A new full scene also needs a screen in `scene.ts` and a stop in `timeline.ts`.

The browser title, description and link-preview (OG/Twitter) tags are static in [`index.html`](index.html), because crawlers don't run JS. The preview image is `public/og.jpg` (JPEG keeps it under WhatsApp's ~600 KB preview limit).

## Architecture at a glance

`src/main.tsx` → `App.tsx` → [`src/keys/KeyboardPage.tsx`](src/keys/KeyboardPage.tsx): hero → Wardlume → Slop Sensei → Know It → Permission Pilot → More work → Contact.

The 3D is [`src/keys/scene.ts`](src/keys/scene.ts), lazy-loaded, so the page works without WebGL. Full map in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Key patterns (know these before editing)

- **One scroll, one scene.** The scroll follows the hand and always finishes the scene. Never tie the picture to the scrollbar.
- **`startScene({ canvas, signal, stop, onReshape })`** owns the canvas and changes classes and hints in the page. Pass `signal` to every listener you add.
- **The water must fill the window** at every shape, also after a resize. Check by opening narrow, then widening.
- **No sound.** Tried twice and rejected.
- **Design tokens** are in [`src/keys/keys.css`](src/keys/keys.css): `:root` for night, `body.lite` for daylight.

## Conventions

- Strict TS with `noUnusedLocals` + `noUnusedParameters` — **no unused imports/vars** or the build fails.
- 2-space indent, double quotes, named function components, relative imports (the `@/` alias → `src/` also exists).
- Copy style: plain words, short sentences, no em dashes in user-facing text.

## Deploy

Push to `main` → [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes `dist/` to GitHub Pages (user site, served at the domain root). No manual steps. A `404.html` copy of `index.html` is generated.

## Working agreements

- **Commit/push only when the user asks.** Pushing to `main` deploys the live site.
- **Never add a `Co-Authored-By: Claude` trailer** to commits or PRs.
- **Never publish the phone number.** The web résumé (`public/resume/`) is a copy with it removed; regenerate it the same way if the résumé changes.
- **Verify before claiming done:** run `npm run build` and, for UI changes, the preview/dev server at phone and laptop sizes.
- Keep [`docs/STATE.md`](docs/STATE.md) updated when you finish work so the next agent inherits accurate context.

## Deeper docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — file-by-file map, data flow, design system.
- [`docs/STATE.md`](docs/STATE.md) — current status, open TODOs, decisions (**the resume enabler**).
- [`PRODUCT.md`](PRODUCT.md) — who the site is for and what it must do.
- [`docs/BUILD_SPEC.md`](docs/BUILD_SPEC.md) — the spec of the **old** template site, kept for history only.
