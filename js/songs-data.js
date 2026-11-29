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
  {
    title: "Oh! Susanna (Foster, 1848)",
    level: "3 chords",
    bpm: 100,
    bpb: 4,
    lines: [
      "[C/4]I came from Alabama with my [G7/4]banjo on my knee",
      "[C/4]I'm going to Louisiana, my [G7/2]true love for to [C/2]see",
      "[F/4]Oh! Su-[C/4]sanna, oh don't you cry for [G7/4]me",
      "[C/4]For I come from Alabama with my [G7/2]banjo on my [C/2]knee",
    ],
  },
  {
    title: "Daisy Bell (1892, chorus)",
    level: "4 chords",
    bpm: 120,
    bpb: 3,
    lines: [
      "[C/12]Daisy, Daisy, [F/6]give me your answer, [C/6]do",
      "[G7/6]I'm half [C/6]crazy, [D7/6]all for the love of [G7/6]you",
      "[C/6]It won't be a stylish [F/6]marriage, [C/6]I can't afford a [G7/6]carriage",
      "[G7/6]But you'll look sweet up-[C/6]on the seat of a [G7/6]bicycle built for [C/6]two",
    ],
  },
  {
    title: "Let Me Call You Sweetheart (1910)",
    level: "6 chords",
    bpm: 100,
    bpb: 3,
    lines: [
      "[C/12]Let me call you sweetheart, [D7/12]I'm in love with you",
      "[G7/12]Let me hear you whisper [C/12]that you love me too",
      "[C/6]Keep the love-light [E7/6]glowing [Am/12]in your eyes so true",
      "[D7/6]Let me call you [G7/6]sweetheart, I'm in love with [C/12]you",
    ],
  },
  {
    title: "It's a Long Way to Tipperary (1912)",
    level: "6 chords",
    bpm: 110,
    bpb: 4,
    lines: [
      "[C/8]It's a long way to Tipperary, [F/4]it's a long way to [C/4]go",
      "[C/8]It's a long way to Tipperary, to the [D7/4]sweetest girl I [G7/4]know",
      "[C/4]Goodbye, Picca-[C7/4]dilly, [F/4]farewell, Leicester [E7/4]Square",
      "[F/4]It's a long, long way to Tippe-[C/4]rary, but [G7/4]my heart's right [C/4]there",
    ],
  },
  {
    title: "Pack Up Your Troubles (1915)",
    level: "5 chords",
    bpm: 110,
    bpb: 4,
    lines: [
      "[C/4]Pack up your troubles in your [G7/4]old kit-bag, and [C/8]smile, smile, smile",
      "[C/4]While you've a lucifer to [G7/4]light your fag, [D7/4]smile, boys, that's the [G7/4]style",
      "[C/2]What's the [G7/2]use of [C/4]worrying? It [F/2]never [C/2]was worth [G7/4]while, so",
      "[C/4]Pack up your troubles in your [G7/4]old kit-bag, and [C/8]smile, smile, smile",
    ],
  },
  {
    title: "Bill Bailey, Won't You Please Come Home (1902)",
    level: "7 chords",
    bpm: 120,
    bpb: 4,
    lines: [
      "[C/16]Won't you come home, Bill Bailey, won't you come home?",
      "[G7/16]She moans the whole day long, I'll do the cooking, honey, I'll pay the rent",
      "[C/8]I know I done you wrong",
      "[C/8]Remember that rainy evening I [C7/8]threw you out",
      "[F/8]With nothing but a fine-tooth [D7/8]comb",
      "[C/4]I know I'm to [A7/4]blame, well, [Dm/4]ain't that a [G7/4]shame?",
      "[C/4]Bill Bailey, won't you [G7/4]please come [C/8]home",
    ],
  },
];
