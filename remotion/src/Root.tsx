import React from 'react';
import { Composition } from 'remotion';
import { Story, storySchema } from './films/Story';
import { FPS, STORY_DURATION } from './timeline';

const STORY = { component: Story, schema: storySchema, width: 1920, height: 1080, fps: FPS, durationInFrames: STORY_DURATION };

/** The 1:32 story cut: English and Chinese, narrated or music only. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Story169-en" {...STORY} defaultProps={{ lang: 'en' as const, voice: true }} />
    <Composition id="Story169-en-music" {...STORY} defaultProps={{ lang: 'en' as const, voice: false }} />
    <Composition id="Story169-zh" {...STORY} defaultProps={{ lang: 'zh' as const, voice: true }} />
    <Composition id="Story169-zh-music" {...STORY} defaultProps={{ lang: 'zh' as const, voice: false }} />
  </>
);
