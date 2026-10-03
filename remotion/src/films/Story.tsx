import React from 'react';
import { z } from 'zod';
import { StoryFilm } from '../story/StoryFilm';
import { SPEC, SPEC_MUSIC } from '../story/real';

export const storySchema = z.object({ lang: z.enum(['en', 'zh']), voice: z.boolean().optional() });

/** The 47 s story cut: narrated (the captions follow the voice), or music only with `voice: false`. */
export const Story: React.FC<z.infer<typeof storySchema>> = ({ voice = true }) => <StoryFilm spec={voice ? SPEC : SPEC_MUSIC} />;
