import React from 'react';
import { useVideoConfig } from 'remotion';
import { FONT } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { KF, css, kf } from './kf';
import { S } from './times';
import { storyEn } from '../strings/story-en';
import { AppName, AppTile } from './Brands';
import { TornPdf } from './Tear';

// Act 1, today's tools, drawn as light look-alikes with real-looking content (not Gamma's look; the apps carry their own
// marks): a reference manager, an AI chat app, a vault-style notes app and a docs-and-wiki app. Each paper dragged into
// the chat starts a new chat; the chats pile up; a search finds near-twins; the notes live in two more apps; one paper
// tears in four, a piece in each; it all piles up.
const RED = '#d6303e', BLUE = '#3874d8', PURPLE = '#8b6cf6', INK = '#0d0d0d', GREY = '#8f8f8f';
const PILE = { x: 960, y: 480 };
const REF = { w: 820, h: 600 };
const CHAT = { w: 820, h: 620 };
const NOTE = { w: 820, h: 420 };
const DRAGS = [S.CHUNK1, S.CHUNK2, S.CHUNK3];
const SEARCH = S.ANSWER + 0.35; // the chat app's search, while the voice asks which chat it was
const QMARK = SEARCH + 0.62;
// where the windows sit: side by side first; then a 2 × 2 grid with the notes apps, the gap in the middle for the paper
const POS = {
  ref: [{ x: 500, y: 430, s: 1 }, { x: 520, y: 262, s: 0.56 }],
  chat: [{ x: 1420, y: 430, s: 1 }, { x: 1400, y: 262, s: 0.56 }],
  vault: { x: 520, y: 692, s: 0.56 },
  docs: { x: 1400, y: 692, s: 0.56 },
};
// the torn paper's pieces land inside each app's main pane
const TORN_TO = [{ x: 600, y: 280, r: -9 }, { x: 1470, y: 275, r: 8 }, { x: 610, y: 705, r: 6 }, { x: 1470, y: 705, r: -7 }];
// the pile: a fanned stack so every app's title bar still peeks out
const STACK = { ref: { x: -90, y: -75, r: 6 }, chat: { x: 30, y: -30, r: -3 }, vault: { x: -60, y: 80, r: -3 }, docs: { x: 100, y: 120, r: 5 } };

const toPile = (base: KF[], at: { x: number; y: number; r: number }): KF[] => [
  ...base,
  { t: S.CRASH - 0.12 },
  { t: S.CRASH + 0.3, x: PILE.x + at.x, y: PILE.y + at.y, r: at.r, s: 0.4, o: 1, e: ease.in },
  { t: S.SNAP - 0.1 },
  { t: S.SNAP + 0.1, x: PILE.x, y: PILE.y, s: 0.12, o: 0, e: ease.in },
];

export type AppKind = 'ref' | 'chat' | 'vault' | 'docs';
const APP: Record<AppKind, AppName> = { ref: 'zotero', chat: 'chatgpt', vault: 'obsidian', docs: 'notion' };
/** The apps' real icons (Brands.tsx: the marks Gamma ships, with their sources). */
export const AppIcon: React.FC<{ kind: AppKind; size: number }> = ({ kind, size }) => <AppTile app={APP[kind]} size={size} />;

