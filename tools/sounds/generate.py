"""Writes every sound of the game. Usage: generate.py [part of a path, such as voices/spy]"""

import json
import sys
from pathlib import Path

import effects
import recordings
from audio import tidy, write
from tunes import TUNES, take

LINES = Path("/lines.json")
OUT = Path("/out")
WANTED = sys.argv[1] if len(sys.argv) > 1 else ""


def write_effects() -> None:
    for name, makers in effects.EFFECTS.items():
        for i, make in enumerate(makers):
            path = f"effects/{name}-{i + 1}"
            if WANTED in path:
                effects.seed(path)
                write(OUT / f"{path}.mp3", tidy(make(), effects.RATE), effects.RATE, "56k")


def write_recordings() -> None:
    for name, cuts in recordings.RECORDINGS.items():
        for i, cut in enumerate(cuts):
            path = f"effects/{name}-{i + 1}"
            if WANTED in path:
                write(OUT / f"{path}.mp3", tidy(recordings.read(cut), recordings.RATE), recordings.RATE, "56k")


# Every line to say: the name of its file, its words, its voice and its tune.
def script(lines: dict):
    for who, part in lines["specialists"].items():
        for situation, said in part["lines"].items():
            takes = lines["takes"].get(situation, 1)
            for i, (words, tune) in enumerate(line for line in said for _ in range(takes)):
                yield f"{who}-{situation}-{i + 1}", words, part["voice"], take(TUNES[tune], i % takes)
            if situation not in lines["whispered"]:
                continue
            for i, (words, _) in enumerate(said):
                yield f"{who}-{situation}-low-{i + 1}", words, part["voice"], TUNES["whisper"]
    for voiced, part in lines["wards"].items():
        for situation, said in part["lines"].items():
            for i, (words, tune) in enumerate(said):
                yield f"ward-{voiced}-{situation}-{i + 1}", words, part["voice"], TUNES[tune]
    for number, voice in enumerate(lines["guards"]["voices"]):
        for situation, said in lines["guards"]["lines"].items():
            for i, (words, tune) in enumerate(said):
                yield f"guard{number + 1}-{situation}-{i + 1}", words, voice, TUNES[tune]


def write_voices() -> None:
    wanted = [line for line in script(json.loads(LINES.read_text())) if WANTED in f"voices/{line[0]}"]
    if not wanted:
        return
    from speech import RATE, Speaker

    speaker = Speaker()
    for _, words, voice, _ in wanted:
        speaker.check(words, voice[0])
    for name, words, voice, tune in wanted:
        write(OUT / "voices" / f"{name}.mp3", tidy(speaker.say(words, voice, tune), RATE), RATE, "48k")
        print(name, words)


write_effects()
write_recordings()
write_voices()
