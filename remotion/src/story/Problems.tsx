import React from 'react';
import { useVideoConfig } from 'remotion';
import { FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { KF, css, kf, rnd } from './kf';
import { S } from './times';
import { storyEn } from '../strings/story-en';

// Today's tools as generic look-alikes (not Gamma's look and not the vendors' logos):
// a reference manager (red), an AI chat app (dark sidebar of chats), a vault-style notes app
// (dark, purple) and a docs-and-wiki app (white, plain).
const RED = '#c8102e', PURPLE = '#7c5cff', CHAT_DARK = '#171717';
const PILE = { x: 960, y: 490 };
const REF = { w: 700, h: 520 };
const CHAT = { w: 820, h: 600 };
const NOTE_W = 600, NOTE_H = 300;
const DRAGS = [S.CHUNK1, S.CHUNK2, S.CHUNK3];
const OLD_CHATS = 3; // sessions that already exist before the first drag
// where the four windows sit: before problem 3, and after the two notes apps arrive
// (two rows with a clear gap between them for the broken links and their marks)
const POS = {
  ref: [{ x: 470, y: 470, s: 1 }, { x: 520, y: 365, s: 0.66 }],
  chat: [{ x: 1390, y: 470, s: 1 }, { x: 1380, y: 365, s: 0.66 }],
  vault: { x: 560, y: 848, s: 0.92 },
  docs: { x: 1360, y: 848, s: 0.92 },
};
// the pile: a fanned stack (offsets from PILE) so every app's title bar still peeks out
const STACK = {
  ref: { x: -90, y: -75, r: 6 },
  chat: { x: 30, y: -30, r: -3 },
  vault: { x: -60, y: 80, r: -3 },
  docs: { x: 100, y: 120, r: 5 },
};

const toPile = (base: KF[], at: { x: number; y: number; r: number }): KF[] => [
  ...base,
  { t: S.CRASH - 0.12 },
  { t: S.CRASH + 0.3, x: PILE.x + at.x, y: PILE.y + at.y, r: at.r, s: 0.45, o: 1, e: ease.in },
  { t: S.SNAP - 0.1 },
  { t: S.SNAP + 0.1, x: PILE.x, y: PILE.y, s: 0.12, o: 0, e: ease.in },
];

const Bar: React.FC<{ w: number | string; c: string; h?: number; mb?: number }> = ({ w, c, h = 9, mb = 0 }) => <div style={{ height: h, width: w, background: c, borderRadius: 3, marginBottom: mb }} />;

export type AppKind = 'ref' | 'chat' | 'vault' | 'docs';
/** Generic app icons for the dock and the title bars. */
export const AppIcon: React.FC<{ kind: AppKind; size: number }> = ({ kind, size }) => {
  if (kind === 'ref') return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill={RED} />
      <path d="M10 11h6.5v18H10zM18 11h6.5v18H18z" fill="#fff" opacity={0.95} /><path d="M26 12.4l5-1.4 4.6 16.6-5 1.4z" fill="#fff" opacity={0.75} /></svg>
  );
  if (kind === 'chat') return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill={CHAT_DARK} />
      <path d="M10 13a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-7l-5 4v-4a4 4 0 0 1-4-4z" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M20 13.5l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff" /></svg>
  );
  if (kind === 'vault') return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill="#262335" />
      <path d="M20 7l9 9-4 17-10-4-4-10z" fill={PURPLE} /><path d="M20 7l-5 6 4 7 6-4z" fill="#b8a6ff" opacity={0.9} /></svg>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect x={1} y={1} width={38} height={38} rx={9} fill="#fff" stroke="#1f1f1f" strokeWidth={2} />
      <path d="M12 10h12l5 5v15H12z" fill="none" stroke="#1f1f1f" strokeWidth={2.2} strokeLinejoin="round" /><path d="M16 19h9M16 23h9M16 27h6" stroke="#1f1f1f" strokeWidth={2} strokeLinecap="round" /></svg>
  );
};

