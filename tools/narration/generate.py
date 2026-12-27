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
GENDER = "female"
ATTEMPTS = 4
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


def hashes_of(text, lang):
    voice = voice_digest(lang, GENDER)
    if MARKER.search(text) and lang != "en":
        voice = digest((voice + voice_digest("en", GENDER)).encode())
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


def read(cut, lang):
    """The voices are brought to the same loudness before they are joined."""
    import numpy as np

    pieces = []
    for instruct, words in cut:
        samples, sample_rate = tts.synthesize(words, tts.LANGUAGE_ALIASES[lang], GENDER, instruct)
        if len(cut) == 1:
            return samples, sample_rate
        samples = trimmed(samples)
        gain = 10 ** ((LOUDNESS - loudness(samples, sample_rate)) / 20)
        pieces += [samples * gain, np.zeros(int(PAUSE * sample_rate), dtype=np.float32)]
    return np.concatenate(pieces[:-1]), sample_rate


def narrate(text, lang):
    cut = passages(text)
    text = " ".join(words for _, words in cut)
    for _ in range(ATTEMPTS):
        samples, sample_rate = read(cut, lang)
        pace = len(text) / (len(samples) / sample_rate - PAUSE * (len(cut) - 1))
        if PACE[0] <= pace <= PACE[1]:
            return samples, sample_rate, pace
        print(f"  again, {pace:.1f} characters per second", flush=True)
    return None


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
        (f"{mission['id']}-{part}-{lang}", mission[part][lang], lang)
        for lang in args.lang or ["fr", "en"]
        for part in args.part or PARTS
        for mission in missions
        if part in mission and (not args.missions or mission["id"] in args.missions)
        and lang in mission.get("narration", ["fr", "en"])
    ]
    hashes = {name: hashes_of(text, lang) for name, text, lang in jobs}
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
    for i, (name, text, lang) in enumerate(jobs, 1):
        start = time.monotonic()
        made = narrate(text, lang)
        if not made:
            failed.append(name)
            continue
        samples, sample_rate, pace = made
        former = manifest.get(name)
        encode(samples, sample_rate, file_of(name, hashes[name]))
        manifest[name] = hashes[name]
        save(manifest)
        if former and former != hashes[name]:
            file_of(name, former).unlink(missing_ok=True)
        print(f"[{i}/{len(jobs)}] {name}: {len(samples) / sample_rate:.0f} s of speech, "
              f"{pace:.1f} characters per second, made in {time.monotonic() - start:.0f} s", flush=True)
    if failed:
        sys.exit(f"Not made: {', '.join(failed)}")


if __name__ == "__main__":
    main()
