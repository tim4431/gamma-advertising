// The recorded takes: which moment of each capture plays when (an edit list relative to the take's slot) and how the
// camera frames it. Marks and framings come from the recorders (footage/<shot>/timing.json, through sync-footage.py);
// the numbers after them are fallbacks while a shot is not recorded yet. Retime a take here after recording it.
import { Box, Cam, clearCaption, focus, frameBox, mark, union } from '@gamma-film/kit';

export type Edit = { dt: number; src: number; hold?: boolean; rate?: number };
/** A camera stop at dt into the slot (stage px for a card take, capture CSS px for the iPad's screen). */
export type Stop = { dt: number; c: Cam };
export type Take = { shot: string; edit: Edit[]; cam: Stop[] };

const m = mark;
const b = frameBox;
/** A card framing that fills `fill` of the stage, kept clear of the captions' band. */
const z = (box: Box, fill = 0.85, zmax = 1.6): Cam => clearCaption(focus(box, fill, zmax), box.y + box.height + 14);
/** Play a stretch of capture [a, b] in `len` s: at 1×, or faster when it does not fit. */
const rateFor = (a: number, bEnd: number, len: number) => Math.max(1, (bEnd - a) / Math.max(0.5, len));

/** n1: Markdown typed into a note, each construct rendering as the caret leaves it; a click away renders the block
 *  whole, which holds about a second. The typing plays at ~1.25× (the recorder's keys arrive ~70 ms apart). */
export const takeMarkdown = (len: number): Take => {
  const s = 'n1-markdown';
  const from = m(s, 'type_start', 0.76) - 0.15;
  const done = m(s, 'rendered', 12.9) + 0.25;
  const play = len - 1.0;
  const notes = b(s, 'notes', { x: 0, y: 48, width: 1440, height: 252 });
  return {
    shot: s,
    edit: [{ dt: 0, src: from, rate: rateFor(from, done, play) }, { dt: play, src: done, hold: true }],
    cam: [{ dt: 0, c: z({ ...notes, x: 0, width: 1000, y: notes.y - 10, height: notes.height + 20 }, 0.9, 1.7) }],
  };
};

/** n2 (iPad): the shared .ntb's review, Import, the summary; the note opened in its notebook view (handwriting, shapes,
 *  photos, with its typed text beside it) holds; the eraser takes out a line; a photo turned by its handle. The screen's
 *  camera is in capture CSS px (1194 × 834). */
export const IPAD_SCREEN = { w: 1194, h: 834 };
export const SCREEN_HOME: Cam = { x: IPAD_SCREEN.w / 2, y: IPAD_SCREEN.h / 2, z: 1 };
const zs = (box: Box, zz: number): Cam => ({ x: box.x + box.width / 2, y: box.y + box.height / 2, z: zz });
export const NTB_ERASE = 5.45; // dt of the eraser's tap: the "keep editing" caption comes with it
export const takeNtb = (len: number): Take => {
  const s = 'n2-ntb-ipad';
  const erased = b(s, 'erased', { x: 50, y: 198, width: 348, height: 13 });
  const picture = b(s, 'picture', { x: 429, y: 254, width: 361, height: 249 });
  const eraserTap = m(s, 'eraser_tap', 10.78), pictureTap = m(s, 'picture_tap', 14.07);
  const nb = m(s, 'notebook_tap', 7.72) + 0.6, toolsFrom = m(s, 'tools_tap', 9.72) - 0.3;
  const cutAt = NTB_ERASE + (m(s, 'erased', 12.59) - eraserTap) + 0.45;
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'review', 1.64) - 0.25 }, // the review is up as the shared file arrives
      { dt: 1.0, src: m(s, 'import_tap', 2.77) - 0.3 }, // Import, tapped
      { dt: 1.6, src: m(s, 'summary', 4.4) - 0.05 }, // the import's wait cut: 1 new page · 871 strokes · 8 pictures
      { dt: 2.5, src: m(s, 'open_tap', 5.89) - 0.4 }, // Done; the new page, tapped
      { dt: 3.15, src: nb, hold: true }, // its notebook view: the pages and the typed notes beside them
      { dt: NTB_ERASE - (eraserTap - toolsFrom), src: toolsFrom }, // the tool strip, the eraser (tapped on NTB_ERASE), the line erased
      { dt: cutAt, src: pictureTap - 0.35 }, // the strip closed: a finger on a photo, its handle turned
      { dt: len - 0.95, src: m(s, 'rotated', 15.95) + 0.1, hold: true },
    ],
    cam: [
      { dt: 0, c: SCREEN_HOME },
      { dt: NTB_ERASE - 0.1, c: zs({ ...erased, y: erased.y - 140, height: erased.height + 170 }, 1.55) },
      { dt: cutAt, c: zs(picture, 1.4) },
    ],
  };
};

