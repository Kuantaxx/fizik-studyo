/**
 * TYMM Fizik Laboratuvarı — Ana Sayfa Tasarım Yapılandırması
 *
 * Varsayılan ve tek 2B ana sayfa tasarımı: İki Kanatlı Ansiklopedi.
 */

export const HOME_DESIGN_STORAGE_KEY = 'tymm_home_design_v1';
export const HOME_TONE_STORAGE_KEY = 'tymm_home_tone_v1';

export const SIGNATURE_HOME_DESIGN_ID = 'iki-kanatli-ansiklopedi';
export const DEFAULT_HOME_DESIGN_ID = SIGNATURE_HOME_DESIGN_ID;

export const HOME_ARCHETYPES = Object.freeze({
  signature: 'Merak Akışı'
});

const SIGNATURE_HOME_DESIGN = Object.freeze({
  id: SIGNATURE_HOME_DESIGN_ID,
  name: 'Merak Akışı',
  shortName: 'Merak Akışı',
  archetype: 'signature',
  category: 'signature',
  surface: 'light',
  defaultSurface: 'light',
  tone: 'light',
  layout: 'signature',
  heroMode: 'signature',
  showBench: false,
  showDiscovery: false,
  tagline: 'Öğrenci odaklı merak soruları, Ekin & FİZ sesli rehberi, Keşif Mekânları ve canlı 2B Deney Dolabı',
  fontPair: 'Plus Jakarta Sans + JetBrains Mono',
  palette: ['#f2f7f4', '#ffffff', '#11332b', '#f95738', '#f4d35e']
});

export function getHomeDesignById() {
  return SIGNATURE_HOME_DESIGN;
}

export function getHomeDesign() {
  return SIGNATURE_HOME_DESIGN;
}
