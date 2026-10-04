import React from 'react';
import { z } from 'zod';
import { StoryFilm } from '../story/StoryFilm';
import { SPECS } from '../story/real';

export const storySchema = z.object({ lang: z.enum(['en', 'zh']), voice: z.boolean().optional(), music: z.enum(['track', 'piano']).optional() });

/** The story cut, 1:32: narrated in its language (the captions follow the voice), or music only with `voice: false`;
 *  over the film's track, or `music: 'piano'` for the piano version. */
export const Story: React.FC<z.infer<typeof storySchema>> = ({ lang, voice = true, music = 'track' }) => <StoryFilm spec={voice ? SPECS[lang][music].voice : SPECS[lang][music].music} />;
