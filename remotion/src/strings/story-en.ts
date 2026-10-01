// Story film, no voice: the on-screen text tells it. Each line is short enough to read in its beat.
// Every Gamma claim is in its README / user guide.
export const storyEn = {
  problems: {
    paste: 'Every paper, a new chat.',
    check: 'Which chat was that in?',
    notes: 'And your notes? Another app.',
    familiar: 'Sound familiar?',
  },
  meet: 'Meet Gamma PDF.',
  linked: 'Paper, notes and AI.\nAll linked.',
  columns: ['Paper', 'Notes', 'AI'] as [string, string, string],
  // act 2: until the reference shot is recorded, the figure shot stands in
  figure: { ask: 'Ask about any figure.', cites: 'Answers cite the page.', back: 'One click back to the source.' },
  reference: { ask: 'Ask about a reference.', cites: 'Gamma fetches it and reads it.', back: 'You never leave the page.' },
  // act 3: notes
  highlight: 'A highlight becomes a note.',
  math: 'A formula editor that keeps up.',
  picture: 'Paste a picture. Size it.',
  aiEdit: 'AI-native note editing.',
  // act 4: flashes
  collab: 'Edit together, live.',
  pen: 'Write with a pen, on iPad.',
  connector: 'Save papers from your browser.',
  mcp: 'Your library in Claude Code\nand Codex, over MCP.',
  device: 'Any device.',
  search: 'Search every PDF.',
  link: "Paste a link. It's filed.",
  pills: ['Your own AI model', 'Free & open source', 'Host it yourself'],
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com',
  availableOn: 'Available on',
  platforms: ['Windows', 'macOS', 'Linux'],
  // the _full cut
  full: {
    collab: 'Edit together, live.',
    pages: 'Pages to write on.',
    devices: 'Every device.\nOffline copies sync.',
    search: 'Search every PDF and note.',
    paste: 'Paste a link.\nThe paper and its metadata arrive.',
    connector: 'Or save it from your browser.',
    jump: 'Jump anywhere with Ctrl+P.',
    agent: 'It finds follow-up papers.\nAnd asks before saving.',
    translate: 'Translate a page in place.',
    modelsTitle: 'Bring your own AI',
    providers: ['Anthropic', 'OpenAI', 'ChatGPT subscription', 'Any OpenAI-compatible API'],
    importLabel: 'Import', exportLabel: 'Export',
    imports: ['Zotero library', 'Obsidian vault', 'Notion export', 'Logseq export', 'Markdown folder'],
    exports: ['Annotated PDF', 'Markdown', 'Obsidian vault', 'Logseq graph', 'Zotero library'],
    portable: 'Bring your library. Take it anywhere.',
    server: 'One command on your own server.',
    files: 'Your data: files in one folder.',
    recap: ['Highlight.', 'Note.', 'Write.', 'Ask.', 'Cite.', 'Share.', 'Search.', 'Keep.'],
    pills: ['Your own AI model', 'Free & open source', 'Host it yourself', 'Any device, even offline', 'Exports to the tools you use'],
  },
  // little labels drawn inside the animation
  ui: {
    sources: 'Sources', aiChat: 'AI chat', notesApp: 'Notes app', refApp: 'Reference manager', chatSearch: 'transport paper…',
    newChat: 'New chat', allow: 'Allow', notNow: 'Not now', saved: 'Saved to library', mcpTag: 'Claude Code · Gamma plugin (MCP)',
  },
};
export type StoryStrings = typeof storyEn;
