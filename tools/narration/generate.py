"""Reads the briefing and the context of missions aloud, with the voices of tools/qwen3-tts-apple-silicon.

Files are named <mission>-<part>-<language>-<hash of the text>-<hash of the voice>.mp3. Only those missing are made,
so it can be stopped and started again, and a changed text or voice replaces the former file.
"""

import argparse
import functools
import hashlib
import json
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/qwen3-tts-apple-silicon"))

import tts  # noqa: E402

MISSIONS = ROOT / "src/shared/mission/missions"
OUT = ROOT / "public/sounds/narration"
MANIFEST = ROOT / "src/sound/narrations.json"
PARTS = ("briefing", "context")
GENDERS = {"briefing": "male", "context": "female"}
ATTEMPTS = 4
SAMPLE_RATE = 24000
# Texts given to the model at once, then files made before the next ones are looked at.
BATCH = 5
WINDOW = 20
# Outside of these, in characters per second, the model skipped words or rambled on.
PACE = (8, 24)
# In LUFS, then the highest sample allowed, from 0 to 1.
LOUDNESS = -18
PEAK = 0.84
# `[Whispering.]` tells how to read what follows, to the end of the line or the next marker. Never read aloud.
# `[]` goes back to the usual voice.
MARKER = re.compile(r"\[([^\]]*)\]")
# Between two passages, in seconds.
PAUSE = 0.35


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("missions", nargs="*", help="all of them when none is named")
    parser.add_argument("--lang", choices=["fr", "en"], action="append")
    parser.add_argument("--part", choices=PARTS, action="append")
    return parser.parse_args()


def spoken(text):
    text = re.sub(r"[«»“”*]", "", text)
    text = re.sub(r"^\s*—\s*", "", text, flags=re.MULTILINE)
    text = re.sub(r"\bn°\s*", "numéro ", text)
    return re.sub(r"[ \t\u00a0\u202f]+", " ", text).strip()


def passages(text):
    """The text cut where its intonation changes, as (instruction or None, text to read)."""
    cut = []
    for line in text.split("\n"):
        first, *marked = MARKER.split(line)
        for instruct, words in [(None, first), *zip(marked[::2], marked[1::2])]:
            words = spoken(words)
            if not re.search(r"\w", words):
                continue
            if cut and not instruct and not cut[-1][0]:
                cut[-1] = (None, f"{cut[-1][1]}\n{words}")
                continue
            cut.append((instruct, words))
    return cut


def digest(content):
    return hashlib.sha256(content).hexdigest()[:8]


@functools.cache
def voice_digest(lang, gender):
    """Of the sample a voice is cloned from, or of its name when it comes with the model."""
    key = (tts.LANGUAGE_ALIASES[lang], gender)
    if key in tts.BUILTIN_SPEAKERS:
        return digest(f"{tts.SPEAKER_MODEL}/{tts.BUILTIN_SPEAKERS[key]}".encode())
    sample = tts.VOICES_DIR / tts.CLONED_VOICES[key]
    committed = sample.with_suffix(".mp3")
    return digest((committed if committed.exists() else sample.with_suffix(".wav")).read_bytes())


def hashes_of(text, lang, gender):
    voice = voice_digest(lang, gender)
    if MARKER.search(text) and lang != "en":
        voice = digest((voice + voice_digest("en", gender)).encode())
    return f"{digest(text.encode())}-{voice}"


def file_of(name, hashes):
    return OUT / f"{name}-{hashes}.mp3"


def ffmpeg(samples, sample_rate, *output):
    command = ["ffmpeg", "-hide_banner", "-nostats", "-y", "-f", "f32le", "-ar", str(sample_rate), "-ac", "1", "-i", "pipe:0", *output]
    return subprocess.run(command, input=samples.astype("<f4").tobytes(), stderr=subprocess.PIPE, check=True).stderr.decode()


def loudness(samples, sample_rate):
    report = ffmpeg(samples, sample_rate, "-af", "loudnorm=print_format=json", "-f", "null", "-")
    return float(re.search(r'"input_i" : "([^"]+)"', report)[1])


def encode(samples, sample_rate, path):
    """At the same loudness for every voice, by a constant gain that leaves the intonation alone."""
    gain = LOUDNESS - loudness(samples, sample_rate)
    ffmpeg(samples, sample_rate, "-af", f"volume={gain:.2f}dB,alimiter=limit={PEAK}:level=false",
           "-c:a", "libmp3lame", "-b:a", "32k", str(path))


def trimmed(samples):
    loud = (abs(samples) > 0.02 * abs(samples).max()).nonzero()[0]
    return samples[loud[0]:loud[-1] + 1]


