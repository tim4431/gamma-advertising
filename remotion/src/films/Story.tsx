import React from 'react';
import { z } from 'zod';
import { StoryFilm } from '../story/StoryFilm';
import { SPEC } from '../story/real';

export const storySchema = z.object({ lang: z.enum(['en', 'zh']) });

/** The 47 s story cut (music only, no voice). */
export const Story: React.FC<z.infer<typeof storySchema>> = () => <StoryFilm spec={SPEC} />;
