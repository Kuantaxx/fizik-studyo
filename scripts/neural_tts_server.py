#!/usr/bin/env python3
"""
TYMM Fizik Stüdyo — Yerel Ücretsiz Nöral Türkçe TTS Köprüsü (edge-tts)
Canlı ölçümler ve dinamik metinler için stüdyo kalitesinde tr-TR-EmelNeural / tr-TR-AhmetNeural üretir.
Başlatma: python3 scripts/neural_tts_server.py
"""
import asyncio
import hashlib
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
import edge_tts

ALLOWED_VOICES = {'tr-TR-EmelNeural', 'tr-TR-AhmetNeural'}
ALLOWED_ORIGIN_RE = re.compile(r'^http://(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$')
CACHE = {}
TTS_RATE = {}
STATE_LOCK = threading.Lock()
MAX_CACHE = 256
TTS_RATE_LIMIT = 90
TTS_RATE_WINDOW = 60.0
TTS_TIMEOUT_SEC = 15.0
TTS_MAX_BYTES = 2 * 1024 * 1024


async def synthesize_bytes(text: str, voice: str) -> bytes:
    comm = edge_tts.Communicate(text, voice)
    chunks = []
    total = 0
    async for msg in comm.stream():
        if msg['type'] == 'audio':
            data = msg['data']
            total += len(data)
            if total > TTS_MAX_BYTES:
                raise ValueError('Audio size limit exceeded')
            chunks.append(data)
    return b''.join(chunks)


async def synthesize_bytes_bounded(text: str, voice: str) -> bytes:
    return await asyncio.wait_for(synthesize_bytes(text, voice), timeout=TTS_TIMEOUT_SEC)


class NeuralTTSHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        origin = (self.headers.get('Origin') or '').strip()
        if origin and ALLOWED_ORIGIN_RE.match(origin):
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def _tts_allowed(self) -> bool:
        now = time.monotonic()
        client = self.client_address[0]
        with STATE_LOCK:
            stale = [
                ip for ip, ts_list in TTS_RATE.items()
                if not ts_list or (now - ts_list[-1]) >= TTS_RATE_WINDOW
            ]
            for ip in stale:
                TTS_RATE.pop(ip, None)
            stamps = [stamp for stamp in TTS_RATE.get(client, []) if now - stamp < TTS_RATE_WINDOW]
            if len(stamps) >= TTS_RATE_LIMIT:
                TTS_RATE[client] = stamps
                return False
            stamps.append(now)
            TTS_RATE[client] = stamps
            return True

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == '/health':
            self.send_response(200)
            self._send_cors()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"ok":true,"voices":["tr-TR-EmelNeural","tr-TR-AhmetNeural"]}')
            return

        if parsed.path != '/tts':
            self.send_response(404)
            self._send_cors()
            self.end_headers()
            return

        qs = parse_qs(parsed.query)
        text = (qs.get('text', [''])[0] or '').strip()[:2400]
        voice = qs.get('voice', ['tr-TR-EmelNeural'])[0]
        if voice not in ALLOWED_VOICES:
            voice = 'tr-TR-EmelNeural'
        if not text:
            self.send_response(400)
            self._send_cors()
            self.end_headers()
            return

        key = hashlib.sha1(f'{voice}|{text}'.encode('utf-8')).hexdigest()
        with STATE_LOCK:
            audio = CACHE.get(key)
        if audio is None:
            if not self._tts_allowed():
                self.send_response(429)
                self._send_cors()
                self.end_headers()
                self.wfile.write(b'Too Many Requests')
                return
            try:
                audio = asyncio.run(synthesize_bytes_bounded(text, voice))
            except Exception:
                self.send_response(502)
                self._send_cors()
                self.send_header('Content-Type', 'text/plain; charset=utf-8')
                self.end_headers()
                self.wfile.write(b'TTS service error')
                return
            with STATE_LOCK:
                if len(CACHE) >= MAX_CACHE:
                    CACHE.pop(next(iter(CACHE)))
                CACHE[key] = audio

        total = len(audio)
        range_hdr = self.headers.get('Range')
        if range_hdr and range_hdr.startswith('bytes='):
            if total <= 0:
                self.send_response(416)
                self._send_cors()
                self.send_header('Content-Range', 'bytes */0')
                self.end_headers()
                return
            spec = range_hdr[6:].split(',')[0].strip()
            if '-' not in spec:
                self.send_response(416)
                self._send_cors()
                self.send_header('Content-Range', f'bytes */{total}')
                self.end_headers()
                return
            start_s, _, end_s = spec.partition('-')
            try:
                if not start_s and not end_s:
                    raise ValueError('empty range')
                if not start_s:
                    suffix = int(end_s)
                    if suffix <= 0:
                        raise ValueError('invalid suffix')
                    start = max(0, total - suffix)
                    end = total - 1
                else:
                    start = int(start_s)
                    end = int(end_s) if end_s else total - 1
                if start < 0 or end < 0 or start >= total or start > end:
                    raise ValueError('out of bounds')
                end = min(end, total - 1)
            except ValueError:
                self.send_response(416)
                self._send_cors()
                self.send_header('Content-Range', f'bytes */{total}')
                self.end_headers()
                return
            part = audio[start:end + 1]
            self.send_response(206)
            self._send_cors()
            self.send_header('Content-Type', 'audio/mpeg')
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Range', f'bytes {start}-{end}/{total}')
            self.send_header('Content-Length', str(len(part)))
            self.send_header('Cache-Control', 'public, max-age=3600')
            self.end_headers()
            self.wfile.write(part)
            return

        self.send_response(200)
        self._send_cors()
        self.send_header('Content-Type', 'audio/mpeg')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(total))
        self.send_header('Cache-Control', 'public, max-age=3600')
        self.end_headers()
        self.wfile.write(audio)

    def log_message(self, fmt, *args):
        pass


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 8787), NeuralTTSHandler)
    print('TYMM Nöral Türkçe TTS Köprüsü dinliyor: http://127.0.0.1:8787 (EmelNeural / AhmetNeural)', flush=True)
    server.serve_forever()
