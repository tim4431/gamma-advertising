import React from 'react';
import { Composition } from 'remotion';
import { Agent, agentSchema } from './films/Agent';
import { DURATION, FPS } from './timeline';

const AGENT = { component: Agent, schema: agentSchema, width: 1920, height: 1080, fps: FPS, durationInFrames: DURATION };

/** The agent film, 1:26, music only: English and Chinese on-screen words over the same picture. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Agent169-en" {...AGENT} defaultProps={{ lang: 'en' as const }} />
    <Composition id="Agent169-zh" {...AGENT} defaultProps={{ lang: 'zh' as const }} />
  </>
);
