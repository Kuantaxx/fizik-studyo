// ============================================================================
// TYMM Fizik — 2B Ana Sayfa Kontrolcüsü
// 20 çevrimdışı tema, 8 düzen arketipi, 20 Canvas 2D fizik şeması
// ============================================================================

import { createCatalogueMatcher } from './catalogue.js';
import { enrichmentBadgeText, supportBadgeText } from '../sims/index.js';
import { LabCanvas2D, formatMathHTML } from './canvas2d.js';
import { getEkinCutoutUrl } from './city_webgl/portraits_loader.js';
import { makeFizFullSvg } from './fiz_mascot.js';
import { getCampusIconEmblem } from './city_webgl/campus_icons.js';
import {
  SIGNATURE_HOME_DESIGN_ID,
  CLASSIC_TF7_DESIGNS,
  HOME_DESIGN_STORAGE_KEY,
  HOME_TONE_STORAGE_KEY,
  DEFAULT_HOME_DESIGN_ID,
  HOME_ARCHETYPES,
  HOME_DESIGNS,
  getHomeDesignById,
  getHomeDesign,
  stepHomeDesign
} from './home_designs_catalog.js';
import { createHomeAmbientFX } from './home_ambient_fx.js';
import {
  BRAND_ROSETTE_SVG as BRAND_ASTROLABE_SVG,
  BENCH_MODE_ICONS,
  DISCOVERY_MODE_ICONS,
  UI_ICONS,
  VIEW_MODE_ICONS,
  RESET_ICON_SVG,
  SIGNATURE_BENCH_MODES,
  SIGNATURE_CHAPTERS,
  SIGNATURE_GRADES,
  SIGNATURE_DISCOVERY_ITEMS,
  SIGNATURE_DISCOVERY_GATE_IMAGE,
  SIGNATURE_STAGES,
  SIGNATURE_WORKSHOP_LINKS,
  SIGNATURE_SCHOLARS,
  getSignatureBenchMode,
  formatSignatureChapterLead,
  formatSignatureDiscoverySummary
} from './home_signature_atlas.js';

const DAILY_SIM_CODE = 'FİZ.10.2.4';
const FALLBACK_RESUME_CODE = 'FİZ.12.1.4';
const CATALOG_VIEW_STORAGE_KEY = 'tymm_home_catalog_view_v1';

const SIGNATURE_BENCH_THEMES = {
  light: {
    bg: '#FAFAFA',
    plate: '#FFFFFF',
    well: '#F2F2F4',
    ink: '#09090B',
    inkSecondary: '#3F3F46',
    inkMuted: '#52525B',
    accent: '#09090B',
    brass: '#B45309',
    hairline: 'rgba(9, 9, 11, 0.09)',
    hairlineStrong: 'rgba(9, 9, 11, 0.22)',
    isDark: false
  },
  dark: {
    bg: '#050507',
    plate: '#0C0D10',
    well: '#14151A',
    ink: '#F5F5F7',
    inkSecondary: '#A1A1AA',
    inkMuted: '#8E8E98',
    accent: '#F5F5F7',
    brass: '#E5B567',
    hairline: 'rgba(255, 255, 255, 0.08)',
    hairlineStrong: 'rgba(255, 255, 255, 0.22)',
    isDark: true
  }
};

const GRADE_CHIPS = [
  { key: 'all', label: 'Tümü' },
  { key: '9', label: '9. Sınıf' },
  { key: '10', label: '10. Sınıf' },
  { key: '11', label: '11. Sınıf' },
  { key: '12', label: '12. Sınıf' },
  { key: 'enrichment', label: 'Zenginleştirme' },
  { key: 'support', label: 'Destekleme' },
  { key: 'plan', label: '★ Ders Planım' }
];

const GRADE_VAR = {
  9: 'var(--g9)',
  10: 'var(--g10)',
  11: 'var(--g11)',
  12: 'var(--g12)',
  enrichment: '#F59E0B',
  support: '#0EA5E9'
};

const FIZ_FULL_SVG = makeFizFullSvg('hero-default', { mood: 'idle', width: 128, height: 165, decorative: false, animated: true });

const SEARCH_ICON_SVG = `<svg class="search-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.8"/><path d="M13.4 13.4L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ARROW_RIGHT_SVG = `<svg class="icon-arrow" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PLAY_ICON_SVG = `<svg class="icon-play" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.5 3.2L12.6 8L4.5 12.8V3.2Z"/></svg>`;
const SUN_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.6" stroke="currentColor" stroke-width="1.7"/><path d="M10 2.5V4.3M10 15.7V17.5M2.5 10H4.3M15.7 10H17.5M4.7 4.7L6 6M14 14L15.3 15.3M15.3 4.7L14 6M6 14L4.7 15.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const MOON_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FLASK_ICON_SVG = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M7.5 3.2H12.5M8.5 3.2V7.8L4.7 14.3A1.7 1.7 0 0 0 6.2 16.8H13.8A1.7 1.7 0 0 0 15.3 14.3L11.5 7.8V3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 12.6H13.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const BOOKMARK_ICON_SVG = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.8A1.3 1.3 0 0 1 6.8 2.5H13.2A1.3 1.3 0 0 1 14.5 3.8V17L10 13.7L5.5 17V3.8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const CHEVRON_LEFT_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M9.8 3.6L5.4 8L9.8 12.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CHEVRON_RIGHT_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M6.2 3.6L10.6 8L6.2 12.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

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
    speaker: 'Ekin ve FİZ — Genel Rehber',
    badge: '9–12. Sınıf',
    text: 'Merhaba! Ben Ekin, yanımdaki deney robotumuz FİZ. Aşağıdan sınıfını seç; üniteleri ve deney ipuçlarını hemen göstereyim.',
    topics: ['Kuvvet ve Hareket', 'Elektrik', 'Optik', 'Dalgalar']
  },
  9: {
    speaker: 'Ekin ve FİZ — 9. Sınıf',
    badge: '9. Sınıf',
    text: '9. sınıfta fizik biliminin çalışma alanlarını, hareketi, akışkanları ve enerjiyi incele. Sıvının yoğunluğunu değiştirip aynı cismin ne kadarının sıvıya battığını karşılaştır.'
  },
  10: {
    speaker: 'Ekin ve FİZ — 10. Sınıf',
    badge: '10. Sınıf',
    text: '10. sınıfta hareket, enerji, elektrik ve dalgalar üzerine deneyler yap. Direnci sabit tutup gerilimi artırdığında devreden geçen akım nasıl değişiyor?'
  },
  11: {
    speaker: 'Ekin ve FİZ — 11. Sınıf',
    badge: '11. Sınıf',
    text: '11. sınıfta çembersel hareketi, elektrik ve manyetik alanları, aynaları ve mercekleri incele. Bir cismin hızını sabit tutup yörünge yarıçapını değiştir. Merkezcil ivme nasıl değişiyor?'
  },
  12: {
    speaker: 'Ekin ve FİZ — 12. Sınıf',
    badge: '12. Sınıf',
    text: '12. sınıfta momentum ve çarpışmaları, enerjiyi, dalga girişimini ve atom modellerini incele. Bir yayın uzama miktarını iki katına çıkardığında depolanan enerji kaç katına çıkıyor?'
  },
  enrichment: {
    speaker: 'Ekin ve FİZ — Zenginleştirme',
    badge: 'Derinleşme',
    text: 'MEB Türkiye Yüzyılı Maarif Modeli farklılaştırma ve zenginleştirme alanlarına ait derinleşme simülasyonları burada toplanır. Yıldızlı (★ Fen Lisesi) rozeti Fen Lisesi programındaki zorunlu ileri konuları, Derinleşme+ ise zenginleştirme adımı içeren temel deneyleri gösterir.',
    topics: ['Kuvvet ve Hareket', 'Elektrik', 'Optik', 'Dalgalar', 'Enerji']
  },
  support: {
    speaker: 'Ekin ve FİZ — Destekleme',
    badge: 'Rehberli',
    text: 'MEB Türkiye Yüzyılı Maarif Modeli farklılaştırma (destekleme) alanındaki adım adım rehberli, sadeleştirilmiş ve günlük hayat analojili pekiştirme deneyleri burada toplanır. Temel kavramı kavradıktan sonra ilgili ana deneye geçebilirsin.',
    topics: ['Kuvvet ve Hareket', 'Akışkanlar', 'Elektrik', 'Dalgalar', 'Optik', 'Madde ve Doğası']
  }
};

const DD_CHEVRON_SVG = '<svg class="tf7-dd-chev" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DD_CHECK_SVG = '<svg class="tf7-dd-check" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function renderThemeDropdownGroup(title, items, activeId) {
  const rows = items.map((d) => {
    const isActive = d.id === activeId;
    const [bg, , acc] = d.swatches;
    const tone = d.defaultSurface === 'light' ? 'Açık' : 'Koyu';
    return `<button type="button" role="option" class="tf7-dd-opt${isActive ? ' is-active' : ''}" data-select-design="${escapeHtml(d.id)}" aria-selected="${isActive}"><span class="tf7-dd-dots" aria-hidden="true"><i style="background:${escapeHtml(bg)}"></i><i style="background:${escapeHtml(acc)}"></i></span><span class="tf7-dd-opt-num">${escapeHtml(d.num)}</span><span class="tf7-dd-opt-name">${escapeHtml(d.name)}</span><span class="tf7-dd-opt-tone">${tone}</span>${DD_CHECK_SVG}</button>`;
  }).join('');
  return `<div class="tf7-dd-group" role="group" aria-label="${escapeHtml(title)}"><div class="tf7-dd-heading" aria-hidden="true">${escapeHtml(title)}</div>${rows}</div>`;
}

