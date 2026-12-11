/**
 * Fizik Stüdyo — 3D Laboratuvar Tek Kaynak Veri Modeli (Bölüm 13)
 * Yeni bir cihaz veya simülasyon eklemek için yalnızca aşağıdaki `LAB_DATA`
 * yapısına tek satırlık kayıt eklemek yeterlidir. Gerçek TYMM öğrenme çıktısı
 * kodları ve simülasyon meta verileri `src/sims/index.js` havuzundan otomatik eşlenir.
 */

import { ALL_SIMS, curriculumCode, curriculumCodes } from '../src/sims/index.js';

export const LAB_DATA = {
  siniflar: [
    {
      id: '9',
      ad: '9. Sınıf',
      tema: 'Kuvvet, Akışkanlar ve Isı',
      renk: '#10b981',
      cihazlar: [
        {
          id: 'kuvvet-masasi',
          ad: 'Dinamometre ve Kuvvet Masası',
          model: 'procedural:grade9/force-table',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Vektörel bileşke kuvvet, yaylı dinamometre ve sürtünme dengesi deneyleri.',
          primaryCode: 'FİZ.9.2.4',
          kazanimlar: ['FİZ.9.1.1', 'FİZ.9.2.1', 'FİZ.9.2.4'],
          pos: { x: -0.86, y: 0.22, z: 0.02 },
          size: { w: 0.68, h: 0.44, d: 0.52 },
          simulasyonlar: []
        },
        {
          id: 'arsimet-silindiri',
          ad: 'Arşimet Silindiri ve Akışkan Kabı',
          model: 'procedural:grade9/archimedes',
          unite: 'Akışkanlar',
          aciklama: 'Dereceli cam silindir, kaldırma kuvveti, sıvı basıncı ve U-borusu ölçümleri.',
          primaryCode: 'FİZ.9.3.5',
          kazanimlar: ['FİZ.9.3.1', 'FİZ.9.3.3', 'FİZ.9.3.5'],
          pos: { x: 0.04, y: 0.42, z: -0.02 },
          size: { w: 0.53, h: 0.84, d: 0.54 },
          simulasyonlar: []
        },
        {
          id: 'kalorimetre',
          ad: 'Kalorimetre ve Termometre Seti',
          model: 'procedural:grade9/calorimeter',
          unite: 'Enerji',
          aciklama: 'Öz ısı, hâl değişimi, ısıl denge ve ısı iletim hızı ölçümleri.',
          primaryCode: 'FİZ.9.4.4',
          kazanimlar: ['FİZ.9.4.1', 'FİZ.9.4.4', 'FİZ.9.4.6'],
          pos: { x: 0.84, y: 0.44, z: -0.04 },
          size: { w: 0.44, h: 0.88, d: 0.48 },
          simulasyonlar: []
        }
      ]
    },
    {
      id: '10',
      ad: '10. Sınıf',
      tema: 'Hareket, Enerji, Elektrik ve Dalgalar',
      renk: '#3b82f6',
      verticalSlice: true,
      cihazlar: [
        {
          id: 'egik-duzlem',
          ad: 'Eğik Düzlem ve Raylı Araba',
          model: 'procedural:devices/createInclinedPlane',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Alüminyum milimetrik ray, fotokapı sensörleri ve tekerlekli dinamik arabasıyla konum, hız ve ivme analizi.',
          primaryCode: 'FİZ.10.1.2',
          kazanimlar: ['FİZ.10.1.1', 'FİZ.10.1.2', 'FİZ.10.1.3'],
          pos: { x: -1.04, y: 0.24, z: 0.02 },
          size: { w: 0.78, h: 0.48, d: 0.42 },
          simulasyonlar: []
        },
        {
          id: 'newton-besigi',
          ad: 'Newton Beşiği',
          model: 'procedural:devices/createNewtonsCradle',
          unite: 'Enerji',
          aciklama: 'Ceviz kaide üzerinde çift askılı beş çelik küre ile mekanik enerji aktarımı ve korunumu.',
          primaryCode: 'FİZ.10.2.4',
          kazanimlar: ['FİZ.10.2.1', 'FİZ.10.2.2', 'FİZ.10.2.3', 'FİZ.10.2.4', 'FİZ.10.2.5'],
          pos: { x: -0.36, y: 0.22, z: 0.06 },
          size: { w: 0.46, h: 0.44, d: 0.34 },
          simulasyonlar: []
        },
        {
          id: 'dalga-tanki',
          ad: 'Su Dalga Tankı',
          model: 'procedural:devices/createRippleTank',
          unite: 'Dalgalar',
          aciklama: 'Cam su havuzu, çift noktasal dalga üreteci ve üst LED stroboskop ile yansıma, kırılma ve girişim.',
          primaryCode: 'FİZ.10.4.5',
          kazanimlar: ['FİZ.10.4.1', 'FİZ.10.4.2', 'FİZ.10.4.4', 'FİZ.10.4.5', 'FİZ.10.4.7'],
          pos: { x: 0.34, y: 0.28, z: -0.02 },
          size: { w: 0.62, h: 0.56, d: 0.50 },
          simulasyonlar: []
        },
        {
          id: 'osiloskop-devre',
          ad: 'Osiloskop, Güç Kaynağı ve Devre Tahtası',
          model: 'procedural:devices/createElectronicsBench',
          unite: 'Elektrik',
          aciklama: 'Dijital osiloskop, ayarlı DC güç kaynağı, direnç dizisi, ampermetre ve voltmetre ile Ohm yasası ve devre analizi.',
          primaryCode: 'FİZ.10.3.3',
          kazanimlar: ['FİZ.10.3.1', 'FİZ.10.3.2', 'FİZ.10.3.3', 'FİZ.10.3.4', 'FİZ.10.3.5', 'FİZ.10.3.6', 'FİZ.10.3.7'],
          pos: { x: 1.06, y: 0.24, z: 0.02 },
          size: { w: 0.72, h: 0.48, d: 0.46 },
          simulasyonlar: []
        }
      ]
    },
    {
      id: '11',
      ad: '11. Sınıf',
      tema: 'Atışlar, Limit Hız, Elektrik, Manyetizma ve Optik',
      renk: '#f59e0b',
      cihazlar: [
        {
          id: 'optik-ray',
          ad: 'Optik Ray ve Mercek Seti',
          model: 'procedural:grade11/optical-bench',
          unite: 'Optik',
          aciklama: 'Lazer ışık kaynağı, ince kenarlı mercek ve odak ekranı ile görüntü oluşumu.',
          primaryCode: 'FİZ.11.3.9',
          kazanimlar: ['FİZ.11.3.2', 'FİZ.11.3.4', 'FİZ.11.3.9'],
          pos: { x: -0.82, y: 0.28, z: 0.04 },
          size: { w: 0.54, h: 0.56, d: 0.24 },
          simulasyonlar: []
        },
        {
          id: 'serbest-dusme',
          ad: 'Fotokapılı Serbest Düşme Kulesi',
          model: 'procedural:grade11/free-fall',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Elektromıknatıslı bırakma mekanizması ve çift fotokapı ile yer çekimi ivmesi ölçümü.',
          primaryCode: 'FİZ.11.1.1',
          kazanimlar: ['FİZ.11.1.1', 'FİZ.11.1.2'],
          pos: { x: -0.46, y: 0.56, z: -0.38 },
          size: { w: 0.33, h: 0.87, d: 0.21 },
          simulasyonlar: []
        },
        {
          id: 'egik-atis',
          ad: 'Eğik Atış Fırlatıcısı',
          model: 'procedural:grade11/projectile',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Açı skalalı yaylı top fırlatıcı ile menzil ve maksimum yükseklik analizi.',
          primaryCode: 'FİZ.11.1.3-eğik',
          kazanimlar: ['FİZ.11.1.3', 'FİZ.11.1.3-eğik'],
          pos: { x: -0.40, y: 0.14, z: 0.38 },
          size: { w: 0.47, h: 0.28, d: 0.19 },
          simulasyonlar: []
        },
        {
          id: 'cam-prizma',
          ad: 'Cam Prizma ve Işın Kutusu',
          model: 'procedural:grade11/prism',
          unite: 'Optik',
          aciklama: 'Kırılma indisi, tam yansıma ve beyaz ışığın renklerine ayrılması.',
          primaryCode: 'FİZ.11.3.8',
          kazanimlar: ['FİZ.11.3.6', 'FİZ.11.3.8'],
          pos: { x: -0.14, y: 0.28, z: 0.04 },
          size: { w: 0.54, h: 0.56, d: 0.23 },
          simulasyonlar: []
        },
        {
          id: 'limit-hiz',
          ad: 'Limit Hız Akışkan Tüpü',
          model: 'procedural:grade11/terminal-velocity',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Viskoz sıvı dolu düşey cam tüp içinde düşen bilyenin limit hıza ulaşma hareketi.',
          primaryCode: 'FİZ.11.1.8',
          kazanimlar: ['FİZ.11.1.8'],
          pos: { x: 0.44, y: 0.49, z: -0.38 },
          size: { w: 0.33, h: 0.94, d: 0.26 },
          simulasyonlar: []
        },
        {
          id: 'solenoid-induksiyon',
          ad: 'Bobin, Mıknatıs ve Galvanometre',
          model: 'procedural:grade11/solenoid',
          unite: 'Elektrik ve Manyetizma',
          aciklama: 'Manyetik akı değişimi, elektromanyetik indüksiyon ve solenoid alan çizgileri.',
          primaryCode: 'FİZ.11.2.6',
          kazanimlar: ['FİZ.11.2.5', 'FİZ.11.2.6', 'FİZ.11.2.8'],
          pos: { x: 0.82, y: 0.24, z: -0.02 },
          size: { w: 0.61, h: 0.48, d: 0.47 },
          simulasyonlar: []
        }
      ]
    },
    {
      id: '12',
      ad: '12. Sınıf',
      tema: 'Enerji, Dalgalar ve Modern Fizik',
      renk: '#8b5cf6',
      cihazlar: [
        {
          id: 'pirinc-jiroskop',
          ad: 'Üç Eksenli Pirinç Jiroskop',
          model: 'procedural:grade12/gyroscope',
          unite: 'Kuvvet ve Hareket',
          aciklama: 'Açısal momentum korunumu, eylemsizlik momenti ve presesyon hareketi.',
          primaryCode: 'FİZ.12.1.6',
          kazanimlar: ['FİZ.12.1.4', 'FİZ.12.1.6'],
          pos: { x: -0.82, y: 0.36, z: -0.02 },
          size: { w: 0.56, h: 0.74, d: 0.52 },
          simulasyonlar: []
        },
        {
          id: 'atom-modeli',
          ad: 'Yörüngeli Metal Atom Modeli',
          model: 'procedural:grade12/bohr-atom',
          unite: 'Madde ve Doğası',
          aciklama: 'Kuantumlu enerji düzeyleri, elektron geçişleri ve atom spektrumları.',
          primaryCode: 'FİZ.12.4.7',
          kazanimlar: ['FİZ.12.4.5', 'FİZ.12.4.7'],
          pos: { x: 0.02, y: 0.46, z: -0.04 },
          size: { w: 0.64, h: 0.92, d: 0.57 },
          simulasyonlar: []
        },
        {
          id: 'fotoelektrik-tup',
          ad: 'Fotoelektrik Vakum Tüpü',
          model: 'procedural:grade12/photoelectric',
          unite: 'Madde ve Doğası',
          aciklama: 'Monokromatik ışık kaynağı, katot-anot vakum tüpü ve kesme gerilimi ölçümü.',
          primaryCode: 'FİZ.12.4.2',
          kazanimlar: ['FİZ.12.4.1', 'FİZ.12.4.2', 'FİZ.12.4.3'],
          pos: { x: 0.82, y: 0.26, z: -0.02 },
          size: { w: 0.57, h: 0.52, d: 0.38 },
          simulasyonlar: []
        }
      ]
    }
  ]
};

