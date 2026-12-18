// Each trial compares measurements from the live simulation. No answer key or
// precomputed results are stored in the project descriptions.
import { calorimeter } from '../../core/math.js';

const transport = {
  unit: 2, name: 'Ulaşım Tasarım Merkezi', product: 'Ring aracı test raporum',
  brief: 'Okulun dairesel kampüs hattı için bir ring aracı tasarlıyorsun. Test ekibi hangi verileri izlemeli? Ölçüm panelinden tekerleğe kadar kararlarını tek bir raporda savun.',
  closing: 'Şoför ekranında hangi iki göstergeyi kullanırdın? Çekiş ve tur testlerinden birer ölçümle seçimini açıkla. Araçta hangi hareketi ayrıca izlerdin?',
  stations: [
    {
      name: 'Ölçüm', title: 'Gösterge panelini kur',
      brief: 'Atölyenin ölçtüğü büyüklüklerle panelin hesapladığı değerleri ayır.',
      trials: [['Kuvvet', { derived: 0 }], ['Sürat', { derived: 4 }]],
      prompt: 'Kütle, uzunluk, zaman, kuvvet ve sürati SI birimleriyle iki gruba ayır. Paneldeki hangi birimleri temel birimlerden oluşturdun?',
      review: 'Her gruba bir ölçü aleti veya ölçüm yöntemi örneği verdim mi?'
    },
    {
      name: 'Yük ve çekiş', title: 'Yön oklarını seç',
      brief: 'Yükleri sabit tut. İki çekiş kuvveti arasındaki açıyı değiştir.',
      trials: [['Paralel çekiş', { theta: 0 }], ['Dik çekiş', { theta: 90 }]],
      prompt: 'İki denemede toplam kütleyi ve bileşke kuvveti karşılaştır. Hangi göstergeye yön oku eklerdin?',
      bridge: 'İlk panelindeki sürat ve kuvvet hangi açıdan birbirine benziyor? Yön bilgisinde nasıl ayrılıyor?',
      review: 'Yön değişince hangi toplamın değiştiğini sayılarla gösterdim mi?'
    },
    {
      name: 'Ray testi', title: 'Çekişi tersine çevir',
      brief: 'Düz rayda ikinci kuvveti sabit tut. Birinci kuvvetin katsayısını değiştir.',
      trials: [['İleri', { k: 1 }], ['Ters', { k: -1 }], ['İki kat ters', { k: -2 }]],
      prompt: 'k ile çarpılan okun yönü ve büyüklüğü nasıl değişti? Aynı doğrultuda bileşkenin hangi yöne baktığını açıkla.',
      bridge: 'Paneldeki kuvvet okuna yalnızca 6 N yazsaydın hangi iki denemeyi ayırt edemezdin?',
      review: 'Eksi işaretinin yönü, mutlak değerin büyüklüğü nasıl etkilediğini ayırdım mı?'
    },
    {
      name: 'Kavşak', title: 'Kavşak kuvvetini çiz',
      brief: 'Dik iki kuvvetin bileşkesini üç gösterimde izle. Sonra bir oku ters çevir.',
      trials: [['Uç uca', { viewMode: 'tip' }], ['Paralelkenar', { viewMode: 'para' }],
        ['Bileşenler', { viewMode: 'comp' }], ['Ters ok', { angB: 270, viewMode: 'comp' }]],
      base: { magA: 6, magB: 8, angA: 0, angB: 90 },
      prompt: 'İki çizim yönteminde elde ettiğin oku karşılaştır. Yatay ve düşey parçaları kullanarak bileşkeyi nasıl yeniden kurarsın?',
      bridge: 'Raydaki yön kuralını kavşakta hangi bileşene uyguladın? Hangi bileşen değişmedi?',
      review: 'Çizim yöntemi ile kuvvet yönünü değiştirmenin sonuçlarını ayırdım mı?'
    },
    {
      name: 'Etkileşimler', title: 'Aracın fiziğini açıkla',
      brief: 'Ziyaretçiler için dört temel etkileşimi incele. Araçla ilgili iki örneği seç.',
      trials: [['Çekirdek', { force: 'strong' }], ['Bozunma', { force: 'weak' }],
        ['Elektrik', { force: 'electric' }], ['Kütle çekimi', { force: 'gravity' }]],
      prompt: 'Dört etkileşimi menzil ve örnek olay bakımından karşılaştır. Aracın ağırlığı ve elektrik motoru hangi etkileşimlerle ilgilidir?',
      bridge: 'Kavşakta çizdiğin kuvvet okları, etkileşimin türünü belirlemeye yeter mi? Hangi bilgiye daha ihtiyacın var?',
      review: 'Çekirdek ölçeğindeki iki etkileşimin farklı rollerini açıkladım mı?'
    },
    {
      name: 'Pist testi', title: 'Tur kaydını çöz',
      brief: 'Aynı pistte 5 saniyede yarım, 10 saniyede tam tur atan aracı karşılaştır.',
      base: { motionMode: 'manual' },
      trials: [['Yarım tur', { angleDeg: 180, duration: 5 }], ['Tam tur', { angleDeg: 360, duration: 10 }]],
      prompt: 'Durağı referans al. Yol ve yer değiştirmeden ortalama sürat ile ortalama hızı tanımla. Tam tur sonunda hangisi sıfır olur?',
      bridge: 'Önceki duraktaki motor çalışırken aracın ortalama hızı sıfır olabilir mi? Tur verilerinden kanıt göster.',
      extra: 'Sabit süratle viraj alırken anlık hızın hangi özelliği değişir? Bunu ivmeyle nasıl ilişkilendirirsin?',
      review: 'Başlangıç ve bitiş konumlarını, geçen süreyi ve yönü dikkate aldım mı?'
    },
    {
      name: 'Araç parçaları', title: 'Hareket haritası çıkar',
      brief: 'Lunaparktaki teleferiği gövde, dönme dolabı fan, korsan gondolu sarkaç ve raylı tekerleği ring aracı tekerleği gibi düşünerek incele.',
      trials: [['Teleferik', { selected: 'cable', trailMode: 'focus' }], ['Dönme dolap', { selected: 'ferris', trailMode: 'focus' }], ['Tren tekerleği', { selected: 'wheel', trailMode: 'focus' }]],
      prompt: 'Teleferik, dönme dolap, korsan gondol ve tren tekerleğini hareket türlerine göre gruplandır. Hangisi birden fazla hareketi aynı anda yapar?',
      bridge: 'Pistte araç için tuttuğun konum kaydına tekerlekteki bir noktanın hangi hareketini eklemek gerekir?',
      review: 'Düz yolda tekerleğin iki hareketi birlikte yapmasını açıkladım mı?'
    }
  ]
};

