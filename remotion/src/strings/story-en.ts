// Story film: the words drawn on screen (the captions are the narration's, audio/vo/story-<lang>/lines.json).
// Every Gamma claim is in its README / user guide.
import type { IntroText } from '../story/LostAnswer';
import type { BridgeText } from '../story/Bridge';
import type { McpText } from '../story/McpScene';
import type { FreeText } from '../story/FreeScene';
import type { ConnLabels, Format } from '../story/Connections';

/** What the story film draws, per language. */
export type StoryText = {
  intro: IntroText; bridge: BridgeText; mcpScene: McpText; free: FreeText; apps: ConnLabels; formats: Format[];
  tagline: string; url: string; availableOn: string; platforms: string[]; repo: string;
  /** the end card's music credit, per music the film can carry (story/real.ts MUSIC) */
  music: string; musicPiano: string;
  /** caption letter spacing (px at the caption size) */
  captionSpacing: number;
};

export const storyEn: StoryText = {
  // the intro, "the lost answer": the chat and notes apps, a week later the calendar and the search
  intro: {
    question: 'Does moving them hurt the entanglement?',
    answer: 'No. The paper reports that movement does not observably affect entanglement or coherence.',
    placeholder: 'Ask anything',
    chats: ['Atom transport question', 'Summarize this PDF', 'New chat', 'Explain Fig. 2', 'Rydberg gates?', 'New chat'],
    notesNav: ['Reading list', 'Neutral atoms', 'Group meeting'], notesTitle: 'Neutral atoms', reading: '• Reading: Bluvstein 2022',
    weekdays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], later: '1 week later',
    query: 'transport entanglement', results: ['14 chats — which one?', 'No results', 'No notes on this paper'],
  },
  // the Gamma window the pile snaps into: the paper, its note, the AI's cited answer
  bridge: {
    labels: ['Paper', 'Notes', 'AI'],
    notesTitle: 'Atom arrays · notes', notesSub: 'Linked to the paper and the chat', noteLine: 'Entanglement survives a 110 µm move.',
    question: 'What do panels c and d show?',
    answer: ['Moving the atoms keeps the entanglement:', '“movement does not observably affect', 'entanglement or coherence.”'],
    chip: 'p. 2', chipNote: 'one click to the passage',
  },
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
    newChat: 'New chat', searchChats: 'Search chats', chatsLabel: 'Chats', readOnly: 'MCP · read-only',
  },
  // the free / open-source scene (README: AGPL-3.0, docker run … ghcr.io/tim4431/gamma)
  free: {
    running: 'Gamma is running at localhost:9001',
    badges: [{ title: 'Free', sub: 'to download and to run' }, { title: 'Open source', sub: 'AGPL-3.0, on GitHub' }, { title: 'Self-hosted', sub: 'your server, your data' }],
    repo: 'github.com/tim4431/Gamma',
    server: 'your server',
  },
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com',
  availableOn: 'Available on',
  platforms: ['Windows', 'macOS', 'Linux'],
  repo: 'github.com/tim4431/Gamma',
  music: 'Music: “笼中鸟 Caged Wings” · HOYO-MiX',
  musicPiano: 'Music: “Minimal Piano” · leberch (Pixabay)',
  // the connections scene (README: import Zotero, Obsidian, Notion; export Zotero, Obsidian; formats)
  apps: { zotero: 'Zotero', obsidian: 'Obsidian', notion: 'Notion', logseq: 'Logseq', importOnly: 'import' },
  formats: [
    { kind: 'pdf', label: 'PDF' }, { kind: 'markdown', label: 'Markdown' }, { kind: 'bibtex', label: 'BibTeX' },
    { kind: 'latex', label: 'LaTeX math' }, { kind: 'image', label: 'Images' }, { kind: 'zip', label: '.zip backup' },
  ],
  captionSpacing: -0.6,
};
