import { cataloguePrompt, questionByCode } from './student_questions.js';
import { curriculumCodes, curriculumLabel, REVISED_SIM_CODES } from '../sims/meta_helpers.js';

const searchTextBySimulation = new WeakMap();

function normalizeSearch(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu, '').replaceAll('ı', 'i');
}

export function createCatalogueMatcher(query) {
  const words = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  return (sim) => {
    if (!words.length) return true;
    if (!searchTextBySimulation.has(sim)) {
      const formerCodes = [...REVISED_SIM_CODES].filter(([, code]) => code === sim.code).map(([former]) => former);
      const question = questionByCode.get(sim.code);
      const searchFields = [question?.keywords, question?.title, sim.keywords, cataloguePrompt(sim), sim.code, curriculumLabel(sim), ...curriculumCodes(sim), ...formerCodes, sim.title, sim.theme,
        `${sim.grade}. sınıf`, sim.outcome, sim.skill, sim.study ? (sim.projectName || 'Fizik Bilim Şenliği') + ' bilim portfolyom' : '',
        sim.deepening ? 'derinleşme farklılaştırma' : '',
        sim.deepeningRef || '',
        sim.enrichment ? 'zenginleştirme zenginleşme farklılaştırma' : '',
        sim.fenLisesi ? 'fen lisesi yıldızlı' : '',
        sim.enrichmentRef || '',
        sim.support ? 'destekleme pekiştirme rehberli farklılaştırma temel' : '',
        sim.supportRef || ''];
      searchTextBySimulation.set(sim, normalizeSearch(searchFields.join(' ')));
    }
    const searchText = searchTextBySimulation.get(sim);
    return words.every((word) => searchText.includes(word));
  };
}

export function catalogueViewLabel(sim) {
  const views = [];
  if (typeof sim.render2D === 'function' || sim.has2D) views.push('2B');
  if (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function' || sim.has3D) views.push('3B');
  return views.join(' + ');
}

export function catalogueMetadata(sim) {
  return [`${sim.grade}. sınıf`, sim.theme].filter(Boolean).join(' · ');
}
