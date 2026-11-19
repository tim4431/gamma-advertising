// The cut: every scene and take on a bar of the music (timeline.ts), the captions' times, and the segments in the
// order they are drawn. The words are the language's (strings/agent-<lang>.ts); the times are the same in both.
// The demos get most of the time: each comment take is asked, worked on and answered on screen, its change held.
import { Cue } from '@gamma-film/kit';
import { bar, END } from './timeline';
import { Take, takeExplorer, takeFigure, takeInbox, takeIpad, takePdf, takeTex } from './takes';
import type { AgentText, CaptionKey } from './strings/agent-en';

export const R = {
  AGAIN: bar(2), // 4.37: upload, download, copy, paste
  MEET: bar(3), // 6.45: Meet Gamma PDF
  LOCAL: bar(4.5), // 9.59: why not upload: a copy of the files; what reruns the figure stays behind
  SIM: bar(6), // 12.72: the simulation, run here
  OPENWITH: bar(7.5), // 15.85: right-click, Open with Gamma
  EXPLORER: bar(8.5), // 17.93: the Files window (real)
  TEX: bar(10.5), // 22.11: a comment on the LaTeX source (real), 9.4 s
  PDF: bar(15), // 31.50: a comment on the PDF (real), 7.3 s
  FIGURE: bar(18.5), // 38.81: a comment on the figure, the simulation rerun (real), 10.4 s
  INBOX: bar(23.5), // 49.24: Codex's three answers in the Inbox (real)
  DEVICES: bar(25), // 52.37: one server, every device; the music jumps to its ending here, under the change of scene
  IPAD: bar(27), // 56.55: the iPad on the NAS (real), 10.4 s
  VS: bar(32), // 66.98: Overleaf and Gamma
  YOURS: bar(33.5), // 70.11
  CARD: bar(35), // 73.24: the end card, the music's last bars
  LINE: bar(35) + 0.7, // its tagline
  END,
};

const TAKES = {
  explorer: takeExplorer(R.TEX - R.EXPLORER),
  tex: takeTex(R.PDF - R.TEX),
  pdf: takePdf(R.FIGURE - R.PDF),
  figure: takeFigure(R.INBOX - R.FIGURE),
  inbox: takeInbox(R.DEVICES - R.INBOX),
  ipad: takeIpad(R.VS - R.IPAD),
};
/** When a take's change shows, in film time: its caption turns from the request to the result there. */
const doneAt = (take: Take, at: number) => at + (take.done ?? 0);

/** One caption per beat of the story, each held to just before the next. Meet Gamma PDF is the scene's own title. */
const CUES: { key: CaptionKey; from: number; to: number }[] = [
  { key: 'scattered', from: 0.35, to: R.AGAIN - 0.05 },
  { key: 'again', from: R.AGAIN, to: R.MEET - 0.1 },
  { key: 'whyUpload', from: R.LOCAL + 0.1, to: R.SIM - 0.05 },
  { key: 'simulation', from: R.SIM, to: R.OPENWITH - 0.05 },
  { key: 'openWith', from: R.OPENWITH, to: R.EXPLORER + 1.0 },
  { key: 'explorer', from: R.EXPLORER + 1.05, to: R.TEX - 0.05 },
  { key: 'texAsk', from: R.TEX + 0.1, to: doneAt(TAKES.tex, R.TEX) - 0.05 },
  { key: 'texDone', from: doneAt(TAKES.tex, R.TEX), to: R.PDF - 0.05 },
  { key: 'pdfAsk', from: R.PDF + 0.1, to: doneAt(TAKES.pdf, R.PDF) - 0.05 },
  { key: 'pdfDone', from: doneAt(TAKES.pdf, R.PDF), to: R.FIGURE - 0.05 },
  { key: 'figAsk', from: R.FIGURE + 0.1, to: doneAt(TAKES.figure, R.FIGURE) - 0.05 },
  { key: 'figDone', from: doneAt(TAKES.figure, R.FIGURE), to: R.INBOX - 0.05 },
  { key: 'inbox', from: R.INBOX + 0.1, to: R.DEVICES - 0.05 },
  { key: 'devices', from: R.DEVICES + 0.1, to: R.IPAD - 0.05 },
  { key: 'ipadAsk', from: R.IPAD + 0.1, to: doneAt(TAKES.ipad, R.IPAD) - 0.05 },
  { key: 'ipadDone', from: doneAt(TAKES.ipad, R.IPAD), to: R.VS - 0.05 },
  { key: 'whyNot', from: R.VS + 0.1, to: R.YOURS - 0.05 },
  { key: 'yours', from: R.YOURS, to: R.CARD - 0.1 },
];
export const cuesFor = (T: AgentText): Cue[] => CUES.map((c) => ({ from: c.from, to: c.to, text: T.captions[c.key] }));

export type SceneId = 'hook' | 'meet' | 'local' | 'devices' | 'vs' | 'end';
export type Seg =
  | { kind: 'scene'; id: SceneId; at: number; end: number }
  | { kind: 'card'; take: Take; at: number; end: number }
  | { kind: 'ipad'; take: Take; at: number; end: number };

export const SEGS: Seg[] = [
  { kind: 'scene', id: 'hook', at: 0, end: R.MEET },
  { kind: 'scene', id: 'meet', at: R.MEET, end: R.LOCAL },
  { kind: 'scene', id: 'local', at: R.LOCAL, end: R.EXPLORER },
  { kind: 'card', take: TAKES.explorer, at: R.EXPLORER, end: R.TEX },
  { kind: 'card', take: TAKES.tex, at: R.TEX, end: R.PDF },
  { kind: 'card', take: TAKES.pdf, at: R.PDF, end: R.FIGURE },
  { kind: 'card', take: TAKES.figure, at: R.FIGURE, end: R.INBOX },
  { kind: 'card', take: TAKES.inbox, at: R.INBOX, end: R.DEVICES },
  { kind: 'scene', id: 'devices', at: R.DEVICES, end: R.IPAD },
  { kind: 'ipad', take: TAKES.ipad, at: R.IPAD, end: R.VS },
  { kind: 'scene', id: 'vs', at: R.VS, end: R.CARD },
  { kind: 'scene', id: 'end', at: R.CARD, end: R.END },
];
