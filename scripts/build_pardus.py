#!/usr/bin/env python3
"""Cross-platform zero-dependency packager for Pardus / ETAP offline builds.

Produces:
  - dist/pardus/tymm-fizik-laboratuvari_<version>_all.deb
  - dist/pardus/tymm-fizik-laboratuvari-<version>-pardus-portable.tar.gz
  - dist/pardus/SHA256SUMS.txt
"""

from __future__ import annotations

import gzip
from hashlib import md5, sha256
import io
import json
import lzma
import os
from pathlib import Path
import re
import tarfile
import time

ROOT = Path(__file__).resolve().parent.parent
PKG_DIR = ROOT / 'packaging' / 'pardus'
OUT_DIR = ROOT / 'dist' / 'pardus'

PKG_NAME = 'tymm-fizik-laboratuvari'
INSTALL_PREFIX = f'opt/{PKG_NAME}'

PUBLIC_FILES = [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'favicon.ico',
    'robots.txt',
]
PUBLIC_DIRS = ['assets', 'css', 'data', 'src', 'vendor']
DUP_COPY_RE = re.compile(r' 2\.[^/]+$')

WRAPPER_BIN = f"""#!/bin/sh
set -eu
exec python3 /{INSTALL_PREFIX}/launcher.py --app-dir /{INSTALL_PREFIX} "$@"
"""

PORTABLE_RUN_SH = """#!/bin/sh
set -eu
DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec python3 "$DIR/launcher.py" --app-dir "$DIR" "$@"
"""

PORTABLE_SHORTCUT_SH = """#!/bin/sh
set -eu
DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
APP_ID="tymm-fizik-laboratuvari"
APP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
ICON_BASE="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor"

mkdir -p "$APP_DIR" "$ICON_BASE/scalable/apps" "$ICON_BASE/192x192/apps" "$ICON_BASE/512x512/apps"
cp -f "$DIR/assets/icon_app.svg" "$ICON_BASE/scalable/apps/$APP_ID.svg"
cp -f "$DIR/assets/icon-192.png" "$ICON_BASE/192x192/apps/$APP_ID.png"
cp -f "$DIR/assets/icon-512.png" "$ICON_BASE/512x512/apps/$APP_ID.png"

write_entry() {
  target="$1"
  cat > "$target" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=TYMM Sanal Fizik Laboratuarı
GenericName=Etkileşimli Fizik Simülasyonları
Comment=9-12. sınıflar için etkileşimli fizik deneyleri (çevrimdışı)
Exec="$DIR/Fizik-Studyo-Pardus.sh"
Icon=$APP_ID
Terminal=false
Categories=Education;Physics;Science;
Keywords=fizik;tymm;laboratuvar;simülasyon;deney;meb;etap;pardus;
StartupNotify=true
StartupWMClass=$APP_ID
X-Pardus-ETAP=true
Actions=ETAPBoard;Faz1Light;Fullscreen;ShareLAN;SoftwareWebGL;

[Desktop Action ETAPBoard]
Name=Akıllı Tahta Kipi (Pardus ETAP)
Exec="$DIR/Fizik-Studyo-Pardus.sh" --etap

[Desktop Action Faz1Light]
Name=Faz 1 / Hafif Donanım Kipi
Exec="$DIR/Fizik-Studyo-Pardus.sh" --faz1

[Desktop Action Fullscreen]
Name=Tam Ekran
Exec="$DIR/Fizik-Studyo-Pardus.sh" --etap --fullscreen

[Desktop Action ShareLAN]
Name=Sınıf Ağıyla Paylaş (LAN)
Exec="$DIR/Fizik-Studyo-Pardus.sh" --lan

[Desktop Action SoftwareWebGL]
Name=Uyumlu 3B Kipi (Yazılımsal WebGL)
Exec="$DIR/Fizik-Studyo-Pardus.sh" --etap --software-webgl
EOF
  chmod 0755 "$target"
}

write_entry "$APP_DIR/$APP_ID.desktop"

DESKTOP_DIR=""
if command -v xdg-user-dir >/dev/null 2>&1; then
  DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || true)"
fi
if [ -z "$DESKTOP_DIR" ] || [ ! -d "$DESKTOP_DIR" ]; then
  if [ -d "$HOME/Masaüstü" ]; then
    DESKTOP_DIR="$HOME/Masaüstü"
  elif [ -d "$HOME/Desktop" ]; then
    DESKTOP_DIR="$HOME/Desktop"
  fi
fi

if [ -n "$DESKTOP_DIR" ] && [ -d "$DESKTOP_DIR" ]; then
  DESKTOP_FILE="$DESKTOP_DIR/$APP_ID.desktop"
  write_entry "$DESKTOP_FILE"
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP_FILE" metadata::trusted true 2>/dev/null || true
  fi
  printf 'Masaüstü kısayolu oluşturuldu: %s\\n' "$DESKTOP_FILE"
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -t -f "$ICON_BASE" >/dev/null 2>&1 || true
fi

printf 'Uygulama menüsü kısayolu oluşturuldu: %s\\n' "$APP_DIR/$APP_ID.desktop"
"""

