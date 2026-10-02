// Story film, no voice: the on-screen text tells it. Each line is short enough to read in its beat.
// Every Gamma claim is in its README / user guide.
export const storyEn = {
  problems: {
    paste: 'Every paper, a new chat.',
    check: 'Which chat was that in?',
    notes: 'And your notes? Other apps.',
    familiar: 'Sound familiar?',
  },
  meet: 'Meet Gamma PDF.',
  linked: 'Paper, notes and AI.\nAll linked.',
  columns: ['Paper', 'Notes', 'AI'] as [string, string, string],
  // act 2: until the reference shot is recorded, the figure shot stands in
  figure: { ask: 'Ask about any figure.', cites: 'Answers cite the page.', back: 'One click back to the source.' },
  reference: { ask: 'Ask about a paper it cites.', cites: 'It finds the paper and reads it.', back: 'Every step shown. You never leave the page.' },
  // act 3: notes
  highlight: 'A highlight becomes a note.',
  math: 'A formula editor that keeps up.',
  aiEdit: 'AI-native note editing.',
  collabPicture: 'Edit together.\nPaste a picture, size it.',
  // act 4
  ipadPage: 'On iPad: add a page, draw on it.',
  connections: 'Works with Zotero, Obsidian, Logseq and Notion.',
  pen: 'Write with a pen, on iPad.',
  mcp: 'Your library in Codex\nand Claude Code, over MCP.',
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com',
  availableOn: 'Available on',
  platforms: ['Windows', 'macOS', 'Linux', 'iPad'],
  repo: 'github.com/tim4431/Gamma',
  music: 'Music: “笼中鸟 Caged Wings” · HOYO-MiX',
  // the connections scene (README: import Zotero, Obsidian, Notion; export Zotero, Obsidian; formats)
  apps: { zotero: 'Zotero', obsidian: 'Obsidian', notion: 'Notion', logseq: 'Logseq', importOnly: 'import' },
  formats: [
    { kind: 'pdf', label: 'PDF' }, { kind: 'markdown', label: 'Markdown' }, { kind: 'bibtex', label: 'BibTeX' },
    { kind: 'latex', label: 'LaTeX math' }, { kind: 'image', label: 'Images' }, { kind: 'zip', label: '.zip backup' },
  ] as { kind: 'pdf' | 'markdown' | 'bibtex' | 'latex' | 'image' | 'zip'; label: string }[],
  // little labels drawn inside the animation (the intro's apps carry their real icons and names)
  ui: {
    aiChat: 'ChatGPT', notesApp: 'Obsidian', docsApp: 'Notion', refApp: 'Zotero', chatSearch: 'transport paper…',
    newChat: 'New chat', mcpTag: 'Codex · Gamma plugin (MCP)',
  },
};
export type StoryStrings = typeof storyEn;
