/* ==========================================================================
   Fizik Stüdyo · Alternatif Anasayfa Tasarımları
   Ortak veri motoru — katalog arama, filtre, ders planı, derin bağlantılar.
   Bağımlılık yoktur; file:// üzerinden de çalışır.
   ========================================================================== */
(function () {
  'use strict';

  var ITEMS = Array.isArray(window.FIZIK_CATALOG) ? window.FIZIK_CATALOG.slice() : [];
  var PLAN_KEY = 'fizik_alternatif_ders_plani_v1';
  // Derinlik farklı klasörler için sayfa, engine'den önce window.FIZIK_APP_BASE tanımlayabilir.
  var APP_BASE = (typeof window !== 'undefined' && window.FIZIK_APP_BASE) ? window.FIZIK_APP_BASE : '../../index.html';

  var THEME_ORDER = [
    'Fizik Bilimi ve Kariyer Keşfi',
    'Kuvvet ve Hareket',
    'Akışkanlar',
    'Enerji',
    'Elektrik',
    'Dalgalar',
    'Elektrik ve Manyetizma',
    'Optik',
    'Madde ve Doğası'
  ];

  var THEME_INFO = {
    'Fizik Bilimi ve Kariyer Keşfi': { short: 'Fizik Bilimi', slug: 'bilim', hue: 'bilim' },
    'Kuvvet ve Hareket': { short: 'Kuvvet ve Hareket', slug: 'kuvvet', hue: 'kuvvet' },
    'Akışkanlar': { short: 'Akışkanlar', slug: 'akiskanlar', hue: 'akiskanlar' },
    'Enerji': { short: 'Enerji', slug: 'enerji', hue: 'enerji' },
    'Elektrik': { short: 'Elektrik', slug: 'elektrik', hue: 'elektrik' },
    'Dalgalar': { short: 'Dalgalar', slug: 'dalgalar', hue: 'dalgalar' },
    'Elektrik ve Manyetizma': { short: 'Elektrik & Manyetizma', slug: 'em', hue: 'em' },
    'Optik': { short: 'Optik', slug: 'optik', hue: 'optik' },
    'Madde ve Doğası': { short: 'Madde ve Doğası', slug: 'madde', hue: 'madde' }
  };

  var TIER_LABEL = { temel: 'Temel', zengin: 'Zenginleştirme', destek: 'Destekleme' };
  var TIER_SHORT = { temel: 'Temel', zengin: 'Zengin', destek: 'Destek' };

  var GRADE_LABEL = { 9: '9. Sınıf', 10: '10. Sınıf', 11: '11. Sınıf', 12: '12. Sınıf' };
  var GRADE_TONE = { 9: 'teal', 10: 'amber', 11: 'coral', 12: 'violet' };

  // Günün deneyi için editör seçkisi (her sınıftan, görsel olarak ilgi çekici deneyler)
  var DAILY_POOL = [
    'FİZ.10.3.1', 'FİZ.11.3.8', 'FİZ.9.3.2', 'FİZ.12.3.3', 'FİZ.10.4.4',
    'FİZ.9.2.4', 'FİZ.11.2.13', 'FİZ.12.4.2', 'FİZ.10.2.4', 'FİZ.9.4.3',
    'FİZ.11.2.9', 'FİZ.12.1.4', 'FİZ.9.4.1', 'FİZ.10.4.6-doppler', 'FİZ.11.3.7',
    'FİZ.12.2.1', 'FİZ.11.1.7', 'FİZ.9.3.5'
  ];

  /* ---------- Türkçe duyarlı, aksan bağımsız arama normalizasyonu ---------- */
  var FOLD = {
    'ı': 'i', 'İ': 'i', 'I': 'i', 'i': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g',
    'ç': 'c', 'Ç': 'c', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u', 'â': 'a', 'Â': 'a',
    'î': 'i', 'Î': 'i', 'û': 'u', 'Û': 'u', 'é': 'e', 'è': 'e', 'ê': 'e'
  };

  function fold(value) {
    var s = String(value == null ? '' : value);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      out += Object.prototype.hasOwnProperty.call(FOLD, ch) ? FOLD[ch] : ch;
    }
    return out.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- Katalog indeksleme ---------- */
  var byCode = Object.create(null);
  ITEMS.forEach(function (item) {
    item._fold = fold([item.code, item.title, item.theme, item.outcome, item.skill,
      THEME_INFO[item.theme] ? THEME_INFO[item.theme].short : '', GRADE_LABEL[item.grade], TIER_LABEL[item.tier]].join(' '));
    item._titleFold = fold(item.title);
    item._codeFold = fold(item.code);
    item.themeShort = THEME_INFO[item.theme] ? THEME_INFO[item.theme].short : item.theme;
    item.themeSlug = THEME_INFO[item.theme] ? THEME_INFO[item.theme].slug : 'diger';
    item.tierLabel = TIER_LABEL[item.tier] || item.tier;
    item.tierShort = TIER_SHORT[item.tier] || item.tier;
    item.gradeLabel = GRADE_LABEL[item.grade] || item.grade + '. Sınıf';
    byCode[fold(item.code)] = item;
  });

  function get(code) {
    return byCode[fold(code)] || null;
  }

  function countBy(key) {
    var map = {};
    ITEMS.forEach(function (item) { map[item[key]] = (map[item[key]] || 0) + 1; });
    return map;
  }

  var COUNTS = {
    total: ITEMS.length,
    grade: countBy('grade'),
    theme: countBy('theme'),
    tier: countBy('tier')
  };

  var THEMES = THEME_ORDER.filter(function (name) { return COUNTS.theme[name]; }).map(function (name) {
    return {
      name: name,
      short: THEME_INFO[name].short,
      slug: THEME_INFO[name].slug,
      count: COUNTS.theme[name]
    };
  });

  /* ---------- Arama + filtre ---------- */
  function search(query, opts) {
    opts = opts || {};
    var grade = opts.grade && opts.grade !== 'all' ? String(opts.grade) : '';
    var theme = opts.theme && opts.theme !== 'all' ? opts.theme : '';
    var tier = opts.tier && opts.tier !== 'all' ? opts.tier : '';
    var tokens = fold(query).split(' ').filter(Boolean);
    var out = [];
    for (var i = 0; i < ITEMS.length; i++) {
      var item = ITEMS[i];
      if (grade && String(item.grade) !== grade) continue;
      if (theme && item.theme !== theme) continue;
      if (tier && item.tier !== tier) continue;
      if (tokens.length) {
        var hay = item._fold;
        var ok = true;
        for (var t = 0; t < tokens.length; t++) {
          if (hay.indexOf(tokens[t]) === -1) { ok = false; break; }
        }
        if (!ok) continue;
      }
      out.push(item);
    }
    // Sıralama: başlıkta tam eşleşme → başlıkta geçen → kod → geri kalan
    if (tokens.length) {
      var phrase = tokens.join(' ');
      out.sort(function (a, b) {
        var score = function (x) {
          if (x._titleFold === phrase) return 0;
          if (x._titleFold.indexOf(phrase) === 0) return 1;
          if (x._titleFold.indexOf(phrase) > -1) return 2;
          if (x._codeFold === phrase) return 0;
          if (x._codeFold.indexOf(phrase) === 0) return 3;
          return 4;
        };
        return score(a) - score(b) || a.grade - b.grade || a.code.localeCompare(b.code, 'tr');
      });
    }
    return out;
  }

  /* ---------- Derin bağlantılar (gerçek uygulamaya) ---------- */
  function openUrl(code, view) {
    var url = APP_BASE + '?sim=' + encodeURIComponent(code);
    if (view && /^(2d|3d|split)$/.test(view)) url += '&view=' + view;
    return url;
  }

  function catalogUrl(grade) {
    var url = APP_BASE + '?gorunum=katalog';
    if (grade && ['9', '10', '11', '12'].indexOf(String(grade)) > -1) url += '&sinif=' + grade;
    return url;
  }

  var SPACES = [
    { id: 'atolye', name: 'Deneyap Atölyesi', desc: 'Serbest kurulum, devre ve mekanizma tasarımı', url: APP_BASE + '?gorunum=katalog' },
    { id: 'muze', name: 'Bilim İnsanları Müzesi', desc: '50 bilim insanının hayatı ve portreleri', url: APP_BASE + '?gorunum=katalog' },
    { id: 'kampus', name: 'Fizik Şehri · Lise Kampüsü', desc: 'Bilim Lisesi, Teknoloji Vadisi ve Fizik Parkı', url: APP_BASE + '?gorunum=kampus' },
    { id: 'uzay', name: 'Uzay Ajansı', desc: 'Görev merkezi, uydu yörüngeleri ve uzay fiziği', url: APP_BASE + '?gorunum=katalog' },
    { id: 'teknoloji', name: 'Teknoloji Müzesi', desc: 'Mühendislik, havacılık ve modern teknoloji', url: APP_BASE + '?gorunum=katalog' }
  ];

  /* ---------- Ders planı (localStorage + paylaşılabilir bağlantı) ---------- */
  function readPlan() {
    try {
      var raw = JSON.parse(window.localStorage.getItem(PLAN_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      var seen = {};
      return raw.map(function (c) { var it = get(c); return it ? it.code : null; })
        .filter(function (c) { if (!c || seen[c]) return false; seen[c] = 1; return true; });
    } catch (_) { return []; }
  }

  function writePlan(list) {
    try { window.localStorage.setItem(PLAN_KEY, JSON.stringify(list)); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('fizik:plan', { detail: { codes: list.slice() } })); } catch (_) {}
  }

  function planCodes() { return readPlan(); }
  function planItems() { return readPlan().map(get).filter(Boolean); }
  function inPlan(code) { var it = get(code); return !!it && readPlan().indexOf(it.code) > -1; }

  function togglePlan(code) {
    var it = get(code);
    if (!it) return false;
    var list = readPlan();
    var idx = list.indexOf(it.code);
    if (idx > -1) { list.splice(idx, 1); } else { list.push(it.code); }
    writePlan(list);
    return idx === -1;
  }

  function removeFromPlan(code) {
    var list = readPlan().filter(function (c) { return fold(c) !== fold(code); });
    writePlan(list);
  }

  function clearPlan() { writePlan([]); }

  function planShareUrl() {
    var codes = readPlan();
    return APP_BASE + (codes.length ? '?plan=' + codes.map(encodeURIComponent).join(',') : '');
  }

  /* ---------- Deterministik "günün deneyi" ve seçkiler ---------- */
  function dayIndex(date) {
    var d = date || new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  function daily(date) {
    return get(DAILY_POOL[dayIndex(date) % DAILY_POOL.length]) || ITEMS[0];
  }

  function seeded(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pickCount(pool, n, seed) {
    var arr = pool.slice();
    var rnd = seeded(seed == null ? dayIndex() + 7 : seed);
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr.slice(0, n);
  }

  /* ---------- Küçük yardımcılar ---------- */
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms == null ? 120 : ms);
    };
  }

  function param(name) {
    try { return new URLSearchParams(window.location.search).get(name); } catch (_) { return null; }
  }

  function highlight(text, query) {
    var safe = esc(text);
    var tokens = fold(query).split(' ').filter(function (t) { return t.length > 1; });
    if (!tokens.length) return safe;
    // Aksan bağımsız vurgulama için metni kelime kelime dolaş
    return String(text).split(/(\s+)/).map(function (part) {
      var f = fold(part);
      var hit = tokens.some(function (t) { return f.indexOf(t) > -1; });
      return hit ? '<mark>' + esc(part) + '</mark>' : esc(part);
    }).join('');
  }

  window.FizikEngine = {
    items: ITEMS,
    themes: THEMES,
    counts: COUNTS,
    tierLabel: TIER_LABEL,
    tierShort: TIER_SHORT,
    gradeLabel: GRADE_LABEL,
    gradeTone: GRADE_TONE,
    spaces: SPACES,
    appBase: APP_BASE,
    fold: fold,
    esc: esc,
    get: get,
    search: search,
    openUrl: openUrl,
    catalogUrl: catalogUrl,
    plan: {
      codes: planCodes, items: planItems, has: inPlan, toggle: togglePlan,
      remove: removeFromPlan, clear: clearPlan, shareUrl: planShareUrl
    },
    daily: daily,
    pickCount: pickCount,
    seeded: seeded,
    debounce: debounce,
    param: param,
    highlight: highlight
  };
})();