/** n3: a loop of the lasso around the handwritten equation; its menu's More, then Transcribe; the chat streams the
 *  LaTeX, rendered and as source, beside the ink (the model's wait cut). */
export const takeLatex = (len: number): Take => {
  const s = 'n3-latex';
  const ink = b(s, 'ink', { x: 177, y: 379, width: 659, height: 130 });
  const menu = b(s, 'menu', { x: 180, y: 707, width: 300, height: 41 });
  const reply = b(s, 'reply', { x: 1051, y: 241, width: 377, height: 64 });
  const loop = m(s, 'lasso_start', 2.9) - 0.3, sel = m(s, 'selected', 5.06);
  const stream = m(s, 'stream_start', 8.8) - 0.2, done = m(s, 'caption_done', 10.25) + 0.2;
  const t1 = (sel - loop) / 1.4; // the loop at 1.4×
  const t2 = t1 + (m(s, 'transcribe_click', 6.87) + 0.15 - sel) / 1.15; // More, Transcribe at 1.15×
  return {
    shot: s,
    edit: [
      { dt: 0, src: loop, rate: 1.4 },
      { dt: t1, src: sel, rate: 1.15 },
      { dt: t2, src: stream }, // the request's send and the model's wait cut
      { dt: t2 + (done - stream), src: done, hold: true },
    ],
    cam: [
      { dt: 0, c: z(union(ink, { ...menu, y: menu.y - 300 }), 0.86, 1.4) },
      { dt: t2 + 0.1, c: z(union(ink, reply), 0.94, 1.3) }, // the handwriting beside the chat
      { dt: Math.min(len - 1.2, t2 + (done - stream) + 0.35), c: z({ ...reply, x: reply.x - 20, width: reply.width + 40, y: reply.y - 60, height: reply.height + 110 }, 0.7, 2.1) }, // the LaTeX, close
    ],
  };
};

/** n4: a paragraph selected by a drag; the chat's mic, listening; Stop, transcribe and send; the edit card with its
 *  word diff, Allow once; the paragraph is three bullet points. The recording's middle and the model's wait are cut. */
export const takeDictateEdit = (len: number): Take => {
  const s = 'n4-dictate-edit';
  const paragraph = b(s, 'paragraph', { x: 30, y: 184, width: 981, height: 124 });
  const chat: Box = { x: 1040, y: 470, width: 400, height: 420 };
  const sel = m(s, 'select_start', 1.17) - 0.25, mic = m(s, 'mic_click', 3.31) - 0.45, stop = m(s, 'mic_stop', 7.24) - 0.5;
  const appr = m(s, 'approval', 10.31) - 0.05;
  const t1 = m(s, 'selected', 2.39) + 0.15 - sel;
  const t2 = t1 + (m(s, 'recording', 3.55) + 1.0 - mic); // a second of the live waveform
  const t3 = t2 + (m(s, 'transcript_in', 8.0) + 0.15 - stop);
  return {
    shot: s,
    edit: [
      { dt: 0, src: sel },
      { dt: t1, src: mic }, // to the mic
      { dt: t2, src: stop }, // the request spoken: Stop, transcribe and send
      { dt: t3, src: appr }, // the edit card (the model's wait cut), Allow once, the bullets
      { dt: len, src: appr + (len - t3) },
    ],
    cam: [
      { dt: 0, c: z(union(paragraph, chat), 0.96, 1.15) }, // the paragraph, selected, and the chat it goes to
      { dt: t1 + 0.35, c: z({ x: 1040, y: 600, width: 400, height: 300 }, 0.8, 1.9) }, // the composer: the mic, listening
      { dt: t3 + 0.1, c: z({ x: 1040, y: 360, width: 400, height: 440 }, 0.86, 1.6) }, // the edit card, Allow once
      { dt: t3 + (m(s, 'edited', 11.53) - appr) + 0.35, c: z(union(paragraph, { ...paragraph, height: 140 }), 0.84, 1.55) }, // the bullets
    ],
  };
};

/** n5: a lecture's recording card → its menu → Transcribe; the transcript lands under it, a note per stretch of speech. */
export const takeTranscribe = (len: number): Take => {
  const s = 'n5-transcribe';
  const card = b(s, 'card', { x: 30, y: 263, width: 1388, height: 104 });
  const transcript = b(s, 'transcript', { x: 56, y: 367, width: 1362, height: 189 });
  const from = m(s, 'menu_click', 1.36) - 0.45, first = m(s, 'transcript_first', 3.39);
  return {
    shot: s,
    edit: [
      { dt: 0, src: from },
      { dt: Math.min(len - 0.9, first - from + 0.6), src: first + 0.6, hold: true },
    ],
    cam: [{ dt: 0, c: z(union(card, transcript), 0.9, 1.4) }],
  };
};
