export interface LoopStep {
  angle: number;
  label: string;
  text: string;
}

export interface FlowCase {
  name: string;
  safe: boolean;
  text: string;
}

export interface BuildNote {
  title: string;
  meta: string;
  link?: { label: string; href: string };
  html: string;
}

export const LOOP_STEPS: LoopStep[] = [
  {
    angle: -90,
    label: 'Talk to users',
    text: 'sit with customers and stakeholders first, before writing a spec or opening an editor.',
  },
  {
    angle: -30,
    label: 'Real problem',
    text: 'separate what people asked for from the bottleneck actually slowing them down.',
  },
  {
    angle: 30,
    label: 'Domain language',
    text: 'agree plain names shared by business and code so nothing drifts between rooms.',
  },
  {
    angle: 90,
    label: 'Design the UI',
    text: 'sketch and prototype the interface directly with no handoff wall between design and code.',
  },
  {
    angle: 150,
    label: 'Build & ship',
    text: 'own the vertical slice from domain contracts and tests through to an observable release.',
  },
  {
    angle: 210,
    label: 'Watch live use',
    text: 'check real usage and feedback, then bring what you learned straight into the next loop.',
  },
];

export const FLOW_CASES: FlowCase[] = [
  {
    name: 'UI copy fix',
    safe: true,
    text: 'reversible and easy to verify, so an agent or self-serve tool can handle it while engineers stay on harder problems.',
  },
  {
    name: 'API contract',
    safe: false,
    text: 'hard to reverse once consumers depend on it, so it stays in human architectural review.',
  },
  {
    name: 'Staging state',
    safe: true,
    text: 'contained and repeatable, better served by a self-serve tool than a queue for engineers.',
  },
  {
    name: 'Data model',
    safe: false,
    text: 'shapes domain boundaries for years, so a person reviews it carefully before anything ships.',
  },
];

export const BUILD_NOTES: Record<string, BuildNote> = {
  roger: {
    title: 'Roger',
    meta: 'Rust · Svelte 5 · Electron',
    link: { label: 'github.com/leondixon/roger ↗', href: 'https://github.com/leondixon/roger' },
    html: `<p>Running one coding agent is a conversation. Running five at once is a coordination problem where most of your time moves to planning, decisions and review.</p>
<p>Roger runs Claude Code and Antigravity agents in isolated git worktrees behind a local Rust backend. Instead of polling ten terminal tabs, every thread stays quiet until it needs a plan approved, a trade-off settled, or finished work reviewed.</p>
<figure><img src="/media/roger-plan.webp" alt="Roger Plan Card with inline questions and diagram beside the orbit" /><figcaption>Plan Cards pair structured specs and diagrams with inline open questions and one-click worktree builds.</figcaption></figure>
<h3>Key engineering choices</h3>
<p>Each thread gets its own git branch and worktree, so parallel builds never collide. Agents can return live HTML mockups, diagrams, diffs, and narrated explainer videos; mockups of Roger itself connect to a throwaway live sandbox for interactive testing before merge.</p>`,
  },
  'video-engine': {
    title: 'Video Engine',
    meta: 'Rust · Metal / wgpu · Kokoro ONNX · Blender',
    html: `<p>Built to produce launch-quality product films from code instead of manual timeline scrubbing. 2D vector scenes and typography render on Metal via vello and skrifa, composited through a 32-sample linear-light motion blur and 7-level bloom pass.</p>
<h3>Beat-locked voice and 3D plates</h3>
<p>Local Rust Kokoro ONNX generates draft voiceover with word-level timings so titles, cards and cuts lock directly to spoken beats. Headless Blender renders feed 3D plates into the same finishing pipeline before H.264/AAC encoding.</p>`,
  },
  octave: {
    title: 'Octave',
    meta: 'Swift · macOS · Whisper / Qwen / Claude',
    html: `<p>A native macOS menu-bar voice dictation app built for speed and zero cloud lock-in. Audio transcribes locally and passes through either a warm local llama-server (Qwen 2.5 7B) or a warm Claude CLI / Gemini ACP worker for ~0.45s cleanup.</p>
<h3>Built for everyday ergonomics</h3>
<p>Includes a responsive floating HUD meter, custom technical vocabulary so domain terms transcribe cleanly, per-stage latency benchmarks, and local re-signing to keep macOS accessibility permissions intact across updates.</p>`,
  },
};

export const OCTAVE_SPEECH_ENVELOPE: number[] = [
  0.10, 0.22, 0.56, 0.84, 0.70, 0.42, 0.88, 0.96, 0.64, 0.30, 0.14, 0.08,
  0.16, 0.48, 0.78, 0.92, 0.62, 0.50, 0.80, 0.68, 0.34, 0.18, 0.08, 0.08,
  0.26, 0.66, 0.94, 0.74, 0.52, 0.82, 0.60, 0.28, 0.12, 0.08, 0.10, 0.08,
];
