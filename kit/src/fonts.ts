import { loadFont } from '@remotion/fonts';
import inter from '../assets/fonts/Inter-latin.woff2';

// Inter variable (latin), bundled by Gamma's frontend; loadFont blocks rendering until it is ready.
export const fontsReady = loadFont({
  family: 'Inter',
  url: inter,
  weight: '100 900',
  format: 'woff2',
});