POSTINST_SH = """#!/bin/sh
set -e
DESKTOP_SRC="/usr/share/applications/tymm-fizik-laboratuvari.desktop"
if [ "$1" = "configure" ]; then
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database -q /usr/share/applications || true
  fi
  if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
  fi
  # Pardus ETAP 19/23: place trusted desktop shortcut in /etc/skel (future teacher/EBA accounts)
  # and existing /home/*/Masaüstü directories so teachers find it immediately on the smartboard.
  if [ -f "$DESKTOP_SRC" ]; then
    for skel_desk in "/etc/skel/Masaüstü" "/etc/skel/Desktop"; do
      if [ -d "$skel_desk" ] || [ "$skel_desk" = "/etc/skel/Masaüstü" ]; then
        mkdir -p "$skel_desk" 2>/dev/null || true
        if [ -d "$skel_desk" ]; then
          cp -f "$DESKTOP_SRC" "$skel_desk/tymm-fizik-laboratuvari.desktop" 2>/dev/null || true
          chmod 0755 "$skel_desk/tymm-fizik-laboratuvari.desktop" 2>/dev/null || true
        fi
      fi
    done
    for home_dir in /home/*; do
      [ -d "$home_dir" ] || continue
      user_name="$(basename "$home_dir")"
      for desk_name in "Masaüstü" "Desktop"; do
        desk_dir="$home_dir/$desk_name"
        if [ -d "$desk_dir" ]; then
          target="$desk_dir/tymm-fizik-laboratuvari.desktop"
          cp -f "$DESKTOP_SRC" "$target" 2>/dev/null || true
          chmod 0755 "$target" 2>/dev/null || true
          chown "$user_name:$user_name" "$target" 2>/dev/null || true
          if command -v gio >/dev/null 2>&1; then
            su -s /bin/sh "$user_name" -c "gio set '$target' metadata::trusted true" 2>/dev/null || true
          fi
        fi
      done
    done
  fi
fi
exit 0
"""

POSTRM_SH = """#!/bin/sh
set -e
if [ "$1" = "remove" ] || [ "$1" = "purge" ]; then
  rm -f "/etc/skel/Masaüstü/tymm-fizik-laboratuvari.desktop" "/etc/skel/Desktop/tymm-fizik-laboratuvari.desktop" 2>/dev/null || true
  for home_dir in /home/*; do
    [ -d "$home_dir" ] || continue
    rm -f "$home_dir/Masaüstü/tymm-fizik-laboratuvari.desktop" "$home_dir/Desktop/tymm-fizik-laboratuvari.desktop" 2>/dev/null || true
  done
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database -q /usr/share/applications || true
  fi
  if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
  fi
fi
exit 0
"""


def should_skip(rel_posix: str, name: str) -> bool:
    if name in ('.DS_Store', 'Thumbs.db', '__pycache__'):
        return True
    if name.startswith('._') or name.startswith('.tmp.drive'):
        return True
    if name.endswith('.pyc'):
        return True
    if DUP_COPY_RE.search(rel_posix):
        return True
    return False


