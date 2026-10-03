import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { KF, css, kf, rnd } from './kf';
import { AppTile } from './Brands';

// The intro, "the lost answer": exploring a new field, the papers pile up; one is read; screenshots of it are copied
// (Ctrl+C) and pasted (Ctrl+V) into a chatbot with a question; its answer is copied into a notes app. A week later
// the answer is needed again and nobody can find it; the trail breaks and it all falls into a pile, which snaps into
// Gamma (Bridge). The highlighted sentence is the one the Gamma window then shows linked, so the story carries over.
// Times are the narration's (beats/story-92s.csv) and the music's (the paste lands on the 8.27 hit).
export type LostTimes = {
  /** papers start arriving at `rain`, `rainCount` of them (the last is the one read), spread over `rainSpan` */
  rain: number; rainSpan?: number; rainCount?: number; read: number; snips: number[]; ask: number; sent: number; paste: number; copy: number; land: number;
  week: number; flip: number; search: number; broke: number; fall: number; snap: number;
  /** false: no calendar; the week passes on a "1 week later" tag over the search */
  calendar?: boolean;
};

const INK = '#0d0d0d', GREY = '#8f8f8f', RED = '#d6303e', SEL = 'rgba(56,116,216,0.28)';
const SENTENCE = 'entangled qubits are coherently transported';
/** The apps' words: the question and the answer, the chat and notes apps' lists, the calendar and the search. */
export type IntroText = {
  question: string; answer: string; placeholder: string; chats: string[];
  notesNav: string[]; notesTitle: string; reading: string;
  weekdays: string[]; later: string; query: string; results: [string, string, string];
};
// the papers of a new field (real ones: the film's paper and its neighbours)
const PAPERS = [
  'Quantum information with Rydberg atoms', 'Fast quantum gates for neutral atoms', 'Observation of Rydberg blockade between two atoms',
  'Parallel implementation of high-fidelity multiqubit gates', 'Probing many-body dynamics on a 51-atom quantum simulator',
  'Quantum phases of matter on a 256-atom simulator', 'Logical quantum processor based on reconfigurable atom arrays',
  'Fault-tolerant quantum computation with high threshold', 'An introduction to quantum error correction',
  'Quantum computing in the NISQ era and beyond', 'Programmable quantum simulations of spin systems',
  'A quantum processor based on coherent transport of entangled atom arrays',
];
const PILE = { x: 960, y: 470 };
const CARD = { w: 270, h: 350 };
const PAGE = { x: 440, y: 485, w: 660, h: 760 };
const PAGE0 = { x: PAGE.x - PAGE.w / 2, y: PAGE.y - PAGE.h / 2 }; // its top-left on screen
const CHAT = { x: 1360, y: 300, w: 880, h: 400 };
const CHAT0 = { x: CHAT.x - CHAT.w / 2, y: CHAT.y - CHAT.h / 2 };
const NOTES = { x: 1360, y: 715, w: 880, h: 300 };
// the three screenshots, in page px: the figure, the highlighted sentence, the paragraph under it
const SNIPS = [{ x: 40, y: 176, w: 580, h: 196 }, { x: 40, y: 404, w: 430, h: 40 }, { x: 40, y: 452, w: 580, h: 96 }];
const THUMB = { w: 96, h: 62 };
// where the screenshots sit in the chat: in the composer's attachment row, then in the sent message
const inComposer = (i: number) => ({ x: CHAT0.x + 246 + i * (THUMB.w + 10), y: CHAT0.y + CHAT.h - 16 - 46 - 8 - THUMB.h });
const inMessage = (i: number) => ({ x: CHAT0.x + CHAT.w - 28 - (3 - i) * (THUMB.w * 0.8 + 8), y: CHAT0.y + 38 + 18 });

const Lights = () => <div style={{ display: 'flex', gap: 7 }}>{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 11, height: 11, borderRadius: 6, background: c }} />)}</div>;
const Bar: React.FC<{ w: number | string; c?: string; h?: number; mb?: number }> = ({ w, c = '#d4d1c9', h = 8, mb = 9 }) => <div style={{ height: h, width: w, background: c, borderRadius: 3, marginBottom: mb }} />;

