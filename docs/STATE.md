# Project state

> Living status doc — the "where things stand" handoff for the next agent/session.
> **Keep this updated when you finish work.** Verify against `git log` + the code; treat dates as written, not current.

_Last updated: 2026-11-26_

## Status: 🚧 revamp on branch `revamp` (nothing committed yet; `main` and the live site are untouched)

- **Live (`main`):** the Day job / Night builds page, served at https://arpit.shipronin.com.
- **`revamp`:** the "Day job / Night builds" page is the whole site. Template code, Tailwind, GSAP, hls.js and the router are gone. `npm run build` is green.
- **Sections:** hero (text headline that hands over to a 3D marquee behind a glass phone) → Day job (skills, résumé download, timeline) → Dusk (sky turns) → Night builds (3D ring of projects) → Work with me (4 services) → Contact (availability line, Email me, copyable address, LinkedIn, GitHub).
- **Calls to action:** "Start a project" (header and hero) scrolls to `#contact`. Contact offers `mailto:` with a subject, plus the address as a long-pressable link and a Copy button (Clipboard API, then `execCommand`, then select-for-manual-copy).
- **Résumé:** `public/resume/Arpit_Agarwal_Resume.pdf` is the 2026 Android résumé with the phone number removed (PyMuPDF redaction from `../ai-projects/cv/resumes/`). Regenerate it the same way when the résumé changes.
- **Resilience:** `Sky` is lazy and inside an error boundary; tested with WebGL disabled (text headline stays, night background still turns navy).
- **Link preview:** new `public/og.png` (1200×630) and freelance-leaning description in `index.html`.
- **Parked directions:** moved out of the build to `parked/` (`apple-style/`, `drive-and-park/` with the map journey, night park and their models).
- **Product brief:** `PRODUCT.md`. Positioning: freelance/consulting first, tool users second, a small résumé presence.
- **Inspiration study:** daikifujita.com was cloned for study only in `../ai-website-cloner` (branch `study/daikifujita`). Never copy its code or assets here.

## Open TODOs

1. **User to confirm copy:** the `services` items and the availability line in `src/content.ts` are first drafts ("Taking on one freelance project at a time. I reply within a day.").
2. Real-device check: smoothness of the glass phone on a mid-range Android, and reduced-motion behaviour.
3. Commit `revamp`, review, then merge to `main` to go live.
4. (Optional) Delete `parked/` once nobody wants the old directions.
5. (Optional) Analytics, to see whether visitors reach Contact.
6. (Optional) Bump CI to Node 22 in `.github/workflows/deploy.yml`.

## Key decisions & rationale

- **Words in `src/content.ts`, layout in `src/daynight/`.** New projects or services are data, not code.
- **Text before 3D.** three.js is about 250 KB gzipped, so the page never depends on it: lazy load, error boundary, real `h1`.
- **"Start a project" scrolls to Contact instead of opening mail.** `mailto:` silently does nothing on devices without a mail app.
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
