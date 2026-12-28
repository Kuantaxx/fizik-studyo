import { showLocation } from './locations.js';
import { studioSet } from './studio_sets.js';
import { milledBox, benchInsert, finishStock } from './studio_finish.js';
/**
 * TYMM Fizik Laboratuvarı v2 — Museum-Grade Architectural 3D WebGL Spatial Engine
 * Procedural Studio PMREM Environment, Honed Terrazzo/Slate Pedestal Stage,
 * 3-Point + Warm Rim Studio Lighting, and Reusable PBR Apparatus Helpers.
 */

import { visibleOnScreen } from './screen_visibility.js';
import { clamp } from './math.js';
import { ensureThree, getThree } from './three_loader.js';
import { detectDevicePerfProfile } from './city_webgl/smartboard_and_touch.js';
import { drawRichText, measureRichText } from './canvas2d.js';
import { getStudioTheme } from './design_tokens.js';
import {
  getMachineFinishTexture,
  buildStudioLightroomCanvas,
  applyMachineCutawayCapPatch,
  addCornerBolts
} from './machine_pbr.js';

const THEME_CONFIGS = {
  'phet-light': {
    floorTint: 0xf4f7fb, rimTint: 0x94a3b8,
    gridMajor: 0x64748b, gridMinor: 0x94a3b8, gridOpacity: 0.20,
    hemiSky: 0xffffff, hemiGround: 0xcbd5e1, hemiInt: 0.92,
    keyColor: 0xfffaf0, keyInt: 1.75, fillColor: 0xdbeafe, fillInt: 0.72,
    rimColor: 0xfde68a, rimInt: 0.55, exposure: 1.08
  },
  daylight: {
    floorTint: 0xfafaf8, rimTint: 0x94a3b8,
    gridMajor: 0x64748b, gridMinor: 0xa1a1aa, gridOpacity: 0.18,
    hemiSky: 0xffffff, hemiGround: 0xd4d4d8, hemiInt: 0.96,
    keyColor: 0xfffbf2, keyInt: 1.80, fillColor: 0xe0f2fe, fillInt: 0.70,
    rimColor: 0xfef3c7, rimInt: 0.52, exposure: 1.06
  },
  nordic: {
    floorTint: 0xf1f5f9, rimTint: 0x8fa0b5,
    gridMajor: 0x64748b, gridMinor: 0x94a3b8, gridOpacity: 0.19,
    hemiSky: 0xf8fafc, hemiGround: 0xcbd5e1, hemiInt: 0.92,
    keyColor: 0xf8fafc, keyInt: 1.72, fillColor: 0xcfe4ff, fillInt: 0.78,
    rimColor: 0xfde68a, rimInt: 0.50, exposure: 1.08
  },
  sepia: {
    floorTint: 0xf8f3e6, rimTint: 0xa89882,
    gridMajor: 0x8c7b65, gridMinor: 0xb8a992, gridOpacity: 0.20,
    hemiSky: 0xfffbf0, hemiGround: 0xd6c7b2, hemiInt: 0.94,
    keyColor: 0xfff3d6, keyInt: 1.78, fillColor: 0xe7dfd1, fillInt: 0.68,
    rimColor: 0xfbbf24, rimInt: 0.56, exposure: 1.06
  },
  projector: {
    floorTint: 0xffffff, rimTint: 0x94a3b8,
    gridMajor: 0x475569, gridMinor: 0x94a3b8, gridOpacity: 0.22,
    hemiSky: 0xffffff, hemiGround: 0xe2e8f0, hemiInt: 1.02,
    keyColor: 0xffffff, keyInt: 1.85, fillColor: 0xe2e8f0, fillInt: 0.74,
    rimColor: 0xfde68a, rimInt: 0.48, exposure: 1.05
  },
  'okul-lab': {
    floorTint: 0xdce9e7, rimTint: 0x4a8785,
    gridMajor: 0x4f8183, gridMinor: 0x9bb7b7, gridOpacity: 0.16,
    hemiSky: 0xf5fdfc, hemiGround: 0xc5d3d3, hemiInt: 1.0,
    keyColor: 0xffffff, keyInt: 1.82, fillColor: 0xe6f4f1, fillInt: 0.78,
    rimColor: 0xfde68a, rimInt: 0.45, exposure: 1.05
  },
  'phet-dark': {
    floorTint: 0x1b263b, rimTint: 0x475569,
    gridMajor: 0x475569, gridMinor: 0x263449, gridOpacity: 0.26,
    hemiSky: 0xdbeafe, hemiGround: 0x1e293b, hemiInt: 0.78,
    keyColor: 0xfff8ed, keyInt: 1.85, fillColor: 0x93c5fd, fillInt: 0.72,
    rimColor: 0xfbbf24, rimInt: 0.75, exposure: 1.14
  },
  blueprint: {
    floorTint: 0x132b4f, rimTint: 0x3b82f6,
    gridMajor: 0x3b82f6, gridMinor: 0x1e3a5f, gridOpacity: 0.30,
    hemiSky: 0xbfdbfe, hemiGround: 0x172554, hemiInt: 0.80,
    keyColor: 0xf0f9ff, keyInt: 1.82, fillColor: 0x60a5fa, fillInt: 0.78,
    rimColor: 0xfcd34d, rimInt: 0.70, exposure: 1.14
  },
  chalkboard: {
    floorTint: 0x1c352a, rimTint: 0x4b7060,
    gridMajor: 0x4b7060, gridMinor: 0x264437, gridOpacity: 0.26,
    hemiSky: 0xecfdf5, hemiGround: 0x1a2e25, hemiInt: 0.82,
    keyColor: 0xfffbeb, keyInt: 1.82, fillColor: 0xa7f3d0, fillInt: 0.66,
    rimColor: 0xfbbf24, rimInt: 0.72, exposure: 1.14
  },
  obsidian: {
    floorTint: 0x23252c, rimTint: 0x52525b,
    gridMajor: 0x52525b, gridMinor: 0x27272a, gridOpacity: 0.25,
    hemiSky: 0xe4e4e7, hemiGround: 0x18181b, hemiInt: 0.76,
    keyColor: 0xfff7ed, keyInt: 1.86, fillColor: 0xbcd4f5, fillInt: 0.68,
    rimColor: 0xf59e0b, rimInt: 0.76, exposure: 1.15
  },
  midnight: {
    floorTint: 0x1a1c24, rimTint: 0x4b5563,
    gridMajor: 0x4b5563, gridMinor: 0x232733, gridOpacity: 0.26,
    hemiSky: 0xdbeafe, hemiGround: 0x111827, hemiInt: 0.76,
    keyColor: 0xfff8eb, keyInt: 1.88, fillColor: 0x93c5fd, fillInt: 0.70,
    rimColor: 0xfbbf24, rimInt: 0.78, exposure: 1.16
  },
  'monochrome-pure': {
    floorTint: 0x1c1c21, rimTint: 0x71717a,
    gridMajor: 0x71717a, gridMinor: 0x27272a, gridOpacity: 0.26,
    hemiSky: 0xffffff, hemiGround: 0x18181b, hemiInt: 0.80,
    keyColor: 0xffffff, keyInt: 1.90, fillColor: 0xd4d4d8, fillInt: 0.72,
    rimColor: 0xe4e4e7, rimInt: 0.75, exposure: 1.14
  },
  'cyber-matrix': {
    floorTint: 0x102619, rimTint: 0x34d399,
    gridMajor: 0x10b981, gridMinor: 0x0f2f1e, gridOpacity: 0.28,
    hemiSky: 0xd1fae5, hemiGround: 0x062013, hemiInt: 0.78,
    keyColor: 0xf0fdf4, keyInt: 1.84, fillColor: 0x6ee7b7, fillInt: 0.70,
    rimColor: 0xfbbf24, rimInt: 0.72, exposure: 1.15
  },
  'amber-solar': {
    floorTint: 0x241d14, rimTint: 0xd97706,
    gridMajor: 0xb45309, gridMinor: 0x382a1a, gridOpacity: 0.26,
    hemiSky: 0xfef3c7, hemiGround: 0x1f170e, hemiInt: 0.80,
    keyColor: 0xfff7ed, keyInt: 1.88, fillColor: 0xfde68a, fillInt: 0.66,
    rimColor: 0xf59e0b, rimInt: 0.82, exposure: 1.15
  },
  'tokyo-night': {
    floorTint: 0x1a1833, rimTint: 0x8b5cf6,
    gridMajor: 0x7c3aed, gridMinor: 0x252147, gridOpacity: 0.28,
    hemiSky: 0xede9fe, hemiGround: 0x16132b, hemiInt: 0.80,
    keyColor: 0xf8fafc, keyInt: 1.85, fillColor: 0xa78bfa, fillInt: 0.74,
    rimColor: 0xfbbf24, rimInt: 0.76, exposure: 1.15
  },
  'academic-crimson': {
    floorTint: 0x29131a, rimTint: 0xe11d48,
    gridMajor: 0xbe123c, gridMinor: 0x3d1924, gridOpacity: 0.26,
    hemiSky: 0xffe4e6, hemiGround: 0x210d13, hemiInt: 0.78,
    keyColor: 0xfff5f5, keyInt: 1.86, fillColor: 0xfda4af, fillInt: 0.68,
    rimColor: 0xfbbf24, rimInt: 0.78, exposure: 1.15
  }
};

export class LabViewport3D {
  constructor(container) {
    this.container = container;
    this.THREE = getThree();
    this._readyPromise = null;
    this.webglFailed = false;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.simRoot = null;
    this.theme = 'daylight';
    this.reducedMotion = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this._disposables = [];

    // Internal studio resources (persisted across sim clear(), cleaned on theme swap/dispose)
    this._pmremGenerator = null;
    this._envRT = null;
    this._envMode = null;
    this._machineScanRoot = null;
    this._renderOrderScannedFor = null;
    this._lastExplodeTs = 0;
    this._floorTextures = { light: null, dark: null };
    this._sharedTextures = {};
    this.stageGroup = null;
    this.stageFloor = null;
    this.stageRim = null;
    this._dragHandles = [];
    this._benchControls = [];
    this._benchMeta = null;
    this._activeDrag = null;
    this._hoverDrag = null;
    this.onHandleDrag = null;
    this.onHandleRelease = null;
    this.onHandleHover = null;
    this.showFBD = false;
    this._frameOffsetWorld = { x: 0, y: 0 };

    // Machine Skill + Anatomy Interactive 3D Inspection State (Explode / Cutaway / X-Ray)
    this._inspect = {
      explode: 0,
      explodeTarget: 0,
      cutaway: false,
      cutPos: 0.08,
      xray: false
    };
    this._cutPlane = null;
    this._cutUniform = null;
    this._inspectBarEl = null;
    this._explodeEntries = new Map();
    this._xrayEdges = [];
    this._xraySaved = new Map();
    this._autoContactAOs = [];
    this._shadowScanRoot = null;

    if (this.THREE && container) {
      this._initSafe();
    }
  }

  get isReady() {
    return Boolean(this.THREE && this.simRoot && this.renderer);
  }

  _initSafe() {
    if (this.isReady) return true;
    if (!this.THREE || !this.container) return false;
    try {
      this._init();
      this.webglFailed = false;
      return Boolean(this.simRoot);
    } catch (err) {
      console.warn('3D WebGL context unavailable; falling back to 2D-only mode:', err);
      this.webglFailed = true;
      this.renderer = null;
      this.scene = null;
      this.simRoot = null;
      return false;
    }
  }

  async ensureReady(container = this.container) {
    if (container) this.container = container;
    if (this.isReady) return this;
    if (this.webglFailed || !this.container) return null;
    if (this._readyPromise) return this._readyPromise;
    this._readyPromise = ensureThree()
      .then((THREE) => {
        if (!THREE) return null;
        this.THREE = THREE;
        if (!this.isReady && this.container) {
          if (!this._initSafe()) return null;
          if (this.theme) this.setTheme(this.theme);
          if (this.controls) this.controls.enableDamping = !this.reducedMotion;
        }
        return this.isReady ? this : null;
      })
      .finally(() => {
        this._readyPromise = null;
      });
    return this._readyPromise;
  }

  _init() {
    const THREE = this.THREE;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 120);
    this.camera.position.set(5.6, 4.0, 6.8);

