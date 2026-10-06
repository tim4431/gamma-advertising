import React from 'react';
import { z } from 'zod';
import { StoryFilm } from '../story/StoryFilm';
import { SPECS } from '../story/real';

export const storySchema = z.object({ lang: z.enum(['en', 'zh']), voice: z.boolean().optional() });

/** The story cut, 1:32: narrated in its language (the captions follow the voice), or music only with `voice: false`. */
export const Story: React.FC<z.infer<typeof storySchema>> = ({ lang, voice = true }) => <StoryFilm spec={voice ? SPECS['92'][lang].voice : SPECS['92'][lang].music} />;
