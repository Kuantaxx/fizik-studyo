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
  const light = lighting === 'night' ? 0 : lighting === 'dusk' ? 0.3 : 1;
  const sky = weather === 'rain' ? 0.35 : weather === 'fog' ? 0.5 : 1;
  const irradiance = hour == null ? 1 : Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12));
  return 4 * irradiance * light * sky * Math.max(0, Math.cos((angle * Math.PI) / 180));
}

export function installGrid(field, api) {
  const state = field.settings;
  const root = field.find('environment');
  root.innerHTML = `<details><summary>Çevre ve enerji</summary>
    <label>Yer çekimi<select id="planet"><option value="9.81">Dünya · 9,81 m/s²</option><option value="1.62">Ay · 1,62 m/s²</option><option value="3.71">Mars · 3,71 m/s²</option></select></label>
    <label>Güneş saati <output id="sunLabel">Otomatik</output><input id="sunHour" type="range" min="6" max="18" step=".25" value="12"></label>
    <button id="autoSun">Yerel saate dön</button>
    <label>Hava<select id="weather"><option value="clear">Açık</option><option value="rain">Yağmur</option><option value="fog">Sis</option><option value="wind">Rüzgâr</option></select></label>
    <label>Rüzgâr yönü<select id="direction"><option value="1">Doğuya</option><option value="-1">Batıya</option></select></label>
    <label>Hava yoğunluğu (kg/m³)<input id="rho" type="range" min=".1" max="2" step=".025" value="1.225"></label>
    <label>Sıcaklık (°C)<input id="temp" type="range" min="-20" max="45" value="20"></label>
    <label>Kuru zemin sürtünmesi<input id="mu" type="range" min=".2" max="1" step=".05" value=".7"></label>
    <label>Panel normali ile Güneş arasındaki açı (°)<input id="solar" type="range" min="0" max="90" value="45"></label>
    <label>Şehir yükü (MW)<input id="demand" type="range" min="1" max="30" value="8"></label>
    <label>Rüzgâr çarpanı<input id="windControl" type="range" min="0" max="5" value="1" step="any"></label>
    <button id="blackout">Şebekeyi kurtar</button>
    <p id="rescue" role="status"></p>
    <button id="drain">Boş batarya ile dene</button>
    <p id="balance"></p>
    <small>Gezegen seçimi yalnızca g değerini değiştirir. Yağmurda model sürtünmesi %40 düşer. Enerji açığında önce 1 MWh batarya, ardından ulaşım ve aydınlatma kısıtlaması devreye girer.</small>
    </details>`;
  let rescueStart = null,
    stable = 0;
  let charge = 0.5,
    power = 1,
    last = -1;
  const el = field.find;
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
    api.gravity(state.gravity);
    field.reset();
    last = -1;
  }
  el('autoSun').onclick = () => {
    state.hour = null;
    el('sunLabel').textContent = 'Otomatik';
    api.light('auto');
  };
  root.oninput = (e) => {
    if (e.target === el('windControl')) api.wind(+e.target.value);
    if (e.target === el('sunHour')) {
      state.hour = +e.target.value;
      el('sunLabel').textContent =
        Math.floor(state.hour) + ':' + String((state.hour % 1) * 60).padStart(2, '0');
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
    el('rescue').textContent =
      'Batarya boş. Yükü 10 MW altına indirmeden üretimi en az 5 saniye boyunca yeterli tut. Panel açısını ve rüzgârı ayarla.';
  };
  el('drain').onclick = () => {
    charge = 0;
  };
  sync(api.current());
  return {
    sync,
    get power() {
      return power;
    },
    step(dt, t, wind, lighting) {
      const windMW = wind.totalMw;
      const solar = solarPower(state.angle, lighting, state.weather, state.hour);
      const mw = windMW + solar;
      const demand = state.demand + (lighting === 'night' ? 3 : 0);
      ({ charge, power } = stepGrid(charge, mw, demand, dt));
      if (rescueStart) {
        stable = state.demand >= 10 && mw >= demand ? stable + dt : 0;
        if (stable >= 5) {
          rescueStart = false;
          field.record('Şebeke kurtarıldı', mw.toFixed(2) + ' MW üretim · ' + demand + ' MW yük');
          el('rescue').textContent = 'Şebeke dengede! Beş saniyelik kesintisiz üretim deftere kaydedildi.';
        }
      }
      if (t - last > 0.25) {
        last = t;
        if (rescueStart)
          el('rescue').textContent =
            'Yük en az 10 MW olmalı. ' +
            (mw < demand
              ? 'Açık ' + (demand - mw).toFixed(2) + ' MW. Paneli ve rüzgârı ayarla.'
              : 'Denge ' + stable.toFixed(1) + ' / 5 s');
        el('balance').textContent =
          `ρ = ${state.density} kg/m³ · ${state.temp} °C · μ = ${state.friction.toFixed(2)} · Rüzgâr ${wind.windMs} m/s · Türbin ${windMW} MW ${wind.windMs >= 22 ? '(koruma duruşu)' : ''} · Güneş ${state.angle}° / ${solar.toFixed(2)} MW · Toplam ${mw.toFixed(2)} MW · Yük ${demand} MW · Batarya %${(charge * 100).toFixed(1)} · Karşılanan %${Math.round(power * 100)}`;
      }
    }
  };
}
