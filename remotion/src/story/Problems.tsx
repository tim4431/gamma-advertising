import React from 'react';
import { useVideoConfig } from 'remotion';
import { FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { KF, css, kf, rnd } from './kf';
import { S } from './times';
import { storyEn } from '../strings/story-en';

// Today's tools, drawn as generic look-alikes (not Gamma's look): a reference manager (red accent),
// an AI chat app (white, dark sidebar of chat sessions), a dark notes app (purple accent).
const RED = '#c8102e', PURPLE = '#7c5cff', CHAT_DARK = '#171717';
const PILE = { x: 960, y: 520 };
const REF = { x: 470, y: 470, w: 700, h: 520 };
const CHAT = { x: 1390, y: 470, w: 820, h: 600 };
const NOTES = { x: 560, y: 600, w: 640, h: 440 };
const DRAGS = [S.CHUNK1, S.CHUNK2, S.CHUNK3];
const OLD_CHATS = 3; // sessions that already exist before the first drag

const toPile = (seed: number, base: KF[], r: number): KF[] => [
  ...base,
  { t: S.CRASH - 0.12 },
  { t: S.CRASH + 0.3, x: PILE.x + (rnd(11, seed) - 0.5) * 160, y: PILE.y + (rnd(13, seed) - 0.5) * 110, r: r + (rnd(17, seed) - 0.5) * 30, s: 0.5, o: 1, e: ease.in },
  { t: S.SNAP - 0.1 },
  { t: S.SNAP + 0.1, x: PILE.x, y: PILE.y, s: 0.12, o: 0, e: ease.in },
];

const Bar: React.FC<{ w: number | string; c: string; h?: number; mb?: number; r?: number }> = ({ w, c, h = 9, mb = 0, r = 3 }) => <div style={{ height: h, width: w, background: c, borderRadius: r, marginBottom: mb }} />;

/** Generic app icons for the dock and the title bars. */
export const AppIcon: React.FC<{ kind: 'ref' | 'chat' | 'notes'; size: number }> = ({ kind, size }) => {
  if (kind === 'ref') return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill={RED} />
      <path d="M10 11h6.5v18H10zM18 11h6.5v18H18z" fill="#fff" opacity={0.95} /><path d="M26 12.4l5-1.4 4.6 16.6-5 1.4z" fill="#fff" opacity={0.75} /></svg>
  );
  if (kind === 'chat') return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill={CHAT_DARK} />
      <path d="M10 13a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-7l-5 4v-4a4 4 0 0 1-4-4z" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M20 13.5l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff" /></svg>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 40 40"><rect width={40} height={40} rx={9} fill="#262335" />
      <path d="M20 7l9 9-4 17-10-4-4-10z" fill={PURPLE} /><path d="M20 7l-5 6 4 7 6-4z" fill="#b8a6ff" opacity={0.9} /></svg>
  );
};

const TitleBar: React.FC<{ kind: 'ref' | 'chat' | 'notes'; label: string; dark?: boolean }> = ({ kind, label, dark }) => (
  <div style={{ height: 40, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', background: dark ? '#2a2a2a' : '#ececec', borderBottom: `1px solid ${dark ? '#3a3a3a' : '#d6d6d6'}` }}>
    {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 11, height: 11, borderRadius: 6, background: c }} />)}
    <div style={{ marginLeft: 10, display: 'flex' }}><AppIcon kind={kind} size={20} /></div>
    <span style={{ fontSize: 15, fontWeight: 600, color: dark ? '#d4d4d4' : '#3c3c3c' }}>{label}</span>
  </div>
);

