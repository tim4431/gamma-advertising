// The agent film: drawn scenes and recorded takes in the cut's order (cut.ts), captions at the bottom, the music start
// to end. Every hand-over is the same 0.5 s crossfade on a bar: the incoming segment fades in over the outgoing one,
// which plays on under it (a card under a card stays whole until it is covered; anything else fades out as it goes).
import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useVideoConfig } from 'remotion';
import { C, CARD, Cam, Camera, CaptureSpace, Captions, Card, Footage, Ground, Key, SHADOW, CLAMP, ease, pop, ramp, useT } from '@gamma-film/kit';
import { R, SEGS, Seg, cuesFor } from './cut';
import { IPAD_SCREEN, Stop, Take } from './takes';
import { Ring } from './scenes/draw';
import { END, FADE_FROM } from './timeline';
import type { AgentText } from './strings/agent-en';
import { Hook } from './scenes/Hook';
import { Meet } from './scenes/Meet';
import { Local } from './scenes/Local';
import { Devices } from './scenes/Devices';
import { VsOverleaf } from './scenes/VsOverleaf';
import { EndCard } from './scenes/EndCard';

const XFADE = 0.5;
const MOVE = 1.0; // a camera move, unless its stop says otherwise: slow and eased, so the eye can ride it; between moves the camera holds
const cubic = Easing.inOut(Easing.cubic);
// the track at -15.1 LUFS (tools/music-bed.py), played as the other films' music-only cuts play theirs; master.py takes the cut to -14
const MUSIC = 0.9;

const anchorsOf = (take: Take, at: number) => take.edit.map((e) => ({ at: at + e.dt, src: e.src, hold: e.hold, rate: e.rate }));

/** A take's camera stops as keys in film time: each stop holds, the next is one short eased move. */
const keysOf = (stops: Stop[], at: number): Key[] => {
  const keys: Key[] = [{ t: at, ...stops[0].c }];
  for (let i = 1; i < stops.length; i++) {
    keys.push({ t: at + stops[i].dt - (stops[i].move ?? MOVE), ...stops[i - 1].c, e: cubic });
    keys.push({ t: at + stops[i].dt, ...stops[i].c, e: cubic });
  }
  return keys;
};

/** A segment's opacity: in over XFADE from its start; out over XFADE from its end, unless a card follows and covers it. */
const envelope = (s: Seg, i: number, t: number) => {
  const next = SEGS[i + 1];
  const inn = i === 0 ? ramp(t, 0, 0.3, 0, 1, ease.out) : ramp(t, s.at, s.at + XFADE, 0, 1, ease.inOut);
  const out = next && next.kind === 'card' && s.kind === 'card' ? 0 : ramp(t, s.end, s.end + XFADE, 0, 1, ease.inOut);
  return inn * (1 - out);
};

/** A take's rings (what changed), in its capture's CSS px. */
const Spots: React.FC<{ take: Take; at: number }> = ({ take, at }) => {
  const t = useT();
  return <>{(take.spots ?? []).map((s, i) => <Ring key={i} t={t} t0={at + s.dt} t1={s.to === undefined ? undefined : at + s.to} x={s.box.x} y={s.box.y} w={s.box.width} h={s.box.height} />)}</>;
};

/** A recorded take on the app's card, under its own camera. */
const CardTake: React.FC<{ take: Take; at: number }> = ({ take, at }) => {
  const keys = React.useMemo(() => keysOf(take.cam, at), [take, at]);
  return (
    <Camera keys={keys}>
      <Card r={CARD}>
        <Footage shot={take.shot} anchors={anchorsOf(take, at)} />
        <CaptureSpace r={CARD}><Spots take={take} at={at} /></CaptureSpace>
      </Card>
    </Camera>
  );
};

// The iPad, held landscape, as the other films draw it: the 2388 × 1668 screen in a dark bezel, centred above the captions.
const FRAME = { w: 1180, h: 1180 * (1668 / 2388), bezel: 22, radius: 44, cx: 960, cy: 498 };
const SCREEN = { w: FRAME.w - 2 * FRAME.bezel, h: FRAME.h - 2 * FRAME.bezel };

