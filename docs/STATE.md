# Project state

> Living status doc — the "where things stand" handoff for the next agent/session.
> **Keep this updated when you finish work.** Verify against `git log` + the code; treat dates as written, not current.

_Last updated: 2026-12-17_

## Status: the keyboard site is live

- **Live (`main`):** the keyboard site at https://arpit.shipronin.com, built from a mockup the user approved. The old Day/Night page is in `parked/day-night/`.
- **Scenes:** hero → Wardlume (open, then locked) → Slop Sensei → Know It → Permission Pilot (dark to daylight) → More work → Contact.
- **Checked:** production build; every scene against the mockup at 1440×900 and 390×844; resize, scroll, typing, menu and the page without WebGL, in Chrome on a Mac.

## Open TODOs

1. The Permission Pilot window is a redraw in `scene.ts` (`wizard`). The user should check it matches the app.
2. The user tried it on their own phone and found it okay. Also checked in iPhone Safari (simulator). Not checked: Firefox, a mid-range Android.
3. The user is choosing a very subtle water-swirl sound for cursor movement. Nothing goes in until they pick a sample.

## Key decisions & rationale

- **Products are part of the scene**, not pictures beside an effect. The user rejected the latter.
- **One scroll per scene, following the hand.** Scrubbing got people stuck halfway; a timer alone felt wrong.
- **No sound.**
- **Phones get a lighter scene and load in steps** (see Phones in `ARCHITECTURE.md`). The first version hid the words behind a black cover for 6.8 s on slow 4G and was unusable on phones.
- **The Know It clip is a real recording.** It shows two YouTubers' thumbnails. A drawn version without people was made and the user chose the original.
- **Plain three.js, not react-three-fiber.** The approved mockup was written that way, and nothing in the scene is React state.
- **Static OG tags in `index.html`.** Social crawlers don't run JS.
- **GitHub Pages via Actions**, Vite `base` `/` (user site at the domain root).

## Conventions & preferences (enforced)

- **Never** add a `Co-Authored-By: Claude` trailer to commits/PRs.
- **Commit/push only when the user asks.**
- **Never publish the phone number.**
- Strict TS (no unused imports/vars). 2-space, double quotes, named components.

## Resuming on a new machine / agent

- `npm install` first. The site needs nothing else to run/build.
- Repo + Pages operations use the **`gh` CLI** — run `gh auth login` if not authenticated. No tokens/secrets are stored in the repo.
- Conversation history doesn't transfer; decisions live here + in `git log`.
