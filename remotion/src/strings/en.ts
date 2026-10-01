// English on-screen text. Captions ≤ 6 words; every claim is in Gamma's README or user guide.
export const en = {
  captions: {
    note: 'A highlight is a note.',
    math: 'Live math, as you type.',
    drift: 'Notes and papers never drift apart.',
    paste: 'Paste an arXiv link or DOI.',
    filed: 'Fetched, filled in, filed.',
    figure: 'Ask about a figure.',
    cite: 'Answers cite the page.',
    lives: 'AI that lives in your library.',
    asks: 'It asks before it saves anything.',
    ink: 'On the iPad, ink is a note too.',
    device: 'Any device. Offline copies sync.',
    docker: 'One Docker command.',
    files: 'Your files. Your server.',
    free: 'Free · open source · AGPL',
  } as Record<string, string>,
  tagline: 'Read papers. Keep what you learn.',
  url: 'gammapdf.com  ·  github.com/tim4431/Gamma',
};
export type Strings = typeof en;
