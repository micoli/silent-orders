"""The sounds made from noise and sines. A recording can take the place of any of them."""

import zlib
from collections.abc import Callable

import numpy as np

RATE = 32000
rng = np.random.default_rng(0)


# So that a sound stays the same when others are added or removed.
def seed(name: str) -> None:
    global rng
    rng = np.random.default_rng(zlib.crc32(name.encode()))


def clock(seconds: float) -> np.ndarray:
    return np.arange(int(seconds * RATE)) / RATE


def noise(seconds: float, low: float, high: float) -> np.ndarray:
    size = int(seconds * RATE)
    spectrum = np.fft.rfft(rng.standard_normal(size))
    pitch = np.fft.rfftfreq(size, 1 / RATE)
    spectrum *= 1 / (1 + (low / np.maximum(pitch, 1)) ** 4) / (1 + (pitch / high) ** 4)
    out = np.fft.irfft(spectrum, size)
    return out / np.abs(out).max()


def sweep(pitch: np.ndarray, harmonics: tuple[float, ...] = (1,)) -> np.ndarray:
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    return sum(level * np.sin((i + 1) * phase) for i, level in enumerate(harmonics))


def decay(seconds: float, fall: float, rise: float = 0.002) -> np.ndarray:
    t = clock(seconds)
    return np.minimum(1, t / rise) * np.exp(-t / fall)


def bell(seconds: float, power: float = 1) -> np.ndarray:
    return np.sin(np.pi * clock(seconds) / seconds) ** power


def mix(*parts: tuple[float, np.ndarray]) -> np.ndarray:
    size = max(int(at * RATE) + len(part) for at, part in parts)
    out = np.zeros(size)
    for at, part in parts:
        start = int(at * RATE)
        out[start : start + len(part)] += part
    return out


def vary(low: float, high: float) -> float:
    return float(rng.uniform(low, high))


# Resonances of a throat, laid over a buzzing source.
def throat(source: np.ndarray, formants: list[tuple[float, float, float]]) -> np.ndarray:
    spectrum = np.fft.rfft(source)
    pitch = np.fft.rfftfreq(len(source), 1 / RATE)
    gain = sum(level / (1 + ((pitch - centre) / width) ** 2) for centre, width, level in formants)
    return np.fft.irfft(spectrum * gain, len(source))


def thud(pitch: float, fall: float) -> np.ndarray:
    t = clock(fall * 6)
    return sweep(pitch * (1 + 1.5 * np.exp(-t / 0.012))) * decay(fall * 6, fall)


def ping(pitch: float, fall: float, partials: tuple[float, ...] = (1, 2.76, 5.4)) -> np.ndarray:
    t = clock(fall * 6)
    return sum(np.sin(2 * np.pi * pitch * p * t) * np.exp(-t * (1 + i) / fall) / (i + 1) for i, p in enumerate(partials))


def grains(seconds: float, count: int, low: float, high: float, fall: float) -> np.ndarray:
    return mix(*[(vary(0, seconds), noise(fall * 6, low, high) * decay(fall * 6, fall) * vary(0.3, 1)) for _ in range(count)])


def metal_step() -> np.ndarray:
    heel, scuff = thud(75 * vary(0.85, 1.15), 0.03), noise(0.16, 300, 2500) * decay(0.16, 0.03, 0.006)
    return mix((0, heel * 0.7), (0, scuff * 0.6), (0.004, ping(vary(260, 330), 0.09) * 0.25))


def crawl(low: float, high: float) -> Callable[[], np.ndarray]:
    def make() -> np.ndarray:
        drag = noise(0.45, low, high) * bell(0.45, 1.5) * (0.7 + 0.3 * noise(0.45, 4, 18))
        return mix((0, drag), (vary(0.05, 0.2), noise(0.25, low * 1.6, high * 1.4) * bell(0.25) * 0.4))

    return make


def knife() -> np.ndarray:
    return mix((0, noise(0.18, 2500, 9000) * bell(0.18, 2) * 0.6), (0.13, noise(0.16, 200, 1800) * decay(0.16, 0.035)), (0.13, thud(90, 0.04) * 0.6))