    const perf = detectDevicePerfProfile();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !perf.isPhone,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perf.maxDpr || 2));
    this.renderer.shadowMap.enabled = perf.shadowsEnabled !== false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this._onQualityChange = () => {
      if (!this.renderer) return;
      const next = detectDevicePerfProfile();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, next.maxDpr || 2));
      this.renderer.shadowMap.enabled = next.shadowsEnabled !== false;
      this.renderer.shadowMap.needsUpdate = true;
      this.render();
    };
    window.addEventListener('fizik:3d-quality-changed', this._onQualityChange);
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    if ('outputColorSpace' in this.renderer && THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in this.renderer && THREE.sRGBEncoding) {
      this.renderer.outputEncoding = THREE.sRGBEncoding;
    }
    this.container.appendChild(this.renderer.domElement);
    this._contextLost = false;
    this._onContextLost = (ev) => {
      ev.preventDefault();
      this._contextLost = true;
      console.warn('WebGL bağlamı kaybedildi; geri yükleme bekleniyor.');
    };
    this._onContextRestored = () => {
      this._contextLost = false;
      this._envMode = null;
      this._resizeKey = null;
      this.setTheme(this.theme);
      this.render();
      if (typeof this.onControlsChange === 'function') this.onControlsChange();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored, false);
    this._cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e5);
    this._cutUniform = { value: new THREE.Vector4(0, 0, -1, 1e5) };
    this._bindDragEvents();
    this._mountInspectToolbar();

    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.minDistance = 2.5;
      this.controls.maxDistance = 24;
      this.controls.target.set(0, 0.6, 0);
      this.controls.update();
      this.controls.addEventListener('change', () => {
        if (typeof this.onControlsChange === 'function') this.onControlsChange();
      });
    }

    // 3-Point + Warm Rim Architectural Studio Lighting
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.94);

    this.key = new THREE.DirectionalLight(0xfffbf2, 1.80);
    this.key.position.set(-5.8, 9.5, 6.2);
    this.key.castShadow = true;
    const isLowPower = typeof window !== 'undefined' && (
      window.matchMedia?.('(pointer: coarse)').matches ||
      Math.min(window.innerWidth || 1280, window.innerHeight || 800) < 768 ||
      (typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    );
    const shadowSize = isLowPower ? 1024 : 2048;
    this.key.shadow.mapSize.set(shadowSize, shadowSize);
    this.key.shadow.camera.near = 1.0;
    this.key.shadow.camera.far = 26.0;
    this.key.shadow.camera.left = -6.5;
    this.key.shadow.camera.right = 6.5;
    this.key.shadow.camera.top = 6.5;
    this.key.shadow.camera.bottom = -6.5;
    this.key.shadow.bias = -0.00035;
    if ('normalBias' in this.key.shadow) {
      this.key.shadow.normalBias = 0.022;
    }
    this.key.shadow.radius = 2.0;

    this.fill = new THREE.DirectionalLight(0xdbeafe, 0.72);
    this.fill.position.set(7, 4.5, 3);

    this.rim = new THREE.DirectionalLight(0xfde68a, 0.58);
    this.rim.position.set(3.8, 5.8, -7.2);

    this.scene.add(this.hemi, this.key, this.fill, this.rim);

    // Architectural Studio Pedestal Stage + Calibration Grid
    this._buildStudioStage();

    this.simRoot = new THREE.Group();
    this.scene.add(this.simRoot);
    this.setTheme(this.theme);
  }

  _applyColorSpace(tex) {
    const THREE = this.THREE;
    if (!tex || !THREE) return tex;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if ('encoding' in tex && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  /**
   * Procedural Equirectangular Studio Softbox + Sky Dome Environment (100% offline).
   * Safely guarded for THREE.PMREMGenerator.
   */
  _updateEnvironment(isLight) {
    const THREE = this.THREE;
    if (!this.scene || !this.renderer || !THREE) return;
    const mode = isLight ? 'light' : 'dark';
    if (this._envMode === mode && this.scene.environment) return;

    const canvas = buildStudioLightroomCanvas(isLight);
    if (!canvas) return;

    const srcTex = new THREE.CanvasTexture(canvas);
    srcTex.mapping = THREE.EquirectangularReflectionMapping;
    this._applyColorSpace(srcTex);

    if (typeof THREE.PMREMGenerator === 'function') {
      try {
        if (!this._pmremGenerator) {
          this._pmremGenerator = new THREE.PMREMGenerator(this.renderer);
          if (typeof this._pmremGenerator.compileEquirectangularShader === 'function') {
            this._pmremGenerator.compileEquirectangularShader();
          }
        }
        const nextRT = this._pmremGenerator.fromEquirectangular(srcTex);
        srcTex.dispose();

        if (this._envRT && typeof this._envRT.dispose === 'function') {
          this._envRT.dispose();
        }
        this._envRT = nextRT;
        this.scene.environment = nextRT.texture;
        this._envMode = mode;
        return;
      } catch (err) {
        console.warn('PMREM environment generation fell back cleanly:', err);
      }
    }

    if (this._envRT && typeof this._envRT.dispose === 'function') {
      this._envRT.dispose();
    }
    this._envRT = srcTex;
    this.scene.environment = srcTex;
    this._envMode = mode;
  }

  /**
   * Procedural Honed Terrazzo / Slate Studio Pedestal Floor Texture (100% offline).
   */
  _getStageFloorTexture(isLight) {
    const key = isLight ? 'light' : 'dark';
    if (this._floorTextures[key]) return this._floorTextures[key];
    if (typeof document === 'undefined') return null;

    const THREE = this.THREE;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const cx = size * 0.5;
    const cy = size * 0.5;

    // 1. Base radial stone wash (subtle spotlight pool in center)
    const baseGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.52);
    if (isLight) {
      baseGrad.addColorStop(0.0, '#fcfcfb');
      baseGrad.addColorStop(0.62, '#f2f1ed');
      baseGrad.addColorStop(1.0, '#e3e5e8');
    } else {
      baseGrad.addColorStop(0.0, '#c8d0dc');
      baseGrad.addColorStop(0.62, '#aeb8c7');
      baseGrad.addColorStop(1.0, '#8894a6');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // 2. Deterministic seeded terrazzo / honed mineral aggregate flecks
    let seed = isLight ? 1337 : 7331;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.6 + rand() * 1.9;
      const tone = rand();
      if (isLight) {
        ctx.fillStyle = tone > 0.65
          ? `rgba(148, 163, 184, ${(0.05 + rand() * 0.08).toFixed(3)})`
          : tone > 0.3
            ? `rgba(203, 213, 225, ${(0.08 + rand() * 0.09).toFixed(3)})`
            : `rgba(255, 255, 255, ${(0.12 + rand() * 0.12).toFixed(3)})`;
      } else {
        ctx.fillStyle = tone > 0.65
          ? `rgba(255, 255, 255, ${(0.05 + rand() * 0.07).toFixed(3)})`
          : tone > 0.3
            ? `rgba(15, 23, 42, ${(0.08 + rand() * 0.09).toFixed(3)})`
            : `rgba(148, 163, 184, ${(0.06 + rand() * 0.07).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Concentric hairline architectural calibration rings
    const ringColor = isLight ? 'rgba(71, 85, 105, 0.14)' : 'rgba(226, 232, 240, 0.16)';
    const ringAccent = isLight ? 'rgba(71, 85, 105, 0.22)' : 'rgba(226, 232, 240, 0.26)';
    const radii = [56, 112, 168, 224, 246];
    radii.forEach((rad, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = idx === radii.length - 1 ? ringAccent : ringColor;
      ctx.lineWidth = idx === radii.length - 1 ? 1.4 : 0.9;
      ctx.stroke();
    });

    // 4. Subtle radial degree tick marks around outer calibration track
    ctx.strokeStyle = ringColor;
    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const major = deg % 45 === 0;
      const r0 = major ? 214 : 220;
      const r1 = 224;
      ctx.lineWidth = major ? 1.2 : 0.75;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // 5. Fine center crosshair reticle
    ctx.strokeStyle = ringAccent;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    this._applyColorSpace(tex);
    if (this.renderer && this.renderer.capabilities && typeof this.renderer.capabilities.getMaxAnisotropy === 'function') {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._floorTextures[key] = tex;
    return tex;
  }

  /**
   * Procedural Oiled Walnut Wood Texture for Studio Benches & PBR Presets.
   */
  _getWalnutTexture() {
    if (this._sharedTextures.walnut) return this._sharedTextures.walnut;
    if (typeof document === 'undefined') return null;

    const THREE = this.THREE;
    // One continuous veneer per bench. Periodic grain prevents a seam on wrapped faces.
    const canvas = document.createElement('canvas');
    const w = canvas.width = 1024;
    const h = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const pixels = ctx.createImageData(w, h);
    let seed = 491;
    for (let x = 0; x < w; x++) {
      const u = 2 * Math.PI * x / w;
      const bend = 3 * Math.sin(u) + 1.4 * Math.cos(2 * u);
      const drift = .7 * Math.sin(4 * u);
      for (let y = 0; y < h; y++) {
        const v = 2 * Math.PI * y / h;
        const grain = v + (bend * Math.sin(3 * v) + drift * Math.sin(8 * v + u)) * .012;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const tone = 5 * Math.sin(grain * 9) + 3 * Math.cos(grain * 25 + u)
          + 2 * Math.sin(121 * grain) + 9 * (seed / 4294967296 - .5);
        const i = (y * w + x) * 4;
        pixels.data[i] = 96 + tone;
        pixels.data[i + 1] = 68 + tone * .83;
        pixels.data[i + 2] = 50 + tone * .62;
        pixels.data[i + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    this._applyColorSpace(tex);
    if (this.renderer && this.renderer.capabilities && typeof this.renderer.capabilities.getMaxAnisotropy === 'function') {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._sharedTextures.walnut = tex;
    return tex;
  }

  _makeCachedCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
    if (this._sharedTextures[key]) return this._sharedTextures[key];
    if (typeof document === 'undefined') return null;
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    this._applyColorSpace(tex);
    if (this.renderer?.capabilities?.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._sharedTextures[key] = tex;
    return tex;
  }

  _getRulerTexture() {
    return this._makeCachedCanvasTex('ruler', 1024, 96, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, h - 4, w, 4);
      const totalMm = 100;
      ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let i = 0; i <= totalMm; i++) {
        const x = (i / totalMm) * w;
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0 && !isMajor;
        const tickH = isMajor ? 34 : isMid ? 22 : 12;
        ctx.fillStyle = isMajor ? '#0f172a' : '#334155';
        ctx.fillRect(x - (isMajor ? 1.8 : 0.9), 4, isMajor ? 3.6 : 1.8, tickH);
        if (isMajor && i > 0 && i < totalMm) {
          ctx.fillText(`${i}`, x, h - 10);
        }
      }
    });
  }

  _getBeakerScaleTexture() {
    return this._makeCachedCanvasTex('beakerTicks', 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.font = 'bold 16px ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      for (let i = 1; i <= 9; i++) {
        const y = h - (i / 10) * (h - 24) - 12;
        const major = i % 2 === 0;
        ctx.lineWidth = major ? 3 : 1.8;
        ctx.beginPath();
        ctx.moveTo(w * 0.36, y);
        ctx.lineTo(w * (major ? 0.56 : 0.48), y);
        ctx.stroke();
        if (major) ctx.fillText(`${i * 25}`, w * 0.59, y);
      }
    });
  }

  _getBuildingFacadeTexture() {
    return this._makeCachedCanvasTex('facade', 256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, w, h);
      const floors = 8;
      const cols = 4;
      const fh = h / floors;
      const cw = w / cols;
      for (let r = 0; r < floors; r++) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, r * fh, w, 9);
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + 9;
          const wy = r * fh + 14;
          const ww = cw - 18;
          const wh = fh - 22;
          const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          g.addColorStop(0, '#38bdf8');
          g.addColorStop(0.6, '#1e3a5f');
          g.addColorStop(1, '#0f172a');
          ctx.fillStyle = g;
          ctx.fillRect(wx, wy, ww, wh);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.strokeRect(wx, wy, ww, wh);
        }
      }
    });
  }

  _getDialGaugeTexture() {
    // Figma Design System: AnalogKadran 3D face texture (512x512 crisp radial ticks + color-coded scale arc)
    return this._makeCachedCanvasTex('dialFace', 512, 512, (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = w * 0.46;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.stroke();

      // Color-coded scale track arc matching Figma AnalogKadran (Emerald -> Amber -> Crimson)
      const aStart = Math.PI * 0.75;
      const aSpan = Math.PI * 1.5;
      const arcR = r * 0.84;
      const bands = [
        [0.0, 0.55, 'rgba(16, 185, 129, 0.38)'],
        [0.55, 0.80, 'rgba(245, 158, 11, 0.42)'],
        [0.80, 1.0, 'rgba(239, 68, 68, 0.55)']
      ];
      ctx.lineWidth = 22;
      ctx.lineCap = 'butt';
      for (const [u0, u1, col] of bands) {
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, aStart + u0 * aSpan, aStart + u1 * aSpan);
        ctx.stroke();
      }

      // Crisp radial major & minor ticks
      for (let i = 0; i <= 20; i++) {
        const a = aStart + (i / 20) * aSpan;
        const maj = i % 5 === 0;
        const r0 = r * (maj ? 0.62 : 0.72);
        const r1 = r * 0.88;
        ctx.strokeStyle = i >= 16 ? '#dc2626' : (maj ? '#0f172a' : '#64748b');
        ctx.lineWidth = maj ? 7 : 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      // Subtle center reticle ring
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  _getBrushedMetalTexture() {
    return this._makeCachedCanvasTex('brushedMetal', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        const v = 195 + ((y * 37) % 36);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(0, y, w, 1);
      }
    }, 2, 2);
  }

  _getRoughnessNoiseTex() {
    return this._makeCachedCanvasTex('roughNoise', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      let s = 424242;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 2200; i++) {
        const v = Math.round(92 + rnd() * 72);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 2);
      }
    }, 2, 2);
  }

  _getFoamTexture() {
    return this._makeCachedCanvasTex('foamCell', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, 0, w, h);
      let s = 8817;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 950; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 1.4 + rnd() * 3.4;
        ctx.fillStyle = rnd() > 0.45 ? 'rgba(3, 105, 161, 0.48)' : 'rgba(186, 230, 253, 0.30)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 3, 2);
  }

  _getAcousticSlatTexture(isLight = false) {
    const key = isLight ? 'wallLight' : 'wallDark';
    return this._makeCachedCanvasTex(key, 512, 256, (ctx, w, h) => {
      ctx.fillStyle = isLight ? '#d8d2c5' : '#111827';
      ctx.fillRect(0, 0, w, h);
      const slats = 16;
      const sw = w / slats;
      for (let i = 0; i < slats; i++) {
        const x = i * sw;
        const g = ctx.createLinearGradient(x, 0, x + sw, 0);
        if (isLight) {
          g.addColorStop(0, '#cfc8b8');
          g.addColorStop(0.5, '#dcd6c8');
          g.addColorStop(1, '#b8b1a1');
        } else {
          g.addColorStop(0, '#1e293b');
          g.addColorStop(0.65, '#334155');
          g.addColorStop(1, '#090d16');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, 0, sw - 4, h);
      }
      // Dado institutional lower wainscoting trim
      ctx.fillStyle = isLight ? '#15423c' : '#0f172a';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
      ctx.fillStyle = isLight ? '#8b5e3c' : '#b4823e';
      ctx.fillRect(0, h * 0.67, w, 6);
    }, 5, 1);
  }

  _getLabConsoleTexture() {
    return this._makeCachedCanvasTex('labConsole', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1e2530';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      // Recessed OLED screen display
      const gx = 28, gy = 28, gw = w - 170, gh = h - 56;
      ctx.fillStyle = '#06151c';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1;
      for (let x = gx + 32; x < gx + gw; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke();
      }
      for (let y = gy + 28; y < gy + gh; y += 28) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
      }
      // Subtle cyan waveform curve on console OLED
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let px = 0; px <= gw - 20; px += 6) {
        const vx = gx + 10 + px;
        const vy = gy + gh * 0.62 - Math.sin(px * 0.045) * 34;
        if (px === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 28px ui-monospace, monospace';
      ctx.fillText('FİZİK LAB • ÖLÇÜM', gx + 14, gy + 40);
      // Right-hand control dial & LED dots
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(w - 75, 58, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(w - 42, 58, 9, 0, Math.PI * 2); ctx.fill();
    });
  }

  _getContactShadowTex() {
    return this._makeCachedCanvasTex('contactAO', 256, 256, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.49);
      g.addColorStop(0.0, 'rgba(4, 10, 22, 0.58)');
      g.addColorStop(0.24, 'rgba(4, 10, 22, 0.44)');
      g.addColorStop(0.52, 'rgba(4, 10, 22, 0.21)');
      g.addColorStop(0.78, 'rgba(4, 10, 22, 0.06)');
      g.addColorStop(1.0, 'rgba(4, 10, 22, 0.0)');
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  _buildStudioStage() {
    const THREE = this.THREE;
    this.stageGroup = new THREE.Group();

    // 1. Wide Surrounding Studio Floor (grounding the room far beyond pedestal edge)
    const roomFloorGeo = new THREE.CircleGeometry(28, 64);
    roomFloorGeo.rotateX(-Math.PI / 2);
    const roomFloorMat = new THREE.MeshStandardMaterial({
      color: 0x0f1623,
      roughness: 0.78,
      metalness: 0.08
    });
    this._roomFloor = new THREE.Mesh(roomFloorGeo, roomFloorMat);
    this._roomFloor.position.y = -0.22;
    this._roomFloor.receiveShadow = true;
    this.stageGroup.add(this._roomFloor);

    // 2. Circular Honed Terrazzo / Slate Pedestal Top Disk (top surface at y = -0.02)
    const stageRadius = 9.4;
    const stageThickness = 0.20;
    const topGeo = new THREE.CircleGeometry(stageRadius, 72);
    topGeo.rotateX(-Math.PI / 2);

    const topMat = new THREE.MeshStandardMaterial({
      color: 0xfafaf8,
      roughness: 0.85,
      metalness: 0.12,
      envMapIntensity: 0.95
    });
    this.stageFloor = new THREE.Mesh(topGeo, topMat);
    this.stageFloor.position.y = -0.02;
    this.stageFloor.receiveShadow = true;
    this.stageGroup.add(this.stageFloor);

    // 3. Seamless Studio Cyclorama Backdrop Sweep (smoothly dissolves into studio background)
    const bayRadius = 15.5;
    const bayHeight = 9.2;
    const bayGeo = new THREE.CylinderGeometry(bayRadius, bayRadius, bayHeight, 56, 1, true, Math.PI * 0.55, Math.PI * 0.90);
    const bayMat = new THREE.MeshBasicMaterial({
      color: 0xfafaf8,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this._studioBayWall = new THREE.Mesh(bayGeo, bayMat);
    this._studioBayWall.visible = false;
    this._studioBayWall.position.y = bayHeight * 0.5 - 0.24;
    this.stageGroup.add(this._studioBayWall);

    // Architectural Pedestal Plinth Side Wall
    const plinthGeo = new THREE.CylinderGeometry(stageRadius, stageRadius + 0.16, stageThickness, 72, 1, true);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.52,
      metalness: 0.35,
      envMapIntensity: 0.9
    });
    this._stagePlinth = new THREE.Mesh(plinthGeo, plinthMat);
    this._stagePlinth.position.y = -0.02 - stageThickness * 0.5;
    this.stageGroup.add(this._stagePlinth);

    // Precision Machined Outer Bevel Ring around Pedestal Edge
    const rimGeo = new THREE.RingGeometry(stageRadius - 0.06, stageRadius + 0.03, 72);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.78,
      envMapIntensity: 1.1
    });
    this.stageRim = new THREE.Mesh(rimGeo, rimMat);
    this.stageRim.position.y = -0.017;
    this.stageGroup.add(this.stageRim);

    // Flush metal rings mark the edge of the pedestal without obstructing the apparatus.
    const inlayGeometry = new THREE.RingGeometry(stageRadius - 0.25, stageRadius - 0.218, 96);
    inlayGeometry.rotateX(-Math.PI / 2);
    this._exhibitInlay = new THREE.Mesh(inlayGeometry, new THREE.MeshStandardMaterial({
      color: 0x879597,
      metalness: 0.54,
      roughness: 0.31,
      envMapIntensity: 0.66
    }));
    this._exhibitInlay.position.y = -0.015;
    this._exhibitInlay.visible = Boolean(this.exhibitStyle);
    this.stageGroup.add(this._exhibitInlay);

    const seams = [];
    for (let index = 0; index < 72; index++) {
      const angle = index * Math.PI / 36;
      const inner = stageRadius - (index % 6 === 0 ? 0.52 : 0.4);
      const outer = stageRadius - 0.29;
      seams.push(Math.cos(angle) * inner, -0.014, Math.sin(angle) * inner,
        Math.cos(angle) * outer, -0.014, Math.sin(angle) * outer);
    }
    const seamGeometry = new THREE.BufferGeometry();
    seamGeometry.setAttribute('position', new THREE.Float32BufferAttribute(seams, 3));
    this._exhibitSeams = new THREE.LineSegments(seamGeometry, new THREE.LineBasicMaterial({
      color: 0x879597, transparent: true, opacity: 0.48, depthWrite: false
    }));
    this._exhibitSeams.visible = Boolean(this.exhibitStyle);
    this.stageGroup.add(this._exhibitSeams);

    // Subtle Spatial Reference Grid Overlay (blends cleanly with pedestal)
    this.grid = new THREE.GridHelper(12, 24, 0x64748b, 0x94a3b8);
    this.grid.position.y = -0.013;
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.18;
    this.grid.material.depthWrite = false;
    this.stageGroup.add(this.grid);

    this.scene.add(this.stageGroup);
  }

  _updateGridColors(majorHex, minorHex, opacity) {
    if (!this.grid || !this.THREE) return;
    const THREE = this.THREE;
    const colorAttr = this.grid.geometry && this.grid.geometry.getAttribute
      ? this.grid.geometry.getAttribute('color')
      : null;

    if (colorAttr) {
      const cMajor = new THREE.Color(majorHex);
      const cMinor = new THREE.Color(minorHex);
      // GridHelper(12, 24) places center lines at vertex indices around the midpoint (i === 12)
      const divisions = 24;
      const half = divisions / 2;
      let vIdx = 0;
      for (let i = 0; i <= divisions; i++) {
        const col = i === half ? cMajor : cMinor;
        for (let k = 0; k < 4; k++) {
          if (vIdx < colorAttr.count) {
            colorAttr.setXYZ(vIdx++, col.r, col.g, col.b);
          }
        }
      }
      colorAttr.needsUpdate = true;
    }

    if (this.grid.material) {
      this.grid.material.transparent = true;
      this.grid.material.opacity = opacity;
      this.grid.material.depthWrite = false;
      this.grid.material.needsUpdate = true;
    }
  }

  setExhibitStyle(style) {
    this.exhibitStyle = style;
    this._applyExhibitFinish();
  }

  setGalleryLighting(code) {
    if (this._galleryLighting === code) return;
    this._galleryLighting = code;
    this._applyExhibitFinish();
  }

  _setStudioFloor(art, light) {
    if (!this.stageFloor) return;
    const mat = this.stageFloor.material;
    if (this._studioFloorMap?.image !== art?.floor) {
      this._studioFloorMap?.dispose();
      this._studioFloorMap = art
        ? this._applyColorSpace(new this.THREE.CanvasTexture(art.floor)) : null;
    }
    const map = this._studioFloorMap || this._getStageFloorTexture(light);
    if (mat.map !== map) {
      mat.map = map;
      mat.needsUpdate = true;
    }
  }

  _exhibitBackdrop(theme) {
    if (typeof document === 'undefined') return null;
    const style = this.exhibitStyle;
    const key = [theme.canvas, theme.light, style.id, this._galleryLighting].join('|');
    if (this._exhibitBackdropKey === key) return this._exhibitBackdropTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const pool = ctx.createRadialGradient(128, 48, 2, 128, 72, 160);
    pool.addColorStop(0, theme.light ? style.lightWall : style.darkWall);
    pool.addColorStop(1, theme.canvas);
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const wash = ctx.createLinearGradient(0, 0, 0, 192);
    wash.addColorStop(0, theme.light ? '#38536d9c' : '#03081877');
    wash.addColorStop(.38, theme.light ? '#d6e5ed75' : style.lightMetal + '19');
    wash.addColorStop(1, theme.light ? '#7690a833' : '#03081855');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 256, 192);
    this._exhibitBackdropTexture?.dispose();
    this._exhibitBackdropTexture = this._applyColorSpace(new this.THREE.CanvasTexture(studioSet(this._galleryLighting, theme.light)?.plate || canvas));
    this._exhibitBackdropKey = key;
    return this._exhibitBackdropTexture;
  }

  _applyExhibitFinish() {
    if (!this.exhibitStyle || !this.scene || !this.THREE) return;
    const theme = getStudioTheme(this.theme);
    const cfg = THEME_CONFIGS[this.theme] || (theme.light ? THEME_CONFIGS.daylight : THEME_CONFIGS.midnight);
    const contrast = typeof document !== 'undefined' && document.documentElement.dataset.a11yContrast === 'more';
    const metal = new this.THREE.Color(theme.light ? this.exhibitStyle.darkMetal : this.exhibitStyle.lightMetal);
    const wall = new this.THREE.Color(theme.light ? this.exhibitStyle.lightWall : this.exhibitStyle.darkWall);
    if (this._exhibitInlay) this._exhibitInlay.visible = !contrast;
    if (this._roomFloor) this._roomFloor.visible = contrast || !this._galleryLighting;
    this._setStudioFloor(contrast ? null : studioSet(this._galleryLighting, theme.light), theme.light);
    if (contrast) {
      this.scene.background = new this.THREE.Color(theme.canvas);
      this.scene.fog?.color.set(theme.canvas);
      this._roomFloor?.material.color.set(theme.canvas);
      this.stageFloor?.material.color.setHex(cfg.floorTint);
      this.stageRim?.material.color.setHex(cfg.rimTint);
      this.rim?.color.setHex(cfg.rimColor);
      if (this._exhibitSeams) this._exhibitSeams.visible = false;
      return;
    }
    const room = new this.THREE.Color(theme.canvas).lerp(wall, 0.42);
    this.scene.background = this._exhibitBackdrop(theme) ?? room;
    this.scene.fog?.color.copy(room);
    this._roomFloor?.material.color.copy(room);
    this.stageFloor?.material.color.setHex(cfg.floorTint).lerp(wall, .16).multiplyScalar(theme.light ? .69 : 1);
    if (this._galleryLighting) {
      this.stageFloor?.material.color.setScalar(theme.light ? .72 : .44);
      this._roomFloor?.material.color.setHex(theme.light ? 0x485761 : 0x162433);
    }
    this.stageRim?.material.color.setHex(cfg.rimTint).lerp(metal, theme.light ? 0.23 : 0.50);
    this._exhibitInlay?.material.color.copy(metal);
    if (this._exhibitSeams) {
      this._exhibitSeams.visible = true;
      this._exhibitSeams.material.color.copy(metal);
    }
    this.rim?.color.setHex(cfg.rimColor).lerp(metal, 0.29);
  }

  setTheme(theme) {
    this.theme = theme;
    if (!this.scene || !this.THREE) return;
    const THREE = this.THREE;
    const themeTokens = getStudioTheme(theme);
    const isLight = themeTokens.light;
    const cfg = THEME_CONFIGS[theme] || (isLight ? THEME_CONFIGS.daylight : THEME_CONFIGS.midnight);

    if (this.scene.background?.isColor) this.scene.background.set(themeTokens.canvas);
    else this.scene.background = new THREE.Color(themeTokens.canvas);
    if (THREE.Fog) {
      if (this.scene.fog?.color) this.scene.fog.color.set(themeTokens.canvas);
      else this.scene.fog = new THREE.Fog(themeTokens.canvas, 19, 48);
    }

    if (this.renderer) {
      this.renderer.toneMappingExposure = cfg.exposure * (isLight ? .88 : .98);
    }

    // Update studio 3-point + warm rim lights
    if (this.hemi) {
      this.hemi.color.setHex(cfg.hemiSky);
      this.hemi.groundColor.setHex(cfg.hemiGround);
      this.hemi.intensity = cfg.hemiInt * .78;
    }
    if (this.key) {
      this.key.color.setHex(cfg.keyColor);
      this.key.intensity = cfg.keyInt;
    }
    if (this.fill) {
      this.fill.color.setHex(cfg.fillColor);
      this.fill.intensity = cfg.fillInt;
    }
    if (this.rim) {
      this.rim.color.setHex(cfg.rimColor);
      this.rim.intensity = cfg.rimInt * 1.35;
    }

    // Update procedural PMREM environment map
    this._updateEnvironment(isLight);

    // Update architectural pedestal floor & rim
    if (this.stageFloor && this.stageFloor.material) {
      const floorTex = this._getStageFloorTexture(isLight);
      this.stageFloor.material.map = floorTex;
      this.stageFloor.material.color.setHex(cfg.floorTint);
      this.stageFloor.material.roughness = 0.85;
      this.stageFloor.material.metalness = 0.03;
      this.stageFloor.material.envMapIntensity = 0.38;
      this.stageFloor.material.needsUpdate = true;
    }
    if (this._stagePlinth && this._stagePlinth.material) {
      this._stagePlinth.material.color.setHex(isLight ? 0xcbd5e1 : cfg.floorTint);
    }
    if (this.stageRim && this.stageRim.material) {
      this.stageRim.material.color.setHex(cfg.rimTint);
    }

    // Update subtle grid overlay
    this._updateGridColors(cfg.gridMajor, cfg.gridMinor, cfg.gridOpacity);

    // Update seamless cyclorama studio backdrop & outer floor to match active theme
    if (this._roomFloor && this._roomFloor.material) {
      this._roomFloor.material.color.set(themeTokens.canvas);
    }
    if (this._studioBayWall && this._studioBayWall.material) {
      this._studioBayWall.material.color.set(themeTokens.canvas);
      this._studioBayWall.material.needsUpdate = true;
    }
    this._applyExhibitFinish();
    if (this._inspectBarEl) {
      this._inspectBarEl.dataset.theme = isLight ? 'light' : 'dark';
    }
    if (this.simRoot) {
      this.simRoot.traverse((obj) => {
        const mat = obj.material;
        if (mat && mat.userData?.isArrowMat && !mat.userData.overlay) {
          mat.emissiveIntensity = mat.userData.isRay ? (isLight ? 0.55 : 0.95) : (isLight ? 0.14 : 0.34);
        }
      });
    }
  }

  /**
   * Machine Skill + Anatomy Measured PBR & Physical Material Presets (auto-tracked for clean disposal).
   */
  pbr(kind = 'steel', colorOverride) {
    const THREE = this.THREE;
    if (!THREE) return null;

    const aniso = Math.min(8, this.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
    const turnedTex = getMachineFinishTexture(THREE, 'turned', aniso);
    const brushedTex = getMachineFinishTexture(THREE, 'brushed', aniso);
    const castTex = getMachineFinishTexture(THREE, 'cast', aniso);
    const knurlTex = getMachineFinishTexture(THREE, 'knurl', aniso);
    const smudgeTex = getMachineFinishTexture(THREE, 'smudge', aniso);
    const carbonTex = getMachineFinishTexture(THREE, 'carbon', aniso);
    const roughTex = castTex || this._getRoughnessNoiseTex();

    const PhysicalMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    let usePhysical = true;
    let opts;
    switch (kind) {
      case 'brass':
        opts = { color: 0xd6b05c, roughnessMap: turnedTex, bumpMap: turnedTex, bumpScale: 0.005, metalness: 0.94, roughness: 0.26, clearcoat: 0.14, clearcoatRoughness: 0.25, envMapIntensity: 1.5 };
        break;
      case 'knurledBrass':
        opts = { color: 0xd2a84e, roughnessMap: knurlTex, bumpMap: knurlTex, bumpScale: 0.018, metalness: 0.92, roughness: 0.34, envMapIntensity: 1.45 };
        break;
      case 'copper':
        opts = { color: 0xd8825a, roughnessMap: turnedTex, bumpMap: turnedTex, bumpScale: 0.005, metalness: 0.96, roughness: 0.24, clearcoat: 0.12, envMapIntensity: 1.5 };
        break;
      case 'steel':
        opts = { color: 0xd6dce4, roughnessMap: brushedTex, bumpMap: brushedTex, bumpScale: 0.004, metalness: 0.94, roughness: 0.24, envMapIntensity: 1.42 };
        break;
      case 'chrome':
        opts = { color: 0xe6ebf0, metalness: 1.0, roughness: 0.06, envMapIntensity: 1.75 };
        break;
      case 'titanium':
        opts = { color: 0xaba299, roughnessMap: brushedTex, bumpMap: brushedTex, bumpScale: 0.004, metalness: 0.95, roughness: 0.30, envMapIntensity: 1.4 };
        break;
      case 'knurledSteel':
        opts = { color: 0x3b4554, roughnessMap: knurlTex, bumpMap: knurlTex, bumpScale: 0.018, metalness: 0.88, roughness: 0.38, envMapIntensity: 1.25 };
        break;
      case 'castIron':
        opts = { color: 0x262d38, bumpMap: castTex, bumpScale: 0.014, roughnessMap: castTex, metalness: 0.72, roughness: 0.56, envMapIntensity: 1.05 };
        break;
      case 'carbon':
        opts = { color: 0xffffff, map: carbonTex, metalness: 0.24, roughness: 0.32, clearcoat: 0.95, clearcoatRoughness: 0.06, envMapIntensity: 1.4 };
        break;
      case 'foam':
        usePhysical = false;
        opts = { color: 0xffffff, map: this._getFoamTexture(), bumpMap: this._getFoamTexture(), bumpScale: 0.022, metalness: 0.02, roughness: 0.94, envMapIntensity: 0.45 };
        break;
      case 'ceramic':
        opts = { color: 0xf1f4f8, roughnessMap: smudgeTex, metalness: 0.04, roughness: 0.20, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.25 };
        break;
      case 'labScreen':
        usePhysical = false;
        opts = { color: 0xffffff, map: this._getLabConsoleTexture(), emissive: 0x064e3b, emissiveMap: this._getLabConsoleTexture(), emissiveIntensity: 0.48, roughness: 0.24, metalness: 0.22 };
        break;
      case 'contactAO':
        usePhysical = false;
        opts = {
          color: 0xffffff,
          map: this._getContactShadowTex(),
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          roughness: 1.0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1
        };
        break;
      case 'ruler':
        opts = { color: 0xffffff, map: this._getRulerTexture(), roughnessMap: brushedTex, metalness: 0.58, roughness: 0.32, envMapIntensity: 1.15 };
        break;
      case 'facade':
        usePhysical = false;
        opts = { color: 0xffffff, map: this._getBuildingFacadeTexture(), metalness: 0.22, roughness: 0.42, envMapIntensity: 1.05 };
        break;
      case 'dialFace':
        opts = { color: 0xffffff, map: this._getDialGaugeTexture(), metalness: 0.06, roughness: 0.28, clearcoat: 0.5, envMapIntensity: 0.85 };
        break;
      case 'beakerTicks':
        usePhysical = false;
        opts = {
          color: 0xffffff,
          map: this._getBeakerScaleTexture(),
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
          roughness: 0.15
        };
        break;
      case 'darkSteel':
        opts = { color: 0x222935, roughnessMap: castTex, bumpMap: castTex, bumpScale: 0.006, metalness: 0.84, roughness: 0.34, clearcoat: 0.22, clearcoatRoughness: 0.28, envMapIntensity: 1.28 };
        break;
      case 'walnut':
        opts = {
          color: 0xffffff,
          map: this._getWalnutTexture(),
          bumpMap: this._getWalnutTexture(),
          bumpScale: 0.009,
          metalness: 0.04,
          roughness: 0.44,
          clearcoat: 0.30,
          clearcoatRoughness: 0.36,
          envMapIntensity: 0.92
        };
        break;
      case 'glass':
        opts = {
          color: 0xe6f4ff,
          metalness: 0.02,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          reflectivity: 0.96,
          ior: 1.52,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          envMapIntensity: 2.0
        };
        break;
      case 'water':
        opts = {
          color: 0x2ca9e8,
          bumpMap: roughTex,
          bumpScale: 0.005,
          metalness: 0.04,
          roughness: 0.06,
          clearcoat: 0.96,
          clearcoatRoughness: 0.04,
          ior: 1.33,
          transparent: true,
          opacity: 0.50,
          depthWrite: false,
          envMapIntensity: 1.75
        };
        break;
      case 'glow':
        usePhysical = false;
        opts = {
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.92,
          metalness: 0.10,
          roughness: 0.20,
          envMapIntensity: 0.9
        };
        break;
      default:
        opts = { color: 0xd8dfe8, roughnessMap: brushedTex, metalness: 0.65, roughness: 0.32, envMapIntensity: 1.2 };
        break;
    }

    if (colorOverride !== undefined && colorOverride !== null) {
      // Keep brass/steel metallic authenticity when a rig passes a tint override (never orange plastic!)
      if (kind === 'brass' && colorOverride === 0xd97706) {
        opts.color = 0xd6b05c;
      } else {
        opts.color = colorOverride;
      }
      if (kind === 'glow') {
        opts.emissive = colorOverride;
      }
    }

    const canPhysical = usePhysical && PhysicalMat && PhysicalMat !== THREE.MeshStandardMaterial;
    if (!canPhysical) {
      delete opts.clearcoat;
      delete opts.clearcoatRoughness;
      delete opts.reflectivity;
      delete opts.ior;
    }
    const mat = this.track(canPhysical ? new PhysicalMat(opts) : new THREE.MeshStandardMaterial(opts));
    mat.userData = mat.userData || {};
    mat.userData._machineEnhanced = true;
    if (kind === 'water') mat.userData.preferredRenderOrder = 1;
    else if (kind === 'glass') mat.userData.preferredRenderOrder = 2;
    else if (kind === 'beakerTicks') mat.userData.preferredRenderOrder = 3;
    return mat;
  }

  /**
   * Adds a chamfered Walnut & Anodized Dark-Steel Architectural Lab Bench to simRoot.
   * Top surface sits accurately at y = yTop; legs adapt gracefully to stage elevation.
   */
  makeStudioBench(width = 6.2, depth = 2.6, yTop = 0) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return null;

    const grp = new THREE.Group();
    const walnutMat = this.pbr('walnut');
    const steelMat = this.pbr('darkSteel');
    const brassMat = this.pbr('brass');
    const rulerMat = this.pbr('ruler');

    const topThick = 0.095;
    const bevelThick = 0.035;
    const isFloorAnchored = yTop < 0.35;
    const floorY = isFloorAnchored ? yTop - 0.72 : -0.02;
    if (this.stageGroup) {
      this.stageGroup.position.y = isFloorAnchored ? (floorY + 0.02) : 0;
    }

    // 1. Upper Walnut Slab (top surface at yTop)
    const topGeo = this.track(milledBox(THREE,width,topThick,depth,.032));
    const topMesh = new THREE.Mesh(topGeo, walnutMat);
    topMesh.position.y = yTop - topThick * 0.5;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    grp.add(topMesh);
    benchInsert(this,grp,width,depth,yTop);

    // 1b. Precision Inset Millimeter Ruler Strip + Twin Inlaid T-Slot Optical/Mech Mounting Rails + Corner Hex Bolts
    const rulerGeo = this.track(new THREE.PlaneGeometry(width - 0.36, 0.11));
    rulerGeo.rotateX(-Math.PI / 2);
    const rulerStrip = new THREE.Mesh(rulerGeo, rulerMat);
    rulerStrip.position.set(0, yTop + 0.002, depth * 0.5 - 0.09);
    rulerStrip.receiveShadow = true;
    grp.add(rulerStrip);

    const railSteel = this.pbr('steel');
    for (const rz of [-depth * 0.34, depth * 0.34]) {
      const tRail = new THREE.Mesh(this.track(new THREE.BoxGeometry(width - 0.52, 0.008, 0.055)), railSteel);
      tRail.position.set(0, yTop + 0.003, rz);
      tRail.receiveShadow = true;
      const tSlot = new THREE.Mesh(this.track(new THREE.BoxGeometry(width - 0.54, 0.01, 0.018)), steelMat);
      tSlot.position.set(0, yTop + 0.004, rz);
      grp.add(tRail, tSlot);
    }
    addCornerBolts(THREE, (o) => this.track(o), grp, width * 0.5 - 0.14, depth * 0.5 - 0.14, yTop + 0.007, 0.022, brassMat);

    // 1c. Low-profile Rear Anodized Laboratory Power & Terminal Curb
    const curbGeo = this.track(new THREE.BoxGeometry(width - 0.32, 0.08, 0.14));
    const curb = new THREE.Mesh(curbGeo, steelMat);
    curb.position.set(0, yTop + 0.04, -depth * 0.5 + 0.08);
    curb.castShadow = true;
    const curbBrass = new THREE.Mesh(this.track(new THREE.BoxGeometry(width - 0.30, 0.014, 0.016)), brassMat);
    curbBrass.position.set(0, yTop + 0.082, -depth * 0.5 + 0.145);
    const ledMat = this.pbr('glow', 0x10b981);
    const led = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.018, 12, 10)), ledMat);
    led.position.set(-width * 0.5 + 0.35, yTop + 0.048, -depth * 0.5 + 0.155);
    const jackGeo = this.track(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12));
    jackGeo.rotateX(Math.PI / 2);
    const jRed = new THREE.Mesh(jackGeo, this.pbr('glow', 0xef4444));
    jRed.position.set(width * 0.5 - 0.45, yTop + 0.045, -depth * 0.5 + 0.155);
    const jBlk = new THREE.Mesh(jackGeo, steelMat);
    jBlk.position.set(width * 0.5 - 0.35, yTop + 0.045, -depth * 0.5 + 0.155);
    grp.add(curb, curbBrass, led, jRed, jBlk);

    // Soft baked Contact AO under entire bench footprint on terrazzo stage
    const benchAO = new THREE.Mesh(this.track(new THREE.PlaneGeometry(width * 1.15, depth * 1.18)), this.pbr('contactAO'));
    benchAO.rotation.x = -Math.PI / 2;
    benchAO.position.set(0, floorY + 0.004, 0);
    grp.add(benchAO);

    // 2. Chamfered Underside Shadow Reveal Plinth
    const bevelGeo = this.track(new THREE.BoxGeometry(width - 0.14, bevelThick, depth - 0.14));
    const bevelMesh = new THREE.Mesh(bevelGeo, steelMat);
    bevelMesh.position.y = yTop - topThick - bevelThick * 0.5;
    bevelMesh.castShadow = true;
    bevelMesh.receiveShadow = true;
    grp.add(bevelMesh);

    // 3. Subtle Front & Rear Brushed-Brass Accent Trim Strips
    const trimGeo = this.track(new THREE.BoxGeometry(width - 0.06, 0.018, 0.016));
    const frontTrim = new THREE.Mesh(trimGeo, brassMat);
    frontTrim.position.set(0, yTop - topThick * 0.5, depth * 0.5 + 0.004);
    const backTrim = new THREE.Mesh(trimGeo, brassMat);
    backTrim.position.set(0, yTop - topThick * 0.5, -depth * 0.5 - 0.004);
    grp.add(frontTrim, backTrim);

    // 4. Architectural Steel Legs + Brass Leveling Feet (when elevated above stage)
    const underY = yTop - topThick - bevelThick;
    const legClearance = underY - floorY;
    if (legClearance > 0.08) {
      const legW = 0.085;
      const footH = 0.03;
      const legH = Math.max(0.05, legClearance - footH);
      const legGeo = this.track(new THREE.BoxGeometry(legW, legH, legW));
      const footGeo = this.track(new THREE.CylinderGeometry(0.052, 0.06, footH, 16));

      const lx = width * 0.5 - 0.28;
      const lz = depth * 0.5 - 0.24;
      const corners = [
        [-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]
      ];
      for (const [cx, cz] of corners) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(cx, floorY + footH + legH * 0.5, cz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        grp.add(leg);

        const foot = new THREE.Mesh(footGeo, brassMat);
        foot.position.set(cx, floorY + footH * 0.5, cz);
        const footAO = new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.36, 0.36)), this.pbr('contactAO'));
        footAO.rotation.x = -Math.PI / 2;
        footAO.position.set(cx, floorY + 0.005, cz);
        footAO.renderOrder = 1;
        footAO.userData.isContactAO = true;
        grp.add(foot, footAO);
      }

      // Cross-braces & longitudinal stretcher bar
      if (legH > 0.25) {
        const braceY = floorY + footH + legH * 0.28;
        const sideBraceGeo = this.track(new THREE.BoxGeometry(0.045, 0.045, lz * 2));
        const leftBrace = new THREE.Mesh(sideBraceGeo, steelMat);
        leftBrace.position.set(-lx, braceY, 0);
        const rightBrace = new THREE.Mesh(sideBraceGeo, steelMat);
        rightBrace.position.set(lx, braceY, 0);

        const longBraceGeo = this.track(new THREE.BoxGeometry(lx * 2, 0.045, 0.045));
        const longBrace = new THREE.Mesh(longBraceGeo, steelMat);
        longBrace.position.set(0, braceY, 0);
        grp.add(leftBrace, rightBrace, longBrace);
      }
    }

    this.simRoot.add(grp);
    this._benchMeta = { width, depth, yTop, group:grp };
    grp.traverse((child) => {
      if (child && child.isMesh) {
        child.userData.isBench = true;
        child.userData.partLabel = 'Deney Masası';
      }
    });
    return grp;
  }

  resize(w, h, insets = {}) {
    if (!this.renderer || !this.camera) return false;
    const cw = Math.max(1, Math.floor(w));
    const ch = Math.max(1, Math.floor(h));
    const left = clamp(insets.left ?? 0, 0, Math.max(0, cw - 100));
    const right = clamp(insets.right ?? 0, 0, Math.max(0, cw - left - 100));
    const minViewHeight = Math.min(100, Math.max(36, ch * 0.6));
    const top = clamp(insets.top ?? 0, 0, Math.max(0, ch - minViewHeight));
    const bottom = clamp(insets.bottom ?? 0, 0, Math.max(0, ch - top - minViewHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, detectDevicePerfProfile().maxDpr || 2);
    const portraitZoom = this._cameraHome?.[2] ?? 1;
    const key = [cw, ch, left, right, top, bottom, dpr, portraitZoom].join('|');
    if (this._resizeKey === key) return false;
    this._resizeKey = key;
    this._frameInstruments = true;

    const viewportW = Math.max(1, cw - left - right);
    const viewportH = Math.max(1, ch - top - bottom);
    const aspect = viewportW / viewportH;
    this._viewportAspect = aspect;
    this.camera.aspect = aspect;
    this.camera.zoom = 1;
    const distFactor = aspect > 2.2
      ? clamp(aspect / 2.2, 1, 1.45)
      : (aspect < 1.38
        ? clamp(1.38 / Math.max(0.45, aspect), 1, 2.45) / clamp(portraitZoom || 1, 0.7, 1.5)
        : 1);
    const prevFactor = this._lastDistFactor || 1;
    if (Math.abs(distFactor - prevFactor) > 1e-3 && this.THREE) {
      const tgt = this.controls?.target || new this.THREE.Vector3(0, 0.6, 0);
      const offset = new this.THREE.Vector3().subVectors(this.camera.position, tgt);
      if (offset.lengthSq() > 1e-6) {
        offset.multiplyScalar(distFactor / prevFactor);
        this.camera.position.copy(tgt).add(offset);
        if (this.controls) this.controls.update();
        else this.camera.lookAt(tgt);
      }
    }
    this._lastDistFactor = distFactor;
    this.camera.setViewOffset(viewportW, viewportH, -left, -top, cw, ch);
    this.camera.updateProjectionMatrix();
    if (this.renderer.getPixelRatio() !== dpr) this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cw, ch);
    return true;
  }

  clear() {
    this._resizeKey = null;
    this._lastDistFactor = 1;
    this.setDetailView(null);
    if(this.locationSet){
      if(this.locationSet.userData.reflection===this.scene.environment){
        this.scene.environment=this._envRT?.texture||this._envRT;
      }
      this.scene.remove(this.locationSet);
      this.locationSet=null;
      this.locationReady=null;
    }
    this.setGalleryLighting(false);
    if (!this.simRoot) return;
    this._resetInspectModes(true);
    const sharedTex = new Set(Object.values(this._sharedTextures || {}).filter(Boolean));
    const TEX_SLOTS = [
      'map', 'lightMap', 'aoMap', 'emissiveMap', 'bumpMap', 'normalMap',
      'displacementMap', 'roughnessMap', 'metalnessMap', 'alphaMap',
      'envMap', 'specularMap', 'clearcoatMap', 'clearcoatRoughnessMap',
      'clearcoatNormalMap', 'sheenColorMap', 'sheenRoughnessMap',
      'transmissionMap', 'thicknessMap', 'iridescenceMap',
      'iridescenceThicknessMap', 'anisotropyMap'
    ];
    const resources = new Set(this._disposables);
    const disposeMat = (mat) => {
      if (!mat) return;
      for (const slot of TEX_SLOTS) {
        const tex = mat[slot];
        if (tex && !sharedTex.has(tex) && !tex.userData?._sharedMachineTex && typeof tex.dispose === 'function') {
          tex.dispose();
        }
      }
      resources.add(mat);
    };
    this.simRoot.traverse((obj) => {
      if (obj.geometry) resources.add(obj.geometry);
      if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
      else if (obj.material) disposeMat(obj.material);
    });
    while (this.simRoot.children.length > 0) {
      this.simRoot.remove(this.simRoot.children[0]);
    }
    for (const d of resources) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this._disposables = [];
    this._machineScanRoot = null;
    this._shadowScanRoot = null;
    this._autoContactAOs = [];
    this._renderOrderScannedFor = null;
    this._lastExplodeTs = 0;
    this._ctx = null;
    this._dragHandles = [];
    this._benchControls = [];
    this._benchMeta = null;
    this._activeDrag = null;
    this._hoverDrag = null;
    if (this.stageGroup) {
      this.stageGroup.position.y = 0;
      this.stageGroup.visible = true;
    }
    if (this.simRoot) {
      this.simRoot.position.x = 0;
      this.simRoot.position.y = 0;
    }
    this._frameOffsetWorld = { x: 0, y: 0 };
    if (this.controls) this.controls.enabled = true;
    if (this.renderer?.domElement) this.renderer.domElement.style.cursor = '';
    this.onHandleHover?.(null);
  }

  dispose() {
    if (this._dragCleanup) {
      this._dragCleanup();
      this._dragCleanup = null;
    }
    this.clear();
    this._exhibitBackdropTexture?.dispose();
    this._studioFloorMap?.dispose();
    this._studioFloorMap = null;
    this._exhibitBackdropTexture = null;
    this._exhibitBackdropKey = null;
    if (this._envRT) { this._envRT.dispose?.(); this._envRT = null; }
    if (this._pmremGenerator) { this._pmremGenerator.dispose?.(); this._pmremGenerator = null; }
    if (this._floorTextures) {
      Object.values(this._floorTextures).forEach((t) => t?.dispose?.());
      this._floorTextures = null;
    }
    if (this._sharedTextures) {
      Object.values(this._sharedTextures).forEach((t) => t?.dispose?.());
      this._sharedTextures = null;
    }
    if (this.stageGroup) {
      const disposedStageTex = new Set();
      const disposeStageMat = (m) => {
        if (!m) return;
        for (const value of Object.values(m)) {
          if (value?.isTexture && !value.userData?._sharedMachineTex && !disposedStageTex.has(value)) {
            disposedStageTex.add(value);
            value.dispose?.();
          }
        }
        m.dispose?.();
      };
      this.stageGroup.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach(disposeStageMat);
        else disposeStageMat(obj.material);
      });
      this.scene?.remove(this.stageGroup);
      this.stageGroup = null;
    }
    this.controls?.dispose?.();
    this.controls = null;
    if (this._inspectBarEl) {
      this._inspectBarEl.remove?.();
      this._inspectBarEl = null;
    }
    if (this.renderer) {
      if (this.renderer.domElement) {
        if (this._onContextLost) {
          this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost, false);
        }
        if (this._onContextRestored) {
          this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored, false);
        }
      }
      this._onContextLost = null;
      this._onContextRestored = null;
      if (this._onQualityChange) {
        window.removeEventListener('fizik:3d-quality-changed', this._onQualityChange);
        this._onQualityChange = null;
      }
      this.renderer.dispose?.();
      this.renderer.domElement?.remove?.();
      this.renderer = null;
    }
    this.scene = null;
    this.simRoot = null;
  }

  registerDragHandle3D(mesh, opts = {}) {
    if (!mesh || !this.THREE) return null;
    const entry = {
      mesh,
      id: opts.id || `h_${this._dragHandles.length}`,
      controlId: opts.controlId || null,
      label: opts.label || 'Değişken',
      clickOnly: !!opts.clickOnly,
      axis: opts.axis || 'x',
      planeZ: opts.planeZ,
      minWorld: opts.minWorld ?? -3,
      maxWorld: opts.maxWorld ?? 3,
      min: opts.min,
      max: opts.max,
      step: opts.step,
      unit: opts.unit || '',
      enabled: typeof opts.enabled === 'function' ? opts.enabled : null,
      getValue: opts.getValue || null,
      getHoverText: typeof opts.getHoverText === 'function' ? opts.getHoverText : null,
      onDrag: opts.onDrag || null,
      onRelease: typeof opts.onRelease === 'function' ? opts.onRelease : null,
      baseScale: mesh.scale.x || 1,
      _preHoverScale: null
    };
    mesh.userData.isDragHandle3D = true;
    mesh.userData.partLabel = entry.clickOnly ? entry.label : `${entry.label} (Sürükle)`;
    this._dragHandles.push(entry);
    return entry;
  }

  /**
   * Mounts sleek physical 3D brass vernier sliders along the bench front apron for slider controls,
   * guaranteeing direct 3D grab-and-drag control across all 110 simulations.
   */
  mountBenchControls3D(sim, state) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot || !sim) return;
    this._benchControls = [];
    const sliders = (sim.controls || [])
      .filter((c) => c && visibleOnScreen(state.activeScreen, c.screen) && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number' && c.max > c.min)
      .slice(0, 3);
    if (!sliders.length) return;

    const bm = this._benchMeta;
    if (!bm) return;
    const slotW = Math.min(1.45, Math.max(0.95, (bm.width - 1.1) / Math.max(1, sliders.length) - 0.25));
    const totalSpan = sliders.length * slotW + (sliders.length - 1) * 0.24;
    const zPos = bm.depth * 0.5 + 0.045;
    const yPos = bm.yTop + (this.locationSet ? .047 : -.042);
    const colors = [0x10b981, 0xf59e0b, 0x38bdf8];

    const grp = new THREE.Group();
    const housingMat = this.pbr('darkSteel');
    const railMat = this.pbr('steel');
    const bezelMat = this.pbr('brass');

    sliders.forEach((ctrl, idx) => {
      const cx = -totalSpan * 0.5 + slotW * 0.5 + idx * (slotW + 0.24);
      const trackLen = slotW - 0.22;

      const plate = new THREE.Mesh(this.track(new THREE.BoxGeometry(slotW, 0.072, 0.075)), housingMat);
      plate.position.set(cx, yPos, zPos);
      if(this.locationSet){
        // Control pods hold the sliders when there is no desk fascia.
        const shell=new THREE.Mesh(this.track(milledBox(THREE,slotW+.023,.091,.198,.019)),housingMat);
        shell.position.z=-.037;
        plate.add(shell);
        const scale=new THREE.Mesh(this.track(new THREE.BoxGeometry(trackLen,.007,.052)),railMat);
        scale.position.set(0,.046,-.057);
        plate.add(scale);
      }
      const rail = new THREE.Mesh(this.track(new THREE.BoxGeometry(trackLen, 0.016, 0.024)), railMat);
      rail.position.set(cx, yPos, zPos + 0.036);

      const knobMat = this.track(new THREE.MeshStandardMaterial({
        color: colors[idx % colors.length],
        emissive: colors[idx % colors.length],
        emissiveIntensity: 0.28,
        roughness: 0.25,
        metalness: 0.65
      }));
      const knob = new THREE.Group();
      const cap = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.042, 0.046, 0.078, 18)), bezelMat);
      cap.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16)), knobMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.04;
      knob.add(cap, tip);
      knob.position.set(cx, yPos, zPos + 0.056);
      grp.add(plate, rail, knob);

      const val = Number(state?.[ctrl.id] ?? ctrl.default ?? ctrl.min);
      const frac = Math.max(0, Math.min(1, (val - ctrl.min) / (ctrl.max - ctrl.min)));
      knob.position.x = cx + (frac - 0.5) * trackLen;

      this._benchControls.push({ ctrl, knob, plate, rail, cx, trackLen });
      this.registerDragHandle3D(knob, {
        id: `vernier_${ctrl.id}`,
        controlId: ctrl.id,
        label: ctrl.label,
        unit: ctrl.unit || '',
        axis: 'bench-x',
        min: ctrl.min,
        max: ctrl.max,
        step: ctrl.step,
        getValue: () => Number(state?.[ctrl.id] ?? ctrl.default ?? ctrl.min),
        onDrag: (hitPt, _vp, deltaProj, startVal) => {
          const span = ctrl.max - ctrl.min;
          const raw = startVal + (deltaProj / Math.max(0.4, trackLen)) * span;
          const stp = ctrl.step || (span / 50);
          const snapped = Math.round((raw - ctrl.min) / stp) * stp + ctrl.min;
          return Math.max(ctrl.min, Math.min(ctrl.max, Number(snapped.toFixed(6))));
        }
      });
    });

    grp.traverse((child) => {
      if (child && child.isMesh) {
        child.userData.isBench = true;
      }
    });
    this.simRoot.add(grp);
  }

  syncBenchControls3D(state) {
    if (!this._benchControls.length || !state) return;
    for (const item of this._benchControls) {
      const c = item.ctrl;
      const screenOk = visibleOnScreen(state.activeScreen, c.screen);
      const visible = screenOk && (typeof c.visibleWhen !== 'function' || c.visibleWhen(state));
      item.plate.visible = item.rail.visible = item.knob.visible = visible;
      const val = Number(state[c.id] ?? c.default ?? c.min);
      const frac = Math.max(0, Math.min(1, (val - c.min) / Math.max(1e-6, c.max - c.min)));
      item.knob.position.x = item.cx + (frac - 0.5) * item.trackLen;
    }
  }

  _bindDragEvents() {
    const domEl = this.renderer?.domElement;
    const THREE = this.THREE;
    if (!domEl || !THREE || typeof window === 'undefined') return;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const hitPt = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);

    const toNDC = (ev) => {
      const rect = domEl.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      ray.setFromCamera(ndc, this.camera);
    };

    const pickHandle = (touch = false) => {
      if (!this._dragHandles.length) return null;
      const activeEntries = this._dragHandles.filter((h) => {
        if (!h?.mesh) return false;
        if (h.enabled && !h.enabled()) return false;
        for (let object = h.mesh; object; object = object.parent) {
          if (!object.visible) return false;
        }
        return true;
      });
      if (!activeEntries.length) return null;
      const meshes = activeEntries.map((h) => h.mesh);
      const hits = ray.intersectObjects(meshes, true);
      if (!hits.length && touch) {
        // Preserve exact ray hits. For small brass knobs allow a fingertip-sized target.
        const rect = domEl.getBoundingClientRect();
        let nearest = null, radius = 18;
        for (const entry of activeEntries) {
          if (entry.axis !== 'bench-x') continue;
          const point = entry.mesh.getWorldPosition(new THREE.Vector3());
          const p = point.clone().project(this.camera);
          if (Math.abs(p.z) > 1) continue;
          const d = Math.hypot((p.x - ndc.x) * rect.width, (p.y - ndc.y) * rect.height) / 2;
          if (d < radius) { nearest = { entry, point }; radius = d; }
        }
        return nearest;
      }
      if (!hits.length) return null;
      let obj = hits[0].object;
      while (obj) {
        const found = activeEntries.find((h) => h.mesh === obj);
        if (found) return { entry: found, point: hits[0].point.clone() };
        obj = obj.parent;
      }
      return null;
    };

    const onPointerDown = (ev) => {
      if (ev.button !== 0 || !this._dragHandles.length) return;
      toNDC(ev);
      const picked = pickHandle(ev.pointerType === 'touch');
      if (!picked) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      if (this.controls) this.controls.enabled = false;
      const { entry, point } = picked;
      this.camera.getWorldDirection(camDir);
      if (entry.axis === 'xz') {
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), point);
      } else if (entry.axis === 'xy') {
        const anchorPt = point.clone();
        if (Number.isFinite(entry.planeZ)) anchorPt.z = entry.planeZ;
        const n = Math.abs(camDir.z) < 0.2
          ? new THREE.Vector3(camDir.x || 1, 0, camDir.z).normalize()
          : new THREE.Vector3(0, 0, 1);
        dragPlane.setFromNormalAndCoplanarPoint(n, anchorPt);
      } else if (entry.axis === 'bench-x') {
        const n = Math.abs(camDir.z) < 0.25
          ? new THREE.Vector3(camDir.x || 1, 0, camDir.z).normalize()
          : new THREE.Vector3(0, 0, 1);
        dragPlane.setFromNormalAndCoplanarPoint(n, point);
      } else {
        dragPlane.setFromNormalAndCoplanarPoint(camDir.clone().negate(), point);
      }
      const planeStart = new THREE.Vector3();
      const startPt = ray.ray.intersectPlane(dragPlane, planeStart) ? planeStart : point.clone();
      const startObjPos = entry.mesh.position.clone();
      const startVal = typeof entry.getValue === 'function'
        ? entry.getValue()
        : (typeof this.getControlValue === 'function' && entry.controlId
          ? this.getControlValue(entry.controlId)
          : (entry.min ?? 0));
      this._activeDrag = { entry, startPt, startObjPos, startVal };
      domEl.style.cursor = 'grabbing';
      try { domEl.setPointerCapture(ev.pointerId); } catch (_) {}
    };

    const onPointerMove = (ev) => {
      if (this._activeDrag) {
        if (this._activeDrag.entry.clickOnly) return;
        toNDC(ev);
        if (ray.ray.intersectPlane(dragPlane, hitPt)) {
          const { entry: e, startPt, startVal } = this._activeDrag;
          const delta = hitPt.clone().sub(startPt);
          this.camera.getWorldDirection(camDir);
          camRight.crossVectors(camDir, upVec);
          if (camRight.lengthSq() < 1e-6) {
            camRight.setFromMatrixColumn(this.camera.matrixWorld, 0);
          }
          camRight.normalize();
          let proj = delta.dot(camRight);
          if (e.axis === 'y') proj = delta.y;
          if (e.axis === 'bench-x') proj = delta.x;

          let nextVal;
          if (typeof e.onDrag === 'function') {
            nextVal = e.onDrag(hitPt, this, proj, startVal, delta, this._activeDrag.startObjPos);
          } else if (typeof e.min === 'number' && typeof e.max === 'number') {
            const span = e.max - e.min;
            const raw = startVal + (proj / 1.8) * span;
            const stp = e.step || (span / 50);
            const snapped = Math.round((raw - e.min) / stp) * stp + e.min;
            nextVal = Math.max(e.min, Math.min(e.max, Number(snapped.toFixed(6))));
          }
          if (e.controlId && nextVal !== undefined && typeof this.onHandleDrag === 'function') {
            this.onHandleDrag(e.controlId, nextVal, e.label);
            if (typeof this.onHandleHover === 'function') {
              this.onHandleHover(`${e.label}: ${nextVal}${e.unit ? ' ' + e.unit : ''}`, ev.clientX, ev.clientY);
            }
          } else if (!e.controlId && typeof this.onHandleDrag === 'function') {
            this.onHandleDrag(null, nextVal, e.label);
            if (typeof this.onHandleHover === 'function') {
              const tip = e.getHoverText ? e.getHoverText() : (typeof nextVal === 'string' ? nextVal : e.label);
              this.onHandleHover(tip, ev.clientX, ev.clientY);
            }
          }
          if (typeof this.onControlsChange === 'function') this.onControlsChange();
        }
        return;
      }
      if (!this._dragHandles.length) return;
      toNDC(ev);
      const picked = pickHandle();
      const prev = this._hoverDrag;
      const next = picked ? picked.entry : null;
      if (prev !== next) {
        if (prev?.mesh) {
          if (prev._preHoverScale) prev.mesh.scale.copy(prev._preHoverScale);
          else prev.mesh.scale.setScalar(prev.baseScale);
          prev._preHoverScale = null;
        }
        if (next?.mesh) {
          next._preHoverScale = next.mesh.scale.clone();
          next.mesh.scale.multiplyScalar(1.08);
        }
        this._hoverDrag = next;
        domEl.style.cursor = next?.clickOnly ? 'pointer' : next ? 'grab' : '';
      }
      if (typeof this.onHandleHover === 'function') {
        if (next) {
          if (next.clickOnly) {
            this.onHandleHover(next.label + ' • Seç', ev.clientX, ev.clientY);
          } else if (!next.controlId && next.getHoverText) {
            this.onHandleHover(`${next.getHoverText()} • Sürükle`, ev.clientX, ev.clientY);
          } else {
            const curVal = typeof next.getValue === 'function'
              ? next.getValue()
              : (typeof this.getControlValue === 'function' && next.controlId ? this.getControlValue(next.controlId) : null);
            const valStr = curVal !== null && Number.isFinite(curVal) ? `: ${curVal}${next.unit ? ' ' + next.unit : ''}` : '';
            this.onHandleHover(`${next.label}${valStr} • Sürükle`, ev.clientX, ev.clientY);
          }
        } else if (prev) {
          this.onHandleHover(null, ev.clientX, ev.clientY);
        }
      }
      if (prev !== next && typeof this.onControlsChange === 'function') this.onControlsChange();
    };

    const endDrag = (ev) => {
      const active = this._activeDrag;
      if (!active) return;
      this._activeDrag = null;
      if (this.controls) this.controls.enabled = true;
      domEl.style.cursor = this._hoverDrag?.clickOnly ? 'pointer' : this._hoverDrag ? 'grab' : '';
      if (ev && typeof this.onHandleHover === 'function' && !this._hoverDrag) {
        this.onHandleHover(null, ev.clientX, ev.clientY);
      }
      if (typeof active.entry.onRelease === 'function') {
        if (typeof this.onHandleRelease === 'function') {
          this.onHandleRelease(() => active.entry.onRelease(this));
        } else {
          active.entry.onRelease(this);
        }
      }
      if (typeof this.onControlsChange === 'function') this.onControlsChange();
    };
    const onPointerLeave = (ev) => {
      if (this._activeDrag) return;
      if (this._hoverDrag) {
        if (this._hoverDrag.mesh) {
          if (this._hoverDrag._preHoverScale) this._hoverDrag.mesh.scale.copy(this._hoverDrag._preHoverScale);
          else this._hoverDrag.mesh.scale.setScalar(this._hoverDrag.baseScale);
          this._hoverDrag._preHoverScale = null;
        }
        this._hoverDrag = null;
      }
      domEl.style.cursor = '';
      if (typeof this.onHandleHover === 'function') this.onHandleHover(null, ev.clientX, ev.clientY);
    };
    domEl.addEventListener('pointerdown', onPointerDown, true);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', endDrag);
    domEl.addEventListener('pointercancel', endDrag);
    domEl.addEventListener('lostpointercapture', endDrag);
    domEl.addEventListener('pointerleave', onPointerLeave);
    this._dragCleanup = () => {
      domEl.removeEventListener('pointerdown', onPointerDown, true);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', endDrag);
      domEl.removeEventListener('pointercancel', endDrag);
      domEl.removeEventListener('lostpointercapture', endDrag);
      domEl.removeEventListener('pointerleave', onPointerLeave);
    };
  }

  setReferenceFrameOffset(dx = 0, dy = 0) {
    this._frameOffsetWorld = { x: dx, y: dy };
    if (this.simRoot) {
      this.simRoot.position.x = -clamp(dx, -20, 20);
      this.simRoot.position.y = -clamp(dy, -10, 10);
    }
  }

  track(obj) {
    this._disposables.push(obj);
    return obj;
  }

  /** Sleek technical CAD force vector (radius > 0.025) or luminous optical ray needle (radius <= 0.025) */
  makeArrow3D(colorHex = 0xef4444, radius = 0.032, { overlay = false } = {}) {
    const THREE = this.THREE;
    const grp = new THREE.Group();
    const isRay = radius <= 0.025;
    const effR = overlay ? radius : isRay
      ? Math.max(0.0055, Math.min(0.010, radius * 0.36))
      : Math.max(0.0095, Math.min(0.0155, radius * 0.36));

    const isLight = getStudioTheme(this.theme).light;
    const mat = this.track(overlay ? new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false
    }) : new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: isRay ? (isLight ? 0.22 : 0.14) : (isLight ? 0.32 : 0.24),
      metalness: isRay ? 0.05 : 0.28,
      emissive: colorHex,
      emissiveIntensity: isRay ? (isLight ? 0.55 : 0.95) : (isLight ? 0.14 : 0.34)
    }));
    mat.userData = { isArrowMat: true, isRay, overlay };
    const shaftGeo = this.track(new THREE.CylinderGeometry(1, 1, 1, 16));
    shaftGeo.translate(0, 0.5, 0);
    const shaft = new THREE.Mesh(shaftGeo, mat);

    const headGeo = this.track(new THREE.ConeGeometry(1, 1, 20));
    headGeo.translate(0, 0.5, 0);
    const head = new THREE.Mesh(headGeo, mat);
    if (overlay) {
      shaft.renderOrder = 100;
      head.renderOrder = 100;
    }

    if (!THREE || !this.simRoot) return { group: null, set() {} };
    grp.add(shaft, head);
    this.simRoot.add(grp);

    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const q = new THREE.Quaternion();

    return {
      group: grp,
      set(origin, delta) {
        const dx = delta[0], dy = delta[1], dz = delta[2];
        const len = Math.hypot(dx, dy, dz);
        if (!Number.isFinite(len) || len < 0.01) {
          grp.visible = false;
          return;
        }
        grp.visible = true;
        grp.position.set(origin[0], origin[1], origin[2]);
        dir.set(dx / len, dy / len, dz / len);
        q.setFromUnitVectors(up, dir);
        grp.quaternion.copy(q);

        const headH = isRay ? Math.min(len * 0.14, 0.068) : Math.min(len * 0.22, effR * 6.2);
        const headR = effR * 2.15;
        const shaftL = len - headH;
        shaft.scale.set(effR, shaftL, effR);
        head.position.set(0, shaftL, 0);
        head.scale.set(headR, headH, headR);
      }
    };
  }

  /** Preallocated ring/sliding 3D trajectory trail line for kinematic/orbital motion */
  makeTrail3D(maxPts = 120, colorHex = 0x38bdf8) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return null;
    const cap = Math.max(8, Math.floor(maxPts));
    const positions = new Float32Array(cap * 3);
    const geo = this.track(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    geo.setDrawRange(0, 0);
    const mat = this.track(new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.84
    }));
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    line.renderOrder = 4;
    this.simRoot.add(line);

    let count = 0;
    return {
      line,
      push(x, y, z) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
        if (count > 0) {
          const iLast = (count - 1) * 3;
          const dx = x - positions[iLast];
          const dy = y - positions[iLast + 1];
          const dz = z - positions[iLast + 2];
          if (dx * dx + dy * dy + dz * dz < 1e-6) return;
        }
        if (count < cap) {
          const off = count * 3;
          positions[off] = x;
          positions[off + 1] = y;
          positions[off + 2] = z;
          count++;
        } else {
          positions.copyWithin(0, 3);
          const off = (cap - 1) * 3;
          positions[off] = x;
          positions[off + 1] = y;
          positions[off + 2] = z;
        }
        posAttr.needsUpdate = true;
        geo.setDrawRange(0, count);
      },
      reset() {
        count = 0;
        geo.setDrawRange(0, 0);
      },
      setColor(hex) {
        if (mat.color && typeof mat.color.setHex === 'function') mat.color.setHex(hex);
      }
    };
  }

  addSceneLabel(text, position, color = '#f8fafc') {
    const THREE = this.THREE;
    const str = String(text ?? '');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 42;
    const padX = 28;
    const textW = ctx ? measureRichText(ctx, str, fontSize, '700').width : str.length * 24;
    const W = Math.max(96, Math.ceil(textW + padX * 2));
    const H = 96;
    canvas.width = W;
    canvas.height = H;

    if (ctx) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = color || '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(3, 3, W - 6, H - 6, 22);
      else ctx.rect(3, 3, W - 6, H - 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color || '#f8fafc';
      drawRichText(ctx, str, W * 0.5, H * 0.52, fontSize, '700', 'center');
    }

    const texture = this._applyColorSpace(this.track(new THREE.CanvasTexture(canvas)));
    const material = this.track(new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    }));
    const label = new THREE.Sprite(material);
    label.position.fromArray(position);
    const worldH = 0.42;
    label.scale.set(worldH * (W / H), worldH, 1);
    if (!this.simRoot) return null;
    label.renderOrder = 10;
    this.simRoot.add(label);
    return label;
  }

  resetCamera() {
    if (this._cameraHome) this.setCamera(...this._cameraHome);
  }

  zoomBy(factor) {
    if (!this.camera || !this.THREE) return;
    const target = this.controls?.target || new this.THREE.Vector3(0, 0.6, 0);
    const offset = new this.THREE.Vector3().subVectors(this.camera.position, target);
    const minD = this.controls?.minDistance ?? 2.2;
    const maxD = this.controls?.maxDistance ?? 22;
    const nextLen = Math.max(minD, Math.min(maxD, offset.length() / factor));
    if (offset.lengthSq() > 1e-6) {
      offset.setLength(nextLen);
      this.camera.position.copy(target).add(offset);
      if (this.controls) this.controls.update();
      else this.camera.lookAt(target);
    }
  }

  setCamera(pos, target = [0, 0.6, 0], portraitZoom = 1) {
    if (!this.camera) return;
    this._followingDetail = false;
    this._syncInspectButtons();
    this._cameraHome = [[...pos], [...target], portraitZoom];
    this._frameInstruments = true;
    this._resizeKey = null;
    const aspect = this._viewportAspect || this.camera.aspect || 1.5;
    const distFactor = aspect > 2.2
      ? clamp(aspect / 2.2, 1, 1.45)
      : (aspect < 1.38
        ? clamp(1.38 / Math.max(0.45, aspect), 1, 2.45) / clamp(portraitZoom || 1, 0.7, 1.5)
        : 1);
    this._lastDistFactor = distFactor;
    this.camera.position.set(
      target[0] + (pos[0] - target[0]) * distFactor,
      target[1] + (pos[1] - target[1]) * distFactor,
      target[2] + (pos[2] - target[2]) * distFactor
    );
    this.camera.zoom = 1;
    if (this.controls) {
      this.controls.target.set(target[0], target[1], target[2]);
      this.controls.update();
    } else {
      this.camera.lookAt(target[0], target[1], target[2]);
    }
    this.camera.updateProjectionMatrix();
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * Machine Skill + Anatomy Interactive 3D Studio Inspection System
   * (Explode • Hatched Solid Cutaway • Technical X-Ray • Studio Angles)
   * ═══════════════════════════════════════════════════════════════════════ */

  _mountInspectToolbar() {
    if (typeof document === 'undefined' || !this.container) return;
    const existing = this.container.querySelector('#lab3DInspectBar');
    if (existing) existing.remove();

    const bar = document.createElement('div');
    bar.id = 'lab3DInspectBar';
    bar.className = 'lab3d-inspect-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Kamera Açıları');
    bar.dataset.theme = getStudioTheme(this.theme).light ? 'light' : 'dark';
    bar.innerHTML = `
      <button type="button" class="l3d-btn l3d-cam" id="btn3DIso" data-cam="iso" title="İzometrik Açı">İzo</button>
      <button type="button" class="l3d-btn l3d-cam" id="btn3DFront" data-cam="front" title="Ön Cephe Görünümü">Ön</button>
      <button type="button" class="l3d-btn l3d-cam" id="btn3DTop" data-cam="top" title="Üstten Plan Görünümü">Üst</button>
    `;

    // Prevent clicks/scroll on toolbar from triggering OrbitControls or 3D drag raycasting
    for (const evName of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) {
      bar.addEventListener(evName, (ev) => ev.stopPropagation());
    }

    bar.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('button');
      if (!btn) return;
      ev.stopPropagation();
      const cam = btn.dataset.cam;
      if (cam) this.setCameraPreset(cam);
    });

    this.container.appendChild(bar);
    this._inspectBarEl = bar;
    this._syncInspectButtons();
  }

  _syncInspectButtons() {
    if (!this._inspectBarEl) return;
    const button=this._inspectBarEl.querySelector('[data-cam="detail"]');
    if (!button) return;
    button.classList.toggle('active',Boolean(this._followingDetail));
    button.setAttribute('aria-pressed',String(Boolean(this._followingDetail)));
  }

  setDetailView(resolve) {
    this._followingDetail=false;
    this._detailView=resolve;
    const bar=this._inspectBarEl;
    if(!bar)return;
    bar.querySelector('[data-cam="detail"]')?.remove();
    if(!resolve)return;
    const button=document.createElement('button');
    button.type='button';
    button.className='l3d-btn l3d-cam';
    button.dataset.cam='detail';
    button.title='Düzeneği yakından izle';
    button.textContent='Yakın';
    bar.appendChild(button);
    this._syncInspectButtons();
  }

  _trackDetail(initial=false) {
    const [object,x,y,z,distance,azimuth,elevation]=this._detailView();
    const target=this._detailTarget??=new this.THREE.Vector3();
    const delta=this._detailDelta??=new this.THREE.Vector3();
    if(object)object.getWorldPosition(target);
    else target.set(0,0,0);
    target.add(delta.set(x,y,z));
    if(initial){
      const distanceScale=this._lastDistFactor||1;
      delta.setFromSphericalCoords(distance*distanceScale,(90-elevation)*Math.PI/180,azimuth*Math.PI/180);
      this.camera.position.copy(target).add(delta);
    }else{
      // Translate the eye by the same amount as the target. Keep the user's
      // orbit and zoom, including when a vehicle reverses direction.
      this.camera.position.add(delta.subVectors(target,this.controls.target));
    }
    this.controls.target.copy(target);
    this._frameInstruments=false;
  }

  _resetInspectModes(silent = false) {
    if (this._inspect.xray) {
      this._applyXrayState(false);
    }
    // Restore any exploded offsets before clearing or resetting
    if (this._explodeEntries.size > 0) {
      for (const [obj, entry] of this._explodeEntries.entries()) {
        if (obj && obj.position && entry.applied) {
          obj.position.sub(entry.applied);
        }
      }
      this._explodeEntries.clear();
    }
    this._inspect.explode = 0;
    this._inspect.explodeTarget = 0;
    this._inspect.cutaway = false;
    this._inspect.xray = false;
    if (this._cutPlane) this._cutPlane.constant = 1e5;
    if (this._cutUniform) this._cutUniform.value.set(0, 0, -1, 1e5);
    this._syncInspectButtons();
    if (!silent && typeof this.onControlsChange === 'function') this.onControlsChange();
  }

  _isBenchObject(obj) {
    if (!obj) return false;
    if (obj.userData?.isBench) return true;
    let hasBenchMesh = false;
    let hasNonBenchMesh = false;
    obj.traverse?.((c) => {
      if (c.isMesh) {
        if (c.userData?.isBench) hasBenchMesh = true;
        else hasNonBenchMesh = true;
      }
    });
    return hasBenchMesh && !hasNonBenchMesh;
  }

  _isHelperOrOverlayObject(obj) {
    if (!obj) return true;
    if (obj.isSprite || obj.isLine || obj.isPoints || obj.isLight) return true;
    if (obj.userData?.isDragHandle3D || obj.userData?.isXrayEdge || obj.userData?.isContactAO) return true;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat?.userData?.isArrowMat) return true;
    if (mat?.userData?.isContactAO || (this._sharedTextures?.contactAO && mat?.map === this._sharedTextures.contactAO)) return true;
    if (obj.children?.length && obj.children.every((c) => c.material?.userData?.isArrowMat || c.userData?.isContactAO)) return true;
    return false;
  }

  _getApparatusBounds() {
    const THREE = this.THREE;
    const box = new THREE.Box3();
    if (!THREE || !this.simRoot) return box;
    this.simRoot.updateMatrixWorld(true);
    this.simRoot.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      if (obj.userData?.isBench || obj.userData?.isXrayEdge || obj.userData?.isDragHandle3D || obj.userData?.isContactAO) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (mat?.userData?.isArrowMat || mat?.userData?.isContactAO) return;
      if (this._sharedTextures?.contactAO && mat?.map === this._sharedTextures.contactAO) return;
      box.expandByObject(obj);
    });
    return box;
  }

  _collectExplodeTargets() {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return;
    this._explodeEntries.clear();

    const benchCtrlGroups = new Set(this._benchControls.map((bc) => bc.plate?.parent).filter(Boolean));
    let candidates = this.simRoot.children.filter((c) => (
      c.visible && !this._isBenchObject(c) && !benchCtrlGroups.has(c) && !this._isHelperOrOverlayObject(c)
    ));

    // Most 3D rigs place everything inside 1–2 nested wrapper Groups (e.g. root -> ramp);
    // unwrap up to 3 levels so Explode separates actual mechanical sub-assemblies!
    for (let depth = 0; depth < 3; depth++) {
      if (candidates.length === 1 && candidates[0].isGroup && candidates[0].children.length >= 1) {
        const inner = candidates[0].children.filter((c) => (
          c.visible && !this._isBenchObject(c) && !this._isHelperOrOverlayObject(c)
        ));
        if (inner.length >= 1) candidates = inner;
        else break;
      } else {
        break;
      }
    }

    if (!candidates.length) return;
    this.simRoot.updateMatrixWorld(true);
    const totalBox = new THREE.Box3();
    const partBoxes = new Map();
    for (const part of candidates) {
      const pb = new THREE.Box3().setFromObject(part);
      if (!pb.isEmpty()) {
        partBoxes.set(part, pb);
        totalBox.union(pb);
      }
    }
    if (totalBox.isEmpty()) return;

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    totalBox.getCenter(center);
    totalBox.getSize(size);
    const scaleSpan = clamp(Math.max(size.x, size.y, size.z) * 0.16, 0.34, 0.68);

    const pCenter = new THREE.Vector3();
    candidates.forEach((part, idx) => {
      const pb = partBoxes.get(part);
      if (!pb) return;
      pb.getCenter(pCenter);
      const dir = new THREE.Vector3().subVectors(pCenter, center);
      if (dir.lengthSq() < 1e-4) {
        const angle = (idx / Math.max(1, candidates.length)) * Math.PI * 2;
        dir.set(Math.cos(angle) * 0.45, 0.55, Math.sin(angle) * 0.45);
      } else {
        dir.normalize();
      }
      // Architectural upward-and-outward separation kept cleanly within the studio frame
      const heightBias = clamp((pCenter.y - totalBox.min.y) / Math.max(0.25, size.y), 0, 1);
      const tallDamp = pCenter.y > 2.6 ? 0.45 : 1.0;
      dir.x *= scaleSpan * 0.72;
      dir.z *= scaleSpan * 0.58;
      dir.y = clamp((dir.y * 0.35 + 0.18 + heightBias * 0.62) * scaleSpan * tallDamp, 0.06, 0.78);
      this._explodeEntries.set(part, {
        dir,
        applied: new THREE.Vector3(0, 0, 0)
      });
    });
  }

  setExplode(target = 1) {
    const clamped = clamp(Number(target) || 0, 0, 1);
    if (clamped > 0 && this._explodeEntries.size === 0) {
      this._collectExplodeTargets();
    }
    this._inspect.explodeTarget = clamped;
    this._syncInspectButtons();
    if (typeof this.onControlsChange === 'function') this.onControlsChange();
  }

  setCutaway(enabled = true, cutPos) {
    this._inspect.cutaway = Boolean(enabled);
    if (this._inspect.cutaway) {
      this._enhanceSimRootForMachine();
      let zPlane = cutPos;
      if (!Number.isFinite(zPlane)) {
        const box = this._getApparatusBounds();
        if (!box.isEmpty()) {
          zPlane = (box.min.z + box.max.z) * 0.5 - 0.015;
        } else {
          zPlane = 0.0;
        }
      }
      this._inspect.cutPos = zPlane;
      if (this._cutPlane) this._cutPlane.constant = zPlane;
      if (this._cutUniform) this._cutUniform.value.set(0, 0, -1, zPlane);
    } else {
      if (this._cutPlane) this._cutPlane.constant = 1e5;
      if (this._cutUniform) this._cutUniform.value.set(0, 0, -1, 1e5);
    }
    this._syncInspectButtons();
    if (typeof this.onControlsChange === 'function') this.onControlsChange();
  }

  _applyXrayState(enabled) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return;
    if (enabled) {
      const isLight = getStudioTheme(this.theme).light;
      const edgeHex = isLight ? 0x0369a1 : 0x38bdf8;
      const edgeMat = new THREE.LineBasicMaterial({
        color: edgeHex,
        transparent: true,
        opacity: isLight ? 0.62 : 0.72,
        depthWrite: false
      });
      this._xrayEdgeMat = edgeMat;

      const meshes = [];
      this.simRoot.traverse((obj) => {
        if (!obj.isMesh || !obj.visible) return;
        if (obj.userData?.isBench || obj.userData?.isDragHandle3D || obj.userData?.isXrayEdge) return;
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (!mat || mat.userData?.isArrowMat || mat.map === this._sharedTextures?.contactAO) return;
        meshes.push(obj);
      });

      for (const obj of meshes) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || this._xraySaved.has(m)) continue;
          this._xraySaved.set(m, {
            transparent: m.transparent,
            opacity: m.opacity,
            depthWrite: m.depthWrite,
            roughness: m.roughness
          });
          m.transparent = true;
          m.opacity = m.opacity < 0.45 ? Math.min(m.opacity, 0.20) : 0.22;
          m.depthWrite = false;
          if (typeof m.roughness === 'number') m.roughness = 0.14;
          m.needsUpdate = true;
        }
        const vertCount = obj.geometry?.attributes?.position?.count || 0;
        if (obj.geometry && vertCount > 0 && vertCount < 45000) {
          try {
            const edgesGeo = new THREE.EdgesGeometry(obj.geometry, 26);
            const segs = new THREE.LineSegments(edgesGeo, edgeMat);
            segs.userData.isXrayEdge = true;
            segs.renderOrder = 6;
            obj.add(segs);
            this._xrayEdges.push(segs);
          } catch (_) {}
        }
      }
    } else {
      for (const [m, saved] of this._xraySaved.entries()) {
        if (!m) continue;
        m.transparent = saved.transparent;
        m.opacity = saved.opacity;
        m.depthWrite = saved.depthWrite;
        if (typeof saved.roughness === 'number') m.roughness = saved.roughness;
        m.needsUpdate = true;
      }
      this._xraySaved.clear();
      for (const segs of this._xrayEdges) {
        segs.parent?.remove(segs);
        segs.geometry?.dispose?.();
      }
      this._xrayEdges = [];
      if (this._xrayEdgeMat) {
        this._xrayEdgeMat.dispose?.();
        this._xrayEdgeMat = null;
      }
    }
  }

  setXray(enabled = true) {
    const next = Boolean(enabled);
    if (this._inspect.xray === next) return;
    this._inspect.xray = next;
    this._applyXrayState(next);
    this._syncInspectButtons();
    if (typeof this.onControlsChange === 'function') this.onControlsChange();
  }

  setCameraPreset(preset = 'iso') {
    if (!this.camera || !this.THREE) return;
    const detail=preset==='detail'&&this._detailView&&this.controls;
    if(detail&&this._followingDetail)preset='iso';
    this._followingDetail=Boolean(detail&&preset==='detail');
    this._syncInspectButtons();
    if(this._followingDetail){
      this._trackDetail(true);
      this.controls.update();
      this.onControlsChange?.();
      return;
    }
    if (preset === 'iso') {
      this.resetCamera();
      if (typeof this.onControlsChange === 'function') this.onControlsChange();
      return;
    }
    const homePos = this._cameraHome?.[0] || [5.6, 4.0, 6.8];
    const homeTgt = this._cameraHome?.[1] || [0, 0.8, 0];
    const dist = Math.max(3.4, Math.hypot(
      homePos[0] - homeTgt[0],
      homePos[1] - homeTgt[1],
      homePos[2] - homeTgt[2]
    ));
    let nextPos;
    if (preset === 'front') {
      nextPos = [homeTgt[0], homeTgt[1] + dist * 0.14, homeTgt[2] + dist * 0.96];
    } else if (preset === 'top') {
      nextPos = [homeTgt[0], homeTgt[1] + dist * 0.95, homeTgt[2] + dist * 0.28];
    } else {
      nextPos = homePos;
    }
    this.camera.position.set(nextPos[0], nextPos[1], nextPos[2]);
    if (this.controls) {
      this.controls.target.set(homeTgt[0], homeTgt[1], homeTgt[2]);
      this.controls.update();
    } else {
      this.camera.lookAt(homeTgt[0], homeTgt[1], homeTgt[2]);
    }
    this._frameInstruments = true;
    this.camera.updateProjectionMatrix();
    if (typeof this.onControlsChange === 'function') this.onControlsChange();
  }

  /**
   * Automatically upgrades every apparatus mesh in simRoot with Machine Skill
   * micro-roughness finish maps and hatched solid cutaway shader caps.
   */
  _hasExcludedAncestor(obj) {
    let p = obj;
    while (p && p !== this.simRoot) {
      if (p.userData?.isBench || p.userData?.isDragHandle3D || p.userData?.isXrayEdge || p.userData?.isArrow || p.userData?.isContactAO) {
        return true;
      }
      p = p.parent;
    }
    return false;
  }

  _isContactAOMesh(obj, mat) {
    if (obj.userData?.isContactAO || mat?.userData?.isContactAO) return true;
    return Boolean(this._sharedTextures?.contactAO && mat?.map === this._sharedTextures.contactAO);
  }

  _applyAutoShadowsAndGrounding() {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return;
    if (this._shadowScanRoot === this.simRoot) return;
    this._shadowScanRoot = this.simRoot;
    finishStock(this);
    this._autoContactAOs = [];

    this.simRoot.updateMatrixWorld(true);
    const bench = this._benchMeta;
    const hasBench = Boolean(bench && Number.isFinite(bench.yTop));
    let surfaceY = hasBench ? bench.yTop : 0;
    const maxHalfX = hasBench ? Math.max(0.4, bench.width * 0.48) : 6.8;
    const maxHalfZ = hasBench ? Math.max(0.4, bench.depth * 0.48) : 4.8;
    let lowestSolidY = Infinity;

    const existingAOs = [];
    const resting = [];
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();

    this.simRoot.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const primaryMat = mats[0];
      if (this._isContactAOMesh(obj, primaryMat)) {
        if (!obj.userData.isBench) {
          obj.userData.isContactAO = true;
          obj.castShadow = false;
          obj.receiveShadow = false;
          if (obj.renderOrder === 0) obj.renderOrder = 1;
          tmpBox.setFromObject(obj);
          if (!tmpBox.isEmpty()) {
            existingAOs.push({ minX: tmpBox.min.x, maxX: tmpBox.max.x, minZ: tmpBox.min.z, maxZ: tmpBox.max.z });
          }
        }
        return;
      }
      if (this._hasExcludedAncestor(obj) || obj.userData?.noAutoShadow || obj.userData?.isNoShadow) return;
      if (!primaryMat || primaryMat.userData?.isArrowMat || primaryMat.isMeshBasicMaterial) return;
      if (primaryMat.transparent || primaryMat.wireframe) return;
      const em = primaryMat.emissive;
      const emLuma = em ? (em.r + em.g + em.b) : 0;
      if (emLuma > 0.25 && (primaryMat.emissiveIntensity ?? 1) >= 0.7) return;

      const geo = obj.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (!geo.boundingBox || geo.boundingBox.isEmpty()) return;
      tmpBox.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
      tmpBox.getSize(tmpSize);
      const maxDim = Math.max(tmpSize.x, tmpSize.y, tmpSize.z);
      if (!Number.isFinite(maxDim) || maxDim < 0.045) return;

      const geoType = geo.type || '';
      const isFlatDecal = /Plane|Ring|Circle/i.test(geoType) && tmpSize.y < 0.015;
      if (!isFlatDecal) {
        obj.castShadow = true;
      }
      obj.receiveShadow = true;

      if (!obj.visible || isFlatDecal) return;
      if (tmpSize.y < 0.028 || Math.max(tmpSize.x, tmpSize.z) < 0.10) return;
      if (tmpBox.min.y < lowestSolidY) lowestSolidY = tmpBox.min.y;
      if (tmpBox.max.x < -maxHalfX - 0.35 || tmpBox.min.x > maxHalfX + 0.35) return;
      if (tmpBox.max.z < -maxHalfZ - 0.35 || tmpBox.min.z > maxHalfZ + 0.35) return;
      resting.push({
        obj,
        minX: tmpBox.min.x,
        maxX: tmpBox.max.x,
        minZ: tmpBox.min.z,
        maxZ: tmpBox.max.z,
        minY: tmpBox.min.y,
        members: [obj]
      });
    });

    if (!resting.length) return;
    if (!hasBench) {
      if (!Number.isFinite(lowestSolidY) || lowestSolidY < -0.22 || lowestSolidY > 0.16) return;
      surfaceY = Math.min(0, lowestSolidY);
    }
    const grounded = resting.filter((item) => item.minY >= surfaceY - 0.12 && item.minY <= surfaceY + 0.16);
    if (!grounded.length) return;

    const margin = 0.16;
    const clusters = grounded.map((item) => ({ ...item, members: [item.obj] }));
    let merged = true;
    while (merged) {
      merged = false;
      for (let i = 0; i < clusters.length && !merged; i++) {
        for (let j = i + 1; j < clusters.length; j++) {
          const a = clusters[i];
          const b = clusters[j];
          const overlapX = a.minX - margin <= b.maxX && b.minX - margin <= a.maxX;
          const overlapZ = a.minZ - margin <= b.maxZ && b.minZ - margin <= a.maxZ;
          if (overlapX && overlapZ) {
            a.minX = Math.min(a.minX, b.minX);
            a.maxX = Math.max(a.maxX, b.maxX);
            a.minZ = Math.min(a.minZ, b.minZ);
            a.maxZ = Math.max(a.maxZ, b.maxZ);
            a.minY = Math.min(a.minY, b.minY);
            a.members.push(...b.members);
            clusters.splice(j, 1);
            merged = true;
            break;
          }
        }
      }
    }

    const isCoveredByManualAO = (c) => {
      const cw = Math.max(1e-4, c.maxX - c.minX);
      const cd = Math.max(1e-4, c.maxZ - c.minZ);
      const cArea = cw * cd;
      for (const ex of existingAOs) {
        const ix = Math.max(0, Math.min(c.maxX, ex.maxX) - Math.max(c.minX, ex.minX));
        const iz = Math.max(0, Math.min(c.maxZ, ex.maxZ) - Math.max(c.minZ, ex.minZ));
        if ((ix * iz) / cArea >= 0.42) return true;
      }
      return false;
    };

    const candidates = clusters
      .filter((c) => !isCoveredByManualAO(c))
      .sort((a, b) => ((b.maxX - b.minX) * (b.maxZ - b.minZ)) - ((a.maxX - a.minX) * (a.maxZ - a.minZ)))
      .slice(0, 8);

    const worldPos = new THREE.Vector3();
    for (const c of candidates) {
      const spanX = c.maxX - c.minX;
      const spanZ = c.maxZ - c.minZ;
      const padMinX = Math.max(-maxHalfX, c.minX - Math.min(0.45, spanX * 0.17 + 0.09));
      const padMaxX = Math.min(maxHalfX, c.maxX + Math.min(0.45, spanX * 0.17 + 0.09));
      const padMinZ = Math.max(-maxHalfZ, c.minZ - Math.min(0.42, spanZ * 0.17 + 0.09));
      const padMaxZ = Math.min(maxHalfZ, c.maxZ + Math.min(0.42, spanZ * 0.17 + 0.09));
      const w = padMaxX - padMinX;
      const d = padMaxZ - padMinZ;
      if (w < 0.12 || d < 0.12) continue;

      const cx = (padMinX + padMaxX) * 0.5;
      const cz = (padMinZ + padMaxZ) * 0.5;
      let tracker = null;
      if (c.members.length === 1) {
        tracker = c.members[0];
      } else {
        const firstParent = c.members[0].parent;
        if (firstParent && firstParent !== this.simRoot && spanX < maxHalfX * 1.4 && c.members.every((m) => m.parent === firstParent)) {
          tracker = firstParent;
        }
      }

      const baseMat = this.pbr('contactAO');
      const mat = tracker ? this.track(baseMat.clone()) : baseMat;
      if (tracker) {
        mat.opacity = 0.62;
        mat.userData = { ...(mat.userData || {}), isContactAO: true };
      }
      const ao = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, d)), mat);
      ao.rotation.x = -Math.PI / 2;
      ao.position.set(cx, surfaceY + 0.0045, cz);
      ao.castShadow = false;
      ao.receiveShadow = false;
      ao.renderOrder = 1;
      ao.userData.isContactAO = true;
      ao.userData.isAutoContactAO = true;
      this.simRoot.add(ao);

      if (tracker) {
        tracker.getWorldPosition(worldPos);
        this._autoContactAOs.push({
          decal: ao,
          tracker,
          initX: worldPos.x,
          initY: worldPos.y,
          initZ: worldPos.z,
          baseX: cx,
          baseZ: cz,
          boundX: maxHalfX,
          boundZ: maxHalfZ,
          baseOpacity: 0.62
        });
      }
    }
  }

  _syncAutoContactAOs() {
    if (!this._autoContactAOs || !this._autoContactAOs.length || !this.THREE) return;
    if (!this._aoTmpVec) this._aoTmpVec = new this.THREE.Vector3();
    const v = this._aoTmpVec;
    for (const entry of this._autoContactAOs) {
      if (!entry.tracker || !entry.decal) continue;
      entry.decal.visible = entry.tracker.visible;
      if (!entry.tracker.visible) continue;
      entry.tracker.getWorldPosition(v);
      const nx = entry.baseX + (v.x - entry.initX);
      const nz = entry.baseZ + (v.z - entry.initZ);
      const dy = Math.max(0, v.y - entry.initY);
      const outX = Math.max(0, Math.abs(nx) - entry.boundX);
      const outZ = Math.max(0, Math.abs(nz) - entry.boundZ);
      const edgeFade = clamp(1 - Math.hypot(outX, outZ) / 0.35, 0, 1);
      entry.decal.position.x = clamp(nx, -entry.boundX, entry.boundX);
      entry.decal.position.z = clamp(nz, -entry.boundZ, entry.boundZ);
      const fade = (1 / (1 + dy * 1.15)) * edgeFade;
      const spread = 1 + Math.min(0.45, dy * 0.14);
      entry.decal.scale.set(spread, spread, 1);
      if (entry.decal.material) entry.decal.material.opacity = entry.baseOpacity * fade;
    }
  }

  _enhanceSimRootForMachine() {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return;
    this._applyAutoShadowsAndGrounding();
    if (!this._cutPlane || !this._cutUniform) return;
    if (this._machineScanRoot === this.simRoot) return;
    this._machineScanRoot = this.simRoot;
    const aniso = Math.min(8, this.renderer?.capabilities?.getMaxAnisotropy?.() || 4);

    this.simRoot.traverse((obj) => {
      if (!obj.isMesh || obj.userData?._machineScanned) return;
      obj.userData._machineScanned = true;
      if (obj.userData?.isBench || obj.userData?.isDragHandle3D || obj.userData?.isXrayEdge || obj.userData?.isContactAO) return;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const geoType = obj.geometry?.type || '';
      const isTurnedGeo = /Cylinder|Lathe|Torus|Tube|Sphere|Cone/i.test(geoType);

      for (const mat of mats) {
        if (!mat || mat.userData?.isArrowMat || mat.transparent || mat.isMeshBasicMaterial) continue;
        if (this._isContactAOMesh(obj, mat)) continue;

        // Upgrade raw sim materials that weren't built via vp.pbr() with procedural micro-roughness
        if (!mat.userData?._machineEnhanced && (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) {
          if (!mat.roughnessMap && !mat.map) {
            const finishKind = isTurnedGeo
              ? 'turned'
              : ((mat.metalness || 0) >= 0.35 ? 'brushed' : 'cast');
            const finishTex = getMachineFinishTexture(THREE, finishKind, aniso);
            if (finishTex) {
              mat.roughnessMap = finishTex;
              if (!mat.bumpMap) {
                mat.bumpMap = finishTex;
                mat.bumpScale = finishKind === 'cast' ? 0.008 : 0.004;
              }
            }
          }
          if ((mat.metalness || 0) >= 0.45 && (mat.roughness || 0.5) > 0.42) {
            mat.roughness = 0.34;
          }
          mat.envMapIntensity = Math.max(mat.envMapIntensity || 1.0, 1.28);
          mat.userData = mat.userData || {};
          mat.userData._machineEnhanced = true;
        }

        // Attach solid hatched cutaway section cap shader to every opaque solid apparatus part
        if ((mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) && !mat.userData?._cutPatched) {
          applyMachineCutawayCapPatch(THREE, mat, this._cutUniform, this._cutPlane);
        }
      }
    });
  }

  _updateInspectModes() {
    const diff = this._inspect.explodeTarget - this._inspect.explode;
    if (Math.abs(diff) > 0.001) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dt = this._lastExplodeTs ? Math.min(Math.max((now - this._lastExplodeTs) / 1000, 0.001), 0.05) : (1 / 60);
      this._lastExplodeTs = now;
      if (this.reducedMotion) {
        this._inspect.explode = this._inspect.explodeTarget;
      } else {
        const alpha = 1 - Math.exp(-10.5 * dt);
        this._inspect.explode += diff * alpha;
        if (Math.abs(this._inspect.explodeTarget - this._inspect.explode) < 0.004) {
          this._inspect.explode = this._inspect.explodeTarget;
          this._lastExplodeTs = 0;
        }
      }
      const t = this._inspect.explode;
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      for (const [obj, entry] of this._explodeEntries.entries()) {
        if (!obj || !obj.position) continue;
        const targetX = entry.dir.x * eased;
        const targetY = entry.dir.y * eased;
        const targetZ = entry.dir.z * eased;
        obj.position.x += targetX - entry.applied.x;
        obj.position.y += targetY - entry.applied.y;
        obj.position.z += targetZ - entry.applied.z;
        entry.applied.set(targetX, targetY, targetZ);
      }
      if (Math.abs(this._inspect.explodeTarget - this._inspect.explode) > 0.001) {
        if (typeof this.onControlsChange === 'function') {
          requestAnimationFrame(() => this.onControlsChange?.());
        }
      } else {
        this._lastExplodeTs = 0;
      }
    } else {
      this._lastExplodeTs = 0;
    }
  }

  // A camera-facing meter has a physical width and height even when its centre
  // is on screen. Fit its four edges once after layout, without fighting orbit controls.
  _frameMeterFaces() {
    const camera = this.camera;
    if (!camera?.isPerspectiveCamera || !this.simRoot) return;
    camera.updateMatrixWorld();
    this.simRoot.updateWorldMatrix(true, true);
    const centre = new this.THREE.Vector3(), size = new this.THREE.Vector3();
    const halfHeight = Math.tan(camera.fov * Math.PI / 360);
    const aspect = this._viewportAspect || camera.aspect;
    let extent = 0;
    this.simRoot.traverseVisible(node => {
      if (!node.userData.instrumentDisplay) return;
      centre.setFromMatrixPosition(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      if (centre.z >= -camera.near) return;
      size.setFromMatrixScale(node.matrixWorld);
      const y = Math.abs(centre.y) + size.y / 2;
      const x = Math.abs(centre.x) + size.x / 2;
      extent = Math.max(extent, Math.max(y, x / aspect) / (-centre.z * halfHeight));
    });
    // Fit the entire travel of the front sliders and off-axis optical handles.
    // Work in the unzoomed view so repeated resets never accumulate shrinkage.
    const T = this.THREE, box = new T.Box3();
    const include = (x, y, z) => {
      centre.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      if (centre.z < -camera.near) {
        const edge = Math.max(Math.abs(centre.y), Math.abs(centre.x) / aspect);
        extent = Math.max(extent, edge / (-centre.z * halfHeight));
      }
    };
    const bench = this._benchMeta;
    if (bench) {
      for (const sign of [-1, 1]) {
        include(sign * bench.width / 2, bench.yTop, -bench.depth / 2);
        include(sign * bench.width / 2, bench.yTop - 0.09, bench.depth / 2);
      }
    }
    for (const {mesh, enabled} of this._dragHandles) {
      if (!mesh || (enabled && !enabled())) continue;
      let node = mesh;
      while (node && node.visible) node = node.parent;
      if (node) continue;
      box.setFromObject(mesh);
      if (box.isEmpty()) continue;
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) include(x, y, z);
    }
    // Only move closer when the rest of the apparatus fits too. Decorative
    // geometry can veto magnification, but must never push the camera back.
    const limit = 0.935;
    let zoom = extent > limit ? limit / extent : 1;
    if (extent < limit && !this._followingDetail) {
      this.simRoot.traverseVisible(node => {
        if (extent >= limit || node.userData.isBench || node.userData.isContactAO) return;
        if (!(node.isMesh || node.isLine || node.isPoints)) return;
        const source = node.isInstancedMesh ? node : node.geometry;
        if (!source.boundingBox) source.computeBoundingBox();
        if (!source.boundingBox || source.boundingBox.isEmpty()) return;
        box.copy(source.boundingBox).applyMatrix4(node.matrixWorld);
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) include(x, y, z);
      });
      if (extent > 0 && extent < limit) zoom = Math.min(1.35, limit / extent);
    }
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
  }

  // Orbiting can project rear readouts directly over the moving apparatus.
  // Dock only annotations for this draw, preserving the rig and picking geometry.
  _renderOrbitView() {
    const camera = this.camera, T = this.THREE;
    const draw = () => this.renderer.render(this.scene, camera);
    if (!this.simRoot || !camera.isPerspectiveCamera || !this._cameraHome) return draw();
    const [eye, target] = this._cameraHome;
    const home = new T.Vector3(...target).sub(new T.Vector3(...eye)).normalize();
    if (!this._followingDetail && home.dot(camera.getWorldDirection(new T.Vector3())) > Math.cos(Math.PI / 12)) return draw();

    // A teaching board is a backdrop. From the back retain its frame and
    // graduations, but remove the opaque backing during this draw only.
    const faces = [], backs = [];
    const eyeLocal = new T.Vector3();
    this.simRoot.traverseVisible(node => {
      if (node.userData.backingPanel && node.worldToLocal(eyeLocal.copy(camera.position)).z < 0) {
        backs.push(node);
      }
      if (node.isSprite && node.userData.instrumentDisplay && !node.userData.attachedLabel) {
        faces.push({node, position: node.position.clone(), scale: node.scale.clone()});
      }
    });
    if (!faces.length && !backs.length) return draw();
    const projection = camera.projectionMatrix.elements;
    const depth = Math.max(1, 2 * camera.near);
    const slot = 1.92 / Math.max(1, faces.length);
    try {
      for (const node of backs) node.visible = false;
      faces.forEach(({node, scale}, i) => {
        const parentScale = node.parent.getWorldScale(new T.Vector3());
        const ratio = scale.y * parentScale.y / (scale.x * parentScale.x);
        const slope = ratio * projection[5] / projection[0];
        const width = Math.min(slot - 0.032, 0.74, 0.33 / slope);
        const x = faces.length === 1 ? 0.95 - width / 2 : -0.96 + (i + 0.5) * slot;
        const y = 0.95 - width * slope / 2;
        node.position.set(x * depth / projection[0], y * depth / projection[5], -depth);
        node.parent.worldToLocal(node.position.applyMatrix4(camera.matrixWorld));
        node.scale.x = width * depth / projection[0] / parentScale.x;
        node.scale.y = width * depth * ratio / projection[0] / parentScale.y;
      });
      draw();
    } finally {
      for (const node of backs) node.visible = true;
      for (const {node, position, scale} of faces) {
        node.position.copy(position);
        node.scale.copy(scale);
        node.updateMatrixWorld(true);
      }
    }
  }

  render() {
    if (this._followingDetail&&!this._contextLost) this._trackDetail();
    if (this._frameInstruments && !this._contextLost) {
      this._frameMeterFaces();
      this._frameInstruments = false;
    }
    if (this._contextLost) return;
    if (this.simRoot) {
      this._enhanceSimRootForMachine();
      this._updateInspectModes();
      this._syncAutoContactAOs();
      // Render-order tagging only needs to run once per simulation root.
      if (this._renderOrderScannedFor !== this.simRoot) {
        this.simRoot.traverse((obj) => {
          if (obj.isMesh && obj.renderOrder === 0) {
            const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            if (mat?.userData?.preferredRenderOrder) {
              obj.renderOrder = mat.userData.preferredRenderOrder;
            }
          }
        });
        this._renderOrderScannedFor = this.simRoot;
      }
    }
    if (this.controls) {
      if (this.reducedMotion) this.controls.enableDamping = false;
      this.controls.update();
    }
    if (this.renderer && this.scene && this.camera) {
      showLocation(this);
      this._renderOrbitView();
    }
  }
}
