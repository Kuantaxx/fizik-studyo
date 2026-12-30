import { adjustmentLabel } from './reactions.js';

// Compare the precision shown to the student. Never infer values from
// formatted fractions, vectors, ranges or scientific notation with units.
const numberPattern = /^[+−-]?\d+(?:[.,]\d+)?$/;
function numeric(value) {
  const text = String(value).trim();
  if (!numberPattern.test(text)) return null;
  const n = Number(text.replace(',', '.').replace('−', '-'));
  return Number.isFinite(n) && Math.abs(n) < Number.MAX_SAFE_INTEGER ? n : null;
}

const preferred = {
  'FİZ.9.1.1': 'Titreşim Sıklığı',
  'FİZ.9.2.7': 'Gözlenen Nitelik',
  'FİZ.10.3.4': 'Ana Akım',
  'FİZ.10.4.1': 'Sarkaç periyodu',
  'FİZ.12.4.2': 'Fotoakım I',
};

function comparable(m, metrics) {
  return m.label && !/^(?:zaman|süre|geçen süre|geçen zaman)$/iu.test(m.label)
    && m.value != null && !/^(?:|—|-|NaN|null|undefined|[+-]?Infinity)$/i.test(String(m.value).trim())
    && String(m.value).length <= 40
    && metrics.filter(other => other.label === m.label && other.unit === m.unit).length === 1;
}

export function predictionTargets(code, metrics) {
  if (code === 'FİZ.10.4.4-ortam' && metrics.some(m => m.value === '—' && m.label.endsWith('Varış süresi'))) {
    return [{arrival:true, label:'Varış sırası', value:'A ve B'}];
  }
  const rank = m => m.label === preferred[code] ? 0 : numeric(m.value) !== null ? 1 : 2;
  return metrics.filter(m => comparable(m, metrics)).sort((a, b) => rank(a) - rank(b));
}

export function predictionOptions(metric) {
  if (metric.arrival) return ['Önce A', 'Önce B', 'Aynı anda', 'İkisi de ulaşmaz'];
  return numeric(metric.value) === null ? ['Değişir', 'Aynı kalır'] : ['Artar', 'Azalır', 'Aynı kalır'];
}

// Remember the starting controls, not the positions sampled while dragging.
// Only student edits count. A control can also move during playback.
export function trialSnapshot(controls, state) {
  return {
    initial: new Map(controls.map(control => [control.id, {control, value:state[control.id]}])),
    edits: new Set(), touched: new Set(), time: state.t, lastCue: ''
  };
}

function sameSetting(current, start) {
  return String(current) === String(start) ||
    (typeof current === 'number' && typeof start === 'number' &&
     Math.abs(current - start) <= Number.EPSILON * Math.max(1, Math.abs(current)) * 8);
}

export function trackEdits(trial, ids, state) {
  for (const id of ids) {
    const start = trial.initial.get(id);
    if (!start) continue;
    const current = state[id];
    if (sameSetting(current, start.value)) {
      trial.edits.delete(id);
    } else {
      trial.edits.add(id);
      trial.touched.add(id);
    }
  }
}

export function predictionIntro({metric, guess}) {
  const prompt = {
    'Artar': 'Hangi ayarı değiştirerek artışı sınarsın? Ardından ölçümü kaydet.',
    'Azalır': 'Nasıl bir düşüş bekliyorsun? Bir ayarı değiştirip ölçümü kaydet.',
    'Aynı kalır': 'Hangi ayar değişse de bu değer aynı kalır? Deneyip ölçümü kaydet.',
    'Değişir': 'Neyin farklı görünmesini bekliyorsun? Deneyip ölçümü kaydet.'
  };
  return {
    speaker:'ekin', gesture:'nod', title:'“' + guess + '” dedin',
    observation:metric.label + ' · ' + displayReading(metric),
    text:metric.arrival ? 'İki darbeyi de izle. Deney bitince süreleri kaydet.' : prompt[guess]
  };
}

