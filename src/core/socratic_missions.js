import { studySheet } from './study_sheet.js';
import { CONST, craneLift } from './math.js';
import { curriculumLabel, evidenceQuestion, isControlVisible } from '../sims/meta_helpers.js';
import { formatMathHTML } from './canvas2d.js';

/**
 * TYMM FİZİK LAB — Sokratik Rehber, Senaryolu Görevler/Rozetler ve TYMM Kavram Testi
 * 3 Sekmeli Cam Efektli (Glassmorphic) Etkileşimli Laboratuvar Asistanı (#socraticHubModal)
 */

const BADGE_STORAGE_KEY = 'tymm_badges';

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseMetricNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (val == null) return NaN;
  const cleaned = String(val).trim().replace('−', '-').replace(',', '.');
  const match = cleaned.match(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?=$|\s)/i);
  return match ? Number(match[0]) : NaN;
}

function findMetricNum(measured, labelPart) {
  const list = measured?.metrics || [];
  const needle = String(labelPart || '').toLocaleLowerCase('tr-TR');
  const hit = list.find((m) => String(m.label || '').toLocaleLowerCase('tr-TR').includes(needle));
  return hit ? parseMetricNumber(hit.value) : NaN;
}

function getNumericControls(sim) {
  return (sim?.controls || []).filter(
    (c) => (!c.type || c.type === 'range' || c.type === 'number') && typeof c.min === 'number' && typeof c.max === 'number'
  );
}

function getControlKey(ctrl) {
  return ctrl?.id || ctrl?.key || '';
}

function buildSafeState(sim, rawState) {
  const st = { ...(rawState || {}) };
  for (const c of sim?.controls || []) {
    const k = getControlKey(c);
    if (!k) continue;
    if (st[k] === undefined) {
      if (c.default !== undefined) st[k] = c.default;
      else if (c.type === 'select' && Array.isArray(c.options) && c.options[0]) {
        st[k] = typeof c.options[0] === 'object' ? c.options[0].value : c.options[0];
      } else if (typeof c.min === 'number' && typeof c.max === 'number') {
        st[k] = Number(((c.min + c.max) / 2).toFixed(3));
      }
    }
  }
  return st;
}

function safeMeasure(sim, st) {
  if (!sim || typeof sim.measure !== 'function') return { metrics: [] };
  try {
    return sim.measure(st) || { metrics: [] };
  } catch (_) {
    return { metrics: [] };
  }
}

function evaluateAfterEvolution(sim, baseDefaults, overrides, frames = 60) {
  const st = { t: 0, syncUI() {}, ...baseDefaults, ...overrides };
  try {
    sim.init?.(st);
    const dt = 1 / 60;
    for (let i = 0; i < frames; i++) {
      if (st.finished) break;
      st.t += dt;
      sim.update?.(st, dt);
    }
    return safeMeasure(sim, st);
  } catch {
    return { metrics: [] };
  }
}

/* ============================================================================
 * SENARYOLU LABORATUVAR GÖREVLERİ (9–12. SINIF, CANLI DOĞRULAMALI)
 * ============================================================================ */