def speak(chunks):
    """The samples of each (text, language, gender, instruction), None when the model failed. Texts of like lengths go together."""
    from mlx_audio.tts.utils import load_model

    import batch

    by_model = {}
    for i, (text, lang, gender, instruct) in enumerate(chunks):
        language = tts.LANGUAGE_ALIASES[lang]
        model, voice = tts.resolve_voice(language, gender, instruct)
        by_model.setdefault(model, []).append((i, {"text": text, "language": language, **voice}))
    spoken = [None] * len(chunks)
    for name, requests in by_model.items():
        model = load_model(tts.MODELS_DIR / name)
        requests.sort(key=lambda request: len(request[1]["text"]))
        for start in range(0, len(requests), BATCH):
            indexes, together = zip(*requests[start:start + BATCH])
            for i, samples in zip(indexes, batch.synthesize(model, together, tts.TEMPERATURE)):
                spoken[i] = samples
    return spoken


def join(pieces):
    """The voices are brought to the same loudness before they are joined."""
    import numpy as np

    if len(pieces) == 1:
        return pieces[0]
    joined = []
    for samples in map(trimmed, pieces):
        gain = 10 ** ((LOUDNESS - loudness(samples, SAMPLE_RATE)) / 20)
        joined += [samples * gain, np.zeros(int(PAUSE * SAMPLE_RATE), dtype=np.float32)]
    return np.concatenate(joined[:-1])


def narrate(jobs):
    """Yields (name, samples, pace) for each job, without samples when every attempt went wrong."""
    import numpy as np

    left = {name: (passages(text), lang, gender) for name, text, lang, gender in jobs}
    for _ in range(ATTEMPTS):
        chunks = [
            (name, i, (chunk, lang, gender, instruct))
            for name, (cut, lang, gender) in left.items()
            for i, (instruct, words) in enumerate(cut)
            for chunk in tts.split_text(words)
        ]
        spoken = {}
        for (name, i, _), samples in zip(chunks, speak([chunk for _, _, chunk in chunks])):
            spoken.setdefault(name, {}).setdefault(i, []).append(samples)
        for name, pieces in spoken.items():
            cut, *_ = left[name]
            if any(samples is None for piece in pieces.values() for samples in piece):
                print(f"  {name} again, nothing was said", flush=True)
                continue
            samples = join([np.concatenate(piece) for piece in pieces.values()])
            pace = len(" ".join(words for _, words in cut)) / (len(samples) / SAMPLE_RATE - PAUSE * (len(cut) - 1))
            if not PACE[0] <= pace <= PACE[1]:
                print(f"  {name} again, {pace:.1f} characters per second", flush=True)
                continue
            del left[name]
            yield name, samples, pace
        if not left:
            return
    for name in left:
        yield name, None, 0


def load_once():
    from mlx_audio.tts import utils

    utils.load_model = functools.cache(utils.load_model)


def save(manifest):
    MANIFEST.write_text(json.dumps(dict(sorted(manifest.items())), indent=2) + "\n")


def main():
    args = parse_args()
    missions = [json.loads(path.read_text()) for path in sorted(MISSIONS.glob("*.json"))]
    unknown = set(args.missions) - {mission["id"] for mission in missions}
    if unknown:
        sys.exit(f"Unknown missions: {', '.join(sorted(unknown))}")

    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    jobs = [
        (f"{mission['id']}-{part}-{lang}", mission[part][lang], lang, GENDERS[part])
        for lang in args.lang or ["fr", "en"]
        for part in args.part or PARTS
        for mission in missions
        if part in mission and (not args.missions or mission["id"] in args.missions)
        and lang in mission.get("narration", ["fr", "en"])
    ]
    hashes = {name: hashes_of(text, lang, gender) for name, text, lang, gender in jobs}
    jobs = [job for job in jobs if manifest.get(job[0]) != hashes[job[0]] or not file_of(job[0], hashes[job[0]]).exists()]
    unwanted = {
        f"{mission['id']}-{part}-{lang}"
        for mission in missions
        for part in PARTS
        for lang in {"fr", "en"} - set(mission.get("narration", ["fr", "en"]))
    }
    for name in unwanted & manifest.keys():
        file_of(name, manifest.pop(name)).unlink(missing_ok=True)
        save(manifest)
    OUT.mkdir(parents=True, exist_ok=True)
    load_once()
    failed = []
    done = 0
    for start in range(0, len(jobs), WINDOW):
        began = time.monotonic()
        seconds = 0
        for name, samples, pace in narrate(jobs[start:start + WINDOW]):
            done += 1
            if samples is None:
                failed.append(name)
                continue
            former = manifest.get(name)
            encode(samples, SAMPLE_RATE, file_of(name, hashes[name]))
            manifest[name] = hashes[name]
            save(manifest)
            if former and former != hashes[name]:
                file_of(name, former).unlink(missing_ok=True)
            seconds += len(samples) / SAMPLE_RATE
            print(f"[{done}/{len(jobs)}] {name}: {len(samples) / SAMPLE_RATE:.0f} s of speech, "
                  f"{pace:.1f} characters per second", flush=True)
        print(f"  {seconds:.0f} s of speech made in {time.monotonic() - began:.0f} s", flush=True)
    if failed:
        sys.exit(f"Not made: {', '.join(failed)}")


if __name__ == "__main__":
    main()
