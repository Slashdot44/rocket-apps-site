/**
 * All copy lives here, separate from presentation.
 * Text is taken 1:1 from the Figma file "Home · Desktop 1440" / "Home · Mobile 390".
 */

export const site = {
  name: 'Rocket.app',
  url: 'https://rocket.app',
  email: 'hello@rocket.app',
  title: 'Rocket.app — From idea to working product in 100 days',
  description:
    'Rocket.app is one team for discovery, design and engineering. We help startups and scale-ups launch a product their users can actually use, in 100 days.',
};

export const nav = [
  { label: 'Services', href: '#services', menu: true },
  { label: 'How we work', href: '#how-we-plan' },
  { label: 'About', href: '#one-team' },
];

export const services = [
  {
    id: 'launch',
    title: '100-Day Product Launch',
    body: 'From idea to a working product your users can use. Discovery, design and engineering in one 100-day programme.',
    day: 100,
  },
  {
    id: 'discovery',
    title: 'Product Discovery',
    body: 'Not ready to build yet? Define the problem, the users and the scope, with a plan you can take anywhere.',
    day: 24,
  },
  {
    id: 'evolution',
    title: 'Product Evolution',
    body: 'Already launched? We keep improving, extending and optimising the product after day 100.',
    day: 1,
  },
] as const;

export const hero = {
  eyebrow: 'Product studio · Discovery, design, engineering',
  title: ['From idea', 'to working', 'product in', '100 days.'],
  lead: 'Rocket.app is one team for discovery, design and engineering. We help startups and scale-ups launch a product their users can actually use.',
  primary: 'Book an intro call',
  secondary: 'See how we plan 100 days',
  day: 62,
};

export const whoFor = {
  eyebrow: 'Who it’s for',
  title: 'For teams with a real product opportunity and not enough people to build it.',
  lead: 'You’ve validated the problem. Maybe there’s an MVP, maybe a product that needs a major release. What’s missing is a team that can take it from first decisions to deployment, with the same people all the way through.',
  triggers: [
    'A market window that won’t wait',
    'A product that has outgrown its first version',
    'A deadline your team can’t cover',
    'A new product line next to the core business',
  ],
};

export const day100 = {
  eyebrow: 'Day 100',
  title: 'What you get on day 100.',
  lead: 'A working product: usable, deployed, and in the hands of the people it was built for. One core journey works end to end, agreed with you before day 1.',
  checks: [
    'Deployed and running in production',
    'Used by the people it was built for',
    'One core journey working end to end',
  ],
  note: 'It won’t be every feature on your roadmap. It will be the part your users need first, with the decisions behind it written down.',
  photoTag: 'Day 001 · Kick-off',
  photoCaption: 'Day 001 / 100 · Kick-off',
  photoAlt: 'A kick-off conversation: two people talking across a table in a sunlit studio.',
};

export type Stage = { name: string; from: number; to: number; body: string };

export const stages: Stage[] = [
  { name: 'Discovery', from: 1, to: 15, body: 'Business goals, users, requirements and scope. We write down what we’re building and what we’re leaving out.' },
  { name: 'Design', from: 16, to: 35, body: 'UX, UI and a clickable prototype that real users try before anything is built.' },
  { name: 'Build', from: 36, to: 85, body: 'Engineering, integration and testing, with a working build you can see every sprint.' },
  { name: 'Launch', from: 86, to: 100, body: 'Final validation, deployment and handover.' },
];

export const plan = {
  eyebrow: 'How we plan',
  title: '100 days, planned in 4 stages.',
  note: 'The numbers are a starting plan. We adjust them in discovery, once we know your scope and starting point.',
  link: 'See how we work',
};

/** Project board (dot-matrix display) — Figma "Led matrix". Tone sets the LED colour:
 *  done = Nebula, now = Ion, next = Starlight. Status follows the hero calendar (today = day 62). */
export const milestones = [
  { day: 1, label: 'KICK-OFF', status: 'DONE', tone: 'done' },
  { day: 14, label: 'FIRST DEMO', status: 'DONE', tone: 'done' },
  { day: 42, label: 'FIRST USERS', status: 'DONE', tone: 'done' },
  { day: 62, label: 'USER TESTS', status: 'NOW', tone: 'now' },
  { day: 70, label: 'BETA', status: 'ON TIME', tone: 'next' },
  { day: 100, label: 'LAUNCH', status: 'ON TIME', tone: 'next' },
] as const;

export const rail = 'Discovery 1–15 · Design 16–35 · Build 36–85 · Launch 86–100';

export const oneTeam = {
  eyebrow: 'Day 009 / 100 · Discovery',
  title: 'One team from day 1 to day 100.',
  lead: 'The people who interview your users are the people who design the product and the people who build it. You talk to them directly, every week.',
  alt: 'People crossing a zebra crossing, seen from above in black and white.',
};

export const servicesSection = {
  eyebrow: 'Services',
  title: 'Three ways to start.',
  lead: 'Start with discovery, run the full 100 days, or keep a live product moving. The same team either way.',
  link: 'Learn more',
};

export const cta = {
  eyebrow: 'Day 000 · First call',
  title: ['Got a product', 'that needs to exist?'],
  lead: 'Tell us about the problem. On the first call we’ll ask about your users, your timeline and who makes decisions, and tell you whether a 100-day plan fits.',
  button: 'Book an intro call',
};

export const footer = {
  blurb: 'From idea to working product in 100 days. One team. One clear process. A product built around real people.',
  columns: [
    { title: 'Services', links: [
      { label: '100-Day Product Launch', href: '#services' },
      { label: 'Product Discovery', href: '#services' },
      { label: 'Product Evolution', href: '#services' },
    ] },
    { title: 'Company', links: [
      { label: 'How we work', href: '#how-we-plan' },
      { label: 'About', href: '#one-team' },
      { label: 'Careers', href: '#careers', placeholder: true },
    ] },
    { title: 'Connect', links: [
      { label: 'LinkedIn', href: '#linkedin', placeholder: true },
      { label: 'Founder on LinkedIn', href: '#founder', placeholder: true },
      { label: 'hello@rocket.app', href: 'mailto:hello@rocket.app' },
    ] },
    { title: 'Legal', links: [
      { label: 'Privacy policy', href: '#privacy', placeholder: true },
      { label: 'Cookies', href: '#cookies', placeholder: true },
      { label: 'Company details', href: '#company', placeholder: true },
    ] },
  ],
  copyright: '© 2026 Rocket.app',
  region: 'UK & Europe · English',
};

export const contactHref = `mailto:${site.email}?subject=${encodeURIComponent('Intro call')}`;

/** 04c Photo board (Figma "KV 2A · Landscape · Project board", Promo page) */
export const photoBoard = {
  eyebrow: 'Project board · Fintech onboarding',
  title: 'Every milestone\non the board.',
  items: [
    { img: 'board-kickoff', tag: 'Day 001 · Kick-off', alt: 'Two people talking across a table in a café, seen through a window.' },
    { img: 'board-demo', tag: 'Day 014 · First Demo', alt: 'A person pushing open a huge hangar door, light pouring through the gap.' },
    { img: 'board-users', tag: 'Day 042 · First Users', alt: 'People crossing a wide zebra crossing, seen from above.' },
    { img: 'board-tests', tag: 'Day 062 · User Tests', alt: 'Black-and-white photo of a person showing something on a laptop during a meeting.' },
  ],
} as const;
