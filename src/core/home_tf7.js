// ============================================================================
// TYMM Fizik — 2B Ana Sayfa Kontrolcüsü
// 3 canlı düzen:
//   - observatory (Konsept 3 · Koyu Gözlemevi Kokpiti)
//   - workspace   (Konsept 4 · Kenar Çubuklu Çalışma Alanı)
//   - bento       (Konsept 5 · Modüler Bento Kampüs)
// ============================================================================

import { createCatalogueMatcher } from './catalogue.js';
import { LabCanvas2D } from './canvas2d.js';
import { getEkinCutoutUrl } from './city_webgl/portraits_loader.js';
import { getCampusIconEmblem } from './city_webgl/campus_icons.js';

const DAILY_SIM_CODE = 'FİZ.10.2.4';
const FALLBACK_RESUME_CODE = 'FİZ.12.1.4';
const LAYOUT_STORAGE_KEY = 'tymm_home_layout_v2';
const VALID_LAYOUTS = new Set(['observatory', 'workspace', 'bento']);

const GRADE_CHIPS = [
  { key: 'all', label: 'Tümü' },
  { key: '9', label: '9. Sınıf' },
  { key: '10', label: '10. Sınıf' },
  { key: '11', label: '11. Sınıf' },
  { key: '12', label: '12. Sınıf' },
  { key: 'plan', label: '★ Ders Planım' }
];

const GRADE_VAR = {
  9: 'var(--g9)',
  10: 'var(--g10)',
  11: 'var(--g11)',
  12: 'var(--g12)'
};

const FIZ_FULL_SVG = `
<svg viewBox="0 0 180 225" width="128" height="160" fill="none" role="img" aria-label="FİZ — Deney Robotu">
  <defs>
    <linearGradient id="fizCeramic" x1="40" y1="36" x2="144" y2="196" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="48%" stop-color="#F5F1E8"/>
      <stop offset="100%" stop-color="#DAD4C7"/>
    </linearGradient>
    <linearGradient id="fizCeramicShade" x1="90" y1="118" x2="90" y2="192" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FAF8F3"/>
      <stop offset="65%" stop-color="#EAE5DA"/>
      <stop offset="100%" stop-color="#CEC8BA"/>
    </linearGradient>
    <linearGradient id="fizTealCrown" x1="44" y1="34" x2="136" y2="72" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#149488"/>
      <stop offset="55%" stop-color="#0F766E"/>
      <stop offset="100%" stop-color="#0A4F4A"/>
    </linearGradient>
    <linearGradient id="fizBrass" x1="56" y1="108" x2="124" y2="124" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E8D5A8"/>
      <stop offset="45%" stop-color="#C6A25E"/>
      <stop offset="100%" stop-color="#8C6D32"/>
    </linearGradient>
    <linearGradient id="fizVisorGlass" x1="46" y1="58" x2="134" y2="106" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#182538"/>
      <stop offset="55%" stop-color="#0D1522"/>
      <stop offset="100%" stop-color="#070C14"/>
    </linearGradient>
    <linearGradient id="fizEyeGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#99F6E4"/>
      <stop offset="50%" stop-color="#2DD4BF"/>
      <stop offset="100%" stop-color="#0EA5E9"/>
    </linearGradient>
    <linearGradient id="fizBeacon" x1="84" y1="8" x2="96" y2="22" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FF7A3D"/>
      <stop offset="100%" stop-color="#B83A00"/>
    </linearGradient>
    <linearGradient id="fizSlate" x1="62" y1="182" x2="118" y2="202" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <radialGradient id="fizHoverGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.55"/>
      <stop offset="55%" stop-color="#0EA5E9" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="fizGroundShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#0F172A" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Ground shadow & magnetic levitation halo -->
  <ellipse cx="90" cy="213" rx="52" ry="8.5" fill="url(#fizGroundShadow)"/>
  <ellipse cx="90" cy="204" rx="34" ry="7" fill="url(#fizHoverGlow)"/>

  <!-- Precision sensor antenna & terracotta optical beacon -->
  <path d="M90 38 V21" stroke="url(#fizBrass)" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="90" cy="15.5" r="6.5" fill="url(#fizBeacon)" stroke="#1C222B" stroke-width="1.6"/>
  <circle cx="87.8" cy="13.3" r="2" fill="#FFE4D1"/>
  <circle cx="90" cy="15.5" r="10.5" stroke="#D9480F" stroke-opacity="0.26" stroke-width="1.3"/>

  <!-- Floating magnetic propulsion ring -->
  <ellipse cx="90" cy="196" rx="30" ry="5.5" fill="url(#fizSlate)" stroke="#1C222B" stroke-width="1.6"/>
  <ellipse cx="90" cy="195.5" rx="21" ry="2.8" fill="#2DD4BF" fill-opacity="0.78"/>

  <!-- Articulated curved studio arms (floating-gimbal aesthetic) -->
  <g>
    <circle cx="38" cy="136" r="7" fill="url(#fizBrass)" stroke="#1C222B" stroke-width="1.6"/>
    <path d="M33 139 C19 144, 15 162, 24 174" stroke="url(#fizCeramic)" stroke-width="11" stroke-linecap="round"/>
    <path d="M33 139 C19 144, 15 162, 24 174" stroke="#1C222B" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <circle cx="25" cy="175" r="6.5" fill="url(#fizSlate)" stroke="#1C222B" stroke-width="1.5"/>
    <circle cx="25" cy="175" r="2.4" fill="#5EEAD4"/>
  </g>
  <g>
    <circle cx="142" cy="136" r="7" fill="url(#fizBrass)" stroke="#1C222B" stroke-width="1.6"/>
    <path d="M147 139 C161 144, 165 162, 156 174" stroke="url(#fizCeramic)" stroke-width="11" stroke-linecap="round"/>
    <path d="M147 139 C161 144, 165 162, 156 174" stroke="#1C222B" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <circle cx="155" cy="175" r="6.5" fill="url(#fizSlate)" stroke="#1C222B" stroke-width="1.5"/>
    <circle cx="155" cy="175" r="2.4" fill="#5EEAD4"/>
  </g>

  <!-- Tapered ceramic torso pod -->
  <path d="M46 126 C46 118, 56 114, 90 114 C124 114, 134 118, 134 126 L128 175 C126 184, 112 189, 90 189 C68 189, 54 184, 52 175 Z" fill="url(#fizCeramicShade)" stroke="#1C222B" stroke-width="2"/>
  <!-- Subtle architectural ceramic highlight -->
  <path d="M56 123 C68 119, 112 119, 124 123" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="2" stroke-linecap="round"/>

  <!-- Brushed champagne-brass gimbal neck collar -->
  <rect x="68" y="107" width="44" height="11" rx="5.5" fill="url(#fizBrass)" stroke="#1C222B" stroke-width="1.6"/>
  <line x1="76" y1="112.5" x2="104" y2="112.5" stroke="#FFF6DC" stroke-opacity="0.6" stroke-width="1.4" stroke-linecap="round"/>

  <!-- Recessed obsidian chest telemetry bay -->
  <rect x="58" y="128" width="64" height="34" rx="9" fill="url(#fizVisorGlass)" stroke="#1C222B" stroke-width="1.6"/>
  <!-- Subtle oscilloscope grid -->
  <line x1="62" y1="145" x2="118" y2="145" stroke="#38BDF8" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="2 2"/>
  <!-- Live physics sine-wave telemetry -->
  <path d="M63 145 C68 135, 74 135, 79 145 C84 155, 90 155, 95 145 C100 135, 106 135, 111 145 C113 149, 115 149, 117 145" stroke="#2DD4BF" stroke-width="2.2" stroke-linecap="round" fill="none"/>
  <circle cx="95" cy="145" r="2.4" fill="#F97316"/>

  <!-- Chest status diodes & engraved FİZ nameplate -->
  <circle cx="66" cy="173" r="3" fill="#10B981" stroke="#1C222B" stroke-width="1.1"/>
  <circle cx="76" cy="173" r="3" fill="#F59E0B" stroke="#1C222B" stroke-width="1.1"/>
  <rect x="88" y="167" width="34" height="12" rx="6" fill="#14171C"/>
  <text x="105" y="175.5" text-anchor="middle" fill="#FAF8F3" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" letter-spacing="0.6">FİZ</text>

  <!-- Sculpted aerospace-ceramic head shell -->
  <rect x="32" y="38" width="116" height="72" rx="32" fill="url(#fizCeramic)" stroke="#1C222B" stroke-width="2"/>
  <!-- Deep anodized teal crown dome -->
  <path d="M56 38 H124 C137 38, 146 46, 147 56 H33 C34 46, 43 38, 56 38 Z" fill="url(#fizTealCrown)" stroke="#1C222B" stroke-width="1.8"/>
  <path d="M58 43 H122" stroke="#5EEAD4" stroke-opacity="0.38" stroke-width="2" stroke-linecap="round"/>

  <!-- Acoustic side ear-pods -->
  <rect x="23" y="63" width="9" height="24" rx="4.5" fill="url(#fizBrass)" stroke="#1C222B" stroke-width="1.6"/>
  <rect x="148" y="63" width="9" height="24" rx="4.5" fill="url(#fizBrass)" stroke="#1C222B" stroke-width="1.6"/>

  <!-- Panoramic curved obsidian-glass visor -->
  <rect x="43" y="59" width="94" height="42" rx="18" fill="url(#fizVisorGlass)" stroke="#1C222B" stroke-width="1.8"/>
  <!-- Diagonal architectural glass specular reflection -->
  <path d="M56 64 L76 64 L64 96 L48 96 Z" fill="#FFFFFF" fill-opacity="0.06"/>
  <path d="M58 64 H122" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="1.6" stroke-linecap="round"/>

  <!-- Expressive luminous optical eyes & warm smile -->
  <rect x="62" y="71" width="13" height="15" rx="6.5" fill="url(#fizEyeGlow)"/>
  <circle cx="66.5" cy="75.5" r="2.3" fill="#FFFFFF"/>
  <rect x="105" y="71" width="13" height="15" rx="6.5" fill="url(#fizEyeGlow)"/>
  <circle cx="109.5" cy="75.5" r="2.3" fill="#FFFFFF"/>
  <path d="M81 91 Q90 97 99 91" stroke="#5EEAD4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
</svg>`;

