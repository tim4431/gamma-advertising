import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { useT } from '../lib/anim';
import { Anchor, SHOTS, frameAt, srcAt } from './shots';
import { C, FONT, MONO } from '../brand';

/** One recorded shot, frame-exact from its JPEG capture, driven by an edit list. */
export const Footage: React.FC<{ shot: string; anchors: Anchor[]; fit?: 'fill' | 'cover' }> = ({ shot, anchors, fit = 'fill' }) => {
  const t = useT();
  const data = SHOTS[shot];
  const src = srcAt(anchors, t);
  if (!data) return <Placeholder shot={shot} src={src} />;
  const file = data.files[frameAt(data, src)];
  return (
    <Img
      src={staticFile(`footage/${shot}/frames/${file}`)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit }}
    />
  );
};

/** Stand-in while a shot is being recorded: name, capture time and the nearest mark. */
const Placeholder: React.FC<{ shot: string; src: number }> = ({ shot, src }) => (
  <AbsoluteFill style={{ background: '#e9e6df', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, color: C.muted }}>
    <div style={{ fontSize: 44, fontWeight: 600 }}>{shot}</div>
    <div style={{ fontSize: 28, fontFamily: MONO, marginTop: 12 }}>capture t = {src.toFixed(2)} s</div>
  </AbsoluteFill>
);
