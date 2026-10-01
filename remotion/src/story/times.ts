// Story beats on the music grid (beat 0.923 s; phrases at 11.03, 22.11, 33.18, 44.26; hits 8.27, 22.11).
// The film centres on Gamma's AI: the problems are today's AI chats, the answer is AI inside your library.
import { beat } from '../timeline';

export const S = {
  // act 1: the problem with today's AI chats
  CHUNK1: 1.4, // copy, paste, repeat
  CHUNK2: 2.25,
  CHUNK3: 3.1,
  ANSWER: beat(3), // 3.65 an answer with sources you can't check
  STAMP: beat(5), // 5.49
  RESET: beat(6), // 6.42 new chat: it forgot everything
  CRASH: beat(8), // 8.26 everything piles up (hit 8.27)
  SNAP: beat(11), // 11.03 the pile snaps into Gamma (phrase)
  // act 2: AI that lives in your library
  GRID: beat(12), // 11.95 papers tile into the library
  OPEN: beat(13), // 12.88 one paper opens
  CHAT: beat(14), // 13.80 the assistant docks beside it
  FIG: beat(15), // 14.72 a figure flies into the chat
  BUBBLE: beat(16), // 15.65
  STREAM: beat(17), // 16.57 the answer streams
  CITE: beat(20), // 19.34 the p. 2 chip jumps the paper to its source
  // act 3: across the library (phrase, strongest hit)
  MENTION: beat(23), // 22.11 two papers @-mentioned
  BUBBLE2: beat(24), // 23.03
  TABLE: beat(25), // 23.95 a comparison
  PROMPT3: beat(30), // 28.57 find what builds on this
  SEARCH: beat(31), // 29.49
  CARD: beat(32), // 30.41 approval card
  ALLOW: beat(33), // 31.34
  LANDED: beat(34), // 32.26 two new papers land in the library
  // act 4: it writes into your notes (phrase)
  NOTES: beat(35), // 33.18 the notes page slides in
  SLIDE: beat(36), // 34.11 a slide is pasted into the chat
  BUBBLE4: beat(37), // 35.03
  CARD2: beat(38), // 35.95
  ALLOW2: beat(39), // 36.88
  EQ: beat(40), // 37.80 the equation lands in the note (hit 37.8)
  LIFT: beat(41), // 38.72 the window lifts away
  // act 5: promises, then the mark
  PILL1: beat(42), // 39.64
  PILL2: beat(43), // 40.57
  PILL3: beat(44), // 41.49
  PILL4: beat(45), // 42.41
  GATHER: beat(46), // 43.34
  FOLD: beat(47), // 44.26 break
  LOCKUP: beat(48), // 45.18
};