const TitleBar: React.FC<{ kind: AppKind; label: string; dark?: boolean }> = ({ kind, label, dark }) => (
  <div style={{ height: 40, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', background: dark ? '#2a2a2a' : '#ececec', borderBottom: `1px solid ${dark ? '#3a3a3a' : '#d6d6d6'}` }}>
    {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 11, height: 11, borderRadius: 6, background: c }} />)}
    <div style={{ marginLeft: 10, display: 'flex' }}><AppIcon kind={kind} size={20} /></div>
    <span style={{ fontSize: 15, fontWeight: 600, color: dark ? '#d4d4d4' : '#3c3c3c' }}>{label}</span>
  </div>
);

const Frame: React.FC<{ w: number; h: number; dark?: boolean; children: React.ReactNode }> = ({ w, h, dark, children }) => (
  <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, background: dark ? '#1e1e1e' : '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: `0 22px 50px rgba(0,0,0,${dark ? 0.3 : 0.18}), 0 0 0 1px ${dark ? '#3a3a3a' : '#d0d0d0'}` }}>{children}</div>
);

const Broken: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (s > 0 ? (
  <g transform={`translate(${x} ${y}) scale(${0.5 + 0.5 * s})`} opacity={Math.min(1, s * 1.5)}>
    <circle r={28} fill="#f6f4ef" stroke="#dc2626" strokeWidth={4} />
    <path d="M -10 -10 L 10 10 M 10 -10 L -10 10" stroke="#dc2626" strokeWidth={5} strokeLinecap="round" />
  </g>
) : null);

