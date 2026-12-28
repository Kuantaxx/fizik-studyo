// Local workbench coordinates for the scene targets and their accessible labels.
// Realistic 0.90 m laboratory workbench height (Section 4.2).
export const LAB_BENCH_SURFACE = 0.90;

export const LAB_STATION_APPARATUS = {
  9: [
    { code: 'FİZ.9.2.4', label: 'Dinamometre ve kuvvet masası', x: -0.86, y: 0.22, z: 0.02, w: 0.68, h: 0.44, d: 0.52 },
    { code: 'FİZ.9.3.5', label: 'Arşimet silindiri', x: 0.04, y: 0.42, z: -0.02, w: 0.53, h: 0.84, d: 0.54 },
    { code: 'FİZ.9.4.4', label: 'Kalorimetre', x: 0.84, y: 0.44, z: -0.04, w: 0.44, h: 0.88, d: 0.48 }
  ],
  10: [
    { code: 'FİZ.10.1.2', label: 'Eğik düzlem ve raylı araba', x: -1.04, y: 0.24, z: 0.02, w: 0.78, h: 0.48, d: 0.42 },
    { code: 'FİZ.10.2.4', label: 'Newton beşiği', x: -0.36, y: 0.22, z: 0.06, w: 0.46, h: 0.44, d: 0.34 },
    { code: 'FİZ.10.4.5', label: 'Su dalga tankı', x: 0.34, y: 0.28, z: -0.02, w: 0.62, h: 0.56, d: 0.50 },
    { code: 'FİZ.10.3.3', label: 'Osiloskop ve devre tahtası', x: 1.06, y: 0.24, z: 0.02, w: 0.72, h: 0.48, d: 0.46 }
  ],
  11: [
    { code: 'FİZ.11.3.9', label: 'Optik ray ve mercek', x: -0.82, y: 0.28, z: 0.04, w: 0.54, h: 0.56, d: 0.24 },
    { code: 'FİZ.11.1.1', label: 'Fotokapılı serbest düşme', x: -0.46, y: 0.56, z: -0.38, w: 0.33, h: 0.87, d: 0.21 },
    { code: 'FİZ.11.1.3-egik', label: 'İki boyutta hareket tablası', x: -0.40, y: 0.14, z: 0.38, w: 0.47, h: 0.28, d: 0.19 },
    { code: 'FİZ.11.3.8', label: 'Cam prizmada ışın yolu', x: -0.14, y: 0.28, z: 0.04, w: 0.54, h: 0.56, d: 0.23 },
    { code: 'FİZ.11.1.8', label: 'Limit hız tüpü', x: 0.44, y: 0.49, z: -0.38, w: 0.33, h: 0.94, d: 0.26 },
    { code: 'FİZ.11.2.6', label: 'Bobin ve galvanometre', x: 0.82, y: 0.24, z: -0.02, w: 0.61, h: 0.48, d: 0.47 }
  ],
  12: [
    { code: 'FİZ.12.1.6', label: 'Pirinç jiroskop', x: -0.82, y: 0.36, z: -0.02, w: 0.56, h: 0.74, d: 0.52 },
    { code: 'FİZ.12.4.7', label: 'Metal atom modeli', x: 0.02, y: 0.46, z: -0.04, w: 0.64, h: 0.92, d: 0.57 },
    { code: 'FİZ.12.4.2', label: 'Fotoelektrik tüp', x: 0.82, y: 0.26, z: -0.02, w: 0.57, h: 0.52, d: 0.38 }
  ]
};

export const LAB_STATION_WORKBENCHES = {
  9: { title: 'Kuvvet, Akışkanlar ve Isı', accent: '#10b981', surface: 0xf3f2ee, line: '#10b981' },
  10: { title: 'Hareket, Enerji, Elektrik ve Dalgalar', accent: '#3b82f6', surface: 0xf3f2ee, line: '#3b82f6' },
  11: { title: 'Atışlar, Manyetizma ve Optik', accent: '#f59e0b', surface: 0xf3f2ee, line: '#f59e0b' },
  12: { title: 'Enerji, Dalgalar ve Modern Fizik', accent: '#8b5cf6', surface: 0xf3f2ee, line: '#8b5cf6' }
};
