// All comparisons use displayed observations, never a second physics calculation.
const valid = value => value != null && !/^(?:|—|-|NaN|undefined|null|[+-]?Infinity)$/.test(String(value).trim());
const reading = value => String(value).replace(/(\d)\.(?=\d)/g, '$1,');
const compact = value => valid(value) && String(value).length <= 36;
const number = new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 6, useGrouping: false});

export function compareReadings(headers, prior, last) {
  if (!headers || !prior || !last || prior.length !== headers.length || last.length !== headers.length) return '';
  const comparable = headers.flatMap((_, i) => valid(prior[i]) && valid(last[i]) ? [i] : []);
  if (!comparable.length) return '';
  const changes = comparable.filter(i => String(prior[i]) !== String(last[i]));
  if (!changes.length) {
    const i = comparable[0];
    return headers[i] + ' iki ölçümde de ' + reading(last[i]) + '. Tek bir ayarı değiştirip yeniden ölç.';
  }
  return changes.slice(0, 2).map(i => headers[i] + ' ' + reading(prior[i]) + ' → ' + reading(last[i])).join(' · ');
}

function controlValue(control, value) {
  if (control.type === 'select')
    return control.options?.find(o => String(o.value) === String(value))?.label;
  return Number.isFinite(value) ? number.format(value) : null;
}

export function adjustmentLabel(control, from, to) {
  const a = controlValue(control, from);
  const b = controlValue(control, to);
  if (!valid(a) || !valid(b) || a === b) return '';
  const value = control.type === 'select' ? b : a + ' → ' + b + (control.unit ? ' ' + control.unit : '');
  return control.label + ' ' + value;
}

// Compare only matching labels with the same unit. A changing clock alone is
// not evidence that a parameter affected the experiment.
function changedReading(before, after, omit) {
  for (const m of after) {
    if (!m.label || m.label === omit || !compact(m.value) || /^(zaman|süre|geçen süre)$/i.test(m.label)) continue;
    const old = before.find(item => item.label === m.label && item.unit === m.unit);
    if (!old || !compact(old.value) || old.value === m.value) continue;
    const unit = m.unit ? ' ' + m.unit : '';
    const from = reading(old.value) + unit;
    const to = reading(m.value) + unit;
    return m.label + ' önce ' + from + ' idi, şimdi ' + to + '.';
  }
  return '';
}

export function changeReaction({control, from, to, before, after}) {
  const title = adjustmentLabel(control, from, to);
  if (!title) return null;
  const result = changedReading(before, after, control.label);
  if (!result) return {speaker:'ekin', title, text:'Sence hangi gösterge değişir? Önce bir tahmin yap.'};
  return {speaker:'fiz', title, text:result, observation:result};
}

export function labReaction(kind, data = {}) {
  const metric = data.metrics?.find(m => m.label && compact(m.value));
  const snapshot = metric ? metric.label + ' ' + reading(metric.value) + (metric.unit ? ' ' + metric.unit : '') : '';
  switch (kind) {
    case 'start':
      return {speaker:'ekin', title:'Deney başladı', text:data.question || 'İlk olarak neyin değişmesini bekliyorsun?'};
    case 'release':
      return {speaker:'ekin', title:'Bıraktığın anda', text:'Hareketi izle. Başlangıç konumu değişseydi ne olurdu?'};
    case 'speed':
      return {speaker:'fiz', title:'Oynatma hızı ' + number.format(data.speed) + '×',
        text:data.speed < 1 ? 'Yavaş çekimde hangi ayrıntıyı fark ettin?' :
          data.speed > 1 ? 'Süreç hızlandırıldı. Deneyde geçen zamanı göstergeden takip et.' :
            'Normal hıza döndün. Deneyin ayarları aynı kaldı.'};
    case 'pause': {
      const observation = (data.before && changedReading(data.before, data.metrics)) || snapshot;
      return {speaker:'fiz', title:'Duraklattığın anda', observation,
        text:observation || 'Şimdi düzeneği yakından inceleyebilirsin.'};
    }
    case 'finish':
      return {speaker:'ekin', title:'Deney tamamlandı', text:'Sonuç tahminine uydu mu? Bir ayarı değiştirip yeniden dene.'};
    case 'reset':
      return {speaker:'ekin', title:'Başa döndük', text:'Bu kez tek bir ayarı değiştir. İlk denemenden farklı ne görüyorsun?'};
    case 'preset':
      return {speaker:'ekin', title:data.label, text:'Bu düzende hangi değerin farklı olmasını beklersin?'};
    case 'record': {
      const pair = compareReadings(data.headers, data.prior, data.last);
      if (pair) {
        const observation = data.before && changedReading(data.before, data.metrics);
        const same = data.last.every((v, i) => v === data.prior[i]);
        return {
          speaker:'fiz', title:'Son iki ölçümün', success:true,
          text: same ? 'İki kayıt da aynı. Tek bir ayarı değiştirip bir daha ölçelim mi?' : observation || pair,
          observation: same ? 'İki kayıt da aynı.' : observation || pair,
          same
        };
      }
      return {speaker:'ekin', title:'Ölçümünü aldım', text:'Bir ayarı değiştirip tekrar ölç. İki sonucu birlikte karşılaştıralım.'};
    }
  }
}
