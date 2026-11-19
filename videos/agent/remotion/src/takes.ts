// The recorded takes: which moment of each capture plays when (an edit list relative to the take's slot), how the
// camera frames it, and where a ring marks what changed. Marks and framings come from the recorders
// (footage/<shot>/timing.json, through sync-footage.py); the numbers after them are fallbacks while a shot is not
// recorded. Retime a take here after recording it again.
//
// Each comment take reads in three beats, slow enough to follow: what is asked (selected, typed, Send to Codex ticked,
// sent; only the typing is sped up), Codex at work (a moment of it; the wait is cut), and the change, held with a ring
// on it.
//
// The camera follows the eye, not every event: one steady framing per take that holds the request and its result
// together (the eye moves within it, the frame does not), at most one slow move (a push in to the change, or one pan
// where the eye must go next), never back and forth; the footage's cuts land while the camera holds still.
import { Box, Cam, clearCaption, focus, frameBox, mark, union } from '@gamma-film/kit';

export type Edit = { dt: number; src: number; hold?: boolean; rate?: number };
/** A camera stop: the camera arrives at `c` at dt into the slot, after a `move` s ease (default 1.0); stage px for a card
 *  take, capture CSS px for the iPad's screen. */
export type Stop = { dt: number; c: Cam; move?: number };
/** A ring around what changed, in capture CSS px, shown from dt (to `to`, or the slot's end). */
export type Spot = { dt: number; to?: number; box: Box };
/** `done`: when the result shows (the caption turns from the request to the result there). */
export type Take = { shot: string; edit: Edit[]; cam: Stop[]; spots?: Spot[]; done?: number };

const m = mark;
const b = frameBox;
/** A card framing that fills `fill` of the stage, kept clear of the captions' band. */
const z = (box: Box, fill = 0.85, zmax = 1.6): Cam => clearCaption(focus(box, fill, zmax), box.y + box.height + 14);

/** a2: the Files window beside the page, the window whole and still: one click each opens intro.tex (the code view),
 *  the simulation's script and the figure it draws; the clicks at 1.6×, the figure at 1×. */
export const takeExplorer = (len: number): Take => {
  const s = 'a2-explorer';
  const from = m(s, 'tex_click', 0.702) - 0.25, png = m(s, 'png_open', 5.523) + 0.05;
  const t1 = (png - from) / 1.6;
  return {
    shot: s,
    edit: [{ dt: 0, src: from, rate: 1.6 }, { dt: t1, src: png }, { dt: len, src: png + (len - t1) }],
    cam: [{ dt: 0, c: z({ x: 0, y: 40, width: 1440, height: 600 }, 1.0, 1.25) }],
  };
};

// a3-annotate, the story of Gamma's README demo on the film's paper, in four slots: the LaTeX, the PDF, the figure,
// the Inbox. Codex's waits are cut; each change shows as Gamma reads it from the disk.
const A3 = 'a3-annotate';

/** The empty outlook's source, its top band whole (the heading on the left, the comment's card on the right): the
 *  heading dragged over, Comment, the request typed, Send to Codex ticked, sent, Waiting for Codex; (Codex's work cut)
 *  the section written into the source, ringed, and one push in to it. */
export const takeTex = (len: number): Take => {
  const s = A3;
  const from = m(s, 'select_tex', 0.865) - 0.15, field = m(s, 'field_tex', 3.291) + 0.15;
  const typed = m(s, 'typed_tex', 6.766), waiting = m(s, 'working_tex', 8.7) + 0.9;
  const filled = m(s, 'tex_filled', 14.087) - 0.35, leave = m(s, 'to_pdf', 15.601) - 0.1;
  const t1 = (field - from) / 1.25; // the heading selected, the toolbar, Comment: the field opens
  const t2 = t1 + (typed - field) / 1.8; // the request typed
  const t3 = t2 + (waiting - typed) / 1.3; // Send to Codex ticked, sent, Waiting for Codex
  const shows = t3 + 0.35; // the TODO line turns into the section
  return {
    shot: s,
    edit: [
      { dt: 0, src: from, rate: 1.25 },
      { dt: t1, src: field, rate: 1.8 },
      { dt: t2, src: typed, rate: 1.3 },
      { dt: t3, src: filled },
      { dt: t3 + (leave - filled), src: leave, hold: true },
    ],
    cam: [
      { dt: 0, c: z({ x: 0, y: 40, width: 1440, height: 270 }, 1.0, 1.25) },
      { dt: shows + 1.1, move: 1.1, c: z({ x: 0, y: 95, width: 1000, height: 130 }, 0.92, 1.7) }, // in to the section
    ],
    spots: [{ dt: shows + 0.2, box: { x: 30, y: 144, width: 938, height: 68 } }],
    done: shows,
  };
};

/** main.pdf's tab, the paragraph and its neighbours, still: a passage dragged over, Comment, the request typed, sent;
 *  (the edit and the build cut) the rebuilt PDF, the new citation ringed. */
