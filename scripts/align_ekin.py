"""Align the nine home transcripts to their final MP3s. Only needed after re-recording."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

import numpy as np
import torch
from huggingface_hub import hf_hub_download
from transformers import Wav2Vec2ForCTC

MODEL = 'cahya/wav2vec2-base-turkish-cv8'
REVISION = '83453d2e9d1471f1ea5ecbd39ba69f53605d612f'
FOLDER = Path(__file__).resolve().parents[1] / 'assets/audio/ekin'
SAMPLE_RATE = 16000
FRAME = 320  # 20 ms per CTC frame


def align(log_probs, tokens, blank):
    """Find the highest scoring CTC path spelling exactly the spoken transcript."""
    states = np.full(2 * len(tokens) + 1, blank)
    states[1::2] = tokens
    # A blank must separate repeated letters. Otherwise it can be skipped.
    skip = np.zeros(len(states), dtype=bool)
    skip[3::2] = states[3::2] != states[1:-2:2]
    scores = np.full(len(states), -np.inf)
    scores[0] = 0
    back = np.empty((len(log_probs), len(states)), dtype=np.int8)
    for t, frame in enumerate(log_probs):
        moves = np.full((3, len(states)), -np.inf)
        moves[0] = scores
        moves[1, 1:] = scores[:-1]
        moves[2, 2:] = scores[:-2]
        moves[2, ~skip] = -np.inf
        back[t] = moves.argmax(axis=0)
        scores = moves.max(axis=0) + frame[states]
    state = len(states) - 2 + scores[-2:].argmax()
    if not np.isfinite(scores[state]):
        raise ValueError('Transcript does not fit recording')
    path = np.empty(len(back), dtype=int)
    for t in reversed(range(len(back))):
        path[t] = state
        state -= back[t, state]
    return [int(np.mean(np.flatnonzero(path == i))) for i in range(1, len(states), 2)]


def cues_for(track, samples, model, vocab):
    text = track['text'].replace('İ', 'i').replace('I', 'ı').lower().replace("'", '')
    transcript = '|'.join(re.findall('[a-zçğıöşü]+', text))
    normalized = (samples - samples.mean()) / max(samples.std(), 1e-7)
    with torch.inference_mode():
        logits = model(torch.from_numpy(normalized)[None, :]).logits[0]
    centers = align(logits.log_softmax(-1).numpy(), [vocab[c] for c in transcript], model.config.pad_token_id)
    # A dot interpolates between cues. An underscore is an explicit resting pose.
    cues = ['.'] * len(logits)
    starts = track['motion']['starts']
    lines = track.get('dialogue')
    for frame, letter in zip(centers, transcript):
        turn = sum(start <= frame * 20 for start in starts) - 1
        if letter != '|' and (not lines or lines[turn]['speaker'] == 'Ekin'):
            cues[frame] = letter
    # Mark pauses using the recorded signal. Preserve silent stop consonants.
    rms = np.sqrt(np.mean(samples[:len(cues)*FRAME].reshape(-1, FRAME)**2, axis=1))
    quiet = ''.join('_' if level < .003 and cue == '.' else '.' for level, cue in zip(rms, cues))
    for gap in re.finditer('_{5,}', quiet):
        cues[gap.start() + 1] = cues[gap.end() - 2] = '_'
    return ''.join(cues)


def main():
    manifest = FOLDER / 'manifest.json'
    tracks = json.loads(manifest.read_text(encoding='utf-8'))
    pending = [t for t in tracks if not t['motion'].get('cues') or '--force' in sys.argv]
    if not pending:
        return
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    folder = Path(hf_hub_download(MODEL, 'vocab.json', revision=REVISION)).parent
    for name in ('config.json', 'pytorch_model.bin'):
        hf_hub_download(MODEL, name, revision=REVISION)
    vocab = json.loads((folder / 'vocab.json').read_text(encoding='utf-8'))
    model = Wav2Vec2ForCTC.from_pretrained(folder, local_files_only=True, weights_only=True).eval()
    if np.prod(model.config.conv_stride) != FRAME:
        raise ValueError('Unexpected model stride')
    for track in pending:
        path = FOLDER / track['file']
        if hashlib.sha256(path.read_bytes()).hexdigest() != track['sha256']:
            raise ValueError(f'Unexpected recording: {path}')
        samples = np.frombuffer(subprocess.check_output([
            ffmpeg, '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SAMPLE_RATE),
            '-f', 'f32le', '-'
        ]), dtype=np.float32)
        track['motion']['cues'] = cues_for(track, samples, model, vocab)
        print(track['file'], 'aligned', flush=True)
    temp = manifest.with_suffix('.json.part')
    temp.write_text(json.dumps(tracks, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temp.replace(manifest)


if __name__ == '__main__':
    main()