const SEARCH_ICON_SVG = `<svg class="search-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.8"/><path d="M13.4 13.4L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ARROW_RIGHT_SVG = `<svg class="icon-arrow" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PLAY_ICON_SVG = `<svg class="icon-play" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.5 3.2L12.6 8L4.5 12.8V3.2Z"/></svg>`;
const SUN_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.6" stroke="currentColor" stroke-width="1.7"/><path d="M10 2.5V4.3M10 15.7V17.5M2.5 10H4.3M15.7 10H17.5M4.7 4.7L6 6M14 14L15.3 15.3M15.3 4.7L14 6M6 14L4.7 15.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const MOON_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FLASK_ICON_SVG = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M7.5 3.2H12.5M8.5 3.2V7.8L4.7 14.3A1.7 1.7 0 0 0 6.2 16.8H13.8A1.7 1.7 0 0 0 15.3 14.3L11.5 7.8V3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 12.6H13.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const BOOKMARK_ICON_SVG = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.8A1.3 1.3 0 0 1 6.8 2.5H13.2A1.3 1.3 0 0 1 14.5 3.8V17L10 13.7L5.5 17V3.8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const BENTO_HERO_MOTIF_SVG = `<svg class="bento-hero-motif" viewBox="0 0 260 150" fill="none" aria-hidden="true">
  <circle cx="212" cy="146" r="126" stroke="var(--accent)" stroke-opacity="0.16" stroke-width="1.3"/>
  <circle cx="212" cy="146" r="92" stroke="var(--g10)" stroke-opacity="0.22" stroke-width="1.3"/>
  <circle cx="212" cy="146" r="58" stroke="var(--g9)" stroke-opacity="0.22" stroke-width="1.3"/>
  <path d="M22 140 C78 88, 134 114, 190 66 C214 46, 236 38, 256 36" stroke="var(--accent)" stroke-opacity="0.26" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="152" cy="36" r="4.5" fill="var(--accent)" fill-opacity="0.58"/>
  <circle cx="194" cy="63" r="3.8" fill="var(--g10)" fill-opacity="0.72"/>
</svg>`;

const BENTO_DAILY_ART_SVG = `<svg class="bento-art-svg" viewBox="0 0 220 120" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="bdGlow" cx="62%" cy="54%" r="44%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.46"/>
      <stop offset="55%" stop-color="#D97706" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#D97706" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bdBase" x1="58" y1="68" x2="194" y2="108" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#9CA3AF"/>
      <stop offset="48%" stop-color="#E5E7EB"/>
      <stop offset="100%" stop-color="#6B7280"/>
    </linearGradient>
    <linearGradient id="bdBaseSide" x1="58" y1="88" x2="194" y2="112" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#374151"/>
      <stop offset="100%" stop-color="#1F2937"/>
    </linearGradient>
    <linearGradient id="bdTower" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#52525B"/>
      <stop offset="55%" stop-color="#27272A"/>
      <stop offset="100%" stop-color="#18181B"/>
    </linearGradient>
    <linearGradient id="bdBrassHi" x1="36" y1="6" x2="216" y2="74" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#926C2C"/>
      <stop offset="28%" stop-color="#F6DC9D"/>
      <stop offset="54%" stop-color="#B98A3E"/>
      <stop offset="78%" stop-color="#FCE7B2"/>
      <stop offset="100%" stop-color="#7A5720"/>
    </linearGradient>
    <linearGradient id="bdBrassLo" x1="28" y1="12" x2="214" y2="86" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#614418"/>
      <stop offset="45%" stop-color="#D7B067"/>
      <stop offset="100%" stop-color="#4A3210"/>
    </linearGradient>
    <radialGradient id="bdSphere" cx="38%" cy="32%" r="64%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="20%" stop-color="#E5E7EB"/>
      <stop offset="48%" stop-color="#52525B"/>
      <stop offset="72%" stop-color="#1C1917"/>
      <stop offset="88%" stop-color="#C29347"/>
      <stop offset="100%" stop-color="#3F3F46"/>
    </radialGradient>
    <linearGradient id="bdLaser" x1="100" y1="82" x2="152" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.1"/>
      <stop offset="45%" stop-color="#FDE68A" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#F97316" stop-opacity="0.25"/>
    </linearGradient>
    <linearGradient id="bdPost" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4B5563"/>
      <stop offset="45%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#374151"/>
    </linearGradient>
  </defs>
  <ellipse cx="132" cy="66" rx="84" ry="50" fill="url(#bdGlow)"/>
  <ellipse cx="132" cy="96" rx="74" ry="18" fill="#090705" fill-opacity="0.34"/>
  <!-- Anodized aluminum base -->
  <polygon points="62,74 78,66 196,101 180,111" fill="url(#bdBase)" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="0.8"/>
  <polygon points="62,74 180,111 180,116 62,79" fill="url(#bdBaseSide)"/>
  <polygon points="180,111 196,101 196,106 180,116" fill="#4B5563"/>
  <circle cx="75" cy="73" r="2.6" fill="#D4A44E" stroke="#5B4015" stroke-width="0.7"/>
  <circle cx="182" cy="105" r="2.6" fill="#D4A44E" stroke="#5B4015" stroke-width="0.7"/>
  <!-- Left & right machined rail stanchions -->
  <rect x="77" y="34" width="12" height="40" rx="1.8" fill="url(#bdPost)"/>
  <circle cx="77" cy="40" r="4.2" fill="#D4A44E" stroke="#5B4015" stroke-width="0.8"/>
  <rect x="167" y="61" width="12" height="44" rx="1.8" fill="url(#bdPost)"/>
  <!-- Rear photogate tower -->
  <path d="M138 44 L152 38 L161 42 L161 78 L147 85 L138 80 Z" fill="url(#bdTower)" stroke="#A1A1AA" stroke-opacity="0.28" stroke-width="0.7"/>
  <polygon points="138,44 152,38 161,42 147,48" fill="#71717A"/>
  <circle cx="143" cy="59" r="5" fill="#F59E0B" fill-opacity="0.42"/>
  <circle cx="143" cy="59" r="2.2" fill="#FEF3C7"/>
  <!-- Rear curved brass rail -->
  <path d="M46 -4 C84 18, 106 60, 141 64 C168 67, 190 48, 224 46" stroke="url(#bdBrassLo)" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M46 -5 C84 17, 106 59, 141 63 C168 66, 190 47, 224 45" stroke="url(#bdBrassHi)" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Amber photogate beam -->
  <line x1="112" y1="77" x2="143" y2="59" stroke="url(#bdLaser)" stroke-width="2" stroke-linecap="round"/>
  <!-- Mirror chrome tungsten sphere -->
  <ellipse cx="129" cy="75" rx="10" ry="3.4" fill="#1C1917" fill-opacity="0.45"/>
  <circle cx="128" cy="63" r="13.5" fill="url(#bdSphere)" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="0.7"/>
  <ellipse cx="123" cy="57" rx="4.2" ry="2.5" transform="rotate(-26 123 57)" fill="#FFFFFF" fill-opacity="0.92"/>
  <circle cx="136" cy="65" r="2.4" fill="#F59E0B" fill-opacity="0.65"/>
  <!-- Front curved brass rail -->
  <path d="M30 -2 C72 26, 95 72, 134 77 C165 81, 188 59, 224 57" stroke="url(#bdBrassLo)" stroke-width="7.2" stroke-linecap="round"/>
  <path d="M30 -3.2 C72 24.8, 95 70.8, 134 75.8 C165 79.8, 188 57.8, 224 55.8" stroke="url(#bdBrassHi)" stroke-width="2.6" stroke-linecap="round"/>
  <!-- Front photogate tower -->
  <path d="M98 63 L111 57 L120 62 L120 97 L107 104 L98 99 Z" fill="url(#bdTower)" stroke="#A1A1AA" stroke-opacity="0.3" stroke-width="0.7"/>
  <polygon points="98,63 111,57 120,62 107,68" fill="#71717A"/>
  <circle cx="103" cy="79" r="2.1" fill="#27272A" stroke="#71717A" stroke-width="0.7"/>
  <!-- Front clamp collar -->
  <circle cx="171" cy="68" r="4.6" fill="#D4A44E" stroke="#5B4015" stroke-width="0.8"/>
</svg>`;

