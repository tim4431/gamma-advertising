import React from 'react';
import { z } from 'zod';
import { NotesFilm } from '../NotesFilm';
import { notesEn } from '../strings/notes-en';
import { notesZh } from '../strings/notes-zh';

export const notesSchema = z.object({ lang: z.enum(['en', 'zh']) });

/** The notes film in one language: the picture is the same, the words are the language's. */
export const Notes: React.FC<z.infer<typeof notesSchema>> = ({ lang }) => <NotesFilm text={lang === 'zh' ? notesZh : notesEn} />;
