// Curated studio prediction question bank (3 MEB TYMM questions per grade).
// The first item of each grade remains exported in `studentQuestions` for compatibility.
export const studentQuestionBank = {
  9: [
    {
      code: 'FİZ.9.3.5', topic: 'Kaldırma kuvveti', duration: '10 dk', mode: 'Tahmin · Gözlem',
      title: 'Blok daha mı çok batar?',
      context: 'Özkütlesi 600 kg/m³ olan bir tahta blok suda yüzüyor. Daha yoğun bir sıvıya geçince batan kısmı nasıl değişir?',
      choices: ['Artar', 'Azalır', 'Değişmez'], correct: 1,
      reason: 'Daha yoğun sıvıda aynı kaldırma kuvveti için daha az hacmin batması yeterli. Sıvının özkütlesi 1200 kg/m³ olunca bloğun yarısı batar.',
      step: 'Bloğu sıvıya bırak. Sıvı özkütlesini 1000’den 1200 kg/m³ değerine çıkarıp batan kısmı karşılaştır.',
      values: { rhoObj: 600, rhoFluid: 1000, suspendMode: 'free' },
      keywords: 'yüzme batma tahta blok suda yüzmek batan kısım yoğunluk arşimet',
      figure: {
        image: 'assets/home/stage-cezeri.jpg',
        alt: 'Sıvı mekaniği ve kaldırma kuvveti stüdyo düzeneği',
        setup: 'Tahta blok · 600 kg/m³',
        before: 'Su (1000 kg/m³) → Daha yoğun sıvı',
        after: '✓ 1200 kg/m³ · Bloğun %50’si batar'
      }
    },
    {
      code: 'FİZ.9.3.3', topic: 'Sıvı basıncı · Pascal ilkesi', duration: '10 dk', mode: 'Tahmin · Gözlem',
      title: 'Küçük kuvvetle ağır yük kalkar mı?',
      context: 'Hidrolik cenderede büyük pistonun alanı küçük pistonun 5 katı. Küçük pistona 100 N uygularsan büyük piston kaç N kaldırır?',
      choices: ['100 N', '250 N', '500 N'], correct: 2,
      reason: 'Pascal ilkesine göre sıvıya iletilen basınç her noktada eşittir (F₁/A₁ = F₂/A₂). Alan 5 kat büyükse kaldırma kuvveti de 5 katına (500 N) çıkar.',
      step: 'Büyük piston alanını 5 katına ayarla ve küçük pistona 100 N uygulayarak dengeyi gözlemle.',
      keywords: 'pascal ilkesi hidrolik cendere sıvı basıncı piston kuvvet kazancı',
      figure: {
        image: 'assets/home/cezeri-book-stage.jpg',
        alt: 'Pascal ilkesi ve hidrolik düzenek stüdyo fotoğrafı',
        setup: 'Alan oranı · A₂ = 5·A₁',
        before: 'F₁ = 100 N → F₂ = ?',
        after: '✓ F₂ = 500 N · Basınç aynen iletilir'
      }
    },
    {
      code: 'FİZ.9.4.3-destek', topic: 'Öz ısı ve sıcaklık', duration: '8 dk', mode: 'Tahmin · Gözlem',
      title: 'Aynı ısıyla su mu, demir mi daha çok ısınır?',
      context: 'Eşit kütledeki suya ve demire özdeş ısıtıcılarla aynı süre ısı veriliyor. Hangisinin sıcaklığı daha çok artar?',
      choices: ['Su', 'Demir', 'Eşit artar'], correct: 1,
      reason: 'Demirin öz ısısı (450 J/kg·°C) suyunkinden (4186 J/kg·°C) yaklaşık 9 kat küçüktür. Aynı ısı enerjisiyle demirin sıcaklığı çok daha hızlı yükselir.',
      step: 'Su ve demir örneklerini eşit kütlede seçip ısıtıcıyı çalıştır, sıcaklık–zaman eğrilerini karşılaştır.',
      keywords: 'öz ısı sıcaklık artışı ısı sığası su demir Q=mcΔT',
      figure: {
        image: 'assets/home/bento-daily.jpg',
        alt: 'Isı ve sıcaklık laboratuvarı stüdyo düzeneği',
        setup: 'Eşit kütle · Özdeş ısıtıcı',
        before: 'Su vs Demir · ΔT hangisinde büyük?',
        after: '✓ Demir · Öz ısısı ~9 kat küçük'
      }
    }
  ],
  10: [
    {
      code: 'FİZ.10.3.1', topic: 'Ohm yasası', duration: '10 dk', mode: 'Tahmin · Gözlem',
      title: 'Akım nasıl değişir?',
      context: 'Devrenin direnci 4 Ω. Direnci sabit tutup gerilimi 6 V’tan 12 V’a çıkarırsan akıma ne olur?',
      choices: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], correct: 2,
      reason: 'Direnç sabitken akım gerilimle doğru orantılıdır. Gerilim iki katına çıktığında akım 1,5 amperden 3 ampere çıkar.',
      step: 'Direnci 4 Ω’da tut. Gerilimi 6 V’tan 12 V’a çıkar ve iki akım değerini karşılaştır.',
      values: { drive: 6, resistance: 4 },
      keywords: 'ohm yasası basit devre akım gerilim direnç pil ampul',
      figure: {
        image: 'assets/home/bento-daily.jpg',
        alt: 'Hassas ölçüm ve elektrik laboratuvarı stüdyo düzeneği',
        setup: 'Sabit direnç · R = 4 Ω',
        before: 'Gerilim: 6 V → 12 V · Akım: ?',
        after: '✓ Akım 2× · 1,5 A → 3,0 A'
      }
    },
    {
      code: 'FİZ.10.4.5', topic: 'Su dalgaları', duration: '10 dk', mode: 'Tahmin · Gözlem',
      title: 'Su dalgası sığa geçince hızı ne olur?',
      context: 'Derin bölgede ilerleyen doğrusal su dalgaları sığ bölgeye giriyor. Dalganın sürati ve dalga boyu nasıl değişir?',
      choices: ['İkisi de azalır', 'İkisi de artar', 'Değişmez'], correct: 0,
      reason: 'Su dalgalarında yayılma sürati derinlikle doğru orantılıdır. Kaynağın frekansı sabit kaldığı için sığ ortamda hem sürat hem dalga boyu azalır.',
      step: 'Dalga leğeninde sığ engeli devreye al, derin ve sığ bölgelerdeki dalga tepeleri aralığını ölç.',
      keywords: 'su dalgaları dalga leğeni derin sığ ortam kırılma dalga boyu hız',
      figure: {
        image: 'assets/home/stage-wave.jpg',
        alt: 'Dalga leğeni ve su dalgaları stüdyo fotoğrafı',
        setup: 'Derin → Sığ ortam · f sabit',
        before: 'Sürat (v) ve dalga boyu (λ): ?',
        after: '✓ v ve λ azalır · Frekans sabit'
      }
    },
    {
      code: 'FİZ.10.1.3-fren', topic: 'İvmeli hareket', duration: '12 dk', mode: 'Tahmin · Gözlem',
      title: 'Hız 2 katına çıkarsa fren mesafesi kaç kat olur?',
      context: 'Aynı yol ve fren ivmesinde aracın süratini 15 m/s’den 30 m/s’ye çıkarırsan durma mesafesi kaç katına çıkar?',
      choices: ['2 katına', '3 katına', '4 katına'], correct: 2,
      reason: 'Fren mesafesi süratin karesiyle doğru orantılıdır (x = v² / 2a). Sürat 2 katına çıktığında kinetik enerji ve fren mesafesi 4 katına çıkar.',
      step: 'Önce 15 m/s, ardından 30 m/s süratle fren testini çalıştır ve durma mesafelerini karşılaştır.',
      keywords: 'fren mesafesi sabit ivme durma yolu hız karesi kinematik',
      figure: {
        image: 'assets/home/bento-city.jpg',
        alt: 'Şehir içi araç fren mesafesi ve hareket stüdyo sahnesi',
        setup: 'Sabit fren ivmesi · v: 15 → 30 m/s',
        before: 'Durma mesafesi kaç katına çıkar?',
        after: '✓ 4 katına çıkar · x ∝ v²'
      }
    }
  ],
  11: [
    {
      code: 'FİZ.11.3.5', topic: 'Kırılma ve tam yansıma', duration: '10 dk', mode: 'Tahmin · Gözlem',
      title: 'Işık camdan havaya çıkabilir mi?',
      context: 'Kırıcılık indisi 1,5 olan camın içindeki lazer ışını yüzeye 45° açıyla geliyor. Hava ortamına geçebilir mi?',
      choices: ['Kırılarak çıkar', 'Yüzeyden gider', 'Tam yansıma yapar'], correct: 2,
      reason: 'Camdan havaya geçişte sınır açısı 41,8°’dir. 45° bu sınırdan büyük olduğu için ışın dışarı çıkamaz, camın içine geri yansır. Fiber optik kablolar bu ilkeyle çalışır.',
      step: 'Üst ortamı cam (1,5), alt ortamı hava (1,0) yap. Gelme açısını 35°’den 45°’ye çıkararak sınır açısını ve tam yansımayı gözlemle.',
      values: { n1: 1.5, n2: 1, thetaI: 45 },
      keywords: 'snell yasası kırılma tam yansıma sınır açısı cam hava lazer fiber optik kırıcılık indisi',
      figure: {
        image: 'assets/home/bento-resume.jpg',
        alt: 'Cam prizma ve lazer ışını stüdyo optik fotoğrafı',
        setup: 'Cam (1,5) → Hava (1,0)',
        before: 'Gelme açısı: 45° · Dışarı çıkar mı?',
        after: '✓ Tam yansıma · Sınır açısı 41,8°'
      }
    },
    {
      code: 'FİZ.11.1.1-vakum', topic: 'Serbest düşme', duration: '8 dk', mode: 'Tahmin · Gözlem',
      title: 'Havasız tüpte tüy mü, taş mı önce düşer?',
      context: 'İçindeki hava tamamen boşaltılmış cam tüpte aynı yükseklikten bir kuş tüyü ile bir taş aynı anda serbest bırakılıyor.',
      choices: ['Taş önce düşer', 'Aynı anda düşer', 'Tüy önce düşer'], correct: 1,
      reason: 'Hava direnci yokken tüm cisimler kütlelerinden bağımsız olarak aynı yer çekimi ivmesiyle (g) hızlanır ve yere aynı anda ulaşır.',
      step: 'Önce havalı ortamda, ardından vakum anahtarını açarak tüy ve taşın düşüşünü karşılaştır.',
      keywords: 'serbest düşme vakum tüpü galileo tüy taş yer çekimi ivmesi',
      figure: {
        image: 'assets/home/stage-pendulum.jpg',
        alt: 'Vakum tüpü ve mekanik serbest düşme stüdyo düzeneği',
        setup: 'Vakum · Hava direnci = 0',
        before: 'Tüy ve taş · Hangisi önce iner?',
        after: '✓ Aynı anda · İvme kütleden bağımsız'
      }
    },
    {
      code: 'FİZ.11.2.13', topic: 'Transformatör', duration: '12 dk', mode: 'Tahmin · Gözlem',
      title: 'İkincil sarım 2 katına çıkarsa çıkış gerilimi ne olur?',
      context: 'İdeal bir transformatörde giriş gerilimi sabit tutulurken ikincil bobinin sarım sayısı iki katına çıkarılıyor.',
      choices: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], correct: 2,
      reason: 'İdeal transformatörde gerilim oranı sarım sayıları oranına eşittir (V₂/V₁ = N₂/N₁). İkincil sarım 2 katına çıktığında çıkış gerilimi de 2 katına çıkar.',
      step: 'Birincil gerilimi sabit tutup ikincil sarım sayısını iki katına çıkar ve voltmetreyi oku.',
      keywords: 'transformatör sarım sayısı alternatif akım gerilim yükseltici indüksiyon',
      figure: {
        image: 'assets/home/tech-museum-stage.jpg',
        alt: 'Elektromanyetik indüksiyon ve transformatör stüdyo sahnesi',
        setup: 'İdeal transformatör · N₂ → 2·N₂',
        before: 'Çıkış gerilimi (V₂) nasıl değişir?',
        after: '✓ V₂ iki katına çıkar · V₂/V₁ = N₂/N₁'
      }
    }
  ],
  12: [
    {
      code: 'FİZ.12.4.2', topic: 'Fotoelektrik etki', duration: '12 dk', mode: 'Tahmin · Gözlem',
      title: 'Kırmızı ışık elektron koparır mı?',
      context: 'Sodyuma 620 nm dalga boyunda kırmızı ışık düşüyor. Yalnızca ışığın şiddetini artırırsan elektron kopar mı?',
      choices: ['Evet', 'Hayır'], correct: 1,
      reason: 'Bir fotonun enerjisi 2,00 eV. Sodyumdan elektron koparmak için 2,28 eV gerekir. Şiddeti artırmak her fotonun enerjisini değiştirmez.',
      step: '620 nm’de ışık şiddetini artır ve akımı izle. Ardından dalga boyunu 340 nm’ye indirip tekrar ölç.',
      values: { metal: 'Na', lambda: 620, intensity: 60, voltage: 0 },
      keywords: 'fotoelektrik olay foton elektron kopması kesme gerilimi eşik enerjisi',
      figure: {
        image: 'assets/home/stage-prism.jpg',
        alt: 'Optik prizmada ışık tayfı ve foton enerjisi stüdyo fotoğrafı',
        setup: 'Sodyum (Na) · λ = 620 nm',
        before: 'Foton: 2,00 eV · Şiddet artarsa?',
        after: '✓ Akım: 0 mA · Eşik: 2,28 eV'
      }
    },
    {
      code: 'FİZ.12.3.3', topic: 'Çift yarıkta girişim', duration: '12 dk', mode: 'Tahmin · Gözlem',
      title: 'Yarıklar birbirine yaklaşırsa saçak aralığı ne olur?',
      context: 'Young çift yarık deneyinde ışığın rengi ve perde uzaklığı sabitken iki yarık arasındaki mesafe (d) azaltılıyor.',
      choices: ['Artar', 'Azalır', 'Değişmez'], correct: 0,
      reason: 'Saçak aralığı Δx = L·λ / d bağıntısıyla yarık aralığına (d) ters orantılıdır. Yarıklar yaklaştıkça ekrandaki aydınlık saçaklar genişler.',
      step: 'Dalga boyunu sabit tut, yarık aralığını (d) küçültüp ekrandaki saçak genişliğini ölç.',
      keywords: 'young çift yarık girişim saçak aralığı dalga mekaniği ışık',
      figure: {
        image: 'assets/home/stage-wave.jpg',
        alt: 'Işık girişim deseni ve dalga mekaniği stüdyo fotoğrafı',
        setup: 'L ve λ sabit · Yarık aralığı (d) azalır',
        before: 'Saçak aralığı (Δx) nasıl değişir?',
        after: '✓ Δx artar · Δx = L·λ / d'
      }
    },
    {
      code: 'FİZ.12.1.1', topic: 'Tork ve denge', duration: '8 dk', mode: 'Tahmin · Gözlem',
      title: 'Kapıyı menteşeye yakın itmek neden daha zor?',
      context: 'Aynı kapıyı açmak için önce kolundan, sonra menteşeye yarı uzaklıktaki noktadan dik kuvvetle itiyorsun. İkinci durumda gereken kuvvet ne olur?',
      choices: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], correct: 2,
      reason: 'Gerekli döndürme etkisi (τ = F·d) sabit olduğundan kuvvet kolu yarıya inince uygulanması gereken kuvvet iki katına çıkar.',
      step: 'Kuvvet uygulama noktasını dönme eksenine yaklaştırıp denge için gereken kuvveti karşılaştır.',
      keywords: 'tork moment kuvvet kolu dönme ekseni denge menteşe',
      figure: {
        image: 'assets/home/stage-pendulum.jpg',
        alt: 'Tork ve mekanik denge kolu stüdyo düzeneği',
        setup: 'Sabit tork · Kuvvet kolu d → d/2',
        before: 'Gereken kuvvet (F) nasıl değişir?',
        after: '✓ 2 katına çıkar · τ = F·d'
      }
    }
  ]
};

