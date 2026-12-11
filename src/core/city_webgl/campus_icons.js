/**
 * TYMM Fizik Şehri — 16 Bespoke Vector SVG Campus Icons
 * Synchronized 1:1 with Figma Design System (TYMM Fizik Şehri — 3B HUD & 16 Kampüs İkonu).
 * Standardized to a crisp 2-step optical stroke scale (1.8 primary, 1.5 secondary)
 * using currentColor + duotone fill-opacity for Day / Dusk / Night / Projector adaptation.
 */

export const CAMPUS_ICON_PATHS = {
  brand: `
    <circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity="0.10" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 2.2"/>
    <ellipse cx="12" cy="7.4" rx="2.7" ry="4.1" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>
    <ellipse cx="12" cy="16.6" rx="2.7" ry="4.1" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>
    <ellipse cx="7.4" cy="12" rx="4.1" ry="2.7" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.5"/>
    <ellipse cx="16.6" cy="12" rx="4.1" ry="2.7" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="1.9" fill="currentColor"/>
  `,
  grade9: `
    <path d="M12 4V19.5M7.5 19.5H16.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M5 8.5L19 6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M5 8.5L3.3 13.8H6.7L5 8.5Z" fill="currentColor" fill-opacity="0.20" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M19 6.5L17.3 11.8H20.7L19 6.5Z" fill="currentColor" fill-opacity="0.20" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="12" cy="7.5" r="1.5" fill="currentColor"/>
  `,
  grade10: `
    <path d="M13.5 3L6.5 13H12L10.5 21L17.5 11H12L13.5 3Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M2.5 16.5C4 14.8 5.2 14.8 6.5 16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M17.5 7.5C18.8 5.8 20 5.8 21.5 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  `,
  grade11: `
    <path d="M4 19.5V5M4 19.5H19.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M4 19.5L17.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12.5 6H17.5V11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="17.5" cy="19.5" r="1.4" fill="currentColor"/>
    <circle cx="4" cy="6" r="1.4" fill="currentColor"/>
  `,
  grade12: `
    <circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3.2 2.4"/>
    <circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="17.8" cy="7.2" r="2.1" fill="currentColor"/>
    <path d="M14.5 4.2L19.5 4.2L19.5 9.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  sandbox: `
    <path d="M9 3.5H15M10 3.5V9.2L5.4 17.8C4.8 18.9 5.6 20.2 6.8 20.2H17.2C18.4 20.2 19.2 18.9 18.6 17.8L14 9.2V3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7.6 14.5H16.4L18.2 18C18.5 18.6 18 19.4 17.2 19.4H6.8C6 19.4 5.5 18.6 5.8 18L7.6 14.5Z" fill="currentColor" fill-opacity="0.22"/>
    <circle cx="11" cy="16.8" r="1" fill="currentColor"/>
    <circle cx="14" cy="15.8" r="0.9" fill="currentColor"/>
  `,
  museum: `
    <path d="M3.5 9.5L12 4L20.5 9.5H3.5Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6.5 9.5V17.5M10.2 9.5V17.5M13.8 9.5V17.5M17.5 9.5V17.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M3 17.5H21M2.5 20H21.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  transport: `
    <rect x="6" y="6" width="12" height="11.5" rx="3" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.8"/>
    <path d="M9.5 3.5H14.5M12 3.5V6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M6.5 11.5H17.5" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="9.2" cy="14.5" r="1.1" fill="currentColor"/>
    <circle cx="14.8" cy="14.5" r="1.1" fill="currentColor"/>
    <path d="M8 17.5L6 20.5M16 17.5L18 20.5M7 19.5H17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  structures: `
    <path d="M6 19.5V5.5C6 4.7 6.7 4 7.5 4H16.5C17.3 4 18 4.7 18 5.5V19.5" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M3 14H7.5L9.5 10L12.5 17L15 11.5L16.8 14H21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4 19.5H20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  repair: `
    <path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L4.2 16.8a1.9 1.9 0 0 0 2.7 2.7l4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.4 2.4-2.7-2.7 2.4-2.4Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="6.2" cy="17.8" r="0.9" fill="currentColor"/>
  `,
  energy: `
    <circle cx="12" cy="10" r="1.8" fill="currentColor"/>
    <path d="M12 10L12 3.2M12 10L18.2 13.4M12 10L5.8 13.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 11.8V20.5M8 20.5H16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  observatory: `
    <path d="M5 17C5 12.6 8.1 9 12 9C15.9 9 19 12.6 19 17V19.5H5V17Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12.5 12.5L19.2 5.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M3.5 19.5H20.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="6" cy="5.5" r="1.2" fill="currentColor"/>
    <circle cx="19.5" cy="10.5" r="0.9" fill="currentColor"/>
  `,
  optics: `
    <path d="M9.5 19.5L10.6 9H13.4L14.5 19.5H9.5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9.5 9H14.5L12 5L9.5 9Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16.2 7.5L21 5.5M16.5 9.5L21.2 10.5M7.8 7.5L3 5.5M7.5 9.5L2.8 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M7 19.5H17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  aero: `
    <path d="M4 13.5C6.5 9.2 11.5 8.5 19.5 11.2C14.5 13.8 9 14.5 4 13.5Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M3 7.5C7 5.5 13 5.5 20.5 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M3.5 17.5C8 17.5 14 17.5 20.5 16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  `,
  pier: `
    <path d="M8.5 15V8L12 4.5L15.5 8V15" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="12" cy="10.2" r="1.6" stroke="currentColor" stroke-width="1.5"/>
    <path d="M3 16.5C4.8 15 6.6 15 8.4 16.5C10.2 18 12 18 13.8 16.5C15.6 15 17.4 15 19.2 16.5C20 17.1 20.6 17.4 21 17.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M4 20C5.8 18.8 7.4 18.8 9.2 20C11 21.2 12.6 21.2 14.4 20C16.2 18.8 17.8 18.8 19.6 20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  `,
  ferris: `
    <circle cx="12" cy="10.5" r="6.8" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="12" cy="10.5" r="1.6" fill="currentColor"/>
    <path d="M12 3.7V17.3M5.2 10.5H18.8M7.2 5.7L16.8 15.3M16.8 5.7L7.2 15.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M12 10.5L7.5 20.5M12 10.5L16.5 20.5M6 20.5H18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  amphitheater: `
    <path d="M4 18.5C4 14.1 7.6 10.5 12 10.5C16.4 10.5 20 14.1 20 18.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M7.2 18.5C7.2 15.8 9.3 13.7 12 13.7C14.7 13.7 16.8 15.8 16.8 18.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M8.5 7.6C10.7 6.1 13.3 6.1 15.5 7.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M6.2 5C9.7 2.8 14.3 2.8 17.8 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="12" cy="18.2" r="1.6" fill="currentColor"/>
  `
};

export function getCampusIconSvg(campusId, size = 16) {
  const inner = CAMPUS_ICON_PATHS[campusId] || CAMPUS_ICON_PATHS.grade9;
  return `<svg class="city-campus-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`;
}

export function getCampusIconEmblem(campusId, accent = '#0EA5E9', variant = 'sm') {
  const px = variant === 'lg' ? 24 : 15;
  return `<span class="city-icon-emblem is-${variant}" style="--emblem-color:${accent}" aria-hidden="true">${getCampusIconSvg(campusId, px)}</span>`;
}
