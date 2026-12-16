import { GUIDE_MOTION } from './recorded_lessons.js';
import { EKIN_GRADE_TIPS } from './ekin_tips.js';

// The overlays use the native coordinates of the transparent character portraits.
// Keep the unmodified smiles visible whenever the guide is at rest.
export const EKIN_MOUTH = `
  <svg class="guide-mouth" viewBox="0 0 512 1024" aria-hidden="true">
    <defs>
      <radialGradient id="guideCheek">
        <stop stop-color="white" offset=".69"/><stop stop-color="white" stop-opacity="0" offset="1"/>
      </radialGradient>
      <mask id="guideFeather">
        <ellipse cy="7" rx="37" ry="17" fill="url(#guideCheek)"/>
      </mask>
      <linearGradient id="guideSkin">
        <stop stop-color="#894931"/><stop offset=".54" stop-color="#e6a079"/>
        <stop offset=".8" stop-color="#f4b487"/><stop offset="1" stop-color="#c4835d"/>
      </linearGradient>
      <linearGradient id="guideSmile" x2="0" y2="1">
        <stop stop-color="#3b1616"/><stop offset="1" stop-color="#8f3732"/>
      </linearGradient>
      <linearGradient id="guideEnamel">
        <stop stop-color="#a87159"/><stop offset=".24" stop-color="#fff4e3"/>
        <stop offset=".76" stop-color="#fff9ed"/><stop offset="1" stop-color="#ad725a"/>
      </linearGradient>
    </defs>
    <g transform="translate(197 198) rotate(-7)">
      <rect x="-37" y="-10" width="74" height="34" fill="url(#guideSkin)" mask="url(#guideFeather)"/>
      <g class="guide-lips" style="filter:blur(.65px)">
        <clipPath id="guideOralClip"><path id="guideOralShape" class="guide-opening"/></clipPath>
        <path class="guide-lower" fill="none" stroke="#b55542" stroke-width="3" opacity=".72"/>
        <use href="#guideOralShape" fill="url(#guideSmile)" stroke="#723625" stroke-width="2.3"/>
        <g clip-path="url(#guideOralClip)">
          <ellipse class="guide-tongue" rx="11" ry="6" fill="#ce7269"/>
          <rect class="guide-bottom-teeth" x="-16" width="32" height="6" fill="#dfbfa4"/>
          <path class="guide-teeth" fill="url(#guideEnamel)"/>
        </g>
      </g>
    </g>
  </svg>`;

export const FIZ_EYES = `
  <svg class="guide-eyes" viewBox="0 0 512 660" aria-hidden="true">
    <defs>
      <radialGradient id="guideVisor">
        <stop stop-color="#0c222b" offset=".73"/><stop stop-color="#0c222b" stop-opacity="0" offset="1"/>
      </radialGradient>
    </defs>
    <ellipse cx="191" cy="283" rx="42" ry="33" fill="url(#guideVisor)"/>
    <ellipse cx="302" cy="271" rx="34" ry="32" fill="url(#guideVisor)"/>
    <g class="guide-leds" fill="#bcffff" stroke="#52faff" stroke-width="3">
      <path d="M163 296 C165 257 214 256 219 291 Q219 297 213 294 Q191 281 170 300 Q163 303 163 296Z"/>
      <path d="M280 282 C281 250 316 245 324 279 Q325 285 319 281 Q302 270 286 286 Q280 290 280 282Z"/>
    </g>
  </svg>`;

// Half-width, opening, rounding, upper teeth, tongue lift, lower teeth.
// Measurements use the portrait's own 512 x 1024 coordinate system.
const REST = [22, 0, 0, 0, 0, 0];
const PRESSED = [20, 0, .08, 0, 0, 0];
const SHAPES = {
  _: REST,
  a: [22, 16, .18, 4, 0, 0],
  e: [24, 11, .06, 4, 0, 0],
  ı: [18, 6, .14, 2, 0, 0],
  i: [25, 6, 0, 3, 0, 1],
  o: [14, 13, .94, .5, 0, 0],
  ö: [16, 10, .83, 1.5, 0, 0],
  u: [10, 7, 1, 0, 0, 0],
  ü: [12, 6, .94, .8, 0, 0],
};
for (const [letters, shape] of [
  ['mbp', PRESSED],
  ['fv', [20, 4, .07, 4, 0, 0]],
  ['sz', [23, 5, .08, 2.5, 0, 1.5]],
  ['şçcj', [15, 6, .65, 3, 0, 1]],
  ['tdn', [20, 5, .1, 2.5, .65, 0]],
  ['lr', [20, 8, .12, 2.5, 1, 0]],
  ['kghy', [20, 8, .1, 2, 0, 0]]
]) {
  for (const letter of letters) SHAPES[letter] = shape;
}

const blend = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

