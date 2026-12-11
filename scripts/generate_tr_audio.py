#!/usr/bin/env python3
"""
TYMM Fizik Stüdyo — 126 Deney İçin Stüdyo Kalitesinde Nöral Türkçe MP3 Üretici
Kullanım: python3 scripts/generate_tr_audio.py [--voice tr-TR-EmelNeural]
"""
import argparse
import asyncio
import json
import os
import sys
import edge_tts

MANIFEST_PATH = os.path.join('assets', 'audio', 'tr', 'manifest.json')
OUT_DIR = os.path.join('assets', 'audio', 'tr')


async def synth_one(sem, item, voice, out_dir, force):
    out_path = os.path.join(out_dir, item['file'])
    if not force and os.path.exists(out_path) and os.path.getsize(out_path) > 1024:
        return ('skip', item['code'])
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(item['text'], voice, rate='+0%')
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 512:
                    return ('ok', item['code'])
            except Exception as exc:
                if attempt == 2:
                    return ('err', f"{item['code']}: {exc}")
                await asyncio.sleep(0.8 * (attempt + 1))
    return ('err', item['code'])


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--voice', default='tr-TR-EmelNeural')
    parser.add_argument('--out-dir', default=OUT_DIR)
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--concurrency', type=int, default=6)
    args = parser.parse_args()

    if not os.path.exists(MANIFEST_PATH):
        print(f'Manifest bulunamadı: {MANIFEST_PATH}', file=sys.stderr)
        sys.exit(1)

    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        items = json.load(f)

    os.makedirs(args.out_dir, exist_ok=True)
    sem = asyncio.Semaphore(max(1, args.concurrency))
    tasks = [synth_one(sem, item, args.voice, args.out_dir, args.force) for item in items]

    ok = skip = err = 0
    errors = []
    for coro in asyncio.as_completed(tasks):
        status, info = await coro
        if status == 'ok':
            ok += 1
        elif status == 'skip':
            skip += 1
        else:
            err += 1
            errors.append(info)
        done = ok + skip + err
        if done % 20 == 0 or done == len(items):
            print(f'[{done}/{len(items)}] üretildi={ok} atlandı={skip} hata={err}', flush=True)

    if errors:
        print('Hatalar:', errors[:10], file=sys.stderr)
        sys.exit(1)
    print(f'TAMAMLANDI: {ok} yeni MP3, {skip} mevcut, ses={args.voice}')


if __name__ == '__main__':
    asyncio.run(main())
