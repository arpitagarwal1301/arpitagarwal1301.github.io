/** Everything the site says lives here. Change words here, not in components. */

export const person = {
  name: "Arpit Agarwal",
  email: "hello@shipronin.com",
  github: "https://github.com/arpitagarwal1301",
  linkedin: "https://www.linkedin.com/in/arpitagarwal1301",
  // A web copy of the résumé without the phone number. Regenerate it whenever the résumé changes.
  resume: "/resume/Arpit_Agarwal_Resume.pdf",
  headline: ["Android lead.", "Maker of Mac and AI tools."],
  /** Spelled in keys on the first screen. Phones show the first word only. */
  spelled: ["ARPIT", "AGARWAL"],
};

/**
 * The four products with a scene of their own, in page order. `lines` is what the page says first,
 * and what it says once the scene has made its point. The scenes themselves are in src/keys/scene.ts.
 */
export const products = [
  {
    id: "ward",
    name: "Wardlume",
    lines: ["Your AI agent is working. Anyone can touch your Mac.", "Locked. The agent keeps going. Try to move a key."],
    action: "Open Wardlume",
    href: "https://wardlume.shipronin.com",
  },
  {
    id: "slop",
    name: "Slop Sensei",
    lines: ["Your AI wrote this. Do you understand it?", "Now you do. Step by step, out loud."],
    action: "Open Slop Sensei",
    href: "https://slopsensei.shipronin.com",
  },
  {
    id: "know",
    name: "Know It",
    lines: ["Every title is hiding something.", "One line. That is all you needed."],
    action: "Open Know It",
    href: "https://knowit.shipronin.com",
  },
  {
    id: "pilot",
    name: "Permission Pilot",
    lines: ["16 Mac permissions. One setup flow."],
    action: "See the code",
    href: "https://github.com/arpitagarwal1301/PermissionPilot",
  },
];

export interface WorkItem {
  name: string;
  note: string;
  href?: string;
  /** Shows this screen standing in the keys. Without one, the keys spell the name. */
  screen?: "quickcrate" | "hoverask";
}

/** The "More work" list. Add, remove or reorder entries freely. */
export const more: { title: string; items: WorkItem[] } = {
  title: "More work",
  items: [
    { name: "QuickCrate", note: "Android, offline", href: "https://github.com/arpitagarwal1301/quickcrate", screen: "quickcrate" },
    { name: "HoverAsk", note: "Mac voice assistant", href: "https://github.com/arpitagarwal1301/hoverask", screen: "hoverask" },
    { name: "Lenskart", note: "2021 to now" },
    { name: "Cybernetyx", note: "2020" },
    { name: "MyGate", note: "2019" },
    { name: "Edelweiss", note: "2016 to 2019" },
    { name: "IIT Kharagpur", note: "2012 to 2016" },
  ],
};

export const contact = {
  title: "Let’s build.",
  /** Keep it true: update it when your calendar changes. */
  text: "One freelance project at a time. I reply within a day.",
  /** Spelled in keys on the last screen. */
  spelled: "HELLO",
};

/** Small prompts in the bottom left corner. */
export const hints = {
  typeName: "Type your name. Go on.",
  typeNameTouch: "Type your name",
  typing: "The keys spell it. Keep typing.",
  locked: "Click or type.",
  lockedTouch: "Tap the keys.",
  stopped: (n: number) => `${n} ${n === 1 ? "touch" : "touches"} stopped. Nothing got through.`,
  enable: "Click Enable.",
  enableTouch: "Tap Enable.",
};