def stun() -> np.ndarray:
    return mix((0, noise(0.12, 500, 3000) * bell(0.12, 2) * 0.3), (0.09, thud(110, 0.05)), (0.09, noise(0.08, 300, 2500) * decay(0.08, 0.012)))


def fall() -> np.ndarray:
    return mix((0, thud(65, 0.07)), (0, noise(0.3, 100, 900) * decay(0.3, 0.06)), (0.16, thud(80, 0.05) * 0.5), (0.18, noise(0.3, 200, 1500) * decay(0.3, 0.07) * 0.4))


def cloth(seconds: float) -> Callable[[], np.ndarray]:
    return lambda: noise(seconds, 500, 5000) * bell(seconds, 1.5) * (0.5 + 0.5 * noise(seconds, 3, 14))


def drop() -> np.ndarray:
    return mix((0, cloth(0.25)() * 0.4), (0.15, fall()))


def snip() -> np.ndarray:
    return mix((0, ping(vary(1700, 2100), 0.05) * 0.5), (0, noise(0.04, 2000, 9000) * decay(0.04, 0.006)), (0.05, ping(vary(2500, 3000), 0.12) * 0.25))


def trap_set() -> np.ndarray:
    ratchet = [(0.07 * i, noise(0.03, 1200, 6000) * decay(0.03, 0.004) * 0.7) for i in range(5)]
    return mix(*ratchet, (0.42, ping(900, 0.05) * 0.6))


def trap_snap() -> np.ndarray:
    return mix((0, noise(0.08, 800, 9000) * decay(0.08, 0.008)), (0, ping(700, 0.12)), (0.01, thud(100, 0.05)))


def throw() -> np.ndarray:
    return noise(0.3, 400, 1800) * bell(0.3, 2)


def stone() -> np.ndarray:
    bounces = ((0, 1), (0.14, 0.5), (0.23, 0.25), (0.29, 0.12))
    return mix(*[(at, ping(vary(1300, 1700), 0.02) * level) for at, level in bounces])


def heal() -> np.ndarray:
    return mix((0, noise(0.35, 1500, 7000) * bell(0.35, 0.7) * (0.5 + 0.5 * noise(0.35, 20, 60))), (0.45, cloth(0.35)() * 0.6))


def take_item() -> np.ndarray:
    return mix((0, cloth(0.18)() * 0.8), (0.14, ping(1100, 0.03) * 0.4))


def charge_set() -> np.ndarray:
    return mix((0, thud(130, 0.03)), (0.18, noise(0.04, 1200, 6000) * decay(0.04, 0.005)), (0.35, ping(1900, 0.06, (1,)) * 0.5), (0.5, ping(1900, 0.06, (1,)) * 0.5))


def beep() -> np.ndarray:
    return np.sin(2 * np.pi * 1900 * clock(0.07)) * bell(0.07, 0.4)


def gunshot(low: float, high: float, body: float, tail: float) -> Callable[[], np.ndarray]:
    def make() -> np.ndarray:
        crack = noise(0.12, 600, 11000) * decay(0.12, 0.012, 0.0004)
        blast = noise(tail * 5, low, high) * decay(tail * 5, tail, 0.001)
        return np.tanh(2.5 * mix((0, crack), (0, blast * 0.7), (0, thud(body, 0.05))))

    return make


def explosion() -> np.ndarray:
    rumble = noise(2.2, 25, 260) * decay(2.2, 0.5, 0.004)
    debris = grains(1.4, 40, 700, 5000, 0.008) * 0.25
    return np.tanh(3 * mix((0, noise(0.3, 100, 7000) * decay(0.3, 0.05, 0.001)), (0, rumble), (0, thud(42, 0.2)), (0.25, debris)))


def swim() -> np.ndarray:
    return mix((0, noise(0.6, 250, 1600) * bell(0.6, 2)), (0.2, grains(0.35, 12, 600, 2600, 0.012) * 0.35))