// Samples are aligned to the final MP3 on a 20 ms grid. Adjacent cues may
// occupy consecutive frames, so allow the lips time to reach both targets.
export function lipTrack(cues) {
  const points = [{ time: 0, shape: REST }];
  for (let i = 0; i < cues.length; i++) {
    const letter = cues[i];
    if (letter === '.') continue;
    const prev = points.at(-1);
    // A soft ğ sustains the preceding vowel without a new mouth closure.
    const shape = letter === 'ğ' ? prev.shape : SHAPES[letter];
    const time = i * 20;
    if (prev.time > time - 40 && points.length > 1) {
      prev.time = Math.max(points.at(-2).time + 35, time - 30);
    }
    points.push({ time: Math.max(time, prev.time + 35), letter, shape });
  }
  // Consonants formed towards the back of the mouth inherit lip rounding
  // from the adjoining sounds, especially the vowel about to be spoken.
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i];
    if ('kghyrlntd'.includes(point.letter)) {
      const neighbors = blend(points[i - 1].shape, points[i + 1].shape, .65);
      const weight = 'kghy'.includes(point.letter) ? .58 : .25;
      point.shape = blend(point.shape, neighbors, weight);
    }
  }
  points.push({ time: Math.max(points.at(-1).time + 40, cues.length * 20), shape: REST });
  return points;
}

export function lipPose(points, ms) {
  // Start forming a sound just before its acoustic peak. Limit interpolation
  // across pauses and sustain the seal of m/b/p until the release.
  const time = ms + 15;
  const right = points.findIndex(p => p.time > time);
  if (right < 0) return REST;
  const a = points[right - 1], b = points[right];
  const span = b.time - a.time;
  const duration = Math.min(92, span);
  const start = a.time + (span - duration) * (b.shape === REST ? 0 : a.shape === REST ? 1 : .5);
  let t = Math.min(1, Math.max(0, (time - start) / duration));
  if (a.shape === PRESSED) t = Math.max(0, (t - .22) / .78);
  if (b.shape === PRESSED) t = Math.min(1, t / .78);
  return blend(a.shape, b.shape, t * t * (3 - 2 * t));
}

function mouthRenderer(lips) {
  const opening = lips.querySelector('.guide-opening');
  const lower = lips.querySelector('.guide-lower');
  const teeth = lips.querySelector('.guide-teeth');
  const bottomTeeth = lips.querySelector('.guide-bottom-teeth');
  const tongue = lips.querySelector('.guide-tongue');
  return ([width, gap, round, tooth, lift, bottom]) => {
    const top = 7 - gap * .39 - tooth * .36;
    const base = top + gap;
    const corner = top - 3.6 * (1 - round) + gap * round * .47;
    const side = width * (.48 + .07 * round);
    const outer = width * (.75 + .25 * round);
    const curve = y => corner + (y - corner) * (.78 - .23 * round);
    const edge = y => `M${-width} ${corner} C${-outer} ${curve(y)} ${-side} ${y} 0 ${y}
      C${side} ${y} ${outer} ${curve(y)} ${width} ${corner}`;
    opening.setAttribute('d', edge(top) + ` C${outer} ${curve(base)} ${side} ${base} 0 ${base}
      C${-side} ${base} ${-outer} ${curve(base)} ${-width} ${corner}Z`);
    lower.setAttribute('d', edge(base + 1.6 + round));
    teeth.setAttribute('d', `M-20 -5 H20 V${top - 2} Q0 ${top + tooth * 2 + 2} -20 ${top - 2}Z`);
    teeth.style.opacity = Math.min(1, tooth);
    bottomTeeth.setAttribute('y', base - bottom);
    tongue.setAttribute('cy', base + 2 + round * 3 - lift * gap * .56);
  };
}

// Use the media clock for every frame, including after a pause, seek or tab switch.
export function followGuide(home, audio, key) {
  const motion = GUIDE_MOTION[key];
  if (!motion || !audio?.src.split('?')[0].endsWith('/ekin/' + key + '.mp3')) return;
  const stage = home.querySelector('.campus-ekin-stage');
  const points = lipTrack(motion.cues || '');
  const drawMouth = mouthRenderer(stage.querySelector('.guide-lips'));
  const eyes = stage.querySelector('.guide-leds');
  const lines = home.querySelectorAll('#efHeroMessage [data-turn]');
  const dialogue = EKIN_GRADE_TIPS[key].dialogue;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { step, starts, levels } = motion;
  const read = index => parseInt(levels[index] || '0', 16) / 15;
  let frame, turn = -1;
  function render() {
    const ms = audio.currentTime * 1000;
    const next = starts.findLastIndex(start => start <= ms);
    if (next !== turn) {
      lines[turn]?.classList.remove('is-speaking');
      turn = next;
      lines[turn]?.classList.add('is-speaking');
      stage.dataset.speaker = dialogue?.[turn]?.speaker ?? 'Ekin';
    }
    if (!reduced.matches) {
      if (stage.dataset.speaker === 'FİZ') {
        const pos = Math.max(0, ms / step - 0.5);
        const i = Math.floor(pos);
        const level = read(i) + (read(i + 1) - read(i)) * (pos - i);
        // Smooth the light over several samples so it blinks with phrases.
        const glow = Math.min(1, (read(i - 2) + read(i - 1) + 2 * level + read(i + 1) + read(i + 2)) / 4);
        eyes.style.opacity = 0.32 + 0.68 * glow;
        eyes.style.transform = `scaleY(${0.13 + glow})`;
      } else {
        drawMouth(lipPose(points, ms));
      }
    }
    frame = requestAnimationFrame(render);
  }
  render();
  return () => {
    cancelAnimationFrame(frame);
    delete stage.dataset.speaker;
    lines[turn]?.classList.remove('is-speaking');
  };
}
