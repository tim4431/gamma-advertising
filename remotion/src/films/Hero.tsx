import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { Ground } from '../stage/Ground';
import { Camera } from '../stage/Camera';
import { Card, CaptureSpace, Rect } from '../stage/Card';
import { CARD } from '../stage/geom';
import { Ping } from '../stage/Ping';
import { Footage } from '../footage/Footage';
import { Devices, DESKTOP, SyncArcs } from '../scenes/Devices';
import { SelfHost } from '../scenes/SelfHost';
import { Lockup } from '../scenes/Lockup';
import { Captions } from '../text/Captions';
import { Mix } from '../audio/Mix';
import { CAMERA, CUES, F1, F1_DESK, F2, F2_PINGS, F3, F3_PINGS, F4, F4B, SELFHOST, SWAP } from '../edit';
import { T } from '../timeline';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { en } from '../strings/en';
import '../fonts';

export const heroSchema = z.object({ lang: z.enum(['en', 'zh']) });
const STRINGS = { en, zh: en }; // zh strings arrive with the Chinese version

/** The app window: full card for the recorded beats, then it shrinks into the desktop and lifts away. */
const MainCard: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > T.LIFT + 0.9) return null;
  const toDesk = pop(t, T.ANYWHERE, fps, 110, 18);
  const lift = ramp(t, T.LIFT, T.LIFT + 0.5, 0, 1, ease.in);
  const r: Rect = {
    x: lerp(CARD.x, DESKTOP.x, toDesk), y: lerp(CARD.y, DESKTOP.y, toDesk) - lift * 900,
    w: lerp(CARD.w, DESKTOP.w, toDesk), h: lerp(CARD.h, DESKTOP.h, toDesk),
  };
  const shot = t < SWAP.F2 ? 'f1' : t < SWAP.F3 ? 'f2' : t < SWAP.DESK ? 'f3' : 'desk';
  return (
    <Card r={r} radius={lerp(14, 12, toDesk)} opacity={1 - lift * 0.6}>
      {shot === 'f1' && <Footage shot="f1-highlight" anchors={F1} />}
      {shot === 'f2' && <Footage shot="f2-paste-link" anchors={F2} />}
      {shot === 'f3' && <Footage shot="f3-ask-figure" anchors={F3} />}
      {shot === 'desk' && <Footage shot="f1-highlight" anchors={F1_DESK} />}
      <CaptureSpace r={r}>
        {shot === 'f2' && F2_PINGS.map((p, i) => <Ping key={i} b={p.box} at={p.at} hold={i === 4 ? 1.2 : 0.55} />)}
        {shot === 'f3' && F3_PINGS.map((p, i) => <Ping key={i} b={p.box} at={p.at} hold={0.8} />)}
      </CaptureSpace>
    </Card>
  );
};

export const Hero: React.FC<z.infer<typeof heroSchema>> = ({ lang }) => {
  const S = STRINGS[lang];
  const cues = CUES.map((c) => ({ from: c.from, to: c.to, top: c.top, text: S.captions[c.key] ?? c.key }));
  return (
    <AbsoluteFill style={{ backgroundColor: '#f6f4ef' }}>
      <Ground />
      <Camera keys={CAMERA}>
        <MainCard />
        <SyncArcs at={T.PHONE + 0.1} until={T.LIFT + 0.2} />
        <Devices from={T.ANYWHERE} phoneAt={T.PHONE} until={T.LIFT} ipad={F4} phone={F4B} />
      </Camera>
      <SelfHost {...SELFHOST} />
      <Lockup fold={T.FOLD} line={T.LOCKUP} links={T.LOCKUP + 0.5} tagline={S.tagline} url={S.url} />
      <Captions cues={cues} />
      <Mix lang={lang} />
    </AbsoluteFill>
  );
};