def splash() -> np.ndarray:
    return mix((0, noise(0.5, 200, 5000) * decay(0.5, 0.09, 0.01)), (0, thud(70, 0.06) * 0.6), (0.12, grains(0.9, 45, 500, 3200, 0.014) * 0.5))


def unlock() -> np.ndarray:
    return mix((0, noise(0.03, 1500, 7000) * decay(0.03, 0.004)), (0.1, ping(1300, 0.03) * 0.5), (0.22, thud(150, 0.025)), (0.22, noise(0.05, 900, 5000) * decay(0.05, 0.007)))


def hit() -> np.ndarray:
    return mix((0, thud(95, 0.04)), (0, noise(0.12, 400, 3000) * decay(0.12, 0.02)))


# Fades at both ends, to be played over itself without a gap.
def generator() -> np.ndarray:
    t = clock(4)
    chug = 0.75 + 0.25 * np.sign(np.sin(2 * np.pi * 12 * t)) * np.exp(-((t * 12) % 1) * 3)
    hum = sweep(np.full(len(t), 50.0), (1, 0.7, 0.4, 0.35, 0.2, 0.15)) * 0.4 + noise(4, 80, 900) * 0.6
    return hum * chug * np.minimum(1, np.minimum(t, 4 - t) / 0.5)


def radio() -> np.ndarray:
    seconds = vary(1.6, 2.4)
    t = clock(seconds)
    syllables = np.clip(noise(seconds, 2, 7) * 2, 0, 1)
    buzz = sweep(130 + 25 * noise(seconds, 1, 4), tuple(1 / (i + 1) for i in range(20)))
    speech = throat(buzz * syllables, [(600, 120, 1), (1500, 200, 0.7), (2500, 250, 0.4)])
    speech /= np.abs(speech).max()
    static = noise(seconds, 900, 3500) * 0.18
    return (np.tanh(speech * 2) * 0.7 + static) * np.minimum(1, np.minimum(t, seconds - t) / 0.03)


def chime(notes: list[tuple[float, float]], fall: float) -> Callable[[], np.ndarray]:
    return lambda: mix(*[(at, ping(pitch, fall, (1, 2, 3)) * 0.6) for at, pitch in notes])


def railgun() -> np.ndarray:
    charge = sweep(200 + 2600 * (clock(0.18) / 0.18) ** 2, (1, 0.3)) * bell(0.18, 0.5) * 0.25
    crack = noise(0.1, 1500, 11000) * decay(0.1, 0.01, 0.0003)
    ring = ping(2300, 0.09, (1, 1.51, 2.27)) * 0.35
    return np.tanh(2 * mix((0, charge), (0.18, crack), (0.18, thud(60, 0.08)), (0.18, ring)))


def pulse() -> np.ndarray:
    seconds = 0.9
    fall = 900 * np.exp(-clock(seconds) / 0.18) + 40
    return mix((0, sweep(fall, (1, 0.4)) * decay(seconds, 0.25)), (0, noise(0.5, 2000, 9000) * decay(0.5, 0.07) * (noise(0.5, 30, 90) > 0) * 0.5))


# As long as the airlock takes: a hatch, the pumps, then the other hatch.
def airlock() -> np.ndarray:
    pumps = (noise(2.4, 60, 500) * 0.6 + noise(2.4, 1800, 6000) * 0.25) * bell(2.4, 0.35) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * clock(2.4)))
    hatch = mix((0, thud(85, 0.05)), (0, ping(240, 0.07) * 0.3))
    return mix((0, hatch), (0.25, pumps * 0.7), (2.7, hatch * 0.9))


def airlock_lock() -> np.ndarray:
    bolt = mix((0, noise(0.05, 900, 6000) * decay(0.05, 0.008)), (0, thud(120, 0.03)), (0, ping(520, 0.05) * 0.35))
    return mix((0, bolt), (0.2, bolt * 0.8))


def breach() -> np.ndarray:
    blast = explosion()[: int(0.9 * RATE)] * decay(0.9, 0.35)
    t = clock(2.6)
    rush = noise(2.6, 300, 4500) * np.minimum(1, t / 0.1) * np.exp(-t / 0.9)
    whistle = sweep(1400 * np.exp(-t / 2.5), (1, 0.3)) * np.exp(-t / 0.7) * 0.15
    return mix((0, blast), (0.15, rush * 0.9), (0.15, whistle))