function renderDesignSwitcherMarkup(design, extraClass = '', idAttr = '') {
  const idPart = idAttr ? ` id="${idAttr}"` : '';
  const menuId = idAttr ? `${idAttr}Menu` : 'tf7WsThemeMenu';
  const cls = ['tf7-theme-dd', extraClass].filter(Boolean).join(' ');
  const [bg, , acc] = design.swatches;
  const signatureItems = HOME_DESIGNS.filter((d) => d.id === SIGNATURE_HOME_DESIGN_ID);
  const paletteItems = HOME_DESIGNS.filter((d) => d.id !== SIGNATURE_HOME_DESIGN_ID);
  return `
    <div${idPart} class="${cls}">
      <button type="button" class="tf7-dd-btn" data-theme-dd-toggle="true" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}" title="Tema seç (${escapeHtml(design.name)})">
        <span class="tf7-dd-dots" aria-hidden="true"><i style="background:${escapeHtml(bg)}"></i><i style="background:${escapeHtml(acc)}"></i></span>
        <span class="tf7-dd-label">${escapeHtml(design.shortName)}</span>
        ${DD_CHEVRON_SVG}
      </button>
      <div id="${menuId}" class="tf7-dd-menu" role="listbox" aria-label="Ana sayfa temaları" hidden>
        ${renderThemeDropdownGroup('Orijinal tf7', CLASSIC_TF7_DESIGNS, design.id)}
        ${renderThemeDropdownGroup('İmza Tema', signatureItems, design.id)}
        ${renderThemeDropdownGroup('20 Tasarım Teması', paletteItems, design.id)}
      </div>
    </div>
  `;
}

function readSavedDesignId() {
  try {
    const raw = window.localStorage?.getItem(HOME_DESIGN_STORAGE_KEY);
    const found = getHomeDesignById(raw);
    if (found) return found.id;
  } catch (_) {
    // Ignore storage access failures in private/file modes
  }
  return DEFAULT_HOME_DESIGN_ID;
}

function writeSavedDesignId(id) {
  try {
    window.localStorage?.setItem(HOME_DESIGN_STORAGE_KEY, id);
  } catch (_) {
    // Ignore storage access failures
  }
}

function readSavedToneOverride() {
  try {
    const raw = window.localStorage?.getItem(HOME_TONE_STORAGE_KEY);
    return raw === 'inverted' ? 'inverted' : '';
  } catch (_) {
    // Ignore storage access failures
  }
  return '';
}