// Give a single nudge when the strategy changes. Never reveal the new
// measurement before the student records it.
export function predictionCue(trial, kind, state) {
  const {metric, guess, edits, touched, initial} = trial;
  const [id] = edits;
  let cue, key = kind;
  if (kind === 'finish' || kind === 'pause') {
    cue = {
      speaker:'ekin', gesture:'lean', title:kind === 'finish' ? 'Deneme bitti' : 'Burada durdun',
      observation:'Tahminin · ' + guess,
      text:metric.arrival && kind === 'pause' ? 'İki alıcıya da baktın mı? Süreleri görene kadar devam et.' :
        'Tahminini sınamaya hazır mısın? “Ölçümü kaydet” ile karşılaştıralım.'
    };
  } else if (kind === 'change' || kind === 'preset') {
    if (metric.arrival && edits.size) {
      key = 'setup';
      cue = {speaker:'ekin', gesture:'lean', title:'Düzenek değişti',
        text:'İlk düzen için “' + guess + '” dedin. Ayarları geri alabilir ya da yeni bir tahmin yapabilirsin.'};
    } else if (edits.size > 1) {
      key = 'multiple';
      cue = {speaker:'fiz', gesture:'inspect', title:edits.size + ' ayar değişti',
        observation:[...edits].slice(0,2).map(k => initial.get(k).control.label).join(' · '),
        text:'Hangisinin etkisini merak ediyorsun? Diğer ayarları başlangıca döndürmeyi dene.'};
    } else if (edits.size) {
      const {control, value} = initial.get(id);
      key = 'single:' + id;
      cue = {speaker:'fiz', gesture:'inspect',
        title:adjustmentLabel(control, value, state[id]) || control.label,
        observation:metric.label + ' · İlk değer ' + displayReading(metric),
        text:touched.size > 1 ? 'Şimdi tek bir ayar farklı. Ölçümü kaydedip önceki değerle karşılaştıralım mı?' :
          '“' + guess + '” demiştin. Hâlâ öyle mi düşünüyorsun? Ölçümü kaydet.'};
    } else if (touched.size) {
      key = 'return';
      cue = {speaker:'ekin', gesture:'nod', title:'Ayarları geri aldın',
        text:metric.arrival ? 'İlk düzen geri geldi. Sence yine aynı darbe mi önce ulaşacak?' :
          'Ayarlar başlangıçtaki gibi. Peki gösterge de ilk değerine döndü mü?'};
    }
  }
  if (!cue) return null;
  // Keep the panel current even when the same slider is edited repeatedly.
  cue.quiet = trial.lastCue === key;
  trial.lastCue = key;
  return cue;
}

// Nothing to compare with at t=0 in the two-medium experiment. Wait
// for the experiment's own arrival readings, including a vacuum lane.
function compareArrivals({guess, edits, schema}, data) {
  const lanes = ['A', 'B'].map(id => data.metrics.find(m => m.label === id + ' · Varış süresi'));
  if (schema !== data.schema || edits.size || lanes.some(m => !m)) {
    return {speaker:'ekin', title:'Düzenek değişti', text:'Yeni ortamlar için varış sırasını tekrar tahmin eder misin?'};
  }
  if (lanes.some(m => m.value === '—')) {
    return {speaker:'ekin', title:'Tahminin duruyor', pending:true,
      text:'Deneyi sonuna kadar çalıştırıp ölçümü yeniden kaydet. İki alıcıyı da izleyelim.'};
  }
  const [a, b] = lanes.map(m => m.value === 'Yayılmaz' ? Infinity : numeric(m.value));
  if (a === null || b === null || (Number.isFinite(a) && Number.isFinite(b) && lanes[0].unit !== lanes[1].unit)) {
    return {speaker:'ekin', title:'Süreleri kontrol et', text:'İki ortamda da aynı tür sinyali izleyelim.'};
  }
  const outcome = a < b ? 'Önce A' : b < a ? 'Önce B' : a === Infinity ? 'İkisi de ulaşmaz' : 'Aynı anda';
  return {
    speaker:'fiz', success:guess === outcome, title:outcome,
    observation:'A · ' + displayReading(lanes[0]) + '   B · ' + displayReading(lanes[1]),
    gesture:guess === outcome ? 'lift' : 'inspect',
    text:guess === outcome ? 'Sıralamayı tutturdun. Sinyal türü değişse yine aynı sonucu bekler misin?' :
      '“' + guess + '” demiştin. İki yol eşitken bu sonucu nasıl açıklarsın?'
  };
}