const BENTO_RESUME_ART_SVG = `<svg class="bento-art-svg" viewBox="0 0 220 120" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="brGlow" cx="68%" cy="46%" r="44%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.44"/>
      <stop offset="55%" stop-color="#0284C7" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="brGlass" x1="36" y1="60" x2="218" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E293B" stop-opacity="0.78"/>
      <stop offset="52%" stop-color="#334155" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0.86"/>
    </linearGradient>
    <linearGradient id="brGlassEdge" x1="36" y1="64" x2="218" y2="76" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#BAE6FD" stop-opacity="0.65"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.5"/>
    </linearGradient>
    <linearGradient id="brTiSide" x1="88" y1="62" x2="124" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="30%" stop-color="#F8FAFC"/>
      <stop offset="58%" stop-color="#94A3B8"/>
      <stop offset="86%" stop-color="#E2E8F0"/>
      <stop offset="100%" stop-color="#334155"/>
    </linearGradient>
    <radialGradient id="brTiTop" cx="40%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="58%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#64748B"/>
    </radialGradient>
    <linearGradient id="brDarkSide" x1="124" y1="48" x2="156" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A"/>
      <stop offset="38%" stop-color="#64748B"/>
      <stop offset="72%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#090D16"/>
    </linearGradient>
    <linearGradient id="brPrism" x1="164" y1="26" x2="196" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.88"/>
      <stop offset="48%" stop-color="#38BDF8" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#F8FAFC" stop-opacity="0.78"/>
    </linearGradient>
    <linearGradient id="brBeam" x1="220" y1="30" x2="126" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#38BDF8" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="144" cy="56" rx="80" ry="48" fill="url(#brGlow)"/>
  <ellipse cx="136" cy="106" rx="76" ry="13" fill="#040B14" fill-opacity="0.36"/>
  <!-- Aluminum extrusion rail frame & feet -->
  <rect x="52" y="70" width="9" height="24" rx="1.5" fill="#1E293B" stroke="#64748B" stroke-opacity="0.45" stroke-width="0.7"/>
  <rect x="112" y="96" width="11" height="20" rx="1.5" fill="#0F172A" stroke="#64748B" stroke-opacity="0.5" stroke-width="0.7"/>
  <polygon points="56,77 116,105 222,58 222,66 116,113 56,85" fill="#0F172A" stroke="#475569" stroke-opacity="0.45" stroke-width="0.7"/>
  <!-- Smoked glass micro-perforated plate -->
  <polygon points="40,60 158,20 226,46 118,98" fill="url(#brGlass)" stroke="url(#brGlassEdge)" stroke-width="1.2"/>
  <polygon points="40,60 118,98 118,103 40,65" fill="#0F172A" fill-opacity="0.75"/>
  <polygon points="118,98 226,46 226,51 118,103" fill="#7DD3FC" fill-opacity="0.42"/>
  <!-- Subtle air-jet matrix dots -->
  <g fill="#E0F2FE" fill-opacity="0.32">
    <circle cx="82" cy="60" r="1"/><circle cx="96" cy="55" r="1"/><circle cx="110" cy="50" r="1"/><circle cx="124" cy="45" r="1"/>
    <circle cx="96" cy="67" r="1"/><circle cx="110" cy="62" r="1"/><circle cx="124" cy="57" r="1"/><circle cx="138" cy="52" r="1"/>
    <circle cx="110" cy="74" r="1"/><circle cx="124" cy="69" r="1"/><circle cx="138" cy="64" r="1"/><circle cx="152" cy="59" r="1"/>
    <circle cx="124" cy="81" r="1"/><circle cx="138" cy="76" r="1"/><circle cx="152" cy="71" r="1"/><circle cx="166" cy="66" r="1"/>
  </g>
  <!-- Collimated cyan beam -->
  <path d="M222 30 L184 44 L168 48 L124 94" stroke="#38BDF8" stroke-opacity="0.28" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M222 30 L184 44 L168 48 L130 88" stroke="url(#brBeam)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Reflections beneath floating pucks -->
  <ellipse cx="106" cy="72" rx="16" ry="7.5" fill="#CBD5E1" fill-opacity="0.18"/>
  <ellipse cx="140" cy="59" rx="14.5" ry="6.8" fill="#0F172A" fill-opacity="0.42"/>
  <!-- Dark anodized floating puck -->
  <path d="M126 46 V54 C126 57.6 132.3 60.5 140 60.5 C147.7 60.5 154 57.6 154 54 V46 Z" fill="url(#brDarkSide)"/>
  <ellipse cx="140" cy="46" rx="14" ry="6.2" fill="#334155" stroke="#CBD5E1" stroke-opacity="0.55" stroke-width="0.7"/>
  <!-- Brushed titanium floating puck -->
  <path d="M90 54 V63 C90 67 97.2 70.2 106 70.2 C114.8 70.2 122 67 122 63 V54 Z" fill="url(#brTiSide)"/>
  <ellipse cx="106" cy="54" rx="16" ry="7.2" fill="url(#brTiTop)" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="0.8"/>
  <ellipse cx="106" cy="54" rx="9" ry="3.8" stroke="#64748B" stroke-opacity="0.35" stroke-width="0.6"/>
  <!-- Optical crystal prism -->
  <polygon points="168,31 190,34 176,43" fill="#F0F9FF" fill-opacity="0.92" stroke="#FFFFFF" stroke-width="0.8"/>
  <polygon points="168,31 176,43 176,63 168,51" fill="url(#brPrism)" stroke="#BAE6FD" stroke-width="0.8"/>
  <polygon points="176,43 190,34 190,54 176,63" fill="#7DD3FC" fill-opacity="0.42" stroke="#E0F2FE" stroke-width="0.8"/>
  <!-- Laser emitter barrel -->
  <rect x="202" y="21" width="22" height="14" rx="3" transform="rotate(-18 202 21)" fill="#18181B" stroke="#64748B" stroke-width="0.8"/>
  <circle cx="206" cy="34" r="3.4" fill="#38BDF8" stroke="#E0F2FE" stroke-width="0.9"/>
</svg>`;

const BENTO_CITY_ART_SVG = `<svg class="bento-art-svg" viewBox="0 0 220 120" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="bcGlow" cx="62%" cy="50%" r="46%">
      <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.42"/>
      <stop offset="60%" stop-color="#0D9488" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#0D9488" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bcWater" x1="52" y1="62" x2="152" y2="104" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#14B8A6" stop-opacity="0.62"/>
      <stop offset="55%" stop-color="#0F5C56" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#082F2C" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="bcLand" x1="86" y1="22" x2="206" y2="76" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3F6258"/>
      <stop offset="100%" stop-color="#1E3B34"/>
    </linearGradient>
    <linearGradient id="bcWallL" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8E6"/>
      <stop offset="100%" stop-color="#9EB2AD"/>
    </linearGradient>
    <linearGradient id="bcWallR" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#CBD9D5"/>
    </linearGradient>
    <linearGradient id="bcDome" x1="138" y1="44" x2="168" y2="72" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F1F5F9"/>
      <stop offset="36%" stop-color="#5EEAD4"/>
      <stop offset="68%" stop-color="#0F4C47"/>
      <stop offset="100%" stop-color="#082422"/>
    </linearGradient>
    <linearGradient id="bcSolar" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#1E3A5F"/>
    </linearGradient>
  </defs>
  <ellipse cx="136" cy="60" rx="82" ry="50" fill="url(#bcGlow)"/>
  <ellipse cx="132" cy="101" rx="76" ry="15" fill="#031413" fill-opacity="0.46"/>
  <!-- Isometric cutaway base plinth -->
  <polygon points="44,62 132,20 216,58 130,104" fill="url(#bcLand)"/>
  <polygon points="44,62 110,48 164,82 130,104" fill="url(#bcWater)"/>
  <polygon points="44,62 130,104 130,111 44,69" fill="#0B2321"/>
  <polygon points="44,62 130,104 130,108 44,66" fill="#2DD4BF" fill-opacity="0.24"/>
  <polygon points="130,104 216,58 216,65 130,111" fill="#1C1917"/>
  <!-- Harbor pier & tiny boat -->
  <polygon points="62,64 84,54 89,56 67,67" fill="#E2E8F0"/>
  <ellipse cx="83" cy="66" rx="4.5" ry="1.8" transform="rotate(-24 83 66)" fill="#FFFFFF"/>
  <!-- Glowing petrol-teal campus walkways -->
  <path d="M72 60 L114 48 L142 62 L176 47" stroke="#5EEAD4" stroke-opacity="0.88" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M112 72 L134 65 L154 77" stroke="#2DD4BF" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round"/>
  <!-- Rear left laboratory pavilion -->
  <polygon points="94,35 122,22 146,32 118,45" fill="#F8FAFC"/>
  <polygon points="94,35 118,45 118,57 94,47" fill="url(#bcWallL)"/>
  <polygon points="118,45 146,32 146,44 118,57" fill="url(#bcWallR)"/>
  <polygon points="103,33 121,25 136,31 118,39" fill="url(#bcSolar)" stroke="#E0F2FE" stroke-opacity="0.5" stroke-width="0.5"/>
  <polygon points="98,41 115,48 115,52 98,45" fill="#FDE68A" fill-opacity="0.78"/>
  <!-- Right solar pavilion -->
  <polygon points="162,38 184,28 206,38 184,48" fill="#F8FAFC"/>
  <polygon points="162,38 184,48 184,60 162,50" fill="url(#bcWallL)"/>
  <polygon points="184,48 206,38 206,50 184,60" fill="url(#bcWallR)"/>
  <polygon points="170,36 184,30 198,36 184,42" fill="url(#bcSolar)" stroke="#E0F2FE" stroke-opacity="0.5" stroke-width="0.5"/>
  <polygon points="166,45 181,52 181,56 166,49" fill="#FDE68A" fill-opacity="0.75"/>
  <!-- Glass skybridge -->
  <polygon points="140,40 166,51 166,55 140,44" fill="#99F6E4" fill-opacity="0.58" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="0.5"/>
  <!-- Foreground main physics hall -->
  <polygon points="88,48 118,34 138,43 108,57" fill="#FFFFFF"/>
  <polygon points="88,48 108,57 108,69 88,60" fill="url(#bcWallL)"/>
  <polygon points="108,57 138,43 138,55 108,69" fill="url(#bcWallR)"/>
  <polygon points="112,59 134,49 134,53 112,63" fill="#FDE68A" fill-opacity="0.86"/>
  <!-- Domed titanium & petrol-teal observatory -->
  <ellipse cx="152" cy="70" rx="16" ry="8" fill="#06211F" fill-opacity="0.45"/>
  <path d="M138 61 V69 C138 72.8 144.3 76 152 76 C159.7 76 166 72.8 166 69 V61 Z" fill="#CBD5E1"/>
  <path d="M138 61 A14 14 0 0 1 166 61 Z" fill="url(#bcDome)" stroke="#E2E8F0" stroke-opacity="0.65" stroke-width="0.7"/>
  <path d="M148 47.6 C146 53, 146 58, 147 62 L152 62 C151 58, 151.5 52.5, 154 47.2 Z" fill="#0B1F1E" stroke="#F1F5F9" stroke-width="0.6"/>
  <circle cx="150" cy="54" r="2.1" fill="#5EEAD4"/>
  <!-- Miniature oak clusters -->
  <g>
    <circle cx="72" cy="52" r="4.2" fill="#2F6B4E"/><circle cx="71" cy="50.8" r="2.2" fill="#68A377"/>
    <circle cx="176" cy="65" r="4.5" fill="#2F6B4E"/><circle cx="175" cy="63.6" r="2.4" fill="#68A377"/>
    <circle cx="195" cy="57" r="4" fill="#285C43"/><circle cx="194" cy="55.8" r="2.1" fill="#68A377"/>
    <circle cx="156" cy="27" r="3.8" fill="#285C43"/><circle cx="155" cy="25.8" r="2" fill="#68A377"/>
  </g>
</svg>`;

