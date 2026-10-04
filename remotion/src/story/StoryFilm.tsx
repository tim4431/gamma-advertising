import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useVideoConfig } from 'remotion';
import { C, SHADOW } from '../brand';
import { Ground } from '../stage/Ground';
import { Camera } from '../stage/Camera';
import { Card, CaptureSpace } from '../stage/Card';
import { CARD } from '../stage/geom';
import { Captions, Cue } from '../text/Captions';
import { Footage } from '../footage/Footage';
import { Ripples } from '../footage/Ripples';
import { LostAnswer, LostTimes } from './LostAnswer';
import { Bridge, BridgeTimes } from './Bridge';
import { Free, Pill } from './Free';
import { EndCard } from './EndCard';
import { McpScene } from './McpScene';
import { Connections } from './Connections';
import { FADE, Seg, XFADE, activeSeg, anchorsOf, camKeys, nextSeg, prevSeg } from './segments';
import { CLAMP, ease, lerp, pop, ramp, useT } from '../lib/anim';
import { StoryText } from '../strings/story-en';
import '../fonts';

export type FilmSpec = {
  segs: Seg[];
  cues: Cue[];
  /** the intro, "the lost answer" */
  intro: LostTimes;
  bridge: BridgeTimes;
  pills: Pill[];
  gather: number;
  fold: number;
  line: number;
  /** music: fade start and film end (seconds) */
  fadeFrom: number;
  /** the music (tools/music-bed.py): the track at full level, for the music-only cut, and the bed under a voice */
  music: { full: string; bed: string };
  end: number;
  /** extra built scenes keyed by Seg.shot for kind 'scene' */
  scenes?: Record<string, React.FC<{ seg: Seg }>>;
  /** the narration: its track and its lines (tools/tts.py lines.json); the captions then follow the voice */
  vo?: Vo;
  /** the words drawn on screen, in the film's language */
  text: StoryText;
};

export type VoChunk = { text: string; startMs: number; endMs: number };
export type Vo = { src: string; lines: { startMs: number; endMs: number; text: string; chunks: VoChunk[] }[]; gain?: number };

// The music holds one level the whole film, under the voice as between its lines (no ducking). With a voice it is the bed
// (tools/music-bed.py: the track with a static dip where speech lives), a little lower, so the words read over the
// chorus too; full in the music-only cut.
const MUSIC = 0.9;
const MUSIC_UNDER_VO = 0.42;

/** Captions from the narration: each chunk from its first word until the next chunk (or a moment after its last word);
 *  none on the end card, which says it itself. */
export const voCues = (vo: Vo, until: number): Cue[] => {
  const chunks = vo.lines.flatMap((l, li) => l.chunks.map((c, ci) => ({ ...c, last: ci === l.chunks.length - 1, li })));
  const cues: Cue[] = [];
  chunks.forEach((c, i) => {
    const from = c.startMs / 1000 - 0.1;
    if (from >= until) return;
    const next = chunks[i + 1];
    const nextFrom = next ? next.startMs / 1000 - 0.1 : Infinity;
    const to = c.last ? Math.min(nextFrom - 0.06, c.endMs / 1000 + 1.1, until) : nextFrom - 0.04;
    cues.push({ from, to, text: c.text });
  });
  return cues;
};

const Music: React.FC<{ fadeFrom: number; end: number; vo?: Vo; music: FilmSpec['music'] }> = ({ fadeFrom, end, vo, music }) => {
  const { fps } = useVideoConfig();
  const level = vo ? MUSIC_UNDER_VO : MUSIC;
  const track = vo ? music.bed : music.full;
  return (
    <>
      {/* silent by the last frame: the fade ends on the film's end */}
      <Audio src={staticFile(track)} endAt={Math.round(end * fps)} volume={(fr) => level * interpolate(fr, [fadeFrom * fps, end * fps - 1], [1, 0], { ...CLAMP, easing: ease.inOut })} />
      {vo && <Audio src={staticFile(vo.src)} volume={vo.gain ?? 1.2} />}
    </>
  );
};

/** The picture fades out with the music: the end card dissolves into the paper ground on the last frames. */
const FadeOut: React.FC<{ end: number }> = ({ end }) => {
  const t = useT();
  const k = ramp(t, end - 0.7, end - 1 / 30, 0, 1, ease.inOut);
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: C.paper, opacity: k, pointerEvents: 'none' }} />;
};

