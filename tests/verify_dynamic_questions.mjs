import assert from 'node:assert/strict';
import { ALL_SIMS } from '../src/sims/index.js';
import { generateYksQuestionsForSim } from '../src/core/socratic_missions.js';

function comparisons(sim, attempt = 0) {
  return generateYksQuestionsForSim(sim, {}, attempt).filter(question => question.id.startsWith('dyn_'));
}

const questions = ALL_SIMS.flatMap(sim => comparisons(sim));
const answer = question => question.options[question.correct];
const labels = ['Artar', 'Azalır', 'Aynı kalır'];
const counts = labels.map(label => questions.filter(question => answer(question) === label).length);
const slots = labels.map((_, i) => questions.filter(question => question.correct === i).length);
assert.ok(questions.length >= 240, 'Comparison coverage dropped substantially');
assert.equal(new Set(questions.map(question => question.id)).size, questions.length);
for (const count of [...counts, ...slots]) {
  assert.ok(count / questions.length >= 0.2 && count / questions.length <= 0.45,
    'Both physical outcomes and answer positions should be represented without a dominant answer');
}

for (const question of questions) {
  assert.deepEqual(new Set(question.options), new Set(labels));
  assert.doesNotMatch(question.question, /Sabit Tutulanlar|NaN|Infinity|undefined/);
  const pair = question.explain.match(/sırasıyla ([\d,e+.-]+).*? ve ([\d,e+-]+(?:\.\d+)?)/);
  assert.ok(pair, question.explain);
  const [first, second] = pair.slice(1).map(number => Number(number.replace(',', '.')));
  assert.ok(Number.isFinite(first) && Number.isFinite(second), question.explain);
  const expected = second > first ? 'Artar' : second < first ? 'Azalır' : 'Aynı kalır';
  assert.equal(answer(question), expected, question.id);
}

const byId = new Map(questions.map(question => [question.id, question]));
const mass = byId.get('dyn_FİZ.9.1.1-yontem_mass');
assert.match(mass.question, /Ölçülen Periyot/);
assert.equal(answer(mass), 'Aynı kalır');
const field = byId.get('dyn_FİZ.11.2.3_E0');
assert.match(field.question, /İç Alan/);
assert.equal(answer(field), 'Aynı kalır');
assert.match(byId.get('dyn_FİZ.12.3.6_lambda').question, /Frekans/);

const example = {
  code: 'comparison-test',
  title: 'Örnek',
  controls: [{ id: 'x', label: 'Girdi', min: 0, max: 8, step: 2, default: 4 }],
  measure({ x }) {
    return { metrics: [
      { label: 'Girdinin başka adı', value: x },
      { label: 'Birleşik gösterge', value: `${x} kg · 10°` },
      { label: 'Sabit gösterge', value: 5 },
      { label: 'Kare', value: x ** 2 }
    ] };
  }
};
const first = comparisons(example)[0];
const retry = comparisons(example, 1)[0];
assert.match(first.question, /“Kare”/);
assert.notEqual(first.question, retry.question);
assert.notEqual(answer(first), answer(retry));
assert.deepEqual(comparisons(example)[0], first);
console.log(`${questions.length} dynamic questions. Outcomes: ${counts.join('/')}. Answer positions: ${slots.join('/')}.`);
