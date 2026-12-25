"""Speaks the lines of the game with Kokoro, whose pitch, energy and pace are bent on the way to follow a tune."""

import re

import numpy as np
import torch
from kokoro import KModel
from misaki import en

from tunes import Tune

RATE = 24000
MODEL = "/models/kokoro"
SEMITONE = np.log(2) / 12
STRESSED = re.compile(r"\*(.+?)\*")
SPELLED = re.compile(r"^\[([^\]]+)\]$")
PAUSES = set(" ;:,.!?—…\"()“”")
LANGUAGES = {"a": False, "b": True}


class Speaker:
    def __init__(self) -> None:
        self.model = KModel(config=f"{MODEL}/config.json", model=f"{MODEL}/kokoro-v1_0.pth", repo_id="hexgrad/Kokoro-82M").eval()
        self.readers = {key: en.G2P(trf=False, british=british, fallback=None) for key, british in LANGUAGES.items()}
        self.voices: dict[str, torch.Tensor] = {}

    def check(self, line: str, language: str) -> None:
        unknown = [p for p in self.read(line, language)[0] if p not in self.model.vocab]
        if unknown:
            raise ValueError(f"Kokoro cannot pronounce {unknown} in {line!r}")

    # The phonemes of a line, each with whether it belongs to a stressed word.
    def read(self, line: str, language: str) -> tuple[str, list[bool]]:
        if spelled := SPELLED.match(line):
            return spelled[1], [False] * len(spelled[1])
        phonemes, stressed = "", []
        for i, part in enumerate(STRESSED.split(line)):
            if not part.strip():
                phonemes, stressed = phonemes + part, stressed + [False] * len(part)
                continue
            spoken, _ = self.readers[language](part)
            if "❓" in spoken or "None" in spoken:
                raise ValueError(f"Unknown word in {line!r}: {spoken}")
            before = " " if part[0].isspace() else ""
            after = " " if part[-1].isspace() else ""
            spoken = before + spoken.strip() + after
            phonemes, stressed = phonemes + spoken, stressed + [i % 2 == 1] * len(spoken)
        return phonemes, stressed

    def say(self, line: str, voice: str, tune: Tune) -> np.ndarray:
        phonemes, stressed = self.read(line, voice[0])
        if voice not in self.voices:
            self.voices[voice] = torch.load(f"{MODEL}/voices/{voice}.pt", weights_only=True)
        style = self.voices[voice][len(phonemes) - 1]
        ids = torch.LongTensor([[0, *(self.model.vocab[p] for p in phonemes), 0]])
        spoken = torch.tensor([False, *(p not in PAUSES for p in phonemes), False])
        audio = self.speak(ids, style, torch.tensor([False, *stressed, False]), spoken, tune)
        return finish(audio.numpy(), tune)

    # Follows KModel.forward_with_tokens, which gives no hold on the pitch.
    @torch.no_grad()
    def speak(self, ids: torch.Tensor, style: torch.Tensor, stressed: torch.Tensor, spoken: torch.Tensor, tune: Tune) -> torch.Tensor:
        model, count = self.model, ids.shape[-1]
        lengths = torch.tensor([count])
        mask = torch.zeros(1, count, dtype=torch.bool)
        encoded = model.bert_encoder(model.bert(ids, attention_mask=(~mask).int())).transpose(-1, -2)
        manner = style[:, 128:]
        hidden = model.predictor.text_encoder(encoded, manner, lengths, mask)
        paced, _ = model.predictor.lstm(hidden)
        lasting = torch.sigmoid(model.predictor.duration_proj(paced)).sum(axis=-1).squeeze() / tune.speed
        lasting = torch.where(stressed, lasting * tune.stretch, lasting).round().clamp(min=1).long()
        frames = torch.repeat_interleave(torch.arange(count), lasting)
        alignment = torch.zeros(1, count, len(frames))
        alignment[0, frames, torch.arange(len(frames))] = 1
        pitch, energy = model.predictor.F0Ntrain(hidden.transpose(-1, -2) @ alignment, manner)
        pitch, energy = bend(pitch, energy, stressed[frames], spoken[frames], tune)
        sounds = model.text_encoder(ids, lengths, mask) @ alignment
        return model.decoder(sounds, pitch, energy, style[:, :128]).squeeze()


# Lays the tune over the words. A voice falls by itself at the end of a sentence, which a rising tune first has to undo.
def bend(pitch, energy, stressed, spoken, tune: Tune):
    if not tune.voiced:
        return torch.zeros_like(pitch), energy + tune.energy
    size = pitch.shape[-1]
    scale = size / len(stressed)
    words = np.flatnonzero(spoken.numpy()) * scale
    share = np.clip((np.arange(size) - words[0]) / max(words[-1] - words[0], 1), 0, 1)
    raised = np.interp(share, *zip(*tune.curve))
    accent = np.repeat(stressed.numpy().astype(float), round(scale))[:size] * tune.stress
    smooth = np.hanning(9) / np.hanning(9).sum()
    raised = np.convolve(np.pad(raised + accent, 4, mode="edge"), smooth, mode="valid")
    voiced = pitch > 40
    if not voiced.any():
        return pitch, energy + tune.energy
    log = torch.log(pitch.clamp(min=1))
    heard = voiced.squeeze().numpy() & np.repeat(spoken.numpy(), round(scale))[:size]
    # The end of a sentence trails off, too low to tell the register of the voice.
    middle = log.squeeze()[heard].mean() if heard.any() else log[voiced].mean()
    if tune.rises and heard.sum() > 8:
        slope = np.polyfit(share[heard], log.squeeze().numpy()[heard], 1)[0]
        log = log - torch.tensor(slope * (share - share[heard].mean()), dtype=pitch.dtype)
    bent = torch.exp(middle + (log - middle) * tune.liveliness + torch.tensor(raised * SEMITONE, dtype=pitch.dtype))
    return torch.where(voiced, bent.clamp(60, 520), pitch), energy + tune.energy


def finish(audio: np.ndarray, tune: Tune) -> np.ndarray:
    if tune.drive > 1:
        audio = np.tanh(audio / np.abs(audio).max() * tune.drive)
    return audio
