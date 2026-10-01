import React from 'react';
import { StoryFilm } from '../story/StoryFilm';
import { SPEC_FULL } from '../story/real-full';
import { storySchema } from './Story';
import { z } from 'zod';

/** The _full story cut: the whole track (100 s), more of the product. */
export const StoryFull: React.FC<z.infer<typeof storySchema>> = () => <StoryFilm spec={SPEC_FULL} />;
