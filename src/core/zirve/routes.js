import { guides } from './guides.js';

// Preserve the installation directory even when history points to a nested lesson.
const lessonSuffix = /\/(?:9|10|11|12)-sinif\/.*$/;

export function siteRoot(current) {
  const url = new URL(current);
  url.pathname = url.pathname.replace(lessonSuffix, '/');
  return new URL('.', url);
}

export function lessonRoute(url) {
  const path = url.hash.startsWith('#/') ? url.hash.slice(1) : url.pathname.match(lessonSuffix)?.[0];
  return (path || '').replace(/\/$/, '');
}

export function lessonUrl(current, path) {
  return new URL(path.slice(1), siteRoot(current));
}

function slug(title) {
  return title.toLocaleLowerCase('tr').normalize('NFD')
    .replace(/\p{Mark}/gu, '').replaceAll('ı', 'i')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function coverPath(sim) {
  return '/' + sim.grade + '-sinif/' + slug(sim.theme);
}

export function unitPath(sim) {
  return coverPath(sim) + '/deneyler';
}

export function experimentPath(sim) {
  return coverPath(sim) + '/deney/' + slug(guides[sim.code]?.title || sim.title);
}

export function linkedExperiment(path, registry) {
  if (!path.includes('/deney/')) return null;
  const sim = registry.find((item) => experimentPath(item) === path);
  if (!sim) return null;
  const screen = guides[sim.code]?.screen;
  return { code: sim.code, viewMode: '2d', overrides: screen ? { screen } : {}, poe: false };
}

export function galleryUrl(current, scene, unit) {
  const url = new URL(current);
  for (const key of ['s', 'unite', 'sinif']) url.searchParams.delete(key);
  if (url.searchParams.get('gorunum') === 'kapaklar') url.searchParams.delete('gorunum');
  url.hash = '';
  url.pathname = lessonUrl(current, unit ? unitPath(scene) : scene ? coverPath(scene) : '/').pathname;
  return url;
}

export function galleryRoute(url, scenes) {
  const query = url.searchParams;
  const path = lessonRoute(url);
  const index = scenes.findIndex((scene) => coverPath(scene) === path || unitPath(scene) === path);
  if (index >= 0) return { index, unit: path.endsWith('/deneyler') };

  // Old shared links named the illustration, e.g. ?s=wheel or ?unite=wheel.
  const art = query.get('unite') || query.get('s');
  const legacy = scenes.findIndex((scene) => scene.art === art);
  if (legacy >= 0) return { index: legacy, unit: query.has('unite'), migrate: true };
  const grade = scenes.findIndex((scene) => scene.grade === Number(query.get('sinif')));
  return { index: Math.max(0, grade), unit: false, migrate: grade >= 0 && !query.has('gorunum') };
}
