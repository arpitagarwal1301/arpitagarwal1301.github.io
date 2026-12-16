/**
 * Everything the site says lives here. Add, remove or reorder entries and the
 * park redraws itself: one lamp and one board per project, in this order.
 */

export const person = {
  name: "Arpit Agarwal",
  email: "hello@shipronin.com",
  github: "https://github.com/arpitagarwal1301",
  linkedin: "https://www.linkedin.com/in/arpitagarwal1301",
  // A web copy of the résumé without the phone number. Regenerate it whenever the résumé changes.
  resume: "/resume/Arpit_Agarwal_Resume.pdf",
  headline: ["Android engineer.", "Whole apps, shipped."],
  intro:
    "I build and ship native apps end to end. Ten years of Android in product companies, plus Mac and AI products of my own.",
};

export interface Project {
  id: string;
  name: string;
  line: string;
  /** Decides how the screenshot is framed on the board. */
  kind: "phone" | "desktop";
  image: string;
  platform: string;
  version: string;
  released: string;
  href: string;
}

export const projects: Project[] = [
  {
    id: "slopsensei",
    name: "Slop Sensei",
    line: "The code your AI wrote, taught back to you out loud.",
    kind: "desktop",
    image: "/work/slopsensei-lesson.webp",
    platform: "VS Code and JetBrains plugin",
    version: "0.8",
    released: "December 2026",
    href: "https://slopsensei.shipronin.com",
  },
  {
    id: "knowit",
    name: "Know It",
    line: "The answer a YouTube title is hiding, in one line.",
    kind: "desktop",
    image: "/work/knowit-answer.webp",
    platform: "Chrome extension",
    version: "1.2",
    released: "November 2026",
    href: "https://knowit.shipronin.com",
  },
  {
    id: "wardlume",
    name: "Wardlume",
    line: "Lock your Mac. Let the AI agents keep working.",
    kind: "desktop",
    image: "/work/wardlume-ward.webp",
    platform: "macOS, Swift",
    version: "1.9",
    released: "October 2026",
    href: "https://wardlume.shipronin.com",
  },
  {
    id: "quickcrate",
    name: "QuickCrate",
    line: "A whole shopping app that works with no network.",
    kind: "desktop",
    image: "/work/quickcrate-screens.webp",
    platform: "Android, Compose Multiplatform",
    version: "1.0",
    released: "July 2026",
    href: "https://github.com/arpitagarwal1301/quickcrate",
  },
  {
    id: "permissionpilot",
    name: "Permission Pilot",
    line: "Permissions onboarding for Mac apps, ready to drop in.",
    kind: "desktop",
    image: "/work/permissionpilot-wizard.webp",
    platform: "Swift package",
    version: "0.3.1",
    released: "September 2026",
    href: "https://github.com/arpitagarwal1301/PermissionPilot",
  },
  {
    id: "hoverask",
    name: "HoverAsk",
    line: "A voice assistant that floats above your Mac apps.",
    kind: "desktop",
    image: "/work/hoverask-app.webp",
    platform: "macOS, Swift",
    version: "1.2",
    released: "June 2026",
    href: "https://github.com/arpitagarwal1301/hoverask",
  },
];

/** Plaques on the fence, one in each stretch between lamps, oldest first. */
export const milestones = [
  { years: "2012 to 2016", text: "IIT Kharagpur, B.Tech" },
  { years: "2016 to 2019", text: "First Android job, a trading app at Edelweiss" },
  { years: "2019", text: "On-device vision at MyGate" },
  { years: "2020", text: "Camera pipelines and Android TV at Cybernetyx" },
  { years: "2021 to now", text: "Technical lead, Android, at Lenskart" },
  { years: "2026", text: "Building Mac and AI products alone" },
];

/** Notes hidden behind the bushes. Hover or tap a bush to part the leaves. */
export const secrets = [
  "Kotlin and Jetpack Compose",
  "Coroutines, Flow, Hilt",
  "CameraX, ML Kit, NFC",
  "Payments: UPI, cards, wallets",
  "Swift and SwiftUI",
  "Claude Code, Codex, Cursor",
];

export const statement =
  "I take an app from first sketch to the store. Product, design, code and release, with one person accountable for all of it.";

/** Copy for the day-to-night page. Projects come from `projects` above, so the night ring grows with the list. */
/** What a client can hire me for. First drafts: edit freely, the section redraws itself. */
export const services = {
  eyebrow: "(03) Work with me",
  title: ["What I can", "build for you."],
  items: [
    { name: "Android apps, end to end", text: "From the first screen to the Play Store. Kotlin, Compose, payments, camera." },
    { name: "Rescue and modernise", text: "Slow, crashing or stuck on old code. I find out why, fix it, and move it to Compose." },
    { name: "Mac apps and AI tools", text: "Native Swift apps, browser extensions and AI features that ship, not demos." },
    { name: "A second opinion", text: "Architecture and code reviews for your mobile team, or help hiring one." },
  ],
  /** Shown above the contact form. Keep it true: update it when your calendar changes. */
  availability: "Taking on one freelance project at a time. I reply within a day.",
};

export const dayNight = {
  day: {
    eyebrow: "(01) Day job",
    title: ["By day I lead Android", "at Lenskart."],
    text: "Ten years of Android in product companies. I own features from the first sketch to the Play Store, and I care how they feel in the hand.",
  },
  dusk: {
    title: ["After hours,", "I build my own."],
    text: "Mac apps, browser extensions and AI tools. Designed, built and shipped alone.",
  },
  night: { eyebrow: "(02) Night builds" },
  contact: {
    title: ["Got something", "to build?"],
    text: "Tell me what you need. I'll tell you how I'd ship it.",
  },
};
