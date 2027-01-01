"""The sounds cut from recordings, all under CC0."""

import subprocess
from dataclasses import dataclass

import numpy as np

RATE = 32000
FOLDER = "/recordings"
SNOW = "corsica_s-walking_in_snow/Corsica_S-Walking_in_Snow/Corsica_S-Walking_on_snow_covered_gravel"
FANTOZZI = "Fantozzi-footsteps/Fantozzi-footsteps/flac/Fantozzi"
DIFFERENT = "%5Bkdd%5DDifferentSteps_0"


@dataclass(frozen=True)
class Cut:
    file: str
    start: float = 0
    end: float | None = None
    # How long it takes to come and to go, in seconds.
    rise: float = 0
    fall: float = 0.03
    # Below this pitch there is only wind.
    lowest: int = 60


RECORDINGS: dict[str, tuple[Cut, ...]] = {
    "step-grass": (Cut(f"{DIFFERENT}/leaves01.ogg"), Cut(f"{DIFFERENT}/leaves02.ogg")),
    "step-dirt": (Cut(f"{DIFFERENT}/mud02.ogg"), Cut(f"{DIFFERENT}/gravel.ogg", end=0.4, fall=0.15)),
    "step-sand": tuple(Cut(f"{FANTOZZI}-Sand{foot}.flac") for foot in ("L1", "R1", "L2")),
    "step-hard": tuple(Cut(f"{FANTOZZI}-Stone{foot}.flac") for foot in ("L1", "R1", "L2")),
    "step-wood": tuple(Cut(f"{DIFFERENT}/wood0{number}.ogg") for number in (1, 2, 3)),
    "step-snow": tuple(Cut(f"{SNOW}_0{number}.flac", end=0.5, fall=0.15) for number in (2, 3, 5)),
    "bird": (Cut("3474.mp3", 0.5, 2.8, 0.05, 0.3, 500), Cut("3483.mp3", 0.4, 2.2, 0.05, 0.3, 500)),
    "owl": (Cut("1763.mp3", 0, 7, 0.05, 0.4, 200), Cut("1764.mp3", 0, 6.9, 0.05, 0.4, 200)),
    "cow": (Cut("2382.mp3", 0.5, None, 0.2, 0.15, 70), Cut("2383.mp3", 0.6, None, 0.2, 0.15, 70)),
    "sheep": (Cut("2343.mp3", lowest=120), Cut("2344.mp3", lowest=120)),
    "bark": (Cut("2954.mp3", 0.4, 0.72, 0.005, 0.05, 150), Cut("2954.mp3", 2.46, 3.12, 0.005, 0.05, 150)),
    "car": (Cut("2987.mp3", 2.5, 12.5, 2.5, 3.5), Cut("2996.mp3", 2.5, 12, 2.5, 3.5)),
}


def read(cut: Cut) -> np.ndarray:
    told = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", f"{FOLDER}/{cut.file}", "-af", f"highpass=f={cut.lowest}", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    audio = np.frombuffer(told, "<f4").astype(float)
    audio = audio[int(cut.start * RATE) : None if cut.end is None else int(cut.end * RATE)]
    t = np.arange(len(audio)) / RATE
    came = np.minimum(1, t / cut.rise) if cut.rise else 1
    return audio * came * np.minimum(1, (len(audio) / RATE - t) / cut.fall)