def collect_app_files() -> list[tuple[str, Path]]:
    entries: list[tuple[str, Path]] = []
    for fname in PUBLIC_FILES:
        src = ROOT / fname
        if not src.is_file():
            raise FileNotFoundError(f'Missing required file: {src}')
        entries.append((fname, src))

    for dname in PUBLIC_DIRS:
        base = ROOT / dname
        if not base.is_dir():
            raise FileNotFoundError(f'Missing required directory: {base}')
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames[:] = sorted(d for d in dirnames if not should_skip(d, d) and not d.startswith('.'))
            for fname in sorted(filenames):
                full = Path(dirpath) / fname
                rel = full.relative_to(ROOT).as_posix()
                if should_skip(rel, fname) or not full.is_file():
                    continue
                entries.append((rel, full))

    entries.sort(key=lambda item: item[0])
    return entries


def add_dir_hierarchy(tf: tarfile.TarFile, seen_dirs: set[str], member_path: str, mtime: int, prefix_dot: bool):
    parts = [p for p in member_path.split('/') if p and p != '.'][:-1]
    accum = []
    for part in parts:
        accum.append(part)
        dir_key = '/'.join(accum)
        if dir_key in seen_dirs:
            continue
        seen_dirs.add(dir_key)
        arcname = f'./{dir_key}' if prefix_dot else dir_key
        info = tarfile.TarInfo(name=arcname)
        info.type = tarfile.DIRTYPE
        info.mode = 0o755
        info.uid = 0
        info.gid = 0
        info.uname = 'root'
        info.gname = 'root'
        info.mtime = mtime
        tf.addfile(info)


def add_bytes_member(
    tf: tarfile.TarFile,
    seen_dirs: set[str],
    rel_path: str,
    data: bytes,
    mode: int,
    mtime: int,
    prefix_dot: bool = True,
):
    add_dir_hierarchy(tf, seen_dirs, rel_path, mtime, prefix_dot)
    arcname = f'./{rel_path}' if prefix_dot else rel_path
    info = tarfile.TarInfo(name=arcname)
    info.type = tarfile.REGTYPE
    info.size = len(data)
    info.mode = mode
    info.uid = 0
    info.gid = 0
    info.uname = 'root'
    info.gname = 'root'
    info.mtime = mtime
    tf.addfile(info, io.BytesIO(data))


def add_file_member(
    tf: tarfile.TarFile,
    seen_dirs: set[str],
    rel_path: str,
    src_path: Path,
    mode: int,
    mtime: int,
    prefix_dot: bool = True,
    md5_lines: list[str] | None = None,
) -> int:
    data = src_path.read_bytes()
    add_bytes_member(tf, seen_dirs, rel_path, data, mode, mtime, prefix_dot)
    if md5_lines is not None:
        md5_lines.append(f'{md5(data).hexdigest()}  {rel_path}\n')
    return len(data)


def write_ar_archive(dest: Path, members: list[tuple[str, bytes]], mtime: int):
    with dest.open('wb') as out:
        out.write(b'!<arch>\n')
        for name, payload in members:
            name_bytes = name.encode('ascii')
            if len(name_bytes) > 16:
                raise ValueError(f'ar member name exceeds 16 bytes: {name}')
            header = (
                f'{name:<16}'
                f'{mtime:<12d}'
                f'{"0":<6}'
                f'{"0":<6}'
                f'{"100644":<8}'
                f'{len(payload):<10d}'
                '`\n'
            ).encode('ascii')
            if len(header) != 60:
                raise AssertionError(f'Invalid ar header size: {len(header)}')
            out.write(header)
            out.write(payload)
            if len(payload) % 2 == 1:
                out.write(b'\n')


