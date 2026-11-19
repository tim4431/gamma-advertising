import React from 'react';
import { z } from 'zod';
import { AgentFilm } from '../AgentFilm';
import { agentEn } from '../strings/agent-en';
import { agentZh } from '../strings/agent-zh';

export const agentSchema = z.object({ lang: z.enum(['en', 'zh']) });

/** The agent film in one language: the picture is the same, the words are the language's. */
export const Agent: React.FC<z.infer<typeof agentSchema>> = ({ lang }) => <AgentFilm text={lang === 'zh' ? agentZh : agentEn} />;
