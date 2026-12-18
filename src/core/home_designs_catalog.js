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
  signature: 'İki Kanatlı Ansiklopedi'
});

const SIGNATURE_HOME_DESIGN = Object.freeze({
  id: SIGNATURE_HOME_DESIGN_ID,
  name: 'İki Kanatlı Ansiklopedi',
  shortName: 'İki Kanatlı',
  archetype: 'signature',
  category: 'signature',
  surface: 'light',
  tone: 'light',
  layout: 'signature',
  heroMode: 'signature',
  showBench: false,
  showDiscovery: false,
  tagline: 'Büyük açık atlas kitap, 4 sınıf şeridi ve 3B Fizik Şehri + Bilim Müzesi + Deneyap kanadı',
  fontPair: 'Newsreader + Plus Jakarta Sans + JetBrains Mono',
  palette: ['#f5f1e6', '#ffffff', '#1b2738', '#155e75', '#d97706']
});

export function getHomeDesignById() {
  return SIGNATURE_HOME_DESIGN;
}

export function getHomeDesign() {
  return SIGNATURE_HOME_DESIGN;
}
