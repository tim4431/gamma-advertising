import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

// Inter variable (latin), bundled by Gamma's frontend; loadFont blocks rendering until it is ready.
export const fontsReady = loadFont({
  family: 'Inter',
  url: staticFile('fonts/Inter-latin.woff2'),
  weight: '100 900',
  format: 'woff2',
});