def hologram() -> np.ndarray:
    seconds = 0.9
    pitch = 500 + 900 * (clock(seconds) / seconds)
    shimmer = 0.6 + 0.4 * np.sin(2 * np.pi * 22 * clock(seconds))
    return (sweep(pitch) + 0.5 * sweep(pitch * 1.5)) * shimmer * bell(seconds, 0.8)


def refill() -> np.ndarray:
    hiss = noise(0.8, 2500, 8000) * bell(0.8, 0.5) * 0.5
    click = noise(0.03, 1500, 7000) * decay(0.03, 0.004)
    return mix((0, click), (0.03, hiss), (0.84, click * 0.7))


def air_low() -> np.ndarray:
    def tone(pitch: float) -> np.ndarray:
        return (np.sin(2 * np.pi * pitch * clock(0.14)) + 0.3 * np.sin(2 * np.pi * pitch * 3 * clock(0.14))) * bell(0.14, 0.25)

    return mix((0, tone(1050)), (0.17, tone(700)), (0.42, tone(1050)), (0.59, tone(700)))


def radio_call() -> np.ndarray:
    def squelch() -> np.ndarray:
        return noise(0.07, 800, 4000) * bell(0.07, 0.3) * 0.6

    seconds = 0.6
    buzz = sweep(150 + 40 * noise(seconds, 2, 6), tuple(1 / (i + 1) for i in range(20)))
    speech = throat(buzz * np.clip(noise(seconds, 4, 9) * 2, 0, 1), [(700, 120, 1), (1700, 200, 0.6)])
    speech = np.tanh(2 * speech / np.abs(speech).max())
    return mix((0, squelch()), (0.08, speech * 0.6 + noise(seconds, 900, 3500) * 0.2), (0.7, squelch()))


def hack() -> np.ndarray:
    chirps = [(0.07 * i, sweep(np.full(int(0.045 * RATE), vary(900, 2600)), (1, 0, 0.3)) * bell(0.045, 0.3)) for i in range(11)]
    return mix(*chirps)


Maker = Callable[[], np.ndarray]

# What makes each sound, and how many ways there are to make it.
EFFECTS: dict[str, tuple[Maker, ...]] = {
    "step-metal": (metal_step,) * 3,
    "crawl-soft": (crawl(400, 2600),) * 3,
    "crawl-hard": (crawl(900, 5200),) * 3,
    "knife": (knife,),
    "stun": (stun,),
    "fall": (fall,),
    "lift": (cloth(0.45),),
    "drop": (drop,),
    "cloth": (cloth(0.8),),
    "cut": (snip,) * 2,
    "trap-set": (trap_set,),
    "trap-snap": (trap_snap,),
    "throw": (throw,),
    "stone": (stone,),
    "heal": (heal,),
    "take": (take_item,),
    "charge-set": (charge_set,),
    "beep": (beep,),
    "pistol": (gunshot(150, 2200, 120, 0.06),),
    "rifle": (gunshot(90, 1600, 80, 0.13),),
    "explosion": (explosion,),
    "hit": (hit,),
    "swim": (swim,) * 2,
    "splash": (splash,),
    "unlock": (unlock,),
    "generator": (generator,),
    "radio": (radio,) * 2,
    "objective": (chime([(0, 659.3), (0.13, 880)], 0.25),),
    "won": (chime([(0, 523.3), (0.16, 659.3), (0.32, 784), (0.52, 1046.5)], 0.5),),
    "lost": (chime([(0, 392), (0.28, 311.1), (0.56, 261.6)], 0.6),),
    "railgun": (railgun,),
    "pulse": (pulse,),
    "airlock": (airlock,),
    "airlock-lock": (airlock_lock,),
    "breach": (breach,),
    "hologram": (hologram,),
    "refill": (refill,),
    "air-low": (air_low,),
    "radio-call": (radio_call,),
    "hack": (hack,),
}