const EKIN_GRADE_TIPS = {
  all: {
    speaker: 'Ekin & FİZ · Genel Rehber',
    badge: '9–12. Sınıf',
    text: 'Merhaba! Ben Ekin, yanımdaki deney robotumuz FİZ. 9–12. sınıf MEB fizik kazanımlarının tamamı için {COUNT} etkileşimli 2B ve 3B simülasyon hazır. Aşağıdan sınıfını seç; seçtiğin sınıfın ünitelerini ve deney ipuçlarını hemen göstereyim.',
    topics: ['Kuvvet ve Hareket', 'Elektrik', 'Optik', 'Dalgalar']
  },
  9: {
    speaker: 'Ekin & FİZ · 9. Sınıf',
    badge: '9. Sınıf',
    text: '9. sınıfta fiziğin temel yapı taşlarını keşfediyoruz: temel/türetilmiş nicelikler, skaler-vektörel büyüklükler, hareket grafikleri, Pascal ve Arşimet ilkeleri ile ısı-sıcaklık deneyleri. Simülasyonlarda vektör oklarını açıp canlı tablo ve grafikten anlık ölçüm alabilirsin.',
    topics: ['Fizik Bilimi ve Kariyer Keşfi', 'Kuvvet ve Hareket', 'Akışkanlar', 'Enerji']
  },
  10: {
    speaker: 'Ekin & FİZ · 10. Sınıf',
    badge: '10. Sınıf',
    text: '10. sınıfta mekanik enerji korunumu, elektrik devrelerinde Ohm yasası, direnç bağlantıları ve yay-su-ses dalgaları odak noktamız. Devrelerde gerilim ve direnci değiştirip akım-güç ilişkisini, dalgalarda ise frekans ve dalga boyunu canlı osiloskopta test edebilirsin.',
    topics: ['Kuvvet ve Hareket', 'Enerji', 'Elektrik', 'Dalgalar']
  },
  11: {
    speaker: 'Ekin & FİZ · 11. Sınıf',
    badge: '11. Sınıf',
    text: '11. sınıf zengin deney setiyle geliyor: iki boyutta atış hareketleri, itme-momentum çarpışmaları, elektrik-manyetizma alan çizgileri ve küresel ayna, mercek, kırılma optiği. Sahnedeki cisimleri doğrudan sürükleyip 2B vektör görünümü ile 3B laboratuvar arasında geçiş yapabilirsin.',
    topics: ['Kuvvet ve Hareket', 'Elektrik ve Manyetizma', 'Optik']
  },
  12: {
    speaker: 'Ekin & FİZ · 12. Sınıf',
    badge: '12. Sınıf',
    text: '12. sınıfta düzgün çembersel hareket, basit harmonik salınım, dalga girişimi, atom modelleri, fotoelektrik olay ve çekirdek fiziği seni bekliyor. Parametreleri değiştirerek periyot, frekans ve enerji seviyelerinin nasıl değiştiğini gerçek denklemlerle doğrulayabilirsin.',
    topics: ['Kuvvet ve Hareket', 'Dalgalar', 'Madde ve Doğası']
  }
};

function renderLayoutSwitcherMarkup(extraClass = '', idAttr = '') {
  const idPart = idAttr ? ` id="${idAttr}"` : '';
  const cls = ['tf7-layout-switch', extraClass].filter(Boolean).join(' ');
  return `
    <div${idPart} class="${cls}" role="group" aria-label="Ana sayfa tasarımı">
      <button type="button" class="tf7-layout-btn" data-home-layout="observatory" aria-pressed="false" title="Konsept 3 · Koyu Gözlemevi Kokpiti"><span class="l-num">3</span><span class="l-txt">Gözlemevi</span></button>
      <button type="button" class="tf7-layout-btn" data-home-layout="workspace" aria-pressed="false" title="Konsept 4 · Kenar Çubuklu Çalışma Alanı"><span class="l-num">4</span><span class="l-txt">Çalışma</span></button>
      <button type="button" class="tf7-layout-btn" data-home-layout="bento" aria-pressed="false" title="Konsept 5 · Modüler Bento Kampüs"><span class="l-num">5</span><span class="l-txt">Bento</span></button>
    </div>
  `;
}

function readSavedLayout() {
  try {
    const raw = window.localStorage?.getItem(LAYOUT_STORAGE_KEY);
    if (raw && VALID_LAYOUTS.has(raw)) return raw;
  } catch (_) {
    // Ignore storage access failures in private/file modes
  }
  return 'bento';
}

