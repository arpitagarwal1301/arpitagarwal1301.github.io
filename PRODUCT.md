# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Astro static site, deployed to GitHub Pages by the existing Actions workflow. Chosen because the page must be readable as plain HTML by crawlers and link previews, and needs almost no JavaScript. Replaces the Vite + React single-page app.

## Users

1. **People who might hire Arpit for freelance or consulting work** (primary). Founders, product leads and engineering managers who need mobile or AI-enabled product work done. They arrive from a referral, LinkedIn, or one of his GitHub repos, and want to know quickly whether he can take their problem end to end.
2. **People looking for his tools** (secondary). Developers who run AI coding agents on a Mac, macOS app developers, and YouTube viewers. They want to know what a tool does and how to install it.
3. **Recruiters and interviewers** (minor). Not a design target. They get a résumé download and a short experience section, nothing more.

## Product Purpose

Arpit Agarwal's personal site. It should make a visitor confident that he ships complete, working native products, and give them one obvious way to start a conversation about a project. Success is an inbound email about freelance or consulting work; second to that, an install of one of his tools.

## Positioning

A senior Android engineer with 10+ years in product companies who also designs and ships complete native products on his own, using AI coding agents, and owns product direction, UX and verification himself. The proof is public and installable: the tools are on GitHub and Homebrew.

## Operating Context

- Visitors usually come from a GitHub repo, the GitHub profile README, or LinkedIn, and spend about a minute.
- The tools are installed through Homebrew, direct downloads, the Chrome Web Store flow, or a Swift package.
- Wardlume has its own site at wardlume.github.io; Know It has getknowit.github.io.

## Capabilities and Constraints

- One uncluttered page is the stated preference ("keep it non cluttered").
- It must be catchy, with a clear wow factor, and a founder or developer must understand who Arpit is and what he does at a glance (stated after the first design round, which he found flat). Simple is fine; forgettable is not.
- Contact is by email (arpitvinshu@gmail.com). No phone number on the site.
- Lenskart work is described at a high level only: role, team-lead scope, and areas owned. No metrics, scale figures, or payment-provider specifics from the résumé.
- linkedinbot is dropped from the site.
- The old site's stats ("12+ years", "10+ projects", "100% satisfied clients") were template clutter and are not facts. Experience is "10+ years".
- No client list, testimonials, pricing or availability calendar exist; do not invent them.
- Undecided: whether to name specific freelance services or leave the offer general.

## Brand Commitments

- Name: Arpit Agarwal. GitHub profile headline: "Mobile + AI Engineer".
- No existing visual identity is binding; the current dark template look is being replaced.

## Evidence on Hand

Projects (all public on GitHub under arpitagarwal1301 unless noted):

- **Wardlume** — macOS menu-bar app that locks keyboard, mouse and trackpad while the screen stays visible, so AI agents can run unattended. Touch ID and Apple Watch unlock. Site: wardlume.github.io. Homebrew tap.
- **PermissionPilot** — drop-in SwiftUI onboarding and permissions flow for non-App Store macOS apps; 16 permissions, zero dependencies. Used by Wardlume.
- **HoverAsk** — native macOS floating voice assistant; routes to logged-in CLI accounts, local models, or bring-your-own-key providers.
- **Know It** (repo `youtube-summary`) — Chrome extension that answers a YouTube title's question in one line with a timestamp. Site: getknowit.github.io.
- **QuickCrate** — Android-first Compose Multiplatform quick-commerce demo: offline catalog, persistent cart, payment-failure recovery, Room-backed orders. Eight screenshots in the repo's `docs/images/`.
- **Synced Moments** — Android-first offline photo gallery concept with explicit backup states; private pre-release.

Career (from the 2026 résumé, high-level use only):

- Technical Lead, Android — Lenskart, Feb 2021 to present. Leads a team of Android engineers; owns the cart-to-post-order, checkout, payments and Home Try-On areas; Compose migration; card scanner taken from idea to release.
- Principal Product Engineer 2, Android — Cybernetyx, 2020. CameraX with native image processing; Android TV.
- Software Developer 2, Android — MyGate, 2019. On-device ML kiosk app.
- Software Developer 2, Android — Edelweiss Broking, 2016 to 2019. Mobile trading app.
- B.Tech (Hons.), IIT Kharagpur, 2012 to 2016.

Other: résumé PDF (to be copied into the site), two public LinkedIn recommendations (not yet cleared for quoting), product images in each repo.

Absent: client work samples, testimonials cleared for use, usage numbers for the tools beyond GitHub stars.

## Product Principles

1. Show the working product, not adjectives about the person.
2. One clear ask: start a conversation about a project.
3. Every claim is checkable: a repo, an install command, a real screenshot.
4. Less on the page beats more; cut anything that does not help a visitor decide.
5. The career is context and credibility, not the headline.

## Accessibility & Inclusion

Respect reduced-motion preferences, keep text contrast at WCAG AA, and make the page fully usable with a keyboard and on a phone.