const CardShot: React.FC<{ s: Seg; ripples?: boolean }> = ({ s, ripples = true }) => {
  const anchors = anchorsOf(s);
  return (
    <AbsoluteFill>
      <Footage shot={s.shot} anchors={anchors} />
      {ripples && <CaptureSpace r={CARD}><Ripples shot={s.shot} anchors={anchors} /></CaptureSpace>}
    </AbsoluteFill>
  );
};

/** The real app on its card: one recording per card segment, with click ripples. Card to card: a crossfade under an
 *  eased camera move; next to a scene or a device the card fades in or out. */
const RealCard: React.FC<{ segs: Seg[]; firstAt: number }> = ({ segs, firstAt }) => {
  const t = useT();
  const s = activeSeg(segs, t, ['card']);
  if (s) {
    const prev = prevSeg(segs, s);
    const fromCard = prev?.kind === 'card' && !s.glide;
    const fromOther = !!prev && prev.kind !== 'card' && !s.glide;
    const inn = s.at <= firstAt + 1e-3 ? ramp(t, firstAt, firstAt + 0.25, 0, 1, ease.out) : fromOther ? ramp(t, s.at, s.at + FADE, 0, 1, ease.out) : 1;
    const x = fromCard ? ramp(t, s.at, s.at + XFADE * 0.8, 0, 1, ease.inOut) : 1;
    return (
      <div style={{ position: 'absolute', inset: 0, opacity: inn, transform: fromOther ? `scale(${0.97 + 0.03 * inn})` : undefined, transformOrigin: '960px 540px' }}>
        <Card r={CARD}>
          {fromCard && x < 1 && <CardShot s={prev!} ripples={false} />}
          <div style={{ position: 'absolute', inset: 0, opacity: x }}><CardShot s={s} /></div>
        </Card>
      </div>
    );
  }
  // just after a card shot that hands over to a scene: fade the card out under it
  const OUT = 0.22; // short: the scene pops in over it
  const tail = segs.find((p) => p.kind === 'card' && t >= p.end && t < p.end + OUT && nextSeg(segs, p)?.kind === 'scene');
  if (!tail) return null;
  const out = ramp(t, tail.end, tail.end + OUT, 0, 1, ease.out);
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: 1 - out, transform: `scale(${1 - 0.03 * out})`, transformOrigin: '960px 540px' }}>
      <Card r={CARD}><CardShot s={tail} ripples={false} /></Card>
    </div>
  );
};

/** iPad / phone segments, each in its own device frame; grows out of the card, fades out into the next card. */
const DeviceFlash: React.FC<{ segs: Seg[] }> = ({ segs }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const active = activeSeg(segs, t, ['ipad', 'phone']);
  const tail = active ? null : segs.find((p) => (p.kind === 'ipad' || p.kind === 'phone') && t >= p.end && t < p.end + FADE);
  const s = active ?? tail;
  if (!s) return null;
  const ipad = s.kind === 'ipad';
  // one device take after another on the same device: the frame stays, the screen crossfades
  const before = prevSeg(segs, s);
  const same = before?.kind === s.kind ? before : null;
  const k = same ? 1 : pop(t, s.at, fps, 170, 17);
  const swap = same ? ramp(t, s.at, s.at + XFADE, 0, 1, ease.inOut) : 1;
  const fw = ipad ? 2388 : 1170, fh = ipad ? 1668 : 2532;
  const r = ipad ? { w: 1180, h: 1180 * (fh / fw), bezel: 22, radius: 44 } : { w: 880 * (fw / fh), h: 880, bezel: 16, radius: 56 };
  // coming straight from the desktop card, the frame grows out of it (the page "moves to the iPad")
  const fromCard = prevSeg(segs, s)?.kind === 'card';
  const m = fromCard ? Easing.inOut(Easing.cubic)(Math.min(1, (t - s.at) / 0.4)) : 1;
  const box = { x: lerp(CARD.x, 960 - r.w / 2, m), y: lerp(CARD.y, 500 - r.h / 2, m), w: lerp(CARD.w, r.w, m), h: lerp(CARD.h, r.h, m) };
  const out = tail ? ramp(t, s.end, s.end + FADE, 0, 1, ease.in) : 0;
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: lerp(14, r.radius, m), background: C.plate, boxShadow: SHADOW, opacity: 1 - out, transform: fromCard ? `scale(${1 - 0.04 * out})` : `scale(${(0.95 + 0.05 * k) * (1 - 0.04 * out)})` }}>
      <div style={{ position: 'absolute', inset: r.bezel, borderRadius: r.radius - r.bezel * 0.6, overflow: 'hidden', background: C.white }}>
        {same && swap < 1 && <Footage shot={same.shot} anchors={anchorsOf(same)} fit="cover" />}
        <div style={{ position: 'absolute', inset: 0, opacity: swap }}><Footage shot={s.shot} anchors={anchorsOf(s)} fit="cover" /></div>
      </div>
    </div>
  );
};

