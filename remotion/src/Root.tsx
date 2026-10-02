import React from 'react';
import { Composition } from 'remotion';
import { Hero, heroSchema } from './films/Hero';
import { Story, storySchema } from './films/Story';
import { DURATION, FPS } from './timeline';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Story169-en" component={Story} schema={storySchema} defaultProps={{ lang: 'en' as const }} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} />
    <Composition id="Hero169-en" component={Hero} schema={heroSchema} defaultProps={{ lang: 'en' as const }} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} />
  </>
);
