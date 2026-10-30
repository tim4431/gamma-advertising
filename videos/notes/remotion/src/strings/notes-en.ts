// Notes film, English: every word drawn on screen. The apps the scenes draw (the notes app, the share sheet, the
// terminal) keep an English interface in both languages, as the recordings of Gamma do; the story's words are translated.
export type CaptionKey =
  | 'scattered' | 'locked' | 'markdown' | 'roundTrip' | 'ntb' | 'asWere' | 'keepEditing' | 'goodnotes'
  | 'latex' | 'dictate' | 'transcribe' | 'openSource' | 'hostage';

export type NotesText = {
  /** one caption per beat of the story; their times are the cut's (cut.ts CUES) */
  captions: Record<CaptionKey, string>;
  captionSpacing: number;
  /** the opening's apps and, one per app, what locks its notes in */
  hook: { lockTags: string[]; apps: string[] };
  roundTrip: { vault: string; notion: string; into: string; out: string; same: string };
  openSource: { server: string; running: string; badges: { title: string; sub: string }[]; repo: string; formats: string };
  end: { tagline: string; url: string; repo: string; music: string };
};

export const notesEn: NotesText = {
  captions: {
    scattered: 'Your notes, scattered across apps',
    locked: 'Pay to keep editing, pay to sync your devices',
    markdown: 'Markdown that renders as you type',
    roundTrip: 'Obsidian and Notion, in and out, nothing lost',
    ntb: 'Export .ntb from Notability, share it to Gamma',
    asWere: 'Handwriting, text and pictures, as they were',
    keepEditing: 'Keep editing: erase, turn a picture',
    goodnotes: 'GoodNotes too',
    latex: 'One click: handwritten math to LaTeX',
    dictate: 'Say it, and AI rewrites the paragraph',
    transcribe: 'Recordings, transcribed into notes',
    openSource: 'Open source, host it yourself',
    hostage: 'Your notes, never held hostage by paid software',
  },
  captionSpacing: -0.6,
  hook: { lockTags: ['Subscribe to keep editing', 'Sync across devices: subscribe', 'Your data lives on their cloud'], apps: ['Handwriting app', 'Markdown app', 'Blocks app'] },
  roundTrip: { vault: 'Obsidian vault', notion: 'Notion export', into: 'In', out: 'Out', same: 'Identical · 0 lines changed' },
  openSource: {
    server: 'your-server — bash',
    running: 'Gamma is running on your server',
    badges: [
      { title: 'Open source', sub: 'AGPL-3.0, every line on GitHub' },
      { title: 'Self-hosted', sub: 'Every device in sync, no subscription' },
      { title: 'Your data', sub: 'Plain files, out in any format' },
    ],
    repo: 'github.com/tim4431/gamma',
    formats: 'Take your notes anywhere',
  },
  end: {
    tagline: 'Notes that stay yours',
    url: 'gammapdf.com',
    repo: 'github.com/tim4431/gamma',
    music: 'Music: “Believer (short version)” by BreakzStudios · Pixabay',
  },
};
