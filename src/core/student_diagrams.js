// Studio-grade photographic visual plates with translucent measurement HUD
// for the featured curiosity question card (one per grade).
const STUDIO_QUESTION_FIGURES = {
  9: {
    image: 'assets/home/stage-cezeri.jpg',
    alt: 'Sıvı mekaniği ve kaldırma kuvveti stüdyo düzeneği',
    setup: 'Tahta blok · 600 kg/m³',
    before: 'Su (1000 kg/m³) → Daha yoğun sıvı',
    after: '✓ 1200 kg/m³ · Bloğun %50’si batar'
  },
  10: {
    image: 'assets/home/bento-daily.jpg',
    alt: 'Hassas ölçüm ve elektrik laboratuvarı stüdyo düzeneği',
    setup: 'Sabit direnç · R = 4 Ω',
    before: 'Gerilim: 6 V → 12 V · Akım: ?',
    after: '✓ Akım 2× · 1,5 A → 3,0 A'
  },
  11: {
    image: 'assets/home/bento-resume.jpg',
    alt: 'Cam prizma ve lazer ışını stüdyo optik fotoğrafı',
    setup: 'Cam (1,5) → Hava (1,0)',
    before: 'Gelme açısı: 45° · Dışarı çıkar mı?',
    after: '✓ Tam yansıma · Sınır açısı 41,8°'
  },
  12: {
    image: 'assets/home/stage-prism.jpg',
    alt: 'Optik prizmada ışık tayfı ve foton enerjisi stüdyo fotoğrafı',
    setup: 'Sodyum (Na) · λ = 620 nm',
    before: 'Foton: 2,00 eV · Şiddet artarsa?',
    after: '✓ Akım: 0 mA · Eşik: 2,28 eV'
  }
};

export function studentDiagram(grade, question = null) {
  const fig = question?.figure || STUDIO_QUESTION_FIGURES[grade] || STUDIO_QUESTION_FIGURES[11];
  return `
    <div class="study-figure-stage">
      <img class="study-figure-photo" src="${fig.image}" alt="${fig.alt}" loading="eager" decoding="async" />
      <div class="study-figure-scrim" aria-hidden="true"></div>
      <div class="study-figure-hud">
        <span class="study-figure-pill is-setup">${fig.setup}</span>
        <span class="study-figure-pill is-measure before-answer">${fig.before}</span>
        <span class="study-figure-pill is-reveal after-answer">${fig.after}</span>
      </div>
    </div>`;
}
