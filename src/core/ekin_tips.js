const welcome = [
  { speaker: 'Ekin', text: 'Merhaba! Ben Ekin, bu da deney robotumuz FİZ.' },
  { speaker: 'FİZ', text: 'Merhaba! Deneye hazırım!' },
  {
    speaker: 'Ekin',
    // Keep the offline recording and its timed mouth cues on the exact transcript.
    text: 'Sağ sayfaya da bir göz at! Fizik Şehri’ni gez, Uzay Ajansı’nda bir göreve katıl. Bilim Tarihi Müzesi ve Teknoloji Müzesi de seni bekliyor.',
    displayText: 'Keşif alanlarına da bir göz at! Lise Kampüsü’nü gez, Uzay Ajansı’nda bir göreve katıl. Bilim İnsanları Müzesi ve Teknoloji Müzesi de seni bekliyor.'
  },
  { speaker: 'Ekin', text: 'Peki, sen hangi sınıftasın? Sınıfını seç, ilk deneyini birlikte bulalım.' }
];

export const EKIN_GRADE_TIPS = {
  all: {
    speaker: 'Ekin ve FİZ',
    dialogue: welcome,
    text: welcome.map(line => line.text).join(' '),
    topics: ['Kuvvet ve Hareket', 'Elektrik', 'Optik', 'Dalgalar']
  },
  9: {
    speaker: 'Ekin ve FİZ — 9. Sınıf',
    text: '9. sınıfta fizik biliminin çalışma alanlarını, hareketi, akışkanları ve enerjiyi incele. Sıvının yoğunluğunu değiştirip aynı cismin ne kadarının sıvıya battığını karşılaştır.'
  },
  10: {
    speaker: 'Ekin ve FİZ — 10. Sınıf',
    text: '10. sınıfta hareket, enerji, elektrik ve dalgalar üzerine deneyler yap. Direnci sabit tutup gerilimi artırdığında devreden geçen akım nasıl değişiyor?'
  },
  11: {
    speaker: 'Ekin ve FİZ — 11. Sınıf',
    text: '11. sınıfta çembersel hareketi, elektrik ve manyetik alanları, aynaları ve mercekleri incele. Bir cismin hızını sabit tutup yörünge yarıçapını değiştir. Merkezcil ivme nasıl değişiyor?'
  },
  12: {
    speaker: 'Ekin ve FİZ — 12. Sınıf',
    text: '12. sınıfta momentum ve çarpışmaları, enerjiyi, dalga girişimini ve atom modellerini incele. Bir yayın uzama miktarını iki katına çıkardığında depolanan enerji kaç katına çıkıyor?'
  },
  enrichment: {
    speaker: 'Ekin ve FİZ — Zenginleştirme',
    text: 'Bir adım ileri gitmek ister misin? Yıldızlı deneyler fen lisesi programındaki ileri konuları içeriyor. Derinleşme deneylerinde aynı konuyu daha ayrıntılı inceleyebilir, Zenginleştirme deneylerinde farklı bir duruma uygulayabilirsin.',
    topics: ['Kuvvet ve Hareket', 'Elektrik', 'Optik', 'Dalgalar', 'Enerji']
  },
  support: {
    speaker: 'Ekin ve FİZ — Destekleme',
    text: 'Burada günlük hayattan örneklerle adım adım ilerleyebilirsin. Bir deney seç, önce ne olacağını tahmin et. Sonra gözlemlerini tahmininle karşılaştır.',
    topics: ['Kuvvet ve Hareket', 'Akışkanlar', 'Elektrik', 'Dalgalar', 'Optik', 'Madde ve Doğası']
  },
  plan: {
    speaker: 'Ekin ve FİZ — Ders Planım',
    text: 'Ders planına eklediğin deneyleri burada bulabilirsin. Başlamadan önce bir tahminde bulun. Hangi ölçümle tahminini sınayabilirsin?'
  },
  recent: {
    speaker: 'Ekin ve FİZ — Son İncelenenler',
    text: 'Son incelediğin deneylerden birini yeniden aç. Bu kez tek bir ayarı değiştir ve yeni ölçümünü öncekiyle karşılaştır.'
  }
};
