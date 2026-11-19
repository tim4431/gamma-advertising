// This film's recordings (tools/sync-footage.py), registered with the kit before any take reads its marks.
import { registerShots } from '@gamma-film/kit';
import data from './data/shots.json';

registerShots(data);
