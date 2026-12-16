# Project state

> Living status doc — the "where things stand" handoff for the next agent/session.
> **Keep this updated when you finish work.** Verify against `git log` + the code; treat dates as written, not current.

_Last updated: 2026-12-16_

## Status: the keyboard site is built on `work/keyboard-site`; not committed, not live

- **Live (`main`):** the Day job / Night builds page at https://arpit.shipronin.com. Visitors did not like it.
- **`work/keyboard-site`:** the new site, built from a mockup the user approved. The old page is in `parked/day-night/`.
- **Scenes:** hero → Wardlume (open, then locked) → Slop Sensei → Know It → Permission Pilot (dark to daylight) → More work → Contact.
- **Checked:** production build; every scene against the mockup at 1440×900 and 390×844; resize, scroll, typing, menu and the page without WebGL, in Chrome on a Mac.

## Open TODOs

1. User to review the local site, then commit, merge and go live.
2. **Before going live:** the Know It clip shows two YouTubers' faces. Record one without them.
3. **Before going live:** the Permission Pilot window is a redraw in `scene.ts` (`wizard`). The user should check it matches the app.
4. `public/og.jpg`, the title and the description in `index.html` still say "Android engineer. Whole apps, shipped."
5. Not checked: a real phone, Safari, Firefox, a mid-range Android.

## Key decisions & rationale

- **Products are part of the scene**, not pictures beside an effect. The user rejected the latter.
- **One scroll per scene, following the hand.** Scrubbing got people stuck halfway; a timer alone felt wrong.
- **No sound.**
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