/** A shortcut, drawn as keycaps: Ctrl + C. */
const Keys: React.FC<{ keys: string[]; x: number; y: number; s: number }> = ({ keys, x, y, s }) => s <= 0.01 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, zIndex: 9, display: 'flex', alignItems: 'center', gap: 6, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.6), fontFamily: FONT }}>
    {keys.map((k, i) => (
      <React.Fragment key={k}>
        {i > 0 && <span style={{ fontSize: 22, fontWeight: 700, color: C.muted }}>+</span>}
        <span style={{ minWidth: 46, height: 46, padding: '0 12px', boxSizing: 'border-box', borderRadius: 10, background: '#fff', boxShadow: '0 4px 0 #cfccc4, 0 10px 22px rgba(30,30,28,0.22), 0 0 0 1px #d9d6ce', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: INK }}>{k}</span>
      </React.Fragment>
    ))}
  </div>
);

/** A small figure, as a paper draws it: two panels with data points. */
const Figure: React.FC = () => (
  <svg width={560} height={170} viewBox="0 0 560 170">
    <rect x={0.5} y={0.5} width={559} height={169} rx={4} fill="#fff" stroke="#e1ded6" />
    {[0, 1].map((p) => (
      <g key={p} transform={`translate(${20 + p * 280} 16)`}>
        <path d="M 0 0 V 130 H 240" fill="none" stroke="#8a877f" strokeWidth={1.5} />
        {Array.from({ length: 16 }, (_, k) => {
          const u = k / 15, y = p === 0 ? 65 - 52 * Math.cos(u * Math.PI * 4) : (u < 0.55 ? 20 : 20 + (u - 0.55) * 230);
          return <circle key={k} cx={8 + u * 225} cy={Math.min(125, y)} r={4} fill={p === 0 ? '#d6303e' : '#e8a020'} opacity={0.9} />;
        })}
        <path d={p === 0 ? Array.from({ length: 60 }, (_, k) => { const u = k / 59; return `${k ? 'L' : 'M'} ${8 + u * 225} ${65 - 52 * Math.cos(u * Math.PI * 4)}`; }).join(' ') : 'M 8 20 L 132 20 L 233 125'} fill="none" stroke="#5b5955" strokeWidth={1.4} opacity={0.6} />
      </g>
    ))}
  </svg>
);

/** The opened paper's page (page px): header, a figure, the highlighted sentence, text. */
const PageContent: React.FC<{ hl: number }> = ({ hl }) => (
  <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
    <div style={{ position: 'absolute', left: 50, top: 40, right: 50 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, letterSpacing: 1.2, marginBottom: 8 }}>ARTICLE · NATURE 2022</div>
      <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, color: INK, marginBottom: 8 }}>A quantum processor based on coherent transport of entangled atom arrays</div>
      <div style={{ fontSize: 13.5, color: C.muted }}>D. Bluvstein, H. Levine, G. Semeghini … M. D. Lukin</div>
    </div>
    <div style={{ position: 'absolute', left: 50, top: 186 }}><Figure /></div>
    <div style={{ position: 'absolute', left: 50, top: 376, right: 50 }}><Bar w="70%" h={7} mb={0} /></div>
    <div style={{ position: 'absolute', left: 46, top: 410, fontSize: 19, color: INK, padding: '1px 4px', borderRadius: 3, background: `linear-gradient(90deg, ${C.highlight} ${hl * 100}%, transparent ${hl * 100}%)` }}>{SENTENCE}</div>
    <div style={{ position: 'absolute', left: 50, top: 462, right: 50 }}>
      {[96, 92, 94, 72, 0, 90, 95, 84, 66, 92, 88, 80].map((w, k) => w ? <Bar key={k} w={`${w}%`} h={9} mb={14} /> : <div key={k} style={{ height: 14 }} />)}
    </div>
  </div>
);