const water = {
  unit: 3, name: 'Yüzen Araştırma İstasyonu', product: 'Göl istasyonu tasarım dosyam',
  brief: 'Bir dağ gölünde su örneği toplayan araştırma ekibindesin. Kıyıdaki yükleme alanından yüzen platformun su hattına kadar her parçayı model üzerinde sına.',
  closing: 'Ekibe bir platform ve örnek alma hattı öner. Yüzdürme ve akış deneylerinden birer veriyle kararını savun. Göl koşullarında hangi varsayımı yeniden sınardın?',
  stations: [
    {
      name: 'İskele', title: 'Destek ayağını seç',
      brief: 'Yumuşak kıyıda malzeme kasasının basıncını azalt. Önce alanı, sonra yükü değiştir.',
      trials: [['Dar ayak', { area: 0.1 }], ['Geniş ayak', { area: 0.2 }], ['Çift yük', { area: 0.2, mass: 16 }]],
      prompt: 'Hangi ayağı seçersin? Dik kuvvet ve temas alanının etkilerini ayrı ayrı göster. Hangi iki düzenek eşit basınç yaptı?',
      review: 'Her karşılaştırmada sabit tuttuğum değişkeni belirttim mi?'
    },
    {
      name: 'Dalış sondası', title: 'Sensör derinliğini belirle',
      brief: 'Bir sondayı gölde iki derinlikte, sonra aynı derinlikte farklı bir sıvıda sına.',
      trials: [['Su · 0,6 m', { depth: 0.6 }], ['Su · 1,2 m', { depth: 1.2 }], ['Yağ · 1,2 m', { depth: 1.2, density: 800 }]],
      prompt: 'Derinlik ve sıvı özkütlesi sıvı basıncını nasıl etkiledi? Göl sondasının daha büyük basınç okuyacağı noktayı seç.',
      bridge: 'İskelede temas alanını değiştirdin. Bağlı kaplarda aynı sıvı ve derinlik için kap genişliği de böyle bir etki yapıyor mu?',
      review: 'Sıvı basıncı ile toplam basıncı ayırt ettim mi?'
    },
    {
      name: 'Yükleme', title: 'Hidrolik lifti sına',
      brief: 'Kasayı tekneye yükleyen lift için bir soru kur. Çıkış pistonunun alanını değiştirerek sınamayı dene.',
      trials: [['Küçük çıkış', { a2: 0.2 }], ['Büyük çıkış', { a2: 0.4 }]],
      plan: 'Lift veya hidrolik fren hakkında hangi soruyu araştıracaksın?',
      prompt: '“Çıkış kuvveti artınca basınç da artar” iddiasını iki kayıtla değerlendir.',
      bridge: 'Sondada basıncı değiştiren hangi değişkenleri liftte sabit kabul ediyorsun? Aynı basınçta farklı kuvveti nasıl elde ettin?',
      review: 'İddianın hangi koşullarda geçerli olduğunu ve hangi veriye dayandığımı açıkladım mı?'
    },
    {
      name: 'Hava istasyonu', title: 'Barometreyi kalibre et',
      brief: 'Deniz kıyısındaki barometreyi dağ gölüne taşı. Boruyu eğip dikey yüksekliği kontrol et.',
      trials: [['Kıyı', { altitude: 0 }], ['Göl', { altitude: 2000 }], ['Eğik boru', { altitude: 2000, tiltDeg: 30 }]],
      prompt: 'Yükseğe çıkınca açık hava basıncı nasıl değişti? Eğik boruda hangi uzunluğu okuyacağını ölçümlerinle gerekçelendir.',
      bridge: 'Kapalı liftte uygulanan basıncın yerini açık kaptaki sıvı yüzeyinde ne alıyor? Sondanın toplam basıncına etkisini düşün.',
      review: 'Rakım etkisini boru eğiminin etkisinden ayırdım mı?'
    },
    {
      name: 'Şamandıra', title: 'Yüzdürücüyü dene',
      brief: 'Dinamometrede asılı modelin batan hacmini ve sıvının özkütlesini ayrı ayrı değiştir.',
      base: { suspendMode: 'dynamo' },
      plan: 'Hangi değişkeni değiştireceksin? Neyi sabit tutacaksın ve nasıl bir sonuç bekliyorsun?',
      choices: { label: 'Son deneyde sıvının özkütlesi (kg/m³)', id: 'rhoFluid', options: [800, 900, 1100, 1200, 1300, 1400] },
      trials: [['Yarı batmış', { immersion: 50 }], ['Tam batmış', { immersion: 100 }], ['Seçtiğim sıvı', { immersion: 100, rhoFluid: 1200 }]],
      prompt: 'Seçtiğin sıvıdaki sonucu suyla karşılaştır. Bu model suda serbest bırakılırsa yüzer mi? Ağırlıkla kaldırma kuvvetini karşılaştır.',
      bridge: 'Dağ gölündeki hava basıncı değişse bile aynı sıvıda hangi iki değişkenle kaldırma kuvvetini artırabilirsin?',
      review: 'Asılı cismin dengesi ile serbest yüzmeyi ayırdım mı?'
    },
    {
      name: 'Gövde', title: 'Yukarı itişi açıkla',
      brief: 'Aynı gövdeyi iki derinlikte tamamen batır. Alt ve üst yüzeylere etkiyen kuvvetleri karşılaştır.',
      trials: [['Sığ', { depth: 0.4 }], ['Derin', { depth: 1.6 }]],
      prompt: 'Her derinlikte alt ve üst kuvvetlerin farkını bul. Bu farkın yönü ve kaldırma kuvvetiyle ilişkisi nedir?',
      bridge: 'Şamandıra deneyinde batan hacim arttığında olanlarla burada yalnızca derinlik arttığında olanlar neden farklı?',
      review: 'Yatay kuvvetlerin neden birbirini dengelediğini açıkladım mı?'
    },
    {
      name: 'Su hattı', title: 'Örnek alma borusunu seç',
      brief: 'Yatay boruda giriş koşullarını koru. Daralan bölgede suyun süratini ve çeper basıncını izle.',
      trials: [['Geniş', { d2: 0.2 }], ['Orta', { d2: 0.15 }], ['Dar', { d2: 0.1 }]],
      prompt: 'Çap küçüldükçe kesit, sürat ve basınçta nasıl bir örüntü gözledin? En az basınç düşüşü için hangi boruyu seçersin?',
      bridge: 'Gövde deneyinde basınç farkını derinlikle açıkladın. Yatay boruda bu açıklama neden yeterli değil?',
      review: 'Çıkarımımı aynı yükseklikteki kararlı, ideal akışla sınırladım mı?'
    }
  ]
};

