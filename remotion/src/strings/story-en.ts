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
  reference: { ask: 'Click a highlight. Ask about the papers it cites.', cites: 'It finds all three, reads them and compares.', back: 'Every step shown. You never leave the page.' },
  // act 3: notes
  highlight: 'Annotate your PDF.',
  math: 'A formula editor that keeps up.',
  aiEdit: 'AI-native note editing.',
  collabPicture: 'Edit together.',
  // act 4
  ipadPage: 'Add a page, draw on it.',
  connections: 'Works with Zotero, Obsidian, Logseq and Notion.',
  pen: 'Write with a pen, on iPad.',
  mcp: 'Your library in ChatGPT, Claude\nor Codex, over MCP.',
  // the MCP scene: ChatGPT with Gamma as its connector (user guide: any MCP client can search and read papers,
  // notes, highlights and PDF text); the four papers are the film's paper and the three it cites (refs 3-5)
  mcpScene: {
    prompt: 'Which of my papers use Rydberg gates? Check my notes too.',
    placeholder: 'Ask anything', connector: 'Gamma', app: 'ChatGPT',
    status: { search: 'Searching your library…', papers: 'Reading 4 papers…', notes: 'Reading your notes…', done: '4 papers · 3 notes' },
    calls: { search: 'search_library “Rydberg gates”', papers: 'read_page ×4', notes: 'read_block ×3' },
    answer: 'Four of your papers use Rydberg gates, and three of your notes discuss them:',
    papers: [{ title: 'Bluvstein 2022', where: 'Nature' }, { title: 'Levine 2019', where: 'PRL' }, { title: 'Jaksch 2000', where: 'PRL' }, { title: 'Urban 2009', where: 'Nat. Phys.' }],
    chats: ['Rydberg gates in my library', 'Surface code thresholds', 'Tweezer array loading', 'Raman pulse calibration', 'Blockade radius estimate'],
  },
  // the free / open-source scene (README: AGPL-3.0, docker run … ghcr.io/tim4431/gamma)
  free: {
    running: 'Gamma is running at localhost:9001',
    badges: [{ title: 'Free', sub: 'to download and to run' }, { title: 'Open source', sub: 'AGPL-3.0, on GitHub' }, { title: 'Self-hosted', sub: 'your server, your data' }],
    repo: 'github.com/tim4431/Gamma',
  },
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com',
  availableOn: 'Available on',
  platforms: ['Windows', 'macOS', 'Linux'],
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
    newChat: 'New chat',
  },
};
export type StoryStrings = typeof storyEn;