/** A composition that is already framed (the Connector master), full frame, held still (no drift). */
const FullFrame: React.FC<{ segs: Seg[] }> = ({ segs }) => {
  const t = useT();
  const s = activeSeg(segs, t, ['full']);
  if (!s) return null;
  return (
    <AbsoluteFill>
      <Footage shot={s.shot} anchors={anchorsOf(s)} fit="cover" />
    </AbsoluteFill>
  );
};

const Scenes: React.FC<{ segs: Seg[]; scenes: Record<string, React.FC<{ seg: Seg }>> }> = ({ segs, scenes }) => {
  const t = useT();
  const s = activeSeg(segs, t, ['scene']);
  if (!s) return null;
  const Scene = scenes[s.shot];
  return Scene ? <Scene seg={s} /> : null;
};

export const defaultScenes = (T: StoryText): Record<string, React.FC<{ seg: Seg }>> => ({
  mcp: ({ seg }) => <McpScene from={seg.at} to={seg.end} text={T.mcpScene} />,
  connections: ({ seg }) => <Connections from={seg.at} to={seg.end} labels={T.apps} formats={T.formats} />,
});

/** A very short flash at each scene change: a warm white veil, 0.05 s in, 0.22 s out. */
const Flash: React.FC<{ at: number[] }> = ({ at }) => {
  const t = useT();
  const k = at.reduce((m, a) => Math.max(m, t < a ? ramp(t, a - 0.05, a, 0, 1, ease.out) : ramp(t, a, a + 0.22, 1, 0, ease.out)), 0);
  if (k <= 0.001) return null;
  return <AbsoluteFill style={{ background: '#fffdf7', opacity: 0.55 * k, pointerEvents: 'none' }} />;
};

/** The story film: abstract problems, the bridge, real footage segments, promises, end card. */
export const StoryFilm: React.FC<{ spec: FilmSpec }> = ({ spec }) => {
  const T = spec.text;
  const keys = React.useMemo(() => camKeys(spec.segs), [spec.segs]);
  const firstCard = spec.segs.find((s) => s.kind === 'card')?.at ?? spec.bridge.fade;
  // a shot whose action fills the lower frame moves its caption to the top
  // always at the bottom, where readers look; with a voice, the captions are what it says
  const scenes = React.useMemo(() => ({ ...defaultScenes(T), ...(spec.scenes ?? {}) }), [T, spec.scenes]);
  const cues = React.useMemo(() => (spec.vo ? voCues(spec.vo, spec.fold) : spec.cues).map((c) => ({ ...c, top: false })), [spec.cues, spec.vo, spec.fold]);
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Ground dimFrom={spec.fold + 0.3} />
      <LostAnswer T={spec.intro} text={T.intro} />
      <Camera keys={keys}>
        <RealCard segs={spec.segs} firstAt={firstCard} />
      </Camera>
      <Bridge T={spec.bridge} text={T.bridge} />
      <DeviceFlash segs={spec.segs} />
      <FullFrame segs={spec.segs} />
      <Scenes segs={spec.segs} scenes={scenes} />
      <Free pills={spec.pills} gather={spec.gather} fold={spec.fold} />
      <EndCard fold={spec.fold} line={spec.line} tagline={T.tagline} available={T.availableOn} platforms={T.platforms} url={T.url} repo={T.repo} music={T.music} />
      <Flash at={[spec.bridge.snap, ...spec.segs.slice(1).map((x) => x.at), spec.fold]} />
      <Captions cues={cues} size={56} bottom={44} spacing={T.captionSpacing} />
      <FadeOut end={spec.end} />
      <Music fadeFrom={spec.fadeFrom} end={spec.end} vo={spec.vo} music={spec.music} />
    </AbsoluteFill>
  );
};