/** Act 1: each paper goes into a different chat; which chat was it? the notes live in other apps; it piles up. */
export const Problems: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > S.SNAP + 0.15) return null;
  const U = storyEn.ui;
  const shake = t > S.CRASH + 0.25 && t < S.CRASH + 0.75 ? Math.sin((t - S.CRASH) * 90) * 9 * (1 - (t - S.CRASH - 0.25) / 0.5) : 0;
  const squeeze = ramp(t, S.SNAP - 0.9, S.SNAP, 1, 0.86, ease.in);
  const back = { t: S.RESET - 0.05 }; // the two first apps step back for the notes apps
  const step = (p: { x: number; y: number; s: number }): KF => ({ t: S.RESET + 0.45, ...p, e: ease.soft });

  const ref = kf(toPile([{ t: 0.05, x: POS.ref[0].x - 60, y: POS.ref[0].y + 40, s: 0.9, o: 0 }, { t: 0.55, ...POS.ref[0], o: 1, pop: true, stiff: 120, damp: 15 }, back, step(POS.ref[1])], STACK.ref), t, fps);
  const chat = kf(toPile([{ t: 0.3, x: POS.chat[0].x + 80, y: POS.chat[0].y + 40, s: 0.9, o: 0 }, { t: 0.85, ...POS.chat[0], o: 1, pop: true, stiff: 120, damp: 15 }, back, step(POS.chat[1])], STACK.chat), t, fps);
  const vault = kf(toPile([{ t: S.RESET + 0.1, x: POS.vault.x, y: 1300, r: -4, s: POS.vault.s, o: 0 }, { t: S.RESET + 0.13, o: 1 }, { t: S.RESET + 0.7, ...POS.vault, r: -2, pop: true, stiff: 110, damp: 15 }], STACK.vault), t, fps);
  const docs = kf(toPile([{ t: S.RESET + 0.3, x: POS.docs.x, y: 1300, r: 3, s: POS.docs.s, o: 0 }, { t: S.RESET + 0.33, o: 1 }, { t: S.RESET + 0.9, ...POS.docs, r: 2, pop: true, stiff: 110, damp: 15 }], STACK.docs), t, fps);
  const dock = ramp(t, 0, 0.4, 0, 1, ease.out) * ramp(t, S.RESET - 0.2, S.RESET + 0.2, 1, 0, ease.in);

  const sessions = DRAGS.filter((d) => t >= d + 0.45).length;
  const flood = Math.floor(ramp(t, S.ANSWER, S.ANSWER + 1.6, 0, 9));
  const nSessions = OLD_CHATS + sessions + flood;
  const listScroll = ramp(t, S.ANSWER + 0.6, S.ANSWER + 2.2, 0, -150, ease.inOut);
  const current = sessions > 0 ? DRAGS[sessions - 1] : -1;
  const search = ramp(t, S.STAMP - 0.35, S.STAMP, 0, 1, ease.out);
  const qmarks = pop(t, S.STAMP + 0.25, fps, 200, 13);
  const link = ramp(t, S.RESET + 0.95, S.RESET + 1.3, 0, 1, ease.out) * ramp(t, S.CRASH - 0.2, S.CRASH, 1, 0);
  const snap = pop(t, S.RESET + 1.35, fps, 220, 13);

  // broken links, chat -> each notes app, drawn behind the windows (the marks sit in the gap between the rows);
  // the ends tuck a few px under the frames so they meet the edges even with the windows' tilt
  type Pt = { x: number; y: number };
  const chatBottom = { x: chat.x - 80 * chat.s, y: chat.y + (CHAT.h / 2) * chat.s - 6 };
  const vTop = { x: vault.x + 120 * vault.s, y: vault.y - (NOTE_H / 2) * vault.s + 8 }, dTop = { x: docs.x - 40 * docs.s, y: docs.y - (NOTE_H / 2) * docs.s + 8 };
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const toward = (a: Pt, b: Pt, u: number) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, transform: `translate(${shake}px, ${shake * 0.6}px) scale(${squeeze})`, transformOrigin: `${PILE.x}px ${PILE.y}px` }}>
      {link > 0 && (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {[vTop, dTop].map((p, i) => {
            const e = toward(chatBottom, p, link); // drawn out of the chat toward each app
            return <path key={i} d={`M ${chatBottom.x} ${chatBottom.y} L ${e.x} ${e.y}`} fill="none" stroke="#e8a020" strokeWidth={4} strokeLinecap="round" strokeDasharray="10 12" opacity={Math.min(1, link * 2)} />;
          })}
        </svg>
      )}
      {ref.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(ref) }}>
          <Frame w={REF.w} h={REF.h}>
            <TitleBar kind="ref" label={U.refApp} />
            <div style={{ display: 'flex', height: REF.h - 40 }}>
              <div style={{ width: 170, background: '#f3f3f3', borderRight: '1px solid #dcdcdc', padding: 16 }}>
                {[110, 90, 120, 80, 100].map((w, i) => <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}><div style={{ width: 14, height: 11, borderRadius: 2, background: i === 1 ? RED : '#9a9a9a' }} /><Bar w={w * 0.8} c="#c4c4c4" /></div>)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 10, padding: '10px 14px', background: '#f7f7f7', borderBottom: '1px solid #e2e2e2', fontSize: 13, fontWeight: 600, color: '#6b6b6b' }}><span style={{ width: 270 }}>Title</span><span style={{ width: 120 }}>Creator</span><span>Year</span></div>
                {Array.from({ length: 11 }, (_, i) => {
                  const dragged = DRAGS.some((d, k) => [1, 4, 7][k] === i && t >= d && t < d + 0.5);
                  return (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '9px 14px', background: dragged ? '#fde2e5' : i % 2 ? '#fafafa' : '#fff' }}>
                      <div style={{ width: 14, height: 17, border: `1.5px solid ${RED}`, borderRadius: 2, opacity: 0.8 }} />
                      <div style={{ width: 244 }}><Bar w={`${60 + rnd(9, i) * 38}%`} c="#bdbdbd" /></div>
                      <div style={{ width: 120 }}><Bar w={`${40 + rnd(10, i) * 50}%`} c="#d4d4d4" /></div>
                      <Bar w={34} c="#d4d4d4" />
                    </div>
                  );
                })}
              </div>
            </div>
          </Frame>
        </div>
      )}
      {chat.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(chat) }}>
          <Frame w={CHAT.w} h={CHAT.h}>
            <TitleBar kind="chat" label={U.aiChat} />
            <div style={{ display: 'flex', height: CHAT.h - 40 }}>
              <div style={{ width: 250, background: CHAT_DARK, padding: '14px 12px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 10px', borderRadius: 8, border: '1px solid #3a3a3a', color: '#ececec', fontSize: 15, fontWeight: 500, marginBottom: 10, flex: 'none' }}>＋ {U.newChat}</div>
                <div style={{ height: 38, marginBottom: 8, flex: 'none' }}>
                  {search > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#2f2f2f', opacity: search }}>
                      <svg width={16} height={16} viewBox="0 0 24 24"><circle cx={10} cy={10} r={6.5} fill="none" stroke="#aaa" strokeWidth={2.4} /><path d="M15 15l5 5" stroke="#aaa" strokeWidth={2.4} strokeLinecap="round" /></svg>
                      <span style={{ fontSize: 14, color: '#bbb', whiteSpace: 'nowrap' }}>{U.chatSearch.slice(0, Math.round(search * U.chatSearch.length))}</span>
                    </div>
                  )}
                </div>
                {/* the list scrolls inside its own clipped area, never over the button or the search box */}
                <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: listScroll }}>
                    {Array.from({ length: nSessions }, (_, k) => {
                      const i = nSessions - 1 - k;
                      const isNew = i >= OLD_CHATS && i < OLD_CHATS + sessions;
                      const active = isNew && i === OLD_CHATS + sessions - 1 && flood === 0;
                      const appear = isNew ? pop(t, DRAGS[i - OLD_CHATS] + 0.45, fps, 170, 15) : 1;
                      return (
                        <div key={i} style={{ position: 'relative', display: 'flex', alignItems: 'center', height: 38, padding: '0 10px', borderRadius: 8, background: active ? '#2f2f2f' : 'transparent', transform: `scale(${0.85 + 0.15 * appear})`, transformOrigin: 'left center', opacity: Math.min(1, appear * 1.5) }}>
                          <div style={{ flex: 1 }}><Bar w={`${50 + rnd(21, i) * 38}%`} c={active ? '#e5e5e5' : '#8e8e8e'} /></div>
                          {qmarks > 0 && i % 3 === 1 && <span style={{ width: 18, textAlign: 'center', fontSize: 20, fontWeight: 700, color: '#ff6b6b', transform: `scale(${qmarks})`, opacity: Math.min(1, qmarks * 1.5) }}>?</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div style={{ flex: 1, position: 'relative', background: '#fff' }}>
                {current >= 0 && (() => {
                  const b = pop(t, current + 0.45, fps, 150, 15);
                  return (
                    <div key={current} style={{ position: 'absolute', right: 26, top: 28, width: 290, borderRadius: 18, background: '#f2f2f2', padding: '14px 16px', transform: `scale(${0.8 + 0.2 * b})`, transformOrigin: 'right top', opacity: Math.min(1, b * 1.4) }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                        <div style={{ width: 30, height: 36, borderRadius: 4, background: RED, color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 3 }}>PDF</div>
                        <Bar w={150} c="#b9b9b9" />
                      </div>
                      <Bar w="85%" c="#c9c9c9" mb={8} /><Bar w="55%" c="#c9c9c9" />
                    </div>
                  );
                })()}
                <div style={{ position: 'absolute', left: 26, right: 26, bottom: 22, height: 54, borderRadius: 27, background: '#f4f4f4', border: '1px solid #e3e3e3' }}>
                  <div style={{ position: 'absolute', right: 9, top: 9, width: 36, height: 36, borderRadius: 18, background: CHAT_DARK }} />
                </div>
              </div>
            </div>
          </Frame>
        </div>
      )}
      {vault.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(vault) }}>
          <Frame w={NOTE_W} h={NOTE_H} dark>
            <TitleBar kind="vault" label={U.notesApp} dark />
            <div style={{ display: 'flex', height: NOTE_H - 40 }}>
              <div style={{ width: 150, background: '#262626', padding: 14 }}>
                {[90, 70, 105, 60, 85].map((w, i) => <div key={i} style={{ marginBottom: 12 }}><Bar w={w} c={i === 2 ? PURPLE : '#555'} /></div>)}
              </div>
              <div style={{ flex: 1, padding: '20px 24px' }}>
                <Bar w={220} c="#d8d8d8" h={15} mb={18} />
                {[92, 80, 60, 86, 70].map((w, i) => <Bar key={i} w={`${w}%`} c={i === 2 ? '#8f7bff' : '#6b6b6b'} mb={12} />)}
              </div>
            </div>
          </Frame>
        </div>
      )}
      {docs.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(docs) }}>
          <Frame w={NOTE_W} h={NOTE_H}>
            <TitleBar kind="docs" label={U.docsApp} />
            <div style={{ display: 'flex', height: NOTE_H - 40 }}>
              <div style={{ width: 150, background: '#f7f7f5', borderRight: '1px solid #ececea', padding: 14 }}>
                {[80, 95, 70, 88, 60].map((w, i) => <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: '#d9d9d6' }} /><Bar w={w * 0.75} c="#c7c7c3" /></div>)}
              </div>
              <div style={{ flex: 1, padding: '18px 26px' }}>
                <div style={{ width: 34, height: 34, borderRadius: 6, background: '#efefec', marginBottom: 10 }} />
                <Bar w={240} c="#37352f" h={16} mb={16} />
                {[90, 74, 84, 58].map((w, i) => <Bar key={i} w={`${w}%`} c="#cfcfca" mb={11} />)}
              </div>
            </div>
          </Frame>
        </div>
      )}
      {link > 0 && (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
          <Broken {...mid(chatBottom, vTop)} s={snap} />
          <Broken {...mid(chatBottom, dTop)} s={pop(t, S.RESET + 1.5, fps, 220, 13)} />
        </svg>
      )}
      {DRAGS.map((at, k) => {
        const row = [1, 4, 7][k];
        const R0 = POS.ref[0], C0 = POS.chat[0];
        const fromX = R0.x - REF.w / 2 + 170 + 60, fromY = R0.y - REF.h / 2 + 40 + 38 + row * 36 + 16;
        const s = kf([
          { t: at - 0.02, x: fromX, y: fromY, s: 0.8, o: 0, r: -4 },
          { t: at, o: 1 },
          // lands on the PDF icon of the new chat's first message, shrinking into it
          { t: at + 0.45, x: C0.x + CHAT.w / 2 - 26 - 290 + 16 + 15, y: C0.y - CHAT.h / 2 + 40 + 28 + 14 + 18, s: 0.3, r: 0, e: ease.inOut },
          { t: at + 0.5, o: 0 },
        ], t, fps);
        if (s.o <= 0.01 || t > at + 0.55) return null;
        return (
          <div key={k} style={{ position: 'absolute', left: 0, top: 0, ...css(s) }}>
            <div style={{ position: 'absolute', left: -60, top: -76, width: 120, height: 152, borderRadius: 6, background: '#fff', boxShadow: `0 12px 26px rgba(0,0,0,0.22), 0 0 0 1.5px ${RED}`, padding: 12 }}>
              <div style={{ width: 34, height: 18, borderRadius: 3, background: RED, color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center', lineHeight: '18px', marginBottom: 10 }}>PDF</div>
              {[90, 76, 84, 62, 80].map((w, i) => <Bar key={i} w={`${w}%`} c="#cfcfcf" mb={8} h={7} />)}
            </div>
          </div>
        );
      })}
      {dock > 0 && (
        <div style={{ position: 'absolute', left: 960, top: 975, transform: `translate(-50%, ${(1 - dock) * 60}px)`, opacity: dock, display: 'flex', gap: 18, padding: '12px 20px', borderRadius: 24, background: 'rgba(255,255,255,0.55)', boxShadow: '0 10px 30px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06)' }}>
          {(['ref', 'chat', 'vault', 'docs'] as const).map((k, i) => {
            const bounce = [0.05, 0.3, S.RESET, S.RESET + 0.2][i];
            const b = t >= bounce && t < bounce + 0.6 ? Math.sin(((t - bounce) / 0.6) * Math.PI) : 0;
            return <div key={k} style={{ transform: `translateY(${-b * 18}px)`, display: 'flex' }}><AppIcon kind={k} size={64} /></div>;
          })}
        </div>
      )}
    </div>
  );
};