def build_deb(version: str, app_files: list[tuple[str, Path]], mtime: int) -> Path:
    launcher_bytes = (PKG_DIR / 'launcher.py').read_bytes()
    desktop_bytes = (PKG_DIR / 'tymm-fizik-laboratuvari.desktop').read_bytes()
    readme_bytes = (PKG_DIR / 'README.pardus.txt').read_bytes()
    wrapper_bytes = WRAPPER_BIN.encode('utf-8')

    icon_svg = ROOT / 'assets' / 'icon_app.svg'
    icon_192 = ROOT / 'assets' / 'icon-192.png'
    icon_512 = ROOT / 'assets' / 'icon-512.png'
    for icon in (icon_svg, icon_192, icon_512):
        if not icon.is_file():
            raise FileNotFoundError(f'Missing icon file: {icon}')

    md5_lines: list[str] = []
    total_bytes = 0

    data_buf = io.BytesIO()
    with lzma.open(data_buf, mode='wb', format=lzma.FORMAT_XZ, preset=3) as xz_stream:
        with tarfile.open(fileobj=xz_stream, mode='w', format=tarfile.GNU_FORMAT) as tf:
            seen_dirs: set[str] = set()
            root_info = tarfile.TarInfo(name='./')
            root_info.type = tarfile.DIRTYPE
            root_info.mode = 0o755
            root_info.uid = 0
            root_info.gid = 0
            root_info.uname = 'root'
            root_info.gname = 'root'
            root_info.mtime = mtime
            tf.addfile(root_info)

            for rel, src in app_files:
                dest_rel = f'{INSTALL_PREFIX}/{rel}'
                total_bytes += add_file_member(tf, seen_dirs, dest_rel, src, 0o644, mtime, True, md5_lines)

            add_bytes_member(tf, seen_dirs, f'{INSTALL_PREFIX}/launcher.py', launcher_bytes, 0o755, mtime, True)
            md5_lines.append(f'{md5(launcher_bytes).hexdigest()}  {INSTALL_PREFIX}/launcher.py\n')
            total_bytes += len(launcher_bytes)

            add_bytes_member(tf, seen_dirs, f'usr/bin/{PKG_NAME}', wrapper_bytes, 0o755, mtime, True)
            md5_lines.append(f'{md5(wrapper_bytes).hexdigest()}  usr/bin/{PKG_NAME}\n')
            total_bytes += len(wrapper_bytes)

            desktop_rel = f'usr/share/applications/{PKG_NAME}.desktop'
            add_bytes_member(tf, seen_dirs, desktop_rel, desktop_bytes, 0o644, mtime, True)
            md5_lines.append(f'{md5(desktop_bytes).hexdigest()}  {desktop_rel}\n')
            total_bytes += len(desktop_bytes)

            for icon_rel, icon_src in (
                (f'usr/share/icons/hicolor/scalable/apps/{PKG_NAME}.svg', icon_svg),
                (f'usr/share/icons/hicolor/192x192/apps/{PKG_NAME}.png', icon_192),
                (f'usr/share/icons/hicolor/512x512/apps/{PKG_NAME}.png', icon_512),
            ):
                total_bytes += add_file_member(tf, seen_dirs, icon_rel, icon_src, 0o644, mtime, True, md5_lines)

            readme_rel = f'usr/share/doc/{PKG_NAME}/README.pardus.txt'
            add_bytes_member(tf, seen_dirs, readme_rel, readme_bytes, 0o644, mtime, True)
            md5_lines.append(f'{md5(readme_bytes).hexdigest()}  {readme_rel}\n')
            total_bytes += len(readme_bytes)

    installed_kb = max(1, (total_bytes + 1023) // 1024)
    control_text = (
        f'Package: {PKG_NAME}\n'
        f'Version: {version}\n'
        'Section: science\n'
        'Priority: optional\n'
        'Architecture: all\n'
        'Maintainer: TYMM Fizik Laboratuvari <noreply@localhost>\n'
        f'Installed-Size: {installed_kb}\n'
        'Depends: python3 (>= 3.7)\n'
        'Recommends: firefox-esr | firefox | chromium | chromium-browser | xdg-utils\n'
        'Description: TYMM Fizik Laboratuvari — Pardus ETAP 19/23 akilli tahta surumu\n'
        ' 9-12. sinif fizik ogretim programiyla uyumlu 184 etkilesimli 2B/3B\n'
        ' deney, canli grafikler, Sokratik gorevler ve yerel Turkce seslendirmeler\n'
        ' iceren FATIH Faz 1 / Faz 2 / Faz 3 uyumlu cevrimdisi fizik laboratuvari.\n'
    ).encode('utf-8')
    md5sums_bytes = ''.join(sorted(md5_lines)).encode('utf-8')

    control_buf = io.BytesIO()
    with gzip.GzipFile(filename='', mode='wb', fileobj=control_buf, compresslevel=9, mtime=mtime) as gz_ctrl:
        with tarfile.open(fileobj=gz_ctrl, mode='w', format=tarfile.GNU_FORMAT) as ctf:
            seen: set[str] = set()
            root_info = tarfile.TarInfo(name='./')
            root_info.type = tarfile.DIRTYPE
            root_info.mode = 0o755
            root_info.uid = 0
            root_info.gid = 0
            root_info.uname = 'root'
            root_info.gname = 'root'
            root_info.mtime = mtime
            ctf.addfile(root_info)

            add_bytes_member(ctf, seen, 'control', control_text, 0o644, mtime, True)
            add_bytes_member(ctf, seen, 'md5sums', md5sums_bytes, 0o644, mtime, True)
            add_bytes_member(ctf, seen, 'postinst', POSTINST_SH.encode('utf-8'), 0o755, mtime, True)
            add_bytes_member(ctf, seen, 'postrm', POSTRM_SH.encode('utf-8'), 0o755, mtime, True)

    deb_path = OUT_DIR / f'{PKG_NAME}_{version}_all.deb'
    write_ar_archive(
        deb_path,
        [
            ('debian-binary', b'2.0\n'),
            ('control.tar.gz', control_buf.getvalue()),
            ('data.tar.xz', data_buf.getvalue()),
        ],
        mtime,
    )
    return deb_path


def build_portable(version: str, app_files: list[tuple[str, Path]], mtime: int) -> Path:
    top_dir = f'{PKG_NAME}-{version}'
    tar_path = OUT_DIR / f'{PKG_NAME}-{version}-pardus-portable.tar.gz'
    launcher_bytes = (PKG_DIR / 'launcher.py').read_bytes()
    readme_bytes = (PKG_DIR / 'README.pardus.txt').read_bytes()

    with tar_path.open('wb') as raw_out:
        with gzip.GzipFile(filename='', mode='wb', fileobj=raw_out, compresslevel=6, mtime=mtime) as gz_out:
            with tarfile.open(fileobj=gz_out, mode='w', format=tarfile.GNU_FORMAT) as tf:
                seen_dirs: set[str] = set()
                add_bytes_member(tf, seen_dirs, f'{top_dir}/Fizik-Studyo-Pardus.sh', PORTABLE_RUN_SH.encode('utf-8'), 0o755, mtime, False)
                add_bytes_member(tf, seen_dirs, f'{top_dir}/Masaustune-Kisayol-Ekle.sh', PORTABLE_SHORTCUT_SH.encode('utf-8'), 0o755, mtime, False)
                add_bytes_member(tf, seen_dirs, f'{top_dir}/launcher.py', launcher_bytes, 0o755, mtime, False)
                add_bytes_member(tf, seen_dirs, f'{top_dir}/README.pardus.txt', readme_bytes, 0o644, mtime, False)
                for rel, src in app_files:
                    add_file_member(tf, seen_dirs, f'{top_dir}/{rel}', src, 0o644, mtime, False, None)

    return tar_path


def sha256_file(path: Path) -> str:
    digest = sha256()
    with path.open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    pkg_json = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))
    version = str(pkg_json['version']).strip()
    mtime = int(os.environ.get('SOURCE_DATE_EPOCH', str(int(time.time()))))

    for required in ('vendor/app-bundle.js', 'vendor/esm/app.js'):
        if not (ROOT / required).is_file():
            raise FileNotFoundError(f'Build artifact missing ({required}). Run npm run build:browser && npm run build:esm first.')

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    app_files = collect_app_files()
    print(f'Collecting {len(app_files)} application files for {PKG_NAME} {version}...', flush=True)

    t0 = time.monotonic()
    deb_path = build_deb(version, app_files, mtime)
    print(f'Built {deb_path.relative_to(ROOT)} ({deb_path.stat().st_size / (1024 * 1024):.1f} MB) in {time.monotonic() - t0:.1f}s', flush=True)

    t1 = time.monotonic()
    portable_path = build_portable(version, app_files, mtime)
    print(f'Built {portable_path.relative_to(ROOT)} ({portable_path.stat().st_size / (1024 * 1024):.1f} MB) in {time.monotonic() - t1:.1f}s', flush=True)

    sums_path = OUT_DIR / 'SHA256SUMS.txt'
    lines = [
        f'{sha256_file(deb_path)}  {deb_path.name}\n',
        f'{sha256_file(portable_path)}  {portable_path.name}\n',
    ]
    sums_path.write_text(''.join(lines), encoding='utf-8')
    print(f'Wrote {sums_path.relative_to(ROOT)}', flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
