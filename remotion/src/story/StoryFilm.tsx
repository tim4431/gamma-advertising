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
import { storyEn } from '../strings/story-en';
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
  end: number;
  /** extra built scenes keyed by Seg.shot for kind 'scene' */
  scenes?: Record<string, React.FC<{ seg: Seg }>>;
  /** the narration: its track and its lines (tools/tts.py lines.json); the captions then follow the voice */
  vo?: Vo;
};

export type VoChunk = { text: string; startMs: number; endMs: number };
export type Vo = { src: string; lines: { startMs: number; endMs: number; text: string; chunks: VoChunk[] }[] };

const DUCK = 0.42; // the music under the voice, about -7.5 dB (the voice sits ~9 dB above it)
/** 1 while the voice speaks (pauses under 1.6 s bridged, so the music does not pump between sentences), 0 elsewhere,
 *  with 0.25 s ramps. */
const speaking = (vo: Vo, t: number) => {
  const spans: [number, number][] = [];
  for (const l of vo.lines) {
    const a = l.startMs / 1000 - 0.12, b = l.endMs / 1000 + 0.2;
    const last = spans[spans.length - 1];
    if (last && a - last[1] < 1.6) last[1] = b; else spans.push([a, b]);
  }
  return spans.reduce((m, [a, b]) => Math.max(m, Math.min(ramp(t, a - 0.25, a, 0, 1), ramp(t, b, b + 0.35, 1, 0))), 0);
};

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

const Music: React.FC<{ fadeFrom: number; end: number; vo?: Vo }> = ({ fadeFrom, end, vo }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Audio src={staticFile('audio/music/track.mp3')} endAt={Math.round(end * fps)} volume={(fr) => {
        const duck = vo ? 1 - (1 - DUCK) * speaking(vo, fr / fps) : 1;
        return 0.9 * duck * interpolate(fr, [fadeFrom * fps, end * fps], [1, 0], { ...CLAMP, easing: ease.in });
      }} />
      {vo && <Audio src={staticFile(vo.src)} volume={1.2} />}
    </>
  );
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
  const k = pop(t, s.at, fps, 170, 17);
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
        <Footage shot={s.shot} anchors={anchorsOf(s)} fit="cover" />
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

export const DEFAULT_SCENES: Record<string, React.FC<{ seg: Seg }>> = {
  mcp: ({ seg }) => <McpScene from={seg.at} to={seg.end} text={storyEn.mcpScene} />,
  connections: ({ seg }) => <Connections from={seg.at} to={seg.end} labels={storyEn.apps} formats={storyEn.formats} />,
};

/** A very short flash at each scene change: a warm white veil, 0.05 s in, 0.22 s out. */
const Flash: React.FC<{ at: number[] }> = ({ at }) => {
  const t = useT();
  const k = at.reduce((m, a) => Math.max(m, t < a ? ramp(t, a - 0.05, a, 0, 1, ease.out) : ramp(t, a, a + 0.22, 1, 0, ease.out)), 0);
  if (k <= 0.001) return null;
  return <AbsoluteFill style={{ background: '#fffdf7', opacity: 0.55 * k, pointerEvents: 'none' }} />;
};

/** The story film: abstract problems, the bridge, real footage segments, promises, end card. */
export const StoryFilm: React.FC<{ spec: FilmSpec }> = ({ spec }) => {
  const T = storyEn;
  const keys = React.useMemo(() => camKeys(spec.segs), [spec.segs]);
  const firstCard = spec.segs.find((s) => s.kind === 'card')?.at ?? spec.bridge.fade;
  // a shot whose action fills the lower frame moves its caption to the top
  // always at the bottom, where readers look; with a voice, the captions are what it says
  const cues = React.useMemo(() => (spec.vo ? voCues(spec.vo, spec.fold) : spec.cues).map((c) => ({ ...c, top: false })), [spec.cues, spec.vo, spec.fold]);
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Ground dimFrom={spec.fold + 0.3} />
      <LostAnswer T={spec.intro} />
      <Camera keys={keys}>
        <RealCard segs={spec.segs} firstAt={firstCard} />
      </Camera>
      <Bridge T={spec.bridge} labels={T.columns} />
      <DeviceFlash segs={spec.segs} />
      <FullFrame segs={spec.segs} />
      <Scenes segs={spec.segs} scenes={{ ...DEFAULT_SCENES, ...(spec.scenes ?? {}) }} />
      <Free pills={spec.pills} gather={spec.gather} fold={spec.fold} />
      <EndCard fold={spec.fold} line={spec.line} tagline={T.tagline} available={T.availableOn} platforms={T.platforms} url={T.url} repo={T.repo} music={T.music} />
      <Flash at={[spec.bridge.snap, ...spec.segs.slice(1).map((x) => x.at), spec.fold]} />
      <Captions cues={cues} size={56} bottom={44} />
      <Music fadeFrom={spec.fadeFrom} end={spec.end} vo={spec.vo} />
    </AbsoluteFill>
  );
};