const MISSIONS = [
  {
    id: 'm_9_wire', code: 'FİZ.9.2.1-kumpas', grade: 9,
    title: 'Telin çapını oku', badgeName: 'Hassas Ölçüm', badgeIcon: 'mm',
    brief: 'İnce bakır teli seç. Mikrometrenin milini tele temas ettir ve 2,73 mm çapı kaydet.',
    check(st, measured) {
      return st.tool === 'micrometer' && st.object === 'wire'
        && findMetricNum(measured, 'ölçülen değer') === 2.73;
    }
  },
  {
    id: 'm_9_round_trip', code: 'FİZ.9.2.6-destek', grade: 9,
    title: 'Başlangıca dön', badgeName: 'Rota Ustası', badgeIcon: 'Δx',
    brief: 'En az 100 m yol alıp yer değiştirmeyi sıfıra indir.',
    check(st, measured) {
      return findMetricNum(measured, 'alınan yol') >= 100 && findMetricNum(measured, 'yer değiştirme') === 0;
    }
  },
  {
    id: 'm_9_heat_ratio', code: 'FİZ.9.4.3-destek', grade: 9,
    title: 'Aynı ısı, farklı artış', badgeName: 'Isı Dedektifi', badgeIcon: 'ΔT',
    brief: 'Eşit kütle ve eşit ısıda sıcaklığı suyun en az sekiz katı kadar artan maddeyi bul.',
    evidenceControls: ['material'],
    check(st, measured) {
      return findMetricNum(measured, 'artış oranı') >= 8;
    }
  },
  {
    id: 'm_10_work_speed', code: 'FİZ.10.2.1-destek', grade: 10,
    title: 'Enerji hedefi', badgeName: 'İş ve Enerji', badgeIcon: 'J',
    brief: 'Kuvveti ve yolu ayarlayarak 200 J iş yap. Kütleyi son sürat 10 m/s olacak şekilde seç.',
    check(st, measured) {
      return findMetricNum(measured, 'yapılan iş') === 200 && findMetricNum(measured, 'son sürat') === 10;
    }
  },
  {
    id: 'm_10_limit_current', code: 'FİZ.10.3.2-destek', grade: 10,
    title: 'Akımı sınırla', badgeName: 'Devre Tasarımcısı', badgeIcon: 'Ω',
    brief: 'Pil gerilimini 12 V değerinde tut. Direnci değiştirerek 1 A akım elde et.',
    check(st, measured) {
      return Number(st.volt) === 12 && findMetricNum(measured, 'akım şiddeti') === 1;
    }
  },
  {
    id: 'm_11_fall_distance', code: 'FİZ.11.1.2-destek', grade: 11,
    title: 'Düşme süresini bul', badgeName: 'Serbest Düşüş', badgeIcon: 'g',
    brief: 'Çekim ivmesini 10 m/s² olarak ayarla. Cismin 45 m düştüğü anı bul ve hızını kaydet.',
    check(st, measured) {
      return Number(st.gVal) === 10 && findMetricNum(measured, 'düşülen yol') === 45;
    }
  },
  {
    id: 'm_11_rl_time', code: 'FİZ.11.2.11-ozinduksiyon', grade: 11,
    title: 'Bobinin tepki süresi', badgeName: 'Bobin Ustası', badgeIcon: 'τ',
    brief: 'Direnci 8 Ω değerinde tut. Bobinin indüktansını değiştirerek zaman sabitini 0,50 s yap.',
    check(st, measured) {
      return Number(st.resistance) === 8 && findMetricNum(measured, 'zaman sabiti') === 0.5;
    }
  },
  {
    id: 'm_11_shadow_cone', code: 'FİZ.11.3.1-golge', grade: 11,
    title: 'Gölge konisinin ötesi', badgeName: 'Gölge Gözlemcisi', badgeIcon: '◐',
    brief: 'Küresel kaynakla tam gölge yarıçapını sıfıra indir. Perdede yarı gölge kalmalı.',
    check(st, measured) {
      return st.mode === 'spherical' && findMetricNum(measured, 'tam gölge yarıçapı') === 0
        && findMetricNum(measured, 'yarı gölge yarıçapı') > 0;
    }
  },
  {
    id: 'm_11_bend_light', code: 'FİZ.11.3.5-destek', grade: 11,
    title: 'Işığı normale yaklaştır', badgeName: 'Işın İzleyicisi', badgeIcon: 'θ',
    brief: 'Gelme açısını 45° değerinde tut. Ortamı değiştirerek kırılma açısını 25° altına indir.',
    check(st, measured) {
      return Number(st.thetaI) === 45 && findMetricNum(measured, 'kırılma açısı') < 25;
    }
  },
  {
    id: 'm_12_closest_approach', code: 'FİZ.12.4.7-rutherford', grade: 12,
    title: 'Çekirdeğe yaklaş', badgeName: 'Saçılma Araştırmacısı', badgeIcon: 'α',
    brief: 'Rutherford modelinde altın levhayı seç. Alfa taneciğinin enerjisini değiştirip en yakın yaklaşma uzaklığını 30 fm altına indir.',
    check(st, measured) {
      return st.model === 'rutherford' && Number(st.foilZ) === 79
        && findMetricNum(measured, 'en yakın yaklaşma') < 30;
    }
  },
  {
    id: 'm_9_density',
    code: 'FİZ.9.3.6',
    grade: 9,
    title: 'Kaldırma Kuvveti Mühendisi',
    badgeName: 'Arşimet Ustası',
    badgeIcon: 'Ar',
    brief: 'Sıvı özkütlesi ve prizma boyutlarını ayarlayarak kaldırma kuvvetini en az 12,0 kN düzeyine çıkar.',
    check(st, measured) {
      const fk = findMetricNum(measured, 'kaldırma');
      const calc = ((Number(st.rhoL) || 1000) * 10 * (Number(st.blockH) || 0.8) * (Number(st.area) || 0.5)) / 1000;
      const val = Number.isFinite(fk) ? fk : calc;
      return val >= 12.0;
    }
  },
  {
    id: 'm_9_pascal',
    evidenceControls: ['a1', 'a2'],
    code: 'FİZ.9.3.3',
    grade: 9,
    title: 'Hidrolik Kuvvet Çarpanı',
    badgeName: 'Pascal Presi',
    badgeIcon: 'Ps',
    brief: 'Hidrolik preste büyük ve küçük piston alanlarını ayarlayarak kuvvet kazancını (A₂ / A₁) en az 4× yap.',
    check(st, measured) {
      const a1 = Number(st.a1);
      const a2 = Number(st.a2);
      if (a1 > 0 && a2 > 0) return a2 / a1 >= 4;
      const fOut = findMetricNum(measured, 'çıkış kuvveti');
      const f1 = Number(st.f1) || 100;
      return Number.isFinite(fOut) && fOut >= f1 * 4;
    }
  },
  {
    id: 'm_9_heat',
    code: 'FİZ.9.4.1',
    grade: 9,
    title: 'Isıl Artış ve Öz Isı Hedefi',
    badgeName: 'Kalorimetre Kâşifi',
    badgeIcon: 'Q',
    brief: 'Aktarılan ısıyı (Q) artırıp kütleleri ayarlayarak Kap A veya Kap B sıcaklığını en az 50 °C yap.',
    check(st, measured) {
      const tA = findMetricNum(measured, 'kap a sıcak');
      const tB = findMetricNum(measured, 'kap b sıcak');
      return (Number(st.qKJ) || 0) > 0 && ((Number.isFinite(tA) && tA >= 50) || (Number.isFinite(tB) && tB >= 50));
    }
  },
  {
    id: 'm_10_proj',
    code: 'FİZ.11.1.3-egik',
    grade: 11,
    title: 'En uzağa hangi açıyla atarsın?',
    badgeName: 'Balistik Nişancı',
    badgeIcon: 'At',
    brief: 'Yerden en az 20 m/s ilk süratle atış yap. Sürati sabit tutarak farklı açıları dene ve en uzun menzili veren açıyı kaydet.',
    check(st) {
      const theta = Number(st.theta);
      const v0 = Number(st.v0);
      const h0 = Number(st.h0 ?? 0);
      return theta === 45 && v0 >= 20 && h0 === 0;
    }
  },
  {
    id: 'm_10_work',
    code: 'FİZ.10.2.1',
    grade: 10,
    title: 'Tam Yatay Çekiş ve Maksimum İş',
    badgeName: 'İş ve Enerji Uzmanı',
    badgeIcon: 'W',
    brief: 'Çekme açısını 0° yapıp yatay kuvvet bileşenini maksimize et (F ≥ 60 N).',
    check(st) {
      const theta = Number(st.theta);
      const F = Number(st.F);
      return Number.isFinite(theta) && Math.abs(theta) <= 0.5 && F >= 60;
    }
  },
  {
    id: 'm_10_ohm',
    code: 'FİZ.10.3.3',
    grade: 10,
    title: 'Hassas 2,0 A Akım Kalibrasyonu',
    badgeName: 'Ohm Devre Ustası',
    badgeIcon: 'Ω',
    brief: 'Potansiyel fark (V) ve direnci (R) ayarlayarak devre akımını tam 2,0 A (±0,15 A) değerine getir.',
    check(st, measured) {
      const iMeas = findMetricNum(measured, 'akım');
      const iCalc = Number(st.R) > 0 ? Number(st.V) / Number(st.R) : NaN;
      const I = Number.isFinite(iMeas) ? iMeas : iCalc;
      return Number.isFinite(I) && Math.abs(I - 2.0) <= 0.15;
    }
  },
  {
    id: 'm_11_coulomb',
    evidenceControls: ['q1', 'q2'],
    code: 'FİZ.11.2.1',
    grade: 11,
    title: 'Elektrostatik Çekim Kuvveti',
    badgeName: 'Coulomb Gözlemcisi',
    badgeIcon: 'q',
    brief: 'Zıt işaretli iki noktasal yük (q₁ · q₂ < 0) seçerek çekim kuvveti oluştur.',
    check(st) {
      const q1 = Number(st.q1);
      const q2 = Number(st.q2);
      return Number.isFinite(q1) && Number.isFinite(q2) && q1 * q2 < 0;
    }
  },
  {
    id: 'm_11_mirror',
    code: 'FİZ.11.3.4',
    grade: 11,
    title: 'Çukur Aynada Büyütülmüş Sanal Görüntü',
    badgeName: 'Optik Tasarımcı',
    badgeIcon: 'f',
    brief: '2. Görüntü Oluşumu sekmesine geçip çukur ayna seçerek cismi odak ile tepe noktası arasına (d_cisim < f) yerleştirip sanal ve düz görüntü oluştur.',
    check(st) {
      const f = Number(st.f);
      const dObj = Number(st.dObj);
      return st.mirrorType === 'concave' && f > 0 && dObj > 0 && dObj < f;
    }
  },
  {
    id: 'm_11_snell',
    code: 'FİZ.11.3.5',
    grade: 11,
    title: 'Fiber Optik Tam Yansıma',
    badgeName: 'Snell Işık Ustası',
    badgeIcon: 'n',
    brief: 'Çok yoğun ortamdan az yoğun ortama (n₁ > n₂) geçerken gelme açısını sınır açısından büyük yaparak Tam Yansıma elde et.',
    check(st) {
      const n1 = Number(st.n1);
      const n2 = Number(st.n2);
      const thetaI = Number(st.thetaI);
      if (!(n1 > n2 && n2 > 0 && Number.isFinite(thetaI))) return false;
      const thetaC = (Math.asin(n2 / n1) * 180) / Math.PI;
      return thetaI > thetaC;
    }
  },
  {
    id: 'm_12_torque',
    code: 'FİZ.12.1.1',
    grade: 12,
    title: 'Dönme Dengesi',
    badgeName: 'Tork Dengecisi',
    badgeIcon: 'τ',
    brief: 'Kuvvet, açı ve kol uzunluklarını ayarlayarak net torku sıfırla (|Στ| ≤ 0,5 N·m).',
    check(st, measured) {
      const netMeas = findMetricNum(measured, 'net tork');
      if (Number.isFinite(netMeas)) return Math.abs(netMeas) <= 0.5;
      const r1 = Number(st.r1) || 0;
      const F = Number(st.F) || 0;
      const th = ((Number(st.theta) || 0) * Math.PI) / 180;
      const m2 = Number(st.m2) || 0;
      const r2 = Number(st.r2) || 0;
      return Math.abs(r1 * F * Math.sin(th) - m2 * 10 * r2) <= 0.5;
    }
  },
  {
    id: 'm_12_shm',
    code: 'FİZ.12.2.1',
    grade: 12,
    title: 'Yay Dengesi ve Uzanım Kalibrasyonu',
    badgeName: 'Hooke & Harmonik',
    badgeIcon: 'k',
    brief: 'Yay sertliği, kütle ve ek kuvveti ayarlayarak denge uzanımını en az 0,60 m düzeyine çıkar.',
    check(st, measured) {
      const xEq = findMetricNum(measured, 'denge uzan');
      return Number.isFinite(xEq) && xEq >= 0.6;
    }
  },
  {
    id: 'm_12_photo',
    evidenceControls: ['lambda'],
    code: 'FİZ.12.4.2',
    grade: 12,
    title: 'Fotoelektrik Eşik Aşımı',
    badgeName: 'Kuantum Fotoncusu',
    badgeIcon: 'hν',
    brief: 'Dalga boyunu eşik dalga boyunun altına düşürerek katottan elektron kopar ve pozitif fotoakım (I > 0 mA) ölç.',
    check(st, measured) {
      const iPhoto = findMetricNum(measured, 'fotoakım');
      const ek = findMetricNum(measured, 'eₖ,max');
      return Number.isFinite(iPhoto) && iPhoto > 0 && (!Number.isFinite(ek) || ek > 0);
    }
  },
  {
    id: 'm_9_vec_eq',
    evidenceControls: ['F1', 'F2', 'theta'],
    code: 'FİZ.9.2.2',
    grade: 9,
    title: 'Sıfır Bileşke Dengesi',
    badgeName: 'Vektör Dengecisi',
    badgeIcon: '0',
    brief: 'İki kuvvetin büyüklüğünü eşitleyip aralarındaki açıyı 180° yaparak vektörel bileşkeyi sıfırla (|R| ≤ 0,1 N).',
    check(st, measured) {
      const rMeas = findMetricNum(measured, 'bileşke');
      if (Number.isFinite(rMeas)) return rMeas <= 0.1;
      const f1 = Number(st.F1) || 0;
      const f2 = Number(st.F2) || 0;
      const th = ((Number(st.theta) || 0) * Math.PI) / 180;
      return Math.hypot(f1 + f2 * Math.cos(th), f2 * Math.sin(th)) <= 0.1;
    }
  },
  {
    id: 'm_9_vec_res',
    evidenceControls: ['magA', 'angA', 'magB', 'angB'],
    code: 'FİZ.9.2.4',
    grade: 9,
    title: 'Dik Vektörlerle 10 N Bileşke',
    badgeName: 'Bileşke Mimarı',
    badgeIcon: 'R',
    brief: 'A ve B vektörlerini birbirine dik (Δθ = 90°) konumlandırıp bileşke büyüklüğünü |R| = 10,0 N (±0,2 N) yap (ör. 6–8–10).',
    check(st, measured) {
      const a = Number(st.magA);
      const b = Number(st.magB);
      const angA = Number(st.angA);
      const angB = Number(st.angB);
      if (![a, b, angA, angB].every(Number.isFinite)) return false;
      const diffMod = ((Math.abs(angA - angB) % 180) + 180) % 180;
      const isPerp = Math.abs(diffMod - 90) <= 2;
      const rMeas = findMetricNum(measured, 'bileşke');
      const rVal = Number.isFinite(rMeas) ? rMeas : Math.hypot(a, b);
      return isPerp && Math.abs(rVal - 10) <= 0.2;
    }
  },
  {
    id: 'm_9_venturi',
    evidenceControls: ['d2', 'v1', 'p1kPa'],
    code: 'FİZ.9.3.7',
    grade: 9,
    title: 'Kavitasyonsuz Yüksek Hız',
    badgeName: 'Venturi Akış Ustası',
    badgeIcon: 'v₂',
    brief: 'Borunun darboğaz çapını veya giriş hızını ayarlayarak kavitasyona girmeden darboğaz hızını en az 8,0 m/s düzeyine çıkar.',
    check(st, measured) {
      const v2 = findMetricNum(measured, 'darboğaz hızı');
      const p2 = findMetricNum(measured, 'darboğaz basıncı');
      return Number.isFinite(v2) && v2 >= 8.0 && Number.isFinite(p2) && p2 > 0;
    }
  },
  {
    id: 'm_9_calorimeter',
    evidenceControls: ['m1', 't1', 'm2', 't2', 'c1'],
    code: 'FİZ.9.4.4',
    grade: 9,
    title: 'Hedef Denge Sıcaklığı',
    badgeName: 'Kalorimetre Uzmanı',
    badgeIcon: 'T_d',
    brief: 'Kütleleri, ilk sıcaklıkları veya sıcak cismin öz ısısını ayarlayarak ısıl denge sıcaklığını 60,0 °C (±2,0 °C) aralığına getir.',
    check(st, measured) {
      const td = findMetricNum(measured, 'denge sıcak');
      if (Number.isFinite(td)) return Math.abs(td - 60) <= 2.0;
      const c1 = Number(st.c1) || 4184;
      const m1 = Number(st.m1) || 0;
      const m2 = Number(st.m2) || 0;
      const denom = m1 * c1 + m2 * 4184;
      if (denom <= 0) return false;
      const calc = (m1 * c1 * Number(st.t1) + m2 * 4184 * Number(st.t2)) / denom;
      return Math.abs(calc - 60) <= 2.0;
    }
  },
  {
    id: 'm_10_braking',
    evidenceControls: ['v0', 'a'],
    code: 'FİZ.10.1.2',
    grade: 10,
    title: 'Kontrollü Frenleme Rejimi',
    badgeName: 'Kinematik Analisti',
    badgeIcon: 'a',
    brief: 'İleri yönde yüksek ilk hızla (v₀ ≥ 10 m/s) başlayan araca ters yönlü ivme (a ≤ −3,0 m/s²) uygulayarak yavaşlayan hareket oluştur.',
    check(st) {
      const v0 = Number(st.v0);
      const a = Number(st.a);
      return Number.isFinite(v0) && Number.isFinite(a) && v0 >= 10 && a <= -3.0;
    }
  },
  {
    id: 'm_10_crane_power',
    evidenceControls: ['m', 'h', 'P'],
    code: 'FİZ.10.2.2',
    grade: 10,
    title: 'Hızlı ve Ağır Kaldırma',
    badgeName: 'Güç Mühendisi',
    badgeIcon: 'W',
    brief: 'Kule vinçte kütle, yükseklik ve motor gücünü ayarlayarak en az 200 kJ kaldırma işini 8,0 s veya daha kısa sürede tamamla.',
    check(st) {
      if (!st.finished || !(st.simT > 0 && st.simT <= 8)) return false;
      const { Wnow, tTotal } = craneLift(st);
      return st.simT >= tTotal && Wnow >= 200000;
    }
  },
  {
    id: 'm_10_energy_cons',
    evidenceControls: ['h0', 'm', 'mu'],
    code: 'FİZ.10.2.4',
    grade: 10,
    title: 'Sürtünmesiz Yüksek Enerji',
    badgeName: 'Enerji Koruyucusu',
    badgeIcon: 'E',
    brief: 'Sürtünme katsayısını sıfırda (μ = 0) tutup bırakma yüksekliğini ve kütleyi artırarak toplam mekanik enerjiyi en az 300 J düzeyine çıkar.',
    check(st, measured) {
      const mu = Number(st.mu);
      const h0 = Number(st.h0);
      const m = Number(st.m);
      const eMeas = findMetricNum(measured, 'toplam enerji');
      const eVal = Number.isFinite(eMeas) ? eMeas : m * 10 * h0;
      return mu === 0 && Number.isFinite(eVal) && eVal >= 300;
    }
  },
  {
    id: 'm_10_parallel_net',
    evidenceControls: ['conn', 'V', 'R1', 'R2', 'R3'],
    code: 'FİZ.10.3.4',
    grade: 10,
    title: 'Yüksek Akımlı Paralel Devre',
    badgeName: 'Devre Topoloğu',
    badgeIcon: 'Ω',
    brief: 'Bağlantıyı Paralel Bağlı yapıp direnç ve gerilimi ayarlayarak eşdeğer direnci R_eş ≤ 2,0 Ω ve ana kol akımını I ≥ 12,0 A yap.',
    check(st) {
      if (st.conn !== 'parallel') return false;
      const V = Number(st.V);
      const r1 = Number(st.R1);
      const r2 = Number(st.R2);
      const r3 = Number(st.R3);
      if (!(V > 0 && r1 > 0 && r2 > 0 && r3 > 0)) return false;
      const rEq = 1 / (1 / r1 + 1 / r2 + 1 / r3);
      return rEq <= 2.0 + 1e-6 && V / rEq >= 12.0 - 1e-6;
    }
  },
  {
    id: 'm_10_isochronism',
    evidenceControls: ['L', 'm', 'k'],
    code: 'FİZ.10.4.1',
    grade: 10,
    title: 'Sarkaç–Yay Periyot Eşitleme',
    badgeName: 'Eşzamanlılık Ustası',
    badgeIcon: 'T',
    brief: 'İp uzunluğu (L), yay kütlesi (m) ve yay sabitini (k) ayarlayarak iki sistemin periyotlarını en çok 0,10 s farkla eşitle.',
    check(st) {
      const L = Number(st.L);
      const m = Number(st.m);
      const k = Number(st.k);
      if (!(L > 0 && m > 0 && k > 0)) return false;
      const tPend = 2 * Math.PI * Math.sqrt(L / 10);
      const tSpring = 2 * Math.PI * Math.sqrt(m / k);
      return Math.abs(tPend - tSpring) <= 0.10;
    }
  },
  {
    id: 'm_11_moon_drop',
    evidenceControls: ['H', 'g'],
    code: 'FİZ.11.1.1',
    grade: 11,
    title: 'Ay Yüzeyinde Uzun Düşüş',
    badgeName: 'Kütle Çekim Kâşifi',
    badgeIcon: 'g',
    brief: 'Ortam ivmesini Ay (1,62 m/s²) seçip bırakma yüksekliğini ayarlayarak toplam uçuş süresini en az 8,0 s yap.',
    check(st) {
      const H = Number(st.H);
      const g = Number(st.g);
      if (!(H > 0 && g > 0)) return false;
      return Math.abs(g - 1.62) < 0.05 && Math.sqrt((2 * H) / g) >= 8.0;
    }
  },
  {
    id: 'm_11_dc_motor',
    evidenceControls: ['I', 'B', 'N', 'komutator'],
    code: 'FİZ.11.2.9',
    grade: 11,
    title: 'Yüksek Torklu DC Motor',
    badgeName: 'Elektromotor Ustası',
    badgeIcon: 'τ',
    brief: 'Komütatörlü rejimde akım (I), manyetik alan (B) ve sarım sayısını (N) ayarlayarak en büyük torku en az 12,0 N·m düzeyine çıkar.',
    check(st) {
      const I = Number(st.I);
      const B = Number(st.B);
      const N = Number(st.N);
      if (!(I > 0 && B > 0 && N > 0)) return false;
      return st.komutator !== 'kapali' && N * B * I * 0.02 >= 12.0 - 1e-6;
    }
  },
  {
    id: 'm_11_lens_mag',
    evidenceControls: ['lensType', 'f', 'dObj'],
    code: 'FİZ.11.3.9',
    grade: 11,
    title: 'İnce Kenarlı Mercekle Büyüteç',
    badgeName: 'Mercek Tasarımcısı',
    badgeIcon: 'M',
    brief: '2. Görüntü sekmesinde yakınsak (ince kenarlı) mercek seçip cismi odak ile mercek arasına (d_cisim < f) getirerek sanal ve büyütülmüş görüntü oluştur.',
    check(st) {
      const f = Number(st.f);
      const dObj = Number(st.dObj);
      return st.lensType === 'convex' && f > 0 && dObj > 0 && dObj < f;
    }
  },
  {
    id: 'm_12_zero_mom',
    evidenceControls: ['m1', 'v1i', 'm2', 'v2i'],
    code: 'FİZ.12.1.3',
    grade: 12,
    title: 'Sıfır Toplam Momentum Çarpışması',
    badgeName: 'Momentum Dengecisi',
    badgeIcon: 'p',
    brief: 'İki arabayı karşıdan çarpıştırarak (v₁ ≥ 2,0 m/s, v₂ ≤ −2,0 m/s) sistemin toplam momentumunu sıfırla (|Σp| ≤ 0,1 kg·m/s).',
    check(st) {
      const m1 = Number(st.m1);
      const v1 = Number(st.v1i);
      const m2 = Number(st.m2);
      const v2 = Number(st.v2i);
      if (![m1, v1, m2, v2].every(Number.isFinite)) return false;
      return v1 >= 2.0 && v2 <= -2.0 && Math.abs(m1 * v1 + m2 * v2) <= 0.1;
    }
  },
  {
    id: 'm_12_rolling',
    evidenceControls: ['theta'],
    code: 'FİZ.12.1.5',
    grade: 12,
    title: 'Yüksek İvmeli Yuvarlanma',
    badgeName: 'Eylemsizlik Analisti',
    badgeIcon: 'I',
    brief: 'Eğik düzlem açısını artırarak dolu kürenin kaymadan yuvarlanma ivmesini en az 4,50 m/s² düzeyine çıkar.',
    check(st) {
      const th = Number(st.theta);
      if (!Number.isFinite(th)) return false;
      const aSphere = (5 / 7) * 10 * Math.sin((th * Math.PI) / 180);
      return aSphere >= 4.5;
    }
  },
  {
    id: 'm_12_spring_gun',
    evidenceControls: ['k', 'x0'],
    code: 'FİZ.12.2.3',
    grade: 12,
    title: '40 J Esneklik Enerjisi Depola',
    badgeName: 'Yay Fırlatma Uzmanı',
    badgeIcon: 'E_p',
    brief: 'Yay sabiti (k) ve sıkışma miktarını (x₀) ayarlayarak fırlatma öncesinde yayda en az 40,0 J enerji depola.',
    check(st) {
      const k = Number(st.k);
      const x0 = Number(st.x0);
      return k > 0 && x0 > 0 && 0.5 * k * x0 * x0 >= 40.0 - 1e-6;
    }
  },
  {
    id: 'm_12_wien_peak',
    evidenceControls: ['T'],
    code: 'FİZ.12.4.1',
    grade: 12,
    title: 'Wien Kaymasıyla Görünür Tepe',
    badgeName: 'Spektrum Kâşifi',
    badgeIcon: 'λ',
    brief: 'Kara cisim sıcaklığını yükselterek ışıma tepe dalga boyunu görünür yeşil–mavi banda (450 ≤ λ_tepe ≤ 550 nm) taşı.',
    check(st, measured) {
      const lamMeas = findMetricNum(measured, 'tepe dalga');
      const T = Number(st.T);
      const lamNm = Number.isFinite(lamMeas) ? lamMeas : (T > 0 ? 2.897771955e6 / T : NaN);
      return Number.isFinite(lamNm) && lamNm >= 450 && lamNm <= 550;
    }
  },
  {
    id: 'm_9_force_si',
    evidenceControls: ['derived', 'mVal', 'lVal', 'tVal'],
    code: 'FİZ.9.2.1',
    grade: 9,
    title: 'Temel Büyüklüklerden 20 N',
    badgeName: 'SI Mimarı',
    badgeIcon: 'N',
    brief: 'Kuvvet türetmesini seçili tutarak kütle, uzunluk ve süre değerleriyle F = m·l/t² büyüklüğünü en az 20,0 N yap.',
    check(st, measured) {
      if (Number(st.derived) !== 0) return false;
      const fMeas = findMetricNum(measured, 'kuvvet');
      const t = Number(st.tVal);
      const fVal = Number.isFinite(fMeas) ? fMeas : (t > 0 ? (Number(st.mVal) * Number(st.lVal)) / (t * t) : NaN);
      return Number.isFinite(fVal) && fVal >= 20;
    }
  },
  {
    id: 'm_9_collinear_eq',
    evidenceControls: ['F1', 'k', 'F2'],
    code: 'FİZ.9.2.3',
    grade: 9,
    title: 'Doğrusal Kuvvet Dengesi',
    badgeName: 'Denge Ustası',
    badgeIcon: '⚖',
    brief: 'Skaler çarpan k ile kuvvet büyüklüklerini ayarlayarak doğrusal bileşke kuvveti sıfırla (|F_net| ≤ 0,1 N).',
    check(st, measured) {
      const fMeas = findMetricNum(measured, 'bileşke kuvvet');
      const fNet = Number.isFinite(fMeas) ? fMeas : Number(st.k) * Number(st.F1) + Number(st.F2);
      return Number.isFinite(fNet) && Math.abs(fNet) <= 0.1;
    }
  },
  {
    id: 'm_9_disp_zero',
    evidenceControls: ['motionMode', 'angleDeg'],
    code: 'FİZ.9.2.6',
    grade: 9,
    title: 'Tam Turda Sıfır Yer Değiştirme',
    badgeName: 'Yörünge Gözlemcisi',
    badgeIcon: '↻',
    brief: 'Hareketliyi çembersel pistte başlangıç noktasına döndür: alınan yol 1 m’den büyük, yer değiştirme ≤ 0,1 m olsun.',
    check(st, measured) {
      const dist = findMetricNum(measured, 'alınan yol');
      const disp = findMetricNum(measured, 'yer değiştirme');
      if (Number.isFinite(dist) && Number.isFinite(disp)) {
        return dist > 1 && Math.abs(disp) <= 0.1;
      }
      const ang = Number(st.angleDeg);
      const r = Number(st.radius);
      const d = (ang * Math.PI * r) / 180;
      const dx = 2 * r * Math.sin(((ang * Math.PI) / 180) / 2);
      return d > 1 && Math.abs(dx) <= 0.1;
    }
  },
  {
    id: 'm_9_solid_press',
    evidenceControls: ['mass', 'area', 'inclineDeg'],
    code: 'FİZ.9.3.1',
    grade: 9,
    title: 'Yüksek Katı Basıncı',
    badgeName: 'Basınç Mühendisi',
    badgeIcon: '⤓',
    brief: 'Kütleyi artırıp temas yüzey alanını daraltarak katı basıncını en az 2000 Pa düzeyine çıkar.',
    check(st, measured) {
      const pMeas = findMetricNum(measured, 'katı basıncı');
      const area = Number(st.area);
      const rad = (Number(st.inclineDeg) * Math.PI) / 180;
      const pVal = Number.isFinite(pMeas) ? pMeas : (area > 0 ? (Number(st.mass) * 10 * Math.cos(rad)) / area : NaN);
      return Number.isFinite(pVal) && pVal >= 2000;
    }
  },
  {
    id: 'm_9_baro_alt',
    evidenceControls: ['altitude'],
    code: 'FİZ.9.3.4',
    grade: 9,
    title: 'Yüksek Rakım Barometresi',
    badgeName: 'İrtifa Ölçer',
    badgeIcon: '▲',
    brief: 'Rakımı yükselterek Torricelli barometresinin ölçtüğü açık hava basıncını 70,0 kPa değerinin altına indir.',
    check(st, measured) {
      const pMeas = findMetricNum(measured, 'açık hava basıncı');
      const h = Number(st.altitude);
      const pVal = Number.isFinite(pMeas) ? pMeas : 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
      return Number.isFinite(pVal) && pVal < 70.0;
    }
  },
  {
    id: 'm_9_phase_boil',
    evidenceControls: ['mass', 'qKJ'],
    code: 'FİZ.9.4.3',
    grade: 9,
    title: 'Kaynama Platosunu Yakala',
    badgeName: 'Hâl Değişimi Uzmanı',
    badgeIcon: '♨',
    brief: 'Aktarılan ısıyı ayarlayarak suyu tam 100 °C kaynama platosuna getir (99,5 ≤ T ≤ 100,5 °C ve buhar oranı %5–%99).',
    check(_st, measured) {
      const temp = findMetricNum(measured, 'sıcaklık');
      const vap = findMetricNum(measured, 'buhar oranı');
      return Number.isFinite(temp) && Math.abs(temp - 100) <= 0.5 && Number.isFinite(vap) && vap >= 5 && vap <= 99;
    }
  },
  {
    id: 'm_9_conduction',
    evidenceControls: ['kMat', 'thickCm', 'area', 'tHot', 'tCold'],
    code: 'FİZ.9.4.6',
    grade: 9,
    title: 'Hızlı Isı İletimi',
    badgeName: 'Termal Analist',
    badgeIcon: '🔥',
    brief: 'Malzeme katsayısı, kalınlık, kesit alanı ve sıcaklık farkını düzenleyerek ısı iletim hızını en az 3000 W yap.',
    check(st, measured) {
      const pMeas = findMetricNum(measured, 'ısı iletim hızı');
      const d = Number(st.thickCm) / 100;
      const pVal = Number.isFinite(pMeas)
        ? pMeas
        : (d > 0 ? (Number(st.kMat) * Number(st.area) * Math.abs(Number(st.tHot) - Number(st.tCold))) / d : NaN);
      return Number.isFinite(pVal) && pVal >= 3000;
    }
  },
  {
    id: 'm_10_overtake',
    evidenceControls: ['vA', 'vB', 'xB0'],
    code: 'FİZ.10.1.1',
    grade: 10,
    title: '3 Saniyede Yakalama',
    badgeName: 'Bağıl Hız Stratejisti',
    badgeIcon: '⇄',
    brief: 'A ve B araçlarının hızları ile başlangıç aralığını ayarlayarak karşılaşma süresini 3,0 s veya altına indir.',
    check(st, measured) {
      const tMeas = findMetricNum(measured, 'karşılaşma t');
      const dv = Number(st.vA) - Number(st.vB);
      const tMeet = Number.isFinite(tMeas) ? tMeas : (dv > 0 ? Number(st.xB0) / dv : NaN);
      return Number.isFinite(tMeet) && tMeet > 0 && tMeet <= 3.0;
    }
  },
  {
    id: 'm_10_kin_graph',
    evidenceControls: ['v0', 'a', 'tMax'],
    code: 'FİZ.10.1.3',
    grade: 10,
    title: 'Hız–Zaman Alanından 180 m',
    badgeName: 'Grafik Okuru',
    badgeIcon: '∫',
    brief: 'İlk hız v₀, ivme a ve gözlem süresini artırarak v(t) grafiği altındaki bitiş konumunu en az 180 m yap.',
    check(st, measured) {
      const xMeas = findMetricNum(measured, 'bitiş konumu');
      const T = Number(st.tMax);
      const xEnd = Number.isFinite(xMeas) ? xMeas : Number(st.v0) * T + 0.5 * Number(st.a) * T * T;
      return Number.isFinite(xEnd) && xEnd >= 180;
    }
  },
  {
    id: 'm_10_water_circuit',
    evidenceControls: ['drive', 'resistance'],
    code: 'FİZ.10.3.1',
    grade: 10,
    title: 'Devre–Su Benzetiminde 4 A',
    badgeName: 'Akım Modelleyici',
    badgeIcon: 'I',
    brief: 'Akımı en az 4 A yap. Aynı denemede tesisatta hangi değerleri ölçtüğünü kaydet.',
    check(st, measured) {
      const iMeas = findMetricNum(measured, 'akım');
      const r = Number(st.resistance);
      const iVal = Number.isFinite(iMeas) ? iMeas : (r > 0 ? Number(st.drive) / r : NaN);
      return Number.isFinite(iVal) && iVal >= 4.0;
    }
  },
  {
    id: 'm_10_fuse_trip',
    evidenceControls: ['I_fuse', 'oven', 'iron', 'kettle', 'shortCircuit'],
    code: 'FİZ.10.3.6',
    grade: 10,
    title: 'Aşırı Yükle Sigorta Testi',
    badgeName: 'Elektrik Güvenliği',
    badgeIcon: '⚡',
    brief: 'Kısa devre açmadan yalnızca ev aletlerinin gücünü ve sigorta sınırını ayarlayarak sigortayı aşırı yükten attır.',
    check(st, measured) {
      if (Number(st.shortCircuit) === 1) return false;
      const iMeas = findMetricNum(measured, 'talep akımı');
      const iReq = Number.isFinite(iMeas)
        ? iMeas
        : (Number(st.oven) + Number(st.iron) + Number(st.kettle)) / 220;
      return Number.isFinite(iReq) && iReq > Number(st.I_fuse);
    }
  },
  {
    id: 'm_10_wave_len',
    evidenceControls: ['v', 'f'],
    code: 'FİZ.10.4.2',
    grade: 10,
    title: '8 Metre Dalga Boyu Ayarı',
    badgeName: 'Dalga Kalibratörü',
    badgeIcon: '∿',
    brief: 'Yayılma hızı v ve frekans f sürgülerini λ = v/f ilişkisine göre ayarlayarak dalga boyunu 8,0 ± 0,3 m aralığına getir.',
    check(st, measured) {
      const lMeas = findMetricNum(measured, 'dalga boyu');
      const f = Number(st.f);
      const lam = Number.isFinite(lMeas) ? lMeas : (f > 0 ? Number(st.v) / f : NaN);
      return Number.isFinite(lam) && Math.abs(lam - 8.0) <= 0.3;
    }
  },
  {
    id: 'm_10_water_refr',
    evidenceControls: ['scenario', 'h1', 'h2', 'theta1'],
    code: 'FİZ.10.4.5',
    grade: 10,
    title: 'Su Dalgasında Tam Yansıma',
    badgeName: 'Kırılma Gözlemcisi',
    badgeIcon: '∠',
    brief: 'Kırılma modunda dalgayı sığ ortamdan derin ortama (h₂ > h₁) sınır açısından büyük bir θ₁ ile gönderip tam yansıma oluştur.',
    check(st) {
      if (st.scenario !== 'refraction') return false;
      const h1 = Number(st.h1);
      const h2 = Number(st.h2);
      const th1 = (Number(st.theta1) * Math.PI) / 180;
      return h1 > 0 && h2 > h1 && Math.sin(th1) * Math.sqrt(h2 / h1) > 1;
    }
  },
  {
    id: 'm_10_quake_lag',
    evidenceControls: ['dist', 'depth', 'vP', 'vS'],
    code: 'FİZ.10.4.7',
    grade: 10,
    title: '20 Saniyelik S–P Gecikmesi',
    badgeName: 'Sismografi Kâşifi',
    badgeIcon: '〰',
    brief: 'İstasyon uzaklığını, odak derinliğini veya dalga hızlarını değiştirerek S ve P varış zaman farkını en az 20,0 s yap.',
    check(st, measured) {
      const dtMeas = findMetricNum(measured, 'zaman farkı');
      const R = Math.hypot(Number(st.dist), Number(st.depth));
      const vP = Number(st.vP);
      const vS = Number(st.vS);
      const dt = Number.isFinite(dtMeas) ? dtMeas : (vP > 0 && vS > 0 ? R * (1 / vS - 1 / vP) : NaN);
      return Number.isFinite(dt) && dt >= 20.0;
    }
  },
  {
    id: 'm_11_horiz_range',
    evidenceControls: ['v0x', 'H', 'g'],
    code: 'FİZ.11.1.3',
    grade: 11,
    title: '90 Metre Yatay Atış Menzili',
    badgeName: 'Atış Planlayıcı',
    badgeIcon: '↷',
    brief: 'Yatay ilk hız, yükseklik ve yerçekimi ivmesini düzenleyerek yatay atış menzilini en az 90,0 m düzeyine taşı.',
    check(st, measured) {
      const rMeas = findMetricNum(measured, 'menzil');
      const g = Number(st.g);
      const range = Number.isFinite(rMeas) ? rMeas : (g > 0 ? Number(st.v0x) * Math.sqrt((2 * Number(st.H)) / g) : NaN);
      return Number.isFinite(range) && range >= 90.0;
    }
  },
  {
    id: 'm_11_incline_hold',
    evidenceControls: ['alpha', 'muS'],
    code: 'FİZ.11.1.5',
    grade: 11,
    title: 'Eğik Düzlemde Statik Tutunma',
    badgeName: 'Statik Dengeci',
    badgeIcon: '◿',
    brief: 'Eğim açısını düşürerek veya statik sürtünme katsayısını artırarak bloğun kaymadan durmasını sağla (tan α ≤ μₛ).',
    check(st) {
      const rad = (Number(st.alpha) * Math.PI) / 180;
      return Math.tan(rad) <= Number(st.muS) + 1e-6;
    }
  },
  {
    id: 'm_11_term_vel',
    evidenceControls: ['m', 'A', 'Cd'],
    code: 'FİZ.11.1.8',
    grade: 11,
    title: 'Güvenli Paraşüt Limit Hızı',
    badgeName: 'Aerodinamik Uzmanı',
    badgeIcon: '☂',
    brief: 'Kütle, kesit alanı ve sürükleme katsayısını ayarlayarak cismin limit hızını 18,0 m/s veya altına indir.',
    check(st, measured) {
      const vMeas = findMetricNum(measured, 'limit hız');
      const denom = 1.225 * Number(st.A) * Number(st.Cd);
      const vt = Number.isFinite(vMeas) ? vMeas : (denom > 0 ? Math.sqrt((2 * Number(st.m) * CONST.g) / denom) : NaN);
      return Number.isFinite(vt) && vt > 0 && vt <= 18.0;
    }
  },
  {
    id: 'm_11_centripetal',
    evidenceControls: ['r', 'omega', 'm', 'cut'],
    code: 'FİZ.11.1.9',
    grade: 11,
    title: '80 N Merkezcil Gerilme',
    badgeName: 'Çembersel Dinamikçi',
    badgeIcon: '◎',
    brief: 'İpi koparmadan yarıçap, açısal hız ve kütleyi artırarak merkezcil kuvveti en az 80,0 N değerine çıkar.',
    check(st, measured) {
      if (Number(st.cut) === 1) return false;
      const fMeas = findMetricNum(measured, 'merkezcil kuvvet');
      const w = Number(st.omega);
      const fc = Number.isFinite(fMeas) ? fMeas : Number(st.m) * w * w * Number(st.r);
      return Number.isFinite(fc) && fc >= 80.0;
    }
  },
  {
    id: 'm_11_solenoid',
    evidenceControls: ['I', 'N', 'L'],
    code: 'FİZ.11.2.6',
    grade: 11,
    title: 'Güçlü Akım Makarası',
    badgeName: 'Bobin Tasarımcısı',
    badgeIcon: 'B',
    brief: 'Akım şiddeti, sarım sayısı ve bobin uzunluğunu ayarlayarak eksenel manyetik alan büyüklüğünü en az 30,0 mT yap.',
    check(st, measured) {
      const bMeas = findMetricNum(measured, 'manyetik alan');
      const L = Number(st.L);
      const bVal = Number.isFinite(bMeas) ? Math.abs(bMeas) : (L > 0 ? (4 * Math.PI * 1e-4 * Number(st.N) * Math.abs(Number(st.I))) / L : NaN);
      return Number.isFinite(bVal) && bVal >= 30.0;
    }
  },
  {
    id: 'm_11_mag_flux',
    evidenceControls: ['thetaDeg'],
    code: 'FİZ.11.2.10',
    grade: 11,
    title: 'Manyetik Akıyı Sıfırla',
    badgeName: 'Akı Gözlemcisi',
    badgeIcon: 'Φ',
    brief: 'Çerçeve normali ile manyetik alan arasındaki açıyı döndürerek yüzeyden geçen manyetik akıyı |Φ| ≤ 1,0 mWb yap.',
    check(st, measured) {
      const pMeas = findMetricNum(measured, 'manyetik akı');
      const rad = (Number(st.thetaDeg) * Math.PI) / 180;
      const phi = Number.isFinite(pMeas) ? pMeas : Number(st.B) * Number(st.A) * Math.cos(rad) * 1000;
      return Number.isFinite(phi) && Math.abs(phi) <= 1.0;
    }
  },
  {
    id: 'm_11_alternator',
    evidenceControls: ['freq', 'B', 'N'],
    code: 'FİZ.11.2.12',
    grade: 11,
    title: 'Yüksek Gerilimli Alternatör',
    badgeName: 'Jeneratör Mühendisi',
    badgeIcon: '~',
    brief: 'Dönme frekansı, manyetik alan ve sarım sayısını artırarak üretilen alternatif tepe gerilimi en az 80,0 V yap.',
    check(st, measured) {
      const vMeas = findMetricNum(measured, 'tepe gerilim');
      const vPeak = Number.isFinite(vMeas) ? vMeas : Number(st.N) * Number(st.B) * 0.025 * 2 * Math.PI * Number(st.freq);
      return Number.isFinite(vPeak) && vPeak >= 80.0;
    }
  },
  {
    id: 'm_12_com_center',
    evidenceControls: ['m1', 'x1', 'm2', 'x2', 'mBeam'],
    code: 'FİZ.12.1.2',
    grade: 12,
    title: 'Çubuğu Tam Ortadan Dengele',
    badgeName: 'Kütle Merkezi Ustası',
    badgeIcon: '⊕',
    brief: 'Yük kütlelerini ve konumlarını ayarlayarak sistemin kütle merkezini x_KM = 3,00 ± 0,05 m noktasına getir.',
    check(st, measured) {
      const xMeas = findMetricNum(measured, 'kütle merkezi');
      const tot = Number(st.m1) + Number(st.m2) + Number(st.mBeam);
      const xKm = Number.isFinite(xMeas)
        ? xMeas
        : (tot > 0 ? (Number(st.m1) * Number(st.x1) + Number(st.m2) * Number(st.x2) + Number(st.mBeam) * 3.0) / tot : NaN);
      return Number.isFinite(xKm) && Math.abs(xKm - 3.0) <= 0.05;
    }
  },
  {
    id: 'm_12_stop_dist',
    evidenceControls: ['v0', 'muK'],
    code: 'FİZ.12.2.4',
    grade: 12,
    title: 'Kısa Fren Mesafesi',
    badgeName: 'Fren Güvenliği Analisti',
    badgeIcon: '■',
    brief: 'İlk hız v₀’ı düşürüp kinetik sürtünme katsayısı μₖ’yı artırarak durma mesafesini 3,0 m veya altına indir.',
    check(st, measured) {
      const dMeas = findMetricNum(measured, 'durma mesafesi');
      const mu = Number(st.muK);
      const d = Number.isFinite(dMeas) ? dMeas : (mu > 0 ? (Number(st.v0) ** 2) / (2 * 10 * mu) : NaN);
      return Number.isFinite(d) && d > 0 && d <= 3.0;
    }
  },
  {
    id: 'm_12_efficiency',
    evidenceControls: ['system', 'theta', 'mu'],
    code: 'FİZ.12.2.6',
    grade: 12,
    title: 'Yüksek Verimli Eğik Düzlem',
    badgeName: 'Verim Optimizatörü',
    badgeIcon: 'η',
    brief: 'Eğik düzlem modunda eğim açısı ve sürtünme katsayısını optimize ederek mekanik verimi en az %90 düzeyine çıkar.',
    check(st, measured) {
      if (st.system !== 'incline') return false;
      const eMeas = findMetricNum(measured, 'verim');
      const rad = (Number(st.theta) * Math.PI) / 180;
      const sinT = Math.sin(rad);
      const eta = Number.isFinite(eMeas) ? eMeas : (sinT > 0 ? (100 * sinT) / (sinT + Number(st.mu) * Math.cos(rad)) : NaN);
      return Number.isFinite(eta) && eta >= 90;
    }
  },
  {
    id: 'm_12_young_fringe',
    evidenceControls: ['lambda', 'd', 'L'],
    code: 'FİZ.12.3.3',
    grade: 12,
    title: 'Geniş Girişim Saçakları',
    badgeName: 'Girişim Uzmanı',
    badgeIcon: '‖',
    brief: 'Dalga boyu λ, ekran uzaklığı L ve yarık aralığı d’yi düzenleyerek saçak aralığını en az 10,0 mm yap.',
    check(st, measured) {
      const dxMeas = findMetricNum(measured, 'saçak aralığı');
      const d = Number(st.d);
      const dx = Number.isFinite(dxMeas) ? dxMeas : (d > 0 ? (Number(st.lambda) * 1e-6 * Number(st.L)) / (d * 1e-3) : NaN);
      return Number.isFinite(dx) && dx >= 10.0;
    }
  },
  {
    id: 'm_12_led_blue',
    evidenceControls: ['Eg', 'voltage'],
    code: 'FİZ.12.4.4',
    grade: 12,
    title: 'Mavi–Mor LED’i Işıt',
    badgeName: 'Yarı İletken Kâşifi',
    badgeIcon: '✦',
    brief: 'Yasak enerji aralığını E_g ≥ 2,70 eV düzeyine çıkarıp ileri besleme gerilimini artırarak mavi–mor LED’i yak.',
    check(st, measured) {
      const eg = Number(st.Eg);
      if (!Number.isFinite(eg) || eg < 2.7) return false;
      const list = measured?.metrics || [];
      const ledRow = list.find((m) => String(m.label || '').toLowerCase() === 'led');
      const iMa = findMetricNum(measured, 'diyot akımı');
      if (ledRow) return String(ledRow.value || '').toLowerCase().includes('yan') && (!Number.isFinite(iMa) || iMa >= 0.5);
      return Number(st.voltage) >= eg * 0.9;
    }
  },
  {
    id: 'm_12_sc_normal',
    evidenceControls: ['material', 'tempK', 'fieldB'],
    code: 'FİZ.12.4.5',
    grade: 12,
    title: 'Kritik Sınırı Aşıp Normal Hâle Geç',
    badgeName: 'Süperiletken Analisti',
    badgeIcon: '❄',
    brief: 'Sıcaklığı veya uygulanan manyetik alanı kritik değerin üzerine çıkararak süperiletkenliği boz (direnç R > 0 Ω).',
    check(_st, measured) {
      const rMeas = findMetricNum(measured, 'elektrik direnci');
      if (Number.isFinite(rMeas)) return rMeas > 0;
      const list = measured?.metrics || [];
      const phaseRow = list.find((m) => String(m.label || '').toLowerCase().includes('faz'));
      return Boolean(phaseRow && String(phaseRow.value || '').toLowerCase().includes('normal'));
    }
  },
  {
    id: 'm_12_fission_sub',
    evidenceControls: ['reaction', 'controlRod'],
    code: 'FİZ.12.4.8',
    grade: 12,
    title: 'Kritik Altı Güvenli Reaktör',
    badgeName: 'Nükleer Kontrolcü',
    badgeIcon: '☢',
    brief: 'Fisyon tepkimesinde kontrol çubuklarını yeterince indirerek nötron çoğalma faktörünü k ≤ 0,75 düzeyine çek.',
    check(st, measured) {
      if (st.reaction !== 'fission') return false;
      const kMeas = findMetricNum(measured, 'çoğalma faktörü');
      const k = Number.isFinite(kMeas) ? kMeas : 2 * (1 - 0.72 * (Number(st.controlRod) / 100));
      return Number.isFinite(k) && k > 0 && k <= 0.75;
    }
  },
  // --- Çekirdek %100 tamamlama görevleri (+51) ---
  // 9. Sınıf (+10 → 24/24 çekirdek)
  {
    id: 'm_9_nature_power',
    code: 'FİZ.9.1.1',
    grade: 9,
    title: 'Serginin açılış cümlesi',
    badgeName: 'Doğa Gözlemcisi',
    badgeIcon: '☀',
    brief: 'İki farklı olaydan birer ölçüm ekle, üç disiplinle bağ kur ve kendi fizik tanımını yaz.',
    study: true
  },
  {
    id: 'm_9_branch_match',
    code: 'FİZ.9.1.2',
    grade: 9,
    title: 'Müzenin karışan etiketleri',
    badgeName: 'Sınıflandırıcı',
    badgeIcon: '❖',
    brief: 'Aynı dala ait iki olay ile farklı daldan bir olayı niteliklerine göre grupla ve gerekçeni yaz.',
    study: true
  },
  {
    id: 'm_9_einstein_thresh',
    code: 'FİZ.9.1.3',
    grade: 9,
    title: 'İki araştırmacı, iki yöntem',
    badgeName: 'Bilim Tarihçisi',
    badgeIcon: '✦',
    brief: 'İki bilim insanının modellerinden birer ölçüm ekle. Yöntemlerini ve bir çalışmanın etkisini değerlendir.',
    study: true
  },
  {
    id: 'm_9_radar_center',
    code: 'FİZ.9.1.4',
    grade: 9,
    title: 'Kariyer günü',
    badgeName: 'Araştırma Kâşifi',
    badgeIcon: '◎',
    brief: 'Bir kuruma soru hazırla, kaynağını değerlendir, meslek ve kaynak kartlarından birer tane çöz. Meslekle fizik arasındaki bağı açıkla.',
    study: true
  },
  {
    id: 'm_9_gravity_force',
    evidenceControls: ['force'],
    code: 'FİZ.9.2.5',
    grade: 9,
    title: 'Evrenin Uzun Menzilli Kuvveti',
    badgeName: 'Temel Kuvvetler',
    badgeIcon: '◌',
    brief: 'Gök cisimlerinin yörüngede kalmasını sağlayan temel etkileşimi (kütle çekim kuvveti) seçip özelliklerini incele.',
    check(st) {
      return st.force === 'gravity';
    }
  },
  {
    id: 'm_9_motion_map',
    evidenceControls: ['selected', 'classification'],
    code: 'FİZ.9.2.7',
    grade: 9,
    title: 'Lunapark Hareket Haritası',
    badgeName: 'Hareket Sınıflandırıcı',
    badgeIcon: '🎡',
    brief: 'Lunaparktaki 6 düzeneği tek tek inceleyip her birini doğru hareket türüyle (öteleme, dönme, titreşim veya bileşik) eşleştir.',
    check(st) {
      const map = st?.classifications || {};
      const key = {
        cable: 'otele',
        ferris: 'donme',
        windmill: 'donme',
        gondola: 'titresim',
        bungee: 'titresim',
        wheel: 'bilesik'
      };
      return Object.entries(key).every(([id, ans]) => map[id] === ans);
    }
  },
  {
    id: 'm_9_hydro_pressure',
    evidenceControls: ['depth', 'density', 'gravity'],
    code: 'FİZ.9.3.2',
    grade: 9,
    title: 'Yüksek Sıvı Basıncı',
    badgeName: 'Hidrostatik Uzmanı',
    badgeIcon: '⬓',
    brief: 'Sıvı özkütlesi, derinlik ve yerçekimini seçerek sıvı basıncını en az 150,0 kPa değerine yükselt.',
    check(st, measured) {
      const pMeas = findMetricNum(measured, 'sıvı basıncı');
      const pVal = Number.isFinite(pMeas) ? pMeas : (Number(st.density) * Number(st.gravity) * Number(st.depth)) / 1000;
      return Number.isFinite(pVal) && pVal >= 150.0;
    }
  },
  {
    id: 'm_9_buoyancy_float',
    evidenceControls: ['rhoObj', 'rhoFluid'],
    code: 'FİZ.9.3.5',
    grade: 9,
    title: 'Yüzme Koşulunu Sağla',
    badgeName: 'Arşimet Çırağı',
    badgeIcon: '⛵',
    brief: 'Cisim ve sıvı özkütlelerini ayarlayarak cismin yüzeyde yüzmesini sağla (ρ_cisim < ρ_sıvı).',
    check(st) {
      return Number(st.rhoObj) < Number(st.rhoFluid);
    }
  },
  {
    id: 'm_9_specific_heat',
    evidenceControls: ['power', 'mass', 'timeS'],
    code: 'FİZ.9.4.2',
    grade: 9,
    title: 'Suyu 50 °C’ye Isıt',
    badgeName: 'Öz Isı Gözlemcisi',
    badgeIcon: '🌡',
    brief: 'Isıtıcı gücü, kütle ve süreyi düzenleyerek yüksek öz ısılı suyun sıcaklığını en az 50,0 °C’ye çıkar.',
    check(st, measured) {
      const tMeas = findMetricNum(measured, 'su sıcaklığı');
      if (st.tempScale === '°C' && Number.isFinite(tMeas)) return tMeas >= 50.0;
      const m = Number(st.mass);
      const tC = m > 0 ? 20 + (Number(st.power) * Number(st.timeS)) / (m * 4186) : NaN;
      return Number.isFinite(tC) && tC >= 50.0;
    }
  },
  {
    id: 'm_9_radiation_space',
    evidenceControls: ['modeIdx', 'tHot'],
    code: 'FİZ.9.4.5',
    grade: 9,
    title: 'Boşlukta Isı Aktarımı',
    badgeName: 'Işıma Analisti',
    badgeIcon: '✺',
    brief: 'Maddesel ortam gerektirmeyen ışıma yoluna geçip kaynak sıcaklığını en az 800 K değerine yükselt.',
    check(st) {
      return Math.round(Number(st.modeIdx)) === 2 && Number(st.tHot) >= 800;
    }
  },
  // 10. Sınıf (+8 → 22/22 çekirdek)
  {
    id: 'm_10_energy_chain',
    evidenceControls: ['source', 'P_in', 'loadType'],
    code: 'FİZ.10.2.3',
    grade: 10,
    title: 'Yüksek Faydalı Çıkış',
    badgeName: 'Dönüşüm Mühendisi',
    badgeIcon: '⇄',
    brief: 'Kaynak, giriş gücü ve alıcı türünü seçerek zincir sonundaki faydalı güç çıkışını en az 650 W yap.',
    check(st, measured) {
      const uMeas = findMetricNum(measured, 'faydalı çıkış');
      const sEta = { hydro: 0.78, wind: 0.42, solar: 0.22 }[st.source] || 0;
      const lEta = { led: 0.8, incandescent: 0.1, heater: 0.95 }[st.loadType] || 0;
      const uVal = Number.isFinite(uMeas) ? uMeas : Number(st.P_in) * sEta * lEta;
      return Number.isFinite(uVal) && uVal >= 650;
    }
  },
  {
    id: 'm_10_clean_plant',
    evidenceControls: ['plant', 'resource', 'units'],
    code: 'FİZ.10.2.5',
    grade: 10,
    title: 'Sıfır Karbon 3000 kW',
    badgeName: 'Temiz Enerji Uzmanı',
    badgeIcon: '☘',
    brief: 'Karbon salımı sıfır olan yenilenebilir bir santralle en az 3000 kW elektrik çıkış gücü üret.',
    check(_st, measured) {
      const pOut = findMetricNum(measured, 'çıkış gücü');
      const co2 = findMetricNum(measured, 'karbon salımı');
      return Number.isFinite(pOut) && pOut >= 3000 && Number.isFinite(co2) && co2 === 0;
    }
  },
  {
    id: 'm_10_ionic_current',
    evidenceControls: ['medium', 'V', 'R'],
    code: 'FİZ.10.3.2',
    grade: 10,
    title: 'İyonik Çözeltide 4 A',
    badgeName: 'İyon Akımı Kâşifi',
    badgeIcon: '⊕',
    brief: 'Ortamı elektrolit çözeltiye çevirip gerilim ve direnci ayarlayarak devre akımını en az 4,0 A yap.',
    check(st, measured) {
      if (st.medium !== 'electrolyte') return false;
      const iMeas = findMetricNum(measured, 'akım');
      const r = Number(st.R);
      const iVal = Number.isFinite(iMeas) ? iMeas : (r > 0 ? Number(st.V) / r : NaN);
      return Number.isFinite(iVal) && iVal >= 4.0;
    }
  },
  {
    id: 'm_10_parallel_life',
    evidenceControls: ['connection', 'R'],
    code: 'FİZ.10.3.5',
    grade: 10,
    title: 'Uzun Ömürlü Pil Bağlantısı',
    badgeName: 'Batarya Tasarımcısı',
    badgeIcon: '🔋',
    brief: 'Üreteçleri paralel bağlayıp yük direncini en az 12 Ω yaparak pil tükenme süresini en üst düzeye taşı.',
    check(st) {
      return st.connection === 'parallel' && Number(st.R) >= 12;
    }
  },
  {
    id: 'm_10_rcd_no_ground',
    evidenceControls: ['fault', 'ground', 'rcd'],
    code: 'FİZ.10.3.7',
    grade: 10,
    title: 'Rölenin Bağımsız Koruması',
    badgeName: 'Kaçak Akım Uzmanı',
    badgeIcon: '🛡',
    brief: 'Yalıtım arızası varken topraklama hattını kapatıp kaçak akım rölesinin tek başına devreyi koruyup korumadığını test et.',
    check(st) {
      return Number(st.fault) === 1 && Number(st.ground) === 0 && Number(st.rcd) === 1;
    }
  },
  {
    id: 'm_10_vacuum_wave',
    evidenceControls: ['medium'],
    code: 'FİZ.10.4.3',
    grade: 10,
    title: 'Boşlukta Hangi Dalga Gider?',
    badgeName: 'Ortam Gözlemcisi',
    badgeIcon: '✧',
    brief: 'Ortamı boşluk (vakum) seçerek mekanik ve elektromanyetik dalgalar arasındaki yayılma farkını doğrula.',
    check(st) {
      return st.medium === 'vacuum';
    }
  },
  {
    id: 'm_10_free_fast_pulse',
    evidenceControls: ['scenario', 'F', 'mu1'],
    code: 'FİZ.10.4.4',
    grade: 10,
    title: 'Serbest Uçta Hızlı Atma',
    badgeName: 'Atma Analisti',
    badgeIcon: '◠',
    brief: 'Serbest uç yansımasını seçip gerilme F ve yoğunluk μ₁’i ayarlayarak tel süratini en az 20,0 m/s yap.',
    check(st, measured) {
      if (st.scenario !== 'free') return false;
      const vMeas = findMetricNum(measured, 'tel sürati');
      const mu = Number(st.mu1);
      const vVal = Number.isFinite(vMeas) ? vMeas : (mu > 0 ? Math.sqrt(Number(st.F) / mu) : NaN);
      return Number.isFinite(vVal) && vVal >= 20.0;
    }
  },
  {
    id: 'm_10_base_isolator',
    evidenceControls: ['isolator'],
    code: 'FİZ.10.4.6',
    grade: 10,
    title: 'Taban İzolatörüyle Koruma',
    badgeName: 'Deprem Mühendisi',
    badgeIcon: '🏛',
    brief: 'Sismik taban izolatörünü etkinleştirerek binalardaki en büyük rezonans büyütme oranını belirgin biçimde düşür.',
    check(st) {
      return Number(st.isolator) === 1;
    }
  },
  // 11. Sınıf (+20 → 33/33 çekirdek)
  {
    id: 'm_11_moon_slope',
    evidenceControls: ['g', 'H'],
    code: 'FİZ.11.1.2',
    grade: 11,
    title: 'Ay’da Serbest Düşme Eğimi',
    badgeName: 'Çekim Ölçer',
    badgeIcon: '☾',
    brief: 'Yerçekimi ivmesini Ay (1,62 m/s²) ve yüksekliği en az 70 m seçerek grafik eğiminin g/2 = 0,81 m/s² olduğunu doğrula.',
    check(st) {
      return Math.abs(Number(st.g) - 1.62) < 0.05 && Number(st.H) >= 70;
    }
  },
  {
    id: 'm_11_atwood_hold',
    evidenceControls: ['lawMode', 'm1', 'm2', 'muS'],
    code: 'FİZ.11.1.4',
    grade: 11,
    title: 'Atwood Düzeneğini Durdur',
    badgeName: 'Dinamik Dengeci',
    badgeIcon: '⊟',
    brief: 'İkinci yasa modunda kütleleri veya statik sürtünmeyi ayarlayarak sistemin ivmesini sıfırda tut (a ≤ 0,01 m/s²).',
    check(st, measured) {
      if (st.lawMode !== 'second') return false;
      const aMeas = findMetricNum(measured, 'ivme');
      if (Number.isFinite(aMeas)) return Math.abs(aMeas) <= 0.01;
      return Number(st.m2) <= Number(st.muS) * Number(st.m1) + 1e-6;
    }
  },
  {
    id: 'm_11_break_static',
    evidenceControls: ['fApp', 'm', 'muS', 'muK'],
    code: 'FİZ.11.1.6',
    grade: 11,
    title: 'Statik Eşiği Aşıp 5 m/s²',
    badgeName: 'Sürtünme Uzmanı',
    badgeIcon: '➔',
    brief: 'Uygulanan kuvveti statik eşiğin üzerine çıkararak bloğa en az 5,0 m/s² ivme kazandır.',
    check(st, measured) {
      const aMeas = findMetricNum(measured, 'ivme');
      const m = Number(st.m);
      const fApp = Number(st.fApp);
      const fsMax = m * 10 * Number(st.muS);
      const fk = m * 10 * Number(st.muK);
      const aVal = Number.isFinite(aMeas) ? aMeas : (m > 0 && fApp > fsMax ? (fApp - fk) / m : 0);
      return Number.isFinite(aVal) && aVal >= 5.0;
    }
  },
  {
    id: 'm_11_area_indep',
    evidenceControls: ['orient'],
    code: 'FİZ.11.1.7',
    grade: 11,
    title: 'Alan Küçülür, Sürtünme Değişmez',
    badgeName: 'Yüzey Analisti',
    badgeIcon: '▯',
    brief: 'Kütle (4 kg) ve μₖ (0,30) sabitken bloğu dar yüzeye çevir; basıncın arttığını ama sürtünmenin 11,77 N kaldığını doğrula.',
    check(st) {
      return st.orient === 'narrow' && Math.abs(Number(st.m) - 4) < 0.05 && Math.abs(Number(st.muK) - 0.3) < 0.01;
    }
  },
  {
    id: 'm_11_banked_ideal',
    evidenceControls: ['theta', 'r', 'v', 'muS'],
    code: 'FİZ.11.1.10',
    grade: 11,
    title: 'Sürtünmesiz İdeal Viraj Hızı',
    badgeName: 'Viraj Pilotu',
    badgeIcon: '⤴',
    brief: 'Sürtünmeyi sıfırlayıp (μₛ = 0) eğim açısını en az 35° yap ve araç hızını ideal viraj hızına (±0,25 m/s) ayarla.',
    check(st, measured) {
      if (Number(st.muS) > 0.001 || Number(st.theta) < 35) return false;
      const vIdealMeas = findMetricNum(measured, 'ideal hız');
      const vIdeal = Number.isFinite(vIdealMeas)
        ? vIdealMeas
        : Math.sqrt(Number(st.r) * 10 * Math.tan((Number(st.theta) * Math.PI) / 180));
      return Number.isFinite(vIdeal) && Math.abs(Number(st.v) - vIdeal) <= 0.25;
    }
  },
  {
    id: 'm_11_zero_efield',
    evidenceControls: ['q1', 'q2', 'px', 'py'],
    code: 'FİZ.11.2.2',
    grade: 11,
    title: 'Sıfır Elektrik Alan Düğümü',
    badgeName: 'Alan Avcısı',
    badgeIcon: 'E',
    brief: 'Her iki yük en az 2 µC büyüklüğündeyken işaretlerini ve test noktasını ayarlayarak bileşke elektrik alanı ≤ 0,5 yap.',
    check(st, measured) {
      if (Math.abs(Number(st.q1)) < 2 || Math.abs(Number(st.q2)) < 2) return false;
      const eMeas = findMetricNum(measured, 'bileşke alan');
      return Number.isFinite(eMeas) && Math.abs(eMeas) <= 0.5;
    }
  },
  {
    id: 'm_11_faraday_open',
    evidenceControls: ['cageIntact', 'E0'],
    code: 'FİZ.11.2.3',
    grade: 11,
    title: 'Zırhlama Bozulduğunda',
    badgeName: 'Faraday Gözlemcisi',
    badgeIcon: '⊞',
    brief: 'Dış elektrik alanı en az 40 kV/m yapıp kafesi açarak zırhlama kaybında içeri alan sızmasını gözlemle.',
    check(st) {
      return Number(st.cageIntact) === 0 && Number(st.E0) >= 40;
    }
  },
  {
    id: 'm_11_magnet_repel',
    evidenceControls: ['config', 'dist', 'mStrength'],
    code: 'FİZ.11.2.4',
    grade: 11,
    title: 'Güçlü Kutup İtmesi',
    badgeName: 'Manyetizma Kâşifi',
    badgeIcon: '🧲',
    brief: 'İtme düzenine geçip mıknatısları d ≤ 1,8 birime yaklaştır ve kutup şiddetini en az 4,0 yap.',
    check(st) {
      return st.config === 'repel' && Number(st.dist) <= 1.8 && Number(st.mStrength) >= 4;
    }
  },
  {
    id: 'm_11_wire_reverse',
    evidenceControls: ['I', 'r'],
    code: 'FİZ.11.2.5',
    grade: 11,
    title: 'Ters Akımda Güçlü Alan',
    badgeName: 'Sağ El Ustası',
    badgeIcon: '⊗',
    brief: 'Akımı negatif yöne çevirip tele yaklaşarak alan yönelimini tersle ve manyetik alan şiddetini en az 4,0 µT yap.',
    check(st, measured) {
      if (Number(st.I) >= 0) return false;
      const bMeas = findMetricNum(measured, 'manyetik alan');
      const r = Number(st.r);
      const bVal = Number.isFinite(bMeas) ? Math.abs(bMeas) : (r > 0 ? (0.2 * Math.abs(Number(st.I))) / r : NaN);
      return Number.isFinite(bVal) && bVal >= 4.0;
    }
  },
  {
    id: 'm_11_relay_close',
    evidenceControls: ['device', 'powered'],
    code: 'FİZ.11.2.7',
    grade: 11,
    title: 'Elektromanyetik Röleyi Çektir',
    badgeName: 'Röle Teknisyeni',
    badgeIcon: '⏻',
    brief: 'Düzeneği röleye çevirip bobine akım vererek kontakların yük devresini kapatmasını sağla.',
    check(st) {
      return st.device === 'relay' && Number(st.powered) === 1;
    }
  },
  {
    id: 'm_11_lorentz_zero',
    evidenceControls: ['I', 'theta'],
    code: 'FİZ.11.2.8',
    grade: 11,
    title: 'Akım Varken Sıfır Kuvvet',
    badgeName: 'Kuvvet Yönlendirici',
    badgeIcon: '∥',
    brief: 'Telden en az 2 A akım geçerken açıyı ayarlayarak manyetik kuvveti F = B·I·L·sin θ ≤ 0,05 N yap.',
    check(st, measured) {
      if (Math.abs(Number(st.I)) < 2) return false;
      const fMeas = findMetricNum(measured, 'kuvvet büyüklüğü');
      const rad = (Number(st.theta) * Math.PI) / 180;
      const fVal = Number.isFinite(fMeas) ? Math.abs(fMeas) : Math.abs(Number(st.B) * Number(st.I) * Number(st.L) * Math.sin(rad));
      return Number.isFinite(fVal) && fVal <= 0.05;
    }
  },
  {
    id: 'm_11_faraday_boost',
    evidenceControls: ['vMag', 'N', 'B0'],
    code: 'FİZ.11.2.11',
    grade: 11,
    title: 'Güçlü İndüksiyon Koşulu',
    badgeName: 'İndüksiyon Uzmanı',
    badgeIcon: 'ε',
    brief: 'Mıknatıs hızını, sarım sayısını ve alan şiddetini artırarak |v|·N·B₀ çarpımını en az 1500 düzeyine çıkar.',
    check(st) {
      return Math.abs(Number(st.vMag)) * Number(st.N) * Number(st.B0) >= 1500;
    }
  },
  {
    id: 'm_11_step_down',
    evidenceControls: ['Vp', 'Np', 'Ns'],
    code: 'FİZ.11.2.13',
    grade: 11,
    title: 'Alçaltıcı Transformatör',
    badgeName: 'Trafo Mühendisi',
    badgeIcon: '⧖',
    brief: 'Birincil gerilim en az 120 V iken sarım oranını değiştirip ikincil etkin gerilimi 40,0 V veya altına indir.',
    check(st, measured) {
      if (Number(st.Vp) < 120) return false;
      const vMeas = findMetricNum(measured, 'ikincil gerilim');
      const np = Number(st.Np);
      const vs = Number.isFinite(vMeas) ? vMeas : (np > 0 ? Number(st.Vp) * (Number(st.Ns) / np) : NaN);
      return Number.isFinite(vs) && vs > 0 && vs <= 40.0;
    }
  },
  {
    id: 'm_11_illuminance',
    evidenceControls: ['I', 'd', 'alpha'],
    code: 'FİZ.11.3.1',
    grade: 11,
    title: '400 Lüks Çalışma Masası',
    badgeName: 'Aydınlatma Uzmanı',
    badgeIcon: '💡',
    brief: 'Işık şiddeti, uzaklık ve düşme açısını ayarlayarak yüzey aydınlanmasını en az 400 lx düzeyine çıkar.',
    check(st, measured) {
      const eMeas = findMetricNum(measured, 'aydınlanma');
      const d = Number(st.d);
      const rad = (Number(st.alpha) * Math.PI) / 180;
      const eVal = Number.isFinite(eMeas) ? eMeas : (d > 0 ? (Number(st.I) * Math.cos(rad)) / (d * d) : NaN);
      return Number.isFinite(eVal) && eVal >= 400.0;
    }
  },
  {
    id: 'm_11_plane_mirror',
    evidenceControls: ['thetaI'],
    code: 'FİZ.11.3.2',
    grade: 11,
    title: '60° Yansıma Yasası',
    badgeName: 'Ayna Gözlemcisi',
    badgeIcon: '⟋',
    brief: 'Gelme açısını 60° ± 1° konumuna getirerek yansıma açısının da eşit olduğunu (toplam 120° açıklık) doğrula.',
    check(st) {
      return Math.abs(Number(st.thetaI) - 60) <= 1;
    }
  },
  {
    id: 'm_11_convex_mirror',
    evidenceControls: ['mirrorType', 'fMag'],
    code: 'FİZ.11.3.3',
    grade: 11,
    title: 'Geniş Odaklı Tümsek Ayna',
    badgeName: 'Küresel Optikçi',
    badgeIcon: ')',
    brief: 'Tümsek ayna türüne geçip odak uzaklığını en az 2,4 m yaparak sanal odak ve R = 2f ilişkisini incele.',
    check(st) {
      return st.mirrorType === 'convex' && Number(st.fMag) >= 2.4;
    }
  },
  {
    id: 'm_11_apparent_shift',
    evidenceControls: ['medium', 'hReal', 'nObs'],
    code: 'FİZ.11.3.6',
    grade: 11,
    title: 'Büyük Görünür Kayma',
    badgeName: 'Kırılma Analisti',
    badgeIcon: '⇅',
    brief: 'Kırıcı ortamı ve gerçek derinliği değiştirerek görünür düşey kaymayı en az 1,50 m düzeyine çıkar.',
    check(_st, measured) {
      const sMeas = findMetricNum(measured, 'düşey kayma');
      return Number.isFinite(sMeas) && sMeas >= 1.5;
    }
  },
  {
    id: 'm_11_fiber_leak',
    evidenceControls: ['nCore', 'nClad', 'alphaIn'],
    code: 'FİZ.11.3.7',
    grade: 11,
    title: 'Fiberde Tam Yansıma Sınırı',
    badgeName: 'Fotonik Mühendisi',
    badgeIcon: '⤭',
    brief: 'Çekirdek–kılıf indis farkını daraltıp giriş açısını artırarak duvar açısını sınır açısının altına düşür (ışık sızması).',
    check(_st, measured) {
      const list = measured?.metrics || [];
      const row = list.find((m) => String(m.label || '').toLowerCase().includes('tam yansıma koşulu'));
      if (row) return !String(row.value || '').toLowerCase().includes('sağlandı');
      const crit = findMetricNum(measured, 'sınır açısı');
      const wall = findMetricNum(measured, 'duvar açısı');
      return Number.isFinite(crit) && Number.isFinite(wall) && wall < crit;
    }
  },
  {
    id: 'm_11_prism_high_n',
    evidenceControls: ['layout', 'n'],
    code: 'FİZ.11.3.8',
    grade: 11,
    title: 'Tek Prizmada Güçlü Sapma',
    badgeName: 'Prizma Kâşifi',
    badgeIcon: '△',
    brief: 'Tek prizma düzenine geçip kırılma indisini en az 1,65 yaparak ışın sapmasının artışını gözlemle.',
    check(st) {
      return st.layout === 'single' && Number(st.n) >= 1.65;
    }
  },
  {
    id: 'm_11_lens_2f',
    evidenceControls: ['lensType', 'fMag', 'dObj'],
    code: 'FİZ.11.3.10',
    grade: 11,
    title: '2f’de Eşit Boylu Görüntü',
    badgeName: 'Mercek Ustası',
    badgeIcon: '⬭',
    brief: 'İnce kenarlı mercekte cismi 2f merkezine yerleştirerek gerçek, ters ve eşit boylu görüntü oluştur (|d_g − d_c| ≤ 0,35 m).',
    check(st, measured) {
      if (st.lensType !== 'convex') return false;
      const diMeas = findMetricNum(measured, 'görüntü uzaklığı');
      const f = Number(st.fMag);
      const doVal = Number(st.dObj);
      const di = Number.isFinite(diMeas) ? diMeas : (doVal > f ? (f * doVal) / (doVal - f) : NaN);
      return Number.isFinite(di) && di > 0 && Math.abs(di - doVal) <= 0.35;
    }
  },
  // 12. Sınıf (+13 → 27/27 çekirdek)
  {
    id: 'm_12_inelastic_mom',
    evidenceControls: ['mode', 'm1', 'v0'],
    code: 'FİZ.12.1.4',
    grade: 12,
    title: 'Kenetlenen Çarpışmada 30 kg·m/s',
    badgeName: 'Çarpışma Analisti',
    badgeIcon: '💥',
    brief: 'Merkezi esnek olmayan çarpışmayı seçip kütle ve ilk hızla başlangıç momentumunu en az 30,0 kg·m/s yap.',
    check(st) {
      return st.mode === 'central_inelastic' && Number(st.m1) * Number(st.v0) >= 30.0;
    }
  },
  {
    id: 'm_12_ang_spinup',
    evidenceControls: ['r', 'm', 'L'],
    code: 'FİZ.12.1.6',
    grade: 12,
    title: 'Buz Patencisi Hızlanması',
    badgeName: 'Açısal Momentum',
    badgeIcon: '↻',
    brief: 'Kütleleri dönme eksenine yaklaştırarak eylemsizlik momentini küçült ve dönme hızını en az 4,0 rad/s yap.',
    check(_st, measured) {
      const wMeas = findMetricNum(measured, 'dönme hızı');
      return Number.isFinite(wMeas) && wMeas >= 4.0;
    }
  },
  {
    id: 'm_12_hooke_energy',
    evidenceControls: ['k', 'x'],
    code: 'FİZ.12.2.2',
    grade: 12,
    title: 'Yayda 20 Joule Depola',
    badgeName: 'Hooke Ustası',
    badgeIcon: '⦚',
    brief: 'Yay sabiti k ve uzama/sıkışma miktarı x ile depolanan esneklik enerjisini Eₚ = ½kx² ≥ 20,0 J yap.',
    check(st, measured) {
      const eMeas = findMetricNum(measured, 'depolanan');
      const ep = Number.isFinite(eMeas) ? eMeas : 0.5 * Number(st.k) * Number(st.x) ** 2;
      return Number.isFinite(ep) && ep >= 20.0;
    }
  },
  {
    id: 'm_12_mech_energy',
    evidenceControls: ['h0', 'm', 'surtunme'],
    code: 'FİZ.12.2.5',
    grade: 12,
    title: 'Korunumlu 120 J Sistem',
    badgeName: 'Enerji Muhafızı',
    badgeIcon: 'E',
    brief: 'Sürtünmeyi kapalı tutup yükseklik ve kütleyi artırarak toplam mekanik enerjiyi en az 120,0 J yap.',
    check(st, measured) {
      if (st.surtunme !== 'yok') return false;
      const eMeas = findMetricNum(measured, 'mekanik enerji');
      const eVal = Number.isFinite(eMeas) ? eMeas : Number(st.m) * 10 * Number(st.h0);
      return Number.isFinite(eVal) && eVal >= 120.0;
    }
  },
  {
    id: 'm_12_diffraction_low',
    evidenceControls: ['w', 'v', 'freq'],
    code: 'FİZ.12.3.1',
    grade: 12,
    title: 'Kırınımı Bastır',
    badgeName: 'Kırınım Gözlemcisi',
    badgeIcon: '⦀',
    brief: 'Yarık genişliğini artırıp dalga boyunu küçülterek λ/w oranını 0,25 veya altına indir.',
    check(st, measured) {
      const rMeas = findMetricNum(measured, 'dalga boyu / yarık');
      const f = Number(st.freq);
      const w = Number(st.w);
      const ratio = Number.isFinite(rMeas) ? rMeas : (f > 0 && w > 0 ? Number(st.v) / (f * w) : NaN);
      return Number.isFinite(ratio) && ratio > 0 && ratio <= 0.25;
    }
  },
  {
    id: 'm_12_nodal_line',
    evidenceControls: ['px', 'py', 'd', 'v', 'freq'],
    code: 'FİZ.12.3.2',
    grade: 12,
    title: 'Yıkıcı Girişim Düğümü',
    badgeName: 'Düğüm Avcısı',
    badgeIcon: '✕',
    brief: 'Gözlem noktasını veya dalga parametrelerini ayarlayarak Δs/λ oranını buçuklu bir değere (n + 0,5 ± 0,06) getir.',
    check(_st, measured) {
      const ratio = findMetricNum(measured, 'oran');
      return Number.isFinite(ratio) && Math.abs((ratio - Math.floor(ratio)) - 0.5) <= 0.06;
    }
  },
  {
    id: 'm_12_single_slit',
    evidenceControls: ['lambda', 'w', 'L'],
    code: 'FİZ.12.3.4',
    grade: 12,
    title: '40 mm Merkezî Saçak',
    badgeName: 'Tek Yarık Uzmanı',
    badgeIcon: '▮',
    brief: 'Yarığı daraltıp dalga boyu ve ekran uzaklığını artırarak merkezî aydınlık saçak genişliğini en az 40,0 mm yap.',
    check(st, measured) {
      const cMeas = findMetricNum(measured, 'merkezî saçak');
      const w = Number(st.w);
      const cw = Number.isFinite(cMeas) ? cMeas : (w > 0 ? (2 * Number(st.lambda) * 1e-6 * Number(st.L)) / (w * 1e-3) : NaN);
      return Number.isFinite(cw) && cw >= 40.0;
    }
  },
  {
    id: 'm_12_em_ionizing',
    evidenceControls: ['spektrumBand'],
    code: 'FİZ.12.3.5',
    grade: 12,
    title: 'Yüksek Enerjili Tayf Bandı',
    badgeName: 'Tayf Gözlemcisi',
    badgeIcon: 'γ',
    brief: 'Elektromanyetik tayfta en yüksek foton enerjili iyonlaştırıcı bantlardan birine (X-ışını veya gama) geç.',
    check(st) {
      return st.spektrumBand === 'xisin' || st.spektrumBand === 'gama';
    }
  },
  {
    id: 'm_12_rgb_yellow',
    evidenceControls: ['viewMode', 'rPct', 'gPct', 'bPct'],
    code: 'FİZ.12.3.6',
    grade: 12,
    title: 'Işıkla Sarı Renk Üret',
    badgeName: 'Renk Karıştırıcı',
    badgeIcon: '◐',
    brief: 'RGB karışım moduna geçip kırmızı ve yeşili ≥ %85, maviyi ≤ %10 yaparak toplamsal sarı ışığı oluştur.',
    check(st) {
      return st.viewMode === 'rgb' && Number(st.rPct) >= 85 && Number(st.gPct) >= 85 && Number(st.bPct) <= 10;
    }
  },
  {
    id: 'm_12_non_ionizing_med',
    evidenceControls: ['device'],
    code: 'FİZ.12.3.7',
    grade: 12,
    title: 'Radyasyonsuz Görüntüleme',
    badgeName: 'Tıbbi Fizik Kâşifi',
    badgeIcon: '✚',
    brief: 'İyonlaştırıcı radyasyon kullanmayan bir tıbbi görüntüleme cihazı (MRG veya ultrason) seçip çalışma ilkesini incele.',
    check(st) {
      return st.device === 'mri' || st.device === 'ultrasound';
    }
  },
  {
    id: 'm_12_photo_door',
    evidenceControls: ['uygulama', 'engelKonum'],
    code: 'FİZ.12.4.3',
    grade: 12,
    title: 'Fotosel Kapıyı Açtır',
    badgeName: 'Fotosel Mühendisi',
    badgeIcon: '🚪',
    brief: 'Otomatik kapı uygulamasında engeli ışın demetinin önüne (|x| ≤ 0,4) getirerek fotosel akımını kes.',
    check(st) {
      return st.uygulama === 'kapi' && Math.abs(Number(st.engelKonum)) <= 0.4;
    }
  },
  {
    id: 'm_12_lepton_pick',
    evidenceControls: ['particle'],
    code: 'FİZ.12.4.6',
    grade: 12,
    title: 'Temel Leptonu Bul',
    badgeName: 'Standart Model',
    badgeIcon: 'e⁻',
    brief: 'Kuarklardan oluşmayan, bilinen alt yapısı bulunmayan temel leptonu (elektron) seçip özelliklerini incele.',
    check(st) {
      return st.particle === 'electron';
    }
  },
  {
    id: 'm_12_lithium_ion',
    evidenceControls: ['atom', 'charge'],
    code: 'FİZ.12.4.7',
    grade: 12,
    title: 'Lityum Katyonu Oluştur',
    badgeName: 'Atom Mimarı',
    badgeIcon: '⚛',
    brief: 'Üç protonlu lityum atomunu seçip bir elektron kopararak +1 yüklü Li⁺ iyonu hâline getir.',
    check(st) {
      return st.atom === 'li' && st.charge === 'positive';
    }
  },
  // --- Ek ve zenginleştirme %100 tamamlama görevleri (+41 → 148/148) ---
  // 9. Sınıf (+9 → 33/33)
  {
    id: 'm_9_method_len',
    evidenceControls: ['hypothesis', 'length', 'mass', 'angle', 'resolution'],
    code: 'FİZ.9.1.1-yontem',
    grade: 9,
    title: 'Kontrollü Sarkaç Deneyi',
    badgeName: 'Yöntem Uzmanı',
    badgeIcon: '⧖',
    brief: '“İp boyu arttıkça periyot artar” hipotezini seç; kütle (1 kg) ve açıyı (12°) sabit tutup ip boyunu artırarak periyodu T ≥ 2,80 s yap.',
    check(st, measured) {
      if (st.hypothesis !== 'length') return false;
      if (Math.abs(Number(st.mass) - 1) > 0.05 || Math.abs(Number(st.angle) - 12) > 0.5) return false;
      const tMeas = findMetricNum(measured, 'ölçülen periyot');
      const tVal = Number.isFinite(tMeas) ? tMeas : 2 * Math.PI * Math.sqrt(Number(st.length) / 10);
      return Number.isFinite(tVal) && tVal >= 2.80;
    }
  },
  {
    id: 'm_9_vec3_scale',
    evidenceControls: ['k1', 'angA', 'k2', 'angB', 'k3', 'angC'],
    code: 'FİZ.9.2.4-zengin',
    grade: 9,
    title: 'Üç Ölçekli Vektörü Hizala',
    badgeName: 'Vektör Sentezcisi',
    badgeIcon: '⇒',
    brief: 'Ölçek çarpanları (k₁, k₂, k₃) ve açıları ayarlayarak üç vektörün bileşkesini |R⃗| ≥ 18,0 br düzeyine çıkar.',
    check(_st, measured) {
      const rMeas = findMetricNum(measured, 'bileşke |r');
      return Number.isFinite(rMeas) && rMeas >= 18.0;
    }
  },
  {
    id: 'm_9_utube_tall',
    evidenceControls: ['h1', 'rho1', 'rho2'],
    code: 'FİZ.9.3.2-uboru',
    grade: 9,
    title: 'U-Borusunda Yüksek Sütun',
    badgeName: 'Sıvı Dengecisi',
    badgeIcon: '⊔',
    brief: 'Sol kol yüksekliği h₁ ile özkütleleri (ρ₁, ρ₂) ayarlayarak sağ koldaki sıvı sütununu en az 45,0 cm düzeyine çıkar.',
    check(st, measured) {
      const h2Meas = findMetricNum(measured, 'sağ kol yüksekliği');
      const r2 = Number(st.rho2);
      const h2 = Number.isFinite(h2Meas) ? h2Meas : (r2 > 0 ? (Number(st.h1) * Number(st.rho1)) / r2 : NaN);
      return Number.isFinite(h2) && h2 >= 45.0;
    }
  },
  {
    id: 'm_9_mano_closed',
    evidenceControls: ['mode', 'fluid', 'pGas'],
    code: 'FİZ.9.3.4-manometre',
    grade: 9,
    title: 'Vakumlu Manometrede 100 cm',
    badgeName: 'Manometre Ustası',
    badgeIcon: '⍊',
    brief: 'Kapalı uçlu (vakumlu) cıvalı manometreye geçip gaz basıncını artırarak seviye farkını Δh ≥ 100,0 cm yap.',
    check(st, measured) {
      if (st.mode !== 'closed' || st.fluid !== 'hg') return false;
      const dhMeas = findMetricNum(measured, 'seviye farkı');
      const dh = Number.isFinite(dhMeas) ? dhMeas : ((Number(st.pGas) * 1000) / (13600 * 10)) * 100;
      return Number.isFinite(dh) && dh >= 100.0;
    }
  },
  {
    id: 'm_9_overflow_tether',
    evidenceControls: ['mode', 'rhoObj', 'rhoFluid'],
    code: 'FİZ.9.3.5-tasirma',
    grade: 9,
    title: 'Tabana Bağlı Hafif Cisim',
    badgeName: 'Taşırma Analisti',
    badgeIcon: '⚓',
    brief: 'Tabana iple bağlı moda geçip ρ_cisim ≤ 600 kg/m³ ve ρ_sıvı ≥ 1200 kg/m³ yaparak kaldırmanın ağırlığı belirgin aşmasını sağla.',
    check(st) {
      return st.mode === 'tethered' && Number(st.rhoObj) <= 600 && Number(st.rhoFluid) >= 1200;
    }
  },
  {
    id: 'm_9_sub_fish_float',
    evidenceControls: ['model', 'depth', 'waterRho'],
    code: 'FİZ.9.3.5-zengin',
    grade: 9,
    title: 'Derin Suda Hava Kesesi',
    badgeName: 'Dalış Mühendisi',
    badgeIcon: '◈',
    brief: 'Balık (esnek hava kesesi) modeline geçip derinliği artırarak dış basıncı en az 2,90 atm düzeyine çıkar.',
    check(st, measured) {
      if (st.model !== 'fish') return false;
      const pMeas = findMetricNum(measured, 'dış basınç');
      const pAtm = Number.isFinite(pMeas) ? pMeas : 1 + (Number(st.waterRho) * 10 * Number(st.depth)) / 101325;
      return Number.isFinite(pAtm) && pAtm >= 2.90;
    }
  },
  {
    id: 'm_9_roof_lift',
    evidenceControls: ['scene', 'vAir', 'camber', 'rhoAir'],
    code: 'FİZ.9.3.7-kanat',
    grade: 9,
    title: 'Fırtınada Çatı Kaldırma Etkisi',
    badgeName: 'Aerodinamik Kâşifi',
    badgeIcon: '⌃',
    brief: 'Fırtınada ev çatısı sahnesine geçip hava hızını ve eğriliği artırarak basınç farkını en az 900 Pa düzeyine çıkar.',
    check(st, measured) {
      if (st.scene !== 'roof') return false;
      const dpMeas = findMetricNum(measured, 'basınç farkı');
      return Number.isFinite(dpMeas) && dpMeas >= 900;
    }
  },
  {
    id: 'm_9_ice_zero_eq',
    evidenceControls: ['mWater', 'tWater', 'mIce', 'tIce'],
    code: 'FİZ.9.4.4-buzsu',
    grade: 9,
    title: '0 °C Buz–Su Denge Platosu',
    badgeName: 'Faz Dengesi Ustası',
    badgeIcon: '❅',
    brief: 'Buz ve su kütleleri ile ilk sıcaklıklarını ayarlayarak karışımın ısıl denge sıcaklığını tam 0,0 °C (±0,1 °C) noktasında tut.',
    check(_st, measured) {
      const td = findMetricNum(measured, 'denge sıcaklığı');
      return Number.isFinite(td) && Math.abs(td) <= 0.1;
    }
  },
  {
    id: 'm_9_insul_uval',
    evidenceControls: ['mat', 'insCm'],
    code: 'FİZ.9.4.6-zengin',
    grade: 9,
    title: 'Pasif Ev Yalıtım Hedefi',
    badgeName: 'Yalıtım Mimarı',
    badgeIcon: '▤',
    brief: 'Düşük iletkenlikli yalıtım malzemesi ve yeterli kalınlık seçerek duvarın U-değerini ≤ 0,18 W/(m²·K) düzeyine indir.',
    check(_st, measured) {
      const uMeas = findMetricNum(measured, 'u-değeri');
      return Number.isFinite(uMeas) && uMeas > 0 && uMeas <= 0.18;
    }
  },
  // 10. Sınıf (+12 → 34/34)
  {
    id: 'm_10_jupiter_drop',
    evidenceControls: ['planet', 'h'],
    code: 'FİZ.11.1.2-zengin',
    grade: 11,
    title: 'Jüpiter’de Hızlı Düşüş',
    badgeName: 'Gezegen Pilotu',
    badgeIcon: '♃',
    brief: 'Jüpiter’i (g = 24,79 m/s²) seçip yüksekliği azaltarak düşme süresini t ≤ 0,80 s düzeyine indir.',
    check(st, measured) {
      if (st.planet !== 'jupiter') return false;
      const tMeas = findMetricNum(measured, 'düşme süresi');
      const tVal = Number.isFinite(tMeas) ? tMeas : Math.sqrt((2 * Number(st.h)) / 24.79);
      return Number.isFinite(tVal) && tVal > 0 && tVal <= 0.80;
    }
  },
  {
    id: 'm_10_brake_ice',
    evidenceControls: ['surface', 'v0', 'tReact'],
    code: 'FİZ.10.1.3-fren',
    grade: 10,
    title: 'Buzlu Yolda Durma Riski',
    badgeName: 'Yol Güvenliği Uzmanı',
    badgeIcon: '⚠',
    brief: 'Buzlu yol yüzeyine geçip ilk hız (v₀ ≥ 20 m/s) ve tepki süresini ayarlayarak toplam durma yolunun 100 m’yi aşmasını gözlemle.',
    check(st, measured) {
      if (st.surface !== 'ice' || Number(st.v0) < 20) return false;
      const dMeas = findMetricNum(measured, 'toplam durma yolu');
      return Number.isFinite(dMeas) && dMeas >= 100.0;
    }
  },
  {
    id: 'm_10_wire_high_r',
    evidenceControls: ['material', 'length', 'area'],
    code: 'FİZ.10.3.3-direnc',
    grade: 10,
    title: 'Yüksek Dirençli Tel Tasarla',
    badgeName: 'Özdirenç Ustası',
    badgeIcon: '∿',
    brief: 'Malzemeyi, tel boyunu ve kesit alanını değiştirerek en az 40 Ω dirençli bir tel tasarla.',
    check(_st, measured) {
      const rMeas = findMetricNum(measured, 'tel direnci');
      return Number.isFinite(rMeas) && rMeas >= 40.0;
    }
  },
  {
    id: 'm_10_ntc_drop',
    evidenceControls: ['mat', 'tempC'],
    code: 'FİZ.10.3.3-zengin',
    grade: 10,
    title: 'Isındıkça Azalan NTC Direnç',
    badgeName: 'Termistör Kâşifi',
    badgeIcon: '↘',
    brief: 'Negatif sıcaklık katsayılı karbon (NTC) dirence geçip sıcaklığı yükselterek bağıl değişimi ΔR/R₀ ≤ −8,0% yap.',
    check(st, measured) {
      if (st.mat !== 'carbon') return false;
      const pct = findMetricNum(measured, 'değişim');
      return Number.isFinite(pct) && pct <= -8.0;
    }
  },
  {
    id: 'm_10_lamp_parallel_p',
    evidenceControls: ['topology', 'switchState', 'voltage', 'lampR'],
    code: 'FİZ.10.3.4-lamba',
    grade: 10,
    title: 'Paralel Lambalarda 120 W',
    badgeName: 'Aydınlatma Mimarı',
    badgeIcon: '☀',
    brief: 'Anahtar kapalıyken paralel bağlantıya geçip gerilim ve lamba direncini ayarlayarak toplam gücü en az 120,0 W yap.',
    check(st, measured) {
      if (st.topology !== 'parallel' || st.switchState !== 'closed') return false;
      const pMeas = findMetricNum(measured, 'toplam güç');
      return Number.isFinite(pMeas) && pMeas >= 120.0;
    }
  },
  {
    id: 'm_10_meter_fault_v',
    evidenceControls: ['wiring'],
    code: 'FİZ.10.3.4-olcum',
    grade: 10,
    title: 'Seri Voltmetre Hatasını Gör',
    badgeName: 'Ölçüm Denetçisi',
    badgeIcon: 'V',
    brief: 'Voltmetreyi seri bağla. Lamba parlaklığını ve güç ölçümünü doğru bağlantıyla karşılaştır.',
    check(st, measured) {
      return st.wiring === 'voltmeter_series' && measured.lampPowerW <= 0.05;
    }
  },
  {
    id: 'm_10_wheatstone_new',
    evidenceControls: ['r1', 'r2', 'r3', 'rx'],
    code: 'FİZ.10.3.4-zengin',
    grade: 10,
    title: 'Wheatstone Köprüsünü Dengele',
    badgeName: 'Köprü Kalibratörü',
    badgeIcon: '◇',
    brief: 'Bilinmeyen direnci Rₓ ≥ 45 Ω yap ve diğer kol dirençlerini ayarlayarak galvanometre akımını sıfırla (|I_G| ≤ 0,2 mA).',
    check(st, measured) {
      if (Number(st.rx) < 45) return false;
      const ig = findMetricNum(measured, 'galvanometre');
      return Number.isFinite(ig) && Math.abs(ig) <= 0.2;
    }
  },
  {
    id: 'm_10_max_power_emf',
    evidenceControls: ['emf', 'rInt', 'rLoad'],
    code: 'FİZ.10.3.5-zengin',
    grade: 10,
    title: 'Maksimum Güç Aktarımı',
    badgeName: 'Kaynak Optimizatörü',
    badgeIcon: 'ε',
    brief: 'En az 20 V değerinde bir üreteç seç. İç direnci sabit tutarak yüke en fazla güç aktaran yük direncini bul. Bu ayarda en az 50 W elde et.',
    check(st, measured) {
      if (Number(st.emf) < 20 || Math.abs(Number(st.rLoad) - Number(st.rInt)) > 0.05) return false;
      const pLoad = findMetricNum(measured, 'yük gücü');
      return Number.isFinite(pLoad) && pLoad >= 50.0;
    }
  },
  {
    id: 'm_10_sound_vacuum',
    evidenceControls: ['signal', 'mediumA', 'mediumB'],
    code: 'FİZ.10.4.4-ortam',
    grade: 10,
    title: 'Boşlukta Sessizlik Testi',
    badgeName: 'Akustik Gözlemcisi',
    badgeIcon: '⊘',
    brief: 'Ses darbesi seçiliyken kanallardan birinin ortamını vakum yaparak sesin maddesel ortam olmadan yayılamadığını test et.',
    check(st) {
      return st.signal === 'sound' && (st.mediumA === 'vacuum' || st.mediumB === 'vacuum');
    }
  },
  {
    id: 'm_10_pulse_cancel',
    evidenceControls: ['dir1', 'dir2', 'amp1', 'amp2'],
    code: 'FİZ.10.4.4-girisim',
    grade: 10,
    title: 'Tam Yıkıcı Atma Girişimi',
    badgeName: 'Süperpozisyon Ustası',
    badgeIcon: '—',
    brief: 'İki atmayı zıt yönlü ve eşit genlikli ayarlayarak çakışma anındaki tepe değerini ≤ 0,05 m yap (anlık sönümleme).',
    check(st, measured) {
      if (st.dir1 === st.dir2) return false;
      const peak = findMetricNum(measured, 'çakışma tepe değeri');
      return Number.isFinite(peak) && Math.abs(peak) <= 0.05;
    }
  },
  {
    id: 'm_10_fork_resonance',
    evidenceControls: ['expMode', 'freq1', 'freq2'],
    code: 'FİZ.10.4.6-ses',
    grade: 10,
    title: 'Yüksek Frekansta Rezonans',
    badgeName: 'Rezonans Uzmanı',
    badgeIcon: '♫',
    brief: 'Rezonans modunda iki diyapazonun frekansını da 500 Hz üzerine çıkar. Aralarındaki fark en çok 10 Hz olsun.',
    check(st) {
      const f1 = Number(st.freq1);
      const f2 = Number(st.freq2);
      return st.expMode === 'resonance' && f1 > 500 && f2 > 500 && Math.abs(f1 - f2) <= 10;
    }
  },
  {
    id: 'm_10_string_harm3',
    evidenceControls: ['mat', 'length', 'tension', 'harmonic'],
    code: 'FİZ.10.4.6-zengin',
    grade: 10,
    title: 'Üst Harmonikle 800 Hz',
    badgeName: 'Armonik Mühendisi',
    badgeIcon: '♬',
    brief: 'En az 3. harmoniği seçip tel boyu, gerilme veya malzemeyi ayarlayarak titreşim frekansını en az 800,0 Hz yap.',
    check(st, measured) {
      if (Number(st.harmonic) < 3) return false;
      const fMeas = findMetricNum(measured, 'frekans');
      return Number.isFinite(fMeas) && fMeas >= 800.0;
    }
  },
  // 11. Sınıf (+14 → 48/48)
  {
    id: 'm_11_air_drag_feather',
    evidenceControls: ['vacuum', 'H', 'planet'],
    code: 'FİZ.11.1.1-vakum',
    grade: 11,
    title: 'Hava Direncinin Etkisi',
    badgeName: 'Galileo Gözlemcisi',
    badgeIcon: '⤓',
    brief: 'Tüpü hava dolu moda alarak bilye ile tüyün düşme süreleri arasında en az 0,50 s fark oluştuğunu gözlemle.',
    check(st, measured) {
      if (Number(st.vacuum) !== 0) return false;
      const dt = findMetricNum(measured, 'süre farkı');
      return Number.isFinite(dt) && Math.abs(dt) >= 0.50;
    }
  },
  {
    id: 'm_11_vert_apex',
    evidenceControls: ['v0', 'h0', 'g'],
    code: 'FİZ.11.1.2-dusey',
    grade: 11,
    title: '70 Metre Tepe Yüksekliği',
    badgeName: 'Zirve Hesaplayıcı',
    badgeIcon: '↑',
    brief: 'İlk hız, çıkış yüksekliği veya yerçekimi ivmesini ayarlayarak en yüksek noktayı h_maks ≥ 70,0 m düzeyine çıkar.',
    check(_st, measured) {
      const hMax = findMetricNum(measured, 'en yüksek nokta');
      return Number.isFinite(hMax) && hMax >= 70.0;
    }
  },
  {
    id: 'm_11_elev_weightless',
    evidenceControls: ['motionDir', 'a'],
    code: 'FİZ.11.1.5-asansor',
    grade: 11,
    title: 'Asansörde Ağırlıksızlık Hissi',
    badgeName: 'Eylemsizlik Kâşifi',
    badgeIcon: '⇅',
    brief: 'İvmeyi serbest düşmeye yaklaştırarak baskülün ölçtüğü görünür ağırlığı ≤ 25,0 N düzeyine indir.',
    check(_st, measured) {
      const wApp = findMetricNum(measured, 'görünür ağırlık');
      return Number.isFinite(wApp) && wApp >= 0 && wApp <= 25.0;
    }
  },
  {
    id: 'm_11_conical_fast',
    evidenceControls: ['L', 'omega'],
    code: 'FİZ.11.1.9-konik',
    grade: 11,
    title: 'Geniş Açılı Konik Sarkaç',
    badgeName: 'Konik Dinamikçi',
    badgeIcon: '◬',
    brief: 'En az 75° koni açısı elde et. Hangi ayarı değiştirdiğini ve ölçtüğün açıyı kaydet.',
    check(_st, measured) {
      const th = findMetricNum(measured, 'koni açısı');
      return Number.isFinite(th) && th >= 75.0;
    }
  },
  {
    id: 'm_11_rotor_slip',
    evidenceControls: ['r', 'omega', 'mu'],
    code: 'FİZ.11.1.9-silindir',
    grade: 11,
    title: 'Silindirde Kritik Kayma Sınırı',
    badgeName: 'Rotor Analisti',
    badgeIcon: '◎',
    brief: 'Bir tutunma ve bir kayma durumu kaydet. İki deneme arasında yalnızca bir ayarı değiştir.',
    compare: {
      outcome: measured => measured.slipping,
      next: slipping => slipping ? 'Kayma kaydedildi. Şimdi tutunmayı dene.' : 'Tutunma kaydedildi. Şimdi kaymayı dene.'
    }
  },
  {
    id: 'm_11_flat_curve_skid',
    evidenceControls: ['r', 'v', 'mu'],
    code: 'FİZ.11.1.10-yatay',
    grade: 11,
    title: 'Yatay Viraj Güvenlik Sınırı',
    badgeName: 'Sürüş Fizikçisi',
    badgeIcon: '↷',
    brief: 'Bir güvenli dönüş ve bir savrulma durumu kaydet. İki deneme arasında yalnızca bir ayarı değiştir.',
    compare: {
      outcome: measured => measured.skidding,
      next: skidding => skidding ? 'Savrulma kaydedildi. Şimdi güvenli dönüşü dene.' : 'Güvenli dönüş kaydedildi. Şimdi savrulmayı dene.'
    }
  },
  {
    id: 'm_11_banked_high_vmax',
    evidenceControls: ['radius', 'angle', 'muS'],
    code: 'FİZ.11.1.10-zengin',
    grade: 11,
    title: '160 km/h Güvenli Otoyol Virajı',
    badgeName: 'Viraj Mühendisi',
    badgeIcon: '⤴',
    brief: 'Yarıçap, eğim açısı ve statik sürtünme katsayısını artırarak güvenli azami hızı v_maks ≥ 160,0 km/h yap.',
    check(_st, measured) {
      const vMax = findMetricNum(measured, 'maks. hız');
      return Number.isFinite(vMax) && vMax >= 160.0;
    }
  },
  {
    id: 'm_11_curie_phase',
    evidenceControls: ['mat', 'tempC'],
    code: 'FİZ.11.2.4-zengin',
    grade: 11,
    title: 'Curie Sıcaklığını Aş',
    badgeName: 'Faz Geçişi Kâşifi',
    badgeIcon: '♨',
    brief: 'Demir veya nikelin sıcaklığını Curie sıcaklığının (T_c) üzerine çıkararak ferromanyetik fazdan paramanyetik faza geç.',
    check(st, measured) {
      if (st.mat !== 'ferro' && st.mat !== 'nickel') return false;
      const list = measured?.metrics || [];
      const row = list.find((m) => String(m.label || '').toLocaleLowerCase('tr-TR').includes('aktif faz'));
      if (row) return String(row.value || '').toLocaleLowerCase('tr-TR').includes('para');
      return Number(st.tempC) > (st.mat === 'nickel' ? 358 : 770);
    }
  },
  {
    id: 'm_11_parallel_repel',
    evidenceControls: ['I1', 'I2', 'd', 'L'],
    code: 'FİZ.11.2.8-paralel',
    grade: 11,
    title: 'Zıt Akımlarda 2 mN İtme',
    badgeName: 'Ampère Ustası',
    badgeIcon: '⇄',
    brief: 'İki telden zıt yönlü akımlar (I₁·I₂ < 0) geçirip mesafeyi daraltarak toplam itme kuvvetini en az 2,00 mN yap.',
    check(st, measured) {
      if (Number(st.I1) * Number(st.I2) >= 0) return false;
      const fMeas = findMetricNum(measured, 'toplam kuvvet');
      return Number.isFinite(fMeas) && Math.abs(fMeas) >= 2.0;
    }
  },
  {
    id: 'm_11_rail_lenz',
    evidenceControls: ['B', 'L', 'v0', 'mode'],
    code: 'FİZ.11.2.11-ray',
    grade: 11,
    title: 'Kayan Çubukta 12 V EMK',
    badgeName: 'Lenz Analisti',
    badgeIcon: '⚡',
    brief: 'Sabit hız modunda alanı, çubuk boyunu ve sürati ayarlayarak en az 12 V indüksiyon gerilimi elde et.',
    check(st, measured) {
      if (st.mode !== 'const') return false;
      const emf = findMetricNum(measured, 'indüksiyon gerilimi');
      const val = Number.isFinite(emf) ? Math.abs(emf) : Number(st.B) * Number(st.L) * Number(st.v0);
      return Number.isFinite(val) && val >= 12.0;
    }
  },
  {
    id: 'm_11_grid_eff',
    evidenceControls: ['ratio', 'P_plant', 'R_line'],
    code: 'FİZ.11.2.13-iletim',
    grade: 11,
    title: 'Düşük Kayıplı Şebeke İletimi',
    badgeName: 'Şebeke Mühendisi',
    badgeIcon: '⛫',
    brief: 'Santral gücü ≥ 50 MW ve hat direnci ≥ 10 Ω iken yükseltici sarım oranını artırarak hat güç kaybını ≤ 0,25 MW yap.',
    check(st, measured) {
      if (Number(st.P_plant) < 50 || Number(st.R_line) < 10) return false;
      const loss = findMetricNum(measured, 'hat güç kaybı');
      return Number.isFinite(loss) && loss > 0 && loss <= 0.25;
    }
  },
  {
    id: 'm_11_slab_shift',
    evidenceControls: ['medium', 'incDeg', 'thickCm'],
    code: 'FİZ.11.3.5-zengin',
    grade: 11,
    title: '6 cm Yanal Işın Kayması',
    badgeName: 'Refraktometre Ustası',
    badgeIcon: '⤢',
    brief: 'Yüksek kırıcılık indisli ortam, büyük gelme açısı ve kalın levha seçerek yanal kaymayı d ≥ 6,00 cm yap.',
    check(_st, measured) {
      const dMeas = findMetricNum(measured, 'yanal kayma');
      return Number.isFinite(dMeas) && dMeas >= 6.0;
    }
  },
  {
    id: 'm_11_eye_correct',
    evidenceControls: ['eyeType', 'diopter'],
    code: 'FİZ.11.3.10-goz',
    grade: 11,
    title: 'Görüntüyü Retinaya Odakla',
    badgeName: 'Optometri Kâşifi',
    badgeIcon: '◉',
    brief: 'Miyop veya hipermetrop göz kusurunda uygun gözlük diyoptrisini seçerek odak sapmasını ≤ 0,10 mm düzeyine indir.',
    check(st, measured) {
      if (st.eyeType === 'normal') return false;
      const err = findMetricNum(measured, 'odak sapması');
      return Number.isFinite(err) && Math.abs(err) <= 0.10;
    }
  },
  {
    id: 'm_11_scope_mag',
    evidenceControls: ['inst', 'f1', 'f2', 'tube'],
    code: 'FİZ.11.3.10-zengin',
    grade: 11,
    title: '30× Kepler Teleskobu',
    badgeName: 'Teleskop Tasarımcısı',
    badgeIcon: '◎',
    brief: 'Kepler astronomik teleskobunda objektif ve oküler odak uzaklıklarını ayarlayarak toplam büyütmeyi |M| ≥ 30,0× yap.',
    check(st, measured) {
      if (st.inst !== 'telescope') return false;
      const raw = (measured?.metrics || []).find((m) => String(m.label || '').toLocaleLowerCase('tr-TR').includes('toplam büyütme'));
      const mVal = raw ? parseMetricNumber(String(raw.value).replace('×', '')) : NaN;
      const f2 = Number(st.f2);
      const val = Number.isFinite(mVal) ? Math.abs(mVal) : (f2 > 0 ? Number(st.f1) / f2 : NaN);
      return Number.isFinite(val) && val >= 30.0;
    }
  },
  // 12. Sınıf (+6 → 33/33)
  {
    id: 'm_12_ballistic_h',
    evidenceControls: ['mGram', 'mBlock', 'v0', 'length'],
    code: 'FİZ.12.1.3-zengin',
    grade: 12,
    title: 'Balistik Sarkaçta 100 cm',
    badgeName: 'Balistik Analist',
    badgeIcon: '⤾',
    brief: 'Mermi kütlesi, blok kütlesi ve ilk hızı ayarlayarak sarkacın yükselme miktarını h ≥ 100,0 cm düzeyine çıkar.',
    check(_st, measured) {
      const hMeas = findMetricNum(measured, 'yükselme');
      return Number.isFinite(hMeas) && hMeas >= 100.0;
    }
  },
  {
    id: 'm_12_spring_par_k',
    evidenceControls: ['config', 'k1', 'k2', 'k3'],
    code: 'FİZ.12.2.2-zengin',
    grade: 12,
    title: 'Sert Paralel Yay Sistemi',
    badgeName: 'Yay Sistemleri Ustası',
    badgeIcon: '∥',
    brief: 'Paralel bağlantıya geçip yay sabitlerini artırarak eşdeğer yay sabitini k_eş ≥ 600,0 N/m yap.',
    check(st, measured) {
      if (st.config !== 'parallel') return false;
      const kMeas = findMetricNum(measured, 'eşdeğer k');
      const kVal = Number.isFinite(kMeas) ? kMeas : Number(st.k1) + Number(st.k2);
      return Number.isFinite(kVal) && kVal >= 600.0;
    }
  },
  {
    id: 'm_12_ev_range',
    evidenceControls: ['driveMode', 'energyIn', 'regenPct'],
    code: 'FİZ.12.2.6-zengin',
    grade: 12,
    title: '600 km Elektrikli Menzil',
    badgeName: 'Verimlilik Pilotu',
    badgeIcon: '⚡',
    brief: 'Depolanan enerjiyi ve rejeneratif frenleme oranını artırarak elektrikli araç menzilini en az 600 km yap.',
    check(_st, measured) {
      const range = findMetricNum(measured, 'ev menzil');
      return Number.isFinite(range) && range >= 600;
    }
  },
  {
    id: 'm_12_malus_block',
    evidenceControls: ['useMid', 'ang2', 'ang3'],
    code: 'FİZ.12.3.5-zengin',
    grade: 12,
    title: 'Çapraz Polarizörle Işığı Kes',
    badgeName: 'Malus Gözlemcisi',
    badgeIcon: '▦',
    brief: 'Orta filtreyi kapatıp çıkış filtresini dik (90°) konumda tutarak çıkış ışık şiddetini I₃ ≤ 0,10 W/m² yap.',
    check(st, measured) {
      if (st.useMid !== 'off') return false;
      const i3 = findMetricNum(measured, 'çıkış şiddeti');
      return Number.isFinite(i3) && i3 <= 0.10;
    }
  },
  {
    id: 'm_12_npn_cutoff',
    evidenceControls: ['vbb'],
    code: 'FİZ.12.4.4-zengin',
    grade: 12,
    title: 'Transistörü Kesime Götür',
    badgeName: 'Elektronik Ustası',
    badgeIcon: '⏼',
    brief: 'Baz gerilimini değiştirerek transistörü kesim bölgesine getir. Akım ölçümlerini incele.',
    check(_st, measured) {
      return measured.regime === 'cutoff';
    }
  },
  {
    id: 'm_12_radio_alpha',
    evidenceControls: ['izotop', 'bozunma', 'yariOmur'],
    code: 'FİZ.12.4.8-radyoaktivite',
    grade: 12,
    title: 'Uzun Yarı Ömürlü Alfa Kaynağı',
    badgeName: 'Radyoaktivite Analisti',
    badgeIcon: 'α',
    brief: 'Alfa (α) bozunmasını seçip yarı ömrü en az 6,0 birime uzatarak yavaşlayan bozunma hızını gözlemle.',
    check(st) {
      return st.bozunma === 'alfa' && Number(st.yariOmur) >= 6.0;
    }
  },
  {
    id: 'm_9_vec_345_support',
    evidenceControls: ['ax', 'ay', 'bx', 'by'],
    code: 'FİZ.9.2.4-destek',
    grade: 9,
    title: 'Kareli düzlemde dik vektörler',
    badgeName: 'Vektör Çizicisi',
    badgeIcon: '↗',
    brief: 'Birbirine dik, sıfırdan farklı iki vektör seç. Bileşkelerinin büyüklüğü 5 birim olsun.',
    check({ ax, ay, bx, by }) {
      return Math.hypot(ax, ay) > 0 && Math.hypot(bx, by) > 0
        && ax * bx + ay * by === 0 && Math.abs(Math.hypot(ax + bx, ay + by) - 5) < 0.05;
    }
  },
  {
    id: 'm_9_gps_uturn',
    evidenceControls: ['turnAngle'],
    code: 'FİZ.9.2.6-zengin',
    grade: 9,
    title: 'U-Dönüşünde Sıfır Yer Değiştirme',
    badgeName: 'GPS Analisti',
    badgeIcon: '🧭',
    brief: 'Sapma açısını 180° (veya −180°) yaparak ortalama sürat sıfırdan büyükken ortalama hızın sıfıra indiğini kanıtla.',
    check(st) {
      return Math.abs(Math.abs(Number(st.turnAngle)) - 180) < 2;
    }
  },
  {
    id: 'm_9_cup_coins',
    evidenceControls: ['coins', 'cupAreaCm2'],
    code: 'FİZ.9.3.5-destek',
    grade: 9,
    title: 'Yüzen Bardakta Arşimet Dengesi',
    badgeName: 'Kaldırma Gözlemcisi',
    badgeIcon: '⚖',
    brief: 'Bardağa en az 12 madenî para ekleyip taban alanını 30 cm² veya üzerine çıkararak batma derinliğini dengele.',
    check(st) {
      return Number(st.coins) >= 12 && Number(st.cupAreaCm2) >= 30;
    }
  },
  {
    id: 'm_9_glider_range',
    evidenceControls: ['aoa', 'aspectRatio'],
    code: 'FİZ.9.3.7-zengin',
    grade: 9,
    title: 'Yüksek Süzülme Oranlı Planör',
    badgeName: 'Aerodinamik Tasarımcı',
    badgeIcon: '✈',
    brief: 'Yüksekliği 12 m, parazit sürüklemeyi 0,025 seç. Açıklık oranını ve hücum açısını ayarla. En az 230 m süzülmeyi başar.',
    check(st, measured) {
      return st.height === 12 && st.cd0 === 0.025 && measured.rangeM >= 230;
    }
  },
  {
    id: 'm_9_bernoulli_papers',
    evidenceControls: ['blowSpeed', 'gapCm'],
    code: 'FİZ.9.3.7-destek',
    grade: 9,
    title: 'İki Kâğıdı Birbirine Yaklaştır',
    badgeName: 'Bernoulli Kaşifi',
    badgeIcon: '💨',
    brief: 'Üfleme hızını en az 14 m/s değerine çıkarıp aralığı 4 cm veya altına indirerek güçlü basınç düşüşü oluştur.',
    check(st) {
      return Number(st.blowSpeed) >= 14 && Number(st.gapCm) <= 4;
    }
  },
  {
    id: 'm_9_fahrenheit_scale',
    evidenceControls: ['xFreeze', 'xSpan'],
    code: 'FİZ.9.4.2-zengin',
    grade: 9,
    title: 'Fahrenheit Ölçeğini Tasarla',
    badgeName: 'Termometre Ustası',
    badgeIcon: '🌡',
    brief: 'Donma noktasını 32 °X ve bölme sayısını 180 yaparak Fahrenheit ölçeğini sıfırdan kur.',
    check(st) {
      return Number(st.xFreeze) === 32 && Number(st.xSpan) === 180;
    }
  },
  {
    id: 'm_9_heatpump_cop',
    evidenceControls: ['outT', 'roomT'],
    code: 'FİZ.9.4.5-zengin',
    grade: 9,
    title: 'Yüksek COP Değerli Isı Pompası',
    badgeName: 'Termodinamik Mühendisi',
    badgeIcon: '♨',
    brief: 'Dış sıcaklığı en az 10 °C ve oda sıcaklığını 20 °C veya altında tutarak sıcaklık farkını azalt ve COP verimini yükselt.',
    check(st) {
      return Number(st.outT) >= 10 && Number(st.roomT) <= 20;
    }
  },
  {
    id: 'm_10_graph_slope',
    evidenceControls: ['speed', 'x0'],
    code: 'FİZ.10.1.1-destek',
    grade: 10,
    title: 'Dik Eğimli Konum–Zaman Doğrusu',
    badgeName: 'Grafik Okuyucu',
    badgeIcon: '📈',
    brief: 'Başlangıç konumunu x₀ ≥ 15 m ve hızı v ≥ 10 m/s seçerek doğrunun kesim noktası ile eğimini gözlemle.',
    check(st) {
      return Number(st.x0) >= 15 && Number(st.speed) >= 10;
    }
  },
  {
    id: 'm_10_multi_catchup',
    evidenceControls: ['aB', 'timeS'],
    code: 'FİZ.10.1.3-zengin',
    grade: 10,
    title: 'İvmeli aracın geçişi',
    badgeName: 'Kinematik Stratejisti',
    badgeIcon: '🏎',
    brief: 'B aracının ivmesini en az 3 m/s² yap. Altıncı saniyeden itibaren B’nin A’yı geçtiği bir anı kaydet. Araçların konumlarını karşılaştır.',
    check(st, measured) {
      return st.aB >= 3 && st.timeS >= 6 && measured.overtaken;
    }
  },
  {
    id: 'm_10_led_saving',
    evidenceControls: ['efficacy', 'sensorPct'],
    code: 'FİZ.10.2.5-zengin',
    grade: 10,
    title: 'Akıllı Sınıfta LED Tasarrufu',
    badgeName: 'Yeşil Enerji Lideri',
    badgeIcon: '💡',
    brief: 'Her biri 800 lümen veren 10 lambayı günde 6 saat kullan. Işık etkinliği ve sensör katkısını ayarlayarak yıllık tüketimi 80 kWh veya altına indir.',
    check(st, measured) {
      return st.lumens === 800 && st.lampCount === 10 && st.hoursDay === 6 && measured.kwhYear <= 80;
    }
  },
  {
    id: 'm_10_parallel_support',
    evidenceControls: ['conn', 'cells'],
    code: 'FİZ.10.3.4-destek',
    grade: 10,
    title: 'Paralel Bağlantıda Eşdeğer Direnç',
    badgeName: 'Devre Kaşifi',
    badgeIcon: '⚡',
    brief: 'Bağlama türünü Sade Paralel seçip en az 3 pil bağlayarak kollardaki gerilimin eşit kaldığını doğrula.',
    check(st) {
      return st.conn === 'parallel' && Number(st.cells) >= 3;
    }
  },
  {
    id: 'm_10_oscillator_sync',
    evidenceControls: ['gravity', 'mass'],
    code: 'FİZ.10.4.1-zengin',
    grade: 10,
    title: 'Ay’da Sarkaç ve Yay Farkı',
    badgeName: 'Salınım Analisti',
    badgeIcon: '⏱',
    brief: 'Çekim ivmesini g ≤ 2,0 m/s² (Ay) yapıp yay sarkacı periyodunun değişmediğini, basit sarkacın yavaşladığını gözlemle.',
    check(st) {
      return Number(st.gravity) <= 2.0;
    }
  },
  {
    id: 'm_10_wave_grid_measure',
    evidenceControls: ['lambdaCm', 'ampCm'],
    code: 'FİZ.10.4.2-destek',
    grade: 10,
    title: 'Milimetrik Kâğıtta Dalga Ölçümü',
    badgeName: 'Dalga Ölçümcüsü',
    badgeIcon: '〰',
    brief: 'Dalga boyunu λ = 6 cm ve genliği A ≥ 2,5 cm ayarlayarak iki tepe arası mesafeyi ızgaradan oku.',
    check(st) {
      return Math.abs(Number(st.lambdaCm) - 6) < 0.2 && Number(st.ampCm) >= 2.5;
    }
  },
  {
    id: 'm_11_galilei_vertical',
    evidenceControls: ['angle', 'vCart'],
    code: 'FİZ.11.1.3-zengin',
    grade: 11,
    title: 'Galilei Referans Çerçevesi',
    badgeName: 'Referans Gözlemcisi',
    badgeIcon: '🚂',
    brief: 'Atış açısını 90° ve araba hızını v_araba ≥ 10 m/s yaparak topun yere göre parabol izlerken arabaya geri düştüğünü gör.',
    check(st) {
      return Number(st.angle) === 90 && Number(st.vCart) >= 10;
    }
  },
  {
    id: 'm_11_special_triangle',
    evidenceControls: ['angKey', 'mag'],
    code: 'FİZ.11.1.3-destek',
    grade: 11,
    title: '3–4–5 ve 53° Bileşen Ayrımı',
    badgeName: 'Bileşen Ustası',
    badgeIcon: '📐',
    brief: 'Açıyı 53° ve büyüklüğü en az 25 N seçerek düşey bileşenin yatay bileşenden büyük olduğunu doğrula.',
    check(st) {
      return String(st.angKey) === '53' && Number(st.mag) >= 25;
    }
  },
  {
    id: 'm_11_newton_ice',
    evidenceControls: ['mu', 'fPull'],
    code: 'FİZ.11.1.4-destek',
    grade: 11,
    title: 'Sürtünmesiz Zemin İvmelenmesi',
    badgeName: 'Dinamik Kaşifi',
    badgeIcon: '🧊',
    brief: 'Sürtünme katsayısını μ = 0 (buz zemin) yapıp çekme kuvvetini F ≥ 40 N seçerek net kuvvetin doğrudan ivme ürettiğini doğrula.',
    check(st) {
      return Number(st.mu) <= 0.01 && Number(st.fPull) >= 40;
    }
  },
  {
    id: 'm_11_f1_downforce',
    evidenceControls: ['clA', 'mu'],
    code: 'FİZ.11.1.9-zengin',
    grade: 11,
    title: 'Yüksek Bastırma Kuvvetli Viraj',
    badgeName: 'Pist Mühendisi',
    badgeIcon: '🏁',
    brief: 'Bastırma parametresini en az 2,5 m², lastik tutunmasını en az 1,0 seç. Viraj süratini önceki ölçümünle karşılaştır.',
    check(st) {
      return Number(st.clA) >= 2.5 && Number(st.mu) >= 1.0;
    }
  },
  {
    id: 'm_11_metal_detector',
    evidenceControls: ['scanX', 'depth', 'condIdx'],
    code: 'FİZ.11.2.11-zengin',
    grade: 11,
    title: 'Yüksek İletkenlikli Cevheri Bul',
    badgeName: 'Girdap Akımı Dedektifi',
    badgeIcon: '🧲',
    brief: 'Başlığı hedefin tam üstüne (|x| ≤ 3 cm) getir, derinliği ≤ 8 cm ve iletkenliği ≥ 8 yapıp tepe sinyalini yakala.',
    check(st) {
      return Math.abs(Number(st.scanX)) <= 3 && Number(st.depth) <= 8 && Number(st.condIdx) >= 8;
    }
  },
  {
    id: 'm_11_optic_magnifier_support',
    evidenceControls: ['optic', 'zone'],
    code: 'FİZ.11.3.4-destek',
    grade: 11,
    title: 'Odak İçinde Sanal Büyüteç Görüntüsü',
    badgeName: 'Optik Rehberi',
    badgeIcon: '🔍',
    brief: 'İnce kenarlı merceği seçip cismi odak içine (0,6f) alarak düz, sanal ve büyütülmüş görüntüyü oluştur.',
    check(st) {
      return st.optic === 'lens' && String(st.zone) === '0.6';
    }
  },
  {
    id: 'm_12_torque_support',
    evidenceControls: ['fLeft', 'dLeft', 'fRight', 'dRight'],
    code: 'FİZ.12.1.1-destek',
    grade: 12,
    title: 'Farklı Kollarla Dönme Dengesi',
    badgeName: 'Denge Mühendisi',
    badgeIcon: '⚖',
    brief: 'Kuvvetlerin destek noktasına uzaklıkları farklı kalacak şekilde çubuğu dengele. Hangi ayarı değiştirdiğini açıkla.',
    check(st) {
      const tL = Number(st.fLeft) * Number(st.dLeft);
      const tR = Number(st.fRight) * Number(st.dRight);
      return Number(st.dLeft) !== Number(st.dRight) && Math.abs(tL - tR) < 0.1;
    }
  },
  {
    id: 'm_12_water_rocket',
    evidenceControls: ['waterFrac', 'pressureBar'],
    code: 'FİZ.12.1.4-zengin',
    grade: 12,
    title: 'En Yüksek İrtifalı Su Roketi',
    badgeName: 'Roket Tasarımcısı',
    badgeIcon: '🚀',
    brief: 'Basıncı en az 5,0 bar ve su doluluk oranını 0,30–0,45 optimum aralığında tutarak roketi zirveye taşı.',
    check(st) {
      return Number(st.pressureBar) >= 5.0 && Number(st.waterFrac) >= 0.30 && Number(st.waterFrac) <= 0.45;
    }
  },
  {
    id: 'm_12_hooke_table_support',
    evidenceControls: ['springKey', 'rowIdx'],
    code: 'FİZ.12.2.1-destek',
    grade: 12,
    title: 'Sert yay ne kadar uzar?',
    badgeName: 'Hooke Analisti',
    badgeIcon: '🌀',
    brief: 'Sert yayı seçip beşinci satıra geç. İlk dört satırı kullanarak tahmin ettiğin uzamayı son ölçümle karşılaştır.',
    check(st) {
      return st.springKey === 'stiff' && Number(st.rowIdx) >= 5;
    }
  },
  {
    id: 'm_12_young_support',
    evidenceControls: ['lambdaNm', 'slitMm'],
    code: 'FİZ.12.3.3-destek',
    grade: 12,
    title: 'Geniş Saçak Aralığı Oluştur',
    badgeName: 'Girişim Uzmanı',
    badgeIcon: '🌈',
    brief: 'Kırmızıya yakın dalga boyu (λ ≥ 640 nm) ve dar yarık aralığı (d ≤ 0,20 mm) seçerek saçak aralığını maksimuma yaklaştır.',
    check(st) {
      return Number(st.lambdaNm) >= 640 && Number(st.slitMm) <= 0.20;
    }
  },
  {
    id: 'm_12_ultrasound_bone',
    evidenceControls: ['zTarget', 'freqMHz'],
    code: 'FİZ.12.3.7-zengin',
    grade: 12,
    title: 'Kemik Arayüzünde Güçlü Eko',
    badgeName: 'Akustik Görüntüleme Uzmanı',
    badgeIcon: '🩺',
    brief: 'Hedef akustik empedansını Z ≥ 7,0 MRayl (kemik) yaparak yüksek yansıma katsayısını gözlemle.',
    check(st) {
      return Number(st.zTarget) >= 7.0;
    }
  },
  {
    id: 'm_12_gsm_threshold',
    evidenceControls: ['coins', 'billKurus'],
    code: 'FİZ.12.4.2-destek',
    grade: 12,
    title: 'Eşik Enerjisini Aşan Kuantum Paketi',
    badgeName: 'Kuantum Analoji Ustası',
    badgeIcon: '🪙',
    brief: 'Ödenen miktarı fatura eşiğinin en az 150 kr üzerine çıkararak fazla enerjinin kinetik enerjiye (para üstüne) dönüştüğünü göster.',
    check(st) {
      return Number(st.coins) - Number(st.billKurus) >= 150;
    }
  },
  {
    id: 'm_12_diode_reverse_support',
    evidenceControls: ['bias', 'voltage'],
    code: 'FİZ.12.4.4-destek',
    grade: 12,
    title: 'Ters Bağlantıda Tek Yönlü Valf',
    badgeName: 'Yarı İletken Kaşifi',
    badgeIcon: '🔌',
    brief: 'Ters bağlama moduna geçip gerilimi V ≥ 4 V yaparak diyotun akımı kapattığını kanıtla.',
    check(st) {
      return st.bias === 'reverse' && Number(st.voltage) >= 4;
    }  },
  {
    id: 'm_9_genlesme_su',
    code: 'FİZ.9.4.1-genlesme',
    grade: 9,
    title: 'Alüminyum Çubuğu Uzat',
    badgeName: 'Genleşme Uzmanı',
    badgeIcon: 'ΔL',
    brief: 'Çubuk modunda alüminyum seçerek sıcaklığı en az 180 °C yap ve uzamayı ΔL ≥ 3,5 mm değerine çıkar.',
    evidenceControls: ['mode', 'material', 'targetT'],
    check(st, measured) {
      return st.mode === 'cubuk' && st.material === 'aluminyum' && findMetricNum(measured, 'uzama') >= 3.5;
    }
  },
  {
    id: 'm_10_doppler_mach',
    code: 'FİZ.10.4.6-doppler',
    grade: 10,
    title: 'Ses Duvarına Yaklaş',
    badgeName: 'Doppler Gözlemcisi',
    badgeIcon: 'Hz',
    brief: 'Kaynak hızını artırarak Mach sayısını M ≥ 0,70 yap ve yaklaşan frekansın nasıl yükseldiğini gözlemle.',
    evidenceControls: ['vSource', 'vWave'],
    check(st, measured) {
      return findMetricNum(measured, 'mach') >= 0.7 && findMetricNum(measured, 'yaklaşan frekans') > Number(st.f0 || 440);
    }
  },
  {
    id: 'm_11_kepler_orbit',
    code: 'FİZ.11.1.10-kepler',
    grade: 11,
    title: 'Elips Yörüngede Hız Farkı',
    badgeName: 'Kepler Kâşifi',
    badgeIcon: '🪐',
    brief: 'Dışmerkezliği e ≥ 0,50 yaparak günberi hızının günöte hızının en az üç katına çıktığını doğrula.',
    evidenceControls: ['ecc', 'semiMajorAU'],
    check(st, measured) {
      const vp = findMetricNum(measured, 'günberi hızı');
      const va = findMetricNum(measured, 'günöte hızı');
      return Number(st.ecc) >= 0.5 && vp >= va * 3;
    }
  },
  {
    id: 'm_11_elektroskop_etki',
    code: 'FİZ.11.2.1-elektroskop',
    grade: 11,
    title: 'Etki ile Yaprakları Aç',
    badgeName: 'Elektrostatik Ustası',
    badgeIcon: '⚡',
    brief: 'Etki ile elektriklenme modunda yüklü çubuğu topuza yaklaştırarak yaprak açısını en az 45° yap.',
    evidenceControls: ['chargeMode', 'rodCharge', 'distance'],
    check(st, measured) {
      return st.chargeMode === 'etki' && findMetricNum(measured, 'yaprak açısı') >= 45;
    }
  },
  {
    id: 'm_11_sigac_dielektrik',
    code: 'FİZ.11.2.2-zengin',
    grade: 11,
    title: 'Yüksek Sığalı Kondansatör',
    badgeName: 'Sığaç Mühendisi',
    badgeIcon: 'C',
    brief: 'Seramik dielektrik seçip levha aralığını daraltarak sığayı C ≥ 800 pF değerinin üzerine çıkar.',
    evidenceControls: ['dielectric', 'areaCm2', 'gapMm'],
    check(st, measured) {
      return st.dielectric === 'seramik' && findMetricNum(measured, 'sığa') >= 800;
    }
  },
  {
    id: 'm_11_lorentz_dar',
    code: 'FİZ.11.2.8-lorentz',
    grade: 11,
    title: 'Sıkı Manyetik Yörünge',
    badgeName: 'Lorentz Analisti',
    badgeIcon: 'B',
    brief: 'Manyetik alanı güçlendirip hızı ayarlayarak protonun yörünge yarıçapını R ≤ 3,5 cm altına indir.',
    evidenceControls: ['particle', 'speedV', 'fieldB'],
    check(st, measured) {
      return st.particle === 'proton' && findMetricNum(measured, 'yörünge yarıçapı') <= 3.5;
    }
  },
  {
    id: 'm_12_makine_kazanc',
    code: 'FİZ.12.1.1-makineler',
    grade: 12,
    title: 'Kuvvetten Kazanç Sağla',
    badgeName: 'Mekanik Ustası',
    badgeIcon: '⚙',
    brief: 'Mekanik oran ve verimi ayarlayarak gerçek kuvvet kazancını en az 3,6 değerine çıkar.',
    evidenceControls: ['ratio', 'effPct'],
    check(st, measured) {
      return findMetricNum(measured, 'gerçek kazanç') >= 3.6;
    }
  },
  {
    id: 'm_12_bhh_periyot',
    code: 'FİZ.12.2.2-bhh',
    grade: 12,
    title: 'Genlikten Bağımsız Periyot',
    badgeName: 'Harmonik Gözlemci',
    badgeIcon: 'T',
    brief: 'Yay sabiti ve kütleyi ayarlayarak salınım periyodunu T ≥ 2,0 s yap.',
    evidenceControls: ['kSpring', 'massKg'],
    check(st, measured) {
      return findMetricNum(measured, 'periyot') >= 2.0;
    }
  },
  {
    id: 'm_12_compton_180',
    code: 'FİZ.12.4.2-compton',
    grade: 12,
    title: 'Maksimum Compton Kayması',
    badgeName: 'Kuantum Kâşifi',
    badgeIcon: 'λ',
    brief: 'Compton modunda saçılma açısını 180° yaparak dalga boyu kaymasını Δλ ≥ 4,8 pm tepe değerine getir.',
    evidenceControls: ['qMode', 'thetaDeg'],
    check(st, measured) {
      return st.qMode === 'compton' && findMetricNum(measured, 'dalga boyu kayması') >= 4.8;
    }
  }
];

