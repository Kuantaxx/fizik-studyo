#!/usr/bin/env python3
"""Zero-dependency offline Windows desktop app packager for Fizik Stüdyo.

Produces:
  - dist/windows/Fizik-Studyo-<version>-Windows-Portable.zip
  - dist/windows/SHA256SUMS.txt

The packaged app runs natively on Windows 10/11 with zero external dependencies
(no Python or Node installation required) using built-in PowerShell HttpListener
and Microsoft Edge / Google Chrome in frameless --app= desktop window mode.
"""

from __future__ import annotations

from hashlib import sha256
import json
import os
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'dist' / 'windows'

PUBLIC_FILES = [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'favicon.ico',
    'robots.txt',
]
PUBLIC_DIRS = ['assets', 'css', 'data', 'src', 'vendor']
DUP_COPY_RE = re.compile(r' 2\.[^/]+$')

LAUNCHER_PS1 = r"""param(
    [switch]$Kiosk
)

$ErrorActionPreference = 'Stop'
$AppRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$WebRoot = Join-Path $AppRoot 'app'

# Keep browser storage on the same origin across launches.
$Created = $false
$Instance = [System.Threading.Mutex]::new($false, 'Local\FizikStudyoLauncher', [ref]$Created)
if (-not $Created) {
    $Instance.Dispose()
    return
}
$Prefix = 'http://localhost:18746/'
$Listener = [System.Net.HttpListener]::new()
try {
    $Listener.Prefixes.Add($Prefix)
    $Listener.Start()
} catch {
    $Listener.Close()
    $Instance.Dispose()
    (New-Object -ComObject WScript.Shell).Popup("Yerel sunucu açılamadı. $($_.Exception.Message)", 0, 'Fizik Stüdyo', 16)
    return
}

$MimeMap = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm'  = 'text/html; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.mjs'  = 'application/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.webmanifest' = 'application/manifest+json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.ico'  = 'image/x-icon'
    '.woff2'= 'font/woff2'
    '.woff' = 'font/woff'
    '.ttf'  = 'font/ttf'
    '.mp3'  = 'audio/mpeg'
    '.wav'  = 'audio/wav'
    '.ogg'  = 'audio/ogg'
    '.glb'  = 'model/gltf-binary'
    '.gltf' = 'model/gltf+json'
    '.wasm' = 'application/wasm'
    '.txt'  = 'text/plain; charset=utf-8'
}

# Find Edge or Chrome for native app-window experience
$BrowserCandidates = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
)
$BrowserExe = $BrowserCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

$ProfileDir = Join-Path $env:LOCALAPPDATA 'FizikStudyo\BrowserProfile'
New-Item -ItemType Directory -Force -Path $ProfileDir | Out-Null

$BrowserProc = $null
if ($BrowserExe) {
    $Args = @(
        "--app=$Prefix",
        ('"--user-data-dir={0}"' -f $ProfileDir),
        "--disable-background-mode",
        "--window-size=1366,820",
        "--disable-features=TranslateUI"
    )
    if ($Kiosk) { $Args += "--start-fullscreen" }
    $BrowserProc = Start-Process -FilePath $BrowserExe -ArgumentList $Args -PassThru
} else {
    $Listener.Close()
    $Instance.Dispose()
    # The local browser bundle can run without a background HTTP server.
    Start-Process -FilePath (Join-Path $WebRoot 'index.html')
    return
}

try {
    while ($Listener.IsListening) {
        $Async = $Listener.BeginGetContext($null, $null)
        while (-not $Async.AsyncWaitHandle.WaitOne(250)) {
            if ($BrowserProc.HasExited) {
                break
            }
        }
        if ($BrowserProc.HasExited) {
            break
        }
        if (-not $Async.IsCompleted) { continue }
        $Ctx = $Listener.EndGetContext($Async)
        try {
            $RawPath = $Ctx.Request.Url.AbsolutePath
            $Rel = [System.Uri]::UnescapeDataString($RawPath.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($Rel)) { $Rel = 'index.html' }
            $Rel = $Rel -replace '/', '\'
            $FullPath = [System.IO.Path]::GetFullPath((Join-Path $WebRoot $Rel))
            if (-not $FullPath.StartsWith(($WebRoot + '\'), [System.StringComparison]::OrdinalIgnoreCase)) {
                $Ctx.Response.StatusCode = 403
                $Ctx.Response.Close()
                continue
            }
            if (Test-Path $FullPath -PathType Container) {
                $FullPath = Join-Path $FullPath 'index.html'
            }
            if (-not (Test-Path $FullPath -PathType Leaf)) {
                $Ctx.Response.StatusCode = 404
                $Ctx.Response.Close()
                continue
            }
            $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
            $Ctx.Response.ContentType = if ($MimeMap.ContainsKey($Ext)) { $MimeMap[$Ext] } else { 'application/octet-stream' }
            $Ctx.Response.AddHeader('Cache-Control', 'no-cache')
            $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
            $Ctx.Response.ContentLength64 = $Bytes.Length
            $Ctx.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
            $Ctx.Response.OutputStream.Close()
        } catch {
            try { $Ctx.Response.Close() } catch {}
        }
    }
} finally {
    try { $Listener.Stop() } catch {}
    try { $Listener.Close() } catch {}
    $Instance.Dispose()
}
"""

