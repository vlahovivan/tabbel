# Tabbel

A browser extension that shows one Greek word on every new tab, for passive learning. Read `docs/SPEC.md` before writing code.

## Working rules
- Vanilla JavaScript, HTML and CSS. Manifest V3. No framework, no runtime dependencies, no build step.
- Must work in Brave and Helium. Don't use Google sign-in or `chrome.storage.sync`.
- The only permission is `storage`. No host permissions until sync is built.
- The new tab must render without any network request. Bundle fonts, word packs and audio.
- Keep the scheduler a pure function of (view log, packs, current time), with tests. It must not touch the DOM or storage.
- Only the new tab writes to the view log, apart from importing a backup. Looking through packs must never change progress.
- Never play sound without a click, because tabs open during calls.
- Greek text is content, not code: never invent or change Greek without marking the entry `"reviewed": false`.
- Never remove the extension from the browser to test it. That deletes the progress. Reload it instead.

## Files
- `docs/SPEC.md`: what to build and in what order
- `newtab.html`, `words.html`, `packs.html`: the new tab, Words so far (with pack switches and backup), and the words in each pack
- `src/config.js`: every number that may need tuning
- `src/scheduler.js`: spaced repetition, the next word and pack progress
- `packs/`: word packs, all drafts that a Greek speaker still has to check
- `audio/athina/`: a clip for each word and sentence
- `tools/lists/`: hand-written lists that `tools/import-pack.js` turns into packs
- `icons/icon.svg`: the icon, a tower of tabs that also reads as a capital Α. The PNG files next to it are drawn from it, so redraw them after a change
- `design/`: the agreed design. These files need a design tool's runtime, so read them for exact colours, type and copy, and don't ship them
- `.env`: secrets. Don't print, commit or ship it

## Commands
Node comes from nvm: run `nvm use 24` first.
- `npm test`: all tests
- `npm run import -- el-cafe-food`: rebuild a pack from its list. This overwrites the pack, so make corrections in the list. `el-first-words` has no list and is edited directly.
- `~/pocket-tts-greek/venv/bin/python tools/make-audio.py athina`: make missing audio, and audio whose text changed. Run it after changing Greek, one process at a time and at low priority, because it is heavy for the laptop. Athina is the only voice.

## Git
The repository is public. Commit with the GitHub no-reply address set in this repository, and never commit `.env`.

## Status
Milestones 1 to 4 are done. Sync (milestone 5) is on hold until Ivan asks for it.
