<img src="icons/128.png" alt="" width="96">

# Tabbel

A browser extension that shows one Greek word on every new tab, so you pick up vocabulary while you browse. No lessons, no streaks and no account.

![A new tab showing ο δρόμος, the street](docs/new-tab.png)

- **Spaced repetition.** A word comes back after 2 hours, then 1, 3, 7 and 16 days, then every 35 days. It only counts once you have looked at it for 3 seconds.
- **Help fades.** First you see the word, its Latin spelling and its meaning. Later the meaning waits 3 seconds, and in the end you only see the word in a sentence.
- **Colour is the gender.** Green is masculine (ο), yellow is feminine (η), blue is neuter (το), and white is everything else.
- **Seven packs, 247 words.** Six are at level A1 and one is at A2. Harder packs start as you finish the easier ones.
- **Sound.** Every word and sentence has a recording, which plays only when you click.
- **Private.** It works offline, asks only for the `storage` permission, and keeps your progress in your browser.

The meanings are in English. The memory hooks link Greek words to Croatian and international ones.

> **The Greek is a draft.** A Greek speaker hasn't checked the words, sentences and computer-generated audio yet. Corrections are welcome.

## Install
It works in Chromium browsers such as Brave, Helium and Chrome.

1. Download this repository and unpack it, or clone it.
2. Open `brave://extensions` or `chrome://extensions`, and turn on Developer mode.
3. Click "Load unpacked" and choose the folder.
4. Open a new tab. If the browser asks, choose to keep the page.

To update, replace the files in the same folder and click the reload icon on the extension. Removing the extension deletes your progress, so export it first under "Words so far".

## Development
There are no dependencies and no build step. With Node 24:

```
npm test
```

`docs/SPEC.md` describes how it works, and `CLAUDE.md` lists the files and commands.

## Credits
- Voice: Athina from [Pocket TTS Greek](https://huggingface.co/myned-ai/pocket-tts-greek) by myned-ai, based on [Pocket TTS](https://huggingface.co/kyutai/pocket-tts) by Kyutai, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The recordings are computer-generated.
- Word types and genders in all packs but the first: [English Wiktionary](https://en.wiktionary.org/) through [kaikki.org](https://kaikki.org/dictionary/Greek/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Fonts: [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), [SIL Open Font License 1.1](fonts/OFL.txt).
