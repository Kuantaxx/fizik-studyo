#!/usr/bin/env python3
"""Offline Android Kotlin WebView project generator & packager for Fizik Stüdyo.

Produces:
  - android/ (complete Android Studio / Gradle Kotlin project with bundled offline assets)
  - dist/android/Fizik-Studyo-<version>-Android-Project.zip
  - dist/android/SHA256SUMS.txt

Uses AndroidX WebViewAssetLoader so ES modules, Canvas 2D, Three.js WebGL, audio,
and all simulations + Deneyap Atölyesi run 100% offline over HTTPS origin
(https://appassets.androidplatform.net/assets/www/index.html) without file:// CORS limits.
"""

from __future__ import annotations

from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent.parent
ANDROID_DIR = ROOT / 'android'
OUT_DIR = ROOT / 'dist' / 'android'

PUBLIC_FILES = [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'favicon.ico',
    'robots.txt',
]
PUBLIC_DIRS = ['assets', 'css', 'data', 'src', 'vendor']
DUP_COPY_RE = re.compile(r' 2\.[^/]+$')

SETTINGS_GRADLE = """pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "FizikStudyo"
include(":app")
"""

ROOT_BUILD_GRADLE = """plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
"""

GRADLE_PROPERTIES = """org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
"""

APP_BUILD_GRADLE_TMPL = """plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "tr.edu.fizikstudyo"
    compileSdk = 34

    defaultConfig {
        applicationId = "tr.edu.fizikstudyo"
        minSdk = 24
        targetSdk = 34
        versionCode = __VERSION_CODE__
        versionName = "__VERSION_NAME__"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    androidResources {
        noCompress += listOf("glb", "gltf", "mp3", "wav", "ogg", "woff2", "wasm")
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
"""

ANDROID_MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />
    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.FizikStudyo">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|smallestScreenSize"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
"""

STRINGS_XML = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Fizik Stüdyo</string>
</resources>
"""

STYLES_XML = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.FizikStudyo" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:statusBarColor">#0f172a</item>
        <item name="android:navigationBarColor">#0f172a</item>
        <item name="android:windowBackground">#0f172a</item>
    </style>
</resources>
"""

IC_LAUNCHER_XML = """<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="#0F766E" android:pathData="M0,0h108v108h-108z"/>
    <path android:fillColor="#00000000" android:strokeColor="#FFFFFF" android:strokeWidth="4"
        android:pathData="M54,24a30,12 0 1,0 0.1,0z"/>
    <path android:fillColor="#00000000" android:strokeColor="#BAE6FD" android:strokeWidth="4"
        android:pathData="M34,34a30,12 60 1,0 40,40a30,12 60 1,0 -40,-40z"/>
    <path android:fillColor="#FACC15" android:pathData="M54,46a8,8 0 1,0 0.1,0z"/>
</vector>
"""

MAIN_ACTIVITY_KT = """package tr.edu.fizikstudyo

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import androidx.activity.result.contract.ActivityResultContracts
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val site = "https://appassets.androidplatform.net"
    private var cameraRequest: PermissionRequest? = null
    private var fileRequest: ValueCallback<Array<Uri>>? = null

    private val cameraPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { allowed ->
        val request = cameraRequest
        cameraRequest = null
        if (allowed) request?.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
        else request?.deny()
    }

    private val openFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = fileRequest
        fileRequest = null
        val uri = result.data?.data
        if (result.resultCode == RESULT_OK && uri != null && uri.scheme == "content") {
            callback?.onReceiveValue(arrayOf(uri))
        } else {
            callback?.onReceiveValue(null)
        }
    }

    private inner class StudioChromeClient : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest) {
            if (request.origin.toString().trimEnd('/') != site || cameraRequest != null ||
                PermissionRequest.RESOURCE_VIDEO_CAPTURE !in request.resources) {
                request.deny()
                return
            }
            cameraRequest = request
            cameraPermission.launch(Manifest.permission.CAMERA)
        }

        override fun onPermissionRequestCanceled(request: PermissionRequest) {
            if (cameraRequest === request) cameraRequest = null
        }

        override fun onShowFileChooser(
            view: WebView, callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams
        ): Boolean {
            if (view.url?.startsWith("$site/assets/www/") != true || fileRequest != null) return false
            val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = if (params.acceptTypes.any { it.startsWith("video/") }) "video/*" else "*/*"
            }
            fileRequest = callback
            try {
                openFile.launch(picker)
            } catch (_: ActivityNotFoundException) {
                fileRequest = null
                callback.onReceiveValue(null)
            }
            return true
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        insetsController.hide(WindowInsetsCompat.Type.statusBars())

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.cacheMode = WebSettings.LOAD_DEFAULT

            webChromeClient = StudioChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }
        }

        setContentView(webView)
        webView.loadUrl("$site/assets/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    override fun onDestroy() {
        fileRequest?.onReceiveValue(null)
        fileRequest = null
        cameraRequest?.deny()
        cameraRequest = null
        webView.destroy()
        super.onDestroy()
    }
}
"""

PROGUARD_RULES = """# Fizik Stüdyo WebView rules
-keep class tr.edu.fizikstudyo.** { *; }
"""

README_ANDROID = """# Fizik Stüdyo — Android Uygulaması (Çevrimdışı)

