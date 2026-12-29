import { EXPERIMENT_TRACKS } from '../../sims/meta_helpers.js';

export const template = `
<div id="home">
<a href="#landing" class="skip-link" id="skipToMain">İçeriğe atla</a>
<header class="head">
<a href="index.html" class="logo" title="Fizik Atlası ana sayfası"><img width="44" height="44" src="assets/zirve/logo.svg" alt="">Fizik Atlası</a>
<nav aria-label="Ana menü">
<button id="classes" aria-expanded="false" aria-controls="subjects" title="Sınıflar ve üniteler"><i data-icon="grid-2x2" data-size="17"></i><span></span><i data-icon="chevron-down" data-size="16"></i></button>
<button data-campus id="btnHomeOpenCity">Lise Kampüsü</button>
<button data-workshop>Deneyap</button>
<button data-park>Fizik Parkı</button>
<button data-explore><i data-icon="compass" data-size="18"></i>Keşfet</button>
</nav>
<div class="tools">
<button aria-label="Deney ara" title="Deney ara (/)" aria-keyshortcuts="/" data-all><i data-icon="search" data-size="23"></i><span class="search-hint">Deney ara</span><kbd>/</kbd></button>
<button aria-label="Kaydedilenler" title="Kaydedilenler" data-saved><i data-icon="bookmark" data-size="22"></i><span class="pin-count" hidden></span></button>
<button class="duo" data-guide aria-label="Rehber · Ekin ve Fiz ile deneye hazırlan" title="Ekin ve Fiz ile deneye hazırlan" aria-haspopup="dialog"><i data-icon="book-open" data-size="22"></i><span>Rehber</span><img src="assets/ekin_avatar.webp" width="28" height="28" decoding="async" alt=""><img src="assets/fiz-portrait.webp" width="28" height="28" decoding="async" alt=""></button>
<button class="hamb" aria-label="Menü" aria-haspopup="dialog" aria-expanded="false" id="hamb"><i data-icon="menu" data-size="24"></i></button>
</div>
<section id="subjects" aria-label="Sınıf ve ünite seç" hidden></section>
</header>
<main id="landing">
<section class="stage" aria-label="Seçili deney" aria-roledescription="Slayt gösterisi">
<div class="art" aria-hidden="true"></div>
<div class="copy">
<div id="hero-tag"></div><div id="lead" aria-live="polite" aria-atomic="true"></div>
<div class="prediction">
  <div class="speaker" aria-live="polite" aria-atomic="true">
    <button class="portrait"><img width="92" height="112" alt=""><i data-icon="circle-check" data-size="23"></i></button>
    <div><strong></strong><div class="lines"></div></div>
  </div>
  <div class="answers" role="group">
    <button data-choice="0"></button><button data-choice="1"></button>
    <button class="partner"><span class="portrait"><img width="46" height="46" alt=""></span><span class="reply"></span></button>
  </div>
</div>
<div class="actions">
<button id="start"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4.8C5 2.6 6.6 2 8.2 3L20 10.1q2.7 1.8 0 3.7L8.2 21Q5 22.6 5 19Z"/></svg>Deneyi incele</button>
<button id="pin" aria-label="Deneyi kaydet" class="round"></button>
<button id="unit-open"></button>
</div>
</div>
<div class="turn">
<span id="num"></span><div class="gauge"><span></span><input type="range" min="1" max="15" value="1" step="1" aria-label="Ünite kapağı"></div><span class="last">15</span>
<button class="round" id="prev" aria-label="Önceki ünite"><i data-icon="arrow-left" data-size="21"></i></button>
<button class="round" id="next" aria-label="Sonraki ünite"><i data-icon="arrow-right" data-size="21"></i></button>
</div>
</section>
<section class="rail" aria-labelledby="others"><div class="line"><div class="line-start"><h2 id="others"><a href="?gorunum=kapaklar" data-covers title="15 ünite kapağını birlikte gör">Üniteler <i data-icon="grid-2x2" data-size="16"></i></a></h2><div class="levels" role="group" aria-label="Sınıf seçimi"><button data-level="9">9. sınıf</button><button data-level="10">10. sınıf</button><button data-level="11">11. sınıf</button><button data-level="12">12. sınıf</button></div></div><div class="line-end"><button id="resume-last" class="resume-pill" hidden></button><button data-all>Tüm deneyler <span id="total"></span><i data-icon="arrow-right" data-size="18"></i></button></div></div>
<div id="cards"></div></section>
</main>
<main id="unit" hidden>
<section id="banner"></section>
<section class="collection" aria-labelledby="sectionTitle">
<div class="bar"><h2 id="sectionTitle">Deneyler <span id="tally" role="status"></span></h2>
<select id="kind" aria-label="Deney türü"><option value="">Tüm deneyler</option>${EXPERIMENT_TRACKS.map(({ label }) => '<option>' + label + '</option>').join('')}<option value="Fen Lisesi">Fen Lisesi</option></select><label class="find"><i data-icon="search" data-size="18"></i><input type="search" id="within" name="q" autocomplete="off" placeholder="Ünitede ara…" aria-label="Ünitede deney ara"></label>
<button id="only" class="round" aria-pressed="false" aria-label="Yalnızca kaydedilenler" title="Yalnızca kaydedilenler"><i data-icon="bookmark" data-size="18"></i></button></div>
<div id="grid"></div></section></main></div>
<dialog id="brief" aria-labelledby="briefTitle"></dialog>
<dialog id="viewer" aria-labelledby="viewTitle"></dialog>
<dialog id="library"></dialog>
<dialog id="covers" aria-labelledby="coverTitle"></dialog>
<div id="snack" role="status" aria-live="polite" popover="manual"></div>
`;
