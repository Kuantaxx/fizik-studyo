#!/usr/bin/env python3
"""TYMM Sanal Fizik Laboratuarı — Pardus / ETAP çevrimdışı yerel sunucu ve başlatıcı."""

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
from urllib.parse import urlencode, unquote, urlparse
from urllib.request import urlopen

APP_ID = 'tymm-fizik-laboratuvari'
APP_TITLE = 'TYMM Sanal Fizik Laboratuarı'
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
            self.send_header('X-Frame-Options', 'SAMEORIGIN')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header(
                'Permissions-Policy',
                'camera=(self), microphone=(self), accelerometer=(self), '
                'gyroscope=(self), xr-spatial-tracking=(self), geolocation=()',
            )
            self.send_header(
                'Content-Security-Policy',
                "default-src 'self'; script-src 'self' 'sha256-NvLqg7sa9HUlTP8WfdaFT44Dt5mX9YaDyt7576wkfUw=' 'sha256-uMOR++NmTKkiCKAQC7vVE15LUO6uJ6q7GbKozVfNYgE=' 'sha256-bhMbEbynGwsGTsSHGQzrPXy0M3nccvbXnt0FK8PqySQ='; "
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


def detect_etap_environment() -> bool:
    """Detect Pardus ETAP 19 / ETAP 23 interactive smartboard environments."""
    if os.environ.get('FIZIK_STUDYO_ETAP') == '1':
        return True
    desktop = (
        os.environ.get('XDG_CURRENT_DESKTOP', '') + ' ' +
        os.environ.get('DESKTOP_SESSION', '')
    ).lower()
    if 'etap' in desktop:
        return True
    for marker in ('/etc/etap-release', '/usr/share/etap', '/etc/pardus/etap'):
        if Path(marker).exists():
            return True
    for tool in ('etap-panel', 'eta-panel', 'eta-keyboard', 'etap-admin', 'eta-register'):
        if shutil.which(tool):
            return True
    try:
        os_rel = Path('/etc/os-release').read_text(encoding='utf-8', errors='ignore').lower()
        if 'pardus' in os_rel and 'etap' in os_rel:
            return True
    except OSError:
        pass
    return False


def _read_total_ram_mib() -> int:
    try:
        for line in Path('/proc/meminfo').read_text(encoding='utf-8', errors='ignore').splitlines():
            if line.startswith('MemTotal:'):
                parts = line.split()
                if len(parts) >= 2 and parts[1].isdigit():
                    return int(parts[1]) // 1024
    except OSError:
        pass
    return 0


def _read_gpu_summary() -> str:
    lspci = shutil.which('lspci')
    if lspci:
        try:
            out = subprocess.check_output([lspci], text=True, timeout=1.5, stderr=subprocess.DEVNULL)
            gpu_lines = [
                line.lower() for line in out.splitlines()
                if 'vga' in line.lower() or '3d controller' in line.lower() or 'display controller' in line.lower()
            ]
            if gpu_lines:
                return ' | '.join(gpu_lines)
        except (OSError, subprocess.SubprocessError):
            pass
    return ''


def detect_board_tier(explicit_tier: str = 'auto') -> dict:
    """Classify FATİH smartboard hardware generation (Faz 1 / Faz 2 / Faz 3) safely."""
    if explicit_tier in ('faz1', 'faz2', 'faz3'):
        quality_map = {'faz1': 'board', 'faz2': 'balanced', 'faz3': 'balanced'}
        return {
            'tier': explicit_tier,
            'quality': quality_map[explicit_tier],
            'low_ram': explicit_tier == 'faz1',
            'ram_mib': _read_total_ram_mib(),
            'cores': os.cpu_count() or 2,
        }
    ram_mib = _read_total_ram_mib()
    cores = os.cpu_count() or 4
    gpu = _read_gpu_summary()

    # FATİH Faz 1: Vestel Intel i3-2330M (Sandy Bridge), 4 GB RAM, Intel HD 3000
    is_legacy_igpu = any(
        token in gpu for token in (
            '2nd generation core', '3rd generation core', 'sandy bridge', 'ivy bridge',
            'hd graphics 2000', 'hd graphics 3000', 'hd graphics 2500', 'hd graphics 4000',
            'llvmpipe', 'softpipe'
        )
    )
    if (0 < ram_mib <= 5120) or is_legacy_igpu or cores <= 2:
        return {'tier': 'faz1', 'quality': 'board', 'low_ram': True, 'ram_mib': ram_mib, 'cores': cores}

    # FATİH Faz 2: Vestel Intel i3-4000M / i5, 8 GB RAM, Intel HD 4600 (Haswell)
    is_mid_igpu = any(
        token in gpu for token in (
            '4th generation core', 'haswell', 'hd graphics 4400', 'hd graphics 4600',
            'broadwell', 'hd graphics 520', 'hd graphics 530'
        )
    )
    if (0 < ram_mib <= 10240) or is_mid_igpu or cores <= 4:
        return {'tier': 'faz2', 'quality': 'balanced', 'low_ram': False, 'ram_mib': ram_mib, 'cores': cores}

    # FATİH Faz 3 / Faz 3+: Arçelik / Aidata OPS i5/i7, 16 GB RAM, 4K UHD panel
    return {'tier': 'faz3', 'quality': 'balanced', 'low_ram': False, 'ram_mib': ram_mib, 'cores': cores}


def build_launch_url(base_url: str, is_etap: bool, board_info: dict | None = None) -> str:
    if not is_etap and not board_info:
        return base_url
    params = {}
    if is_etap:
        params['etap'] = '1'
        params['board'] = '1'
    if board_info:
        if board_info.get('tier'):
            params['tier'] = str(board_info['tier'])
        if board_info.get('quality'):
            params['quality'] = str(board_info['quality'])
    if not params:
        return base_url
    sep = '&' if '?' in base_url else '?'
    return f'{base_url}{sep}{urlencode(params)}'


def get_profile_dir() -> Path:
    xdg_data = os.environ.get('XDG_DATA_HOME')
    base = Path(xdg_data) if xdg_data else (Path.home() / '.local' / 'share')
    profile = base / APP_ID / 'browser-profile'
    profile.mkdir(parents=True, exist_ok=True)
    return profile


def get_firefox_profile_dir(software_webgl: bool = False) -> Path:
    """Create an isolated Firefox ESR profile tuned for Pardus ETAP smartboards."""
    xdg_data = os.environ.get('XDG_DATA_HOME')
    base = Path(xdg_data) if xdg_data else (Path.home() / '.local' / 'share')
    profile = base / APP_ID / 'firefox-profile'
    profile.mkdir(parents=True, exist_ok=True)
    prefs = [
        '// Auto-generated by TYMM Sanal Fizik Laboratuarı Pardus ETAP launcher',
        'user_pref("browser.shell.checkDefaultBrowser", false);',
        'user_pref("browser.tabs.warnOnClose", false);',
        'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);',
        'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
        'user_pref("media.autoplay.default", 0);',
        'user_pref("dom.w3c_touch_events.enabled", 1);',
        'user_pref("browser.gesture.swipe.left", "");',
        'user_pref("browser.gesture.swipe.right", "");',
        'user_pref("apz.overscroll.enabled", false);',
        'user_pref("ui.osk.enabled", true);',
    ]
    if software_webgl:
        prefs.append('user_pref("webgl.force-enabled", true);')
    try:
        (profile / 'user.js').write_text('\n'.join(prefs) + '\n', encoding='utf-8')
    except OSError:
        pass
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


def launch_browser(url: str, mode: str, software_webgl: bool, is_etap: bool = False, low_ram: bool = False):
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
            '--overscroll-history-navigation=0',
            '--disable-pinch',
            '--autoplay-policy=no-user-gesture-required',
        ]
        if os.environ.get('WAYLAND_DISPLAY'):
            cmd.append('--ozone-platform-hint=auto')
        if low_ram:
            cmd.extend(['--disable-dev-shm-usage', '--renderer-process-limit=2'])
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
        ff_profile = get_firefox_profile_dir(software_webgl=software_webgl)
        cmd = [binary, '--no-remote', '--profile', str(ff_profile)]
        if mode == 'kiosk' or (mode == 'fullscreen' and not is_etap):
            cmd.extend(['--kiosk', url])
        else:
            # On Pardus ETAP, keep ETAP Kalem & Sanal Klavye panel accessible unless --kiosk is explicitly requested
            cmd.extend(['--new-window', url])
        return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    xdg_open = shutil.which('xdg-open')
    if xdg_open:
        return subprocess.Popen([xdg_open, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    notify_missing_browser(url)
    return None


def parse_args(argv):
    parser = argparse.ArgumentParser(
        prog=APP_ID,
        description=f'{APP_TITLE} — Pardus ETAP 19/23 etkileşimli tahtalar için çevrimdışı başlatıcı.',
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
    parser.add_argument('--etap', action='store_true', help='Pardus ETAP akıllı tahta arayüzünü zorunlu etkinleştir')
    parser.add_argument('--faz1', action='store_true', help='FATİH Faz 1 (4 GB RAM / Intel HD 3000) hafif donanım kipi')
    parser.add_argument(
        '--board-tier',
        choices=('auto', 'faz1', 'faz2', 'faz3'),
        default='auto',
        help='Tahta donanım profili (varsayılan: auto — RAM/CPU/GPU otomatik algılanır)',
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

    explicit_tier = 'faz1' if args.faz1 else args.board_tier
    is_etap = bool(args.etap or args.faz1 or args.board_tier != 'auto' or detect_etap_environment())
    board_info = detect_board_tier(explicit_tier) if (is_etap or explicit_tier != 'auto') else None
    low_ram = bool(board_info and board_info.get('low_ram'))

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

    local_base_url = f'http://{DEFAULT_HOST}:{port}/'
    local_url = build_launch_url(local_base_url, is_etap=is_etap, board_info=board_info)
    share_url = f'http://{display_host}:{port}/'

    if server is None:
        print(f'{APP_TITLE} zaten çalışıyor: {share_url}', flush=True)
        if not args.no_open:
            mode = 'kiosk' if args.kiosk else ('fullscreen' if args.fullscreen else ('windowed' if args.windowed else 'maximized'))
            launch_browser(local_url, mode, args.software_webgl, is_etap=is_etap, low_ram=low_ram)
        return 0

    stop_event = threading.Event()

    def request_stop(_signum=None, _frame=None):
        stop_event.set()

    signal.signal(signal.SIGINT, request_stop)
    signal.signal(signal.SIGTERM, request_stop)

    thread = threading.Thread(target=server.serve_forever, kwargs={'poll_interval': 0.25}, daemon=True)
    thread.start()

    tier_note = f" [ETAP · {board_info['tier'].upper()} · kalite={board_info['quality']}]" if is_etap and board_info else ''
    print(f'{APP_TITLE} yerel sunucusu hazır{tier_note}: {local_url}', flush=True)
    if args.lan is not None:
        print(f'Sınıf ağı (LAN) adresi: {share_url}', flush=True)

    browser_proc = None
    launched_at = time.monotonic()
    if not args.no_open:
        mode = 'kiosk' if args.kiosk else ('fullscreen' if args.fullscreen else ('windowed' if args.windowed else 'maximized'))
        browser_proc = launch_browser(local_url, mode, args.software_webgl, is_etap=is_etap, low_ram=low_ram)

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
