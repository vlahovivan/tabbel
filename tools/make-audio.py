"""Makes the audio files for every word in packs/, with Pocket TTS Greek (CC BY 4.0).

Run it with the Python that has pocket-tts installed, once per voice:
    ~/pocket-tts-greek/venv/bin/python tools/make-audio.py athina
Only missing clips, and clips whose text has changed, are made. To retry clips that sound wrong:
    ... tools/make-audio.py athina --redo ochi nai --seed 2
"""
import argparse, json, resource, subprocess, time
from pathlib import Path

import torch
from pocket_tts import TTSModel

ROOT = Path(__file__).resolve().parent.parent
REPO = "hf://myned-ai/pocket-tts-greek"
ARTICLES = {"m": "ο ", "f": "η ", "n": "το ", None: ""}
PEAK = 0.7  # the voices differ in loudness, so every clip is brought to the same peak


def clips():
    """File name -> text, for each word (with its article, as on the tab) and each sentence."""
    out = {}
    for path in sorted((ROOT / "packs").glob("*.json")):
        for w in json.loads(path.read_text())["words"]:
            key = w["id"].split(":")[1]
            word = ARTICLES[w["gender"]] + w["word"] + "."  # without a full stop the last word can go wrong
            out[f"{key}-word"] = word[0].upper() + word[1:]
            out[f"{key}-sentence"] = w["sentence"]
    return out


def save(audio, rate, path):
    pcm = (audio / audio.abs().max() * PEAK).numpy().astype("<f4").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
                    "-c:a", "libopus", "-b:a", "32k", path], input=pcm, check=True)


def main():
    args = argparse.ArgumentParser()
    args.add_argument("voice")
    args.add_argument("--redo", nargs="+", default=[], metavar="WORD", help="word IDs without el:")
    args.add_argument("--seed", type=int, default=1)
    args.add_argument("--threads", type=int, default=2)
    args.add_argument("--limit", type=int, help="stop after this many clips")
    args = args.parse_args()

    folder = ROOT / "audio" / args.voice
    folder.mkdir(parents=True, exist_ok=True)
    index = folder / "texts.json"  # what each file says, so that a corrected word gets new audio
    done = json.loads(index.read_text()) if index.exists() else {}
    wanted = clips()
    todo = [n for n, text in wanted.items()
            if done.get(n) != text or not (folder / f"{n}.ogg").exists() or n.rsplit("-", 1)[0] in args.redo][:args.limit]

    torch.set_num_threads(args.threads)
    model = TTSModel.load_model(config=f"{REPO}/greek.yaml")
    voice = model.get_state_for_audio_prompt(f"{REPO}/voices/{args.voice}.wav")
    start = time.time()
    for name in todo:
        torch.manual_seed(args.seed)
        audio = model.generate_audio(voice, wanted[name])
        seconds = len(audio) / model.sample_rate
        if not 0.4 < seconds < 1.5 + 0.15 * len(wanted[name]):
            print(f"CHECK {args.voice} {name}: {seconds:.1f}s for “{wanted[name]}”", flush=True)
        save(audio, model.sample_rate, folder / f"{name}.ogg")
        done[name] = wanted[name]
        index.write_text(json.dumps(done, ensure_ascii=False, indent=1) + "\n")
    memory = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    print(f"{args.voice}: {len(todo)} clips in {time.time() - start:.0f}s, {memory:.0f} MB memory")


main()
