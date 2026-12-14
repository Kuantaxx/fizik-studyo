#!/usr/bin/env python3
"""TYMM Fizik Laboratuvarı — Pardus / ETAP çevrimdışı yerel sunucu ve başlatıcı."""

from __future__ import annotations

import argparse
from hashlib import sha256
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import ipaddress
import json
import mimetypes
import os
from pathlib import Path
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
from urllib.error import URLError
from urllib.parse import unquote, urlparse
from urllib.request import urlopen

APP_ID = 'tymm-fizik-laboratuvari'
APP_TITLE = 'TYMM Fizik Laboratuvarı'
DEFAULT_HOST = '127.0.0.1'
PORT_RANGE = range(8080, 8100)
STATUS_PATH = '/__fizik_studyo_ready'
TTS_HEALTH_PATH = '/api/tts/health'
IDLE_TIMEOUT_SECONDS = 1800
PUBLIC_FILES = {
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'favicon.ico',
    'robots.txt',
}
PUBLIC_DIRS = {'assets', 'css', 'data', 'src', 'vendor'}

EXTRA_MIME_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.ktx2': 'image/ktx2',
    '.mjs': 'text/javascript; charset=utf-8',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8',
    '.wasm': 'application/wasm',
    '.wav': 'audio/wav',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
}

CHROMIUM_CANDIDATES = (
    'chromium',
    'chromium-browser',
    'google-chrome-stable',
    'google-chrome',
    'brave-browser',
    'microsoft-edge-stable',
    'vivaldi-stable',
)
FIREFOX_CANDIDATES = ('firefox-esr', 'firefox')
RANGE_RE = re.compile(r'^bytes=(\d*)-(\d*)$')

mimetypes.init()
for ext, mime in EXTRA_MIME_TYPES.items():
    mimetypes.add_type(mime, ext)


class ActivityTracker:
    def __init__(self):
        self._lock = threading.Lock()
        self.last_seen = time.monotonic()

    def touch(self):
        with self._lock:
            self.last_seen = time.monotonic()

    def idle_seconds(self):
        with self._lock:
            return time.monotonic() - self.last_seen