/** The screen's camera at t: holds at each stop, one eased move between (capture CSS px), kept inside the capture. */
const screenCam = (stops: Stop[], at: number, t: number): Cam => {
  let c = stops[0].c;
  for (let i = 1; i < stops.length; i++) {
    const t1 = at + stops[i].dt, mv = stops[i].move ?? MOVE;
    if (t >= t1) { c = stops[i].c; continue; }
    if (t > t1 - mv) {
      const u = cubic((t - (t1 - mv)) / mv), a = stops[i - 1].c, b = stops[i].c;
      c = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u) };
    }
    break;
  }
  const k = Math.max(SCREEN.w / IPAD_SCREEN.w, SCREEN.h / IPAD_SCREEN.h) * c.z;
  const hw = SCREEN.w / 2 / k, hh = SCREEN.h / 2 / k;
  return { x: Math.min(IPAD_SCREEN.w - hw, Math.max(hw, c.x)), y: Math.min(IPAD_SCREEN.h - hh, Math.max(hh, c.y)), z: k };
};

/** The iPad: the recorded take on its screen, the device rising in as the segment opens. */
const IpadTake: React.FC<{ take: Take; at: number }> = ({ take, at }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const rise = pop(t, at, fps, 120, 16);
  const cam = screenCam(take.cam, at, t);
  return (
    <div style={{ position: 'absolute', left: FRAME.cx - FRAME.w / 2, top: FRAME.cy - FRAME.h / 2, width: FRAME.w, height: FRAME.h, borderRadius: FRAME.radius, background: C.plate, boxShadow: SHADOW, transform: `translateY(${(1 - rise) * 60}px) scale(${0.96 + 0.04 * rise})` }}>
      <div style={{ position: 'absolute', inset: FRAME.bezel, borderRadius: FRAME.radius - FRAME.bezel * 0.6, overflow: 'hidden', background: C.white }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: IPAD_SCREEN.w, height: IPAD_SCREEN.h, transformOrigin: '0 0', transform: `translate(${SCREEN.w / 2}px, ${SCREEN.h / 2}px) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)` }}>
          <Footage shot={take.shot} anchors={anchorsOf(take, at)} />
          <Spots take={take} at={at} />
        </div>
      </div>
    </div>
  );
};

const Scene: React.FC<{ s: Extract<Seg, { kind: 'scene' }>; T: AgentText }> = ({ s, T }) => {
  if (s.id === 'hook') return <Hook from={s.at} again={R.AGAIN} to={s.end} text={T.hook} />;
  if (s.id === 'meet') return <Meet from={s.at} to={s.end} text={T.meet} />;
  if (s.id === 'local') return <Local from={s.at} sim={R.SIM} menu={R.OPENWITH - 0.3} to={s.end} text={T.local} />;
  if (s.id === 'devices') return <Devices from={s.at} ask={s.at + 1.95} to={s.end} text={T.devices} />;
  if (s.id === 'vs') return <VsOverleaf from={s.at} to={s.end} text={T.vs} />;
  return <EndCard fold={s.at} line={R.LINE} {...T.end} />;
};

const Segments: React.FC<{ T: AgentText }> = ({ T }) => {
  const t = useT();
  return (
    <>
      {SEGS.map((s, i) => {
        if (t < s.at - 1e-3 || t >= s.end + XFADE) return null;
        const o = envelope(s, i, t);
        if (o <= 0) return null;
        return (
          <AbsoluteFill key={`${s.kind}-${s.at}`} style={{ opacity: o }}>
            {s.kind === 'scene' && <Scene s={s} T={T} />}
            {s.kind === 'card' && <CardTake take={s.take} at={s.at} />}
            {s.kind === 'ipad' && <IpadTake take={s.take} at={s.at} />}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

/** Picture and music fade out together from FADE_FROM; blank (the paper) on the last frame. */
const FadeOut: React.FC = () => {
  const t = useT();
  const k = ramp(t, FADE_FROM, END - 1 / 30, 0, 1, ease.inOut);
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: C.paper, opacity: k, pointerEvents: 'none' }} />;
};

const Music: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <Audio src={staticFile('audio/music/kitsune.wav')} endAt={Math.round(END * fps)}
      volume={(fr) => MUSIC * interpolate(fr, [FADE_FROM * fps, END * fps - 1], [1, 0], { ...CLAMP, easing: ease.inOut })} />
  );
};

export const AgentFilm: React.FC<{ text: AgentText }> = ({ text }) => {
  const cues = React.useMemo(() => cuesFor(text), [text]);
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Ground dimFrom={R.CARD + 0.3} />
      <Segments T={text} />
      <Captions cues={cues} size={52} bottom={40} spacing={text.captionSpacing} />
      <FadeOut />
      <Music />
    </AbsoluteFill>
  );
};
