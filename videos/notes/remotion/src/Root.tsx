import React from 'react';
import { Composition } from 'remotion';
import { Notes, notesSchema } from './films/Notes';
import { DURATION, FPS } from './timeline';

const NOTES = { component: Notes, schema: notesSchema, width: 1920, height: 1080, fps: FPS, durationInFrames: DURATION };

/** The notes film, 1:11, music only: Chinese and English on-screen words over the same picture. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Notes169-zh" {...NOTES} defaultProps={{ lang: 'zh' as const }} />
    <Composition id="Notes169-en" {...NOTES} defaultProps={{ lang: 'en' as const }} />
  </>
);
