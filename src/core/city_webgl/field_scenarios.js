import { stations } from './stations.js';
import { fieldNumber as fmt, t, registerFieldStrings } from './field_i18n.js';

registerFieldStrings({
  'field.scenario': ['Senaryolar', 'Scenarios'],
  'field.begin': ['Başlat', 'Start'],
  'field.rain': ['Yağmurda fren', 'Braking in rain'],
  'field.energy': ['Şebekeyi kurtar', 'Restore the grid'],
  'field.cargo': ['Liman yükü ve iş', 'Work and harbour cargo'],
  'field.impact': ['Çarpışmada momentum', 'Momentum in a collision'],
  'field.road': ['Yolda fren ölçümü', 'Road braking test'],
  'field.dryRun': [
    'Kuru zeminde bir sürat seç, fren mesafesini tahmin et ve deneyi çalıştır.',
    'Choose a speed, predict the dry braking distance and run the experiment.'
  ],
  'field.wetRun': [
    'Şimdi aynı süratte ıslak zemin için tahmin yap. Yalnızca zemin sürtünmesi değişti.',
    'Predict again at the same speed on a wet surface. Only road friction has changed.'
  ],
  'field.wetButton': ['Yağmurda tekrarla', 'Repeat in rain'],
  'field.rainDone': [
    'Kuru {dry} m · Islak {wet} m. Yağmurda durmak için {extra} m ek yol gerekiyor.',
    'Dry {dry} m · Wet {wet} m. Stopping in the rain takes {extra} m more.'
  ],
  'field.needSame': [
    'Karşılaştırma için ilk sürate, gezegene ve zemin ayarına dön veya senaryoyu yeniden başlat.',
    'Restore the original speed, planet and road settings or restart the scenario.'
  ],
  'field.driveHint': [
    '2 m/s üzerinde frene bas ve durana kadar basılı tut. Ölçümü defterde laboratuvara aktarabilirsin.',
    'Brake above 2 m/s and hold until stopped. Open the result in the lab from the journal.'
  ],
  'field.cargoHint': [
    'Sandık düğmesiyle 10 kg yükü kaldır. Düşey iş ile sabit yükseklikte taşımayı karşılaştır.',
    'Lift 10 kg with the crate button. Compare vertical work with carrying at constant height.'
  ],
  'field.impactHint': [
    'Araç temasında doğrusal momentum ve kinetik enerji değişimini deftere kaydet. Model kütlesi 1.200 kg.',
    'Compare changes in linear momentum and translational kinetic energy on contact. Model mass is 1,200 kg.'
  ],
  'field.roadLab': ['Son fren ölçümünü laboratuvarda aç', 'Open latest brake reading in lab'],
  'field.impactLog': ['Araç teması · 1.200 kg', 'Vehicle contact · 1,200 kg'],
  'field.roadLog': ['Fren ölçümü', 'Braking measurement'],
  'field.direct': ['Serbest deney', 'Open experiment']
});

// A road trial uses its measured speed without snapping to the field slider.
export function installScenarios(field, api) {
  const find = field.find;
  let dry = null,
    wet = false,
    started = false;
  const choose = (id) => field.select(stations.findIndex((s) => s.id === id));
  const setWeather = (weather) => {
    find('weather').value = weather;
    find('weather').dispatchEvent(new Event('input', { bubbles: true }));
  };
  function refresh() {
    const id = find('scenario').value;
    find('startScenario').hidden = id === 'direct';
    find('rainRepeat').hidden = !(id === 'rain' && dry && !wet);
    find('scenarioHint').textContent =
      id === 'rain'
        ? t(wet ? 'field.wetRun' : 'field.dryRun')
        : ['drive', 'impact', 'cargo'].includes(id)
          ? t('field.' + id + 'Hint')
          : '';
  }
  function clear() {
    dry = null;
    wet = false;
    started = false;
    find('scenario').value = 'direct';
    refresh();
  }
  find('scenario').onchange = () => {
    dry = null;
    wet = false;
    started = false;
    refresh();
  };
  find('startScenario').onclick = () => {
    const id = find('scenario').value;
    dry = null;
    wet = false;
    if (id === 'rain') {
      choose('race');
      setWeather('clear');
    } else if (id === 'energy') {
      choose('grid');
      field.page('environment');
      find('blackout').click();
      find('windControl').focus();
    } else if (id === 'cargo') {
      choose('port');
      find('walk').click();
    } else if (id === 'drive' || id === 'impact') {
      choose('race');
      find('drive').click();
    }
    started = true;
    find('scenario').value = id;
    refresh();
  };
  find('rainRepeat').onclick = () => {
    if (!dry) return;
    find('variable').value = dry.x;
    wet = true;
    setWeather('rain');
    refresh();
    find('guess').focus();
  };
  function observe(s, trial) {
    if (!started || s.id !== 'race' || find('scenario').value !== 'rain') return;
    if (!wet && field.settings.weather === 'clear') {
      dry = trial;
      refresh();
      find('rainRepeat').hidden = false;
      return;
    }
    if (
      !dry ||
      !wet ||
      field.settings.weather !== 'rain' ||
      trial.gravity !== dry.gravity ||
      trial.x !== dry.x ||
      Math.abs(dry.friction * 0.6 - trial.friction) > 1e-8
    ) {
      find('result').textContent += ' ' + t('field.needSame');
      return;
    }
    const value = t('field.rainDone', { dry: fmt(dry.y), wet: fmt(trial.y), extra: fmt(trial.y - dry.y) });
    field.record(t('field.rain'), value, {
      scenario: 'rain',
      speed: trial.x,
      dry: dry.y,
      wet: trial.y,
      simCode: s.simCode
    });
    find('result').textContent += ' ' + value;
    clear();
  }
  find('roadLab').onclick = () => {
    const last = field.lastBrake();
    if (!last) return;
    const race = stations.find((s) => s.id === 'race');
    choose('race');
    // Preview the closest field setting on return. Transfer the unrounded data.
    find('variable').value = last.speed;
    find('variable').dispatchEvent(new Event('input', { bubbles: true }));
    api.fullLab(
      race,
      last.speed,
      { ...field.settings, gravity: last.gravity, friction: last.friction, weather: last.weather },
      last.distance
    );
  };
  refresh();
  return { clear, refresh, observe };
}
