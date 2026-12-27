import argparse
import contextlib
import os
import re
import subprocess
import sys
import warnings
from pathlib import Path

os.environ["TOKENIZERS_PARALLELISM"] = "false"
warnings.filterwarnings("ignore", category=UserWarning)
warnings.filterwarnings("ignore", category=FutureWarning)

ROOT_DIR = Path(__file__).resolve().parent
MODELS_DIR = ROOT_DIR / "models"
VOICES_DIR = ROOT_DIR / "voices"

CLONE_MODEL = "Qwen3-TTS-12Hz-0.6B-Base-8bit"
SPEAKER_MODEL = "Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit"

LANGUAGE_ALIASES = {
    "fr": "french",
    "french": "french",
    "francais": "french",
    "français": "french",
    "en": "english",
    "english": "english",
    "anglais": "english",
}

CLONED_VOICES = {
    ("french", "male"): "french_male",
    ("french", "female"): "french_female",
}
BUILTIN_SPEAKERS = {
    ("english", "male"): "Aiden",
    ("english", "female"): "Vivian",
}

TEMPERATURE = 0.7
MAX_CHUNK_CHARS = 400
REFERENCE_SAMPLE_RATE = 24000


def parse_args():
    parser = argparse.ArgumentParser(
        description="Read text from stdin and write MP3 speech to stdout."
    )
    parser.add_argument("lng", type=str.lower, choices=LANGUAGE_ALIASES, metavar="lng",
                        help="language: " + ", ".join(LANGUAGE_ALIASES))
    parser.add_argument("gender", type=str.lower, choices=["male", "female"])
    return parser.parse_args()


@contextlib.contextmanager
def stdout_to_stderr():
    """Keep library output, including native code, out of the MP3 stream."""
    sys.stdout.flush()
    saved_fd = os.dup(1)
    os.dup2(2, 1)
    try:
        yield
    finally:
        sys.stdout.flush()
        os.dup2(saved_fd, 1)
        os.close(saved_fd)


def split_text(text):
    """Group sentences into chunks, since long inputs exceed the model's token limit."""
    chunks = []
    for sentence in re.split(r"(?<=[.!?…])\s+|\n+", text):
        sentence = sentence.strip()
        if not sentence:
            continue
        if chunks and len(chunks[-1]) + len(sentence) < MAX_CHUNK_CHARS:
            chunks[-1] += " " + sentence
            continue
        chunks.append(sentence)
    return chunks


def find_reference_audio(name):
    """Only the MP3 is committed: the WAV the model needs is made from it when missing or older."""
    wav = VOICES_DIR / f"{name}.wav"
    mp3 = VOICES_DIR / f"{name}.mp3"
    if not mp3.exists():
        if wav.exists():
            return wav
        raise FileNotFoundError(f"no reference audio for voice '{name}' in {VOICES_DIR}")
    if wav.exists() and wav.stat().st_mtime >= mp3.stat().st_mtime:
        return wav

    partial = wav.with_name(f"{name}.partial.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", str(REFERENCE_SAMPLE_RATE), "-ac", "1",
                    str(partial)], check=True)
    partial.replace(wav)
    return wav


def resolve_voice(language, gender, instruct=None):
    """Cloned voices follow no instruction: with one, a built-in speaker takes over."""
    if instruct:
        return SPEAKER_MODEL, {"voice": BUILTIN_SPEAKERS[("english", gender)], "instruct": instruct}

    speaker = BUILTIN_SPEAKERS.get((language, gender))
    if speaker:
        return SPEAKER_MODEL, {"voice": speaker}

    name = CLONED_VOICES[(language, gender)]
    transcript = (VOICES_DIR / f"{name}.txt").read_text(encoding="utf-8").strip()
    return CLONE_MODEL, {"ref_audio": str(find_reference_audio(name)), "ref_text": transcript}


def synthesize(text, language, gender, instruct=None):
    import numpy as np
    from mlx_audio.tts.utils import load_model

    model_name, voice_args = resolve_voice(language, gender, instruct)
    model_path = MODELS_DIR / model_name
    if not model_path.exists():
        raise FileNotFoundError(f"model not found: {model_path}")

    model = load_model(model_path)
    segments = [
        np.array(result.audio, dtype=np.float32)
        for chunk in split_text(text)
        for result in model.generate(
            text=chunk, lang_code=language, temperature=TEMPERATURE, **voice_args
        )
    ]
    if not segments:
        raise RuntimeError("the model produced no audio")
    return np.concatenate(segments), model.sample_rate


def encode_mp3(samples, sample_rate):
    command = ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sample_rate), "-ac", "1",
               "-i", "pipe:0", "-c:a", "libmp3lame", "-q:a", "2", "-f", "mp3", "pipe:1"]
    return subprocess.run(
        command, input=samples.astype("<f4").tobytes(), stdout=subprocess.PIPE, check=True
    ).stdout


def main():
    args = parse_args()
    if sys.stdout.isatty():
        sys.exit("Error: refusing to write MP3 to a terminal, redirect stdout to a file.")

    text = sys.stdin.buffer.read().decode("utf-8").strip()
    if not text:
        sys.exit("Error: no text received on stdin.")

    try:
        with stdout_to_stderr():
            samples, sample_rate = synthesize(text, LANGUAGE_ALIASES[args.lng], args.gender)
        mp3 = encode_mp3(samples, sample_rate)
    except Exception as error:
        sys.exit(f"Error: {error}")

    sys.stdout.buffer.write(mp3)


if __name__ == "__main__":
    main()
