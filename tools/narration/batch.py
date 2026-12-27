"""Several texts at once in Qwen3-TTS: the generation loop of mlx_audio, which only takes one, with a batch dimension.

Shorter prompts are padded on the left, and a text that ends leaves the batch.
"""

import functools

import mlx.core as mx
import numpy as np
from mlx_audio.utils import load_audio

TOP_K = 50
REPETITION_PENALTY = 1.05
# In frames of 80 ms: past these, the model rambles on.
FRAMES_PER_TOKEN = 6
MIN_FRAMES = 75
# Else MLX keeps gigabytes of freed memory, and the machine swaps.
mx.set_cache_limit(256 << 20)


class Cache:
    """The keys and values of one layer, for the few steps of a frame."""

    def __init__(self):
        self.keys = self.values = None
        self.offset = 0

    def update_and_fetch(self, keys, values):
        if self.keys is not None:
            keys = mx.concatenate([self.keys, keys], axis=2)
            values = mx.concatenate([self.values, values], axis=2)
        self.keys, self.values = keys, values
        self.offset = keys.shape[2]
        return keys, values


def sample(logits, temperature, always=None):
    """`always` is a token that stays possible outside of the most likely ones."""
    if temperature <= 0:
        return mx.argmax(logits, axis=-1, keepdims=True)
    least = mx.min(mx.topk(logits, TOP_K, axis=-1), axis=-1, keepdims=True)
    kept = logits >= least
    if always is not None:
        kept = kept | (mx.arange(logits.shape[-1]) == always)
    logits = mx.where(kept, logits, -mx.inf)
    return mx.random.categorical(logits / temperature)[:, None]


compiled = {}


def frame_of(model, temperature):
    """Compiled once for each model: the rest of a frame from its first code, as (codes, their embedding)."""
    key = (id(model), temperature)
    if key in compiled:
        return compiled[key]
    talker = model.talker
    predictor = talker.code_predictor
    groups = model.config.talker_config.num_code_groups

    def frame(hidden, first):
        cache = [Cache() for _ in predictor.model.layers]
        codes = [first]
        embedding = talker.get_input_embeddings()(first)
        total = embedding
        step_input = mx.concatenate([hidden, embedding], axis=1)
        for i in range(groups - 1):
            logits, cache, _ = predictor(step_input, cache=cache, generation_step=i)
            code = sample(logits[:, -1, :], temperature)
            step_input = predictor.codec_embedding[i](code)
            total = total + step_input
            codes.append(code)
        return mx.concatenate(codes, axis=1), total

    compiled[key] = mx.compile(frame, inputs=mx.random.state, outputs=mx.random.state)
    return compiled[key]


@functools.cache
def reference(path, sample_rate):
    return load_audio(path, sample_rate=sample_rate)


def prompt_of(model, text, language, voice=None, ref_audio=None, instruct=None, **_):
    audio = reference(ref_audio, model.sample_rate) if ref_audio else None
    return model._prepare_generation_inputs(text, language=language, speaker=voice, ref_audio=audio, instruct=instruct)


def codes_of(model, requests, temperature):
    """The codes of each request, as arrays of [frames, code groups]."""
    config = model.config.talker_config
    eos = config.codec_eos_token_id
    prompts = [prompt_of(model, **request) for request in requests]
    limits = [max(MIN_FRAMES, FRAMES_PER_TOKEN * len(model.tokenizer.encode(request["text"]))) for request in requests]
    pad = prompts[0][2]
    length = max(embeds.shape[1] for embeds, _, _ in prompts)
    padding = mx.array([length - embeds.shape[1] for embeds, _, _ in prompts])
    inputs = mx.concatenate(
        [mx.pad(embeds, [(0, 0), (length - embeds.shape[1], 0), (0, 0)]) for embeds, _, _ in prompts])
    longest = max(text.shape[1] for _, text, _ in prompts)
    texts = mx.concatenate([
        mx.concatenate([text, mx.broadcast_to(pad, (1, longest - text.shape[1], pad.shape[-1]))], axis=1)
        for _, text, _ in prompts])

    vocabulary = mx.arange(config.vocab_size)
    forbidden = (vocabulary >= config.vocab_size - 1024) & (vocabulary != eos)
    seen = mx.zeros((len(requests), config.vocab_size), dtype=mx.bool_)
    rows = list(range(len(requests)))
    codes = [[] for _ in requests]
    cache = model.talker.make_cache()
    next_frame = frame_of(model, temperature)
    step = 0
    while rows:
        offset = cache[0].offset
        positions = mx.maximum(mx.arange(offset, offset + inputs.shape[1])[None] - padding[:, None], 0)
        columns = mx.arange(offset + inputs.shape[1])
        visible = (columns[None] >= padding[:, None])[:, None, None, :]
        if step == 0:
            # A padded row sees itself, for attention over nothing gives NaN.
            visible = (visible & (columns[None] <= columns[:, None])) | (columns[None] == columns[:, None])
        logits, hidden = model.talker(
            inputs, position_ids=mx.broadcast_to(positions[None], (3, *positions.shape)), mask=visible, cache=cache)
        logits = logits[:, -1, :]
        logits = mx.where(forbidden, -mx.inf, logits)
        penalized = mx.where(logits < 0, logits * REPETITION_PENALTY, logits / REPETITION_PENALTY)
        first = sample(mx.where(seen, penalized, logits), temperature, always=eos)
        frame, embedding = next_frame(hidden[:, -1:, :], first)
        text = texts[:, step:step + 1] if step < longest else pad
        inputs = text + embedding
        seen = seen | (vocabulary[None] == first)
        mx.eval(frame, inputs, seen, [(layer.keys, layer.values) for layer in cache])

        frames = np.array(frame)
        step += 1
        kept = []
        for i, row in enumerate(rows):
            if frames[i, 0] == eos:
                continue
            codes[row].append(frames[i])
            if step < limits[row]:
                kept.append(i)
        if len(kept) == len(rows):
            continue
        rows = [rows[i] for i in kept]
        if not rows:
            break
        kept = mx.array(kept)
        inputs, texts, padding, seen = inputs[kept], texts[kept], padding[kept], seen[kept]
        for layer in cache:
            layer.keys, layer.values = layer.keys[kept], layer.values[kept]
    return [np.stack(each) if each else None for each in codes]


def synthesize(model, requests, temperature):
    """The samples of each request, None for one the model had nothing to say about.

    A request holds its text, its language, and either ref_audio or voice, with an optional instruct.
    """
    spoken = []
    for codes in codes_of(model, requests, temperature):
        if codes is None:
            spoken.append(None)
            continue
        audio, lengths = model.speech_tokenizer.decode(mx.array(codes)[None])
        spoken.append(np.array(audio[0][:int(lengths[0])], dtype=np.float32))
        mx.clear_cache()
    return spoken
