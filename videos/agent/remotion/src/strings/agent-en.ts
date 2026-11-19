// The agent film, English: every word drawn on screen. The recordings keep Gamma's English interface in both
// languages, and so do the apps the scenes draw (the file manager, the browser, the terminal); the story's words are
// translated.
export type CaptionKey =
  | 'scattered' | 'again' | 'whyUpload' | 'simulation' | 'openWith' | 'explorer'
  | 'texAsk' | 'texDone' | 'pdfAsk' | 'pdfDone' | 'figAsk' | 'figDone' | 'inbox'
  | 'devices' | 'ipadAsk' | 'ipadDone' | 'whyNot' | 'yours';

export type Row = { what: string; them: string; us: string };
export type AgentText = {
  /** one caption per beat of the story; their times are the cut's (cut.ts CUES). Each demo has two: what is asked
   *  while it is asked, then what Codex did once it shows. */
  captions: Record<CaptionKey, string>;
  captionSpacing: number;
  hook: { overleaf: string; reader: string; folder: string; chat: string; actions: string[] };
  meet: { meet: string; line: string };
  local: { path: string; menu: string[]; openWith: string; items: string; upload: string; copied: string; left: string[];
    stays: string; env: string[]; ran: string[] };
  devices: { server: string; serverSub: string; pc: string; pcSub: string; laptop: string; ipad: string; phone: string;
    ask: string; working: string };
  vs: { title: string; them: string; us: string; rows: Row[]; footer: string; note: string };
  end: { tagline: string; url: string; repo: string; music: string };
};

export const agentEn: AgentText = {
  captions: {
    scattered: 'Paper in Overleaf, data on your disk, AI in another tab',
    again: 'A figure changes: upload, download, copy, paste',
    whyUpload: 'Why not upload the whole project?',
    simulation: 'Its figures come from a simulation only your computer can run',
    openWith: 'So Gamma opens the folder right where it is',
    explorer: 'The LaTeX, the scripts, the figures: one file explorer',
    texAsk: 'Select the empty section, say what goes there, tick “Send to Codex”',
    texDone: 'Codex, on your computer, writes it into outlook.tex',
    pdfAsk: 'Or mark a sentence in the PDF and ask for a citation',
    pdfDone: 'Codex edits the .tex and rebuilds: [2, 3] is in',
    figAsk: 'Box part of a figure and say what it needs',
    figDone: 'Codex reruns simulate.py and redraws the figure',
    inbox: 'Each reply also lands in your Inbox',
    devices: 'Your own Gamma server links LAB-PC to all your devices',
    ipadAsk: 'On the iPad, ask Codex on LAB-PC',
    ipadDone: 'LAB-PC edits and rebuilds; the iPad shows the new PDF',
    whyNot: 'Side by side with Overleaf',
    yours: 'Open source, and free to host yourself',
  },
  captionSpacing: -0.6,
  hook: {
    overleaf: 'Overleaf',
    reader: 'Jaksch2000.pdf',
    folder: 'blockade-paper › data',
    chat: 'AI chat',
    actions: ['Upload', 'Download', 'Copy', 'Paste'],
  },
  meet: { meet: 'Meet', line: 'Where a comment on your paper becomes the edit' },
  local: {
    path: 'Papers › blockade-paper',
    menu: ['View', 'Sort by', 'New', 'Open in Terminal', 'Properties'],
    openWith: 'Open with Gamma',
    items: '9 items',
    upload: 'Upload',
    copied: 'A copy of the files',
    left: ['your Python environment', 'its packages', 'the simulation’s data'],
    stays: 'stay behind',
    env: ['conda env “rydberg”', 'numpy · matplotlib', 'data/'],
    ran: ['solving the two-atom Schrödinger equation', 'V/h = 210 MHz, 600 time steps', 'wrote figures/rabi.png'],
  },
  devices: {
    server: 'Your Gamma server',
    serverSub: 'a NAS, a VPS, a lab machine',
    pc: 'LAB-PC',
    pcSub: 'the folder on disk',
    laptop: 'Laptop',
    ipad: 'iPad',
    phone: 'Phone',
    ask: 'Give the measured ratio in the abstract',
    working: 'Codex is working…',
  },
  vs: {
    title: 'Overleaf vs Gamma',
    them: 'Overleaf',
    us: 'Gamma',
    rows: [
      { what: 'Your project', them: 'On overleaf.com’s servers', us: 'A folder on your disk: git, any editor' },
      { what: 'Figures from code', them: 'Rerun on your computer, then upload each new image', us: 'Your agent reruns them, nothing to upload' },
      { what: 'Compiling', them: 'Their servers; 10 s per compile on the free plan', us: 'Your own TeX, offline too' },
      { what: 'AI', them: 'AI Assist, a paid add-on', us: 'The Codex or Claude Code you already use' },
      { what: 'Git', them: 'Git and GitHub sync on paid plans', us: 'It is your repository' },
    ],
    footer: '',   // the caption says it (open source, free to host yourself)
    note: 'Overleaf: its plans and help pages on overleaf.com, November 2026',
  },
  end: {
    tagline: 'Comment anywhere. Your computer does the work.',
    url: 'gammapdf.com',
    repo: 'github.com/tim4431/gamma',
    music: 'Music: Kawai Kitsune by Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0',
  },
};