// ---- the library: real papers (the film's paper and its neighbours) ----
const LIBRARY: [string, string, string][] = [
  ['A quantum processor based on coherent transport of entangled atom arrays', 'Bluvstein et al.', '2022'],
  ['Parallel implementation of high-fidelity multiqubit gates with neutral atoms', 'Levine et al.', '2019'],
  ['Fast quantum gates for neutral atoms', 'Jaksch et al.', '2000'],
  ['Observation of Rydberg blockade between two atoms', 'Urban et al.', '2009'],
  ['Quantum information with Rydberg atoms', 'Saffman et al.', '2010'],
  ['Logical quantum processor based on reconfigurable atom arrays', 'Bluvstein et al.', '2024'],
  ['Probing many-body dynamics on a 51-atom quantum simulator', 'Bernien et al.', '2017'],
  ['Quantum phases of matter on a 256-atom programmable quantum simulator', 'Ebadi et al.', '2021'],
  ['Fault-tolerant quantum computation with high threshold in two dimensions', 'Raussendorf et al.', '2007'],
  ['An introduction to quantum error correction and fault-tolerant quantum computation', 'Gottesman', '2009'],
  ['Attention is all you need', 'Vaswani et al.', '2017'],
  ['Quantum computing in the NISQ era and beyond', 'Preskill', '2018'],
];
const DRAG_ROWS = [0, 1, 2];
const COLLECTIONS = ['Neutral atoms', 'Error correction', 'Machine learning', 'Reading group'];
// each dragged paper: its file, the new chat's title, the start of the answer
const CHATS = [
  { file: 'bluvstein2022.pdf', title: 'Atom transport paper summary', answer: 'The authors move entangled atoms between zones with optical tweezers, and the entanglement survives the move.' },
  { file: 'levine2019.pdf', title: 'Parallel CZ gates summary', answer: 'They run controlled-phase gates on several atom pairs at once, with fidelity above 97%.' },
  { file: 'jaksch2000.pdf', title: 'Rydberg gate proposal', answer: 'A proposal for fast two-qubit gates that use the dipole–dipole interaction of Rydberg atoms.' },
];
const OLD_CHATS = ['Summarize this PDF', 'Explain Fig. 2', 'New chat'];
const FLOOD = ['Summarize this paper', 'New chat', 'Transport fidelity?', 'PDF summary', 'Methods question', 'New chat', 'Summarize again', 'Fig. 3 explained', 'New chat'];
const QUERY = 'transport paper';

const Lights: React.FC<{ gap?: number }> = ({ gap = 8 }) => (
  <div style={{ display: 'flex', gap }}>{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}</div>
);
const TitleBar: React.FC<{ kind: AppKind; label: string; dark?: boolean }> = ({ kind, label, dark }) => (
  <div style={{ height: 40, flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', background: dark ? '#262626' : '#efefef', borderBottom: `1px solid ${dark ? '#333' : '#dadada'}` }}>
    <Lights />
    <div style={{ marginLeft: 8, display: 'flex' }}><AppIcon kind={kind} size={20} /></div>
    <span style={{ fontSize: 15, fontWeight: 600, color: dark ? '#cfcfcf' : '#444' }}>{label}</span>
  </div>
);
const Frame: React.FC<{ w: number; h: number; dark?: boolean; children: React.ReactNode }> = ({ w, h, dark, children }) => (
  <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, background: dark ? '#1e1e1e' : '#fff', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: FONT, boxShadow: `0 30px 70px rgba(30,30,28,${dark ? 0.32 : 0.2}), 0 0 0 1px ${dark ? '#3a3a3a' : '#d6d6d6'}` }}>{children}</div>
);
const PdfGlyph: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 20 24" style={{ flex: 'none' }}><path d="M3 1h10l5 5v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="#fff" stroke={RED} strokeWidth={1.6} /><rect x={4} y={13} width={12} height={6} rx={1} fill={RED} /></svg>
);
const Ellipsis: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...style }}>{children}</div>
);

/** A reference manager: collections on the left, the library's items, the row being dragged selected. */
const RefWindow: React.FC<{ t: number }> = ({ t }) => {
  const dragging = DRAGS.findIndex((d) => t >= d - 0.12 && t < d + 0.5);
  return (
    <Frame w={REF.w} h={REF.h}>
      <TitleBar kind="ref" label={storyEn.ui.refApp} />
      <div style={{ height: 44, flex: 'none', display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px', borderBottom: '1px solid #e2e2e2', background: '#fafafa' }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 22, height: 22, borderRadius: 5, background: '#e6e6e6' }} />)}
        <div style={{ marginLeft: 'auto', width: 230, height: 28, borderRadius: 7, background: '#fff', border: '1px solid #d9d9d9', display: 'flex', alignItems: 'center', padding: '0 10px', fontSize: 13, color: '#9a9a9a' }}>All Fields &amp; Tags</div>
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ width: 200, flex: 'none', background: '#f4f4f4', borderRight: '1px solid #dedede', padding: '14px 10px', fontSize: 15, color: '#333' }}>
          <div style={{ fontWeight: 700, padding: '5px 8px' }}>My Library</div>
          {COLLECTIONS.map((c, i) => (
            <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px 6px 18px', borderRadius: 6, background: i === 0 ? '#dbe6f8' : 'transparent' }}>
              <svg width={15} height={12} viewBox="0 0 16 12" style={{ flex: 'none' }}><path d="M1 2a1 1 0 0 1 1-1h4l1.5 1.5H14a1 1 0 0 1 1 1V11H1z" fill={i === 0 ? BLUE : '#9aa3ad'} /></svg>
              <Ellipsis>{c}</Ellipsis>
            </div>
          ))}
          <div style={{ padding: '10px 8px 4px', color: '#777' }}>Unfiled Items</div>
          <div style={{ padding: '4px 8px', color: '#777' }}>Trash</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 14.5 }}>
          <div style={{ display: 'flex', gap: 12, padding: '9px 14px', background: '#fafafa', borderBottom: '1px solid #e4e4e4', fontSize: 13, fontWeight: 600, color: '#666' }}>
            <span style={{ flex: 1 }}>Title</span><span style={{ width: 128 }}>Creator</span><span style={{ width: 40 }}>Year</span>
          </div>
          {LIBRARY.map(([title, who, year], i) => {
            const sel = dragging >= 0 && DRAG_ROWS[dragging] === i;
            return (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 35, padding: '0 14px', background: sel ? BLUE : i % 2 ? '#f8f8f8' : '#fff', color: sel ? '#fff' : '#222' }}>
                <PdfGlyph size={13} />
                <Ellipsis style={{ flex: 1 }}>{title}</Ellipsis>
                <Ellipsis style={{ width: 128, color: sel ? '#e8efff' : '#555' }}>{who}</Ellipsis>
                <span style={{ width: 40, color: sel ? '#e8efff' : '#555' }}>{year}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Frame>
  );
};