LAUNCHER_VBS = '''Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & dir & "\\launcher.ps1"""
shell.Run cmd, 0, False
'''

LAUNCHER_BAT = """@echo off
chcp 65001 >nul
start "" wscript.exe "%~dp0Fizik-Studyo.vbs"
"""

SHORTCUT_PS1 = r"""$AppRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$WshShell = New-Object -ComObject WScript.Shell
$Desktop = [Environment]::GetFolderPath('Desktop')
$StartMenu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Fizik Stüdyo.lnk'
$IconPath = Join-Path $AppRoot 'app\favicon.ico'
$Target = Join-Path $AppRoot 'Fizik-Studyo.vbs'

foreach ($LnkPath in @((Join-Path $Desktop 'Fizik Stüdyo.lnk'), $StartMenu)) {
    $Shortcut = $WshShell.CreateShortcut($LnkPath)
    $Shortcut.TargetPath = 'wscript.exe'
    $Shortcut.Arguments = "`"$Target`""
    $Shortcut.WorkingDirectory = $AppRoot
    if (Test-Path $IconPath) { $Shortcut.IconLocation = "$IconPath,0" }
    $Shortcut.Description = 'Fizik Stüdyo — MEB TYMM İnteraktif Fizik Laboratuvarı'
    $Shortcut.Save()
}
Write-Host 'Masaüstü ve Başlat Menüsü kısayolları oluşturuldu.' -ForegroundColor Green
"""

README_TXT = """Fizik Stüdyo — Windows Çevrimdışı Masaüstü Uygulaması
=====================================================

Kurulum ve Çalıştırma:
1. Bu klasörü bilgisayarınızda kalıcı bir yere çıkarın (ör. C:\\Fizik-Studyo).
2. 'Fizik-Studyo.bat' veya 'Fizik-Studyo.vbs' dosyasına çift tıklayın.
   Uygulama, Microsoft Edge veya Google Chrome uygulama penceresinde tam çevrimdışı açılır.
   İkisi de yoksa index.html dosyası varsayılan tarayıcıda açılır.
3. Masaüstü ve Başlat Menüsü kısayolu oluşturmak için 'Masaustu-Kisayolu-Olustur.bat' dosyasını çalıştırabilirsiniz.

Edge ve Chrome ile uygulama tek örnek olarak localhost:18746 üzerinde çalışır. Önceki rastgele bağlantı
noktalarındaki tarayıcı kayıtları bu adrese otomatik taşınmaz.

Akıllı Tahta Tam Ekran Modu:
PowerShell ile 'launcher.ps1 -Kiosk' komutuyla tam ekran başlatılabilir.
"""

SHORTCUT_BAT = """@echo off
chcp 65001 >nul
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0create-shortcut.ps1"
pause
"""


def collect_app_files() -> list[tuple[Path, str]]:
    files: list[tuple[Path, str]] = []
    for rel in PUBLIC_FILES:
        src = ROOT / rel
        if src.is_file():
            files.append((src, rel))
    for dirname in PUBLIC_DIRS:
        base = ROOT / dirname
        if not base.is_dir():
            continue
        for root, dirs, names in os.walk(base):
            dirs[:] = sorted(d for d in dirs if not d.startswith('.') and d != '__pycache__')
            for name in sorted(names):
                if name.startswith('.') or DUP_COPY_RE.search(name):
                    continue
                src = Path(root) / name
                rel = src.relative_to(ROOT).as_posix()
                files.append((src, rel))
    return files


def main() -> None:
    pkg = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))
    version = pkg['version']
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = OUT_DIR / f'Fizik-Studyo-{version}-Windows-Portable.zip'
    prefix = f'Fizik-Studyo-{version}-Windows'

    app_files = collect_app_files()
    print(f'Collecting {len(app_files)} application files for Windows {version}...')

    with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr(f'{prefix}/launcher.ps1', LAUNCHER_PS1.encode('utf-8-sig'))
        zf.writestr(f'{prefix}/Fizik-Studyo.vbs', LAUNCHER_VBS.encode('utf-8'))
        zf.writestr(f'{prefix}/Fizik-Studyo.bat', LAUNCHER_BAT.encode('utf-8'))
        zf.writestr(f'{prefix}/create-shortcut.ps1', SHORTCUT_PS1.encode('utf-8-sig'))
        zf.writestr(f'{prefix}/Masaustu-Kisayolu-Olustur.bat', SHORTCUT_BAT.encode('utf-8'))
        zf.writestr(f'{prefix}/OKU-BENI.txt', README_TXT.encode('utf-8'))
        for src, rel in app_files:
            zf.write(src, f'{prefix}/app/{rel}')

    digest = sha256(zip_path.read_bytes()).hexdigest()
    (OUT_DIR / 'SHA256SUMS.txt').write_text(f'{digest}  {zip_path.name}\n', encoding='utf-8')
    size_mb = zip_path.stat().st_size / (1024 * 1024)
    print(f'Built Windows package: {zip_path} ({size_mb:.1f} MiB)')


if __name__ == '__main__':
    main()