export function displayReading(metric) {
  const value = numeric(metric.value) === null ? metric.value : String(metric.value).replace('.', ',');
  return value + (metric.unit ? ' ' + metric.unit : '');
}

// Only refer back to the first reading if the same control was restored
// and the very same indicator is still present in the same experiment.
export function revisitReading({id, start, metric, schema}, edit, currentSchema) {
  if (id !== edit.control.id || schema !== currentSchema ||
      !sameSetting(start, edit.to) || edit.from === edit.to) return null;
  const next = edit.after.find(m => m.label === metric.label && m.unit === metric.unit);
  if (!next || !comparable(next, edit.after)) return null;
  const a = numeric(metric.value);
  const b = numeric(next.value);
  if ((a === null) !== (b === null)) return null;
  const same = a === null ? metric.value === next.value : a === b;
  return {
    speaker:'ekin', gesture:same ? 'nod' : 'lean', title:'İlk ayara geri döndün',
    observation:metric.label + ' · İlk ' + displayReading(metric) + ' · Şimdi ' + displayReading(next),
    text:same ? 'İlk değeri yeniden gördük. Aynı sonucu başka bir ayarla elde edebilir misin?' :
      'Ayar aynı ama okuma farklı. İlk denemeden bu yana başka ne değişti?'
  };
}

export function comparePrediction(prediction, data, followUp) {
  const {metric, guess} = prediction;
  if (metric.arrival) return compareArrivals(prediction, data);
  const {schema, metrics} = data;
  const next = metrics.find(m => m.label === metric.label && m.unit === metric.unit);
  const before = numeric(metric.value);
  const after = next ? numeric(next.value) : null;
  if (schema !== prediction.schema || !next || !comparable(next, metrics) || (before === null) !== (after === null)) {
    return {
      speaker: 'ekin', title: 'Yeni bir ölçüm seçelim',
      observation: metric.label + ' için “' + guess + '” demiştin.',
      text: 'Bu iki okumayı aynı koşullarda karşılaştıramıyorum. Hangi göstergeyi izleyelim?'
    };
  }
  const outcome = before === null ? (next.value === metric.value ? 'Aynı kalır' : 'Değişir')
    : after > before ? 'Artar' : after < before ? 'Azalır' : 'Aynı kalır';
  const matched = guess === outcome;
  const observation = metric.label + ' · ' + displayReading(metric) + ' → ' + displayReading(next);
  const {edits, touched} = prediction;
  const unchanged = outcome === 'Aynı kalır';
  const returned = touched?.size && !edits.size;
  // Re-saving the same instant does not test a prediction.
  if (unchanged && !edits?.size && touched && !prediction.advanced) {
    return {
      speaker:'ekin', pending:true, gesture:'lean', observation,
      title:returned ? 'İlk değere döndün' : 'Tahminin duruyor',
      text:returned ? 'Ara değeri de merak ediyorum. Ayarı geri almadan önce ölçmeyi dener misin?' :
        '“' + guess + '” demiştin. Bir ayarı değiştir ya da deneyi ilerlet, sonra tekrar ölç.'
    };
  }
  let question;
  const title = matched ? 'Tahmininle uyumlu' : 'Beklediğinden farklı';
  if (edits?.size > 1) {
    question = 'Birden çok ayar değişti. Hangisini tek başına sınamak istersin?';
  } else if (returned && !unchanged) {
    question = 'Ayarları geri aldın. Gösterge neden ilk değerinden farklı olabilir?';
  } else if (unchanged) {
    question = matched ? 'Hangi değişiklik bu sonucu bozabilir?' :
      'Göstergede fark yok. Bu kez neyi farklı denersin?';
  } else if (!matched) {
    question = outcome === 'Artar' ? 'Değer yükseldi. Sence hangi etkiyi gözden kaçırmış olabiliriz?' :
      outcome === 'Azalır' ? 'Değer düştü. İlk ayara dönersen ne görmeyi beklersin?' :
        'Gözlemin değişti. Bunu hangi koşulla ilişkilendirirsin?';
  } else if (followUp) {
    question = followUp;
  } else {
    question = 'Bu sonucu yeniden görmek için hangi koşulları korursun?';
  }
  return {
    speaker:'fiz', success:matched, gesture:matched ? 'lift' : 'inspect',
    title, observation, text:'“' + guess + '” demiştin. ' + question
  };
}
