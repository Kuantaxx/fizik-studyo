// Model battery capacity is 1 MWh. dt is simulated seconds.
export function stepGrid(charge, generation, demand, dt) {
  const hours = dt / 3600;
  const available = generation + (hours > 0 ? charge / hours : charge > 0 ? demand : 0);
  return {
    charge: Math.max(0, Math.min(1, charge + (generation - demand) * hours)),
    power: demand > 0 ? Math.min(1, available / demand) : 1
  };
}

export function solarPower(angle, lighting, weather) {
  const light = lighting === 'night' ? 0 : lighting === 'dusk' ? 0.3 : 1;
  const sky = weather === 'rain' ? 0.35 : weather === 'fog' ? 0.5 : 1;
  return 4 * light * sky * Math.max(0, Math.cos((angle * Math.PI) / 180));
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
    <button id="drain">Boş batarya ile dene</button>
    <p id="balance"></p>
    <small>Gezegen seçimi yalnızca g değerini değiştirir. Yağmurda model sürtünmesi %40 düşer. Enerji açığında önce 1 MWh batarya, ardından ulaşım ve aydınlatma kısıtlaması devreye girer.</small>
    </details>`;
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
  el('autoSun').onclick=()=>{
    state.hour=null;
    el('sunLabel').textContent='Otomatik';
    api.light('auto');
  };
  root.oninput = (e) => {
    if(e.target===el('sunHour')){
      state.hour=+e.target.value;
      el('sunLabel').textContent=Math.floor(state.hour)+':'+String(state.hour%1*60).padStart(2,'0');
      api.light('day');
      return;
    }
    if (e.target === el('weather')) api.weather(e.target.value);
    else sync(el('weather').value);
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
    step(dt, t, windMW, lighting) {
      const solar = solarPower(state.angle, lighting, state.weather);
      const mw = windMW + solar;
      const demand = state.demand + (lighting === 'night' ? 3 : 0);
      ({ charge, power } = stepGrid(charge, mw, demand, dt));
      if (t - last > 0.25) {
        last = t;
        el('balance').textContent =
          `ρ = ${state.density} kg/m³ · ${state.temp} °C · μ = ${state.friction.toFixed(2)} · Türbin ${windMW} MW · Güneş ${state.angle}° / ${solar.toFixed(2)} MW · Toplam ${mw.toFixed(2)} MW · Yük ${demand} MW · Batarya %${(charge * 100).toFixed(1)} · Karşılanan %${Math.round(power * 100)}`;
      }
    }
  };
}