/**
 * Hydrate each device's `simulasyonlar` list automatically from `ALL_SIMS`
 * while preserving any custom entries explicitly listed in `LAB_DATA`.
 */
export function getHydratedLabData(allSims = ALL_SIMS) {
  return {
    siniflar: LAB_DATA.siniflar.map((sinif) => {
      const gradeNum = Number(sinif.id);
      const gradeSims = allSims.filter((s) => Number(s.grade) === gradeNum);
      const cihazlar = sinif.cihazlar.map((cihaz) => {
        const unitSims = gradeSims.filter((s) => s.theme === cihaz.unite);
        const mapped = (unitSims.length ? unitSims : gradeSims.filter((s) => s.code === cihaz.primaryCode))
          .map((s) => ({
            id: s.code,
            code: s.code,
            ad: s.title,
            unite: s.theme,
            dosya: `#sim=${encodeURIComponent(s.code)}`,
            sure: '10 dk',
            outcomeCode: curriculumCode(s),
            outcomeCodes: curriculumCodes(s)
          }));
        const realCodes = Array.from(new Set(mapped.flatMap((m) => m.outcomeCodes)));
        return {
          ...cihaz,
          kazanimlar: realCodes.length ? realCodes : cihaz.kazanimlar,
          simulasyonlar: cihaz.simulasyonlar?.length ? cihaz.simulasyonlar : mapped
        };
      });
      return {
        ...sinif,
        toplamDeney: gradeSims.length,
        cihazlar
      };
    })
  };
}

const PROGRESS_STORAGE_KEY = 'tymm_visited_sims_v1';

export function getCompletedSimSet(externalGetter = null) {
  if (typeof externalGetter === 'function') {
    try {
      const list = externalGetter();
      if (list) return new Set(list);
    } catch (_) {}
  }
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY) || localStorage.getItem('tymm_visited_sims');
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch (_) {
    return new Set();
  }
}

export function findDeviceForGradeAndCode(grade, code, allSims = ALL_SIMS) {
  const data = getHydratedLabData(allSims);
  const sinif = data.siniflar.find((s) => Number(s.id) === Number(grade));
  if (!sinif) return null;
  return sinif.cihazlar.find((c) => c.primaryCode === code)
    || sinif.cihazlar.find((c) => c.simulasyonlar.some((sim) => sim.code === code))
    || null;
}