Simülasyonlar ve Deneyap Atölyesi yerel WebView içinde çalışır. Kamera yalnızca kullanıcı izin verirse açılır. Video ve JSON içe aktarma Android belge seçicisini kullanır.

Git deposundan derliyorsanız proje kökünde önce `npm ci`, ardından `npm run build` ve `npm run build:android` çalıştırın. Son komut Android kaynaklarını ve web içeriğini yeniden üretir. Kalıcı şablon düzenlemelerini `scripts/build_android.py` içinde yapın. Hazır Android proje ZIP dosyası web içeriğini zaten içerir.

## APK Derleme Seçenekleri
1. **Android Studio (Önerilen):** `android/` klasörünü Android Studio ile açın ve **Build > Build Bundle(s) / APK(s) > Build APK(s)** seçin.
2. **Komut Satırı (Gradle kuruluysa):**
   ```bash
   cd android
   gradle assembleDebug
   # APK: app/build/outputs/apk/debug/app-debug.apk
   ```
3. **GitHub Actions (Otomatik):** Bir `v*` etiketi gönderdiğinizde veya elle başlattığınızda `.github/workflows/build-apps.yml` iş akışı Android debug APK, Pardus `.deb` ve Windows `.zip` paketlerini otomatik derler.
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


def version_to_code(ver: str) -> int:
    if not re.fullmatch(r'[0-9]+[.][0-9]+[.][0-9]+', ver):
        raise ValueError(f'Expected major.minor.patch, got {ver}')
    major, minor, patch = map(int, ver.split('.'))
    code = major * 1_000_000 + minor * 1000 + patch
    if minor >= 1000 or patch >= 1000 or not 1 <= code <= 2_100_000_000:
        raise ValueError(f'Android version out of range: {ver}')
    return code


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding='utf-8')


def main() -> None:
    pkg = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))
    version = pkg['version']
    vcode = version_to_code(version)

    www_dir = ANDROID_DIR / 'app' / 'src' / 'main' / 'assets' / 'www'
    if www_dir.exists():
        shutil.rmtree(www_dir)
    www_dir.mkdir(parents=True, exist_ok=True)

    write_text(ANDROID_DIR / 'settings.gradle.kts', SETTINGS_GRADLE)
    write_text(ANDROID_DIR / 'build.gradle.kts', ROOT_BUILD_GRADLE)
    write_text(ANDROID_DIR / 'gradle.properties', GRADLE_PROPERTIES)
    write_text(
        ANDROID_DIR / 'app' / 'build.gradle.kts',
        APP_BUILD_GRADLE_TMPL.replace('__VERSION_CODE__', str(vcode)).replace('__VERSION_NAME__', version),
    )
    write_text(ANDROID_DIR / 'app' / 'proguard-rules.pro', PROGUARD_RULES)
    write_text(ANDROID_DIR / 'app' / 'src' / 'main' / 'AndroidManifest.xml', ANDROID_MANIFEST)
    write_text(ANDROID_DIR / 'app' / 'src' / 'main' / 'res' / 'values' / 'strings.xml', STRINGS_XML)
    write_text(ANDROID_DIR / 'app' / 'src' / 'main' / 'res' / 'values' / 'styles.xml', STYLES_XML)
    write_text(ANDROID_DIR / 'app' / 'src' / 'main' / 'res' / 'drawable' / 'ic_launcher.xml', IC_LAUNCHER_XML)
    write_text(
        ANDROID_DIR / 'app' / 'src' / 'main' / 'java' / 'tr' / 'edu' / 'fizikstudyo' / 'MainActivity.kt',
        MAIN_ACTIVITY_KT,
    )
    write_text(ANDROID_DIR / 'README.md', README_ANDROID)

    app_files = collect_app_files()
    print(f'Syncing {len(app_files)} application files into android/app/src/main/assets/www...')
    for src, rel in app_files:
        dst = www_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = OUT_DIR / f'Fizik-Studyo-{version}-Android-Project.zip'
    prefix = f'Fizik-Studyo-{version}-Android'
    with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, dirs, names in os.walk(ANDROID_DIR):
            dirs[:] = sorted(d for d in dirs if d not in {'.gradle', 'build', '.idea'})
            for name in sorted(names):
                if name.startswith('.'):
                    continue
                src = Path(root) / name
                rel = src.relative_to(ANDROID_DIR).as_posix()
                zf.write(src, f'{prefix}/{rel}')

    digest = sha256(zip_path.read_bytes()).hexdigest()
    (OUT_DIR / 'SHA256SUMS.txt').write_text(f'{digest}  {zip_path.name}\n', encoding='utf-8')
    size_mb = zip_path.stat().st_size / (1024 * 1024)
    print(f'Built Android project package: {zip_path} ({size_mb:.1f} MiB)')


if __name__ == '__main__':
    main()
