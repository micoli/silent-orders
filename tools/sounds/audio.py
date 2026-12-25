import subprocess
from pathlib import Path

import numpy as np

SILENCE = 0.012
LOUDNESS = 0.14
PEAK = 0.89


# Cuts the silence around a sound, then brings all of them to the same loudness.
def tidy(audio: np.ndarray, rate: int, loudness: float = LOUDNESS) -> np.ndarray:
    audio = audio - audio.mean()
    audio = audio / max(np.abs(audio).max(), 1e-9)
    heard = np.flatnonzero(np.abs(audio) > SILENCE)
    margin = int(rate * 0.015)
    audio = audio[max(0, heard[0] - margin) : heard[-1] + 2 * margin]
    fade = min(margin, len(audio) // 4)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    block = max(1, rate // 50)
    levels = np.sqrt([np.mean(audio[i : i + block] ** 2) for i in range(0, len(audio), block)])
    level = np.sqrt(np.mean(levels[levels > levels.max() * 0.2] ** 2))
    audio = audio * loudness / level
    # Rounds off the peaks rather than clip them.
    over = np.abs(audio) > PEAK * 0.7
    knee = PEAK * 0.7
    audio[over] = np.sign(audio[over]) * (knee + (PEAK - knee) * np.tanh((np.abs(audio[over]) - knee) / (PEAK - knee)))
    return audio


def write(path: Path, audio: np.ndarray, rate: int, bitrate: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    exact = ["-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact"]
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-b:a", bitrate, *exact, str(path)],
        input=audio.astype("<f4").tobytes(),
        check=True,
    )
