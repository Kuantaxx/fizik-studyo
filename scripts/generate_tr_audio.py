#!/usr/bin/env python3
"""Generate updated Turkish MP3s. Run with --ekin for the homepage, or --voice tr-TR-AhmetNeural for the second lesson voice."""
from array import array
import argparse
import math
import asyncio
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import edge_tts


# Shorten the long synthetic gaps while keeping pauses between questions.
def guide_filter(pause='0.42'):
    return (f'silenceremove=stop_periods=-1:stop_duration={pause}:stop_threshold=-50dB:'
            'stop_silence=0.04:detection=rms:window=0.035')


# Shape only FİZ's reply.
FIZ_FILTER = ('asetrate=28800,aresample=24000,atempo=0.90,'
              'highpass=f=165,lowpass=f=7100,tremolo=f=68:d=0.85,'
              'aecho=0.85:0.88:12|23:0.32|0.18,volume=2.8dB')


def ffmpeg_path():
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    return ffmpeg


def finish_guide(data):
    return subprocess.check_output([
        ffmpeg_path(), '-loglevel', 'error', '-i', 'pipe:0', '-af', guide_filter(),
        '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', 'pipe:1'
    ], input=data)


async def speech_bytes(text, voice, rate, pitch):
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    data = b''.join([part['data'] async for part in comm.stream() if part['type'] == 'audio'])
    if len(data) < max(6000, len(text) * 145) or data[:2] != b'\xff\xf3':
        raise ValueError(f'invalid or short MP3 ({len(data)} bytes)')
    return data


def guide_motion(data, starts):
    # Sample the encoded track once at build time. Playback needs no microphone,
    # AudioContext or network access, even when opened directly from disk.
    samples = array('h', subprocess.check_output([
        ffmpeg_path(), '-v', 'error', '-i', 'pipe:0', '-ar', '8000',
        '-ac', '1', '-f', 's16le', 'pipe:1'
    ], input=data))
    step_ms = 40
    size = 8 * step_ms
    frames = (samples[i:i + size] for i in range(0, len(samples), size))
    levels = [math.sqrt(sum(x*x for x in frame) / len(frame)) for frame in frames]
    peak = max(1, sorted(levels)[int(len(levels) * 0.96)])
    # A noise gate closes the mouth between phrases. One hex digit per frame.
    envelope = ''.join(format(round(15 * min(1, max(0, level/peak - .035)**.65)), 'x')
                       for level in levels)
    return dict(step=step_ms, starts=starts, levels=envelope)


async def dialogue_audio(item):
    # Concatenate decoded mono samples to keep a single seekable, offline track.
    ffmpeg = ffmpeg_path()
    pcm = []
    for line in item['dialogue']:
        raw = await speech_bytes(line['text'], line['voice'], line['rate'], line['pitch'])
        pcm.append(subprocess.check_output([
            ffmpeg, '-v', 'error', '-i', 'pipe:0', '-af', line['filter'],
            '-ar', '24000', '-ac', '1', '-f', 's16le', 'pipe:1'
        ], input=raw))
    starts = [0]
    for segment in pcm[:-1]:
        starts.append(starts[-1] + round(len(segment) / 48))
    data = subprocess.check_output([
        ffmpeg, '-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1',
        '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', 'pipe:1'
    ], input=b''.join(pcm))
    item['motion'] = guide_motion(data, starts)
    return data


async def synth_one(sem, item, out_dir, recorded, force):
    path = out_dir / item['file']
    previous = recorded.get(item['file'], {})
    if not force and path.exists() and all(previous.get(k) == v for k, v in item.items()):
        if previous.get('sha256') == hashlib.sha256(path.read_bytes()).hexdigest():
            if 'filter' in item and 'motion' not in previous and not item.get('dialogue'):
                previous['motion'] = guide_motion(path.read_bytes(), [0])
                return 'ok', previous
            if 'filter' not in item or 'motion' in previous:
                return 'skip', previous
    temp = path.with_suffix('.mp3.part')
    async with sem:
        for attempt in range(5):
            try:
                if item.get('dialogue'):
                    data = await dialogue_audio(item)
                else:
                    data = await speech_bytes(item['text'], item['voice'], item['rate'], item['pitch'])
                    if 'filter' in item:
                        data = finish_guide(data)
                        item['motion'] = guide_motion(data, [0])
                temp.write_bytes(data)
                item['sha256'] = hashlib.sha256(data).hexdigest()
                temp.replace(path)
                return 'ok', item
            except Exception as exc:
                temp.unlink(missing_ok=True)
                if attempt == 4:
                    return 'err', f"{item['code']}: {exc}"
                await asyncio.sleep(2 ** attempt)


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--voice', default='tr-TR-EmelNeural', choices=['tr-TR-EmelNeural', 'tr-TR-AhmetNeural'])
    parser.add_argument('--ekin', action='store_true')
    parser.add_argument('--out-dir')
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--concurrency', type=int, default=4)
    args = parser.parse_args()
    female = args.voice == 'tr-TR-EmelNeural'
    if args.ekin and not female:
        parser.error('Ekin uses Emel')
    command = ['node', 'scripts/narration_manifest.mjs']
    if args.ekin:
        command.append('--ekin')
    items = json.loads(subprocess.check_output(command))
    folder = 'ekin' if args.ekin else ('tr' if female else 'tr-ahmet')
    out_dir = Path(args.out_dir or 'assets/audio/' + folder)
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = out_dir / 'manifest.json'
    recorded = {}
    if manifest.exists():
        recorded = {item['file']: item for item in json.loads(manifest.read_text(encoding='utf-8'))}
    sem = asyncio.Semaphore(max(1, args.concurrency))
    for item in items:
        item.update(voice=args.voice, rate='+2%' if args.ekin else '+0%', pitch='+3Hz' if args.ekin else '+0Hz')
        if args.ekin:
            if item.get('dialogue'):
                item.update(voice='en-US-AvaMultilingualNeural', rate='+4%', pitch='+0Hz')
            item['filter'] = guide_filter()
            for line in item.get('dialogue', []):
                if line['speaker'] == 'FİZ':
                    line.update(voice='tr-TR-AhmetNeural', rate='+3%', pitch='+20Hz',
                                filter=guide_filter('0.28') + ',' + FIZ_FILTER)
                else:
                    line.update(voice=item['voice'], rate=item['rate'], pitch=item['pitch'],
                                filter=guide_filter('0.29') + ',volume=1.6dB')
    tasks = [synth_one(sem, item, out_dir, recorded, args.force) for item in items]
    counts = dict(ok=0, skip=0, err=0)
    for done, task in enumerate(asyncio.as_completed(tasks), start=1):
        status, result = await task
        counts[status] += 1
        if status == 'ok':
            recorded[result['file']] = result
            # Save a resumable manifest without marking unfinished recordings current.
            temp = manifest.with_suffix('.json.part')
            entries = [recorded[i['file']] for i in items if i['file'] in recorded]
            temp.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            temp.replace(manifest)
        elif status == 'err':
            print(result, file=sys.stderr, flush=True)
        if done % 10 == 0 or done == len(items):
            print(f'[{folder} {done}/{len(items)}] {counts}', flush=True)
    if counts['err']:
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(main())