const energy = {
  unit: 4, name: 'Sürdürülebilir Yaşam Laboratuvarı', product: 'Okul kulübesi için enerji planım',
  brief: 'Okulun doğa kulübü kış kampında küçük bir kulübe kullanacak. Suyu hazırlamak ve kulübeyi sıcak tutmak için sınırlı enerjiyi nasıl kullanırsın?',
  closing: 'Kulübede sıcak su ve duvar yalıtımı için iki karar ver. Her birini farklı bir deneyden sayısal kanıtla destekle. İlk düşüncenden neyi değiştirdin?',
  stations: [
    {
      name: 'Su deposu', title: 'Isıtılacak suyu seç',
      brief: 'Aynı sıcaklıktaki farklı miktarda sulara eşit enerji aktar. Termometreleri karşılaştır.',
      trials: [['Başlangıç', { qKJ: 0 }], ['Her kaba 80 kJ', { qKJ: 80 }]],
      prompt: 'İş ve kaybın ihmal edildiği modelde her kabın iç enerjisi ne kadar arttı? Isı, sıcaklık ve iç enerji kavramlarıyla küçük kabın sonucunu açıkla.',
      review: 'Sıcaklık ile iç enerji değişiminin farklı büyüklükler olduğunu gösterebildim mi?'
    },
    {
      name: 'Isıtıcı', title: 'Isıtma süresini planla',
      brief: 'Eş güçlü ısıtıcılarla su ve metalleri incele. Önce süreyi, sonra kütleyi iki katına çıkar.',
      trials: [['1 kg · 30 s', { timeS: 30 }], ['1 kg · 60 s', { timeS: 60 }], ['2 kg · 60 s', { mass: 2, timeS: 60 }]],
      prompt: '20 °C’den başlayan su ve bir metal için sıcaklık artışını karşılaştır. Verilerinden Q, m, c, ısı sığası ve ΔT arasında nasıl bir model kurarsın?',
      bridge: 'İlk deneyde büyük kaptaki sıcaklık artışının daha az olmasını kurduğun modelle açıkla.',
      review: 'Aynı madde için kütle değişirken öz ısı ve ısı sığasını ayırdım mı?'
    },
    {
      name: 'Buz stoğu', title: 'Buz eritme bütçesi çıkar',
      brief: 'İki kütlede erime aralığını incele. Buz ve etanol için yalnızca erimeye gereken enerjileri oku.',
      base: { qKJ: 100 },
      trials: [['0,5 kg', { mass: 0.5 }], ['1 kg', { mass: 1 }]],
      prompt: 'Kendi erime sıcaklıklarındaki buz ve katı etanolü karşılaştır. Kütle ve madde cinsi gereken erime enerjisini nasıl etkiledi?',
      bridge: 'Isıtıcı deneyindeki sıcaklık artışı modeli, buz erirken neden tek başına enerji bütçesini vermez?',
      review: '−20 °C’den ısınma ile 0 °C’de erime için gereken enerjileri ayrı tuttum mu?'
    },
    {
      name: 'Karışım', title: 'Su sıcaklığını izle',
      brief: 'Yalıtımlı kapta sıcak ve soğuk suyu temas ettir. Başlangıçtan dengeye yaklaşana kadar üç kayıt al.',
      trials: [['İlk an', { t: 0 }], ['Ara ölçüm', { t: 3 }], ['Dengeye yakın', { t: 18 }]],
      prompt: 'Sıcaklıkların zamanla nasıl değiştiğini ve aktarılan enerjinin yönünü yaz. Denge sıcaklığı hangi başlangıç değerine daha yakın? Neden?',
      bridge: 'Buz deneyindeki sabit sıcaklık ile burada dengeye yaklaşırken sıcaklığın sabitlenmesi aynı nedenle mi gerçekleşir?',
      review: 'Yalıtılmış sistemde alınan ve verilen ısıları karşılaştırdım mı?'
    },
    {
      name: 'Isı kayıpları', title: 'Kaçış yollarını bul',
      brief: 'Duvarı, hareket eden havayı ve ışımayı modelle. Aktarım için gereken ortamları belirle.',
      trials: [['Katı çubuk', { modeIdx: 0 }], ['Akışkan', { modeIdx: 1 }], ['Boşluk', { modeIdx: 2 }]],
      prompt: 'İletim, taşınım ve ışımayı ortam gereksinimi ve madde hareketine göre gruplandır. Her biri için kulübeden bir örnek ver.',
      bridge: 'Karışım kabı yalıtılmasaydı dengeyi hangi dış ortamla ve hangi aktarım yollarıyla kurardı?',
      review: 'Güçleri farklı düzenekler arasında sıralamak yerine aktarım biçimlerini açıkladım mı?'
    },
    {
      name: 'Yalıtım', title: 'Duvarı iyileştir',
      brief: 'Bir kış günü dokunduğun yüzeyleri hatırla. Duvar kalınlığı ve malzemesini ayrı ayrı sına.',
      base: { tHot: 20, tCold: 0 },
      trials: [['10 cm tuğla', { thickCm: 10 }], ['20 cm tuğla', { thickCm: 20 }], ['20 cm köpük', { thickCm: 20, kMat: 0.035 }]],
      plan: 'Günlük yaşamdan bir örnek ver. Hangi duvarın daha az enerji kaybettireceğini tahmin ediyorsun?',
      prompt: 'İlk tahminini ölçümlerle değerlendir. Kalınlık ve malzeme ısı iletim hızını nasıl değiştirdi? Kulübe için hangi yalıtım önerisini yaparsın?',
      bridge: 'Önceki istasyonda bulduğun hangi kayıplar duvar iletimi modelinin dışında kalıyor? Biri için ek önlem öner.',
      review: 'Önerimi başlangıçtaki duvarın watt değeriyle karşılaştırdım mı?'
    }
  ]
};

