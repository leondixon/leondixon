export interface DocEntry {
  id: string;
  kind: 'Work' | 'Writing';
  title: string;
  sub: string;
  meta: string;
  lede: string;
  repoUrl?: string;
  repoLabel?: string;
  body: string;
}

export interface CraftLink {
  id: string;
  title: string;
  sub: string;
  words: string;
}

export const SITE = {
  name: 'Leon Dixon',
  status: 'Currently building Roger',
  email: 'me@leondixon.com',
  githubUrl: 'https://github.com/leondixon',
  githubHandle: 'leondixon',
  bioHtml:
    'I’m a product engineer working the whole way down, from Rust runtimes and agent worktrees to <em>how software feels in the hand</em>: quick to answer, easy to interrupt, and quiet when you’re thinking.'
};

export const PROJECTS: DocEntry[] = [
  {
    id: 'roger',
    kind: 'Work',
    title: 'Roger',
    sub: 'Your coding agents, in orbit',
    meta: 'Rust · Svelte 5 · Electron',
    lede: 'A desktop app for running many coding agents at once without losing track of them.',
    repoUrl: 'https://github.com/leondixon/roger',
    repoLabel: 'github.com/leondixon/roger',
    body: `<p>Running one coding agent is a conversation. Running six is a coordination problem, and most of the work moves to planning and review. Roger runs Claude Code and Antigravity agents in isolated git worktrees, and surfaces them only when there is something real for you to decide.</p>
    <figure>
      <div class="fig media"><img src="/media/roger-orbit.webp" alt="Roger's 2.5D orbit: repos as planets and coding agents circling them, holding up signs when they need input." loading="lazy" /></div>
      <figcaption>Every planet is a repo. Every robot is an agent. When one needs a plan approved, a decision, permission, or a review, it holds up a sign.</figcaption>
    </figure>
    <h3>One card for each thing that needs you</h3>
    <p>Instead of juggling ten terminal tabs, each pause turns into a focused card — Plan, Decision, Permission, Results, or Review. For real changes, agents write a plan first with inline open questions and companion diagrams or prototypes so you align before any code is written.</p>
    <figure>
      <div class="fig media"><img src="/media/roger-plan.webp" alt="A Roger Plan Card with a flow diagram and inline questions open beside the orbit." loading="lazy" /></div>
      <figcaption>Plan Cards pair structured specs and diagrams with inline open questions, side-chat threads, and one-click worktree execution.</figcaption>
    </figure>
    <h3>Work you can look at, not just read</h3>
    <p>Agents hand back live HTML mockups, diagrams, screenshots, narrated showcase videos, and risk-ranked review guides. On macOS, mockups of Roger itself can connect to a live throwaway sandbox so you can click through changes before shipping a line.</p>
    <h3>Local-first Rust core</h3>
    <p>Orchestration, git worktree management, Linear and Slack integrations, compute-aware video rendering, and SQLite state all live in a local Rust backend, keeping the Svelte 5 desktop UI fast and keyboard-first.</p>`
  }
];

export const WRITING: DocEntry[] = [];

export const CRAFT_ITEMS: CraftLink[] = [
  {
    id: 'tabs',
    title: 'Tabs and a drawer',
    sub: 'Springs that survive interruption',
    words: 'spring velocity interrupt animation'
  },
  {
    id: 'keys',
    title: 'Keyboard explorer',
    sub: 'Every shortcut here, and why',
    words: 'shortcuts focus keys'
  },
  {
    id: 'polish',
    title: 'Before and after',
    sub: 'One card, four small corrections',
    words: 'polish optical alignment radius'
  }
];
