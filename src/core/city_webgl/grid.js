import { fieldNumber as fmt, t, registerFieldStrings } from './field_i18n.js';

registerFieldStrings({
  'grid.title': ['Çevre ve enerji', 'Environment and energy'],
  'grid.gravity': ['Yer çekimi', 'Gravity'],
  'grid.earth': ['Dünya · 10 m/s² (≈9,81)', 'Earth · 10 m/s² (≈9.81)'],
  'grid.moon': ['Ay · 1,62 m/s²', 'Moon · 1.62 m/s²'],
  'grid.mars': ['Mars · 3,71 m/s²', 'Mars · 3.71 m/s²'],
  'grid.hour': ['Güneş saati ', 'Solar time '],
  'grid.local': ['Yerel saate dön', 'Use local time'],
  'grid.weather': ['Hava', 'Weather'],
  'grid.clear': ['Açık', 'Clear'],
  'grid.rain': ['Yağmur', 'Rain'],
  'grid.fog': ['Sis', 'Fog'],
  'grid.wind': ['Rüzgâr', 'Wind'],
  'grid.direction': ['Rüzgâr yönü', 'Wind direction'],
  'grid.east': ['Doğuya', 'East'],
  'grid.west': ['Batıya', 'West'],
  'grid.density': ['Hava yoğunluğu (kg/m³)', 'Air density (kg/m³)'],
  'grid.temp': ['Sıcaklık (°C)', 'Temperature (°C)'],
  'grid.friction': ['Kuru zemin sürtünmesi', 'Dry surface friction'],
  'grid.angle': ['Panel normali ile Güneş arasındaki açı (°)', 'Angle between panel normal and sunlight (°)'],
  'grid.demand': ['Şehir yükü (MW)', 'City demand (MW)'],
  'grid.scale': ['Rüzgâr çarpanı', 'Wind multiplier'],
  'grid.rescue': ['Şebekeyi kurtar', 'Restore the grid'],
  'grid.drain': ['Boş batarya ile dene', 'Try an empty battery'],
  'grid.note': [
    'Gezegen seçimi yalnızca g değerini değiştirir. Panel açısı Güneş’e göre geliş açısıdır (0° tam dik). Yağmurda model sürtünmesi %40 düşer. Enerji açığında önce 1 MWh batarya, ardından ulaşım ve aydınlatma kısıtlaması devreye girer.',
    'Changing planets affects only g. Panel angle is the incidence angle to sunlight (0° perpendicular). Rain reduces friction by 40%. A 1 MWh battery covers power shortages before transport and lighting are restricted.'
  ],
  'grid.moonWarning': [
    'Bilimsel not: Gerçek Ay’da atmosfer yoktur (ρ ≈ 0); rüzgâr, kanat kaldırması ve havada ses yayılımı gerçekleşmez. Vakum karşılaştırması için hava yoğunluğunu 0 kg/m³ yapabilirsin.',
    'Physics note: The real Moon has no atmosphere (ρ ≈ 0); wind, aerodynamic lift and sound in air cannot occur. Set air density to 0 kg/m³ to model vacuum.'
  ],
  'grid.auto': ['Otomatik', 'Automatic'],
  'grid.instruction': [
    'Batarya boş. Yükü 10 MW altına indirmeden üretimi en az 5 saniye boyunca yeterli tut. Panel açısını ve rüzgârı ayarla.',
    'The battery is empty. Keep demand at or above 10 MW and meet it for 5 seconds. Adjust the panel angle and wind.'
  ],
  'grid.success': [
    'Şebeke dengede! Beş saniye boyunca üretim talebi karşıladı.',
    'The grid is stable! Generation met demand for five seconds.'
  ],
  'grid.restored': ['Şebeke kurtarıldı', 'Grid restored'],
  'grid.log': ['{mw} MW üretim · {demand} MW yük', '{mw} MW generated · {demand} MW demand'],
  'grid.deficit': [
    'Yük en az 10 MW olmalı. Açık {gap} MW. Paneli ve rüzgârı ayarla.',
    'Keep demand at or above 10 MW. Adjust the panel and wind to close the {gap} MW gap.'
  ],
  'grid.stable': [
    'Yük en az 10 MW olmalı. Denge {stable} / 5 s',
    'Keep demand at or above 10 MW. Stable for {stable} / 5 s'
  ],
  'grid.cutout': [' (koruma duruşu)', ' (safety shutdown)'],
  'grid.balance': [
    'ρ = {rho} kg/m³ · {temp} °C · μ = {mu} · Rüzgâr {wind} m/s · Türbin {windMW} MW{cutout} · Güneş {angle}° / {solar} MW · Toplam {mw} MW · Yük {demand} MW · Batarya %{charge} · Karşılanan %{power}',
    'ρ = {rho} kg/m³ · {temp} °C · μ = {mu} · Wind {wind} m/s · Turbines {windMW} MW{cutout} · Solar {angle}° / {solar} MW · Total {mw} MW · Demand {demand} MW · Battery {charge}% · Demand met {power}%'
  ]
});

