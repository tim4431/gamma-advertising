import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setConcurrency(6);
// footage is 2880x1800 H.264; OffthreadVideo extracts frames with Remotion's ffmpeg
Config.setOffthreadVideoCacheSizeInBytes(2 * 1024 ** 3);
Config.setChromiumOpenGlRenderer('angle');
