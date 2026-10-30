// The notes film: drawn scenes and recorded takes in the cut's order (cut.ts), captions at the bottom, the music start
// to end. Every hand-over is the same 0.5 s crossfade on a bar: the incoming segment fades in over the outgoing one,
// which plays on under it (a card under a card stays whole until it is covered; anything else fades out as it goes).
import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from 'remotion';
import { C, CARD, Cam, Camera, Captions, CaptureSpace, Card, Footage, Ground, Key, Ripples, SHADOW, CLAMP, ease, ramp, useT } from '@gamma-film/kit';
import type { Anchor } from '@gamma-film/kit';
import { Easing } from 'remotion';
import { R, SEGS, Seg, cuesFor } from './cut';
import { IPAD_SCREEN, SCREEN_HOME, Stop, Take } from './takes';
import { END, FADE_FROM } from './timeline';
import type { NotesText } from './strings/notes-en';
import { Hook } from './scenes/Hook';
import { RoundTrip } from './scenes/RoundTrip';
import { NotabilityScreen } from './scenes/NotabilityScreen';
import { OpenSource } from './scenes/OpenSource';
import { EndCard } from './scenes/EndCard';

const XFADE = 0.5;
const MOVE = 0.45; // a camera move: quick, eased; between moves the camera holds
const cubic = Easing.inOut(Easing.cubic);
// the track at -15.1 LUFS (tools/music-bed.py), played as the intro's music-only cut plays its own; tools/master.py takes the cut to -14
const MUSIC = 0.9;

const anchorsOf = (take: Take, at: number): Anchor[] => take.edit.map((e) => ({ at: at + e.dt, src: e.src, hold: e.hold, rate: e.rate }));

/** A take's camera stops as keys in film time: each stop holds, the next is one short eased move. */
const keysOf = (stops: Stop[], at: number): Key[] => {
  const keys: Key[] = [{ t: at, ...stops[0].c }];
  for (let i = 1; i < stops.length; i++) {
    keys.push({ t: at + stops[i].dt - MOVE, ...stops[i - 1].c, e: cubic });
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

/** A recorded take on the app's card, under its own camera, with click ripples. */
const CardTake: React.FC<{ take: Take; at: number }> = ({ take, at }) => {
  const keys = React.useMemo(() => keysOf(take.cam, at), [take, at]);
  const anchors = anchorsOf(take, at);
  return (
    <Camera keys={keys}>
      <Card r={CARD}>
        <Footage shot={take.shot} anchors={anchors} />
        <CaptureSpace r={CARD}><Ripples shot={take.shot} anchors={anchors} /></CaptureSpace>
      </Card>
    </Camera>
  );
};

// The iPad, held landscape, as the intro film draws it: the 2388 × 1668 screen in a dark bezel, centred above the captions.
const FRAME = { w: 1180, h: 1180 * (1668 / 2388), bezel: 22, radius: 44, cx: 960, cy: 498 };
const SCREEN = { w: FRAME.w - 2 * FRAME.bezel, h: FRAME.h - 2 * FRAME.bezel };

/** The screen's camera at t: holds at each stop, one eased move between (capture CSS px), kept inside the capture. */
const screenCam = (stops: Stop[], at: number, t: number): Cam => {
  let c = stops[0].c;
  for (let i = 1; i < stops.length; i++) {
    const t1 = at + stops[i].dt;
    if (t >= t1) { c = stops[i].c; continue; }
    if (t > t1 - MOVE) {
      const u = cubic((t - (t1 - MOVE)) / MOVE), a = stops[i - 1].c, b = stops[i].c;
      c = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u) };
    }
    break;
  }
  const k = Math.max(SCREEN.w / IPAD_SCREEN.w, SCREEN.h / IPAD_SCREEN.h) * c.z;
  const hw = SCREEN.w / 2 / k, hh = SCREEN.h / 2 / k;
  return { x: Math.min(IPAD_SCREEN.w - hw, Math.max(hw, c.x)), y: Math.min(IPAD_SCREEN.h - hh, Math.max(hh, c.y)), z: k };
};
/** Children in capture CSS px, framed by a screen camera (z here is the full scale, cover fit included). */
const ScreenView: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: IPAD_SCREEN.w, height: IPAD_SCREEN.h, transformOrigin: '0 0', transform: `translate(${SCREEN.w / 2}px, ${SCREEN.h / 2}px) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)` }}>
    {children}
  </div>
);

/** The iPad: the drawn export until the hand-over, then the recorded take crossfading in on the same screen. */
const IpadTake: React.FC<{ take: Take; at: number; handoff: number; end: number }> = ({ take, at, handoff }) => {
  const t = useT();
  const real = ramp(t, handoff, handoff + XFADE, 0, 1, ease.inOut);
  const home = screenCam([{ dt: 0, c: SCREEN_HOME }], at, t);
  return (
    <div style={{ position: 'absolute', left: FRAME.cx - FRAME.w / 2, top: FRAME.cy - FRAME.h / 2, width: FRAME.w, height: FRAME.h, borderRadius: FRAME.radius, background: C.plate, boxShadow: SHADOW }}>
      <div style={{ position: 'absolute', inset: FRAME.bezel, borderRadius: FRAME.radius - FRAME.bezel * 0.6, overflow: 'hidden', background: C.white }}>
        {real < 1 && <ScreenView cam={home}><NotabilityScreen from={at} to={handoff} /></ScreenView>}
        {real > 0 && (
          <div style={{ position: 'absolute', inset: 0, opacity: real }}>
            <ScreenView cam={screenCam(take.cam, handoff, t)}><Footage shot={take.shot} anchors={anchorsOf(take, handoff)} /></ScreenView>
          </div>
        )}
      </div>
    </div>
  );
};

const Scene: React.FC<{ s: Extract<Seg, { kind: 'scene' }>; T: NotesText }> = ({ s, T }) => {
  if (s.id === 'hook') return <Hook lock={R.LOCK} gather={R.GATHER} end={s.end} lockTags={T.hook.lockTags} apps={T.hook.apps} />;
  if (s.id === 'roundTrip') return <RoundTrip from={s.at} to={s.end} {...T.roundTrip} />;
  if (s.id === 'openSource') return <OpenSource from={s.at} free={R.HOSTAGE} to={s.end} text={T.openSource} />;
  return <EndCard fold={s.at} line={R.LINE} {...T.end} />;
};

const Segments: React.FC<{ T: NotesText }> = ({ T }) => {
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
            {s.kind === 'ipad' && <IpadTake take={s.take} at={s.at} handoff={s.handoff} end={s.end} />}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

/** Picture and music fade out together from FADE_FROM; silent and blank (the paper) on the last frame. */
const FadeOut: React.FC = () => {
  const t = useT();
  const k = ramp(t, FADE_FROM, END - 1 / 30, 0, 1, ease.inOut);
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: C.paper, opacity: k, pointerEvents: 'none' }} />;
};

const Music: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <Audio src={staticFile('audio/music/believer.wav')} endAt={Math.round(END * fps)}
      volume={(fr) => MUSIC * interpolate(fr, [FADE_FROM * fps, END * fps - 1], [1, 0], { ...CLAMP, easing: ease.inOut })} />
  );
};

export const NotesFilm: React.FC<{ text: NotesText }> = ({ text }) => {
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

