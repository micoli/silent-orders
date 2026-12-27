from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Tune:
    # Semitones added along the sentence, as (share of its length, semitones).
    curve: tuple[tuple[float, float], ...]
    # How much the natural ups and downs of the voice are widened.
    liveliness: float = 1.2
    speed: float = 1.0
    energy: float = 0.0
    # Semitones and stretch given to the words between asterisks.
    stress: float = 2.0
    stretch: float = 1.15
    # Saturation, for a voice being forced.
    drive: float = 1.0
    voiced: bool = True

    @property
    def rises(self) -> bool:
        return self.curve[-1][1] > self.curve[0][1]


TUNES = {
    "ready": Tune(((0, 0), (0.5, 0), (1, 5)), 1.3, 1.05),
    "firm": Tune(((0, 1), (0.6, 0), (1, -4)), 1.1, 1.05, stress=1.5),
    "eager": Tune(((0, 0), (0.45, 3), (1, -2)), 1.6, 1.12, 0.3, 3.5),
    "playful": Tune(((0, 2), (0.35, -1), (0.75, 4), (1, 0)), 1.7, 1.0, 0.1, 3.5, 1.3),
    "doubtful": Tune(((0, 0), (0.4, 2), (0.7, -3), (1, 0)), 1.3, 0.92, stress=2.5, stretch=1.35),
    "flat": Tune(((0, 1), (1, -5)), 0.9, 1.0, 0.1, 1),
    "hurt": Tune(((0, 7), (0.3, 5), (1, 1)), 1.5, 1.2, 0.6, 3, drive=2.0),
    "fading": Tune(((0, 0), (0.5, -1), (1, -5)), 0.8, 0.82, -0.3, 1, 1.3),
    "whisper": Tune(((0, 0), (1, 0)), 1.0, 0.95, -0.2, 0, 1.15, voiced=False),
    "chatter": Tune(((0, 0), (0.3, 2), (0.6, -1), (1, -2)), 1.5, 1.05),
    "puzzled": Tune(((0, -1), (0.5, 0), (1, 8)), 1.4, 0.95),
    "shout": Tune(((0, 7), (0.6, 8), (1, 4)), 1.4, 1.12, 0.8, drive=3.5),
    "wounded": Tune(((0, 4), (0.25, 2), (1, -6)), 1.3, 0.8, 0.1, stress=3, stretch=1.4, drive=1.5),
    "mutter": Tune(((0, -2), (0.5, -3), (1, -5)), 0.7, 0.95, -0.4),
    "relieved": Tune(((0, 3), (0.4, 1), (1, -5)), 1.3, 0.88, -0.1),
}


# Another way to say the same sentence.
def take(tune: Tune, number: int) -> Tune:
    if number == 0:
        return tune
    return replace(
        tune,
        curve=tuple((at, semitones * 1.5 - 1) for at, semitones in tune.curve),
        liveliness=tune.liveliness * 0.85,
        speed=tune.speed * 0.93,
        stress=tune.stress * 0.6,
    )