export const UNIT_PROJECTS = [transport, water, energy].map(project => ({
  ...project,
  stations: project.stations.map((s, index) => ({ ...s, index, code: 'FİZ.9.' + project.unit + '.' + (index + 1) }))
}));

export function prepareTrial(sim, state, trial) {
  Object.assign(state, { t: 0, finished: false }, trial.values);
  sim.init?.(state);
  if (sim.code === 'FİZ.9.2.7') {
    Object.assign(state, trial.values);
    sim.update(state, 1);
  }
  if (state.suspendMode === 'dynamo') sim.onControlChange(state, 'immersion', false);
  if (sim.code === 'FİZ.9.4.4') state.finished = state.t >= calorimeter(state).tMax;
}

export function withProject(sim) {
  const project = UNIT_PROJECTS.find(p => p.stations.some(s => s.code === sim.code));
  if (!project) return sim;
  const station = project.stations.find(s => s.code === sim.code);
  const defaults = Object.fromEntries(sim.controls.map(c => [c.id, c.default]));
  const trials = station.trials.map(([label, changes]) => ({
    label, values: { ...defaults, ...station.base, ...changes }
  }));
  return {
    ...sim, projectUnit: project.unit, projectName: project.name,
    study(state, notes) {
      const choices = station.choices;
      const active = trials.find(({ values }, i) =>
        Object.entries(values).every(([id, value]) => choices?.id === id && i === trials.length - 1
          ? choices.options.includes(state[id]) : state[id] === value) &&
        (values.suspendMode !== 'dynamo' || state.dynProg === 1));
      const pending = trials.find(t => !notes.has(t.label));
      return {
        title: station.title, trials, pending, choices, plan: station.plan, capture: active?.label,
        missing: pending ? 'Sıradaki gözlem · ' + pending.label : '',
        records: [], prompts: [station.plan, station.prompt, station.extra].filter(Boolean), review: station.review,
        observe() {
          const { headers, row, metrics } = sim.measure(state);
          const parts = headers.map((label, i) => label + ' ' + row[i]);
          if (sim.code === 'FİZ.9.2.1') parts.push(metrics[1].value);
          if (sim.code === 'FİZ.9.2.4') parts.push(...metrics.slice(2).map(m => m.label + ' ' + m.value + ' N'));
          if (sim.code === 'FİZ.9.4.4') parts.unshift('Sıcak su ' + state.m1 + ' kg · Soğuk su ' + state.m2 + ' kg');
          if (sim.code === 'FİZ.9.4.5') parts.push(...metrics.slice(1, 3).map(m => m.label + ' · ' + m.value));
          return parts.join(' · ');
        }
      };
    }
  };
}
