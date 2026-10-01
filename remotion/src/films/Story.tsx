import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { C, SHADOW } from '../brand';
import { Ground } from '../stage/Ground';
import { Camera } from '../stage/Camera';
import { Card } from '../stage/Card';
import { CARD } from '../stage/geom';
import { Captions, Cue } from '../text/Captions';
import { Lockup } from '../scenes/Lockup';
import { Footage } from '../footage/Footage';
import { Problems } from '../story/Problems';
import { Bridge } from '../story/Bridge';
import { Free } from '../story/Free';
import { CAM, EDIT, R, REF_SHOT, cardShot } from '../story/real';
import { DURATION, END, FADE_FROM, f } from '../timeline';
import { CLAMP, ease, pop, ramp, useT } from '../lib/anim';
import { storyEn } from '../strings/story-en';
import '../fonts';

export const storySchema = z.object({ lang: z.enum(['en', 'zh']) });

/** Music only, faded into the end card. No narration: the text on screen tells the story. */
const Music: React.FC = () => (
  <Audio src={staticFile('audio/music/track.mp3')} endAt={DURATION} volume={(fr) => 0.9 * interpolate(fr, [f(FADE_FROM), f(END)], [1, 0], { ...CLAMP, easing: ease.in })} />
);

/** The real app on its card: fades in under the bridge, swaps recordings on the beats, leaves before the promises. */
const RealCard: React.FC = () => {
  const t = useT();
  const shot = cardShot(t);
  if (!shot) return null;
  const inn = ramp(t, R.REAL, R.REAL + 0.25, 0, 1, ease.out);
  const out = ramp(t, R.END_REAL - 0.05, R.END_REAL + 0.3, 0, 1, ease.in);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-out * 160}px) scale(${1 - out * 0.08})`, transformOrigin: '960px 540px', opacity: inn * (1 - out) }}>
      <Card r={CARD}>
        <Footage shot={shot} anchors={EDIT[shot] ?? [{ at: 0, src: 0 }]} />
      </Card>
    </div>
  );
};

/** The iPad and the phone, each a flash in its own device frame. */
const DeviceFlash: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < R.F_PEN || t >= R.F_SEARCH) return null;
  const ipad = t < R.F_PHONE;
  const s = pop(t, ipad ? R.F_PEN : R.F_PHONE, fps, 170, 17);
  const r = ipad ? { w: 1180, h: 1180 * (1668 / 2388), bezel: 22, radius: 44 } : { w: 900 * (1170 / 2532), h: 900, bezel: 16, radius: 56 };
  return (
    <div style={{ position: 'absolute', left: 960 - r.w / 2, top: 500 - r.h / 2, width: r.w, height: r.h, borderRadius: r.radius, background: C.plate, boxShadow: SHADOW, transform: `scale(${0.94 + 0.06 * s})` }}>
      <div style={{ position: 'absolute', inset: r.bezel, borderRadius: r.radius - r.bezel * 0.6, overflow: 'hidden', background: C.white }}>
        <Footage shot={ipad ? 'f4-ipad-ink' : 'f4b-phone'} anchors={EDIT[ipad ? 'f4-ipad-ink' : 'f4b-phone']} fit="cover" />
      </div>
    </div>
  );
};

export const Story: React.FC<z.infer<typeof storySchema>> = () => {
  const T = storyEn;
  const A = REF_SHOT === 'f6-reference' ? T.reference : T.figure;
  const cues: Cue[] = [
    { from: 0.9, to: 3.45, text: T.problems.paste },
    { from: 3.75, to: 6.25, text: T.problems.check },
    { from: 6.55, to: 8.1, text: T.problems.notes },
    { from: 8.55, to: 10.7, text: T.problems.familiar },
    { from: 11.15, to: 12.75, text: T.meet },
    { from: 12.85, to: 14.6, text: T.linked },
    { from: 14.75, to: 16.05, text: A.ask },
    { from: 16.2, to: 18.3, text: A.cites },
    { from: 18.5, to: 22.0, text: A.back },
    { from: 22.2, to: 23.88, text: T.highlight },
    { from: 24.0, to: 27.55, text: T.math },
    { from: 27.72, to: 29.4, text: T.picture },
    { from: 29.6, to: 33.05, text: T.aiEdit },
    { from: 33.25, to: 34.95, text: T.collab },
    { from: 35.1, to: 36.33, text: T.pen },
    { from: 36.47, to: 37.28, text: T.device },
    { from: 37.4, to: 38.65, text: T.search },
    { from: 38.8, to: 40.45, text: T.link },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Ground />
      <Problems />
      <Camera keys={CAM}>
        <RealCard />
      </Camera>
      <Bridge T={{ snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.GROW, fade: R.REAL }} labels={T.columns} />
      <DeviceFlash />
      <Free pills={[{ label: T.pills[0], icon: 'ai', at: R.PILLS[0] }, { label: T.pills[1], icon: 'open', at: R.PILLS[1] }, { label: T.pills[2], icon: 'home', at: R.PILLS[2] }]} gather={R.GATHER} fold={R.FOLD} />
      <Lockup fold={R.FOLD} line={R.LOCKUP} links={R.LOCKUP + 0.5} tagline={T.tagline} url={T.url} />
      <Captions cues={cues} size={58} bottom={48} />
      <Music />
    </AbsoluteFill>
  );
};