/* ============================================================================
 * DİNAMİK TYMM ORANTISAL MUHAKEME SORU ÜRETİCİ
 * ============================================================================ */
// Equal rounded readings alone do not establish independence. Only ask about
// invariants with a known physical basis under the experiment's default settings.
const invariantMetrics = new Map([
  ['FİZ.9.1.1-yontem:mass', 'Ölçülen Periyot (T)'],
  ['FİZ.10.2.1-destek:massKg', 'Yapılan İş (W)'],
  ['FİZ.10.3.2-destek:res', 'Pil Gerilimi (V)'],
  ['FİZ.11.1.2-destek:massKg', 'Düşülen Yol (h)'],
  ['FİZ.11.2.11-ozinduksiyon:inductance', 'Kararlı Akım (V/R)'],
  ['FİZ.12.4.7-rutherford:beamRate', 'En Yakın Yaklaşma (d₀)'],
  ['FİZ.9.2.2:theta', 'Skaler Toplam'],
  ['FİZ.9.2.3:mass', 'Bileşke Kuvvet'],
  ['FİZ.9.2.6:duration', 'Alınan Yol'],
  ['FİZ.9.3.1:area', 'Dik Kuvvet'],
  ['FİZ.9.3.2-uboru:rho2', 'Sol Basınç (Ref.)'],
  ['FİZ.9.3.3:a2', 'Sıvı Basıncı'],
  ['FİZ.9.3.4:tiltDeg', 'Dikey Yükseklik'],
  ['FİZ.9.3.5:rhoFluid', 'Ağırlık'],
  ['FİZ.9.3.5-tasirma:rhoFluid', 'Cisim Ağırlığı'],
  ['FİZ.9.3.5-zengin:depth', 'Ağırlık (G)'],
  ['FİZ.9.3.6:depth', 'Kaldırma Kuvveti'],
  ['FİZ.9.3.7:d2', 'Hacimsel Debi'],
  ['FİZ.9.4.1:mA', 'Kap B Sıcaklığı'],
  ['FİZ.9.4.6:thickCm', 'Sıcaklık Farkı'],
  ['FİZ.9.4.6-zengin:tIn', 'Toplam R'],
  ['FİZ.10.1.1:vB', 'A Konumu'],
  ['FİZ.11.1.2-zengin:vCart', 'Düşme Süresi (t)'],
  ['FİZ.10.1.3:v0', 'Hız Değişimi'],
  ['FİZ.10.1.3-fren:tReact', 'Fren Mesafesi'],
  ['FİZ.10.2.2:h', 'Kaldırma Hızı'],
  ['FİZ.10.2.3:P_in', 'Toplam Verim'],
  ['FİZ.10.2.4:m', 'Sürat'],
  ['FİZ.10.3.3:V', 'İletkenlik'],
  ['FİZ.10.3.3-direnc:voltage', 'Tel Direnci'],
  ['FİZ.10.3.4:V', 'Eşdeğer Direnç'],
  ['FİZ.10.3.4-lamba:voltage', 'Eşdeğer Direnç'],
  ['FİZ.10.3.4-olcum:voltage', 'Eşdeğer Direnç'],
  ['FİZ.10.4.2:v', 'Periyot'],
  ['FİZ.10.4.3:A', 'Dalga Boyu'],
  ['FİZ.10.4.4-girisim:amp1', 'Atma Sürati'],
  ['FİZ.10.4.5:h2', '1. Sürat'],
  ['FİZ.10.4.6-ses:amp', 'Dalga Boyu'],
  ['FİZ.10.4.6-zengin:length', 'Dalga Hızı (v)'],
  ['FİZ.11.1.2:mass', 'Düşme Mesafesi'],
  ['FİZ.11.1.2-dusey:h0', 'Anlık Hız'],
  ['FİZ.11.1.3:v0x', 'Toplam Uçuş Süresi'],
  ['FİZ.11.1.5:m', 'İvme'],
  ['FİZ.11.1.5-asansor:a', 'Gerçek Ağırlık'],
  ['FİZ.11.1.7:muK', 'Normal Kuvvet'],
  ['FİZ.11.1.9:r', 'Periyot'],
  ['FİZ.11.1.9-konik:L', 'Periyot'],
  ['FİZ.11.1.9-silindir:r', 'Ağırlık (G)'],
  ['FİZ.11.1.10:theta', 'Gerekli Merkezcil İvme'],
  ['FİZ.11.1.10-yatay:v', 'Güvenli Sınır (v_max)'],
  ['FİZ.11.2.3:E0', 'İç Alan'],
  ['FİZ.11.2.6:I', 'Sarım Yoğunluğu'],
  ['FİZ.11.2.8-paralel:L', 'Birim Uzunluk Kuvveti'],
  ['FİZ.11.2.12:B', 'Açısal Hız'],
  ['FİZ.11.2.13-iletim:P_plant', 'İletim Gerilimi'],
  ['FİZ.11.3.1:d', 'Işık Akısı'],
  ['FİZ.11.3.5:thetaI', 'Sınır Açısı'],
  ['FİZ.11.3.5-zengin:thickCm', 'Kırılma Açısı (r)'],
  ['FİZ.12.1.1:r1', 'Dik Bileşen F_⊥'],
  ['FİZ.12.1.2:x1', 'Toplam Ağırlık ΣG'],
  ['FİZ.12.1.5:L', 'Dolu Küre (a₁)'],
  ['FİZ.12.2.1:kutle', 'Yay Sabiti'],
  ['FİZ.12.2.2-zengin:k1', 'Ağırlık (G)'],
  ['FİZ.12.2.4:v0', 'Sürtünme fₖ'],
  ['FİZ.12.2.5:m', 'Anlık Sürat'],
  ['FİZ.12.2.6:m', 'Verim (η)'],
  ['FİZ.12.3.1:w', 'Dalga Boyu (λ = v/f)'],
  ['FİZ.12.3.2:d', 'Dalga Boyu (λ = v/f)'],
  ['FİZ.12.3.3:d', 'Işık Frekansı'],
  ['FİZ.12.3.5-zengin:ang3', 'P₁ Sonrası (I₁)'],
  ['FİZ.12.3.6:nBase', 'Frekans f'],
  ['FİZ.12.4.2:intensity', 'Foton Enerjisi E_f'],
  ['FİZ.12.4.3:isikSiddeti', 'Foton Enerjisi'],
  ['FİZ.11.1.10-kepler:ecc', 'Dolanma Periyodu (T)'],
  ['FİZ.11.2.2-zengin:voltV', 'Sığa (C)'],
  ['FİZ.12.1.1-makineler:loadN', 'Gerçek Kazanç'],
  ['FİZ.12.2.2-bhh:ampCm', 'Periyot (T)'],
  ['FİZ.12.4.2-compton:lambda0Pm', 'Dalga Boyu Kayması']
]);