function writeSavedToneOverride(value) {
  try {
    if (value === 'inverted') {
      window.localStorage?.setItem(HOME_TONE_STORAGE_KEY, 'inverted');
    } else {
      window.localStorage?.removeItem(HOME_TONE_STORAGE_KEY);
    }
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

function readSavedCatalogView() {
  try {
    const saved = window.localStorage?.getItem(CATALOG_VIEW_STORAGE_KEY);
    if (saved === 'list' || saved === 'grid') return saved;
  } catch (_) {
    // Ignore storage access failures
  }
  return 'grid';
}

function writeSavedCatalogView(view) {
  try {
    if (view === 'list' || view === 'grid') {
      window.localStorage?.setItem(CATALOG_VIEW_STORAGE_KEY, view);
    }
  } catch (_) {
    // Ignore storage access failures
  }
}

function formatSignatureParamFallback(mode, value) {
  const num = Number(value);
  const unit = mode?.unit || '';
  if (!Number.isFinite(num)) return String(value ?? '') + unit;
  const formatted = Number(mode?.step) < 1 ? num.toFixed(1).replace('.', ',') : String(Math.round(num));
  return `${formatted}${unit}`;
}

function renderSignatureBenchPanelMarkup(initialMode) {
  return `
    <div class="sig-bench-panel sig-only" aria-label="Canlı deney kontrolü">
      <div class="sig-bp-head">
        <span id="sigBenchSimTitle" class="sig-bp-title">${formatMathHTML(initialMode.simTitle)}</span>
        <div class="sig-bp-actions">
          <button type="button" id="btnSigBenchReset" title="Düzenek ayarını sıfırla" aria-label="Düzenek ayarını sıfırla">${RESET_ICON_SVG}</button>
          <button type="button" id="btnSigBenchLaunch">Deneyi aç</button>
        </div>
      </div>
      <div class="sig-bp-control">
        <label id="sigBenchSliderLabel" for="sigBenchSlider">${formatMathHTML(initialMode.paramLabel)}</label>
        <input
          type="range"
          id="sigBenchSlider"
          min="${escapeHtml(initialMode.min)}"
          max="${escapeHtml(initialMode.max)}"
          step="${escapeHtml(initialMode.step)}"
          value="${escapeHtml(initialMode.defaultVal)}"
          aria-label="${escapeHtml(initialMode.ariaLabel || initialMode.paramLabel)}"
        />
        <output id="sigBenchSliderVal" for="sigBenchSlider">${escapeHtml(formatSignatureParamFallback(initialMode, initialMode.defaultVal))}</output>
      </div>
      <dl id="sigBenchReadouts" class="sig-bp-readouts" aria-live="polite"></dl>
    </div>
  `;
}

function renderSignatureBenchBarMarkup(initialMode) {
  const tabsMarkup = SIGNATURE_BENCH_MODES.map((m) => {
    const isAct = m.id === initialMode.id;
    return `
      <button type="button" class="sig-mode-tab${isAct ? ' active' : ''}" role="tab" data-bench-mode="${escapeHtml(m.id)}" aria-selected="${isAct}">
        ${BENCH_MODE_ICONS[m.id] || ''}
        <span>${formatMathHTML(m.label)}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="sig-bench-bar" aria-label="Tezgâh düzenekleri">
      <div class="sig-mode-tabs" role="tablist" aria-label="Deney düzeneği seç">
        ${tabsMarkup}
      </div>
      <span id="sigBenchAttribution" class="sig-bench-attr">${escapeHtml(initialMode.attribution)}</span>
    </div>
  `;
}

function renderSignatureHeroStageMarkup(activeId) {
  const slides = SIGNATURE_CHAPTERS.map((ch) => {
    const isAct = ch.id === activeId;
    return `
      <figure class="sig-chapter-slide${isAct ? ' is-active' : ''}" data-chapter-slide="${escapeHtml(ch.id)}" aria-hidden="${!isAct}">
        <img src="${escapeHtml(ch.image)}" alt="${escapeHtml(ch.alt)}" style="object-position:${escapeHtml(ch.objectPosition)}" loading="${ch.id === SIGNATURE_CHAPTERS[0].id ? 'eager' : 'lazy'}" decoding="async" />
      </figure>
    `;
  }).join('');
  return `
    <div class="sig-hero-media sig-only">
      ${slides}
      <div class="rs-hero-scrim" aria-hidden="true"></div>
    </div>
  `;
}

function renderSignatureHeroDockMarkup(activeChapter, gradeCounts) {
  const tabs = SIGNATURE_CHAPTERS.map((ch) => {
    const isAct = ch.id === activeChapter.id;
    return `
      <button type="button" class="sig-chapter-tab${isAct ? ' active' : ''}" role="tab" data-hero-chapter="${escapeHtml(ch.id)}" aria-selected="${isAct}" tabindex="${isAct ? '0' : '-1'}">
        ${escapeHtml(ch.tabLabel)}
      </button>
    `;
  }).join('');

  const gradeBays = SIGNATURE_GRADES.map((g) => {
    const count = gradeCounts[g.grade] || 0;
    return `
      <button type="button" class="sig-grade-bay" data-sig-grade-jump="${escapeHtml(g.grade)}" data-grade="${escapeHtml(g.grade)}">
        <span class="sig-gb-top">
          <span class="sig-gb-title"><span class="sig-gb-dot" aria-hidden="true"></span>${escapeHtml(g.title)}</span>
          <span class="sig-gb-count">${count}</span>
        </span>
        <span class="sig-gb-summary">${escapeHtml(g.summary)}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="sig-hero-footer sig-only">
      <div class="tf7-wrap sig-chapter-bar">
        <div class="sig-chapter-tabs" role="tablist" aria-label="Galeri bölümleri">
          ${tabs}
        </div>
        <div class="sig-chapter-meta">
          <span id="sigChapterAttribution" class="sig-chapter-attr">${escapeHtml(activeChapter.attribution)}</span>
          <button type="button" id="btnSigChapterLaunch" class="sig-chapter-launch" data-chapter-launch="true" data-sim-code="${escapeHtml(activeChapter.simCode)}">
            <span id="sigChapterSimLabel">${escapeHtml(activeChapter.simLabel)}</span>
            ${UI_ICONS.arrowUpRight}
          </button>
        </div>
      </div>
      <div class="sig-grade-strip-wrap">
        <div class="tf7-wrap sig-grade-strip" role="group" aria-label="Sınıflara göre deneylere geç">
          ${gradeBays}
        </div>
      </div>
    </div>
  `;
}

function renderSignatureDiscoveryGateMarkup(simCount) {
  const rows = SIGNATURE_DISCOVERY_ITEMS.map((item) => `
    <button type="button" class="sig-disc-row" role="listitem" data-open-discovery="${escapeHtml(item.id)}">
      <span class="sig-disc-ico">${DISCOVERY_MODE_ICONS[item.id] || ''}</span>
      <span class="sig-disc-text">
        <span class="sig-disc-name">${escapeHtml(item.title)}</span>
        <span class="sig-disc-summary">${escapeHtml(formatSignatureDiscoverySummary(item, simCount))}</span>
      </span>
      <span class="sig-disc-arrow" aria-hidden="true">${UI_ICONS.arrowRight}</span>
    </button>
  `).join('');

  return `
    <section id="sigDiscoveryGate" class="sig-discovery-gate sig-only" aria-labelledby="sigDiscoveryGateTitle">
      <div class="tf7-wrap sig-disc-grid">
        <div class="sig-disc-visual">
          <div class="sig-disc-intro">
            <h2 id="sigDiscoveryGateTitle" class="sig-sec-title">Keşif Laboratuvarı</h2>
            <p class="sig-sec-note">Yedi etkileşimli araç artık kendi tam ekran çalışma sayfasında açılır.</p>
          </div>
          <figure class="sig-disc-frame">
            <img src="${escapeHtml(SIGNATURE_DISCOVERY_GATE_IMAGE.src)}" alt="${escapeHtml(SIGNATURE_DISCOVERY_GATE_IMAGE.alt)}" loading="lazy" decoding="async" />
          </figure>
          <div class="sig-disc-cta-row">
            <button type="button" class="sig-btn-brass" data-open-discovery="collide">
              <span>Keşif sayfasını aç</span>
              ${UI_ICONS.arrowUpRight}
            </button>
          </div>
        </div>
        <div class="sig-disc-index" role="list" aria-label="Keşif modülleri">
          ${rows}
        </div>
      </div>
    </section>
  `;
}

function renderSignatureStagesMarkup() {
  const platesMarkup = SIGNATURE_STAGES.map((stage) => {
    const museumCls = stage.action === 'museum' ? ' is-museum' : '';
    return `
      <button type="button" class="sig-stage-plate${museumCls}" data-portal-action="${escapeHtml(stage.action)}">
        <img src="${escapeHtml(stage.image)}" alt="${escapeHtml(stage.alt)}" loading="lazy" decoding="async" />
        <span class="sig-stage-copy">
          <span class="sig-stage-title">${escapeHtml(stage.title)}</span>
          <span class="sig-stage-caption">${escapeHtml(stage.caption)}</span>
        </span>
      </button>
    `;
  }).join('');

  const workshopMarkup = SIGNATURE_WORKSHOP_LINKS.map((item) => `
    <button type="button" class="sig-util-item" data-portal-action="${escapeHtml(item.action)}">
      <span class="sig-util-head">
        <span class="sig-util-title">${escapeHtml(item.title)}</span>
        <span class="sig-util-arrow" aria-hidden="true">${UI_ICONS.arrowRight}</span>
      </span>
      <span class="sig-util-caption">${escapeHtml(item.caption)}</span>
    </button>
  `).join('');

  return `
    <section class="sig-stages sig-only" aria-labelledby="sigStagesTitle">
      <div class="tf7-wrap">
        <div class="sig-sec-head">
          <h2 id="sigStagesTitle" class="sig-sec-title">Üç boyutlu mekânlar</h2>
          <p class="sig-sec-note">Türkiye rölyefi yerleşkesi ve etkileşimli bilim tarihi salonları</p>
        </div>
        <div class="sig-diptych">
          ${platesMarkup}
        </div>
        <div class="sig-utility-strip" aria-label="Çalışma araçları">
          ${workshopMarkup}
          <button type="button" class="sig-util-item" data-bento-resume="true">
            <span class="sig-util-head">
              <span class="sig-util-title" data-resume-title>Önerilen deney</span>
              <span class="sig-util-arrow" aria-hidden="true">${UI_ICONS.arrowRight}</span>
            </span>
            <span class="sig-util-caption" data-resume-kicker>Kaldığın yerden devam et</span>
          </button>
        </div>
      </div>
    </section>
  `;
}

function renderSignatureLineageMarkup() {
  const cardsMarkup = SIGNATURE_SCHOLARS.map((scholar) => `
    <button type="button" class="sig-scholar-plate" data-scholar-code="${escapeHtml(scholar.simCode)}" title="${escapeHtml(scholar.summary)}">
      <span class="sig-scholar-copy">
        <span class="sig-scholar-field">${escapeHtml(scholar.field)}</span>
        <span class="sig-scholar-name">${escapeHtml(scholar.name)}</span>
        <span class="sig-scholar-years">${escapeHtml(scholar.years)}</span>
        <span class="sig-scholar-sim">${escapeHtml(scholar.simTitle)}</span>
      </span>
      <span class="sig-scholar-media">
        <img src="${escapeHtml(scholar.portrait)}" alt="${escapeHtml(scholar.name)}" loading="lazy" decoding="async" />
      </span>
    </button>
  `).join('');

  return `
    <section class="sig-lineage sig-only" aria-labelledby="sigLineageTitle">
      <div class="tf7-wrap">
        <div class="sig-sec-head">
          <div>
            <h2 id="sigLineageTitle" class="sig-sec-title">Bilime yön verenler</h2>
            <p class="sig-sec-note">Bir bilim insanı seçerek ilgili deneyi doğrudan aç</p>
          </div>
          <div class="sig-lineage-nav" role="group" aria-label="Bilim insanları galerisini kaydır">
            <button type="button" class="sig-duel-jump" data-open-discovery="duels">Düelloda gör</button>
            <button type="button" id="btnLineagePrev" aria-label="Önceki bilim insanları" title="Sola kaydır">${CHEVRON_LEFT_SVG}</button>
            <button type="button" id="btnLineageNext" aria-label="Sonraki bilim insanları" title="Sağa kaydır">${CHEVRON_RIGHT_SVG}</button>
          </div>
        </div>
        <div class="sig-lineage-track" role="region" aria-label="Bilim insanları seçkisi">
          ${cardsMarkup}
        </div>
      </div>
    </section>
  `;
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
  onOpenDiscovery,
  onSurfaceChange,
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
  let activeDesign = getHomeDesign(readSavedDesignId());
  let activeLayout = activeDesign.legacyLayout;
  let toneOverride = readSavedToneOverride();
  let ambientFX = null;
  let heroBenchCtrl = null;
  let catalogView = readSavedCatalogView();
  let activeBenchMode = 'prism';
  let benchInteracted = false;
  let activeChapterId = SIGNATURE_CHAPTERS[0].id;

  function getActiveChapter() {
    return SIGNATURE_CHAPTERS.find((c) => c.id === activeChapterId) || SIGNATURE_CHAPTERS[0];
  }

  function selectHeroChapter(chapterId) {
    const next = SIGNATURE_CHAPTERS.find((c) => c.id === chapterId) || SIGNATURE_CHAPTERS[0];
    activeChapterId = next.id;
    if (!homeEl) return;
    homeEl.querySelectorAll('[data-chapter-slide]').forEach((slide) => {
      const isAct = slide.dataset.chapterSlide === next.id;
      slide.classList.toggle('is-active', isAct);
      slide.setAttribute('aria-hidden', String(!isAct));
    });
    homeEl.querySelectorAll('[data-hero-chapter]').forEach((tab) => {
      const isAct = tab.dataset.heroChapter === next.id;
      tab.classList.toggle('active', isAct);
      tab.setAttribute('aria-selected', String(isAct));
      tab.setAttribute('tabindex', isAct ? '0' : '-1');
    });
    if (isSignatureDesign()) {
      const titleEl = homeEl.querySelector('#homeTitle');
      if (titleEl) titleEl.textContent = next.title;
      const leadEl = homeEl.querySelector('#tf7HeroLead');
      if (leadEl) leadEl.textContent = formatSignatureChapterLead(next, (getSims?.() || []).length);
    }
    const attrEl = homeEl.querySelector('#sigChapterAttribution');
    if (attrEl) attrEl.textContent = next.attribution;
    const simLbl = homeEl.querySelector('#sigChapterSimLabel');
    if (simLbl) simLbl.textContent = next.simLabel;
    const launchBtn = homeEl.querySelector('#btnSigChapterLaunch');
    if (launchBtn) launchBtn.dataset.simCode = next.simCode;
  }
  let layoutResizeRaf = 0;

  function isClassicDesign() {
    return Boolean(activeDesign?.isClassic);
  }

  function isSignatureDesign() {
    return Boolean(activeDesign?.isSignature || activeDesign?.id === SIGNATURE_HOME_DESIGN_ID);
  }

  function syncThemeStylesheets() {
    if (typeof document === 'undefined') return;
    const designsLink = document.getElementById('homeDesignsStylesheet');
    const sigLink = document.getElementById('homeSignatureStylesheet');
    if (designsLink) designsLink.disabled = true;
    if (sigLink) sigLink.disabled = true;
  }

  let activeDropdownEl = null;

  function closeAllThemeDropdowns({ restoreFocus = false } = {}) {
    if (!homeEl) {
      activeDropdownEl = null;
      return;
    }
    const prev = activeDropdownEl;
    homeEl.querySelectorAll('.tf7-theme-dd.is-open').forEach((dd) => {
      dd.classList.remove('is-open', 'align-left');
      dd.querySelector('.tf7-dd-btn')?.setAttribute('aria-expanded', 'false');
      const menu = dd.querySelector('.tf7-dd-menu');
      if (menu) menu.hidden = true;
    });
    activeDropdownEl = null;
    if (restoreFocus && prev) {
      prev.querySelector('.tf7-dd-btn')?.focus();
    }
  }

  function openThemeDropdown(ddEl, { focusActive = false } = {}) {
    if (!ddEl) return;
    closeAllThemeDropdowns();
    const btn = ddEl.querySelector('.tf7-dd-btn');
    const menu = ddEl.querySelector('.tf7-dd-menu');
    if (!btn || !menu) return;
    menu.hidden = false;
    ddEl.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    activeDropdownEl = ddEl;
    const rect = menu.getBoundingClientRect();
    if (rect.left < 8) {
      ddEl.classList.add('align-left');
    } else if (rect.right > window.innerWidth - 8) {
      ddEl.classList.remove('align-left');
    }
    const activeOpt = menu.querySelector('.tf7-dd-opt.is-active') || menu.querySelector('.tf7-dd-opt');
    activeOpt?.scrollIntoView({ block: 'nearest' });
    if (focusActive) activeOpt?.focus();
  }

  function handleDocumentPointerDown(e) {
    if (!activeDropdownEl) return;
    if (!activeDropdownEl.contains(e.target)) {
      closeAllThemeDropdowns();
    }
  }

  function dismissBenchHint() {
    if (benchInteracted) return;
    benchInteracted = true;
    homeEl?.querySelector('#sigBenchHint')?.classList.add('is-dismissed');
  }

  function updateBenchReadouts(payload) {
    if (!homeEl || !payload) return;
    const mode = getSignatureBenchMode(payload.mode || activeBenchMode);
    const slider = homeEl.querySelector('#sigBenchSlider');
    const sliderVal = homeEl.querySelector('#sigBenchSliderVal');
    if (slider && payload.paramValue !== undefined) {
      const nextNum = Number(payload.paramValue);
      if (Number.isFinite(nextNum) && Number(slider.value) !== nextNum) {
        slider.value = String(nextNum);
      }
    }
    if (sliderVal) {
      sliderVal.textContent = payload.paramText != null
        ? String(payload.paramText)
        : formatSignatureParamFallback(mode, payload.paramValue ?? mode.defaultVal);
    }
    const dl = homeEl.querySelector('#sigBenchReadouts');
    if (dl && Array.isArray(payload.metrics)) {
      dl.innerHTML = payload.metrics
        .slice(0, 3)
        .map((m) => `<div class="sig-metric"><dt>${formatMathHTML(m.label)}</dt><dd>${formatMathHTML(m.value)}</dd></div>`)
        .join('');
    }
  }

  function selectBenchMode(modeId) {
    const mode = getSignatureBenchMode(modeId);
    activeBenchMode = mode.id;
    if (homeEl) {
      homeEl.querySelectorAll('[data-bench-mode]').forEach((tab) => {
        const act = tab.dataset.benchMode === mode.id;
        tab.classList.toggle('active', act);
        tab.setAttribute('aria-selected', String(act));
      });
      const titleEl = homeEl.querySelector('#sigBenchSimTitle');
      if (titleEl) titleEl.textContent = mode.simTitle;
      const attrEl = homeEl.querySelector('#sigBenchAttribution');
      if (attrEl) attrEl.textContent = mode.attribution;
      const labelEl = homeEl.querySelector('#sigBenchSliderLabel');
      if (labelEl) labelEl.textContent = mode.paramLabel;
      const slider = homeEl.querySelector('#sigBenchSlider');
      if (slider) {
        slider.min = String(mode.min);
        slider.max = String(mode.max);
        slider.step = String(mode.step);
        slider.value = String(mode.defaultVal);
        slider.setAttribute('aria-label', mode.ariaLabel || mode.paramLabel);
      }
      const sliderVal = homeEl.querySelector('#sigBenchSliderVal');
      if (sliderVal) sliderVal.textContent = formatSignatureParamFallback(mode, mode.defaultVal);
      if (!benchInteracted) {
        const hintText = homeEl.querySelector('#sigBenchHintText');
        if (hintText) hintText.textContent = mode.hint;
      }
    }

  }

  function refreshVisibleThumbs() {
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (!grid) return;
    const cards = grid.querySelectorAll('.home-card');
    const vh = typeof window !== 'undefined' ? window.innerHeight : 1000;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.bottom < -160 || rect.top > vh + 240) return;
      const slot = card.querySelector('.unit-canvas-slot');
      const meta = cardMetaMap.get(card);
      if (!slot || !meta) return;
      const canvas = ensureThumbCanvas(slot);
      if (canvas) renderRealSimThumb(canvas, meta);
    });
  }

  function setCatalogView(nextView, { persist = true } = {}) {
    const resolved = nextView === 'list' ? 'list' : 'grid';
    catalogView = resolved;
    if (persist) writeSavedCatalogView(resolved);
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (grid) {
      grid.dataset.view = resolved;
    }
    homeEl.querySelectorAll('[data-catalog-view]').forEach((btn) => {
      const act = btn.dataset.catalogView === resolved;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => refreshVisibleThumbs());
    }
  }
  void onToggleTheme;

  // Real LabCanvas2D HiDPI thumbnail cache + IntersectionObserver
  let cardObserver = null;
  const cardMetaMap = new WeakMap();
  const thumbCache = new Map();
  let thumbLab = null;

  function getResolvedSurface() {
    const nativeSurface = activeDesign.defaultSurface === 'light' ? 'light' : 'dark';
    if (toneOverride === 'inverted') {
      return nativeSurface === 'dark' ? 'light' : 'dark';
    }
    return nativeSurface;
  }

  function getActiveThumbTheme() {
    return getResolvedSurface() === 'dark' ? 'midnight' : 'okul-lab';
  }

  function getThumbDpr() {
    if (typeof window === 'undefined') return 2;
    return Math.min(2, Math.max(1.5, Number(window.devicePixelRatio) || 1.5));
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
    const rect = slot.getBoundingClientRect?.();
    const rawW = Math.round((rect?.width || slot.clientWidth || 360));
    const rawH = Math.round((rect?.height || slot.clientHeight || 202));
    const cssW = Math.max(320, rawW);
    const cssH = Math.max(180, rawH);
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
    } else if (Math.abs(canvas.width - targetW) > 8 || Math.abs(canvas.height - targetH) > 8) {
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

    const isDarkLab = labTheme === 'dark' || labTheme === 'midnight' || labTheme === 'chalkboard' || labTheme === 'blueprint' || labTheme === 'monochrome-pure';
    ctx.fillStyle = isDarkLab ? '#0B1220' : '#F4F8F7';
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
    const sims = getSims?.() || [];
    if (spk) spk.textContent = tip.speaker;
    if (badge) badge.textContent = tip.badge || '9–12. Sınıf';
    if (txt) txt.textContent = tip.text.replace('{COUNT}', String(sims.length));
    if (topicsEl) {
      const topics = tip.topics ?? [...new Set(sims.filter(sim => String(sim.grade) === key).map(sim => sim.theme))];
      topicsEl.innerHTML = topics
        .map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span></button>`)
        .join('');
    }
    homeEl.querySelectorAll('[data-ef-grade]').forEach((btn) => {
      const act = btn.dataset.efGrade === key;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    const exploreLbl = homeEl.querySelector('#btnHeroExploreLabel');
    if (exploreLbl) {
      exploreLbl.textContent = key === 'all'
        ? 'Deney Dolabını Aç'
        : `${key}. Sınıf Deneyleri`;
    }
    const fizHost = homeEl.querySelector('#efHeroFiz');
    if (fizHost) {
      const nextMood = key === 'all' ? 'idle' : (key === 'plan' ? 'guiding' : 'active');
      if (fizHost.dataset.mood !== nextMood) {
        fizHost.dataset.mood = nextMood;
        fizHost.innerHTML = makeFizFullSvg('hero-stage', { mood: nextMood, width: 128, height: 165, decorative: false, animated: true });
      }
    }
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
    syncGradeChips();
    renderUnitPills();
    renderRackGrid();
  }

  function announceDesign(text) {
    const liveEl = homeEl?.querySelector('#tf7DesignLive');
    if (!liveEl) return;
    liveEl.textContent = '';
    window.requestAnimationFrame(() => {
      if (liveEl) liveEl.textContent = text;
    });
  }

  function syncDesignChrome() {
    syncThemeStylesheets();
    if (!homeEl) return;
    const surface = getResolvedSurface();
    const isDark = surface === 'dark';
    const isInverted = toneOverride === 'inverted';
    activeLayout = 'optik';

    homeEl.dataset.layout = 'optik';
    homeEl.dataset.design = activeDesign.id;
    homeEl.dataset.surface = surface;
    if (isInverted) {
      homeEl.dataset.toneOverride = 'inverted';
    } else {
      delete homeEl.dataset.toneOverride;
    }

    const homeGrid = homeEl.querySelector('#homeGrid');
    if (homeGrid) {
      homeGrid.dataset.view = catalogView;
    }

    const themeNameEl = homeEl.querySelector('#tf7ActiveThemeName');
    if (themeNameEl) themeNameEl.textContent = activeDesign.shortName || activeDesign.name;
    const themeDotEl = homeEl.querySelector('#tf7ActiveThemeDot');
    if (themeDotEl && activeDesign.swatches?.[1]) {
      themeDotEl.style.background = activeDesign.swatches[1];
    }
    homeEl.querySelectorAll('.tf7-dd-opt[data-select-design]').forEach((opt) => {
      const isAct = opt.dataset.selectDesign === activeDesign.id;
      opt.classList.toggle('is-active', isAct);
      opt.setAttribute('aria-selected', String(isAct));
    });

    const btn = homeEl.querySelector('#btnHomeThemeToggle');
    if (btn) {
      btn.classList.toggle('is-dark', isDark);
      btn.setAttribute('aria-pressed', String(isDark));
      const nextLabel = isDark ? 'Gün ışığı temasına geç' : 'Karanlık kampüs moduna geç';
      btn.title = nextLabel;
      btn.setAttribute('aria-label', nextLabel);
      const ico = btn.querySelector('.tf7-theme-ico');
      const lbl = btn.querySelector('.tf7-theme-lbl');
      if (ico) ico.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
      if (lbl) lbl.textContent = isDark ? 'Gün Işığı' : 'Gece Modu';
    }

    onSurfaceChange?.(isDark);
    ambientFX?.stop();
    heroBenchCtrl?.redraw?.();
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => refreshVisibleThumbs());
    }
  }

  function setDesign(idOrLegacy, options = {}) {
    const { announce = true } = options;
    const next = getHomeDesign(idOrLegacy);
    if (!next) return activeDesign;
    const changed = next.id !== activeDesign.id || toneOverride !== '';
    activeDesign = next;
    activeLayout = next.legacyLayout;
    toneOverride = '';
    writeSavedDesignId(activeDesign.id);
    writeSavedToneOverride('');
    if (homeEl) {
      syncDesignChrome();
      renderRackGrid();
      if (announce && changed) {
        const arch = HOME_ARCHETYPES[activeDesign.archetype]?.label || '';
        announceDesign(`Tasarım seçildi: ${activeDesign.num} ${activeDesign.name}, ${arch}`);
      }
    }
    return activeDesign;
  }

  function toggleSurfacePolarity() {
    toneOverride = toneOverride === 'inverted' ? '' : 'inverted';
    writeSavedToneOverride(toneOverride);
    syncDesignChrome();
    renderRackGrid();
    const isDarkNow = getResolvedSurface() === 'dark';
    const surfaceText = isSignatureDesign()
      ? (isDarkNow ? 'Derin Rasathane' : 'Müze Taşı')
      : (isDarkNow ? 'koyu' : 'açık');
    announceDesign(`${activeDesign.name} için ${surfaceText} yüzey etkinleştirildi.`);
  }

  function setSurfaceDark(wantDark) {
    const nativeDark = activeDesign.defaultSurface !== 'light';
    const nextOverride = Boolean(wantDark) === nativeDark ? '' : 'inverted';
    if (nextOverride === toneOverride) return;
    toneOverride = nextOverride;
    writeSavedToneOverride(toneOverride);
    if (homeEl) {
      syncDesignChrome();
      renderRackGrid();
    }
  }

  function setLayout(nextLayout) {
    if (typeof nextLayout !== 'string') return;
    setDesign(nextLayout, { showToast: false, announce: false });
  }

  // --------------------------------------------------------------------------
  // INITIAL MOUNT
  // --------------------------------------------------------------------------

  function ensureMounted() {
    if (mounted || !rootEl) return;

    const sims = getSims?.() || [];
    const totalCount = sims.length;
    const countByGrade = { all: totalCount, 9: 0, 10: 0, 11: 0, 12: 0, enrichment: 0, support: 0 };
    for (const s of sims) {
      if (countByGrade[s.grade] !== undefined) countByGrade[s.grade]++;
      if (s.enrichment) countByGrade.enrichment++;
      if (s.support) countByGrade.support++;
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

    syncThemeStylesheets();
    const initialSurface = getResolvedSurface();
    const isInverted = toneOverride === 'inverted';
    const sigGradeCounts = { '9': 0, '10': 0, '11': 0, '12': 0 };
    (getSims?.() || []).forEach((s) => {
      const key = String(s.grade);
      if (key in sigGradeCounts) sigGradeCounts[key] += 1;
    });

    const dialCounts = {
      9: sigGradeCounts['9'] || 0,
      10: sigGradeCounts['10'] || 0,
      11: sigGradeCounts['11'] || 0,
      12: sigGradeCounts['12'] || 0
    };

    const gradeDialsMarkup = ['9', '10', '11', '12'].map((g) => `
      <button type="button" class="spine-dial ef-grade-btn" data-ef-grade="${g}" data-grade="${g}" aria-pressed="false">
        <span class="spine-dial-bar" aria-hidden="true"></span>
        <span class="spine-dial-lbl">${g}. Sınıf</span>
        <span class="spine-dial-cnt">${dialCounts[g] || 0}</span>
      </button>
    `).join('');

    const discoveryPadsMarkup = SIGNATURE_DISCOVERY_ITEMS.map((item, idx) => `
      <button type="button" class="pad-tile" role="listitem" data-open-discovery="${escapeHtml(item.id)}">
        <span class="pad-top">
          <span class="pad-idx">${String(idx + 1).padStart(2, '0')}</span>
          <span class="pad-ico">${DISCOVERY_MODE_ICONS[item.id] || ''}</span>
        </span>
        <span class="pad-name">${escapeHtml(item.title)}</span>
        <span class="pad-desc">${escapeHtml(formatSignatureDiscoverySummary(item, totalCount))}</span>
      </button>
    `).join('');

    const themeOptionsMarkup = HOME_DESIGNS.map((d) => {
      const isAct = d.id === activeDesign.id;
      const dots = (d.swatches || []).slice(0, 3)
        .map((c) => `<span class="dd-swatch" style="background:${escapeHtml(c)}"></span>`)
        .join('');
      return `
        <button type="button" class="tf7-dd-opt${isAct ? ' is-active' : ''}" role="option" aria-selected="${isAct}" data-select-design="${escapeHtml(d.id)}">
          <span class="dd-swatches" aria-hidden="true">${dots}</span>
          <span class="dd-copy">
            <span class="dd-name">${escapeHtml(d.name)}</span>
            <span class="dd-group">${escapeHtml(d.group || '')}</span>
          </span>
          <span class="dd-num">${escapeHtml(d.num)}</span>
        </button>
      `;
    }).join('');

    const stagesPlatesMarkup = SIGNATURE_STAGES.map((stage) => `
      <button type="button" class="campus-world-plate" data-portal-action="${escapeHtml(stage.action)}">
        <img src="${escapeHtml(stage.image)}" alt="${escapeHtml(stage.alt)}" decoding="async" />
        <span class="campus-world-overlay">
          <span class="campus-world-badge">${stage.action === 'city' ? '3B YERLEŞKE' : '3B MÜZE'}</span>
          <strong class="campus-world-title">${escapeHtml(stage.title)}</strong>
          <span class="campus-world-cap">${escapeHtml(stage.caption)}</span>
        </span>
      </button>
    `).join('');

    const scholarCardsMarkup = SIGNATURE_SCHOLARS.map((scholar) => `
      <button type="button" class="hall-plaque" data-scholar-code="${escapeHtml(scholar.simCode)}" title="${escapeHtml(scholar.summary)}">
        <span class="hall-plaque-media">
          <img src="${escapeHtml(scholar.portrait)}" alt="${escapeHtml(scholar.name)}" loading="lazy" decoding="async" />
        </span>
        <span class="hall-plaque-body">
          <span class="hall-plaque-meta">
            <span class="hall-plaque-years">${escapeHtml(scholar.years)}</span>
            <span class="hall-plaque-field">${escapeHtml(scholar.field)}</span>
          </span>
          <span class="sig-scholar-name hall-plaque-name">${escapeHtml(scholar.name)}</span>
          <span class="hall-plaque-sim">${escapeHtml(scholar.simTitle)}</span>
        </span>
      </button>
    `).join('');

    const initialPreviewSim = getDailySim() || sims[0] || null;

    rootEl.innerHTML = `
      <div id="tf7Home" class="tf7-home campus-hybrid-home" data-design="${escapeHtml(activeDesign.id)}" data-layout="optik" data-surface="${initialSurface}"${isInverted ? ' data-tone-override="inverted"' : ''}>
        <!-- A. HERO CAMPUS / THEME WINDOW (10 DISTINCT THEMES · NO LIVE BENCH · NO DISCOVERY SECTION) -->
        <section id="tf7Hero" class="campus-window" aria-labelledby="homeTitle">
          <div class="campus-backdrop" aria-hidden="true">
            <img
              src="assets/home/turkiye-relief-stage.jpg"
              alt=""
              class="campus-backdrop-img"
              fetchpriority="high"
              decoding="async"
            />
            <div class="campus-backdrop-scrim"></div>
          </div>

          <div class="campus-window-inner">
            <!-- TOP COMMAND HUD WITH 10-THEME MENU -->
            <header id="tf7Nav" class="campus-hud glass-panel">
              <a href="#tf7Hero" class="hud-brand" aria-label="TYMM Fizik başa dön">
                ${BRAND_ASTROLABE_SVG}
                <span class="hud-brand-text">
                  <strong>TYMM Fizik Stüdyosu</strong>
                  <span>9–12. Sınıf Fizik</span>
                </span>
              </a>

              <nav class="hud-nav" aria-label="Kampüs bölümleri">
                <a href="#tf7Rack" class="hud-nav-btn active" data-nav-experiments="true">Deney Dolabı</a>
                <button type="button" id="btnHomeOpenMuseum" class="hud-nav-btn">Bilim Tarihi Müzesi</button>
                <button type="button" id="btnHeroSandbox" class="hud-nav-btn">Deneyap Atölyesi</button>
                <button type="button" id="btnHomeMissions" class="hud-nav-btn">Görevler</button>
                <button type="button" id="btnHomeResumeSim" class="hud-nav-btn hud-nav-resume" hidden>Son Deney</button>
              </nav>

              <div class="hud-actions">
                <!-- 10-THEME SELECTOR MENU -->
                <div id="tf7DesignSwitcher" class="tf7-theme-dd campus-theme-dd">
                  <button type="button" class="tf7-dd-btn hud-theme-trigger" data-theme-dd-toggle="true" aria-haspopup="listbox" aria-expanded="false" title="Anasayfa temasını seç">
                    <span id="tf7ActiveThemeDot" class="theme-trigger-dot" style="background:${escapeHtml(activeDesign.swatches?.[1] || '#4CE0D6')}" aria-hidden="true"></span>
                    <span class="theme-trigger-lbl">Tema: <strong id="tf7ActiveThemeName">${escapeHtml(activeDesign.shortName || activeDesign.name)}</strong></span>
                    <svg class="theme-trigger-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
                  </button>
                  <div class="tf7-dd-menu campus-theme-menu" role="listbox" aria-label="Anasayfa teması seçin">
                    <div class="dd-menu-head">
                      <span>Anasayfa Teması</span>
                      <span>Seç</span>
                    </div>
                    <div class="dd-menu-list">
                      ${themeOptionsMarkup}
                    </div>
                  </div>
                </div>

                <button type="button" id="btnHomeThemeToggle" class="hud-lamp-btn" aria-pressed="${initialSurface === 'dark'}" title="${initialSurface === 'dark' ? 'Gün ışığı temasına geç' : 'Karanlık kampüs moduna geç'}" aria-label="${initialSurface === 'dark' ? 'Gün ışığı temasına geç' : 'Karanlık kampüs moduna geç'}">
                  <span class="tf7-theme-ico" aria-hidden="true">${initialSurface === 'dark' ? SUN_ICON_SVG : MOON_ICON_SVG}</span>
                  <span class="tf7-theme-lbl">${initialSurface === 'dark' ? 'Gün Işığı' : 'Gece Modu'}</span>
                </button>
                <button type="button" id="btnHomeOpenCity" class="hud-city-cta">
                  ${getCampusIconEmblem('observatory', 'currentColor', 'sm')}
                  <span>3B Şehirde Yürü</span>
                </button>
              </div>
            </header>

            <!-- 3-ZONE ADAPTIVE HERO STAGE (ADAPTS ARCHITECTURE ACROSS ALL 10 THEMES!) -->
            <div id="tf7HeroInner" class="campus-stage">
              <!-- LEFT / GUIDE WING: EKİN & FİZ KAMPÜS REHBERİ -->
              <aside id="tf7EkinFiz" class="campus-ekin-pod glass-panel" aria-label="Ekin ve FİZ Kampüs Rehberi">
                <div class="campus-ekin-stage">
                  <svg class="spine-reticle" viewBox="0 0 240 240" fill="none" aria-hidden="true">
                    <circle cx="120" cy="120" r="102" stroke="currentColor" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="3 6"/>
                    <circle cx="120" cy="120" r="70" stroke="currentColor" stroke-opacity="0.24" stroke-width="1"/>
                  </svg>
                  <img
                    src="${getEkinCutoutUrl()}"
                    alt="Ekin — Lise Fizik Laboratuvar Rehberi"
                    class="spine-ekin-img"
                    width="512"
                    height="1024"
                    fetchpriority="high"
                    decoding="async"
                  />
                  <div class="spine-fiz-figure" id="efHeroFiz" data-mood="idle" title="FİZ — Deney Robotu">
                    ${FIZ_FULL_SVG}
                  </div>
                  <div class="spine-floor-shadow" aria-hidden="true"></div>
                </div>

                <div class="campus-ekin-console">
                  <div class="spine-ekin-top">
                    <span id="efHeroSpeaker" class="spine-speaker">${escapeHtml(EKIN_GRADE_TIPS.all.speaker)}</span>
                    <span id="efHeroBadge" class="spine-badge">9–12. Sınıf</span>
                  </div>
                  <p id="efHeroMessage" class="spine-msg" aria-live="polite">
                    ${escapeHtml(EKIN_GRADE_TIPS.all.text.replace('{COUNT}', String(totalCount)))}
                  </p>
                  <div class="spine-dials" role="group" aria-label="Ekin ve FİZ hızlı sınıf seçimi">
                    ${gradeDialsMarkup}
                  </div>
                  <div id="efHeroTopics" class="spine-topics" aria-label="Öne çıkan üniteler">
                    ${EKIN_GRADE_TIPS.all.topics.map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span></button>`).join('')}
                  </div>
                </div>
              </aside>

              <!-- CENTER WINDOW: TITLE · SEARCH · PRIMARY LAUNCHERS -->
              <div class="campus-centerpiece">
                <span class="campus-eyebrow">MEB TYMM · 9–12. SINIF</span>
                <h1 id="homeTitle" class="campus-title">TYMM Fizik<br/>Laboratuvarı</h1>
                <p class="campus-lead">
                  Kavramları gözlemleyerek, deneyerek ve ölçerek öğren.
                </p>

                <div class="campus-search-bar glass-panel">
                  ${SEARCH_ICON_SVG}
                  <input
                    id="homeSearch"
                    type="search"
                    placeholder="Deney, konu veya kazanım kodu ara (FİZ.12.3.6)…"
                    autocomplete="off"
                    aria-label="Fizik deneyi ara"
                  >
                  <kbd aria-hidden="true">/</kbd>
                </div>

                <div class="campus-hero-actions">
                  <button type="button" id="btnHeroDailySim" class="campus-cta-primary">
                    ${PLAY_ICON_SVG}
                    <span id="btnHeroDailyLabel">Günün Deneyi</span>
                  </button>
                  <a id="btnHeroExplore" href="#tf7Rack" class="campus-cta-ghost glass-panel">
                    <span id="btnHeroExploreLabel">Deney Dolabını Aç</span>
                  </a>
                </div>
              </div>

              <!-- RIGHT WING: 3B FİZİK ŞEHRİ + BİLİM TARİHİ MÜZESİ VİTRİNİ -->
              <aside class="campus-worlds-pod glass-panel" aria-label="3B Fizik Şehri ve Bilim Tarihi Müzesi vitrini">
                <div class="worlds-pod-head">
                  <span class="worlds-pod-kicker">3B MEKÂNLAR VE VİTRİN</span>
                  <button type="button" class="worlds-pod-link" data-portal-action="missions">
                    <span>Görevler</span>
                    ${UI_ICONS.arrowUpRight}
                  </button>
                </div>

                <div class="campus-worlds-stack">
                  ${stagesPlatesMarkup}
                </div>

                <div class="tf7-bento-row campus-quick-trio" aria-label="Hızlı erişim modülleri">
                  <button type="button" class="bento-tile campus-trio-card is-daily" data-bento-daily="true">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker">Günün Deneyi</span>
                      <strong class="bento-tile-title" id="bentoDailyTitle"></strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_DAILY_ART_SVG}</span>
                  </button>

                  <button type="button" class="bento-tile campus-trio-card is-resume" data-bento-resume="true">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker" id="bentoResumeKicker">Önerilen Deney</span>
                      <strong class="bento-tile-title" id="bentoResumeTitle"></strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_RESUME_ART_SVG}</span>
                  </button>

                  <button type="button" class="bento-tile campus-trio-card is-city" data-portal-action="city">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker">3B Fizik Şehri</span>
                      <strong class="bento-tile-title">Türkiye rölyefi yerleşkesi</strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_CITY_ART_SVG}</span>
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <!-- B. LOWER SEAMLESS DECK (174 DENEY + LIVE DOSSIER + 5x2 BİLİME YÖN VERENLER) -->
        <main id="studioWorkspace" class="campus-lower-deck">
          <div class="campus-lower-inner">
            <!-- 1. MASTER-DETAIL SPECIMEN WORKBENCH (174 DENEY + CANLI DOSYA İNCELEYİCİ) -->
            <section id="tf7Rack" class="ws-specimen-bench" aria-labelledby="homeCatalogTitle">
              <div class="ws-bench-header" id="tf7RackHead">
                <div class="ws-bench-title-row">
                  <h2 id="homeCatalogTitle" class="ws-sec-title" tabindex="-1">Deney Dolabı</h2>
                  <div id="tf7Count" class="ws-count-pill" aria-live="polite" hidden></div>
                </div>
              </div>

              <!-- UNIFIED FILTER + VIEW ROW (VİTRİN / DİZİN ALWAYS MERGED WITH GRADE PILLS!) -->
              <div class="ws-filter-bar">
                <div class="ws-grade-rail" role="group" aria-label="Sınıf filtresi">
                  ${gradeChipsMarkup}
                </div>
                <div class="ws-view-toggle" role="group" aria-label="Katalog görünümü">
                  <button type="button" class="ws-view-btn${catalogView === 'grid' ? ' active' : ''}" data-catalog-view="grid" aria-pressed="${catalogView === 'grid'}">${VIEW_MODE_ICONS.grid}<span>Vitrin</span></button>
                  <button type="button" class="ws-view-btn${catalogView === 'list' ? ' active' : ''}" data-catalog-view="list" aria-pressed="${catalogView === 'list'}">${VIEW_MODE_ICONS.list}<span>Dizin</span></button>
                </div>
              </div>

              <div id="homeUnitPills" class="ws-unit-ribbon" role="group" aria-label="Ünite filtresi"></div>

              <div class="ws-master-detail">
                <div id="homeGrid" class="ws-specimen-grid" role="list" data-view="${catalogView}"></div>

                <!-- LIVE STICKY LAB DOSSIER INSPECTOR -->
                <aside id="studioDossier" class="studio-dossier" aria-label="Seçili deney dosyası">
                  <div class="dossier-head">
                    <span id="dossierCode" class="dossier-code">${escapeHtml(initialPreviewSim?.code || 'FİZ.10.2.4')}</span>
                    <span id="dossierGrade" class="dossier-grade">${initialPreviewSim ? `${initialPreviewSim.grade}. Sınıf` : '10. Sınıf'}</span>
                  </div>
                  <h3 id="dossierTitle" class="dossier-title">${escapeHtml(initialPreviewSim?.title || 'Mekanik Enerjinin Korunumu')}</h3>
                  <span id="dossierTheme" class="dossier-theme">${escapeHtml(initialPreviewSim?.theme || 'Enerji')}</span>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Kazanım ve Amaç</span>
                    <p id="dossierOutcome" class="dossier-text">${escapeHtml(initialPreviewSim?.outcome || initialPreviewSim?.description || 'Bir deneyin üzerine gelerek kazanımını ve günlük hayat bağlamını burada hemen incele.')}</p>
                  </div>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Günlük Hayat Bağlamı</span>
                    <p id="dossierContext" class="dossier-text">${escapeHtml(initialPreviewSim?.context || 'Deneyi açtığında canlı ölçüm tabloları, adım adım rehber ve 2B/3B görünüm hazır gelir.')}</p>
                  </div>

                  <button type="button" id="btnDossierLaunch" class="dossier-launch-btn" data-dossier-code="${escapeHtml(initialPreviewSim?.code || DAILY_SIM_CODE)}">
                    ${PLAY_ICON_SVG}
                    <span>Deneyi Başlat</span>
                  </button>
                </aside>
              </div>
            </section>

            <!-- 2. FULL 5x2 BİLİME YÖN VERENLER MÜZE DUVARI -->
            <section id="wsScholars" class="ws-hall-sec" aria-labelledby="sigLineageTitle">
              <div class="ws-sec-head">
                <div>
                  <h2 id="sigLineageTitle" class="ws-sec-title">Bilime Yön Verenler</h2>
                  <p class="ws-sec-note">On bilim insanının mirası — herhangi bir plakaya dokunarak ilgili deneyi doğrudan aç.</p>
                </div>
              </div>
              <div class="sig-lineage-track hall-grid" role="region" aria-label="Bilim insanları seçkisi">
                ${scholarCardsMarkup}
              </div>
            </section>

            <footer class="ws-footer" aria-label="Uygulama indirme ve telif bilgisi">
              <div class="ws-footer-apps">
                <div class="ws-footer-apps-head">
                  <strong>Uygulamayı İndir</strong>
                  <span>Pardus ETAP akıllı tahta, masaüstü ve mobil platformlar</span>
                </div>
                <div class="ws-store-badges" role="group" aria-label="Platform indirme seçenekleri">
                  <button type="button" class="store-badge" data-store-badge="pardus" aria-label="Pardus ETAP için indir">
                    <svg class="store-badge-ico" viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
                      <rect x="2" y="2" width="24" height="24" rx="6" fill="#F5A623" fill-opacity="0.18" stroke="#F5A623" stroke-width="1.4"/>
                      <circle cx="9.6" cy="10.2" r="2.1" fill="#F5A623"/>
                      <circle cx="14" cy="8.4" r="2.1" fill="#F5A623"/>
                      <circle cx="18.4" cy="10.2" r="2.1" fill="#F5A623"/>
                      <path d="M9.4 17.6c0-2.6 2.1-4.5 4.6-4.5s4.6 1.9 4.6 4.5c0 1.4-1.1 2.4-2.5 2.4h-4.2c-1.4 0-2.5-1-2.5-2.4Z" fill="#F5A623"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Akıllı Tahta · .deb</span>
                      <strong class="store-badge-name">Pardus ETAP</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="windows" aria-label="Windows için indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3 4.8 11.2 3.7v7.6H3V4.8Zm9.4-1.3L21 2.3v9h-8.6v-7.8ZM3 12.6h8.2v7.7L3 19.2v-6.6Zm9.4 0H21v9.1l-8.6-1.2v-7.9Z" fill="#38BDF8"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Masaüstü için</span>
                      <strong class="store-badge-name">Windows</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="google-play" aria-label="Google Play'den edin">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3.6 2.6c-.4.4-.6 1-.6 1.7v15.4c0 .7.2 1.3.6 1.7l9.2-9.4L3.6 2.6Z" fill="#38BDF8"/>
                      <path d="M16 8.8 5.2 2.5c-.6-.3-1.2-.3-1.6.1l9.2 9.4 3.2-3.2Z" fill="#34D399"/>
                      <path d="m16 15.2-3.2-3.2-9.2 9.4c.4.4 1 .4 1.6.1L16 15.2Z" fill="#F87171"/>
                      <path d="M20.4 10.9 16 8.8l-3.2 3.2 3.2 3.2 4.4-2.1c.9-.5.9-1.7 0-2.2Z" fill="#FBBF24"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Android için</span>
                      <strong class="store-badge-name">Google Play</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-store" aria-label="App Store'dan indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                      <path d="M16.4 12.7c0-2.1 1.7-3.2 1.8-3.3-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.3.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7 1.3 0 1.6.7 2.7.7 1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3 0-.1-2.2-.8-2.2-3.4ZM14.3 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">iOS ve macOS</span>
                      <strong class="store-badge-name">App Store</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-gallery" aria-label="AppGallery ile keşfet">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="17" rx="4.5" fill="#E11D48"/>
                      <path d="M9 9.2c0 1.8 1.3 3.2 3 3.2s3-1.4 3-3.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
                      <circle cx="9" cy="8.4" r="0.9" fill="#FFFFFF"/>
                      <circle cx="15" cy="8.4" r="0.9" fill="#FFFFFF"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Huawei için</span>
                      <strong class="store-badge-name">AppGallery</strong>
                    </span>
                  </button>
                </div>
                <p id="wsFooterDownloadNote" class="ws-footer-dl-note" role="status" aria-live="polite" hidden></p>
              </div>

              <div class="ws-footer-bar">
                <div class="ws-footer-left">
                  ${BRAND_ASTROLABE_SVG}
                  <span>TYMM Fizik Stüdyosu · MEB 9–12. Sınıf</span>
                </div>
                <div class="ws-footer-copyright">© 2026 Uzm. Fiz. Öğr. Hasan BOZKURT</div>
                <div class="ws-footer-right">
                  <a href="assets/scientists/licenses.html" class="ws-footer-link">Kaynaklar ve Lisanslar</a>
                  <a href="#tf7Hero" class="ws-footer-link">Başa dön</a>
                </div>
              </div>
            </footer>
          </div>
        </main>
        <div id="tf7DesignLive" class="tf7-sr-only" aria-live="polite"></div>
      </div>
    `;

    homeEl = rootEl.querySelector('#tf7Home');
    ambientFX = null;
    heroBenchCtrl = null;
    mounted = true;

    syncDesignChrome();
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
    homeEl.querySelectorAll('[data-open-discovery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onOpenDiscovery?.(btn.dataset.openDiscovery || 'collide', { triggerEl: btn });
      });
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

    homeEl.querySelector('#btnHomeThemeToggle')?.addEventListener('click', toggleSurfacePolarity);

    const STORE_BADGE_NOTES = {
      pardus: 'Pardus ETAP 19/23 akıllı tahtalar için .deb kurulum paketi ve taşınabilir sürüm dağıtım klasöründe hazırdır.',
      windows: 'Windows masaüstünde tarayıcı adres çubuğundaki "Uygulamayı Yükle" simgesinden tek tıkla kurabilirsiniz.',
      'google-play': 'Android cihazlarda Chrome menüsünden "Ana Ekrana Ekle / Uygulamayı Yükle" ile çevrimdışı uygulama olarak kurabilirsiniz.',
      'app-store': 'iPhone, iPad ve macOS cihazlarda Safari "Paylaş → Ana Ekrana Ekle" seçeneğiyle doğrudan uygulama gibi kullanabilirsiniz.',
      'app-gallery': 'Huawei cihazlarda tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğiyle çevrimdışı uygulama olarak kurabilirsiniz.'
    };
    const dlNoteEl = homeEl.querySelector('#wsFooterDownloadNote');
    homeEl.querySelectorAll('[data-store-badge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.storeBadge;
        if (dlNoteEl && STORE_BADGE_NOTES[key]) {
          dlNoteEl.textContent = STORE_BADGE_NOTES[key];
          dlNoteEl.hidden = false;
        }
      });
    });

    // Hero pointer parallax for live ambient Canvas 2D scenes
    const heroEl = homeEl.querySelector('#tf7Hero');
    if (heroEl && ambientFX) {
      heroEl.addEventListener('pointermove', (e) => {
        const rect = heroEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        ambientFX.setPointer((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, true);
      }, { passive: true });
      heroEl.addEventListener('pointerleave', () => {
        ambientFX.setPointer(0.5, 0.5, false);
      }, { passive: true });
    }

    // Top-bar dropdown theme menu
    homeEl.querySelectorAll('.tf7-theme-dd').forEach((dd) => {
      const btn = dd.querySelector('[data-theme-dd-toggle]');
      const menu = dd.querySelector('.tf7-dd-menu');
      btn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (dd.classList.contains('is-open')) closeAllThemeDropdowns();
        else openThemeDropdown(dd);
      });
      btn?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          openThemeDropdown(dd, { focusActive: true });
        }
      });
      menu?.addEventListener('click', (e) => {
        const opt = e.target.closest('[data-select-design]');
        if (!opt) return;
        const nextId = opt.dataset.selectDesign;
        closeAllThemeDropdowns({ restoreFocus: true });
        if (nextId) setDesign(nextId, { showToast: false });
      });
      menu?.addEventListener('keydown', (e) => {
        const opts = Array.from(menu.querySelectorAll('.tf7-dd-opt'));
        if (!opts.length) return;
        const idx = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          opts[(idx + 1) % opts.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          opts[(idx - 1 + opts.length) % opts.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          opts[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          opts[opts.length - 1].focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeAllThemeDropdowns({ restoreFocus: true });
        } else if (e.key === 'Tab') {
          closeAllThemeDropdowns();
        }
      });
    });

    homeEl.querySelectorAll('[data-design-drawer-open]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        const topDd = homeEl.querySelector('#tf7DesignSwitcher');
        openThemeDropdown(topDd, { focusActive: true });
      });
    });

    // Shortcut tiles (Bento + Workspace top daily trigger)
    homeEl.querySelectorAll('[data-bento-daily]').forEach((btn) => {
      btn.addEventListener('click', launchDailySim);
    });

    homeEl.querySelectorAll('[data-bento-resume]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { sim, isResume } = getResumeOrSuggestedSim();
        if (!sim) return;
        if (isResume && onResumeLastSim) onResumeLastSim(sim);
        else onSelectSim?.(sim);
      });
    });

    const chapterTabs = Array.from(homeEl.querySelectorAll('[data-hero-chapter]'));
    chapterTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        if (tab.dataset.heroChapter) selectHeroChapter(tab.dataset.heroChapter);
      });
      tab.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || !chapterTabs.length) return;
        e.preventDefault();
        let nextIndex = index;
        if (e.key === 'ArrowRight') nextIndex = (index + 1) % chapterTabs.length;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + chapterTabs.length) % chapterTabs.length;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = chapterTabs.length - 1;
        const targetTab = chapterTabs[nextIndex];
        targetTab.focus?.();
        if (targetTab.dataset.heroChapter) selectHeroChapter(targetTab.dataset.heroChapter);
      });
    });

    homeEl.querySelector('#btnSigChapterLaunch')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.simCode || getActiveChapter().simCode;
      const match = (getSims?.() || []).find((s) => s.code === code);
      if (match) onSelectSim?.(match);
    });

    homeEl.querySelectorAll('[data-sig-grade-jump]').forEach((bay) => {
      bay.addEventListener('click', () => {
        const grade = bay.dataset.sigGradeJump;
        if (grade) selectGrade(grade);
        const title = homeEl.querySelector('#homeCatalogTitle');
        title?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        title?.focus?.({ preventScroll: true });
      });
    });

    const lineageTrack = homeEl.querySelector('.sig-lineage-track');
    const scrollLineage = (dir) => {
      if (!lineageTrack) return;
      const step = Math.max(220, Math.round(lineageTrack.clientWidth * 0.72));
      lineageTrack.scrollBy({
        left: dir * step,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    };
    homeEl.querySelector('#btnLineagePrev')?.addEventListener('click', () => scrollLineage(-1));
    homeEl.querySelector('#btnLineageNext')?.addEventListener('click', () => scrollLineage(1));
    lineageTrack?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-scholar-code]');
      if (!btn) return;
      const code = btn.dataset.scholarCode;
      const sims = getSims?.() || [];
      const match = sims.find((s) => s.code === code);
      if (match) onSelectSim?.(match);
    });

    homeEl.querySelectorAll('[data-catalog-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setCatalogView(btn.dataset.catalogView || 'grid');
      });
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

    // Master-Detail Live Dossier Inspector (pure DOM update on hover/focus — 0 GPU cost)
    const updateDossier = (code) => {
      if (!code || !homeEl) return;
      const sim = (getSims?.() || []).find((s) => s.code === code);
      if (!sim) return;
      const codeEl = homeEl.querySelector('#dossierCode');
      const gradeEl = homeEl.querySelector('#dossierGrade');
      const titleEl = homeEl.querySelector('#dossierTitle');
      const themeEl = homeEl.querySelector('#dossierTheme');
      const outEl = homeEl.querySelector('#dossierOutcome');
      const ctxEl = homeEl.querySelector('#dossierContext');
      const launchEl = homeEl.querySelector('#btnDossierLaunch');
      if (codeEl) codeEl.textContent = getCurriculumLabel ? getCurriculumLabel(sim) : sim.code;
      if (gradeEl) gradeEl.textContent = `${sim.grade}. Sınıf`;
      if (titleEl) titleEl.innerHTML = formatMathHTML(sim.title);
      if (themeEl) themeEl.textContent = sim.theme || 'Genel Fizik';
      if (outEl) outEl.innerHTML = formatMathHTML(sim.outcome || sim.description || '');
      if (ctxEl) ctxEl.innerHTML = formatMathHTML(sim.context || 'Deneyi başlattığında canlı grafik, ölçüm defteri ve 2B/3B görünüm hazır açılır.');
      if (launchEl) launchEl.dataset.dossierCode = sim.code;
      const dossier = homeEl.querySelector('#studioDossier');
      if (dossier) dossier.dataset.grade = String(sim.grade || '');
    };

    homeEl.querySelector('#btnDossierLaunch')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.dossierCode;
      const sim = (getSims?.() || []).find((s) => s.code === code);
      if (sim) onSelectSim?.(sim);
    });

    // Delegated card grid clicks + hover/focus dossier sync
    const grid = homeEl.querySelector('#homeGrid');
    if (grid) {
      grid.addEventListener('pointerover', (e) => {
        const card = e.target.closest('.home-card[data-sim-code]');
        if (card) updateDossier(card.dataset.simCode);
      }, { passive: true });
      grid.addEventListener('focusin', (e) => {
        const card = e.target.closest('.home-card[data-sim-code]');
        if (card) updateDossier(card.dataset.simCode);
      });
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

  function syncTheme() {
    if (!homeEl) return;
    const prevSurface = homeEl.dataset.surface;
    const nextSurface = getResolvedSurface();
    syncDesignChrome();

    if (prevSurface && prevSurface !== nextSurface && mounted) {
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
    homeEl.querySelectorAll('[data-resume-kicker]').forEach((el) => {
      el.textContent = isResume ? 'Kaldığın yer' : 'Önerilen deney';
    });
    homeEl.querySelectorAll('[data-resume-title]').forEach((el) => {
      el.textContent = resumeSim ? resumeSim.title : 'Deney seç';
    });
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
    setEkinTip(activeGrade);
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

    const scoped = activeGrade === 'all'
      ? sims
      : activeGrade === 'enrichment'
        ? sims.filter((s) => Boolean(s.enrichment))
        : activeGrade === 'support'
          ? sims.filter((s) => Boolean(s.support))
          : sims.filter((s) => String(s.grade) === activeGrade);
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
        if (activeGrade === 'enrichment') {
          if (!s.enrichment) return false;
        } else if (activeGrade === 'support') {
          if (!s.support) return false;
        } else if (activeGrade !== 'all' && String(s.grade) !== activeGrade) {
          return false;
        }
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
    if (activeDesign.archetype === 'cockpit' && isUnfiltered) {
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
      const enrichText = enrichmentBadgeText(sim, { compact: true });
      const enrichCls = sim.enrichmentOnly ? (sim.fenLisesi ? 'enrich-pill is-fl' : 'enrich-pill') : 'enrich-pill is-inline';
      const supportText = supportBadgeText(sim, { compact: true });
      const supportCls = sim.supportOnly ? 'support-pill' : 'support-pill is-inline';

      const card = document.createElement('article');
      card.className = `unit home-card${isFeatured ? ' is-featured' : ''}`;
      card.setAttribute('role', 'listitem');
      card.dataset.simCode = sim.code;
      card.dataset.grade = String(sim.grade || '');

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
              ${enrichText ? `<span class="${enrichCls}" title="${escapeHtml(sim.enrichmentRef || enrichmentBadgeText(sim))}">${escapeHtml(enrichText)}</span>` : ''}
              ${supportText ? `<span class="${supportCls}" title="${escapeHtml(sim.supportRef || supportBadgeText(sim))}">${escapeHtml(supportText)}</span>` : ''}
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
            <button type="button" class="unit-title-btn" data-launch-code="${escapeHtml(sim.code)}">${formatMathHTML(sim.title)}</button>
          </h3>
          <p class="unit-desc">${formatMathHTML(desc)}</p>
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
    if (e.key === 'Escape' && activeDropdownEl) {
      e.preventDefault();
      closeAllThemeDropdowns({ restoreFocus: true });
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
      return;
    }
    if (e.key !== '/') return;
    const searchInput = homeEl.querySelector('#homeSearch');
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
    heroBenchCtrl?.start?.();
    window.addEventListener('keydown', handleGlobalKeydown);
    document.addEventListener('pointerdown', handleDocumentPointerDown);
  }

  function stop() {
    if (!running) return;
    running = false;
    ambientFX?.stop();
    heroBenchCtrl?.stop?.();
    window.removeEventListener('keydown', handleGlobalKeydown);
    document.removeEventListener('pointerdown', handleDocumentPointerDown);
    closeAllThemeDropdowns({ restoreFocus: false });
    if (layoutResizeRaf) {
      window.cancelAnimationFrame(layoutResizeRaf);
      layoutResizeRaf = 0;
    }
  }

  return {
    render,
    start,
    stop,
    syncTheme,
    setLayout,
    setDesign,
    getSurfaceDark: () => getResolvedSurface() === 'dark',
    setSurfaceDark,
    selectHeroChapter
  };
}