/** Act 1: each paper goes into a different chat; which chat was it? the notes live in yet another app; it piles up. */
export const Problems: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > S.SNAP + 0.15) return null;
  const U = storyEn.ui;
  const shake = t > S.CRASH + 0.25 && t < S.CRASH + 0.75 ? Math.sin((t - S.CRASH) * 90) * 9 * (1 - (t - S.CRASH - 0.25) / 0.5) : 0;
  const squeeze = ramp(t, S.SNAP - 0.9, S.SNAP, 1, 0.86, ease.in);

  const ref = kf(toPile(1, [{ t: 0.05, x: REF.x - 60, y: REF.y + 40, s: 0.9, o: 0 }, { t: 0.55, x: REF.x, y: REF.y, s: 1, o: 1, pop: true, stiff: 120, damp: 15 }], -8), t, fps);
  const chat = kf(toPile(2, [{ t: 0.3, x: CHAT.x + 80, y: CHAT.y + 40, s: 0.9, o: 0 }, { t: 0.85, x: CHAT.x, y: CHAT.y, s: 1, o: 1, pop: true, stiff: 120, damp: 15 }], 9), t, fps);
  const notes = kf(toPile(3, [{ t: S.RESET, x: NOTES.x - 40, y: 1350, r: -5, o: 0 }, { t: S.RESET + 0.03, o: 1 }, { t: S.RESET + 0.6, x: NOTES.x, y: NOTES.y, r: -3, pop: true, stiff: 110, damp: 15 }], -4), t, fps);
  const dock = ramp(t, 0, 0.4, 0, 1, ease.out) * ramp(t, S.CRASH, S.CRASH + 0.3, 1, 0, ease.in);

  // chat sessions: a few old ones, one new per dragged paper, then many more as time goes on
  const sessions = DRAGS.filter((d) => t >= d + 0.45).length;
  const flood = Math.floor(ramp(t, S.ANSWER, S.ANSWER + 1.6, 0, 9));
  const nSessions = OLD_CHATS + sessions + flood;
  const listScroll = ramp(t, S.ANSWER + 0.6, S.ANSWER + 2.2, 0, -150, ease.inOut);
  const current = sessions > 0 ? DRAGS[sessions - 1] : -1; // the active chat just got its paper
  const search = ramp(t, S.STAMP - 0.35, S.STAMP, 0, 1, ease.out);
  const qmarks = pop(t, S.STAMP + 0.25, fps, 200, 13);
  const link = ramp(t, S.RESET + 0.55, S.RESET + 1.0, 0, 1, ease.out) * ramp(t, S.CRASH - 0.2, S.CRASH, 1, 0);
  const snap = pop(t, S.RESET + 1.15, fps, 220, 13);

  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, transform: `translate(${shake}px, ${shake * 0.6}px) scale(${squeeze})`, transformOrigin: `${PILE.x}px ${PILE.y}px` }}>
      {ref.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(ref) }}>
          <div style={{ position: 'absolute', left: -REF.w / 2, top: -REF.h / 2, width: REF.w, height: REF.h, background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 22px 50px rgba(0,0,0,0.18), 0 0 0 1px #d0d0d0' }}>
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
          </div>
        </div>
      )}
      {chat.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(chat) }}>
          <div style={{ position: 'absolute', left: -CHAT.w / 2, top: -CHAT.h / 2, width: CHAT.w, height: CHAT.h, background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 22px 50px rgba(0,0,0,0.18), 0 0 0 1px #d0d0d0' }}>
            <TitleBar kind="chat" label={U.aiChat} />
            <div style={{ display: 'flex', height: CHAT.h - 40 }}>
              <div style={{ width: 250, background: CHAT_DARK, padding: '14px 12px', overflow: 'hidden', position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 10px', borderRadius: 8, border: '1px solid #3a3a3a', color: '#ececec', fontSize: 15, fontWeight: 500, marginBottom: 12 }}>＋ {U.newChat}</div>
                {search > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#2f2f2f', marginBottom: 10, opacity: search }}>
                    <svg width={16} height={16} viewBox="0 0 24 24"><circle cx={10} cy={10} r={6.5} fill="none" stroke="#aaa" strokeWidth={2.4} /><path d="M15 15l5 5" stroke="#aaa" strokeWidth={2.4} strokeLinecap="round" /></svg>
                    <span style={{ fontSize: 14, color: '#bbb' }}>{U.chatSearch.slice(0, Math.round(search * U.chatSearch.length))}</span>
                  </div>
                )}
                <div style={{ transform: `translateY(${listScroll}px)` }}>
                  {Array.from({ length: nSessions }, (_, k) => {
                    const i = nSessions - 1 - k; // newest on top
                    const isNew = i >= OLD_CHATS && i < OLD_CHATS + sessions;
                    const active = isNew && i === OLD_CHATS + sessions - 1 && flood === 0;
                    const appear = isNew ? pop(t, DRAGS[i - OLD_CHATS] + 0.45, fps, 170, 15) : 1;
                    return (
                      <div key={i} style={{ position: 'relative', padding: '9px 10px', borderRadius: 8, background: active ? '#2f2f2f' : 'transparent', marginBottom: 4, transform: `scale(${0.85 + 0.15 * appear})`, transformOrigin: 'left center', opacity: Math.min(1, appear * 1.5) }}>
                        <Bar w={`${55 + rnd(21, i) * 40}%`} c={active ? '#e5e5e5' : '#8e8e8e'} />
                        {qmarks > 0 && i % 3 === 1 && <span style={{ position: 'absolute', right: 6, top: -2, fontSize: 22, fontWeight: 700, color: '#ff6b6b', transform: `scale(${qmarks})`, opacity: Math.min(1, qmarks * 1.5) }}>?</span>}
                      </div>
                    );
                  })}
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
          </div>
        </div>
      )}
      {notes.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(notes) }}>
          <div style={{ position: 'absolute', left: -NOTES.w / 2, top: -NOTES.h / 2, width: NOTES.w, height: NOTES.h, background: '#1e1e1e', borderRadius: 12, overflow: 'hidden', boxShadow: '0 22px 50px rgba(0,0,0,0.3), 0 0 0 1px #3a3a3a' }}>
            <TitleBar kind="notes" label={U.notesApp} dark />
            <div style={{ display: 'flex', height: NOTES.h - 40 }}>
              <div style={{ width: 170, background: '#262626', padding: 16 }}>
                {[100, 80, 120, 70, 95, 110].map((w, i) => <div key={i} style={{ marginBottom: 14 }}><Bar w={w} c={i === 2 ? PURPLE : '#555'} /></div>)}
              </div>
              <div style={{ flex: 1, padding: '24px 28px' }}>
                <Bar w={260} c="#d8d8d8" h={16} mb={22} />
                {[92, 80, 86, 60, 0, 88, 74].map((w, i) => (w ? <Bar key={i} w={`${w}%`} c={i === 3 ? '#8f7bff' : '#6b6b6b'} mb={13} /> : <div key={i} style={{ height: 14 }} />))}
              </div>
            </div>
          </div>
        </div>
      )}
      {link > 0 && (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d={`M ${notes.x + NOTES.w / 2 - 40} ${notes.y - NOTES.h / 2 + 30} Q ${(notes.x + chat.x) / 2 + 60} ${notes.y - 380} ${chat.x - CHAT.w / 2 + 300} ${chat.y + CHAT.h / 2 - 40}`} fill="none" stroke="#e8a020" strokeWidth={4} strokeLinecap="round" strokeDasharray="10 12" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} opacity={link} />
          {snap > 0 && (
            <g transform={`translate(${(notes.x + NOTES.w / 2 + chat.x - CHAT.w / 2 + 260) / 2 + 30} ${notes.y - 250}) scale(${0.5 + 0.5 * snap})`} opacity={Math.min(1, snap * 1.5) * link}>
              <circle r={32} fill="#f6f4ef" stroke="#dc2626" strokeWidth={4} />
              <path d="M -12 -12 L 12 12 M 12 -12 L -12 12" stroke="#dc2626" strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
        </svg>
      )}
      {DRAGS.map((at, k) => {
        const row = [1, 4, 7][k];
        const fromX = REF.x - REF.w / 2 + 170 + 60, fromY = REF.y - REF.h / 2 + 40 + 38 + row * 36 + 16;
        const s = kf([
          { t: at - 0.02, x: fromX, y: fromY, s: 0.8, o: 0, r: -4 },
          { t: at, o: 1 },
          { t: at + 0.45, x: CHAT.x - CHAT.w / 2 + 330, y: CHAT.y - CHAT.h / 2 + 90, s: 0.9, r: 6, e: ease.inOut },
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
          {(['ref', 'chat', 'notes'] as const).map((k, i) => {
            const bounce = [0.05, 0.3, S.RESET][i];
            const b = t >= bounce && t < bounce + 0.6 ? Math.sin(((t - bounce) / 0.6) * Math.PI) : 0;
            return <div key={k} style={{ transform: `translateY(${-b * 18}px)`, display: 'flex' }}><AppIcon kind={k} size={64} /></div>;
          })}
        </div>
      )}
    </div>
  );
};
