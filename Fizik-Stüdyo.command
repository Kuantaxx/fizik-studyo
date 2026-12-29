#!/usr/bin/python3
"""Launch TYMM Sanal Fizik Laboratuarı from Finder or a terminal on macOS."""
import argparse
import asyncio
import hashlib
import ipaddress
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import subprocess
import threading
import time
from urllib.error import URLError
from urllib.parse import parse_qs, urlparse
from urllib.request import urlopen

try:
    import edge_tts
except ImportError:
    edge_tts = None

HOST = '127.0.0.1'
ROOT = Path(__file__).resolve().parent
STATUS_PATH = '/__fizik_studyo_ready'
TTS_PATH = '/api/tts'
TTS_HEALTH_PATH = '/api/tts/health'
TTS_VOICES = {'tr-TR-EmelNeural', 'tr-TR-AhmetNeural'}
TTS_CACHE = {}
TTS_RATE = {}
TTS_LOCK = threading.Lock()
TTS_RATE_LIMIT = 90          # requests per window per client
TTS_RATE_WINDOW = 60.0       # seconds
TTS_TIMEOUT_SEC = 15.0
TTS_MAX_BYTES = 2 * 1024 * 1024
PUBLIC_FILES = {'index.html', 'manifest.webmanifest', 'sw.js', 'favicon.ico', 'robots.txt'}
PUBLIC_DIRS = {'assets', 'css', 'data', 'src', 'vendor'}
IDENTITY = hashlib.sha256(str(ROOT).encode()).hexdigest().encode()


async def _synth_neural_tts(text, voice):
    comm = edge_tts.Communicate(text, voice)
    chunks = []
    total = 0
    async for msg in comm.stream():
        if msg['type'] == 'audio':
            data = msg['data']
            total += len(data)
            if total > TTS_MAX_BYTES:
                raise ValueError('TTS audio size limit exceeded')
            chunks.append(data)
    return b''.join(chunks)


async def _synth_neural_tts_bounded(text, voice):
    return await asyncio.wait_for(_synth_neural_tts(text, voice), timeout=TTS_TIMEOUT_SEC)


# Only curriculum routes use the app shell. Missing files and API paths stay 404.
LESSON_PATH = re.compile(r'/(?:9|10|11|12)-sinif/[a-z0-9-]+(?:/deneyler|/deney/[a-z0-9-]+)?/?')


class StudioServer(ThreadingHTTPServer):
    request_queue_size = 64


