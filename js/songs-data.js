// Song content. Everything here must be public domain or traditional.
//
// SHAPES: fret per string in G C E A order (0 = open).
// SONGS lines use a ChordPro-like syntax: "[Chord/beats]lyric". Every chord used must be in SHAPES.

const SHAPES = {
  C: [0, 0, 0, 3],
  C7: [0, 0, 0, 1],
  F: [2, 0, 1, 0],
  G: [0, 2, 3, 2],
  G7: [0, 2, 1, 2],
  Am: [2, 0, 0, 0],
  Dm: [2, 2, 1, 0],
  Em: [0, 4, 3, 2],
  A7: [0, 1, 0, 0],
  D7: [2, 2, 2, 3],
  D: [2, 2, 2, 0],
  A: [2, 1, 0, 0],
  Bb: [3, 2, 1, 1],
  E7: [1, 2, 0, 2],
};
// MIDI notes of the open strings in standard high-G tuning (songs assume it)
const SOPEN = [67, 60, 64, 69];
const SONGS = [
  {
    title: "Chord drill: C Am F G",
    level: "Warm-up",
    bpm: 80,
    bpb: 4,
    lines: [
      "[C/4]1 2 3 4 [Am/4]1 2 3 4",
      "[F/4]1 2 3 4 [G/4]1 2 3 4",
      "[C/4]1 2 3 4 [Am/4]1 2 3 4",
      "[F/4]1 2 3 4 [G7/4]1 2 3 4 [C/4]1 2 3 4",
    ],
  },
  {
    title: "Down in the Valley",
    level: "2 chords",
    bpm: 90,
    bpb: 3,
    lines: [
      "[C/6]Down in the valley, the valley so [G7/6]low",
      "[G7/6]Hang your head over, hear the wind [C/6]blow",
      "[C/6]Hear the wind blow, dear, hear the wind [G7/6]blow",
      "[G7/6]Hang your head over, hear the wind [C/6]blow",
    ],
  },
  {
    title: "Twinkle, Twinkle, Little Star",
    level: "3 chords",
    bpm: 100,
    bpb: 4,
    lines: [
      "[C/4]Twinkle, twinkle, [F/2]little [C/2]star",
      "[F/2]How I [C/2]wonder [G7/2]what you [C/2]are",
      "[C/2]Up a-[F/2]bove the [C/2]world so [G7/2]high",
      "[C/2]Like a [F/2]diamond [C/2]in the [G7/2]sky",
      "[C/4]Twinkle, twinkle, [F/2]little [C/2]star",
      "[F/2]How I [C/2]wonder [G7/2]what you [C/2]are",
    ],
  },
  {
    title: "Happy Birthday",
    level: "3 chords",
    bpm: 100,
    bpb: 3,
    lines: [
      "[C/3]Happy birthday [G7/3]to you",
      "[G7/3]Happy birthday [C/3]to you",
      "[C/3]Happy birthday, dear [F/3]friend",
      "[C/3]Happy birthday [G7/3]to [C/3]you",
    ],
  },
  {
    title: "When the Saints Go Marching In",
    level: "4 chords",
    bpm: 110,
    bpb: 4,
    lines: [
      "[C/12]Oh when the saints go marching in",
      "[C/4]Oh when the saints go [G7/8]marching in",
      "[C/4]Oh Lord, I [C7/4]want to [F/8]be in that number",
      "[C/4]When the saints go [G7/4]marching [C/8]in",
    ],
  },
  {
    title: "Amazing Grace",
    level: "5 chords",
    bpm: 80,
    bpb: 3,
    lines: [
      "[C/6]Amazing grace, how [F/3]sweet the [C/3]sound",
      "[C/6]That saved a wretch like [G/6]me",
      "[C/6]I once was lost, but [F/3]now am [C/3]found",
      "[Am/3]Was blind, but [G/3]now I [C/6]see",
    ],
  },
  {
    title: "Aloha ʻOe (chorus)",
    level: "4 chords",
    bpm: 80,
    bpb: 4,
    lines: [
      "[C/4]Aloha ʻoe, [F/4]aloha ʻoe",
      "[C/4]E ke onaona noho [G7/4]i ka lipo",
      "[C/2]One fond em-[C7/2]brace, [F/4]a hoʻi aʻe au",
      "[C/2]Until [G7/2]we meet a-[C/4]gain",
    ],
  },
];
