# Tabbel: spec

## Goal
Ivan opens new tabs all day. Each one shows a Greek word, so he picks up vocabulary with almost no input. It starts with basic words. Sentences, fun facts and grammar cards come later.

The numbers below are starting guesses, to be tuned after two weeks of use. Keep them together in one config file.

## The new tab
Follow `design/Main.dc.html`.

- The whole tab is coloured by gender: ο green `#0E5A4A`, η yellow `#F4B223`, το blue `#9CC7EA`, everything else white. Text colours are in the design file.
- It shows the word with its article, the meaning, a sentence with its translation, and a hook when there is one. A hook links the Greek word to a Croatian or international word he already knows.
- Two buttons: "I know this one" and "Next word". After "I know this one", show the next word and a short-lived "Undo".
- The address bar has keyboard focus when a tab opens, so nothing may depend on shortcuts.
- Fonts are Sofia Sans and Sofia Sans Extra Condensed, bundled with their Greek letters.

## Help fades as a word sticks
See `design/Fading.dc.html`.

| Stage | Steps | What shows |
| --- | --- | --- |
| New | 0, 1 | Word, Latin spelling, meaning |
| Familiar | 2 | Word and meaning |
| Settling | 3, 4 | Word, then the meaning after 3 seconds |
| Known | 5 | The word highlighted inside its sentence |

At Settling, hide the sentence translation until the meaning appears. The hook can give the answer away, so hide it for the same 3 seconds.

## View log
Everything else is worked out from an append-only log in `chrome.storage.local`. Never store the schedule as the source of truth.

```json
{"id": "uuid", "device": "uuid", "type": "view", "word": "el:thalassa", "at": 1798020000000, "ms": 4200}
```

- `type` is `view`, `known`, `next` or `undo`. `next` records a click on "Next word". An `undo` has a `target`, the ID of the `known` entry it cancels.
- Unique IDs from day one mean that logs from two laptops merge by combining them and dropping duplicates.
- Time counts only while the tab is visible (Page Visibility API). A word counts as seen after 3 seconds. Shorter views are logged but ignored, and time is capped at 10 seconds.
- Save when the tab is hidden or closed as well as on a timer, because new tabs are often closed fast.
- Several open tabs may write at once, so store each entry under its own key instead of rewriting one array.

## Scheduler
Sort the log by time, then replay it for each word.

- Views of the same word within 5 minutes count as one.
- A word starts at step 0. A counted view moves it up one step only if enough time has passed since the last step: 2 hours, 1 day, 3 days, 7 days, then 16 days. Earlier views don't move it.
- Known words come back every 35 days.
- The first "I know this one" moves a word to at least step 4. A second moves it to step 5.
- Time on screen is stored but doesn't affect the schedule. An open tab doesn't prove anyone is looking.

Choosing the word for a new tab:
1. The most overdue word.
2. Otherwise a new word, if fewer than 10 words are at steps 0 to 2.
3. Otherwise the least recently seen word at steps 0 to 2.

A word stays until it has been seen, so opening 10 tabs quickly shows the same word 10 times. Once seen, it is never on the next tab too if there is another choice. "Next word" keeps a word away for 5 minutes.

## Word packs
A pack is a JSON file. `packs/el-first-words.json` shows the format.

- Each pack has a CEFR `level`, A1 to C2. Easier levels come first, and `order` decides within a level, so the words get harder as he learns more.
- `packs.html` shows every word in a pack. Looking there never writes to the view log.
- New words come from the first unfinished pack that is switched on.
- A pack counts as finished when 80% of its words are at step 3 or higher. The next one then starts by itself.
- Words he has met stay in rotation if their pack is switched off.
- A word has one ID across all packs, so it is never taught twice.
- Order so far: First words, Café and food, Home and family, Getting around, Time and weather, Common verbs (all A1), then Everyday life (A2). More A2 and later packs follow.

### Where words come from
Early packs are chosen by hand. The KELLY list has CEFR levels for about 7,400 Greek words, but the levels follow newspaper-like frequency, not what a beginner needs. It puts γεια, Δευτέρα and πιρούνι in C2, ψωμί in B1, and κυβέρνηση (government) in A1. Use it to rank candidates for later packs, never as the first pack.

| Source | Use | Licence |
| --- | --- | --- |
| KELLY Greek, https://inventory.clarin.gr/lcr/741 | Level and frequency | CC BY-NC 4.0, non-commercial only |
| English Wiktionary through https://kaikki.org/dictionary/Greek/ | Meaning, gender, pronunciation, inflected forms | CC BY-SA, credit needed |
| OpenSubtitles frequency lists, linked at https://en.wiktionary.org/wiki/Wiktionary:Frequency_lists/Modern_Greek | Everyday frequency if the app is ever sold | CC BY-SA 4.0 |

Check each licence at the source before releasing anything. Importers belong in `tools/` and write draft packs with `"reviewed": false`.

## Milestones
1. **Local version.** Manifest, new tab, view log, scheduler with tests, the first pack, fading help. Load it unpacked in Brave.
2. **Words so far.** The overview in `design/Words.dc.html`, pack switches, and export and import of the log as a file, because removing the extension deletes its data.
3. **More packs.** The importer and the next two packs.
4. **Sound.** See below.
5. **Sync.** Optional. A long random sync code, one Postgres table, one endpoint to send entries and one to fetch them. The tab never waits for the network. The code must be replaceable. Check first that every laptop may use it.

## Sound
Generate audio once, when a pack is built, and ship the files with the pack. The extension then needs no API key, works offline and plays at once.

- The voice is Athina from Pocket TTS Greek (CC BY 4.0, credit needed), chosen after comparing three voices. `tools/make-audio.py` makes the files on a laptop CPU, without a key. If single words sound wrong too often, try Google Cloud Chirp 3: HD (`el-GR`).
- Single words can come out with odd intonation, so also record the sentence. Check stress on every word.
- One file for the word and one for the sentence, in a small compressed format.
- Add one speaker button to the tab. Never play sound by itself, because tabs open during calls.
- API keys stay in the build tool's environment, never in the extension or the repository.
