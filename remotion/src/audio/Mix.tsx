import React from 'react';
import { Audio, interpolate, staticFile } from 'remotion';
import { DURATION, FADE_FROM, f, END } from '../timeline';
import { CLAMP, ease } from '../lib/anim';
import voEn from '../data/vo-en.json';

const VO: Record<string, { envelope: number[] }> = { en: voEn };
const MUSIC_GAIN = 0.62;
const DUCK_TO = 0.38; // music under speech, about −8 dB

/** Narration plus the music, ducked by the narration's envelope and faded into the end card. */
export const Mix: React.FC<{ lang: 'en' | 'zh' }> = ({ lang }) => {
  const env = VO[lang]?.envelope ?? [];
  return (
    <>
      <Audio src={staticFile('audio/music/track.mp3')} endAt={DURATION} volume={(fr) => {
        const duck = interpolate(env[fr] ?? 0, [0, 0.35], [1, DUCK_TO], CLAMP);
        const fade = interpolate(fr, [f(FADE_FROM), f(END)], [1, 0], { ...CLAMP, easing: ease.in });
        return MUSIC_GAIN * duck * fade;
      }} />
      <Audio src={staticFile(`audio/vo/${lang}/vo.wav`)} volume={1} />
    </>
  );
};
