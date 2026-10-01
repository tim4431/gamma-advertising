// Story film, no voice: the on-screen text tells it. Each line is short enough to read in its beat.
// Every Gamma claim is in its README / user guide.
export const storyEn = {
  problems: {
    paste: 'Copy. Paste. Repeat.',
    check: "Answers you can't check.",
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
  aiEdit: 'AI edits your notes.\nAfter you say yes.',
  // act 4: flashes
  collab: 'Edit together, live.',
  pen: 'Write with a pen.',
  device: 'Any device.',
  search: 'Search every PDF.',
  link: "Paste a link. It's filed.",
  pills: ['Your own AI model', 'Free & open source', 'Host it yourself'],
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com',
  // little labels drawn inside the animation
  ui: { sources: 'Sources', aiChat: 'AI chat', notesApp: 'Notes app', newChat: 'New chat', allow: 'Allow', notNow: 'Not now', saved: 'Saved to library' },
};
export type StoryStrings = typeof storyEn;