/** A paper as a card: a PDF tag, its title, text lines. */
const PaperCard: React.FC<{ title: string; i: number }> = ({ title, i }) => (
  <div style={{ position: 'absolute', left: -CARD.w / 2, top: -CARD.h / 2, width: CARD.w, height: CARD.h, borderRadius: 8, background: '#fff', boxShadow: '0 12px 28px rgba(30,30,28,0.16), 0 0 0 1px #e1ded6', padding: '16px 16px', boxSizing: 'border-box', fontFamily: FONT }}>
    <div style={{ width: 34, height: 17, borderRadius: 3, background: RED, color: '#fff', fontSize: 10, fontWeight: 800, textAlign: 'center', lineHeight: '17px', marginBottom: 10 }}>PDF</div>
    <div style={{ fontSize: 16.5, fontWeight: 700, lineHeight: 1.25, color: INK, height: 62, overflow: 'hidden', marginBottom: 14 }}>{title}</div>
    {[92, 80, 88, 70, 84, 76, 90, 64, 82, 74, 86].map((w, k) => <Bar key={k} w={`${w - rnd(i, k) * 14}%`} h={7} mb={11} />)}
  </div>
);

/** A screenshot of a page region: the page's content, cropped and scaled into a thumbnail. */
const Shot: React.FC<{ r: { x: number; y: number; w: number; h: number }; w: number; h: number; hl: number }> = ({ r, w, h, hl }) => {
  const k = Math.min(w / r.w, h / r.h);
  return (
    <div style={{ width: w, height: h, borderRadius: 6, overflow: 'hidden', background: '#fff', boxShadow: '0 6px 16px rgba(30,30,28,0.22), 0 0 0 1.5px #d6d3cb', position: 'relative' }}>
      <div style={{ position: 'absolute', left: (w - r.w * k) / 2 - r.x * k, top: (h - r.h * k) / 2 - r.y * k, width: PAGE.w, height: PAGE.h, transform: `scale(${k})`, transformOrigin: '0 0' }}><PageContent hl={hl} /></div>
    </div>
  );
};