export const studentQuestions = Object.fromEntries(
  Object.entries(studentQuestionBank).map(([grade, list]) => [grade, list[0]])
);

export const questionByCode = new Map(
  Object.values(studentQuestionBank).flat().map(q => [q.code, q])
);

// Short prompts for activities without a concise introductory question. Full outcomes remain in the preview.
const prompts = {
  'FİZ.9.1.1': 'Gitarın titreşen telini kısaltırsan ses nasıl değişir?',
  'FİZ.9.1.1-yontem': 'Sarkacın salınım süresini ip boyu mu, kütle mi değiştirir?',
  'FİZ.9.1.2': 'Telefonunun kamerası ile bataryası fiziğin hangi alanlarıyla ilgili?',
  'FİZ.9.1.3': 'İbnü’l-Heysem ile Galileo fikirlerini nasıl sınadı?',
  'FİZ.9.1.4': 'Bir uydu projesi için hangi araştırma merkezine başvururdun?',
  'FİZ.9.2.1': 'Bir cetvel ve kronometreyle hangi büyüklükleri ölçebilir, hangilerini hesaplayabilirsin?',
  'FİZ.9.2.1-kumpas': 'Aynı bilyeyi kumpas ve mikrometreyle ölçtüğünde okumalar nasıl değişir?',
  'FİZ.9.2.3': 'Aynı doğrultudaki iki kuvvet birbirini hangi durumda dengeler?',
  'FİZ.9.2.4-destek': 'İki kuvvetin arasındaki açı büyüdükçe bileşkenin büyüklüğü nasıl değişir?',
  'FİZ.9.2.5': 'Ay’ı yörüngede tutan kuvvetle çekirdeği bir arada tutan kuvvet aynı mı?',
  'FİZ.9.2.6': 'Başladığın yere geri döndüğünde aldığın yol ve yer değiştirmen nedir?',
  'FİZ.9.2.6-destek': '30 m doğuya, sonra 40 m kuzeye yürürsen başlangıçtan ne kadar uzaklaşırsın?',
  'FİZ.9.3.2-uboru': 'U borusunun kollarındaki farklı sıvıların yükseklikleri neden eşit olmayabilir?',
  'FİZ.9.3.3': 'Küçük bir pistona kuvvet uygulayarak ağır bir yükü nasıl kaldırırsın?',
  'FİZ.9.3.4': 'Dağa çıktığında barometredeki sıvı seviyesi nasıl değişir?',
  'FİZ.9.3.4-manometre': 'Manometrenin iki kolundaki seviye farkı sana hangi basınç farkını verir?',
  'FİZ.9.3.5': 'Yüzen bir bloğu daha yoğun bir sıvıya koyarsan ne kadarı batar?',
  'FİZ.9.3.5-tasirma': 'Taşan suyun ağırlığıyla cisme etki eden kaldırma kuvveti arasında nasıl bir ilişki var?',
  'FİZ.9.3.6': 'Bloğun alt yüzeyine etki eden sıvı basınç kuvveti neden üsttekinden daha büyük?',
  'FİZ.9.3.7-zengin': 'Aynı yükseklikten bırakılan planör hangi ayarda daha uzağa süzülür?',
  'FİZ.9.4.2': 'Eşit kütledeki iki maddeye aynı ısıyı verirsen hangisi daha çok ısınır?',
  'FİZ.9.4.2-zengin': 'Kendi termometreni yaparken ölçeği hangi iki noktaya göre ayarlarsın?',
  'FİZ.9.4.3-destek': 'Eşit kütlede su ve demire aynı ısıyı verirsen hangisinin sıcaklığı daha çok artar?',
  'FİZ.9.4.4': 'Sıcak ve soğuk suyu karıştırdığında denge sıcaklığı neye bağlıdır?',
  'FİZ.9.4.4-buzsu': 'Sıcak suya attığın buzun tamamının eriyip erimeyeceğini nasıl anlarsın?',
  'FİZ.9.4.6': 'Alan ve sıcaklık farkı sabitken duvar kalınlığını iki katına çıkarırsan ısı iletim hızı nasıl değişir?',
  'FİZ.10.1.1': 'Aynı hızla iki kat uzun süre gidersen ne kadar yol alırsın?',
  'FİZ.10.1.1-destek': 'Hızı 4 m/s’den 8 m/s’ye çıkarırsan konum–zaman grafiğinin eğimi nasıl değişir?',
  'FİZ.10.1.2': 'Aynı hız değişimi yarı sürede gerçekleşirse ivme ne olur?',
  'FİZ.10.1.3': 'Araç sabit ivmeyle hızlanırken konum grafiği nasıl değişir?',
  'FİZ.10.1.3-fren': 'Frene yarım saniye geç basarsan kaç metre daha gidersin?',
  'FİZ.10.2.1-destek': 'Aynı kutuyu aynı mesafede iki kat kuvvetle itersen yaptığın iş nasıl değişir?',
  'FİZ.10.2.2': 'Aynı yükü aynı yüksekliğe daha kısa sürede kaldırırsan iş ve güç nasıl değişir?',
  'FİZ.10.2.3': 'Bir enerji dönüşüm zincirinde enerjinin ne kadarı istediğin biçime dönüşüyor?',
  'FİZ.10.2.5': 'Farklı santrallerde elektrik üretimi hangi enerji türleriyle başlar?',
  'FİZ.10.2.5-zengin': 'Aynı aydınlığı daha az enerjiyle sağlamak için hangi lambayı seçersin?',
  'FİZ.10.3.1': 'Gerilimi iki katına çıkarıp direnci sabit tutarsan akım nasıl değişir?',
  'FİZ.10.3.2-destek': 'Pilin gerilimini artırınca aynı dirençten geçen akım nasıl değişir?',
  'FİZ.10.3.3-direnc': 'Bir telin uzunluğunu iki katına çıkarırsan direnci nasıl değişir?',
  'FİZ.10.3.4-destek': 'Farklı iki direnci paralel bağladığında hangi koldan daha büyük akım geçer?',
  'FİZ.10.4.2': 'Ortamdaki tanecikler dalganın ilerlediği yönde mi, o yöne dik mi titreşiyor?',
  'FİZ.10.4.2-destek': 'İki komşu tepe arasındaki mesafe ile tepenin denge çizgisine uzaklığı neyi verir?',
  'FİZ.10.4.4-girisim': 'Bir tepeyle aynı büyüklükte bir çukur karşılaştığında yay bir an için düzleşir mi?',
  'FİZ.10.4.5': 'Su dalgaları sığ bölgeye geçerken hızları ve dalga boyları nasıl değişir?',
  'FİZ.10.4.6': 'Aynı depremde sismik izolatörlü binanın sallanması nasıl değişir?',
  'FİZ.11.1.1': 'Bir topu dört kat yüksekten bırakırsan düşme süresi kaç katına çıkar?',
  'FİZ.11.1.1-vakum': 'Havasız ortamda bir tüy ile bir taş aynı anda yere düşer mi?',
  'FİZ.11.1.2': 'Bir cismin düşme süresinden yer çekimi ivmesini nasıl bulursun?',
  'FİZ.11.1.2-destek': 'Serbest düşen bir cismin sürati her saniye aynı miktarda mı artar?',
  'FİZ.11.1.2-dusey': 'Yukarı attığın top en yüksek noktadayken ivmesi nedir?',
  'FİZ.11.1.2-zengin': 'Aynı yükseklikten bırakılan top hangi gezegende daha geç düşer?',
  'FİZ.11.1.3': 'Masadan yatay fırlatılan topun ilk sürati düşme süresini etkiler mi?',
  'FİZ.11.1.3-egik': 'Aynı süratle 30° ve 60° açıyla atılan topların menzilleri eşit mi?',
  'FİZ.11.1.3-zengin': 'Hareketli bir araçtan bırakılan topun yolu araçtan ve yerden nasıl görünür?',
  'FİZ.11.1.5': 'Rampanın açısını artırdığında kasa hangi noktada kaymaya başlar?',
  'FİZ.11.1.5-asansor': 'Asansör yukarı doğru hızlanırken dinamometre neden farklı bir değer gösterir?',
  'FİZ.11.1.6': 'Bir kutuyu harekete geçirmek mi, kaydırmaya devam etmek mi daha çok kuvvet gerektirir?',
  'FİZ.11.1.7': 'Aynı bloğu farklı yüzeyleri üzerine yatırıp çektiğinde sürtünme kuvveti değişir mi?',
  'FİZ.11.1.8': 'Paraşüt açılınca limit hız neden azalır?',
  'FİZ.11.1.9': 'Dairesel hareket yapan diskin ipi koparsa disk hangi yönde ilerler?',
  'FİZ.11.1.9-silindir': 'Dönen silindirin tabanı açıldığında seni aşağı kaymaktan hangi kuvvet korur?',
  'FİZ.11.1.10': 'Virajın eğimi aracın yol tutuşunu nasıl etkiler?',
  'FİZ.11.1.10-yatay': 'Aynı virajda yol buzlanırsa kaymadan dönebileceğin en yüksek sürat nasıl değişir?',
  'FİZ.11.1.10-zengin': 'Virajda fren yaparken lastiklerle yol arasındaki sürtünme neden önemli?',
  'FİZ.11.2.2': 'Eşit ve aynı işaretli iki yükün tam ortasında elektrik alan ne olur?',
  'FİZ.11.2.3': 'İletken bir kafes dışarıdaki elektrik alanın içerideki etkisini nasıl değiştirir?',
  'FİZ.11.2.5': 'Telden geçen akımın yönünü ters çevirirsen yanındaki pusula nasıl döner?',
  'FİZ.11.2.6': 'Bobindeki sarım sayısını artırırsan içindeki manyetik alan nasıl değişir?',
  'FİZ.11.2.8': 'Akımın yönünü ters çevirirsen tele etki eden manyetik kuvvetin yönü ne olur?',
  'FİZ.11.2.10': 'Bir halkayı manyetik alanda çevirdiğinde manyetik akı hangi konumda en büyük olur?',
  'FİZ.11.2.11-ozinduksiyon': 'Bir bobinden geçen akım neden bir anda değişmez?',
  'FİZ.11.2.11-ray': 'İletken çubuğu raylarda daha hızlı kaydırırsan lambanın parlaklığı nasıl değişir?',
  'FİZ.11.2.12': 'Bobini daha hızlı döndürdüğünde üretilen gerilimin frekansı nasıl değişir?',
  'FİZ.11.2.13': 'Bir transformatörün çıkış gerilimini artırmak için sarım sayılarını nasıl seçersin?',
  'FİZ.11.2.13-iletim': 'Elektriği uzaklara taşırken gerilimi yükseltmek enerji kaybını nasıl etkiler?',
  'FİZ.11.3.1': 'Lambadan iki kat uzağa gidersen yüzeydeki aydınlanma nasıl değişir?',
  'FİZ.11.3.1-golge': 'Işık kaynağını cisme yaklaştırırsan gölgenin boyu nasıl değişir?',
  'FİZ.11.3.2': 'Düzlem aynaya bir adım yaklaştığında görüntünle arandaki mesafe ne kadar azalır?',
  'FİZ.11.3.3': 'Paralel ışınlar çukur ve tümsek aynalardan nasıl yansır?',
  'FİZ.11.3.5': 'Işık camdan havaya geçerken hangi açılarda tam yansıma olur?',
  'FİZ.11.3.5-destek': 'Işık havadan suya geçerken normale yaklaşır mı?',
  'FİZ.11.3.6': 'Havuzun tabanı neden olduğundan daha yakın görünür?',
  'FİZ.11.3.7': 'Işık fiberin içinde hangi giriş açılarında tam yansımayla ilerler?',
  'FİZ.11.3.10': 'Merceği cisme hangi mesafede tutarsan büyüteç gibi kullanabilirsin?',
  'FİZ.11.3.10-goz': 'Gözlük merceği ışığı nasıl yeniden retinaya odaklar?',
  'FİZ.12.1.1': 'Kapıyı menteşeye yakın bir yerden itmek neden daha zor?',
  'FİZ.12.1.1-destek': 'Tahterevallide daha ağır olan kişi denge için nereye oturmalı?',
  'FİZ.12.1.1-makineler': 'Bir yükü daha az kuvvetle kaldırırsan aldığın yol nasıl değişir?',
  'FİZ.12.1.2': 'İki yükü de kirişin sağına kaydırırsan hangi desteğin tepki kuvveti artar?',
  'FİZ.12.1.3': 'Topu yakalarken ellerini geriye çekmen kuvveti nasıl etkiler?',
  'FİZ.12.1.4': 'Dış kuvvet yokken iki araba çarpışıp birleşirse toplam momentum nasıl değişir?',
  'FİZ.12.1.4-zengin': 'Rokete daha fazla su koymak her zaman daha yükseğe çıkmasını sağlar mı?',
  'FİZ.12.2.2': 'Bir yayı iki kat uzatırsan geri çağırıcı kuvvet nasıl değişir?',
  'FİZ.12.2.2-zengin': 'Aynı iki yayı seri ve paralel bağladığında hangi düzenek daha çok uzar?',
  'FİZ.12.2.3': 'Bir yayı iki kat sıkıştırdığında depoladığı enerji kaç katına çıkar?',
  'FİZ.12.3.2': 'İki kaynaktan gelen su dalgaları hangi noktalarda birbirini söndürür?',
  'FİZ.12.3.3': 'Çift yarıkta yarıklar birbirine yaklaşırsa aydınlık saçakların aralığı nasıl değişir?',
  'FİZ.12.3.7': 'Bir cihaz geri dönen dalganın süresinden uzaklığı nasıl ölçer?',
  'FİZ.12.4.2': 'Işığın rengini değiştirmeden şiddetini artırmak elektron koparmaya yeter mi?',
  'FİZ.12.4.3': 'Işık bir devredeki elektrik akımını nasıl kontrol edebilir?',
  'FİZ.12.4.7-rutherford': 'Altın levhaya gönderilen parçacıkların çok azı neden büyük açılarla sapar?',
  'FİZ.12.4.8': 'Çekirdeklerin hem bölünmesi hem birleşmesi nasıl enerji açığa çıkarabilir?'
};

export function cataloguePrompt(sim) {
  if (prompts[sim.code]) return prompts[sim.code];
  const question = sim.steps?.[0]?.match(/^Tahmin Et:\s*([^?]+\?)/u)?.[1];
  return [question, sim.context, sim.probe?.question].find(text => text?.endsWith('?') && text.length <= 106);
}
