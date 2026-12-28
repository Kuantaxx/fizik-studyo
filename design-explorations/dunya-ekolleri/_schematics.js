/* ==========================================================================
   Statik Vektör Fizik Şemaları (Canlı Canvas Yok — Sıfır Bağımlılık)
   Her deney temasına göre yüksek kontrastlı teknik SVG diyagramı üretir.
   ========================================================================== */
(function () {
  'use strict';

  function svgWrap(inner, cls) {
    return '<svg class="phys-svg ' + (cls || '') + '" viewBox="0 0 240 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + inner + '</svg>';
  }

  var SCHEMATICS = {
    kuvvet: function (accent) {
      return svgWrap(
        '<line x1="24" y1="100" x2="216" y2="100" stroke="currentColor" stroke-width="1.5" opacity="0.45"/>' +
        '<path d="M40 100 L176 34 L176 100 Z" stroke="currentColor" stroke-width="1.5" opacity="0.55" fill="currentColor" fill-opacity="0.04"/>' +
        '<g transform="rotate(-25.8 112 65)">' +
        '<rect x="92" y="47" width="38" height="24" rx="2" stroke="currentColor" stroke-width="1.8" fill="currentColor" fill-opacity="0.08"/>' +
        '<line x1="111" y1="47" x2="111" y2="22" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<polygon points="111,17 107,25 115,25" fill="' + accent + '"/>' +
        '</g>' +
        '<circle cx="180" cy="30" r="8" stroke="currentColor" stroke-width="1.6"/>' +
        '<line x1="126" y1="53" x2="174" y2="29" stroke="currentColor" stroke-width="1.4"/>' +
        '<line x1="188" y1="30" x2="188" y2="70" stroke="currentColor" stroke-width="1.4"/>' +
        '<rect x="178" y="70" width="20" height="20" rx="2" stroke="' + accent + '" stroke-width="1.6" fill="' + accent + '" fill-opacity="0.14"/>' +
        '<path d="M62 100 A22 22 0 0 0 58 91" stroke="' + accent + '" stroke-width="1.4"/>' +
        '<text x="68" y="95" fill="currentColor" font-size="10" font-family="ui-monospace,monospace" opacity="0.75">θ</text>' +
        '<text x="118" y="25" fill="' + accent + '" font-size="10" font-family="ui-monospace,monospace">Fₙ</text>'
      );
    },
    optik: function (accent) {
      return svgWrap(
        '<line x1="18" y1="64" x2="224" y2="64" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" opacity="0.35"/>' +
        '<polygon points="120,22 78,98 162,98" stroke="currentColor" stroke-width="1.8" fill="' + accent + '" fill-opacity="0.07"/>' +
        '<line x1="26" y1="74" x2="96" y2="65" stroke="currentColor" stroke-width="2"/>' +
        '<line x1="96" y1="65" x2="142" y2="61" stroke="' + accent + '" stroke-width="1.6"/>' +
        '<line x1="142" y1="61" x2="212" y2="48" stroke="#ef4444" stroke-width="1.6"/>' +
        '<line x1="142" y1="61" x2="214" y2="60" stroke="#f59e0b" stroke-width="1.6"/>' +
        '<line x1="142" y1="61" x2="214" y2="72" stroke="#10b981" stroke-width="1.6"/>' +
        '<line x1="142" y1="61" x2="210" y2="85" stroke="#3b82f6" stroke-width="1.6"/>' +
        '<line x1="142" y1="61" x2="204" y2="96" stroke="#8b5cf6" stroke-width="1.6"/>' +
        '<text x="28" y="64" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace" opacity="0.7">n₁</text>' +
        '<text x="115" y="88" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace" opacity="0.7">n₂</text>'
      );
    },
    elektrik: function (accent) {
      return svgWrap(
        '<rect x="42" y="28" width="156" height="64" rx="4" stroke="currentColor" stroke-width="1.5" opacity="0.45"/>' +
        '<circle cx="42" cy="60" r="13" fill="var(--svg-bg, #fff)" stroke="currentColor" stroke-width="1.7"/>' +
        '<path d="M35 60 Q38.5 52 42 60 T49 60" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<path d="M84 28 L89 20 L97 36 L105 20 L113 36 L118 28" stroke="currentColor" stroke-width="1.7" fill="none"/>' +
        '<path d="M138 28 C142 18 148 18 152 28 C156 18 162 18 166 28 C170 18 176 18 180 28" stroke="' + accent + '" stroke-width="1.8" fill="none"/>' +
        '<line x1="115" y1="80" x2="115" y2="104" stroke="currentColor" stroke-width="2"/>' +
        '<line x1="125" y1="80" x2="125" y2="104" stroke="currentColor" stroke-width="2"/>' +
        '<rect x="116" y="88" width="8" height="8" fill="var(--svg-bg, #fff)"/>' +
        '<text x="97" y="15" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace" opacity="0.75">R</text>' +
        '<text x="155" y="15" fill="' + accent + '" font-size="9.5" font-family="ui-monospace,monospace">L</text>' +
        '<text x="116" y="75" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace" opacity="0.75">C</text>'
      );
    },
    em: function (accent) {
      return svgWrap(
        '<rect x="50" y="48" width="44" height="24" rx="2" fill="' + accent + '" fill-opacity="0.16" stroke="' + accent + '" stroke-width="1.7"/>' +
        '<rect x="94" y="48" width="44" height="24" rx="2" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.7"/>' +
        '<text x="68" y="64" fill="' + accent + '" font-size="11" font-weight="700" font-family="ui-monospace,monospace">N</text>' +
        '<text x="112" y="64" fill="currentColor" font-size="11" font-weight="700" font-family="ui-monospace,monospace">S</text>' +
        '<path d="M62 48 C62 18 126 18 126 48" stroke="' + accent + '" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.8"/>' +
        '<path d="M62 72 C62 102 126 102 126 72" stroke="' + accent + '" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.8"/>' +
        '<path d="M168 32 C178 36 178 44 168 48 C178 52 178 60 168 64 C178 68 178 76 168 80 C178 84 178 90 168 94" stroke="currentColor" stroke-width="1.7"/>' +
        '<circle cx="204" cy="62" r="14" stroke="currentColor" stroke-width="1.6"/>' +
        '<line x1="204" y1="62" x2="212" y2="53" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<text x="199" y="72" fill="currentColor" font-size="9" font-family="ui-monospace,monospace">G</text>'
      );
    },
    dalgalar: function (accent) {
      return svgWrap(
        '<line x1="20" y1="60" x2="220" y2="60" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" opacity="0.35"/>' +
        '<line x1="68" y1="18" x2="68" y2="44" stroke="currentColor" stroke-width="3"/>' +
        '<line x1="68" y1="53" x2="68" y2="67" stroke="currentColor" stroke-width="3"/>' +
        '<line x1="68" y1="76" x2="68" y2="102" stroke="currentColor" stroke-width="3"/>' +
        '<path d="M24 44 L56 44 M24 60 L56 60 M24 76 L56 76" stroke="currentColor" stroke-width="1.4" opacity="0.55"/>' +
        '<path d="M74 48 A16 16 0 0 1 74 48" stroke="' + accent + '"/>' +
        '<circle cx="68" cy="48.5" r="18" stroke="' + accent + '" stroke-width="1.2" opacity="0.65" clip-path="inset(0 0 0 50%)"/>' +
        '<circle cx="68" cy="48.5" r="34" stroke="' + accent + '" stroke-width="1.2" opacity="0.45"/>' +
        '<circle cx="68" cy="71.5" r="18" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>' +
        '<circle cx="68" cy="71.5" r="34" stroke="currentColor" stroke-width="1.2" opacity="0.35"/>' +
        '<rect x="166" y="18" width="12" height="84" rx="2" stroke="currentColor" stroke-width="1.4" fill="currentColor" fill-opacity="0.08"/>' +
        '<path d="M182 22 Q196 30 182 38 Q208 49 182 60 Q218 60 182 60 Q208 71 182 82 Q196 90 182 98" stroke="' + accent + '" stroke-width="1.8" fill="none"/>' +
        '<text x="53" y="45" fill="currentColor" font-size="9" font-family="ui-monospace,monospace">S₁</text>' +
        '<text x="53" y="79" fill="currentColor" font-size="9" font-family="ui-monospace,monospace">S₂</text>'
      );
    },
    enerji: function (accent) {
      return svgWrap(
        '<line x1="60" y1="18" x2="180" y2="18" stroke="currentColor" stroke-width="2" opacity="0.6"/>' +
        '<line x1="120" y1="18" x2="120" y2="96" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.35"/>' +
        '<line x1="120" y1="18" x2="162" y2="82" stroke="currentColor" stroke-width="1.7"/>' +
        '<circle cx="162" cy="82" r="10" fill="' + accent + '" fill-opacity="0.2" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<path d="M78 82 A76 76 0 0 0 162 82" stroke="currentColor" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.5"/>' +
        '<circle cx="78" cy="82" r="8" stroke="currentColor" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.45"/>' +
        '<line x1="162" y1="92" x2="162" y2="112" stroke="currentColor" stroke-width="1.4"/>' +
        '<text x="128" y="44" fill="' + accent + '" font-size="10" font-family="ui-monospace,monospace">θ</text>' +
        '<text x="176" y="86" fill="currentColor" font-size="10" font-family="ui-monospace,monospace">m</text>'
      );
    },
    akiskanlar: function (accent) {
      return svgWrap(
        '<path d="M62 24 L62 94 Q62 104 72 104 L168 104 Q178 104 178 94 L178 24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M64 62 Q92 56 120 62 T176 62 L176 94 Q176 102 168 102 L72 102 Q64 102 64 94 Z" fill="' + accent + '" fill-opacity="0.14"/>' +
        '<rect x="96" y="48" width="48" height="30" rx="3" stroke="currentColor" stroke-width="1.7" fill="var(--svg-bg, #fff)" fill-opacity="0.85"/>' +
        '<line x1="120" y1="48" x2="120" y2="24" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<polygon points="120,19 116,27 124,27" fill="' + accent + '"/>' +
        '<line x1="120" y1="78" x2="120" y2="96" stroke="currentColor" stroke-width="1.6"/>' +
        '<polygon points="120,100 116,93 124,93" fill="currentColor"/>' +
        '<text x="129" y="32" fill="' + accent + '" font-size="10" font-family="ui-monospace,monospace">Fₖ</text>' +
        '<text x="129" y="95" fill="currentColor" font-size="10" font-family="ui-monospace,monospace">G</text>'
      );
    },
    madde: function (accent) {
      return svgWrap(
        '<circle cx="116" cy="60" r="8" fill="' + accent + '" fill-opacity="0.25" stroke="' + accent + '" stroke-width="1.8"/>' +
        '<circle cx="116" cy="60" r="22" stroke="currentColor" stroke-width="1.3" opacity="0.45"/>' +
        '<circle cx="116" cy="60" r="36" stroke="currentColor" stroke-width="1.3" opacity="0.65"/>' +
        '<circle cx="116" cy="60" r="50" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.45"/>' +
        '<circle cx="152" cy="60" r="4" fill="' + accent + '"/>' +
        '<path d="M168 38 L176 34 L182 40 L190 34 L198 40 L206 34" stroke="' + accent + '" stroke-width="1.8" fill="none"/>' +
        '<polygon points="210,31 203,31 207,38" fill="' + accent + '"/>' +
        '<text x="180" y="27" fill="' + accent + '" font-size="10" font-family="ui-monospace,monospace">hν</text>' +
        '<text x="112" y="63.5" fill="' + accent + '" font-size="10" font-weight="700" font-family="ui-monospace,monospace">+</text>'
      );
    },
    bilim: function (accent) {
      return svgWrap(
        '<line x1="34" y1="96" x2="206" y2="96" stroke="currentColor" stroke-width="1.6"/>' +
        '<line x1="48" y1="22" x2="48" y2="104" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M48 92 Q96 84 134 56 T198 28" stroke="' + accent + '" stroke-width="2" fill="none"/>' +
        '<circle cx="88" cy="79" r="3.5" fill="' + accent + '"/>' +
        '<circle cx="134" cy="56" r="3.5" fill="' + accent + '"/>' +
        '<circle cx="176" cy="36" r="3.5" fill="' + accent + '"/>' +
        '<line x1="134" y1="56" x2="134" y2="96" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>' +
        '<line x1="48" y1="56" x2="134" y2="56" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>' +
        '<text x="196" y="109" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace">t (s)</text>' +
        '<text x="26" y="30" fill="currentColor" font-size="9.5" font-family="ui-monospace,monospace">x</text>'
      );
    }
  };

  window.FizikSchematics = {
    render: function (themeSlug, accent) {
      var fn = SCHEMATICS[themeSlug] || SCHEMATICS.kuvvet;
      return fn(accent || '#2563eb');
    }
  };
})();
