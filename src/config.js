// Starting guesses from docs/SPEC.md, to be tuned after two weeks of use.
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const config = {
  packs: [
    'packs/el-first-words.json',
    'packs/el-cafe-food.json',
    'packs/el-home-family.json',
    'packs/el-getting-around.json',
    'packs/el-time-weather.json',
    'packs/el-common-verbs.json',
    'packs/el-everyday-life.json',
  ],
  audio: 'audio/athina',

  // Scheduler
  stepWaits: [2 * HOUR, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY], // wait before leaving step 0, 1, 2, 3, 4
  knownReturn: 35 * DAY,
  sameViewWindow: 5 * MINUTE,
  skipFor: 5 * MINUTE, // how long "Next word" keeps a word away
  learningMaxStep: 2,
  learningLimit: 40,
  firstKnownStep: 4,
  packDoneStep: 3,
  packDoneShare: 0.8,

  // View log
  minView: 3 * SECOND, // shorter than this and the word wasn't seen
  maxView: 10 * SECOND,
  saveEvery: 2 * SECOND,

  // Tab
  revealAfter: 3 * SECOND,
  undoFor: 8 * SECOND,
  soundGap: 0.4 * SECOND, // between the word and its sentence
};