function scalarReading(value) {
  if (typeof value === 'number') return value;
  const text = String(value ?? '').trim().replace('−', '-').replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
}

// Stable during rendering and reproducible for teachers sharing a question.
function questionSeed(key) {
  let hash = 0;
  for (const char of key) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function generateYksQuestionsForSim(sim, rawState, attempt = 0) {
  if (!sim) return [];
  const activeScreen = sim.screens?.find(screen => screen.id === rawState?.activeScreen) || sim.screens?.[0];
  const questions = [];
  const nativeQ = activeScreen?.poe || activeScreen?.probe || sim.poe || sim.probe;
  if (nativeQ?.question && Array.isArray(nativeQ.options) && nativeQ.options.length >= 2
      && Number.isInteger(nativeQ.correct) && nativeQ.options[nativeQ.correct] !== undefined) {
    questions.push({
      id: `native_${sim.code}`,
      tag: 'Kavram Testi',
      question: nativeQ.question,
      options: nativeQ.options,
      correct: nativeQ.correct,
      explain: nativeQ.explanation || nativeQ.explain || evidenceQuestion(sim)
    });
  }

  const selectOverrides = { activeScreen: activeScreen?.id };
  for (const c of sim.controls || []) {
    if (c.type === 'select' && rawState && rawState[c.id] !== undefined) {
      selectOverrides[c.id] = rawState[c.id];
    }
  }
  const defaults = buildSafeState(sim, selectOverrides);
  const controls = getNumericControls(sim).filter(control =>
    control.max > control.min && isControlVisible(control, defaults));
  const fixed = new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: 7, useGrouping: false });
  const display = value => Math.abs(value) >= 1e7 || (value && Math.abs(value) < 1e-4)
    ? value.toExponential(3).replace('.', ',')
    : fixed.format(value);

  const comparisons = [];
  // Consider the known invariant before filling the two available slots.
  const ruleFor = control => invariantMetrics.get(`${sim.code}:${getControlKey(control)}`);
  controls.sort((a, b) => Number(!!ruleFor(b)) - Number(!!ruleFor(a)));
  for (const control of controls) {
    const key = getControlKey(control);
    const step = control.step || (control.max - control.min) / 100;
    const atFraction = fraction => {
      const value = control.min + Math.floor((control.max - control.min) * fraction / step + 1e-9) * step;
      return Math.max(control.min, Math.min(control.max, Number(value.toPrecision(13))));
    };
    const low = atFraction(0.25);
    const high = atFraction(0.75);
    if (!(high > low)) continue;
    const seed = questionSeed(`${sim.code}:${key}`);
    const reverse = (seed + attempt) % 2 === 0;
    const [x1, x2] = reverse ? [high, low] : [low, high];
    const before = evaluateAfterEvolution(sim, defaults, { [key]: x1 });
    const after = evaluateAfterEvolution(sim, defaults, { [key]: x2 });
    const invariant = ruleFor(control);
    let reading;
    for (const metric of before.metrics || []) {
      if (!metric.label || metric.label === control.label) continue;
      const counterpart = after.metrics?.find(item => item.label === metric.label && item.unit === metric.unit);
      const a = scalarReading(metric.value);
      const b = scalarReading(counterpart?.value);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      if (metric.label === invariant && a === b) {
        reading = { metric, a, b };
        break;
      }
      // Reject echoed controls even when the display labels differ.
      const reflection = sim.code === 'FİZ.11.3.2' && key === 'thetaI' && metric.label === 'Yansıma Açısı';
      if (a === x1 && b === x2 && !reflection) continue;
      if (Math.abs(a - b) > Math.max(Math.abs(a), Math.abs(b)) * 0.001) {
        reading ??= { metric, a, b };
        if (!invariant) break;
      }
    }
    if (!reading) continue;
    const { metric, a, b } = reading;
    const inputUnit = control.unit ? ` ${control.unit}` : '';
    const unit = metric.unit ? ` ${metric.unit}` : '';
    const options = ['Artar', 'Azalır', 'Aynı kalır'];
    const answer = options[a === b ? 2 : b > a ? 0 : 1];
    const targetSlot = Math.abs(seed * 31 + attempt + comparisons.length) % options.length;
    const shift = (options.indexOf(answer) - targetSlot + options.length) % options.length;
    if (shift) options.push(...options.splice(0, shift));
    comparisons.push({
      id: `dyn_${sim.code}_${key}`,
      tag: 'Deney Verisiyle Karşılaştırma',
      question: `“${sim.title}” deneyinde iki koşuyu da başlangıçtan başlat. Diğer ayarlar varsayılan değerlerindeyken “${control.label}” ${display(x1)}${inputUnit} yerine ${display(x2)}${inputUnit} olursa, 1 s sonra “${metric.label}” nasıl değişir?`,
      options,
      correct: options.indexOf(answer),
      explain: `Bu iki ayarda ölçülen değer sırasıyla ${display(a)}${unit} ve ${display(b)}${unit}.`
    });
    if (comparisons.length === 2) break;
  }
  questions.push(...comparisons);

  // İki Aşamalı Kavram Yanılgısı Kontrolü (Two-Tier Diagnostic)
  if (typeof sim.misconception === 'string' && sim.misconception.trim().length > 24) {
    const cleanMis = sim.misconception.trim().replace(/\s+/g, ' ');
    const themeLabel = sim.theme || 'Fizik';
    const refCtrl = controls[0]?.label || 'temel değişken';
    const tierSeed = questionSeed(`tier:${sim.code}`);
    const tierOpts = [
      `“${themeLabel}” ilkeleri ve ${refCtrl} ölçümleri bu yargıyı yanlışlar; sonuç ilgili değişkenlerin birlikte incelenmesini gerektirir.`,
      `Bu yargı “${sim.title}” için her ${refCtrl} değerinde geçerlidir; gözlenen sapma yalnızca ölçüm hatasıdır.`,
      `Bu yargı yalnızca birim değiştirildiğinde doğrulanır; ${refCtrl} ile ölçülen büyüklük arasındaki ilişki değişmez.`
    ];
    const correctText = tierOpts[0];
    const slot = (tierSeed + attempt) % tierOpts.length;
    const shift = (tierOpts.indexOf(correctText) - slot + tierOpts.length) % tierOpts.length;
    if (shift) tierOpts.push(...tierOpts.splice(0, shift));
    questions.push({
      id: `tier_${sim.code}`,
      tag: 'Kavram Yanılgısı Kontrolü',
      question: `“${sim.title}” konusunda sık karşılaşılan şu ifadeyi değerlendir: “${cleanMis}” — Deney verilerine göre en doğru bilimsel açıklama hangisidir?`,
      options: tierOpts,
      correct: tierOpts.indexOf(correctText),
      explain: `Kavram notu: ${cleanMis}`
    });
  }
  return questions;
}