/** A window frame with a title bar (the app's tile and name). */
const Win: React.FC<{ w: number; h: number; app: 'chatgpt' | 'notion'; name: string; children: React.ReactNode }> = ({ w, h, app, name, children }) => (
  <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, borderRadius: 14, overflow: 'hidden', background: '#fff', boxShadow: '0 28px 64px rgba(30,30,28,0.18), 0 0 0 1px #d9d9d9', display: 'flex', flexDirection: 'column', fontFamily: FONT }}>
    <div style={{ height: 38, flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', background: '#f2f2f2', borderBottom: '1px solid #dedede' }}>
      <Lights /><div style={{ marginLeft: 6, display: 'flex' }}><AppTile app={app} size={20} /></div>
      <span style={{ fontSize: 15, fontWeight: 600, color: '#444' }}>{name}</span>
    </div>
    <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>{children}</div>
  </div>
);

export const LostAnswer: React.FC<{ T: LostTimes; text: IntroText }> = ({ T, text }) => {
  const t = useT();
  const { question: QUESTION, answer: ANSWER, query: QUERY } = text;
  const { fps } = useVideoConfig();
  if (t > T.snap + 0.15) return null;

  // ---- the papers arrive, one after another, and pile up ----
  const papers = PAPERS.slice(-(T.rainCount ?? PAPERS.length));
  const OPENED = papers.length - 1; // the paper that is read: the last to arrive
  const n = papers.length;
  const cards = papers.map((title, i) => {
    const at = T.rain + (i / n) * (T.rainSpan ?? 3.2);
    const from = { x: i % 2 ? 2150 : -250, y: 120 + rnd(3, i) * 700, r: (rnd(5, i) - 0.5) * 50 };
    const to = { x: PILE.x + (rnd(7, i) - 0.5) * 760, y: PILE.y + (rnd(8, i) - 0.5) * 260 - i * 3, r: (rnd(9, i) - 0.5) * 26 };
    const keys: KF[] = [{ t: at, ...from, s: 0.9, o: 1 }, { t: at + 0.55, ...to, s: 1, e: ease.out }];
    if (i === OPENED) keys.push({ t: T.read - 0.05 }, { t: T.read + 0.35, x: PAGE.x, y: PAGE.y, r: 0, s: PAGE.h / CARD.h, e: ease.soft });
    keys.push({ t: T.fall - 0.05 }, { t: T.fall + 0.5, x: 960 + (rnd(11, i) - 0.5) * 200, y: 520 + (rnd(12, i) - 0.5) * 120, s: 0.45, e: ease.in }, { t: T.snap - 0.1 }, { t: T.snap + 0.1, x: 960, y: 540, s: 0.1, o: 0, e: ease.in });
    return { title, i, at, st: kf(keys, t, fps) };
  });
  const opened = cards[OPENED];
  const pageOn = ramp(t, T.read + 0.04, T.read + 0.16, 0, 1); // the card's face gives way to the full page at once
  const hl = ramp(t, T.read + 0.3, T.read + 0.55, 0, 1, ease.out);
  const dimF = (d: number) => (d > 0 ? `saturate(${1 - 0.5 * d})` : undefined);

  // ---- the chat and the notes app ----
  const winKeys = (p: { x: number; y: number }, at: number, dx: number): KF[] => [
    { t: at - 0.01, x: p.x + dx, y: p.y, s: 0.96, o: 0 }, { t: at + 0.3, x: p.x, y: p.y, s: 1, o: 1, pop: true, stiff: 200, damp: 20 },
    { t: T.fall - 0.05 }, { t: T.fall + 0.5, x: 960 + dx * 0.15, y: 540, s: 0.4, r: dx > 0 ? 6 : -6, e: ease.in },
    { t: T.snap - 0.1 }, { t: T.snap + 0.1, x: 960, y: 540, s: 0.1, o: 0, e: ease.in },
  ];
  const chat = kf(winKeys(CHAT, T.ask - 0.2, 160), t, fps);
  const notes = kf(winKeys(NOTES, T.paste - 0.25, 160), t, fps);
  // screenshots: each region is framed and copied; then all three are pasted into the chat
  const shots = SNIPS.map((r, i) => {
    const at = T.snips[i];
    const frame = ramp(t, at - 0.12, at, 0, 1, ease.out) * ramp(t, at + 0.35, at + 0.5, 1, 0);
    const lift = ramp(t, at + 0.05, at + 0.35, 0, 1, ease.out); // the copy lifts off the page into a clipboard stack
    const fly = ramp(t, T.ask + 0.08 + i * 0.1, T.ask + 0.42 + i * 0.1, 0, 1, ease.inOut);
    const sendFly = ramp(t, T.sent - 0.05, T.sent + 0.25, 0, 1, ease.inOut);
    const src = { x: PAGE0.x + r.x + r.w / 2, y: PAGE0.y + r.y + r.h / 2 };
    const clip = { x: PAGE0.x + PAGE.w + 20 + THUMB.w / 2, y: PAGE0.y + 190 + i * 24 }; // stacked beside the page
    const comp = { x: inComposer(i).x + THUMB.w / 2, y: inComposer(i).y + THUMB.h / 2 };
    const msg = { x: inMessage(i).x + THUMB.w * 0.4, y: inMessage(i).y + THUMB.h * 0.4 };
    const p1 = { x: lerp(src.x, clip.x, lift), y: lerp(src.y, clip.y, lift) };
    const p2 = { x: lerp(p1.x, comp.x, fly), y: lerp(p1.y, comp.y, fly) - Math.sin(fly * Math.PI) * 50 };
    const p = { x: lerp(p2.x, msg.x, sendFly), y: lerp(p2.y, msg.y, sendFly) };
    // the copy starts at the region's own size and shrinks into a thumbnail
    const big = Math.max(r.w / THUMB.w, r.h / THUMB.h) * 0.92;
    const scale = lerp(lerp(big, 1, lift), 0.8, sendFly);
    const keyC = t > at - 0.05 && t < at + 0.55 ? pop(t, at - 0.05, fps, 300, 18) * ramp(t, at + 0.4, at + 0.55, 1, 0) : 0;
    return { r, i, at, frame, fly, p, scale, keyC };
  });
  const keyV = t > T.ask + 0.05 && t < T.ask + 0.75 ? pop(t, T.ask + 0.05, fps, 300, 18) * ramp(t, T.ask + 0.6, T.ask + 0.75, 1, 0) : 0;
  const typed = Math.round(ramp(t, T.ask + 0.5, T.sent - 0.1, 0, 1, (x) => x) * QUESTION.length);
  const sent = t >= T.sent;
  const answerLen = Math.round(ramp(t, T.sent + 0.2, T.sent + 0.75, 0, 1, (x) => x) * ANSWER.length);
  const select = ramp(t, T.copy - 0.2, T.copy + 0.05, 0, 1, ease.out) * ramp(t, T.land, T.land + 0.3, 1, 0);
  const keyC2 = t > T.copy - 0.05 && t < T.copy + 0.5 ? pop(t, T.copy - 0.05, fps, 300, 18) * ramp(t, T.copy + 0.35, T.copy + 0.5, 1, 0) : 0;
  const copyFly = ramp(t, T.copy + 0.3, T.land - 0.05, 0, 1, ease.inOut);
  const keyV2 = t > T.land - 0.2 && t < T.land + 0.5 ? pop(t, T.land - 0.2, fps, 300, 18) * ramp(t, T.land + 0.35, T.land + 0.5, 1, 0) : 0;
  const pasted = t >= T.land;
  const pasteGlow = ramp(t, T.land, T.land + 0.9, 1, 0);

  // ---- a week later: everything dims, a calendar flips, a search finds nothing; the trail breaks ----
  const dim = ramp(t, T.week, T.week + 0.4, 0, 1, ease.out) * ramp(t, T.fall - 0.1, T.fall + 0.2, 1, 0);
  const cal = T.calendar === false ? 0 : pop(t, T.week, fps, 220, 19) * ramp(t, T.search - 0.05, T.search + 0.15, 1, 0);
  const later = T.calendar === false ? pop(t, T.week + 0.1, fps, 230, 19) * ramp(t, T.fall - 0.1, T.fall + 0.15, 1, 0) : 0;
  const days = Math.floor(ramp(t, T.week + 0.15, T.flip, 0, 7, (x) => x));
  const sb = pop(t, T.search, fps, 230, 19) * ramp(t, T.fall - 0.1, T.fall + 0.15, 1, 0);
  const qTyped = Math.round(ramp(t, T.search + 0.1, T.search + 0.55, 0, 1, (x) => x) * QUERY.length);
  const none = pop(t, T.search + 0.65, fps, 260, 18);
  const broke = ramp(t, T.broke, T.broke + 0.5, 0, 1, ease.out);
  const shake = t > T.fall + 0.45 && t < T.fall + 0.9 ? Math.sin((t - T.fall) * 90) * 8 * (1 - (t - T.fall - 0.45) / 0.45) : 0;
  const squeeze = ramp(t, T.snap - 0.7, T.snap, 1, 0.88, ease.in);

  // the trail: the page -> the chat's question -> the answer -> the pasted note (screen px)
  const pageS = { x: PAGE0.x + PAGE.w - 40, y: PAGE0.y + 280 };
  const chatQ = { x: inComposer(0).x - 6, y: inComposer(0).y + THUMB.h / 2 };
  const chatA = { x: CHAT0.x + 400, y: CHAT0.y + 38 + 175 };
  const noteB = { x: NOTES.x - 120, y: NOTES.y - NOTES.h / 2 + 38 + 120 };
  const trail = [pageS, chatQ, chatA, noteB];
  const seg = [ramp(t, T.ask + 0.08, T.ask + 0.5, 0, 1), ramp(t, T.sent + 0.2, T.sent + 0.6, 0, 1), ramp(t, T.copy + 0.3, T.land, 0, 1)];
  const trailO = ramp(t, T.ask, T.ask + 0.2, 0, 1) * ramp(t, T.fall - 0.2, T.fall + 0.1, 1, 0);
  const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;

  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, transform: `translate(${shake}px, ${shake * 0.6}px) scale(${squeeze})`, transformOrigin: '960px 540px' }}>
      {/* the pile; the opened paper becomes a full page */}
      {cards.map(({ title, i, at, st }) => {
        if (t < at || st.o <= 0.01) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: 0, ...css(st), zIndex: i === OPENED ? 2 : 1 }}>
            <div style={{ opacity: i === OPENED ? 1 - pageOn : 1 }}><PaperCard title={title} i={i} /></div>
          </div>
        );
      })}
      {pageOn > 0 && opened.st.o > 0.01 && (
        <div style={{ position: 'absolute', left: opened.st.x, top: opened.st.y, transform: `rotate(${opened.st.r}deg) scale(${opened.st.s / (PAGE.h / CARD.h)})`, opacity: pageOn * opened.st.o, zIndex: 3 }}>
          <div style={{ position: 'absolute', left: -PAGE.w / 2, top: -PAGE.h / 2, width: PAGE.w, height: PAGE.h, borderRadius: 10, background: '#fff', boxShadow: '0 28px 64px rgba(30,30,28,0.2), 0 0 0 1px #dedbd3', overflow: 'hidden', filter: dimF(dim) }}>
            <PageContent hl={hl} />
            {/* the screenshot frames, dashed, as each region is copied */}
            {shots.map((s) => s.frame > 0.01 && (
              <div key={s.i} style={{ position: 'absolute', left: s.r.x, top: s.r.y, width: s.r.w, height: s.r.h, boxSizing: 'border-box', border: '2.5px dashed #3874d8', borderRadius: 4, background: 'rgba(56,116,216,0.07)', opacity: s.frame }} />
            ))}
          </div>
        </div>
      )}

      {/* the chat app: the screenshots and a question; the answer */}
      {chat.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(chat), zIndex: 4, filter: dimF(dim) }}>
          <Win w={CHAT.w} h={CHAT.h} app="chatgpt" name="ChatGPT">
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 200, background: '#f9f9f9', borderRight: '1px solid #ececec', padding: '14px 12px', fontSize: 14, color: INK }}>
              {text.chats.map((c, k) => (
                <div key={k} style={{ padding: '7px 8px', borderRadius: 8, background: k === 0 && sent ? '#ececec' : 'transparent', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: k === 0 && !sent ? 0 : 1 }}>{c}</div>
              ))}
            </div>
            <div style={{ position: 'absolute', left: 230, right: 28, top: 18 + THUMB.h * 0.8 + 10 }}>
              {sent && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><div style={{ padding: '9px 16px', borderRadius: 18, background: '#f4f4f4', fontSize: 16, color: INK }}>{QUESTION}</div></div>}
              {answerLen > 0 && (
                <div style={{ marginTop: 16, fontSize: 16, lineHeight: 1.5, color: INK, maxWidth: 560 }}>
                  <span style={{ background: `linear-gradient(90deg, ${SEL} ${select * 100}%, transparent ${select * 100}%)` }}>{ANSWER.slice(0, answerLen)}</span>
                </div>
              )}
            </div>
            <div style={{ position: 'absolute', left: 226, right: 22, bottom: 16, height: 46, borderRadius: 23, boxShadow: '0 0 0 1px #e3e3e3', display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 15, color: !sent && typed > 0 ? INK : '#9b9b9b' }}>
              {!sent && typed > 0 ? QUESTION.slice(0, typed) : text.placeholder}
            </div>
          </Win>
        </div>
      )}

      {/* the notes app: the answer, pasted */}
      {notes.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(notes), zIndex: 4, filter: dimF(dim) }}>
          <Win w={NOTES.w} h={NOTES.h} app="notion" name="Notion">
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 200, background: '#f7f7f5', borderRight: '1px solid #ececea', padding: '14px 12px', fontSize: 14, color: '#5f5e5b' }}>
              {text.notesNav.map((p, k) => <div key={p} style={{ padding: '6px 8px', borderRadius: 6, background: k === 1 ? '#ebebea' : 'transparent' }}>{p}</div>)}
            </div>
            <div style={{ position: 'absolute', left: 236, right: 30, top: 22, color: '#37352f' }}>
              <div style={{ fontSize: 26, fontWeight: 700, marginBottom: 10 }}>{text.notesTitle}</div>
              <div style={{ fontSize: 15, color: '#9b9a97', marginBottom: 8 }}>{text.reading}</div>
              {pasted && <div style={{ fontSize: 15.5, lineHeight: 1.5, padding: '6px 10px', borderRadius: 6, marginLeft: -10, background: `rgba(232,160,32,${0.22 * pasteGlow})` }}>{ANSWER}</div>}
            </div>
          </Win>
        </div>
      )}

      {/* the trail the answer took, page -> chat -> notes; it breaks a week later */}
      {trailO > 0 && (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', zIndex: 5, opacity: trailO }}>
          {trail.slice(1).map((b, k) => {
            const a = trail[k];
            const d = curve(a, b);
            const gap = broke > 0 ? 0.12 * broke : 0;
            return (
              <g key={k}>
                {/* a dotted line drawn along its path (a solid mask stroke reveals the dots) */}
                <mask id={`lost-trail-${k}`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={2400} height={1500}>
                  <path d={d} fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.max(0, seg[k] - gap)} 2`} />
                </mask>
                <path d={d} fill="none" stroke={broke > 0.5 ? RED : C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 11" mask={`url(#lost-trail-${k})`} opacity={1 - 0.4 * broke} />
                {broke > 0 && (() => { const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; const s = pop(t, T.broke + k * 0.08, fps, 260, 14); return (
                  <g transform={`translate(${m.x} ${m.y}) scale(${0.5 + 0.5 * s})`} opacity={Math.min(1, s * 1.5)}>
                    <circle r={22} fill="#fff" stroke={RED} strokeWidth={3.5} /><path d="M -8 -8 L 8 8 M 8 -8 L -8 8" stroke={RED} strokeWidth={4} strokeLinecap="round" />
                  </g>); })()}
              </g>
            );
          })}
        </svg>
      )}

      {/* the screenshots: copied off the page, pasted into the chat, sent */}
      {shots.map((s) => {
        if (t < s.at + 0.05 || t > T.fall) return null;
        const o = ramp(t, T.fall - 0.25, T.fall, 1, 0) * (1 - 0.45 * dim);
        return (
          <div key={s.i} style={{ position: 'absolute', left: s.p.x - THUMB.w / 2, top: s.p.y - THUMB.h / 2, zIndex: 6, transform: `scale(${s.scale}) rotate(${(1 - s.fly) * (s.i - 1) * 4}deg)`, opacity: o }}>
            <Shot r={s.r} w={THUMB.w} h={THUMB.h} hl={hl} />
          </div>
        );
      })}
      {shots.map((s) => <Keys key={`c${s.i}`} keys={['Ctrl', 'C']} x={PAGE0.x + s.r.x + s.r.w - 20} y={PAGE0.y + s.r.y - 6} s={s.keyC} />)}
      <Keys keys={['Ctrl', 'V']} x={inComposer(1).x + THUMB.w / 2} y={inComposer(0).y - 36} s={keyV} />
      <Keys keys={['Ctrl', 'C']} x={chatA.x + 140} y={chatA.y - 52} s={keyC2} />
      <Keys keys={['Ctrl', 'V']} x={noteB.x + 220} y={noteB.y - 46} s={keyV2} />
      {/* the copied answer flying into the notes */}
      {copyFly > 0 && copyFly < 1 && (
        <div style={{ position: 'absolute', left: lerp(chatA.x, noteB.x, copyFly) - 160, top: lerp(chatA.y, noteB.y, copyFly) - 18 - Math.sin(copyFly * Math.PI) * 40, zIndex: 7, width: 360, padding: '8px 12px', borderRadius: 8, background: '#fff', boxShadow: '0 12px 28px rgba(0,0,0,0.2), 0 0 0 1.5px ' + C.amber, fontSize: 13.5, color: INK }}>{ANSWER}</div>
      )}

      {/* a week later */}
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: 'rgba(246,244,239,0.55)', opacity: dim, zIndex: 8 }} />}
      {cal > 0.01 && (
        <div style={{ position: 'absolute', left: 960 - 130, top: 300, width: 260, height: 290, zIndex: 9, transform: `scale(${0.8 + 0.2 * cal})`, opacity: Math.min(1, cal * 1.5), borderRadius: 18, background: '#fff', boxShadow: '0 24px 56px rgba(30,30,28,0.22), 0 0 0 1px #e1ded6', overflow: 'hidden', textAlign: 'center', fontFamily: FONT }}>
          <div style={{ height: 64, background: RED, color: '#fff', fontSize: 26, fontWeight: 700, lineHeight: '64px' }}>{text.weekdays[days % 7]}</div>
          <div style={{ fontSize: 120, fontWeight: 700, color: INK, lineHeight: '150px' }}>{3 + days}</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: C.muted }}>{days >= 7 ? text.later : ''}</div>
        </div>
      )}
      {later > 0.01 && (
        <div style={{ position: 'absolute', left: 960 - 380, top: 196, zIndex: 9, display: 'flex', alignItems: 'center', gap: 10, height: 44, padding: '0 18px 0 14px', borderRadius: 22, background: RED, color: '#fff', fontFamily: FONT, fontSize: 21, fontWeight: 700, boxShadow: '0 12px 28px rgba(30,30,28,0.2)', transform: `translateY(${(1 - later) * 14}px) scale(${0.9 + 0.1 * later})`, transformOrigin: 'left center', opacity: Math.min(1, later * 1.5) }}>
          <svg width={22} height={22} viewBox="0 0 24 24"><circle cx={12} cy={12} r={9} fill="none" stroke="#fff" strokeWidth={2.2} /><path d="M12 7v5.5l3.5 2" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" /></svg>
          {text.later}
        </div>
      )}
      {sb > 0.01 && (
        <div style={{ position: 'absolute', left: 960 - 380, top: 260, width: 760, zIndex: 9, transform: `translateY(${(1 - sb) * 20}px)`, opacity: Math.min(1, sb * 1.5), borderRadius: 18, background: '#fff', boxShadow: '0 24px 56px rgba(30,30,28,0.22), 0 0 0 1px #e1ded6', fontFamily: FONT }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 76, padding: '0 24px', fontSize: 28, color: INK, borderBottom: none > 0 ? '1px solid #eee' : 'none' }}>
            <svg width={28} height={28} viewBox="0 0 24 24"><circle cx={10.5} cy={10.5} r={6.5} fill="none" stroke={GREY} strokeWidth={2} /><path d="M15.5 15.5L20 20" stroke={GREY} strokeWidth={2} strokeLinecap="round" /></svg>
            <span>{QUERY.slice(0, qTyped)}</span>{qTyped < QUERY.length && <span style={{ width: 2, height: 30, background: INK }} />}
          </div>
          {none > 0 && (
            <div style={{ padding: '18px 24px 22px', opacity: Math.min(1, none * 1.5) }}>
              {[['chatgpt', 'ChatGPT', text.results[0]], ['notion', 'Notion', text.results[1]], ['zotero', 'Zotero', text.results[2]]].map(([app, name, res]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 14, height: 46, fontSize: 21 }}>
                  <AppTile app={app as 'chatgpt' | 'notion' | 'zotero'} size={28} />
                  <span style={{ width: 110, fontWeight: 600, color: INK }}>{name}</span>
                  <span style={{ color: RED, fontWeight: 500 }}>{res}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
