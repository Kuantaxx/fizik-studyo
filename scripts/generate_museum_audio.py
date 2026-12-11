#!/usr/bin/env python3
"""
TYMM Fizik Stüdyo — 3B Bilim Tarihi Müzesi 50 Bilim İnsanı Doğal Türkçe Nöral Sesli Rehber Üretici
Microsoft Edge Neural (tr-TR-EmelNeural & tr-TR-AhmetNeural) MP3 dosyaları üretir.
"""
import argparse
import asyncio
import json
import os
import sys
import edge_tts


async def synth_one(sem, item, voice, out_dir, force):
    out_path = os.path.join(out_dir, f"{item['id']}.mp3")
    if not force and os.path.exists(out_path) and os.path.getsize(out_path) > 1024:
        return ('skip', item['id'])
    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(item['text'], voice, rate='+0%')
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 512:
                    return ('ok', item['id'])
            except Exception as exc:
                if attempt == 3:
                    return ('err', f"{item['id']}: {exc}")
                await asyncio.sleep(0.9 * (attempt + 1))
    return ('err', item['id'])


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--manifest', required=True)
    parser.add_argument('--voice', default='tr-TR-EmelNeural')
    parser.add_argument('--out-dir', required=True)
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--concurrency', type=int, default=5)
    args = parser.parse_args()

    with open(args.manifest, 'r', encoding='utf-8') as f:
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
        if done % 10 == 0 or done == len(items):
            print(f'[{done}/{len(items)}] ok={ok} skip={skip} err={err} ({args.voice})', flush=True)

    if errors:
        print('Errors:', errors[:10], file=sys.stderr)
        sys.exit(1)
    print(f'DONE: {ok} generated, {skip} skipped, voice={args.voice}', flush=True)


if __name__ == '__main__':
    asyncio.run(main())