/* ============================================================================
 * STİL ENJEKSİYONU (GLASSMORPHIC FLOATING DRAWER/MODAL)
 * ============================================================================ */
function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('socraticHubStyles')) return;
  const style = document.createElement('style');
  style.id = 'socraticHubStyles';
  style.textContent = `
    #socraticHubModal {
      position: fixed;
      inset: 0;
      z-index: 9500;
      display: flex;
      justify-content: flex-end;
      align-items: stretch;
      background: rgba(15, 13, 10, 0.44);
      transition: opacity 180ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
      font-family: var(--font-sans, "Outfit", system-ui, sans-serif);
    }
    #socraticHubModal.hidden {
      display: none !important;
    }
    .soc-drawer {
      width: min(560px, 96vw);
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      border-left: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      box-shadow: -8px 0 24px rgba(0, 0, 0, 0.14);
    }
    .soc-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .soc-title-wrap h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: var(--text-primary, #1f1b16);
      letter-spacing: 0;
    }
    .soc-subtitle {
      font-size: 12px;
      color: var(--text-muted, #756c60);
      margin-top: 2px;
    }
    .soc-header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .soc-badge-pill {
      padding: 4px 8px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-secondary, #575046);
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 12px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .soc-close-btn {
      width: 32px;
      height: 32px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      cursor: pointer;
      font-size: 16px;
      display: grid;
      place-items: center;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-close-btn:hover { background: var(--bg-hover, #e4ded0); }
    .soc-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      padding: 12px 20px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-canvas, #f4f1ea);
    }
    .soc-tab-btn {
      padding: 8px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-secondary, #575046);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-tab-btn.active {
      background: var(--accent, #0f766e);
      border-color: var(--accent, #0f766e);
      color: var(--accent-fg, #ffffff);
    }
    .soc-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .soc-card {
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-lg, 12px);
      padding: 16px;
    }
    .soc-card.accent {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-card.warn {
      border-left: 2px solid var(--danger, #c43235);
    }
    .soc-card.success {
      border-left: 2px solid var(--accent, #0f766e);
    }
    .soc-stepper {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .soc-step-pill {
      padding: 8px;
      border-radius: var(--r-md, 8px);
      font-size: 12px;
      font-weight: 500;
      text-align: center;
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-muted, #756c60);
    }
    .soc-step-pill.active {
      border-color: var(--accent, #0f766e);
      color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-step-pill.done {
      border-color: var(--accent, #0f766e);
      color: var(--text-primary, #1f1b16);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-live-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 12px;
    }
    .soc-metric-box {
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-md, 8px);
      padding: 12px;
    }
    .soc-metric-lbl {
      font-size: 12px;
      color: var(--text-muted, #756c60);
      letter-spacing: 0;
    }
    .soc-metric-val {
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 16px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: var(--accent, #0f766e);
      margin-top: 4px;
    }
    .soc-btn-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    .soc-btn {
      padding: 8px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-btn:hover { border-color: var(--border-strong, rgba(31, 27, 22, 0.18)); background: var(--bg-hover, #e4ded0); }
    .soc-btn.primary {
      background: var(--accent, #0f766e);
      border-color: var(--accent, #0f766e);
      color: var(--accent-fg, #ffffff);
    }
    .soc-btn.primary:hover { filter: brightness(1.05); }
    .soc-btn.selected {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      color: var(--accent, #0f766e);
    }
    .soc-btn.sm { padding: 4px 12px; font-size: 12px; }
    .soc-mission-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .soc-mission-card {
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-lg, 12px);
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .soc-mission-card.earned {
      border-left: 2px solid var(--accent, #0f766e);
    }
    .soc-mission-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .soc-tag {
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-secondary, #575046);
      font-weight: 500;
    }
    .soc-tag.earned {
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      border-color: var(--accent, #0f766e);
      color: var(--accent, #0f766e);
    }
    .soc-progress-track {
      height: 6px;
      border-radius: 3px;
      background: var(--bg-surface, #fdfbf7);
      overflow: hidden;
      margin-top: 8px;
    }
    .soc-progress-fill {
      height: 100%;
      background: var(--accent, #0f766e);
      transition: transform 240ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-yks-opt {
      width: 100%;
      text-align: left;
      padding: 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      font-size: 13px;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
      margin-top: 8px;
    }
    .soc-yks-opt:hover:not(:disabled) {
      border-color: var(--accent, #0f766e);
      background: var(--bg-hover, #e4ded0);
    }
    .soc-yks-opt.correct {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      color: var(--text-primary, #1f1b16);
    }
    .soc-yks-opt.wrong {
      border-color: var(--danger, #c43235);
      background: var(--danger-soft, rgba(196, 50, 53, 0.09));
      color: var(--text-primary, #1f1b16);
    }
    .soc-p { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--text-secondary, #575046); }
    .soc-h4 { margin: 0; font-size: 14px; font-weight: 500; color: var(--text-primary, #1f1b16); }
    .soc-filter-row { display: flex; gap: 8px; flex-wrap: wrap; }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
 * ANA KONTROLCÜ: createSocraticMissionsController
 * ============================================================================ */
export function createSocraticMissionsController({
  getActiveSim,
  getSimState,
  getAllSims,
  selectSimByCode,
  showToast,
  onBadgeEarned,
  audioFx
} = {}) {
  let modalEl = null;
  let activeTab = 'socratic';
  let lastFocused = null;
  let gradeFilter = 'all';

  // Per-sim Socratic Inquiry session memory
  const inquiryMap = new Map();

  // YKS Quiz session state
  let yksDeckSimCode = '';
  let yksQuestions = [];
  let yksAttempt = 0;
  let yksIdx = 0;
  let yksAnswered = null;
  let yksScore = { correct: 0, total: 0 };

  // Persisted Badges
  function loadBadges() {
    try {
      const raw = localStorage.getItem(BADGE_STORAGE_KEY);
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
    } catch (_) {
      return [];
    }
  }

  let earnedBadges = new Set(loadBadges());

  function saveBadges() {
    try {
      localStorage.setItem(BADGE_STORAGE_KEY, JSON.stringify([...earnedBadges]));
    } catch (_) {}
  }

  function getBadges() {
    return MISSIONS.filter((m) => earnedBadges.has(m.id)).map((m) => ({
      id: m.id,
      code: m.code,
      grade: m.grade,
      badgeName: m.badgeName,
      badgeIcon: m.badgeIcon,
      title: m.title
    }));
  }

  // Only explicit task measurements count. Keep comparison evidence across mode
  // switches just like the data table, until that experiment's data is cleared.
  const comparisons = new Map();

  function clearMissionEvidence(code = getActiveSim?.()?.code) {
    comparisons.delete(code);
  }

  function matchesPair(mission, sim, st, measured) {
    const outcome = mission.compare.outcome(measured);
    if (typeof outcome !== 'boolean') return false;
    const values = sim.controls.map(c => st[c.id]);
    const evidence = comparisons.get(sim.code) ?? { trials: new Map() };
    const { trials } = evidence;
    // Either order is valid, including a return to the default settings.
    const matched = [...trials.values()].some(trial => trial.outcome !== outcome
      && values.filter((value, i) => value !== trial.values[i]).length === 1);
    trials.set(JSON.stringify(values), { values, outcome });
    evidence.hint = mission.compare.next(outcome) + ' Önceki kayda göre tek bir ayarı değiştir.';
    comparisons.set(sim.code, evidence);
    return matched;
  }

  function missionFor(code) {
    const mission = MISSIONS.find(m => m.code === code);
    if (mission) return { ...mission, earned: earnedBadges.has(mission.id), hint: comparisons.get(code)?.hint };
  }

  function getBadgeCount() {
    return earnedBadges.size;
  }

  function awardMission(mission) {
    if (!mission || earnedBadges.has(mission.id)) return false;
    earnedBadges.add(mission.id);
    saveBadges();
    audioFx?.playSuccess?.();
    showToast?.(`Rozet kazanıldı: ${mission.badgeName} (${mission.code})`);
    onBadgeEarned?.(mission, getBadges());
    if (modalEl && !modalEl.classList.contains('hidden')) {
      render();
    }
    return true;
  }

  function checkMissionLive(measured) {
    const sim = getActiveSim?.();
    if (!sim || !measured) return null;
    const rawSt = getSimState?.() || {};
    const st = buildSafeState(sim, rawSt);

    const matching = MISSIONS.filter((m) => m.code === sim.code && !earnedBadges.has(m.id));
    for (const mission of matching) {
      try {
        if (mission.study) {
          if (!sim.study || !studySheet(sim, rawSt).ready) continue;
          awardMission(mission);
          return mission;
        }
        const changed = sim.controls.some(control => (!mission.evidenceControls || mission.evidenceControls.includes(control.id))
          && String(st[control.id]) !== String(control.default));
        const met = mission.compare
          ? matchesPair(mission, sim, st, measured)
          : changed && mission.check(st, measured);
        if (met) {
          awardMission(mission);
          return mission;
        }
      } catch (_) {}
    }
    return null;
  }

  function getInquiryState(simCode) {
    if (!inquiryMap.has(simCode)) {
      inquiryMap.set(simCode, {
        stage: 1,
        hypothesis: null,
        beforeSnap: null,
        afterSnap: null,
        reflectionText: '',
        showMisconception: false,
        showMisconceptionAnswer: false,
        showOutcome: false
      });
    }
    return inquiryMap.get(simCode);
  }

  function getPrimaryPair(sim, st) {
    const numCtrls = getNumericControls(sim).filter(c => isControlVisible(c, st));
    const ctrl = numCtrls.find(item => item.id === sim?.inquiryPair?.control)
      || numCtrls[0] || sim?.controls?.find(c => isControlVisible(c, st)) || null;
    const ctrlKey = getControlKey(ctrl);
    const varVal = ctrlKey ? st[ctrlKey] : undefined;
    const measured = safeMeasure(sim, st);
    const metrics = measured.metrics || [];
    const metric = metrics.find(item => item.label === sim?.inquiryPair?.metric)
      ?? metrics.find(item => Number.isFinite(parseMetricNumber(item.value))
        && item.label !== ctrl?.label && (!ctrl?.unit || item.unit !== ctrl.unit))
      ?? metrics.find(item => item.label !== ctrl?.label && (!ctrl?.unit || item.unit !== ctrl.unit))
      ?? null;
    return {
      ctrl,
      ctrlKey,
      varVal,
      varNum: parseMetricNumber(varVal),
      metric,
      metricNum: metric ? parseMetricNumber(metric.value) : NaN,
      measured
    };
  }

  function buildReflectionQuestion(inq) {
    const b = inq.beforeSnap;
    const a = inq.afterSnap;
    if (!b || !a) return '';

    const dVar = a.varNum - b.varNum;
    const dMet = a.metricNum - b.metricNum;
    const tol = Math.max(1e-4, Math.abs(b.metricNum) * 0.01);

    let trend;
    if (!Number.isFinite(dMet) || Math.abs(dMet) <= tol) {
      trend = 'degismez';
    } else if (dMet > 0) {
      trend = 'artar';
    } else {
      trend = 'azalir';
    }

    const dirVarText =
      Number.isFinite(dVar) && Math.abs(dVar) > 1e-6
        ? dVar > 0
          ? `"${a.varLabel}" artırıldığında`
          : `"${a.varLabel}" azaltıldığında`
        : `"${a.varLabel}" değiştirildiğinde`;

    let socraticPrompt = '';
    if (trend === 'artar') {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri arttı (${b.metricVal} → ${a.metricVal} ${a.metricUnit}). Bu artış doğrusal mı yoksa eğrisel mi? Grafikteki eğriye bakıp bir ara değer daha ölçerek kontrol et.`;
    } else if (trend === 'azalir') {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri azaldı (${b.metricVal} → ${a.metricVal} ${a.metricUnit}). Bu azalış ters orantılı mı yoksa sabit eğimli mi? Değeri yarıya indirip veya iki katına çıkarıp oranı incele.`;
    } else {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri değişmedi (${a.metricVal} ${a.metricUnit}). Bu büyüklük neden bu değişkenden bağımsız olabilir? Başka bir kontrolü değiştirip gözlemle.`;
    }

    if (inq.hypothesis) {
      const matched =
        (dVar >= 0 && inq.hypothesis === trend) ||
        (dVar < 0 &&
          ((inq.hypothesis === 'artar' && trend === 'azalir') ||
            (inq.hypothesis === 'azalir' && trend === 'artar') ||
            (inq.hypothesis === 'degismez' && trend === 'degismez')));
      const hypNote = matched
        ? 'İlk hipotezinle uyumlu bir gözlem yakaladın.'
        : 'Gözlemin ilk hipotezinden farklı çıktı; fizikte önemli keşifler bu farkları sorgulayarak başlar.';
      return `${hypNote} ${socraticPrompt}`;
    }
    return socraticPrompt;
  }

  function ensureModal() {
    if (typeof document === 'undefined') return null;
    ensureStyles();
    if (!modalEl) {
      modalEl = document.getElementById('socraticHubModal');
      if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'socraticHubModal';
        modalEl.className = 'hidden';
        modalEl.setAttribute('role', 'dialog');
        modalEl.setAttribute('aria-modal', 'true');
        modalEl.setAttribute('aria-label', 'Sokratik Laboratuvar Asistanı ve Görevler');
        document.body.appendChild(modalEl);

        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl) close();
        });
        window.addEventListener('keydown', (e) => {
          if (!modalEl || modalEl.classList.contains('hidden')) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
          }
          if (e.key === 'Tab') {
            const focusable = Array.from(modalEl.querySelectorAll(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )).filter((el) => el.offsetParent !== null);
            if (!focusable.length) {
              e.preventDefault();
              return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        });
      }
    }
    return modalEl;
  }

  function renderSocraticTab(sim, st) {
    if (!sim) {
      return `<div class="soc-card"><p class="soc-p">Sokratik rehberi kullanmak için önce bir deney simülasyonu seç.</p></div>`;
    }
    const inq = getInquiryState(sim.code);
    const pair = getPrimaryPair(sim, st);
    const varLabel = pair.ctrl?.label || 'Birincil Değişken';
    const varUnit = pair.ctrl?.unit || '';
    const varDisplay = pair.varVal !== undefined ? `${pair.varVal} ${varUnit}`.trim() : '—';
    const metricLabel = pair.metric?.label || 'Ölçülen Değer';
    const metricUnit = pair.metric?.unit || '';
    const metricDisplay = pair.metric ? `${pair.metric.value} ${metricUnit}`.trim() : '—';

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="soc-tag">${formatMathHTML(curriculumLabel(sim))}</span>
          <button type="button" class="soc-btn sm" id="btnSocResetLoop">Döngüyü Sıfırla</button>
        </div>
        <h4 class="soc-h4" style="margin-top:6px;">${formatMathHTML(sim.title || '')}</h4>
        <div class="soc-live-grid">
          <div class="soc-metric-box">
            <div class="soc-metric-lbl">Birincil Değişken · ${formatMathHTML(varLabel)}</div>
            <div class="soc-metric-val">${formatMathHTML(varDisplay)}</div>
          </div>
          <div class="soc-metric-box">
            <div class="soc-metric-lbl">Canlı Ölçüm · ${formatMathHTML(metricLabel)}</div>
            <div class="soc-metric-val">${formatMathHTML(metricDisplay)}</div>
          </div>
        </div>
      </div>

      <div class="soc-stepper">
        <div class="soc-step-pill ${inq.stage === 1 ? 'active' : inq.stage > 1 ? 'done' : ''}">1. Hipotez Kur</div>
        <div class="soc-step-pill ${inq.stage === 2 ? 'active' : inq.stage > 2 ? 'done' : ''}">2. Gözlemle</div>
        <div class="soc-step-pill ${inq.stage === 3 ? 'active' : ''}">3. Doğrula</div>
      </div>

      <div class="soc-card">
        <h4 class="soc-h4">1. Aşama — Hipotezini Oluştur</h4>
        <p class="soc-p">
          Sürgüye dokunmadan önce tahmin et: <b>${formatMathHTML(varLabel)}</b> değerini artırırsan
          <b>${formatMathHTML(metricLabel)}</b> nasıl değişir?
        </p>
        <div class="soc-btn-row">
          <button type="button" class="soc-btn ${inq.hypothesis === 'artar' ? 'selected' : ''}" data-hyp="artar" aria-pressed="${inq.hypothesis === 'artar'}">Artar</button>
          <button type="button" class="soc-btn ${inq.hypothesis === 'azalir' ? 'selected' : ''}" data-hyp="azalir" aria-pressed="${inq.hypothesis === 'azalir'}">Azalır</button>
          <button type="button" class="soc-btn ${inq.hypothesis === 'degismez' ? 'selected' : ''}" data-hyp="degismez" aria-pressed="${inq.hypothesis === 'degismez'}">Değişmez</button>
        </div>
      </div>

      <div class="soc-card ${inq.stage === 2 ? 'accent' : ''}">
        <h4 class="soc-h4">2. Aşama — Değişkeni Değiştirip Gözlemle</h4>
        <p class="soc-p">
          ${
            inq.beforeSnap
              ? `Başlangıç kaydın alındı: <b>${formatMathHTML(inq.beforeSnap.varLabel)} = ${formatMathHTML(String(inq.beforeSnap.varVal))} ${formatMathHTML(inq.beforeSnap.varUnit)}</b> → <b>${formatMathHTML(inq.beforeSnap.metricLabel)} = ${formatMathHTML(String(inq.beforeSnap.metricVal))} ${formatMathHTML(inq.beforeSnap.metricUnit)}</b>. Şimdi kontrol panelinden sürgüyü değiştir ve gözlemini kaydet.`
              : `Önce yukarıdan hipotezini seç veya mevcut durumu kaydetmek için "Gözlemimi Kaydet" düğmesine tıkla.`
          }
        </p>
        <div class="soc-btn-row">
          <button type="button" class="soc-btn primary" id="btnSocRecordObs">Gözlemimi Kaydet</button>
          <button type="button" class="soc-btn" id="btnSocRefreshLive">Canlı Değeri Yenile</button>
        </div>
      </div>

      ${
        inq.afterSnap
          ? `
        <div class="soc-card success">
          <h4 class="soc-h4">3. Aşama — Sokratik Yansıtma & İlişkiyi Doğrula</h4>
          <p class="soc-p">${formatMathHTML(inq.reflectionText)}</p>
          <div class="soc-live-grid">
            <div class="soc-metric-box">
              <div class="soc-metric-lbl">Önce</div>
              <div class="soc-metric-val" style="font-size:13.5px;">${formatMathHTML(`${inq.beforeSnap.varVal} ${inq.beforeSnap.varUnit} → ${inq.beforeSnap.metricVal} ${inq.beforeSnap.metricUnit}`)}</div>
            </div>
            <div class="soc-metric-box">
              <div class="soc-metric-lbl">Sonra</div>
              <div class="soc-metric-val" style="font-size:13.5px;">${formatMathHTML(`${inq.afterSnap.varVal} ${inq.afterSnap.varUnit} → ${inq.afterSnap.metricVal} ${inq.afterSnap.metricUnit}`)}</div>
            </div>
          </div>
          ${
            sim.outcome
              ? `
            <div class="soc-btn-row">
              <button type="button" class="soc-btn sm" id="btnSocToggleOutcome">${inq.showOutcome ? 'Kazanım Özetini Gizle' : 'Kazanım Özetini Gör'}</button>
            </div>
            ${inq.showOutcome ? `<p class="soc-p" style="color:var(--text-primary);">${formatMathHTML(sim.outcome)}</p>` : ''}
          `
              : ''
          }
        </div>
      `
          : ''
      }

      <div class="soc-card warn">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <h4 class="soc-h4">Tahminini sına</h4>
          <button type="button" class="soc-btn sm" id="btnSocMisconception">Araştırma sorusu</button>
        </div>
        ${
          inq.showMisconception
            ? `
          <p class="soc-p">${formatMathHTML(evidenceQuestion(sim))}</p>
        `
            : `<p class="soc-p">Yanıtını deney verileriyle sınamak için araştırma sorusunu aç.</p>`
        }
      </div>

      ${
        Array.isArray(sim.steps) && sim.steps.length
          ? `
        <div class="soc-card">
          <h4 class="soc-h4">Deney Yönerge Adımları</h4>
          <ol class="soc-p" style="padding-left:18px;margin-top:6px;">
            ${sim.steps.map((step) => `<li style="margin-bottom:4px;">${formatMathHTML(step)}</li>`).join('')}
          </ol>
        </div>
      `
          : ''
      }
    `;
  }

  function renderMissionsTab(sim) {
    const earnedCount = earnedBadges.size;
    const pct = Math.round((earnedCount / MISSIONS.length) * 100);
    const filtered = gradeFilter === 'all' ? MISSIONS : MISSIONS.filter((m) => String(m.grade) === String(gradeFilter));

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h4 class="soc-h4">Laboratuvar Rozet İlerlemesi</h4>
          <span class="soc-badge-pill">${earnedCount} / ${MISSIONS.length}</span>
        </div>
        <div class="soc-progress-track">
          <div class="soc-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="soc-filter-row" style="margin-top:10px;">
          ${['all', '9', '10', '11', '12']
            .map(
              (g) =>
                `<button type="button" class="soc-btn sm ${gradeFilter === g ? 'selected' : ''}" data-grade="${g}">${
                  g === 'all'
                    ? `Tümü (${MISSIONS.length})`
                    : `${g}. Sınıf (${MISSIONS.filter((m) => String(m.grade) === g).length})`
                }</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="soc-mission-list">
        ${filtered
          .map((m) => {
            const isEarned = earnedBadges.has(m.id);
            const isCurrent = sim?.code === m.code;
            return `
              <div class="soc-mission-card ${isEarned ? 'earned' : ''}">
                <div class="soc-mission-top">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="soc-tag">${m.grade}. Sınıf</span>
                    <span class="soc-tag">${escapeHTML(m.code)}</span>
                    ${isCurrent ? `<span class="soc-tag" style="background:var(--accent-soft);border-color:var(--accent);color:var(--accent);">Aktif Deney</span>` : ''}
                  </div>
                  <span class="soc-tag ${isEarned ? 'earned' : ''}">${isEarned ? escapeHTML(m.badgeName) : 'Bekliyor'}</span>
                </div>
                <h4 class="soc-h4">${formatMathHTML(m.title)}</h4>
                <p class="soc-p" style="margin-top:0;">${formatMathHTML(m.brief)} ${m.study ? 'Ayarlar panelinde çalışmayı tamamla.' : "Sonucu Deney Defteri'ne kaydet."}</p>
                <div class="soc-btn-row" style="margin-top:4px;">
                  <button type="button" class="soc-btn sm" data-goto-code="${escapeHTML(m.code)}">Deneye Git</button>
                  <button type="button" class="soc-btn sm primary" data-verify-id="${escapeHTML(m.id)}">Görevi Doğrula</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function ensureYksDeck(sim, st, force = false) {
    if (!sim) {
      yksQuestions = [];
      yksDeckSimCode = '';
      return;
    }
    const deckKey = `${sim.code}:${st?.activeScreen || ''}`;
    if (force || yksDeckSimCode !== deckKey) {
      yksAttempt = deckKey === yksDeckSimCode ? yksAttempt + 1 : 0;
      yksDeckSimCode = deckKey;
      yksScore = { correct: 0, total: 0 };
      yksQuestions = generateYksQuestionsForSim(sim, st, yksAttempt);
      yksIdx = 0;
      yksAnswered = null;
    }
  }

  function renderYksTab(sim, st) {
    if (!sim) {
      return `<div class="soc-card"><p class="soc-p">Kavram testi için önce bir deney simülasyonu seç.</p></div>`;
    }
    ensureYksDeck(sim, st, false);
    const q = yksQuestions[yksIdx];

    if (!q) {
      return `<div class="soc-card"><p class="soc-p">Bu simülasyon için dinamik soru üretilemedi. Başka bir deney seçebilirsin.</p></div>`;
    }

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="soc-tag">${escapeHTML(curriculumLabel(sim))} · Soru ${yksIdx + 1} / ${yksQuestions.length}</span>
          <span class="soc-badge-pill">Skor: ${yksScore.correct} / ${yksScore.total}</span>
        </div>
        <div style="margin-top:8px;font-size:12px;color:var(--text-muted);">${formatMathHTML(q.tag)}</div>
        <h4 class="soc-h4" style="margin-top:6px;line-height:1.45;">${formatMathHTML(q.question)}</h4>

        <div style="margin-top:10px;">
          ${q.options
            .map((opt, idx) => {
              let cls = 'soc-yks-opt';
              if (yksAnswered !== null) {
                if (idx === yksAnswered && idx === q.correct) cls += ' correct';
                else if (idx === yksAnswered && idx !== q.correct) cls += ' wrong';
              }
              return `
                <button type="button" class="${cls}" data-yks-opt="${idx}" ${yksAnswered !== null ? 'disabled' : ''}>
                  <b>${String.fromCharCode(65 + idx)})</b> ${formatMathHTML(opt)}
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          yksAnswered !== null
            ? `
          <div class="soc-card ${yksAnswered === q.correct ? 'success' : 'warn'}" style="margin-top:12px;">
            <h4 class="soc-h4">${yksAnswered === q.correct ? 'Doğru cevap' : 'Tekrar düşünelim'}</h4>
            <p class="soc-p">${formatMathHTML(q.explain)}</p>
          </div>
        `
            : ''
        }

        <div class="soc-btn-row" style="margin-top:12px;justify-content:space-between;">
          <button type="button" class="soc-btn sm" id="btnYksRegen">Yeniden dene</button>
          <button type="button" class="soc-btn sm primary" id="btnYksNext">${
            yksIdx + 1 < yksQuestions.length ? 'Sonraki Soru' : 'Başa Dön'
          }</button>
        </div>
      </div>
    `;
  }

  function render() {
    const el = ensureModal();
    if (!el) return;
    const sim = getActiveSim?.();
    const st = buildSafeState(sim, getSimState?.());

    let contentHtml = '';
    if (activeTab === 'socratic') contentHtml = renderSocraticTab(sim, st);
    else if (activeTab === 'missions') contentHtml = renderMissionsTab(sim);
    else contentHtml = renderYksTab(sim, st);

    el.innerHTML = `
      <div class="soc-drawer">
        <div class="soc-header">
          <div class="soc-title-wrap">
            <h3>Sokratik Asistan ve Görevler</h3>
            <div class="soc-subtitle">${formatMathHTML(sim ? `${sim.code} — ${sim.title}` : 'TYMM Sanal Fizik Laboratuvarı')}</div>
          </div>
          <div class="soc-header-right">
            <span class="soc-badge-pill">${earnedBadges.size} / ${MISSIONS.length}</span>
            <button type="button" class="soc-close-btn" id="btnSocClose" aria-label="Kapat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
        </div>

        <div class="soc-tabs" role="tablist" aria-label="Asistan bölümleri">
          <button type="button" role="tab" id="socTabSocratic" aria-controls="socTabBody" aria-selected="${activeTab === 'socratic'}" tabindex="${activeTab === 'socratic' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'socratic' ? 'active' : ''}" data-tab="socratic">Sokratik Rehber</button>
          <button type="button" role="tab" id="socTabMissions" aria-controls="socTabBody" aria-selected="${activeTab === 'missions'}" tabindex="${activeTab === 'missions' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'missions' ? 'active' : ''}" data-tab="missions">Görevler (${earnedBadges.size}/${MISSIONS.length})</button>
          <button type="button" role="tab" id="socTabYks" aria-controls="socTabBody" aria-selected="${activeTab === 'yks'}" tabindex="${activeTab === 'yks' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'yks' ? 'active' : ''}" data-tab="yks">Kavram Testi</button>
        </div>

        <div id="socTabBody" class="soc-body" role="tabpanel" aria-labelledby="socTab${activeTab === 'socratic' ? 'Socratic' : activeTab === 'missions' ? 'Missions' : 'Yks'}">${contentHtml}</div>
      </div>
    `;

    bindEvents(sim, st);
  }

  function bindEvents(sim, st) {
    if (!modalEl) return;

    modalEl.querySelector('#btnSocClose')?.addEventListener('click', close);

    modalEl.querySelectorAll('.soc-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab || 'socratic';
        render();
        modalEl.querySelector('.soc-tab-btn.active')?.focus();
      });
      btn.addEventListener('keydown', (event) => {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const tabs = [...modalEl.querySelectorAll('.soc-tab-btn')];
        const index = tabs.indexOf(btn);
        let nextIndex = index;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        activeTab = tabs[nextIndex]?.dataset.tab || activeTab;
        render();
        modalEl.querySelector('.soc-tab-btn.active')?.focus();
      });
    });

    // Socratic Tab Events
    if (activeTab === 'socratic' && sim) {
      const inq = getInquiryState(sim.code);
      const pair = getPrimaryPair(sim, st);

      modalEl.querySelector('#btnSocResetLoop')?.addEventListener('click', () => {
        inquiryMap.delete(sim.code);
        render();
      });

      modalEl.querySelectorAll('[data-hyp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          inq.hypothesis = btn.dataset.hyp;
          inq.beforeSnap = {
            varLabel: pair.ctrl?.label || 'Değişken',
            varVal: pair.varVal ?? '—',
            varNum: pair.varNum,
            varUnit: pair.ctrl?.unit || '',
            metricLabel: pair.metric?.label || 'Ölçüm',
            metricVal: pair.metric?.value ?? '—',
            metricNum: pair.metricNum,
            metricUnit: pair.metric?.unit || ''
          };
          inq.afterSnap = null;
          inq.stage = 2;
          render();
        });
      });

      modalEl.querySelector('#btnSocRecordObs')?.addEventListener('click', () => {
        const freshSt = buildSafeState(sim, getSimState?.());
        const freshPair = getPrimaryPair(sim, freshSt);
        const snap = {
          varLabel: freshPair.ctrl?.label || 'Değişken',
          varVal: freshPair.varVal ?? '—',
          varNum: freshPair.varNum,
          varUnit: freshPair.ctrl?.unit || '',
          metricLabel: freshPair.metric?.label || 'Ölçüm',
          metricVal: freshPair.metric?.value ?? '—',
          metricNum: freshPair.metricNum,
          metricUnit: freshPair.metric?.unit || ''
        };

        if (!inq.beforeSnap) {
          inq.beforeSnap = snap;
          inq.stage = 2;
          showToast?.('Başlangıç gözlemi kaydedildi. Şimdi sürgüyü değiştirip tekrar tıkla.');
          render();
          return;
        }

        if (
          Number.isFinite(snap.varNum) &&
          Number.isFinite(inq.beforeSnap.varNum) &&
          Math.abs(snap.varNum - inq.beforeSnap.varNum) < 1e-6
        ) {
          showToast?.(`Önce "${snap.varLabel}" sürgüsünü değiştir, sonra gözlemini kaydet.`);
          return;
        }

        inq.afterSnap = snap;
        inq.reflectionText = buildReflectionQuestion(inq);
        inq.stage = 3;
        audioFx?.playSuccess?.();
        render();
      });

      modalEl.querySelector('#btnSocRefreshLive')?.addEventListener('click', () => render());

      modalEl.querySelector('#btnSocMisconception')?.addEventListener('click', () => {
        inq.showMisconception = !inq.showMisconception;
        render();
      });

      modalEl.querySelector('#btnSocToggleOutcome')?.addEventListener('click', () => {
        inq.showOutcome = !inq.showOutcome;
        render();
      });
    }

    // Missions Tab Events
    if (activeTab === 'missions') {
      modalEl.querySelectorAll('[data-grade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gradeFilter = btn.dataset.grade || 'all';
          render();
        });
      });

      modalEl.querySelectorAll('[data-goto-code]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.dataset.gotoCode;
          if (code) {
            selectSimByCode?.(code);
            close();
            showToast?.(`${code} deneyine geçildi. Ayarlar panelindeki yönergeleri izle.`);
          }
        });
      });

      modalEl.querySelectorAll('[data-verify-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = MISSIONS.find((x) => x.id === btn.dataset.verifyId);
          if (!m) return;
          const active = getActiveSim?.();
          if (!active || active.code !== m.code) {
            selectSimByCode?.(m.code);
            showToast?.(`Önce ${m.code} deneyine geçildi. Ayarlar panelindeki yönergeleri izle.`);
            render();
            return;
          }
          if (earnedBadges.has(m.id)) {
            showToast?.(`Bu rozet kazanıldı: ${m.badgeName}`);
          } else {
            showToast?.(m.study ? 'Ayarlar panelindeki çalışmayı tamamla.' : 'Hedefe ulaşmak için ilgili değişkenleri ayarla ve Deney Defteri\'nde ölçüm kaydet.');
          }
        });
      });
    }

    // YKS Tab Events
    if (activeTab === 'yks' && sim) {
      modalEl.querySelectorAll('[data-yks-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (yksAnswered !== null) return;
          const idx = Number(btn.dataset.yksOpt);
          const q = yksQuestions[yksIdx];
          if (!q) return;
          yksAnswered = idx;
          yksScore.total++;
          if (idx === q.correct) {
            yksScore.correct++;
            audioFx?.playSuccess?.();
          }
          render();
        });
      });

      modalEl.querySelector('#btnYksNext')?.addEventListener('click', () => {
        if (yksQuestions.length === 0) return;
        yksIdx = (yksIdx + 1) % yksQuestions.length;
        if (yksIdx === 0) yksScore = { correct: 0, total: 0 };
        yksAnswered = null;
        render();
      });

      modalEl.querySelector('#btnYksRegen')?.addEventListener('click', () => {
        ensureYksDeck(sim, buildSafeState(sim, getSimState?.()), true);
        render();
      });
    }
  }

  function open(tab = 'socratic') {
    activeTab = ['socratic', 'missions', 'yks'].includes(tab) ? tab : 'socratic';
    const el = ensureModal();
    if (!el) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    el.classList.remove('hidden');
    render();
    const initial = el.querySelector('.soc-tab-btn.active') || el.querySelector('button, [href], input, select, textarea');
    initial?.focus?.();
  }

  function close() {
    modalEl?.classList.add('hidden');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  return {
    open,
    close,
    checkMissionLive,
    clearMissionEvidence,
    missionFor,
    getBadges,
    getBadgeCount
  };
}