export const takePdf = (len: number): Take => {
  const s = A3;
  const from = m(s, 'select_pdf', 17.571) - 0.35, field = m(s, 'field_pdf', 20.003) + 0.1;
  const typed = m(s, 'typed_pdf', 22.496), waiting = m(s, 'sent_pdf', 22.845) + 0.65;
  const fixed = m(s, 'pdf_fixed', 44.857) - 0.3, leave = m(s, 'to_fig', 46.432) - 0.1;
  const t1 = (field - from) / 1.35, t2 = t1 + (typed - field) / 1.8, t3 = t2 + (waiting - typed);
  const cite: Box = { x: 822, y: 511, width: 64, height: 30 }; // "[2, 3]", new after "at a time"
  return {
    shot: s,
    edit: [
      { dt: 0, src: from, rate: 1.35 }, // the passage, the toolbar, Comment
      { dt: t1, src: field, rate: 1.8 }, // the request typed
      { dt: t2, src: typed }, // sent
      { dt: t3, src: fixed }, // the PDF, rebuilt: "at a time [2, 3]"
      { dt: t3 + (leave - fixed), src: leave, hold: true },
    ],
    cam: [{ dt: 0, c: z({ x: 140, y: 380, width: 910, height: 250 }, 0.95, 1.85) }],
    spots: [{ dt: t3 + 0.5, box: cite }],
    done: t3 + 0.3,
  };
};

/** rabi.png's tab, the figure and the comment's card both in view, still: a region dragged over the pair's data,
 *  Comment, the request typed, sent; Codex is working; the figure redrawn with the simulation; Codex's reply in the
 *  thread. */
export const FIGURE_VIEW: Box = { x: 10, y: 40, width: 1410, height: 680 };
export const takeFigure = (len: number): Take => {
  const s = A3;
  const from = m(s, 'region', 48.122) - 0.4, field = m(s, 'field_fig', 50.443) + 0.1;
  const typed = m(s, 'typed_fig', 54.376), waiting = m(s, 'sent_fig', 54.717) + 0.6;
  const working = m(s, 'working_fig', 56.771) + 0.05, fresh = m(s, 'fig_new', 61.175) - 0.35;
  const reply = m(s, 'badge3', 84.402) - 0.15, leave = m(s, 'to_inbox', 85.31) - 0.31; // the card folds at 85.06
  const t1 = (field - from) / 1.5, t2 = t1 + (typed - field) / 2.0, t3 = t2 + (waiting - typed);
  const t4 = t3 + 0.8, t5 = len - 2.5;
  return {
    shot: s,
    edit: [
      { dt: 0, src: from, rate: 1.5 }, // the region, the toolbar, Comment
      { dt: t1, src: field, rate: 2.0 }, // the request typed
      { dt: t2, src: typed }, // sent: Waiting for Codex
      { dt: t3, src: working }, // Codex is working
      { dt: t4, src: fresh }, // the figure, redrawn: the simulation over the data, the legend above
      { dt: t5, src: reply }, // Codex's reply: ran scripts/simulate.py, rebuilt main.pdf
      { dt: t5 + (leave - reply), src: leave, hold: true },
    ],
    cam: [{ dt: 0, c: z(FIGURE_VIEW, 1.0, 1.3) }],
    done: t4 + 0.35,
  };
};

/** The Inbox, opened from the figure's framing, then one push in to it: Codex on LAB-PC's three answers, on rabi.png,
 *  main and outlook.tex. */
export const takeInbox = (len: number): Take => {
  const s = A3;
  const inbox = b(s, 'inbox', { x: 917.5, y: 52.3, width: 420, height: 453.7 });
  const bell = b(s, 'bell', { x: 1297.3, y: 6, width: 40.3, height: 40.3 });
  const from = m(s, 'to_inbox', 85.31) + 0.15, open = m(s, 'inbox', 86.009) - from;
  return {
    shot: s,
    edit: [{ dt: 0, src: from }, { dt: len, src: from + len }],
    cam: [
      { dt: 0, c: z(FIGURE_VIEW, 1.0, 1.3) },
      { dt: open + 1.0, c: z(union(inbox, bell), 0.88, 1.8) },
    ],
  };
};

/** a5 (iPad, on the NAS), the screen's top right whole and still (the folder's chip, then the chat): the chip tapped,
 *  "Synced folder on LAB-PC", its card; the request sent to Codex on LAB-PC, Codex starting; Codex's reply ("the
 *  abstract now gives the measured ratio, 1.40(3) ≈ √2 … main.pdf is rebuilt"); then one pan to what it says, the
 *  abstract, the new number ringed. The screen's camera is in capture CSS px (1194 × 834). */
export const IPAD_SCREEN = { w: 1194, h: 834 };
export const SCREEN_HOME: Cam = { x: IPAD_SCREEN.w / 2, y: IPAD_SCREEN.h / 2, z: 1 };
export const takeIpad = (len: number): Take => {
  const s = 'a5-ipad-nas';
  const from = m(s, 'chip_tap', 0.969) - 0.35, closed = m(s, 'card_close', 3.22) - 0.7;
  const sending = m(s, 'send_tap', 8.227) - 0.3, started = m(s, 'working', 9.849) + 0.5;
  const reply = m(s, 'reply', 38.371) - 0.05, last = m(s, 'end', 40.565) - 0.1;
  const t1 = closed - from; // the chip tapped: Synced folder on LAB-PC · Connected · Codex, Claude Code
  const t2 = t1 + (started - sending); // (the chat opened, the request typed: cut) sent; Starting Codex…
  const pan = len - 2.4; // the camera arrives at the abstract
  return {
    shot: s,
    edit: [
      { dt: 0, src: from },
      { dt: t1, src: sending }, // the request leaves the composer for the top of the chat
      { dt: t2, src: reply }, // (LAB-PC's edit and build cut) the reply
      { dt: t2 + (last - reply), src: last, hold: true },
    ],
    cam: [
      { dt: 0, c: { x: 1027, y: 235, z: 2.2 } },
      { dt: pan, move: 1.2, c: { x: 470, y: 390, z: 2.4 } },
    ],
    spots: [{ dt: pan + 0.15, box: { x: 429, y: 382, width: 80, height: 18 } }],
    done: t2,
  };
};