/** An AI chat app (light): each paper starts a new chat; the list floods; a search finds near-twins, none certain. */
const ChatWindow: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const made = DRAGS.filter((d) => t >= d + 0.42).length; // chats started so far
  const k = made - 1; // the chat on screen
  const flood = Math.floor(ramp(t, S.ANSWER, S.ANSWER + 0.9, 0, FLOOD.length, (x) => x));
  const search = ramp(t, SEARCH - 0.15, SEARCH + 0.05, 0, 1, ease.out);
  const typed = Math.round(ramp(t, SEARCH + 0.05, SEARCH + 0.5, 0, 1, (x) => x) * QUERY.length);
  const q = pop(t, QMARK, fps, 260, 15);
  // newest first: the flood, then the three new chats, then the old ones
  const list = [...FLOOD.slice(0, flood).reverse(), ...CHATS.slice(0, made).map((c) => c.title).reverse(), ...OLD_CHATS];
  const doubt = (s: string) => /summar|transport|new chat|pdf/i.test(s); // what a search for "transport paper" might be
  const chat = k >= 0 ? CHATS[k] : null;
  const sentAt = k >= 0 ? DRAGS[k] + 0.42 : 0;
  const bubble = pop(t, sentAt, fps, 240, 20);
  const streamed = chat ? Math.round(ramp(t, sentAt + 0.18, sentAt + 0.62, 0, 1, (x) => x) * chat.answer.length) : 0;
  const dropping = DRAGS.some((d) => t >= d + 0.3 && t < d + 0.44);
  return (
    <Frame w={CHAT.w} h={CHAT.h}>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ width: 250, flex: 'none', background: '#f9f9f9', borderRight: '1px solid #ececec', padding: '14px 10px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '0 6px 18px' }}><Lights /></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', fontSize: 15, fontWeight: 500, color: INK }}>
            <svg width={17} height={17} viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" /></svg>New chat
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 36, padding: '0 10px', borderRadius: 9, fontSize: 15, color: INK, background: `rgba(0,0,0,${0.05 * search})`, boxShadow: `inset 0 0 0 1px rgba(0,0,0,${0.12 * search})` }}>
            <svg width={17} height={17} viewBox="0 0 24 24"><circle cx={10.5} cy={10.5} r={6.5} fill="none" stroke={INK} strokeWidth={1.8} /><path d="M15.5 15.5L20 20" stroke={INK} strokeWidth={1.8} strokeLinecap="round" /></svg>
            {search > 0 ? <span>{QUERY.slice(0, typed)}{typed < QUERY.length && <span style={{ display: 'inline-block', width: 1.5, height: 16, background: INK, marginLeft: 1, marginBottom: -3 }} />}</span> : 'Search chats'}
          </div>
          <div style={{ fontSize: 13, color: GREY, padding: '16px 10px 6px' }}>Chats</div>
          <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
            {list.map((title, i) => {
              // the newest rows slide in: the flood one by one, a new chat as its paper drops
              const inn = i < flood ? pop(t, S.ANSWER + ((flood - 1 - i) / FLOOD.length) * 0.9, fps, 260, 20)
                : i < flood + made ? pop(t, DRAGS[made - 1 - (i - flood)] + 0.42, fps, 240, 20) : 1;
              const active = i === 0 && made > 0 && flood === 0;
              const qm = q > 0 && doubt(title);
              return (
                <div key={`${title}-${i}`} style={{ display: 'flex', alignItems: 'center', height: 34, padding: '0 10px', borderRadius: 9, background: active ? '#ececec' : 'transparent', fontSize: 15, color: INK, opacity: Math.min(1, inn * 1.5) * (q > 0 && !qm ? 1 - 0.55 * q : 1), transform: `translateX(${(1 - inn) * -14}px)` }}>
                  <Ellipsis style={{ flex: 1 }}>{title}</Ellipsis>
                  {qm && <span style={{ marginLeft: 6, width: 20, height: 20, flex: 'none', borderRadius: 10, background: RED, color: '#fff', fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${q})` }}>?</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          <div style={{ position: 'absolute', left: 20, top: 16, fontSize: 18, fontWeight: 600, color: INK }}>ChatGPT <span style={{ color: GREY, fontWeight: 400 }}>⌄</span></div>
          {chat && (
            <div key={k} style={{ position: 'absolute', left: 36, right: 36, top: 70 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, transform: `translateY(${(1 - bubble) * 14}px)`, opacity: Math.min(1, bubble * 1.5) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 14, border: '1px solid #e3e3e3', background: '#fff' }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: RED, color: '#fff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>PDF</div>
                  <div><div style={{ fontSize: 14, fontWeight: 600, color: INK }}>{chat.file}</div><div style={{ fontSize: 12, color: GREY }}>PDF</div></div>
                </div>
                <div style={{ padding: '10px 16px', borderRadius: 18, background: '#f4f4f4', fontSize: 15.5, color: INK }}>Summarize this paper.</div>
              </div>
              <div style={{ marginTop: 18, fontSize: 15.5, lineHeight: 1.5, color: INK }}>{chat.answer.slice(0, streamed)}</div>
            </div>
          )}
          <div style={{ position: 'absolute', left: 26, right: 26, bottom: 22, height: 56, borderRadius: 28, background: '#fff', boxShadow: `0 0 0 ${dropping ? 2 : 1}px ${dropping ? BLUE : '#e3e3e3'}, 0 4px 14px rgba(0,0,0,0.05)`, display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px 0 18px', fontSize: 15.5, color: '#9b9b9b' }}>
            <span style={{ fontSize: 22, color: INK }}>+</span><span style={{ flex: 1 }}>Ask anything</span>
            <div style={{ width: 36, height: 36, borderRadius: 18, background: '#d7d7d7' }} />
          </div>
        </div>
      </div>
    </Frame>
  );
};

/** A vault-style notes app (dark): a note with wiki-links, in its own files. */
const VaultWindow: React.FC = () => (
  <Frame w={NOTE.w} h={NOTE.h} dark>
    <TitleBar kind="vault" label={storyEn.ui.notesApp} dark />
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <div style={{ width: 180, flex: 'none', background: '#262626', padding: '14px 12px', fontSize: 15, color: '#bdbdbd' }}>
        <div style={{ color: '#9a9a9a', fontSize: 13, marginBottom: 8 }}>Reading notes</div>
        {['Bluvstein 2022', 'Levine 2019', 'Rydberg gates', 'Untitled 3'].map((f, i) => (
          <Ellipsis key={f} style={{ padding: '6px 8px', borderRadius: 6, background: i === 0 ? 'rgba(139,108,246,0.25)' : 'transparent', color: i === 0 ? '#e9e3ff' : '#bdbdbd' }}>{f}</Ellipsis>
        ))}
      </div>
      <div style={{ flex: 1, padding: '22px 30px', color: '#dcdcdc', fontSize: 16, lineHeight: 1.6 }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#f2f2f2', marginBottom: 10 }}>Bluvstein 2022</div>
        <div>Entangled qubits survive a 110 µm move.</div>
        <div>Gate: see <span style={{ color: PURPLE }}>[[Levine 2019]]</span>, <span style={{ color: PURPLE }}>[[Rydberg gates]]</span></div>
        <div style={{ color: PURPLE }}>#neutral-atoms</div>
      </div>
    </div>
  </Frame>
);

/** A docs-and-wiki app (light): a reading-notes page. */
const DocsWindow: React.FC = () => (
  <Frame w={NOTE.w} h={NOTE.h}>
    <TitleBar kind="docs" label={storyEn.ui.docsApp} />
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <div style={{ width: 180, flex: 'none', background: '#f7f7f5', borderRight: '1px solid #ececea', padding: '14px 12px', fontSize: 15, color: '#5f5e5b' }}>
        <div style={{ fontWeight: 600, color: '#37352f', marginBottom: 10 }}>Lab notes</div>
        {['Reading list', 'Neutral atoms', 'Experiments', 'Group meeting'].map((p, i) => (
          <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px', borderRadius: 5, background: i === 1 ? '#ebebea' : 'transparent' }}>
            <div style={{ width: 13, height: 15, flex: 'none', borderRadius: 2, border: '1.5px solid #a5a4a0' }} /><Ellipsis>{p}</Ellipsis>
          </div>
        ))}
      </div>
      <div style={{ flex: 1, padding: '24px 34px', color: '#37352f', fontSize: 16, lineHeight: 1.65 }}>
        <div style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Neutral atoms</div>
        <div>• Transport keeps entanglement (Fig. 1c)</div>
        <div>• Parallel CZ gates, fidelity ≥ 97.4%</div>
        <div style={{ color: '#9b9a97' }}>• To read: Jaksch 2000</div>
      </div>
    </div>
  </Frame>
);

/** The pointer (a macOS-style arrow). */
const Cursor: React.FC<{ x: number; y: number; o: number; down: boolean }> = ({ x, y, o, down }) => (
  <svg width={30} height={36} viewBox="0 0 24 28" style={{ position: 'absolute', left: x - 4, top: y - 2, opacity: o, transform: `scale(${down ? 0.9 : 1})`, transformOrigin: '4px 2px', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.3))' }}>
    <path d="M4 2.5v18.2l4.6-4.3 3.1 7 3.2-1.4-3-6.9h6.4z" fill="#111" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

/** Act 1: each paper goes into a new chat; which chat was it? the notes live in other apps; one paper torn four ways. */
export const Problems: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > S.SNAP + 0.15) return null;
  const shake = t > S.CRASH + 0.25 && t < S.CRASH + 0.75 ? Math.sin((t - S.CRASH) * 90) * 9 * (1 - (t - S.CRASH - 0.25) / 0.5) : 0;
  const squeeze = ramp(t, S.SNAP - 0.9, S.SNAP, 1, 0.86, ease.in);
  const back = { t: S.RESET - 0.05 }; // the two first apps step back for the notes apps
  const step = (p: { x: number; y: number; s: number }): KF => ({ t: S.RESET + 0.32, ...p, e: ease.soft });

  const ref = kf(toPile([{ t: 0.0, x: POS.ref[0].x, y: POS.ref[0].y + 50, s: 0.94, o: 0 }, { t: 0.4, ...POS.ref[0], o: 1, pop: true, stiff: 170, damp: 19 }, back, step(POS.ref[1])], STACK.ref), t, fps);
  const chat = kf(toPile([{ t: 0.15, x: POS.chat[0].x, y: POS.chat[0].y + 50, s: 0.94, o: 0 }, { t: 0.55, ...POS.chat[0], o: 1, pop: true, stiff: 170, damp: 19 }, back, step(POS.chat[1])], STACK.chat), t, fps);
  const vault = kf(toPile([{ t: S.RESET + 0.05, x: POS.vault.x, y: 1300, r: -4, s: POS.vault.s, o: 0 }, { t: S.RESET + 0.08, o: 1 }, { t: S.RESET + 0.48, ...POS.vault, r: -2, pop: true, stiff: 170, damp: 18 }], STACK.vault), t, fps);
  const docs = kf(toPile([{ t: S.RESET + 0.15, x: POS.docs.x, y: 1300, r: 3, s: POS.docs.s, o: 0 }, { t: S.RESET + 0.18, o: 1 }, { t: S.RESET + 0.58, ...POS.docs, r: 2, pop: true, stiff: 170, damp: 18 }], STACK.docs), t, fps);
  const dock = ramp(t, 0.1, 0.45, 0, 1, ease.out) * ramp(t, S.RESET - 0.2, S.RESET + 0.15, 1, 0, ease.in);

  // the pointer: to each row, a drag into the chat's composer, then to the chat search
  const R0 = POS.ref[0], C0 = POS.chat[0];
  const rowAt = (i: number) => ({ x: R0.x - REF.w / 2 + 200 + 150, y: R0.y - REF.h / 2 + 40 + 44 + 33 + i * 35 + 17 });
  const drop = { x: C0.x - CHAT.w / 2 + 250 + 200, y: C0.y + CHAT.h / 2 - 50 };
  const searchBox = { x: C0.x - CHAT.w / 2 + 110, y: C0.y - CHAT.h / 2 + 14 + 30 + 36 + 18 };
  const pk: KF[] = [{ t: 0.55, x: rowAt(0).x + 60, y: rowAt(0).y + 120, o: 0 }, { t: 0.75, o: 1 }];
  DRAGS.forEach((d, i) => {
    pk.push({ t: d - 0.18, ...rowAt(DRAG_ROWS[i]), e: ease.inOut });
    pk.push({ t: d });
    pk.push({ t: d + 0.4, ...drop, e: ease.inOut });
    pk.push({ t: d + 0.46 });
  });
  pk.push({ t: SEARCH - 0.2, ...searchBox, e: ease.inOut }, { t: S.RESET - 0.25 }, { t: S.RESET, o: 0 });
  const ptr = kf(pk, t, fps);
  const dragK = DRAGS.findIndex((d) => t >= d && t < d + 0.44);
  const down = dragK >= 0 || (t >= SEARCH - 0.2 && t < SEARCH - 0.1);

  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, transform: `translate(${shake}px, ${shake * 0.6}px) scale(${squeeze})`, transformOrigin: `${PILE.x}px ${PILE.y}px` }}>
      {ref.o > 0.01 && <div style={{ position: 'absolute', left: 0, top: 0, ...css(ref) }}><RefWindow t={t} /></div>}
      {chat.o > 0.01 && <div style={{ position: 'absolute', left: 0, top: 0, ...css(chat) }}><ChatWindow t={t} fps={fps} /></div>}
      {vault.o > 0.01 && <div style={{ position: 'absolute', left: 0, top: 0, ...css(vault) }}><VaultWindow /></div>}
      {docs.o > 0.01 && <div style={{ position: 'absolute', left: 0, top: 0, ...css(docs) }}><DocsWindow /></div>}
      {/* one paper, torn in four: a piece lands in each app */}
      <TornPdf at={[960, 470]} from={S.RESET + 0.08} tear={S.RESET + 0.62} gone={S.CRASH - 0.15} to={TORN_TO} />
      {/* the dragged paper, under the pointer, shrinking into the chat's composer */}
      {dragK >= 0 && (() => {
        const d = DRAGS[dragK];
        const u = ramp(t, d, d + 0.4, 0, 1, ease.inOut);
        const s = lerp(1, 0.55, ramp(t, d + 0.25, d + 0.42, 0, 1, ease.in)) * pop(t, d - 0.02, fps, 300, 20);
        return (
          <div style={{ position: 'absolute', left: ptr.x + 16, top: ptr.y + 10, transform: `rotate(${lerp(-3, 4, u)}deg) scale(${s})`, transformOrigin: 'left top', opacity: ramp(t, d + 0.38, d + 0.44, 1, 0) }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px 9px 10px', borderRadius: 10, background: '#fff', boxShadow: '0 14px 30px rgba(0,0,0,0.22), 0 0 0 1px #dcdcdc', fontSize: 14, fontWeight: 600, color: INK, whiteSpace: 'nowrap' }}>
              <PdfGlyph size={16} />{CHATS[dragK].file}
            </div>
          </div>
        );
      })()}
      {ptr.o > 0.01 && <Cursor x={ptr.x} y={ptr.y} o={ptr.o} down={down} />}
      {dock > 0 && (
        <div style={{ position: 'absolute', left: 960, top: 790, transform: `translate(-50%, ${(1 - dock) * 50}px)`, opacity: dock, display: 'flex', gap: 18, padding: '12px 20px', borderRadius: 24, background: 'rgba(255,255,255,0.7)', boxShadow: '0 10px 30px rgba(0,0,0,0.10), 0 0 0 1px rgba(0,0,0,0.06)' }}>
          {(['ref', 'chat', 'vault', 'docs'] as const).map((k, i) => {
            const bounce = [0.05, 0.2, S.RESET, S.RESET + 0.15][i];
            const b = t >= bounce && t < bounce + 0.5 ? Math.sin(((t - bounce) / 0.5) * Math.PI) : 0;
            return <div key={k} style={{ transform: `translateY(${-b * 16}px)`, display: 'flex' }}><AppIcon kind={k} size={60} /></div>;
          })}
        </div>
      )}
    </div>
  );
};