class StudioHandler(SimpleHTTPRequestHandler):
    def allowed_path(self):
        raw_path = urlparse(self.path).path or ''
        if raw_path.startswith('//') or '\x00' in raw_path or '..' in raw_path.split('/'):
            return False
        if LESSON_PATH.fullmatch(raw_path):
            return True
        try:
            path = Path(self.translate_path(self.path)).resolve()
        except (ValueError, OSError):
            return False
        if path == ROOT:
            return True
        try:
            parts = path.relative_to(ROOT).parts
        except ValueError:
            return False
        if len(parts) == 1:
            return parts[0] in PUBLIC_FILES
        return parts[0] in PUBLIC_DIRS and all(not part.startswith('.') for part in parts)

    def send_head(self):
        raw_path = urlparse(self.path).path or ''
        if raw_path.startswith('//') or '\x00' in raw_path or '..' in raw_path.split('/'):
            self.send_error(404)
            return None
        if LESSON_PATH.fullmatch(raw_path):
            self.path = raw_path = '/index.html'
        path = raw_path.lower()
        self._no_cache = path in ('', '/') or path.endswith(('.html', '.js', '.mjs', '.css', '.json', '.webmanifest'))
        return super().send_head()

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Permissions-Policy', 'camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), xr-spatial-tracking=(self), geolocation=()')
        self.send_header(
            'Content-Security-Policy',
            "default-src 'self'; script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
            "media-src 'self' blob: http://127.0.0.1:8787 http://localhost:8787; font-src 'self'; "
            "connect-src 'self' http://127.0.0.1:8787 http://localhost:8787; "
            "object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
        )
        if getattr(self, '_no_cache', False):
            self.send_header('Cache-Control', 'no-cache')
            self._no_cache = False
        super().end_headers()

    def tts_allowed(self):
        now = time.monotonic()
        client = self.client_address[0]
        with TTS_LOCK:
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

    def do_HEAD(self):
        if self.allowed_path():
            super().do_HEAD()
        else:
            self.send_error(404)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == TTS_HEALTH_PATH:
            payload = json.dumps({
                'ok': edge_tts is not None,
                'voices': sorted(TTS_VOICES)
            }).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path == TTS_PATH:
            if edge_tts is None:
                self.send_error(503, 'edge_tts not installed')
                return
            qs = parse_qs(parsed.query)
            text = (qs.get('text', [''])[0] or '').strip()[:2400]
            voice = qs.get('voice', ['tr-TR-EmelNeural'])[0]
            if voice not in TTS_VOICES:
                voice = 'tr-TR-EmelNeural'
            if not text:
                self.send_error(400)
                return
            key = hashlib.sha1(f'{voice}|{text}'.encode('utf-8')).hexdigest()
            with TTS_LOCK:
                audio = TTS_CACHE.get(key)
            if audio is None:
                if not self.tts_allowed():
                    self.send_error(429, 'Too Many Requests')
                    return
                try:
                    audio = asyncio.run(_synth_neural_tts_bounded(text, voice))
                except Exception:
                    self.send_error(502)
                    return
                with TTS_LOCK:
                    if len(TTS_CACHE) >= 256:
                        TTS_CACHE.pop(next(iter(TTS_CACHE)))
                    TTS_CACHE[key] = audio
            self.send_response(200)
            self.send_header('Content-Type', 'audio/mpeg')
            self.send_header('Content-Length', str(len(audio)))
            self.send_header('Cache-Control', 'public, max-age=3600')
            self.end_headers()
            self.wfile.write(audio)
            return
        if parsed.path != STATUS_PATH:
            if self.allowed_path():
                super().do_GET()
            else:
                self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(IDENTITY)))
        self.end_headers()
        self.wfile.write(IDENTITY)

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_message(self, *_args):
        pass


def already_running(host, port):
    try:
        with urlopen(f'http://{host}:{port}{STATUS_PATH}', timeout=0.5) as response:
            return response.read(len(IDENTITY) + 1) == IDENTITY
    except (URLError, TimeoutError):
        return False


def open_studio(host, port, open_browser):
    url = f'http://{host}:{port}/'
    print(f'TYMM Sanal Fizik Laboratuarı: {url}', flush=True)
    if open_browser:
        subprocess.run(['/usr/bin/open', url], check=False)


def lan_host(address):
    if address:
        candidate = ipaddress.IPv4Address(address)
    else:
        # UDP connect selects the default interface without sending a packet.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(('192.0.2.1', 9))
            candidate = ipaddress.IPv4Address(probe.getsockname()[0])
    if candidate.is_loopback or candidate.is_unspecified or candidate.is_multicast:
        raise ValueError('Yerel ağda kullanılabilecek bir IPv4 adresi gerekli.')
    return str(candidate)


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--no-open', action='store_true')
    args.add_argument('--lan', nargs='?', const='', metavar='IP',
                      help='Yerel ağdan erişimi aç. İsteğe bağlı olarak bu Mac’in IPv4 adresini belirt.')
    options = args.parse_args()
    try:
        host = HOST if options.lan is None else lan_host(options.lan)
    except (OSError, ValueError) as error:
        args.exit(1, f'Yerel ağ adresi seçilemedi: {error}\n')
    handler = partial(StudioHandler, directory=str(ROOT))
    for port in range(8080, 8091):
        try:
            server = StudioServer((host, port), handler)
        except OSError:
            if already_running(host, port):
                open_studio(host, port, not options.no_open)
                return
            continue
        with server:
            open_studio(host, server.server_port, not options.no_open)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
        return
    args.exit(1, 'TYMM Sanal Fizik Laboratuarı başlatılamadı. 8080–8090 yerel bağlantı noktaları kullanımda.\n')


if __name__ == '__main__':
    main()