// Model battery capacity is 1 MWh. dt is simulated seconds.
export function stepGrid(charge, generation, demand, dt) {
  const hours = dt / 3600;
  const available = generation + (hours > 0 ? charge / hours : charge > 0 ? demand : 0);
  return {
    charge: Math.max(0, Math.min(1, charge + (generation - demand) * hours)),
    power: demand > 0 ? Math.min(1, available / demand) : 1
  };
}

// Simplified 2.4 MW turbine with cut-in, nominal cap and high-wind shutdown.
export function turbineKW(v, density = 1.225) {
  return v < 3 || v >= 22 ? 0 : Math.min(2400, 4.6 * (density / 1.225) * v ** 3);
}
export function solarPower(angle, lighting, weather, hour = null) {
  const light = hour != null ? (lighting === 'night' ? 0 : 1) : (lighting === 'night' ? 0 : lighting === 'dusk' ? 0.3 : 1);
  const sky = weather === 'rain' ? 0.35 : weather === 'fog' ? 0.5 : 1;
  const irradiance = hour == null ? 1 : Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12));
  return 4 * irradiance * light * sky * Math.max(0, Math.cos((angle * Math.PI) / 180));
}

export function installGrid(field, api) {
  const state = field.settings;
  const root = field.find('environment');
  root.innerHTML = `<details><summary data-grid="title"></summary>
    <label><span data-grid="gravity"></span><select id="planet"><option value="10" data-grid="earth"></option><option value="1.62" data-grid="moon"></option><option value="3.71" data-grid="mars"></option></select></label>
    <p id="planetWarning" role="status" hidden></p>
    <label><span data-grid="hour"></span><output id="sunLabel"></output><input id="sunHour" type="range" min="6" max="18" step=".25" value="12"></label>
    <button id="autoSun" data-grid="local"></button>
    <label><span data-grid="weather"></span><select id="weather"><option value="clear" data-grid="clear"></option><option value="rain" data-grid="rain"></option><option value="fog" data-grid="fog"></option><option value="wind" data-grid="wind"></option></select></label>
    <label><span data-grid="direction"></span><select id="direction"><option value="1" data-grid="east"></option><option value="-1" data-grid="west"></option></select></label>
    <label><span data-grid="density"></span> <output id="rhoVal" class="grid-val"></output><input id="rho" type="range" min="0" max="2" step=".025" value="1.225"></label>
    <label><span data-grid="temp"></span> <output id="tempVal" class="grid-val"></output><input id="temp" type="range" min="-20" max="45" value="20"></label>
    <label><span data-grid="friction"></span> <output id="muVal" class="grid-val"></output><input id="mu" type="range" min=".2" max="1" step=".05" value=".7"></label>
    <label><span data-grid="angle"></span> <output id="solarVal" class="grid-val"></output><input id="solar" type="range" min="0" max="90" value="45"></label>
    <label><span data-grid="demand"></span> <output id="demandVal" class="grid-val"></output><input id="demand" type="range" min="1" max="30" value="8"></label>
    <label><span data-grid="scale"></span> <output id="windVal" class="grid-val"></output><input id="windControl" type="range" min="0" max="5" value="1" step="any"></label>
    <button id="blackout" data-grid="rescue"></button>
    <p id="rescue" role="status"></p>
    <button id="drain" data-grid="drain"></button>
    <p id="balance"></p>
    <small data-grid="note"></small>
    </details>`;
  let rescueStart = null,
    stable = 0;
  let charge = 0.5,
    power = 1,
    last = -1;
  const el = field.find;
  let telemetry;
  function renderTelemetry() {
    if (!telemetry) return;
    const { wind, windMW, mw, demand, solar } = telemetry;
    if (rescueStart)
      el('rescue').textContent =
        mw < demand
          ? t('grid.deficit', { gap: fmt(demand - mw, 2) })
          : t('grid.stable', { stable: fmt(stable, 1) });
    el('balance').textContent = t('grid.balance', {
      rho: fmt(state.density),
      temp: fmt(state.temp),
      mu: fmt(state.friction, 2),
      wind: fmt(wind),
      windMW: fmt(windMW),
      cutout: wind >= 22 ? t('grid.cutout') : '',
      angle: fmt(state.angle),
      solar: fmt(solar, 2),
      mw: fmt(mw, 2),
      demand: fmt(demand),
      charge: fmt(charge * 100, 1),
      power: Math.round(power * 100)
    });
  }
  function updatePlanetWarning() {
    const warn = el('planetWarning');
    if (!warn) return;
    const show = state.gravity < 2 && state.density > 0;
    warn.hidden = !show;
    warn.textContent = show ? t('grid.moonWarning') : '';
  }
  function updateOutputs() {
    el('rhoVal').textContent = fmt(state.density, 3);
    el('tempVal').textContent = fmt(state.temp, 0) + ' °C';
    el('muVal').textContent = fmt(state.friction, 2);
    el('solarVal').textContent = fmt(state.angle, 0) + '°';
    el('demandVal').textContent = fmt(state.demand, 0) + ' MW';
    el('windVal').textContent = fmt(+el('windControl').value, 2) + '×';
  }
  function refreshLanguage() {
    for (const item of root.querySelectorAll('[data-grid]'))
      item.textContent = t('grid.' + item.dataset.grid);
    if (state.hour == null) el('sunLabel').textContent = t('grid.auto');
    if (rescueStart !== null) el('rescue').textContent = t(rescueStart ? 'grid.instruction' : 'grid.success');
    updateOutputs();
    updatePlanetWarning();
    renderTelemetry();
  }
  function sync(weather) {
    el('weather').value = weather;
    state.gravity = +el('planet').value;
    state.density = +el('rho').value;
    state.temp = +el('temp').value;
    state.friction = +el('mu').value * (weather === 'rain' ? 0.6 : 1);
    state.direction = +el('direction').value;
    state.demand = +el('demand').value;
    state.angle = +el('solar').value;
    state.weather = weather;
    updateOutputs();
    updatePlanetWarning();
    api.gravity(state.gravity);
    field.reset();
    last = -1;
  }
  el('autoSun').onclick = () => {
    state.hour = null;
    el('sunLabel').textContent = t('grid.auto');
    api.light('auto');
  };
  root.oninput = (e) => {
    if (e.target === el('windControl')) {
      el('windVal').textContent = fmt(+e.target.value, 2) + '×';
      api.wind(+e.target.value);
    }
    if (e.target === el('sunHour')) {
      state.hour = +e.target.value;
      el('sunLabel').textContent =
        Math.floor(state.hour) + ':' + String(Math.round((state.hour % 1) * 60)).padStart(2, '0');
      api.light('day');
      return;
    }
    if (e.target === el('weather')) api.weather(e.target.value);
    else sync(el('weather').value);
  };
  el('blackout').onclick = () => {
    charge = 0;
    stable = 0;
    rescueStart = true;
    el('demand').value = 10;
    el('solar').value = 85;
    el('windControl').value = 0.4;
    api.wind(0.4);
    api.light('day');
    api.weather('clear');
    telemetry = null;
    el('rescue').textContent = t('grid.instruction');
  };
  el('drain').onclick = () => {
    charge = 0;
  };
  refreshLanguage();
  sync(api.current());
  return {
    sync,
    refreshLanguage,
    get power() {
      return power;
    },
    step(dt, elapsed, wind, lighting) {
      const windMW = wind.totalMw;
      const solar = solarPower(state.angle, lighting, state.weather, state.hour);
      const mw = windMW + solar;
      const demand = state.demand + (lighting === 'night' ? 3 : 0);
      ({ charge, power } = stepGrid(charge, mw, demand, dt));
      if (rescueStart) {
        stable = state.demand >= 10 && mw >= demand ? stable + dt : 0;
        if (stable >= 5) {
          rescueStart = false;
          field.record(t('grid.restored'), t('grid.log', { mw: fmt(mw, 2), demand: fmt(demand) }));
          el('rescue').textContent = t('grid.success');
        }
      }
      if (elapsed - last > 0.25) {
        last = elapsed;
        telemetry = { wind: wind.windMs, windMW, mw, demand, solar };
        renderTelemetry();
      }
    }
  };
}