def make_handler(root_dir: Path, identity: bytes, tracker: ActivityTracker):
    root_resolved = root_dir.resolve()

    class OfflineLabHandler(SimpleHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root_resolved), **kwargs)

        def log_message(self, format, *args):
            if os.environ.get('FIZIK_STUDYO_DEBUG') == '1':
                super().log_message(format, *args)

        def _send_security_headers(self):
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header(
                'Permissions-Policy',
                'camera=(self), microphone=(self), accelerometer=(self), '
                'gyroscope=(self), xr-spatial-tracking=(self), geolocation=()',
            )
            self.send_header(
                'Content-Security-Policy',
                "default-src 'self'; script-src 'self' 'unsafe-inline'; "
                "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
                "media-src 'self' blob:; font-src 'self'; "
                "connect-src 'self' blob:; worker-src 'self' blob:; "
                "object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
            )

        def _resolve_public_file(self, url_path: str):
            raw = unquote(url_path)
            if '\x00' in raw:
                return None
            if raw in ('', '/'):
                raw = '/index.html'
            rel_str = raw.lstrip('/')
            parts = Path(rel_str).parts
            if not parts:
                return None
            if any(part in ('', '.', '..') or part.startswith('.') for part in parts):
                return None
            if len(parts) == 1:
                if parts[0] not in PUBLIC_FILES:
                    return None
            elif parts[0] not in PUBLIC_DIRS:
                return None
            candidate = (root_resolved / rel_str).resolve()
            try:
                candidate.relative_to(root_resolved)
            except ValueError:
                return None
            if not candidate.is_file():
                return None
            return candidate

        def _send_bytes(self, body: bytes, content_type: str, status=HTTPStatus.OK, head_only=False):
            self.send_response(status)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self._send_security_headers()
            self.end_headers()
            if not head_only and body:
                self.wfile.write(body)

        def _cache_header(self, file_path: Path) -> str:
            suffix = file_path.suffix.lower()
            if file_path.name in ('index.html', 'sw.js', 'manifest.webmanifest') or suffix == '.html':
                return 'no-cache'
            if suffix in ('.mp3', '.wav', '.ogg', '.woff2', '.woff', '.glb', '.ktx2', '.png', '.jpg', '.webp'):
                return 'public, max-age=3600'
            return 'no-cache'

        def _content_type(self, file_path: Path) -> str:
            suffix = file_path.suffix.lower()
            if suffix in EXTRA_MIME_TYPES:
                return EXTRA_MIME_TYPES[suffix]
            guessed, _ = mimetypes.guess_type(str(file_path))
            return guessed or 'application/octet-stream'

        def _serve_file(self, file_path: Path, head_only: bool):
            stat = file_path.stat()
            total = stat.st_size
            content_type = self._content_type(file_path)
            cache_control = self._cache_header(file_path)

            range_header = self.headers.get('Range')
            start = 0
            end = total - 1
            partial = False

            if range_header and total > 0:
                match = RANGE_RE.match(range_header.strip())
                if not match:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header('Content-Range', f'bytes */{total}')
                    self.send_header('Content-Length', '0')
                    self._send_security_headers()
                    self.end_headers()
                    return
                start_s, end_s = match.groups()
                if start_s == '' and end_s == '':
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header('Content-Range', f'bytes */{total}')
                    self.send_header('Content-Length', '0')
                    self._send_security_headers()
                    self.end_headers()
                    return
                if start_s == '':
                    suffix_len = int(end_s)
                    if suffix_len <= 0:
                        self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        self.send_header('Content-Range', f'bytes */{total}')
                        self.send_header('Content-Length', '0')
                        self._send_security_headers()
                        self.end_headers()
                        return
                    start = max(0, total - suffix_len)
                    end = total - 1
                else:
                    start = int(start_s)
                    end = int(end_s) if end_s else total - 1
                    if start >= total or end < start:
                        self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        self.send_header('Content-Range', f'bytes */{total}')
                        self.send_header('Content-Length', '0')
                        self._send_security_headers()
                        self.end_headers()
                        return
                    end = min(end, total - 1)
                partial = True

            length = 0 if total == 0 else (end - start + 1)
            self.send_response(HTTPStatus.PARTIAL_CONTENT if partial else HTTPStatus.OK)
            self.send_header('Content-Type', content_type)
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Length', str(length))
            self.send_header('Cache-Control', cache_control)
            self.send_header('Last-Modified', self.date_time_string(stat.st_mtime))
            if partial:
                self.send_header('Content-Range', f'bytes {start}-{end}/{total}')
            self._send_security_headers()
            self.end_headers()

            if head_only or length == 0:
                return

            remaining = length
            chunk_size = 64 * 1024
            try:
                with file_path.open('rb') as handle:
                    handle.seek(start)
                    while remaining > 0:
                        chunk = handle.read(min(chunk_size, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def _handle(self, head_only: bool):
            tracker.touch()
            parsed = urlparse(self.path)
            if parsed.path == STATUS_PATH:
                self._send_bytes(identity, 'text/plain; charset=utf-8', HTTPStatus.OK, head_only)
                return
            if parsed.path == TTS_HEALTH_PATH:
                payload = json.dumps({'ok': False, 'offline': True, 'voices': []}).encode('utf-8')
                self._send_bytes(payload, 'application/json; charset=utf-8', HTTPStatus.OK, head_only)
                return
            file_path = self._resolve_public_file(parsed.path)
            if file_path is None:
                self._send_bytes(b'Not Found', 'text/plain; charset=utf-8', HTTPStatus.NOT_FOUND, head_only)
                return
            self._serve_file(file_path, head_only)

        def do_GET(self):
            self._handle(head_only=False)

        def do_HEAD(self):
            self._handle(head_only=True)

    return OfflineLabHandler


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def is_same_server(host: str, port: int, identity: bytes) -> bool:
    probe_host = DEFAULT_HOST if host == '0.0.0.0' else host
    try:
        with urlopen(f'http://{probe_host}:{port}{STATUS_PATH}', timeout=0.45) as resp:
            return resp.read(len(identity) + 1) == identity
    except (URLError, TimeoutError, OSError):
        return False


def detect_lan_ip(explicit_ip: str) -> str:
    if explicit_ip and explicit_ip != 'auto':
        candidate = ipaddress.IPv4Address(explicit_ip)
        if candidate.is_unspecified or candidate.is_loopback or candidate.is_multicast or int(candidate) == 0xffffffff:
            raise ValueError('Paylaşılabilir bir IPv4 adresi gerekli.')
        # Only advertise an address assigned to this machine.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.bind((str(candidate), 0))
        return str(candidate)
    for target in (('10.255.255.255', 1), ('192.168.1.1', 1), ('172.16.0.1', 1)):
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.connect(target)
            candidate = sock.getsockname()[0]
            if candidate and not candidate.startswith('127.'):
                return candidate
        except OSError:
            pass
        finally:
            sock.close()
    hostname_bin = shutil.which('hostname')
    if hostname_bin:
        try:
            out = subprocess.check_output([hostname_bin, '-I'], text=True, timeout=1.5).strip()
            for token in out.split():
                try:
                    addr = ipaddress.ip_address(token)
                    if addr.version == 4 and not addr.is_loopback:
                        return token
                except ValueError:
                    continue
        except (OSError, subprocess.SubprocessError):
            pass
    raise ValueError("LAN IPv4 adresi bulunamadı")


def bind_server(host: str, preferred_port: int | None, handler_cls, identity: bytes):
    ports = [preferred_port] if preferred_port else list(PORT_RANGE)
    for port in ports:
        if is_same_server(host, port, identity):
            return None, port
        try:
            server = ReusableThreadingHTTPServer((host, port), handler_cls)
            return server, server.server_address[1]
        except OSError:
            if preferred_port:
                raise
    server = ReusableThreadingHTTPServer((host, 0), handler_cls)
    return server, server.server_address[1]


def get_profile_dir() -> Path:
    xdg_data = os.environ.get('XDG_DATA_HOME')
    base = Path(xdg_data) if xdg_data else (Path.home() / '.local' / 'share')
    profile = base / APP_ID / 'browser-profile'
    profile.mkdir(parents=True, exist_ok=True)
    return profile


def notify_missing_browser(url: str):
    msg = (
        f'{APP_TITLE} için uyumlu bir web tarayıcısı (Chromium veya Firefox) bulunamadı.\n'
        f'Tarayıcıyı kurduktan sonra şu adresi açın:\n{url}'
    )
    print(msg, file=sys.stderr)
    if not (os.environ.get('DISPLAY') or os.environ.get('WAYLAND_DISPLAY')):
        return
    if shutil.which('zenity'):
        subprocess.Popen(['zenity', '--warning', '--title', APP_TITLE, '--text', msg])
    elif shutil.which('kdialog'):
        subprocess.Popen(['kdialog', '--title', APP_TITLE, '--sorry', msg])


def launch_browser(url: str, mode: str, software_webgl: bool):
    if not (os.environ.get('DISPLAY') or os.environ.get('WAYLAND_DISPLAY')):
        print(f'Grafik oturumu algılanmadı. Tarayıcıdan şu adresi açın: {url}', flush=True)
        return None

    for candidate in CHROMIUM_CANDIDATES:
        binary = shutil.which(candidate)
        if not binary:
            continue
        cmd = [
            binary,
            f'--app={url}',
            f'--class={APP_ID}',
            f'--user-data-dir={get_profile_dir()}',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-background-networking',
            '--disable-component-update',
            '--disable-sync',
            '--disable-translate',
            '--metrics-recording-only',
            '--touch-events=enabled',
            '--autoplay-policy=no-user-gesture-required',
        ]
        if mode == 'kiosk':
            cmd.append('--kiosk')
        elif mode == 'fullscreen':
            cmd.append('--start-fullscreen')
        elif mode == 'maximized':
            cmd.append('--start-maximized')
        if software_webgl:
            cmd.extend([
                '--use-gl=angle',
                '--use-angle=swiftshader',
                '--enable-unsafe-swiftshader',
            ])
        return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    for candidate in FIREFOX_CANDIDATES:
        binary = shutil.which(candidate)
        if not binary:
            continue
        flag = '--kiosk' if mode in ('kiosk', 'fullscreen') else '--new-window'
        return subprocess.Popen([binary, flag, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    xdg_open = shutil.which('xdg-open')
    if xdg_open:
        return subprocess.Popen([xdg_open, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    notify_missing_browser(url)
    return None


def parse_args(argv):
    parser = argparse.ArgumentParser(
        prog=APP_ID,
        description=f'{APP_TITLE} — Pardus ve ETAP etkileşimli tahtalar için çevrimdışı başlatıcı.',
    )
    parser.add_argument('--app-dir', type=Path, default=Path(__file__).resolve().parent, help='Uygulama kök klasörü')
    parser.add_argument('--port', type=int, default=None, help='Yerel HTTP bağlantı noktası (varsayılan: 8080–8099)')
    parser.add_argument(
        '--lan',
        nargs='?',
        const='auto',
        default=None,
        metavar='IP',
        help='Sınıf içi yerel ağ paylaşımını etkinleştir (isteğe bağlı IP belirtilebilir)',
    )
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument('--fullscreen', action='store_true', help='Tam ekran akıllı tahta kipinde aç')
    mode_group.add_argument('--kiosk', action='store_true', help='Kilitli kiosk kipinde aç')
    mode_group.add_argument('--windowed', action='store_true', help='Standart pencere boyutunda aç')
    parser.add_argument(
        '--software-webgl',
        action='store_true',
        help='Eski ekran kartı sürücüleri için yazılımsal WebGL (SwiftShader) etkinleştir',
    )
    parser.add_argument('--no-open', action='store_true', help='Tarayıcı açmadan yalnız yerel sunucuyu çalıştır')
    return parser.parse_args(argv)


def main(argv=None) -> int:
    args = parse_args(argv if argv is not None else sys.argv[1:])
    root_dir = args.app_dir.resolve()
    if not (root_dir / 'index.html').is_file():
        print(f'Hata: index.html bulunamadı ({root_dir})', file=sys.stderr)
        return 1

    bind_host = '0.0.0.0' if args.lan is not None else DEFAULT_HOST
    display_host = DEFAULT_HOST
    if args.lan is not None:
        try:
            display_host = detect_lan_ip(args.lan)
        except (OSError, ValueError):
            print('Hata: Yerel ağ paylaşımı için bu cihaza ait geçerli bir IPv4 adresi gerekli.', file=sys.stderr)
            return 2

    identity = sha256(f'{APP_ID}:{bind_host}:{root_dir}'.encode('utf-8')).hexdigest().encode('ascii')
    tracker = ActivityTracker()
    handler_cls = make_handler(root_dir, identity, tracker)

    try:
        server, port = bind_server(bind_host, args.port, handler_cls, identity)
    except OSError as exc:
        print(f'Hata: {bind_host}:{args.port} bağlantı noktası açılamadı ({exc}).', file=sys.stderr)
        return 1

    local_url = f'http://{DEFAULT_HOST}:{port}/'
    share_url = f'http://{display_host}:{port}/'

    if server is None:
        print(f'{APP_TITLE} zaten çalışıyor: {share_url}', flush=True)
        if not args.no_open:
            mode = 'kiosk' if args.kiosk else ('fullscreen' if args.fullscreen else ('windowed' if args.windowed else 'maximized'))
            launch_browser(local_url, mode, args.software_webgl)
        return 0

    stop_event = threading.Event()

    def request_stop(_signum=None, _frame=None):
        stop_event.set()

    signal.signal(signal.SIGINT, request_stop)
    signal.signal(signal.SIGTERM, request_stop)

    thread = threading.Thread(target=server.serve_forever, kwargs={'poll_interval': 0.25}, daemon=True)
    thread.start()

    print(f'{APP_TITLE} yerel sunucusu hazır: {local_url}', flush=True)
    if args.lan is not None:
        print(f'Sınıf ağı (LAN) adresi: {share_url}', flush=True)

    browser_proc = None
    launched_at = time.monotonic()
    if not args.no_open:
        mode = 'kiosk' if args.kiosk else ('fullscreen' if args.fullscreen else ('windowed' if args.windowed else 'maximized'))
        browser_proc = launch_browser(local_url, mode, args.software_webgl)

    try:
        handed_off = False
        while not stop_event.is_set():
            if browser_proc is not None and not handed_off:
                code = browser_proc.poll()
                if code is not None:
                    if time.monotonic() - launched_at >= 2.5:
                        break
                    handed_off = True
            if handed_off and tracker.idle_seconds() > IDLE_TIMEOUT_SECONDS:
                break
            stop_event.wait(0.35)
    finally:
        server.shutdown()
        server.server_close()

    return 0


if __name__ == '__main__':
    raise SystemExit(main())