function writeSavedLayout(layout) {
  try {
    window.localStorage?.setItem(LAYOUT_STORAGE_KEY, layout);
  } catch (_) {
    // Ignore storage access failures
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// ============================================================================
// MAIN CONTROLLER FACTORY
// ============================================================================

export function createHomeTF7({
  rootEl,
  getSims,
  getAppState,
  getCatalogueMetadata,
  getCurriculumLabel,
  getVisitedSims,
  getVisitedCodes,
  getLastVisitedSim,
  onSelectSim,
  onTogglePlan,
  onOpenSandbox,
  onOpenMissions,
  onResumeLastSim,
  onOpenCity,
  onOpenMuseum,
  onPreloadCity,
  onPreloadMuseum,
  onToggleTheme
}) {
  let mounted = false;
  let running = false;
  let homeEl = null;
  let activeLayout = readSavedLayout();
  let observatoryTone = 'dark';

  // Real LabCanvas2D HiDPI thumbnail cache + IntersectionObserver
  let cardObserver = null;
  const cardMetaMap = new WeakMap();
  const thumbCache = new Map();
  let thumbLab = null;

  function isGlobalDark(themeOverride) {
    const current = themeOverride || getAppState?.()?.theme || document.documentElement.dataset.theme || 'okul-lab';
    return current === 'midnight' || current === 'obsidian' || current === 'dark';
  }

  function getResolvedSurface(themeOverride) {
    if (activeLayout === 'observatory') return observatoryTone;
    return isGlobalDark(themeOverride) ? 'dark' : 'light';
  }

  function getActiveThumbTheme() {
    return getResolvedSurface() === 'dark' ? 'midnight' : 'okul-lab';
  }

  function getThumbDpr() {
    if (typeof window === 'undefined') return 2;
    return Math.min(2, Math.max(1.5, Number(window.devicePixelRatio) || 2));
  }

  function ensureThumbLab() {
    if (thumbLab) return thumbLab;
    if (typeof document === 'undefined') return null;
    const dpr = getThumbDpr();
    const logW = 720;
    const logH = 405;
    const off = document.createElement('canvas');
    off.width = Math.round(logW * dpr);
    off.height = Math.round(logH * dpr);
    const lab = new LabCanvas2D(off);
    lab.dpr = dpr;
    lab.width = logW;
    lab.height = logH;
    lab.insets = { top: 8, right: 8, bottom: 8, left: 8 };
    lab.theme = getActiveThumbTheme();
    lab.showGrid = true;
    lab.showVectors = true;
    lab.showLabels = true;
    lab.reducedMotion = true;
    thumbLab = lab;
    return thumbLab;
  }

  function ensureThumbCanvas(slot) {
    if (!slot) return null;
    const dpr = getThumbDpr();
    const cssW = Math.max(280, Math.round(slot.clientWidth || 380));
    const cssH = Math.max(150, Math.round(slot.clientHeight || 210));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    let canvas = slot.querySelector('canvas.unit-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'unit-canvas';
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.setAttribute('aria-hidden', 'true');
      slot.appendChild(canvas);
    } else if (Math.abs(canvas.width - targetW) > 16 || Math.abs(canvas.height - targetH) > 16) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return canvas;
  }

  function renderRealSimThumb(targetCanvas, meta) {
    if (!targetCanvas || !meta) return;
    const sim = meta.sim;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const labTheme = getActiveThumbTheme();
    const cacheKey = sim?.code ? `${labTheme}|${sim.code}|${targetCanvas.width}x${targetCanvas.height}` : '';
    if (cacheKey && thumbCache.has(cacheKey)) {
      const snap = thumbCache.get(cacheKey);
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(snap, 0, 0, targetCanvas.width, targetCanvas.height);
      meta.drawnOnce = true;
      meta.theme = labTheme;
      return;
    }

    if (sim && typeof sim.render2D === 'function') {
      const lab = ensureThumbLab();
      if (lab) {
        try {
          const st = { t: 0, finished: false };
          if (Array.isArray(sim.screens) && sim.screens.length > 0) {
            st.activeScreen = sim.screens[0].id;
          }
          (sim.controls || []).forEach((c) => {
            st[c.id] = c.default;
          });
          if (typeof sim.init === 'function') sim.init(st);
          if (typeof sim.update === 'function') {
            for (let i = 0; i < 15; i++) {
              st.t += 0.03;
              sim.update(st, 0.03);
              if (st.finished) break;
            }
          }
          const dpr = getThumbDpr();
          const aspect = targetCanvas.width / Math.max(1, targetCanvas.height);
          const logW = 720;
          const logH = Math.max(250, Math.min(440, Math.round(logW / Math.max(1.45, Math.min(3.1, aspect)))));
          lab.dpr = dpr;
          lab.width = logW;
          lab.height = logH;
          lab.theme = labTheme;
          lab.canvas.width = Math.round(logW * dpr);
          lab.canvas.height = Math.round(logH * dpr);
          lab.insets = { top: 8, right: 8, bottom: 8, left: 8 };
          lab.zoom = 1.06;
          lab.panX = 0;
          lab.panY = 0;
          lab.frameOffsetWorld = { x: 0, y: 0 };
          lab.showVectors = true;
          lab.showFBD = false;
          lab.showRayDecomp = false;
          lab.showRuler = false;
          lab.showProtractor = false;
          lab.beginFrame();
          sim.render2D(lab, st);
          lab.endFrame();

          const snap = document.createElement('canvas');
          snap.width = targetCanvas.width;
          snap.height = targetCanvas.height;
          const sctx = snap.getContext('2d');
          if (sctx) {
            sctx.imageSmoothingEnabled = true;
            sctx.imageSmoothingQuality = 'high';
            sctx.drawImage(lab.canvas, 0, 0, snap.width, snap.height);
            if (cacheKey) {
              thumbCache.set(cacheKey, snap);
              if (thumbCache.size > 96) thumbCache.delete(thumbCache.keys().next().value);
            }
            ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
            ctx.drawImage(snap, 0, 0, targetCanvas.width, targetCanvas.height);
            meta.drawnOnce = true;
            meta.theme = labTheme;
            return;
          }
        } catch (_) {
          // Fallback background if a sim needs live DOM
        }
      }
    }

    ctx.fillStyle = labTheme === 'dark' || labTheme === 'midnight' ? '#0B1220' : '#F4F8F7';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    meta.drawnOnce = true;
    meta.theme = labTheme;
  }

  function getDailySim() {
    const sims = getSims?.() || [];
    if (!sims.length) return null;
    return sims.find((s) => s.code === DAILY_SIM_CODE) || sims[0];
  }

  function getResumeOrSuggestedSim() {
    const last = getLastVisitedSim?.();
    if (last) return { sim: last, isResume: true };
    const sims = getSims?.() || [];
    if (!sims.length) return { sim: null, isResume: false };
    const suggested = sims.find((s) => s.code === FALLBACK_RESUME_CODE) || sims.find((s) => s.code !== DAILY_SIM_CODE) || sims[0];
    return { sim: suggested, isResume: false };
  }

  function launchDailySim() {
    const daily = getDailySim();
    if (daily) onSelectSim?.(daily);
  }

  function setEkinTip(gradeKey) {
    if (!homeEl) return;
    const key = String(gradeKey);
    const tip = EKIN_GRADE_TIPS[key] || EKIN_GRADE_TIPS.all;
    const spk = homeEl.querySelector('#efHeroSpeaker');
    const badge = homeEl.querySelector('#efHeroBadge');
    const txt = homeEl.querySelector('#efHeroMessage');
    const topicsEl = homeEl.querySelector('#efHeroTopics');
    const totalCount = (getSims?.() || []).length;
    if (spk) spk.textContent = tip.speaker;
    if (badge) badge.textContent = tip.badge || '9–12. Sınıf';
    if (txt) txt.textContent = tip.text.replace('{COUNT}', String(totalCount));
    if (topicsEl) {
      topicsEl.innerHTML = (tip.topics || [])
        .map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span>${ARROW_RIGHT_SVG}</button>`)
        .join('');
    }
    homeEl.querySelectorAll('[data-ef-grade]').forEach((btn) => {
      const act = btn.dataset.efGrade === key;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
  }

  function applySearchValue(rawValue, sourceEl = null) {
    const value = String(rawValue ?? '');
    const state = getAppState?.();
    if (state) state.homeSearch = value;
    const primary = homeEl?.querySelector('#homeSearch');
    const bentoInput = homeEl?.querySelector('#bentoHeroSearch');
    if (primary && primary !== sourceEl && primary.value !== value) primary.value = value;
    if (bentoInput && bentoInput !== sourceEl && bentoInput.value !== value) bentoInput.value = value;
    renderRackGrid();
  }

  function selectGrade(gradeKey) {
    const grade = String(gradeKey || 'all');
    const state = getAppState?.();
    if (state) {
      state.homeGrade = grade;
      state.homeTheme = 'all';
    }
    setEkinTip(grade);
    syncGradeChips();
    renderUnitPills();
    renderRackGrid();
  }

  function syncLayoutButtons() {
    if (!homeEl) return;
    homeEl.dataset.layout = activeLayout;
    homeEl.querySelectorAll('[data-home-layout]').forEach((btn) => {
      const act = btn.dataset.homeLayout === activeLayout;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
  }

  function setLayout(nextLayout) {
    if (!VALID_LAYOUTS.has(nextLayout) || !homeEl) return;
    activeLayout = nextLayout;
    if (nextLayout === 'observatory') {
      observatoryTone = 'dark';
    }
    writeSavedLayout(activeLayout);
    syncLayoutButtons();
    syncTheme();
    renderRackGrid();
  }

  // --------------------------------------------------------------------------
  // INITIAL MOUNT
  // --------------------------------------------------------------------------

  function ensureMounted() {
    if (mounted || !rootEl) return;

    const sims = getSims?.() || [];
    const totalCount = sims.length || 126;
    const countByGrade = { all: totalCount, 9: 0, 10: 0, 11: 0, 12: 0 };
    for (const s of sims) {
      if (countByGrade[s.grade] !== undefined) countByGrade[s.grade]++;
    }

    const gradeChipsMarkup = GRADE_CHIPS.map((g) => {
      const countBadge = g.key === 'plan'
        ? `<span class="fchip-count" id="homePlanCount">0</span>`
        : `<span class="fchip-count">${countByGrade[g.key] ?? 0}</span>`;
      return `<button type="button" class="fchip home-grade-btn" data-home-grade="${g.key}" aria-pressed="${g.key === 'all'}"><span>${g.label}</span>${countBadge}</button>`;
    }).join('');

    const railGradesMarkup = GRADE_CHIPS.map((g) => {
      const dot = GRADE_VAR[g.key] ? `<span class="grade-dot" style="--dot: ${GRADE_VAR[g.key]}" aria-hidden="true"></span>` : '';
      const countBadge = g.key === 'plan'
        ? `<span class="rail-count" data-rail-plan-count>0</span>`
        : `<span class="rail-count">${countByGrade[g.key] ?? 0}</span>`;
      return `<button type="button" class="rail-grade-btn" data-rail-grade="${g.key}" aria-pressed="${g.key === 'all'}"><span class="rail-grade-left">${dot}<span>${g.label}</span></span>${countBadge}</button>`;
    }).join('');

    const initialSurface = getResolvedSurface();

    rootEl.innerHTML = `
      <div id="tf7Home" class="tf7-home" data-layout="${activeLayout}" data-surface="${initialSurface}">
        <div class="tf7-shell">
          <header id="tf7Nav" class="tf7-nav">
            <div class="tf7-nav-inner">
              <a href="#tf7Hero" class="tf7-brand" aria-label="TYMM Fizik başa dön">
                ${getCampusIconEmblem('brand', 'currentColor', 'brand')}
                <span class="tf7-brand-name">TYMM Fizik</span>
              </a>

              <nav class="tf7-nav-links" aria-label="Ana gezinme">
                <button type="button" class="nav-item tf7-nav-experiments active" data-nav-experiments="true">
                  ${FLASK_ICON_SVG}
                  <span>Deneyler</span>
                </button>
                <button type="button" id="btnHomeOpenCity" class="nav-item tf7-nav-city" title="3B Fizik Şehrini Aç">
                  ${getCampusIconEmblem('observatory', 'currentColor', 'sm')}
                  <span>3B Fizik Şehri</span>
                </button>
                <button type="button" id="btnHomeOpenMuseum" class="nav-item" title="3B Bilim Tarihi Müzesini Gez">
                  ${getCampusIconEmblem('museum', 'currentColor', 'sm')}
                  <span>Bilim Müzesi</span>
                </button>
                <button type="button" id="btnHeroSandbox" class="nav-item">
                  ${getCampusIconEmblem('sandbox', 'currentColor', 'sm')}
                  <span>Serbest Lab</span>
                </button>
                <button type="button" id="btnHomeMissions" class="nav-item">
                  ${getCampusIconEmblem('repair', 'currentColor', 'sm')}
                  <span>Görevler</span>
                </button>
                <button type="button" id="btnHomeResumeSim" class="nav-item tf7-nav-resume" hidden>Son Deney</button>
              </nav>

              <div class="tf7-rail-grades" role="group" aria-label="Sınıf filtresi">
                <span class="tf7-rail-label">Sınıflar</span>
                ${railGradesMarkup}
              </div>

              <div class="tf7-nav-utils">
                ${renderLayoutSwitcherMarkup('', 'tf7LayoutSwitcher')}
                <button type="button" id="btnHomeThemeToggle" class="nav-icon-btn tf7-theme-toggle" aria-pressed="${initialSurface === 'dark'}" title="${initialSurface === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}" aria-label="${initialSurface === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}">
                  <span class="tf7-theme-ico" aria-hidden="true">${initialSurface === 'dark' ? SUN_ICON_SVG : MOON_ICON_SVG}</span>
                  <span class="tf7-theme-lbl">${initialSurface === 'dark' ? 'Açık' : 'Koyu'}</span>
                </button>
              </div>
            </div>
          </header>

          <div class="tf7-main">
            <section id="tf7Hero" class="tf7-hero" aria-labelledby="homeTitle">
              <div class="tf7-hero-bg" aria-hidden="true"></div>
              <div class="tf7-wrap tf7-hero-inner">
                <div class="tf7-hero-copy">
                  <h1 id="homeTitle" class="poster">
                    Fiziği <span class="hl">deneyerek</span><br>
                    keşfet ve öğren.
                  </h1>

                  <p class="bento-hero-lead">
                    Değişkenleri değiştir, sonucu anlık grafiklerde izle ve formüllerin arkasındaki mantığı kendi gözünle gör. İster doğrudan bir deney aç ister aşağıdan sınıfına göre ilerle.
                  </p>

                  <div class="hero-ctas">
                    <a href="#tf7Rack" class="btn primary">
                      <span>Deneyleri Keşfet</span>
                      ${ARROW_RIGHT_SVG}
                    </a>
                    <button type="button" id="btnHeroDailySim" class="btn secondary">
                      ${PLAY_ICON_SVG}
                      <span>Günün Deneyini Aç</span>
                    </button>
                    <div class="bento-inline-search">
                      ${SEARCH_ICON_SVG}
                      <input type="search" id="bentoHeroSearch" placeholder="Konu, deney veya kod ara…" autocomplete="off" aria-label="Hızlı deney ara">
                    </div>
                  </div>
                  ${BENTO_HERO_MOTIF_SVG}
                </div>

                <div id="tf7EkinFiz" class="ef-hero-module">
                  <div class="mod-head">
                    <div class="mod-title-group">
                      <span class="led on" aria-hidden="true"></span>
                      <span class="mod-name">Ekin &amp; FİZ · Akıllı Deney Rehberi</span>
                    </div>
                    <span id="efHeroBadge" class="mod-badge">9–12. Sınıf</span>
                  </div>

                  <div class="ef-hero-body">
                    <div class="ef-stage">
                      <div class="ef-stage-halo" aria-hidden="true"></div>
                      <img
                        src="${getEkinCutoutUrl()}"
                        alt="Ekin — Lise Fizik Laboratuvar Rehberi"
                        class="ef-ekin-img"
                        decoding="async"
                      />
                      <div class="ef-fiz-figure" title="FİZ · Deney Robotu">
                        ${FIZ_FULL_SVG}
                      </div>
                    </div>

                    <div class="ef-panel">
                      <div class="ef-bubble">
                        <span id="efHeroSpeaker" class="ef-speaker">${escapeHtml(EKIN_GRADE_TIPS.all.speaker)}</span>
                        <p id="efHeroMessage" class="ef-msg">${escapeHtml(EKIN_GRADE_TIPS.all.text.replace('{COUNT}', String(totalCount)))}</p>
                        <div id="efHeroTopics" class="ef-topics" aria-label="Öne çıkan üniteler">
                          ${EKIN_GRADE_TIPS.all.topics.map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span>${ARROW_RIGHT_SVG}</button>`).join('')}
                        </div>
                      </div>

                      <div class="ef-quick-group">
                        <span class="ef-quick-label">Hızlı Sınıf Rehberi</span>
                        <div class="ef-grade-row" role="group" aria-label="Ekin ve FİZ hızlı sınıf seçimi">
                          <button type="button" class="ef-grade-btn" data-ef-grade="9" aria-pressed="false"><span class="grade-dot" style="--dot: var(--g9)" aria-hidden="true"></span><span>9. Sınıf</span></button>
                          <button type="button" class="ef-grade-btn" data-ef-grade="10" aria-pressed="false"><span class="grade-dot" style="--dot: var(--g10)" aria-hidden="true"></span><span>10. Sınıf</span></button>
                          <button type="button" class="ef-grade-btn" data-ef-grade="11" aria-pressed="false"><span class="grade-dot" style="--dot: var(--g11)" aria-hidden="true"></span><span>11. Sınıf</span></button>
                          <button type="button" class="ef-grade-btn" data-ef-grade="12" aria-pressed="false"><span class="grade-dot" style="--dot: var(--g12)" aria-hidden="true"></span><span>12. Sınıf</span></button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="tf7-wrap tf7-bento-row" aria-label="Hızlı erişim">
                <button type="button" class="bento-tile is-daily" data-bento-daily="true">
                  <img class="bento-tile-photo" src="assets/home/bento-daily.jpg" alt="" loading="eager" decoding="async" />
                  <span class="bento-tile-copy">
                    <span class="bento-tile-kicker">Günün Deneyi</span>
                    <strong class="bento-tile-title" id="bentoDailyTitle"></strong>
                  </span>
                  <span class="bento-tile-art" aria-hidden="true">${BENTO_DAILY_ART_SVG}</span>
                  <span class="bento-tile-circle" aria-hidden="true">${PLAY_ICON_SVG}</span>
                </button>

                <button type="button" class="bento-tile is-resume" data-bento-resume="true">
                  <img class="bento-tile-photo" src="assets/home/bento-resume.jpg" alt="" loading="eager" decoding="async" />
                  <span class="bento-tile-copy">
                    <span class="bento-tile-kicker" id="bentoResumeKicker">Önerilen Deney</span>
                    <strong class="bento-tile-title" id="bentoResumeTitle"></strong>
                  </span>
                  <span class="bento-tile-art" aria-hidden="true">${BENTO_RESUME_ART_SVG}</span>
                  <span class="bento-tile-circle" aria-hidden="true">${ARROW_RIGHT_SVG}</span>
                </button>

                <button type="button" class="bento-tile is-city" data-portal-action="city">
                  <img class="bento-tile-photo" src="assets/home/bento-city.jpg" alt="" loading="eager" decoding="async" />
                  <span class="bento-tile-copy">
                    <span class="bento-tile-kicker">3B Fizik Şehri</span>
                    <strong class="bento-tile-title">Şehri Keşfet</strong>
                  </span>
                  <span class="bento-tile-art" aria-hidden="true">${BENTO_CITY_ART_SVG}</span>
                  <span class="bento-tile-circle" aria-hidden="true">${ARROW_RIGHT_SVG}</span>
                </button>
              </div>
            </section>

            <div class="tf7-toolbar-shell">
              <div class="tf7-wrap">
                <div class="toolbar-bar">
                  <div class="search-wrap">
                    ${SEARCH_ICON_SVG}
                    <input
                      id="homeSearch"
                      type="search"
                      placeholder="Konu, kavram veya kod ara (ör. sarkaç, ohm, FİZ.11)…"
                      autocomplete="off"
                      aria-label="Fizik deneyi ara"
                    >
                    <kbd aria-hidden="true">/</kbd>
                  </div>

                  <button type="button" class="btn secondary small ws-daily-btn" data-bento-daily="true">
                    ${PLAY_ICON_SVG}
                    <span>Günün Deneyi</span>
                  </button>

                  ${renderLayoutSwitcherMarkup('ws-layout-switch')}

                  <div class="fchips" role="group" aria-label="Sınıf filtresi">
                    ${gradeChipsMarkup}
                  </div>
                </div>
              </div>
            </div>

            <section id="tf7Rack" class="tf7-rack" aria-labelledby="homeCatalogTitle">
              <div class="tf7-wrap">
                <div class="rack-head" id="tf7RackHead">
                  <h2 id="homeCatalogTitle" tabindex="-1">Fizik Deneyleri</h2>
                  <div id="tf7Count" class="rack-count" aria-live="polite" hidden></div>
                </div>

                <div id="homeUnitPills" class="unit-pills" role="group" aria-label="Ünite filtresi"></div>

                <div id="homeGrid" class="rack-grid" role="list"></div>
              </div>
            </section>

            <footer class="tf7-footer">
              <div class="tf7-wrap tf7-footer-inner">
                <div class="footer-brand">
                  ${getCampusIconEmblem('brand', 'var(--accent)', 'sm')}
                  <span>TYMM Fizik</span>
                </div>
                <div class="footer-links">
                  <a href="assets/scientists/licenses.html" class="footer-link">Kaynaklar ve Lisanslar</a>
                  <a href="#tf7Hero" class="footer-link">Yukarı Çık ↑</a>
                </div>
              </div>
            </footer>
          </div>
        </div>
      </div>
    `;

    homeEl = rootEl.querySelector('#tf7Home');
    mounted = true;

    syncLayoutButtons();
    bindEvents();
    setupCardObserver();
  }

  function bindEvents() {
    homeEl.querySelector('#btnHomeResumeSim')?.addEventListener('click', () => {
      const last = getLastVisitedSim?.();
      if (last) onResumeLastSim?.(last);
    });

    homeEl.querySelector('[data-nav-experiments]')?.addEventListener('click', () => {
      selectGrade('all');
      applySearchValue('');
    });

    const bindHoverPreload = (el, fn) => {
      if (!el || typeof fn !== 'function') return;
      const trigger = () => fn();
      el.addEventListener('pointerenter', trigger, { once: true, passive: true });
      el.addEventListener('focus', trigger, { once: true, passive: true });
    };
    const btnOpenCity = homeEl.querySelector('#btnHomeOpenCity');
    const btnOpenMuseum = homeEl.querySelector('#btnHomeOpenMuseum');
    btnOpenCity?.addEventListener('click', () => onOpenCity?.());
    btnOpenMuseum?.addEventListener('click', () => onOpenMuseum?.());
    bindHoverPreload(btnOpenCity, onPreloadCity);
    bindHoverPreload(btnOpenMuseum, onPreloadMuseum);
    homeEl.querySelector('#btnHeroSandbox')?.addEventListener('click', () => onOpenSandbox?.());
    homeEl.querySelector('#btnHomeMissions')?.addEventListener('click', () => onOpenMissions?.());
    homeEl.querySelector('#btnHeroDailySim')?.addEventListener('click', launchDailySim);

    homeEl.querySelector('#btnHomeThemeToggle')?.addEventListener('click', () => {
      if (activeLayout === 'observatory') {
        observatoryTone = observatoryTone === 'dark' ? 'light' : 'dark';
        syncTheme();
        renderRackGrid();
        return;
      }
      onToggleTheme?.();
      syncTheme();
      renderRackGrid();
    });

    // Layout switcher (3 · Gözlemevi / 4 · Çalışma / 5 · Bento)
    homeEl.querySelectorAll('[data-home-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setLayout(btn.dataset.homeLayout);
      });
    });

    // Progressive photorealistic Bento tile media (activates when assets/home/bento-*.jpg exist)
    homeEl.querySelectorAll('.bento-tile .bento-tile-photo').forEach((img) => {
      const tile = img.closest('.bento-tile');
      const activate = () => {
        if (img.naturalWidth > 0) tile?.classList.add('has-photo');
      };
      const fallback = () => {
        tile?.classList.remove('has-photo');
        img.remove();
      };
      if (img.complete) {
        if (img.naturalWidth > 0) activate();
        else fallback();
      } else {
        img.addEventListener('load', activate, { once: true });
        img.addEventListener('error', fallback, { once: true });
      }
    });

    // Shortcut tiles (Bento + Workspace top daily trigger)
    homeEl.querySelectorAll('[data-bento-daily]').forEach((btn) => {
      btn.addEventListener('click', launchDailySim);
    });

    homeEl.querySelector('[data-bento-resume]')?.addEventListener('click', () => {
      const { sim, isResume } = getResumeOrSuggestedSim();
      if (!sim) return;
      if (isResume && onResumeLastSim) onResumeLastSim(sim);
      else onSelectSim?.(sim);
    });

    homeEl.querySelectorAll('[data-portal-action]').forEach((card) => {
      const action = card.dataset.portalAction;
      if (action === 'city') bindHoverPreload(card, onPreloadCity);
      else if (action === 'museum') bindHoverPreload(card, onPreloadMuseum);
      card.addEventListener('click', () => {
        if (action === 'city') onOpenCity?.();
        else if (action === 'museum') onOpenMuseum?.();
        else if (action === 'sandbox') onOpenSandbox?.();
        else if (action === 'missions') onOpenMissions?.();
      });
    });

    // Ekin & FİZ quick grade picker
    homeEl.querySelectorAll('[data-ef-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectGrade(btn.dataset.efGrade || 'all');
      });
    });

    // Ekin & FİZ unit topic quick-filter chips
    homeEl.querySelector('#efHeroTopics')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-ef-topic]');
      if (!chip) return;
      const topic = chip.dataset.efTopic || 'all';
      const state = getAppState?.();
      if (state) state.homeTheme = topic;
      renderUnitPills();
      renderRackGrid();
      homeEl.querySelector('#tf7Rack')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
    });

    // Synced search inputs (toolbar #homeSearch + bento inline #bentoHeroSearch)
    [homeEl.querySelector('#homeSearch'), homeEl.querySelector('#bentoHeroSearch')]
      .filter(Boolean)
      .forEach((inputEl) => {
        inputEl.addEventListener('input', () => {
          applySearchValue(inputEl.value, inputEl);
        });
        inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            if (inputEl.value) {
              applySearchValue('');
            } else {
              inputEl.blur();
            }
          }
        });
      });

    // Toolbar grade filter chips + Workspace sidebar grade items
    homeEl.querySelectorAll('.home-grade-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectGrade(btn.dataset.homeGrade || 'all'));
    });

    homeEl.querySelectorAll('[data-rail-grade]').forEach((btn) => {
      btn.addEventListener('click', () => selectGrade(btn.dataset.railGrade || 'all'));
    });

    // Delegated card grid clicks
    const grid = homeEl.querySelector('#homeGrid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const starBtn = e.target.closest('.home-card-star');
        if (starBtn) {
          e.stopPropagation();
          const code = starBtn.dataset.planCode;
          if (code) onTogglePlan?.(code);
          return;
        }

        const resetBtn = e.target.closest('[data-tf7-reset-filters]');
        if (resetBtn) {
          applySearchValue('');
          selectGrade('all');
          return;
        }

        const trigger = e.target.closest('.home-card-launch, .unit-title-btn, .unit-screen');
        if (!trigger) return;
        const card = trigger.closest('.home-card');
        const code = trigger.dataset.launchCode || card?.dataset.simCode;
        if (!code) return;
        const sims = getSims?.() || [];
        const sim = sims.find((s) => s.code === code);
        if (sim) onSelectSim?.(sim);
      });
    }
  }

  function setupCardObserver() {
    if (typeof IntersectionObserver === 'undefined') return;
    if (cardObserver) cardObserver.disconnect();

    cardObserver = new IntersectionObserver(
      (entries) => {
        const activeTheme = getActiveThumbTheme();
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const slot = entry.target;
          const meta = cardMetaMap.get(slot);
          if (meta && (!meta.drawnOnce || meta.theme !== activeTheme)) {
            const canvas = ensureThumbCanvas(slot);
            if (canvas) renderRealSimThumb(canvas, meta);
          }
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 }
    );
  }

  // --------------------------------------------------------------------------
  // PARTIAL DOM UPDATES
  // --------------------------------------------------------------------------

  function syncTheme(themeOverride) {
    if (!homeEl) return;
    const prevSurface = homeEl.dataset.surface;
    const surface = getResolvedSurface(themeOverride);
    const isDark = surface === 'dark';
    homeEl.dataset.surface = surface;

    const btn = homeEl.querySelector('#btnHomeThemeToggle');
    if (btn) {
      btn.classList.toggle('is-dark', isDark);
      btn.setAttribute('aria-pressed', String(isDark));
      const nextLabel = isDark ? 'Açık temaya geç' : 'Koyu temaya geç';
      btn.title = nextLabel;
      btn.setAttribute('aria-label', nextLabel);
      const ico = btn.querySelector('.tf7-theme-ico');
      const lbl = btn.querySelector('.tf7-theme-lbl');
      if (ico) ico.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
      if (lbl) lbl.textContent = isDark ? 'Açık' : 'Koyu';
    }

    if (prevSurface && prevSurface !== surface && mounted) {
      const grid = homeEl.querySelector('#homeGrid');
      if (grid && grid.children.length > 0) {
        renderRackGrid();
      }
    }
  }

  function syncBentoTiles() {
    if (!homeEl) return;
    const daily = getDailySim();
    const dailyTitle = homeEl.querySelector('#bentoDailyTitle');
    if (dailyTitle) dailyTitle.textContent = daily ? daily.title : 'Deneyi Aç';

    const { sim: resumeSim, isResume } = getResumeOrSuggestedSim();
    const kickerEl = homeEl.querySelector('#bentoResumeKicker');
    const resumeTitle = homeEl.querySelector('#bentoResumeTitle');
    if (kickerEl) kickerEl.textContent = isResume ? 'Kaldığın Yer' : 'Önerilen Deney';
    if (resumeTitle) resumeTitle.textContent = resumeSim ? resumeSim.title : 'Deney Seç';
  }

  function syncNavState() {
    if (!homeEl) return;
    const resumeBtn = homeEl.querySelector('#btnHomeResumeSim');
    if (resumeBtn) {
      const last = getLastVisitedSim?.();
      resumeBtn.hidden = !last;
      if (last) {
        resumeBtn.title = `Son deney: ${last.title}`;
        resumeBtn.textContent = 'Son Deney';
      }
    }
    syncBentoTiles();
    syncTheme();
  }

  function syncGradeChips() {
    if (!homeEl) return;
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    const planLen = Array.isArray(state.lessonPlan) ? state.lessonPlan.length : 0;

    const planCountEl = homeEl.querySelector('#homePlanCount');
    if (planCountEl) planCountEl.textContent = String(planLen);
    homeEl.querySelectorAll('[data-rail-plan-count]').forEach((el) => {
      el.textContent = String(planLen);
    });

    homeEl.querySelectorAll('.home-grade-btn').forEach((btn) => {
      const isAct = btn.dataset.homeGrade === activeGrade;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    homeEl.querySelectorAll('[data-rail-grade]').forEach((btn) => {
      const isAct = btn.dataset.railGrade === activeGrade;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });
  }

  function renderUnitPills() {
    if (!homeEl) return;
    const container = homeEl.querySelector('#homeUnitPills');
    if (!container) return;

    const sims = getSims?.() || [];
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    const activeTheme = state.homeTheme || 'all';

    if (activeGrade === 'plan') {
      container.innerHTML = '';
      return;
    }

    const scoped = activeGrade === 'all' ? sims : sims.filter((s) => String(s.grade) === activeGrade);
    const themeCounts = new Map();
    for (const s of scoped) {
      const t = s.theme || 'Genel';
      themeCounts.set(t, (themeCounts.get(t) || 0) + 1);
    }

    if (themeCounts.size <= 1) {
      container.innerHTML = '';
      return;
    }

    const pills = [
      `<button type="button" class="unit-pill${activeTheme === 'all' ? ' active' : ''}" data-unit="all" aria-pressed="${activeTheme === 'all'}">Tüm Üniteler</button>`
    ];
    for (const [theme, count] of themeCounts.entries()) {
      const isAct = activeTheme === theme;
      pills.push(
        `<button type="button" class="unit-pill${isAct ? ' active' : ''}" data-unit="${escapeHtml(theme)}" aria-pressed="${isAct}">${escapeHtml(theme)} <span class="unit-pill-count">${count}</span></button>`
      );
    }
    container.innerHTML = pills.join('');

    container.querySelectorAll('.unit-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const st = getAppState?.();
        const unit = pill.dataset.unit || 'all';
        if (st) st.homeTheme = unit;
        renderUnitPills();
        renderRackGrid();
        const escaped = (typeof CSS !== 'undefined' && CSS.escape)
          ? CSS.escape(unit)
          : unit.replace(/["\\]/g, '\\$&');
        container.querySelector(`.unit-pill[data-unit="${escaped}"]`)?.focus();
      });
    });
  }

  function getFilteredSims() {
    const sims = getSims?.() || [];
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    const activeTheme = state.homeTheme || 'all';
    const planSet = new Set(Array.isArray(state.lessonPlan) ? state.lessonPlan : []);
    const matcher = createCatalogueMatcher(state.homeSearch || '');

    return sims.filter((s) => {
      if (activeGrade === 'plan') {
        if (!planSet.has(s.code)) return false;
      } else {
        if (activeGrade !== 'all' && String(s.grade) !== activeGrade) return false;
        if (activeTheme !== 'all' && (s.theme || 'Genel') !== activeTheme) return false;
      }
      return matcher(s);
    });
  }

  function renderRackGrid() {
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (!grid) return;

    const sims = getSims?.() || [];
    const filtered = getFilteredSims();
    const state = getAppState?.() || {};
    const planSet = new Set(Array.isArray(state.lessonPlan) ? state.lessonPlan : []);
    const readVisitedSims = getVisitedSims || getVisitedCodes;
    const visitedRaw = readVisitedSims?.();
    const visitedSet = visitedRaw instanceof Set ? visitedRaw : new Set(Array.isArray(visitedRaw) ? visitedRaw : []);
    const isUnfiltered =
      String(state.homeGrade ?? 'all') === 'all' &&
      (state.homeTheme || 'all') === 'all' &&
      !String(state.homeSearch || '').trim();

    const countEl = homeEl.querySelector('#tf7Count');
    const headEl = homeEl.querySelector('#tf7RackHead');
    const isFiltered = filtered.length !== sims.length;
    if (countEl) {
      countEl.hidden = !isFiltered;
      countEl.textContent = isFiltered ? `${filtered.length} / ${sims.length}` : '';
    }
    if (headEl) {
      headEl.classList.toggle('has-count', isFiltered);
    }

    if (cardObserver) {
      cardObserver.disconnect();
    }

    if (!filtered.length) {
      const isPlanEmpty = String(state.homeGrade) === 'plan' && !String(state.homeSearch || '').trim();
      grid.innerHTML = `
        <div class="rack-empty" role="status">
          <strong>${isPlanEmpty ? 'Ders planında henüz deney yok.' : 'Aramayla eşleşen deney bulunamadı.'}</strong>
          <p>${isPlanEmpty
            ? 'Herhangi bir deney kartındaki yer imine basarak ders akışını oluşturabilirsin.'
            : 'Farklı bir anahtar kelime dene veya sınıf/ünite filtrelerini sıfırla.'}</p>
          <button type="button" class="btn primary small" data-tf7-reset-filters>Filtreleri Sıfırla</button>
        </div>
      `;
      return;
    }

    // In Observatory (unfiltered), promote last-visited or daily sim to slot 0 without changing card count.
    let ordered = filtered;
    let featuredCode = null;
    let featuredLabel = '';
    if (activeLayout === 'observatory' && isUnfiltered) {
      const last = getLastVisitedSim?.();
      const candidate = last || getDailySim() || filtered[0];
      const idx = candidate ? filtered.findIndex((s) => s.code === candidate.code) : -1;
      if (idx >= 0) {
        featuredCode = filtered[idx].code;
        featuredLabel = last ? 'Kaldığın Yerden Devam Et' : 'Öne Çıkan Deney';
        if (idx > 0) {
          ordered = [filtered[idx], ...filtered.slice(0, idx), ...filtered.slice(idx + 1)];
        }
      }
    }

    const frag = document.createDocumentFragment();

    ordered.forEach((sim) => {
      const dotColor = GRADE_VAR[sim.grade] || 'var(--accent)';
      const codeLabel = getCurriculumLabel ? getCurriculumLabel(sim) : sim.code;
      const metaSummary = getCatalogueMetadata ? getCatalogueMetadata(sim) : `${sim.grade}. sınıf · ${sim.theme || ''}`;
      const desc = sim.outcome || sim.context || sim.description || metaSummary;
      const inPlan = planSet.has(sim.code);
      const isVisited = visitedSet.has(sim.code);
      const isFeatured = Boolean(featuredCode && sim.code === featuredCode);

      const card = document.createElement('article');
      card.className = `unit home-card${isFeatured ? ' is-featured' : ''}`;
      card.setAttribute('role', 'listitem');
      card.dataset.simCode = sim.code;

      card.innerHTML = `
        <div class="unit-screen" title="Deneyi aç: ${escapeHtml(sim.title)}">
          <div class="unit-canvas-slot" aria-hidden="true"></div>
        </div>

        <div class="unit-body">
          <div class="unit-code-row">
            <span class="unit-meta-left">
              ${isFeatured
                ? `<span class="unit-featured-badge">${PLAY_ICON_SVG}<span>${featuredLabel}</span></span>`
                : `<span class="grade-dot" style="--dot: ${dotColor}" aria-hidden="true"></span>`}
              <span class="unit-code">${escapeHtml(codeLabel)}</span>
              ${isVisited && !isFeatured ? '<span class="visited-pill">İncelendi</span>' : ''}
            </span>
            <button
              type="button"
              class="favsw home-card-star${inPlan ? ' on' : ''}"
              data-plan-code="${escapeHtml(sim.code)}"
              aria-pressed="${inPlan}"
              aria-label="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}: ${escapeHtml(sim.title)}"
              title="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}"
            >${BOOKMARK_ICON_SVG}</button>
          </div>
          <h3 class="unit-title">
            <button type="button" class="unit-title-btn" data-launch-code="${escapeHtml(sim.code)}">${escapeHtml(sim.title)}</button>
          </h3>
          <p class="unit-desc">${escapeHtml(desc)}</p>
        </div>

        <div class="unit-foot">
          <span class="tag">${escapeHtml(sim.theme || '')}</span>
          <button
            type="button"
            class="unit-launch-link home-card-launch"
            data-launch-code="${escapeHtml(sim.code)}"
            aria-label="Deneyi aç: ${escapeHtml(sim.title)}"
          ><span>Aç</span>${ARROW_RIGHT_SVG}</button>
        </div>
      `;

      const slot = card.querySelector('.unit-canvas-slot');
      if (slot) {
        const meta = { sim, drawnOnce: false, theme: null };
        cardMetaMap.set(slot, meta);
        if (cardObserver) {
          cardObserver.observe(slot);
        } else {
          const canvas = ensureThumbCanvas(slot);
          if (canvas) renderRealSimThumb(canvas, meta);
        }
      }

      frag.appendChild(card);
    });

    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  // --------------------------------------------------------------------------
  // GLOBAL SHORTCUTS
  // --------------------------------------------------------------------------

  function handleGlobalKeydown(e) {
    if (!running || !homeEl || !document.body.contains(homeEl)) return;
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
      return;
    }
    const useBentoInput = activeLayout === 'bento' && typeof window !== 'undefined' && window.innerWidth > 720;
    const searchInput = homeEl.querySelector(useBentoInput ? '#bentoHeroSearch' : '#homeSearch');
    if (searchInput) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  }

  // --------------------------------------------------------------------------
  // PUBLIC CONTROLLER API
  // --------------------------------------------------------------------------

  function render() {
    ensureMounted();
    if (!homeEl) return;

    syncLayoutButtons();
    syncNavState();
    syncGradeChips();

    const state = getAppState?.() || {};
    const desired = state.homeSearch || '';
    const primary = homeEl.querySelector('#homeSearch');
    const bentoInput = homeEl.querySelector('#bentoHeroSearch');
    if (primary && document.activeElement !== primary && primary.value !== desired) primary.value = desired;
    if (bentoInput && document.activeElement !== bentoInput && bentoInput.value !== desired) bentoInput.value = desired;

    renderUnitPills();
    renderRackGrid();
  }

  function start() {
    ensureMounted();
    if (running) return;
    running = true;
    window.addEventListener('keydown', handleGlobalKeydown);
  }

  function stop() {
    if (!running) return;
    running = false;
    window.removeEventListener('keydown', handleGlobalKeydown);
  }

  return { render, start, stop, syncTheme, setLayout };
}
