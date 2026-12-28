// The numeric suffix is the learning outcome, independent of catalogue order.
function station(title, variable, levels, brief, prompt, bridge = '', setup = {}) {
  return { title, variable, levels, brief, prompt, bridge, ...setup };
}

const courses = {
  '10.1': {
    name: 'Kampüs Servisi', product: 'Servis hattı hareket raporum',
    brief: 'İki servis aynı şeritte farklı duraklardan kalkıyor. Ulaşım ekibi için yetişme anını ve hız değişimini grafiklerden belirle.',
    closing: 'Sabit hızlı ve ivmeli iki güzergâhı karşılaştır. Şoföre hangi grafikte hangi özelliği izlemesini önerirsin? İki kayıt kullan.',
    stops: [
      station('Araçlar nerede buluşur?', 'vA', [9, 12, 18], 'Öndeki aracın hızını koru. Arkadaki servisin hızını değiştir.',
        'Konum grafiğinde eğim ve kesişim ne anlatıyor? Başlangıç aralığı aynıyken yetişme süresine bir kural öner.', '', { seconds: 2 }),
      station('Duraktan kalkış', 'a', [0, 2, 4], 'Servisin ilk hızını değiştirmeden üç saniye sonraki hızını tahmin et.',
        'Hız farkını geçen süreye böl. Bulduğun değerle ivme ayarı arasında nasıl bir ilişki var?',
        'İlk testteki sabit hızlı servis için hangi ivme kaydını seçersin? Neden?', { seconds: 3 }),
      station('Sefer çizelgesi', 'a', [0, 2], 'Aynı sürede sabit ve değişken hızlı iki seferi karşılaştır.',
        'Hız grafiğinin altındaki alanı konumla karşılaştır. Başlangıç hızı ve ivme yolculuğa nasıl katkı yaptı?',
        'Kalkış testindeki hız değişimi kuralını bu seferin son hızını öngörmek için kullan.', { seconds: 4 })
    ]
  },
  '10.2': {
    name: 'Enerjisini Yöneten Okul', product: 'Okulun enerji bütçesi',
    brief: 'Okul sergisine malzemeleri taşıyacak, vinci çalıştıracak ve stantları aydınlatacaksın. İş, süre ve enerji kayıplarını birlikte değerlendir.',
    closing: 'Okula bir aydınlatma ve enerji kaynağı öner. Güç, verim ve çevresel etkiyi en az iki deneyden veriyle savun.',
    stops: [
      station('Kasayı taşı', 'F', [60, 90], 'Malzeme kasasını aynı zeminde iki farklı kuvvetle çek.',
        'Net kuvvet ile yer değiştirme grafiğinin alanını hesapla. Kinetik enerji değişimiyle nasıl ilişkilidir?', '', { seconds: 1 }),
      station('Vinç süresini seç', 'P', [10000, 20000], 'Yükü aynı kata iki farklı güçte vinçle çıkar.',
        'Toplam iş ve kaldırma süresini karşılaştır. Daha güçlü motor hangi büyüklüğü değiştirdi?',
        'Kasa ve vinç modellerinde iş hesaplanırken hangi kuvvet ve yer değiştirmeyi kullandın?'),
      station('Stant lambasını seç', 'loadType', ['led', 'incandescent'], 'Sabit kaynakla iki lambanın yararlı gücünü ölç.',
        'Kaynağın enerjisinden ışığa kadar dönüşümleri sırala. Hangi lambada başka biçimlere daha çok enerji aktarılıyor?',
        'Vinçteki güç bilgisi iki lambanın verimini karşılaştırmaya tek başına yeter mi?'),
      station('Rampadaki kaybı izle', 'mu', [0, 0.15], 'Sergi arabasını aynı yükseklikten iki ayrı yüzeye bırak.',
        'Kinetik ve potansiyel enerjileri topla. Mekanik enerjideki farkı ısıl enerji kaydıyla açıkla.',
        'Lambada ve rampada yararlı enerjinin azalmasını ortak bir ilkeyle nasıl açıklarsın?', { seconds: 0.6 }),
      station('Kaynağı savun', 'plant', ['wind', 'solar', 'thermal'], 'Okulun enerji seçeneklerini üretim ve emisyon ölçütleriyle incele.',
        'Kaynakları yenilenebilirlik açısından sınıflandır. Güç, süreklilik ve emisyon açısından önerinin bir sınırlılığını belirt.',
        'Rampadaki kayıpları düşün. Santral çıkışı neden tek başına son kullanıcıya ulaşan enerjiyi vermez?')
    ]
  },
  '10.3': {
    name: 'Okul Atölyesinin Devreleri', product: 'Sanal atölye devre günlüğüm',
    brief: 'Atölyenin sanal devrelerini su akışından başlayarak incele. Tüm denemeler ekranda yapılır. Sonuçlarını gerçek bir tesisat projesi olarak kullanma.',
    closing: 'İki farklı devreyi akım ve gerilim ölçümleriyle karşılaştır. Koruma konusundaki bir iddiayı ders kitabınla kontrol et.',
    stops: [
      station('Boru ile devreyi eşleştir', 'resistance', [3, 9], 'Su akışı ve elektrik akımını aynı sürücü ayarında karşılaştır.',
        'Basınç farkı, debi ve daralma devrede hangi büyüklüklere karşılık gelir? Benzetmenin nerede yetersiz kaldığını yaz.'),
      station('Yükleri say', 'medium', ['metal', 'electrolyte'], 'İki ortamda on saniyede taşınan yükü incele.',
        'Taşıyıcılar nasıl farklılaşıyor? Geçen toplam yük ile akımın ilişkisini açıkla.',
        'Boru modelindeki debinin elektriksel karşılığını hangi kaydın destekliyor?'),
      station('Ölçüm eğrisini kur', 'V', [4, 8, 12], 'Direnci sabit tutarak üç gerilim için akımı kaydet.',
        'Gerilim ve akım oranlarından bir model çıkar. Aynı dirençte gerilim iki katına çıkarsa ne beklenir?',
        'Yük deneyindeki akımı bu modelle sınamak için hangi direnç ve gerilim bilgileri gerekir?'),
      station('Tezgâhları karşılaştır', 'conn', ['series', 'parallel', 'mixed'], 'Aynı üç direnci sanal devrede farklı biçimlerde bağla.',
        'Eşdeğer dirençleri ve ana akımları sırala. Paralel kol eklemek sonucu nasıl değiştirdi?',
        'Bir önceki gerilim ve akım kuralıyla hangi eşdeğer direnci doğruladın?'),
      station('Kaynakları karşılaştır', 'connection', ['series', 'seriesOpposed', 'parallel'], 'Sanal üreteçlerin yönünü ve bağlantısını karşılaştır.',
        'Hangi modelde gerilim artıyor, hangisinde birbirini dengeliyor? Paralel düzenin çalışma süresini de değerlendir.',
        'Dirençlerin bağlantısı ile üreteçlerin bağlantısı devrenin hangi farklı büyüklüklerini değiştiriyor?'),
      station('Yük raporunu incele', 'kettle', [0, 2000], 'Sanal atölyede ikinci yük durumunun akım talebini incele.',
        'Talep edilen akımla hat akımını ayır. Ders kitabından bir önlem bul, kaynağını ve ölçümün bu bilgiyi nasıl desteklediğini yaz.',
        'Kaynak deneyinde gerilim ve akımı ayırmıştın. Burada akım talebini değiştiren ne oldu?'),
      station('Koruma iddiasını sına', 'ground', [1, 0], 'Sanal arıza modelinde iki topraklama durumunu karşılaştır.',
        'Topraklamanın önemine ilişkin bir soru kur. Modelin hangi verisi yanıtını destekliyor? Hangi bilgiyi güvenilir bir kaynaktan doğrulamalısın?',
        'Önceki aşırı yük kaydı bu modeldeki kaçağı tek başına açıklayabilir mi?')
    ]
  },
  '10.4': {
    name: 'Dalga Gözlemevi', product: 'Gözlemevinin deprem modeli',
    brief: 'Bir bilim merkezinde titreşimden sismogram okumaya uzanan bir sergi hazırlıyorsun. Ziyaretçilere iki dalganın farklı zamanlarda ulaşmasını açıkla.',
    closing: 'Bir sismogramdaki iki varış arasını ve yapıların farklı tepkilerini açıkla. Modelin depremle ilgili hangi bilgiyi veremeyeceğini belirt.',
    stops: [
      station('Serginin saatini kur', 'L', [0.6, 2.4], 'Bir salıncağı hatırla. İp uzayınca bir tam salınım ne kadar sürer?',
        'Sarkaç ve yayın periyotlarını karşılaştır. Salıncak hakkındaki ilk fikrin nasıl değişti?', '', { seconds: 4 }),
      station('Dalga cetvelini çiz', 'f', [1, 2], 'Aynı süratte saniyedeki titreşim sayısını iki katına çıkar.',
        'İki tepe aralığını ve bir tam titreşim süresini nasıl ölçersin? Dalga boyu, frekans ve sürati ilişkilendir.',
        'Sarkaçta ölçtüğün periyodu bir dalga kaynağına nasıl uygularsın?'),
      station('Ortamları ayır', 'medium', ['particles', 'air', 'vacuum'], 'Hareketin yönünü ve ortam gereksinimini gözle.',
        'Ses, ışık ve yay dalgalarını iki ölçüte göre gruplandır. Boşlukta gördüğün farkı açıkla.',
        'Aynı frekans bilgisi iki dalgayı aynı sınıfa koymak için yeterli mi?'),
      station('Yayın gerilimini değiştir', 'F', [16, 36, 64], 'Aynı yayda gerilimi artırınca atmanın süratini tahmin et.',
        'İlk iki ölçümden üçüncü sürati kestir. Sonuçla karşılaştır ve hangi ortam özelliğini sabit tuttuğunu belirt.',
        'Bir önceki sınıflandırmada yayın hangi özelliği ortamın rolünü açıklıyor?'),
      station('Dalga havuzunu izle', 'scenario', ['reflection', 'refraction'], 'Düz engel ve derinlik geçişinde dalga cephesini izle.',
        'Yansıma ve kırılmada yön ile sürat nasıl değişiyor? Açılardan bir kural çıkar.',
        'Yayda sürati değiştiren etkene karşılık havuzda hangi özellik değişti?'),
      station('Yapı modelini sorgula', 'fGround', [0.8, 1.8, 3.2], 'Model yapıları aynı genlikte farklı frekanslarla uyar.',
        'Hangi bina hangi frekansta daha büyük tepki verdi? Rezonansla ilgili bir soru sor ve model verisiyle yanıtla.',
        'Havuzdaki dalganın yayılma sürati ile yapının titreşim frekansı neden ayrı ölçülür?'),
      station('Sismogramı çöz', 'dist', [45, 90, 135], 'Aynı derinlikte üç uzaklık için P ve S varışlarını işaretle.',
        'Varış farkı ile uzaklık arasında bir model kur. Tek istasyon verisiyle konumu belirlemenin sınırı nedir?',
        'Yapı tepkisini ve dalga varışlarını etkileyen değişkenleri karşılaştır.')
    ]
  },
  '11.1': {
    name: 'Hareket Test Pisti', product: 'Saha ekibinin taşıma planı',
    brief: 'Dağ gözlemevine hassas bir ölçüm paketi taşınacak. Düşme, ray, hava direnci ve viraj modellerini kullanarak deneme parkurunun raporunu hazırla.',
    closing: 'Paketin inişi, yüzeyde hareketi ve virajdaki davranışı için birer kanıt seç. Aynı paketi farklı koşullarda nasıl yeniden sınardın?',
    stops: [
      station('Düşme saatini başlat', 'g', [10, 3.72], 'Paketi iki farklı çekim ortamında aynı süre boyunca düşür.',
        'İlk hız sıfırken hız değişimi ile süreyi kullanarak iki ivmeyi çıkar. Düşme mesafesini karşılaştır.', '', { seconds: 2 }),
      station('İvme ölçerini doğrula', 'mass', [1, 5], 'Aynı yükseklikte farklı kütlelerle düşme kaydı al.',
        'Düşme mesafesinin zamanın karesine göre grafiğinin eğiminden çekim ivmesini nasıl elde ettin? Kütlenin etkisini değerlendir.',
        'Önceki düşme kaydından hesapladığın ivmeyle bu sonucu karşılaştır.', { seconds: 2 }),
      station('Yatay çıkışı izle', 'v0x', [10, 20], 'Paketin çıkış hızını değiştirip aynı yükseklikten yatay hareketini izle.',
        'Uçuş süresi ve yatay mesafe nasıl değişti? İki eksendeki hareket için ayrı kurallar öner.',
        'Düşey hareketi açıklarken serbest düşme testinden hangi kanıtı kullandın?', { seconds: 1 }),
      station('Taşıyıcıyı hareket ettir', 'lawMode', ['first', 'second', 'third'], 'Taşıyıcı modellerinde eylemsizliği, ivmeyi ve karşılıklı kuvvetleri izle.',
        'Her düzeni bir Newton yasasıyla açıkla. Etki ve tepki kuvvetleri hangi cisimlere etki ediyor?',
        'Paketin yatay ve düşey hızlarının farklı davranışını net kuvvetle ilişkilendir.'),
      station('Rampa kuvvetlerini ayır', 'alpha', [15, 45], 'İki eğimde paket için serbest cisim diyagramını çiz.',
        'Ağırlık, normal kuvvet ve sürtünmenin yönlerini belirt. Hangi durumda net kuvvet var?',
        'Newton yasalarından hangisi diyagramındaki net kuvveti ivmeye bağlıyor?'),
      station('Kayma eşiğini bul', 'fApp', [15, 28, 45], 'Sandığı farklı büyüklükte yatay kuvvetlerle çek.',
        'Hareket öncesi sürtünme ile kayma sırasındaki sürtünmeyi karşılaştır. Eşik hangi iki deneme arasında?',
        'Rampadaki diyagramda sürtünme her zaman en büyük statik değerinde mi?'),
      station('Zemin modelini çıkar', 'm', [2, 4, 8], 'Yatay yüzeyde aynı malzemeyle üç yükü karşılaştır.',
        'Kinetik sürtünmeyi normal kuvvete oranla. Kütle iki katına çıkarsa nasıl bir model öngörürsün?',
        'Bu bağıntıyı kayma eşiğinden önceki kayda uygulamak neden yanıltıcı olur?'),
      station('İniş yüzeyini seç', 'A', [0.4, 0.8, 1.6], 'Sabit kütlede havaya sunulan alanı değiştir.',
        'Limit hız hangi durumda daha küçük? O anda kuvvetlerin dengesi nasıl olur?',
        'Yüzey sürtünmesi modelinin hangi değişkenleri hava direncini açıklamak için yetersiz kalır?', { seconds: 2 }),
      station('Virajı bir iple modelle', 'cut', [0, 1], 'İple dönen modelin hız yönünü bağlantı varken ve kesildiğinde karşılaştır.',
        'İp ve viraj arasında bir benzetme kur. Teğet hız ile merkeze yönelen kuvveti ayır.',
        'Limit hızdaki doğrusal hareket ile sabit süratli dönüşte net kuvvet aynı mı?', { screen: 'cut', seconds: 0.6 }),
      station('Viraj kartını hazırla', 'r', [20, 40, 80], 'Eğim ve araç sürati sabitken viraj yarıçapını değiştir.',
        'Merkezcil ivme ile yarıçapın ilişkisini modelle. İdeal sürat sütununu ayrı değerlendir.',
        'İp modelindeki merkeze yönelme gereksinimi eğimli yolda nasıl karşılanıyor?', { screen: 'banked' })
    ]
  },
  '11.2': {
    name: 'Elektrikli Ulaşım Laboratuvarı', product: 'Tramvayın enerji ve hareket şeması',
    brief: 'Bilim şenliğinde bir model tramvay sergileyeceksin. Yüklerin etkileşiminden motorun dönmesine ve besleme ünitesine kadar parçaların rollerini açıkla.',
    closing: 'Tramvay çiziminde üreteç, transformatör ve motoru sırala. Her ok için enerji dönüşümünü veya aktarımını bir ölçümle gerekçelendir.',
    stops: [
      station('Yük etkileşimini ölç', 'd', [1.2, 2.4, 4.8], 'Yükleri sabit tutarak aralarındaki uzaklığı iki katına çıkar.',
        'Kuvvetin uzaklıkla nasıl değiştiğini oranlarla göster. Yük işaretleri etkileşimin yönünü nasıl belirliyor?'),
      station('Alan haritasını çiz', 'q1', [2, 4, 8], 'Diğer yük sıfırken aynı noktadaki alanı karşılaştır.',
        'Alan büyüklüğünü kaynak yükle ilişkilendir. Bu noktadaki birim pozitif yüke ne olur?',
        'İlk testteki kuvvetin hangi yüke göre oranı alanı verir?', { base: { q2: 0 } }),
      station('Kabin modelini incele', 'cageIntact', [0, 1], 'Dış alanı değiştirmeden ideal iletken kabinin iç alanını incele.',
        'Bir Faraday kafesi uygulaması araştır. Kaynağını belirt ve modelin hangi varsayımının gerçek uygulamada sınırlı olduğunu yaz.',
        'Alan haritasıyla kabin içindeki ölçümü karşılaştır. Kaynak yüklerin yanı sıra neye dikkat etmelisin?'),
      station('Motor kutuplarını eşleştir', 'config', ['attract', 'repel'], 'Mıknatısların yüz yüze gelen kutuplarını değiştir.',
        'Kuvvet yönü ve orta noktadaki alan nasıl değişti? İki gözlemi ayrı yorumla.',
        'Elektrostatik kabin verisi bu manyetik etkileşim için de kanıt sayılır mı?'),
      station('Hat akımını izle', 'I', [-12, 6, 12], 'Sanal besleme teli yakınındaki pusulayı aynı konumda tut.',
        'Akımın büyüklüğü ve yönü alan vektörünü nasıl etkiledi? Bileşenleri kullan.',
        'Mıknatısların ürettiği alana benzer bir etkiyi tel çevresinde nasıl gözledin?'),
      station('Bobini boyutlandır', 'N', [200, 400, 800], 'Akım ve bobin uzunluğu sabitken sarım sayısını artır.',
        'Birim uzunluktaki sarım sayısıyla eksendeki alanın ilişkisini bir bağıntıyla ifade et.',
        'Düz telde alanı artırmak için kullandığın değişkene bobinde hangi seçenek eklendi?'),
      station('Röleyi açıkla', 'powered', [0, 1], 'Model röleyi akım yokken ve varken gözle.',
        'Rölenin veya bir elektromıknatısın kullanım alanını araştır. Kaynağını ve modelin hangi gözlemini doğruladığını yaz.',
        'Bobindeki hangi değişiklik rölenin hareketini açıklıyor?', { base: { device: 'relay' }, seconds: 0.6 }),
      station('Motor telini döndür', 'theta', [0, 30, 90], 'Tel ile alan arasındaki açıyı değiştir. Diğer koşulları koru.',
        'Kuvvetin sıfır ve en büyük olduğu açıları bul. Telin alana dik bileşeniyle bir model öner.',
        'Rölenin alan üretmesiyle alan içindeki tele kuvvet etki etmesini ayır.'),
      station('Motoru dene', 'komutator', ['acik', 'kapali'], 'İki motor modelinde akımın yön değiştirmesini ve dönüşü izle.',
        'Bobinin karşılıklı kenarlarına etkiyen kuvvetler nasıl dönme etkisi oluşturur? Komütatörün rolünü açıkla.',
        'Tel deneyindeki açı ve kuvvet ilişkisi bobin döndükçe torku nasıl etkiler?', { seconds: 1 }),
      station('Dönen yüzeyi izle', 'thetaDeg', [0, 60, 90], 'Alan ile yüzey normali arasındaki açıyı değiştir.',
        'Hangi konumda manyetik akı en büyük? Alan ve etkin yüzeyin rolünü ayır.',
        'Dönen motor bobininin hangi geometrik özelliği akı değişimine yol açar?'),
      station('Gerilim üret', 'N', [100, 200, 400], 'Aynı mıknatıs hareketini farklı sarım sayılarıyla karşılaştır.',
        'Sarım sayısı ve akı değişim hızı ile indüksiyon gerilimi arasındaki bağıntıyı kur.',
        'Önceki ölçümdeki büyük fakat sabit bir akı tek başına gerilim üretir mi?', { seconds: 1 }),
      station('Alternatif akımı izle', 'freq', [1, 2], 'Bobinin dönme frekansını iki katına çıkar.',
        'Dalgadaki işaret değişimini açıkla. Tepe değer ve etkin değer nasıl değişti?',
        'Önceki deneydeki akı değişimi burada neden tekrarlı ve yön değiştiren bir gerilim oluşturuyor?'),
      station('Besleme birimini seç', 'Ns', [100, 200, 400], 'Primeri sabit tutarak ikincil sargıyı değiştir.',
        'Sarım ve gerilim oranlarını karşılaştır. Hangi düzen hangi kullanım için uygun?',
        'Üreteçten gelen değişken akımın transformatördeki rolünü açıkla.')
    ]
  },
  '11.3': {
    name: 'Işık ve Görüntü Atölyesi', product: 'Erişilebilir sergi için optik tasarımım',
    brief: 'Bir müzede küçük eserleri uzaktan okunabilir kıl. Aydınlatmayı seç, ışığı yönlendir ve ayrıntıları gösterecek optik sistemi savun.',
    closing: 'Vitrin için ışık kaynağı konumu, yönlendirici ve büyütme düzeneği öner. İki ışın modeli ve bir ölçüm kullan.',
    stops: [
      station('Vitrini aydınlat', 'd', [0.8, 1.6, 3.2], 'Kaynak ve açıyı sabit tut. Eserin lambaya uzaklığını değiştir.',
        'Şiddet, ışık akısı ve aydınlanmadan hangileri değişti? Uzaklık iki katına çıkınca ne oldu?'),
      station('Işığı yönlendir', 'thetaI', [20, 45, 65], 'Düzlem ayna önünde ışının yönünü değiştir.',
        'Normal, gelen ve yansıyan ışınları çiz. Açı ölçümlerinden bir yansıma modeli oluştur.',
        'Aydınlatma deneyindeki mesafeye ek olarak hangi yön bilgisini bilmelisin?'),
      station('Aynayı seç', 'mirrorType', ['concave', 'convex'], 'İki aynaya paralel ışın gönder.',
        'Işınların ya da uzantılarının kesiştiği yerleri ve odak türlerini karşılaştır.',
        'Düzlem aynadaki yasayı eğri yüzeyde hangi noktaya göre uyguladın?', { base: { rayMode: 'parallel', fMag: 2 } }),
      station('Eseri konumlandır', 'dObj', [1, 3, 6], 'Çukur aynanın odağı sabitken eseri üç konuma taşı.',
        'Görüntünün türü, yönü ve büyüklüğü nasıl değişti? Büyütülmüş görüntü için bir konum seç.',
        'Aynayı seçerken belirlediğin odak, görüntü değişimini nasıl açıklıyor?', { screen: 'image' }),
      station('Cam sınırını sına', 'thetaI', [25, 40, 55], 'Camdan havaya geçen ışın için geliş açısını artır.',
        'Kırılma ve tam yansıma gözlemlerinden sınır açısını hangi aralığa yerleştirirsin?',
        'Aynadaki yansımaya hangi koşulda saydam yüzeyde de rastladın?', { base: { n1: 1.5, n2: 1 } }),
      station('Vitrin derinliğini ölç', 'medium', ['water', 'glass', 'diamond'], 'Gerçek derinliği koruyup saydam ortamı değiştir.',
        'Gerçek ve görünür derinlik oranını indisle ilişkilendir. Ziyaretçi eseri nerede algılar?',
        'Kırılma deneyindeki ışın yönü görünür konumun değişimini nasıl açıklıyor?'),
      station('Işığı fiberle taşı', 'alphaIn', [10, 55], 'İndisleri koru. Işığı fibere iki farklı açıyla gönder.',
        'Fiberin çekirdek ve kılıfını açıkla. Bir uygulama araştırıp kaynak bilgisiyle birlikte iletim koşulunu yaz.',
        'Görünür derinliği değiştiren indis farkı fiber duvarında nasıl bir rol oynuyor?'),
      station('Prizma yolunu kestir', 'layout', ['single', 'aligned', 'opposed'], 'İkinci prizmayı eklemeden önce çıkış yönünü tahmin et.',
        'Aynı ve ters yönlü prizmalardaki ışın izlerini karşılaştır. İlk tahminini değerlendir.',
        'Fiber duvarında kullandığın kırılma veya yansıma kuralını prizmanın hangi yüzeyinde uyguladın?'),
      station('Mercekleri ayır', 'lensType', ['convex', 'concave'], 'Paralel ışınları iki farklı mercekten geçir.',
        'Toplayıcı ve dağıtıcı mercekleri ışınlar ve uzantılarının kesişimine göre sınıflandır.',
        'Prizma dizilimi ile merceğin ışığı yönlendirmesi arasında nasıl bir benzerlik var?', { base: { rayMode: 'parallel', fMag: 2 } }),
      station('Büyüteci yerleştir', 'dObj', [1, 2.6, 4], 'İnce kenarlı merceğe göre eserin konumunu değiştir.',
        'Büyütmenin işaretini ve büyüklüğünü yorumla. Ziyaretçi için düz ve büyük görüntüyü hangi konum verir?',
        'Seçtiğin merceğin odağıyla son denemedeki cisim uzaklığını karşılaştır.')
    ]
  },
  '12.1': {
    name: 'Sporun Mekaniği', product: 'Antrenörün hareket analizi',
    brief: 'Spor merkezinde denge tahtası, çarpışan arabalar ve dönüş platformu var. Bir antrenöre hareketi hangi ölçümlerle inceleyeceğini göster.',
    closing: 'Denge tahtası, çarpışma ve dönüşten birer kanıt seç. Hangi koşulda tork, doğrusal momentum veya açısal momentum kullanılır?',
    stops: [
      station('Denge kolunu ayarla', 'theta', [0, 30, 90], 'Tahtaya aynı noktadan aynı büyüklükte kuvvet uygula.',
        '30° ve 90° için torku kuvvetin dik bileşenine böl. Bulduğun oranla 0° sonucunu nasıl açıklarsın?'),
      station('Sporcunun yerini seç', 'x2', [2, 3, 5], 'İkinci sporcuyu taşı. Destek tepkilerini ve kütle merkezini izle.',
        'Kütle merkezi hangi desteğe yaklaştı? Tepkilerle kanıtla. Düzgün çekim alanında ağırlık merkezi nerede olur?',
        'Önceki kuvvet kolu kuralıyla desteğe göre dönme dengesini açıkla.'),
      station('Temas süresini değiştir', 'contactMs', [20, 100], 'Aynı çarpışmayı farklı temas süreleriyle incele.',
        'Kuvvet-zaman grafiğinin alanını momentum değişimiyle karşılaştır. Süre değişince ortalama kuvvete ne oldu?',
        'Denge tahtasındaki kuvvetin uygulama noktasıyla burada uygulama süresinin rollerini ayır.', { screen: 'advanced', base: { plotMode: 'impulse' }, seconds: 2 }),
      station('Çarpışma skorunu öngör', 'mode', ['elastic', 'inelastic'], 'İki çarpışma türü için toplam momentum bileşenlerini önceden tahmin et.',
        'Tahminini yatay ve düşey momentum kayıtlarıyla sına. Kinetik enerji için aynı yargı geçerli mi?',
        'Önceki deneyde tek arabanın momentumunu değiştiren itme iki arabalı sistemde nasıl hesaba katılır?', { seconds: 1.0 }),
      station('Yuvarlanma yarışını kur', 'theta', [15, 30], 'İki eğimde eşit dış yarıçaplı farklı cisimlerin ivmelerini sırala.',
        'Kütle dağılımı ile dönme eylemsizliği arasında nasıl bir ilişki önerirsin? İki eğimde sıralamayı karşılaştır.',
        'Çarpışma modelindeki kütle ve hız bilgisine yuvarlanmada hangi bilgi eklenmeli?'),
      station('Dönüşü yönet', 'r', [1.5, 1, 0.5], 'Platformda kütleleri eksene yaklaştır. Dış torku ihmal et.',
        'Eylemsizlik momenti ve açısal hız çarpımını hesapla. Sporcu kollarını kapatınca ne bekliyorsun?',
        'Yuvarlanma yarışında bulduğun kütle dağılımı kuralı bu platformda nasıl sınandı?')
    ]
  },
  '12.2': {
    name: 'Verimli Makine Atölyesi', product: 'Yaylı taşıyıcı için verim raporum',
    brief: 'Bir sergi maketi için yaylı taşıyıcı geliştir. Yay seçimini, depolanan enerjiyi, raydaki kaybı ve makinenin verimini ölçümlerle açıkla.',
    closing: 'Bir yay ve ray seç. Yayın depoladığı enerji ile makinenin yararlı işi arasındaki farkı en az iki kayıtla açıkla.',
    stops: [
      station('Yayı seç', 'yay', ['a', 'b', 'c'], 'Aynı kütleyi üç yaya ayrı ayrı as.',
        'Kuvvetin uzanıma oranını hesapla. Yay sertliği hakkında hangi sonuca ulaştın?'),
      station('Kuvvet ölçeğini çiz', 'x', [-0.3, 0.15, 0.3], 'Aynı yayı sıkıştırıp uzat. Geri çağırıcı kuvveti izle.',
        'Kuvvet-uzanım grafiğinin eğimi ve işareti ne anlatıyor? Bir matematiksel model kur.',
        'İlk ölçümdeki sertlik oranıyla buradaki eğim arasında nasıl bir bağ var?'),
      station('Enerji deposunu boyutlandır', 'x0', [0.2, 0.4, 0.6], 'İlk uzanımı değiştirip yaydaki başlangıç enerjisini incele.',
        'Uzanım iki ve üç katına çıkınca enerji kaç katına çıktı? Modelini yaz.',
        'Önceki kuvvet grafiğinde alanı kullanarak başlangıç enerjisini nasıl bulursun?', { base: { k: 80 } }),
      station('Duruş izini ölç', 'muK', [0.2, 0.4], 'Aynı başlangıç hızındaki arabayı iki yüzeyde karşılaştır.',
        'Sürtünmenin yaptığı işin işaretini ve durma mesafesindeki değişimi açıkla.',
        'Yaydan aktarılan enerji hangi koşulda aracın kinetik enerjisinden azalır?', { seconds: 1 }),
      station('Raydaki enerjiyi izle', 'surtunme', ['yok', 'az', 'yuksek'], 'Aynı yükseklikten başlayan üç hareketi aynı anda karşılaştır.',
        'Hangi enerji toplamı sabit kaldı? Mekanik enerji değişimini ısıl enerjiyle açıkla.',
        'Duruş testindeki negatif işi rayın enerji tablosunda nerede görüyorsun?', { seconds: 0.8 }),
      station('Teslim düzenini seç', 'mu', [0, 0.15, 0.3], 'Aynı eğimde yükü üç farklı yüzeyle kaldır.',
        'Yararlı işin giriş işine oranı nasıl değişti? Kuvvet kazancı ile verimi ayır.',
        'Raydaki enerji bilançosu burada verimin neden azaldığını nasıl açıklıyor?')
    ]
  },
  '12.3': {
    name: 'Dalgalardan Teknolojiye', product: 'Dalga sergisinin deney rehberi',
    brief: 'Su tankından ışık desenlerine uzanan bir ziyaretçi rotası kur. Benzer görünen desenlerin ve farklı cihazların arkasındaki dalga modellerini açıkla.',
    closing: 'Su ve ışık deneylerinden ortak bir kural çıkar. İki cihaz seç ve aynı kuralın nerede yetersiz kaldığını anlat.',
    stops: [
      station('Su geçidini seç', 'w', [0.8, 1.4, 2.8], 'Dalga boyunu koru. Dalganın yarıktan sonra ne kadar yayıldığını gözle.',
        'Yarık genişliğinin dalga boyuna oranıyla kırınımın belirginliği arasında nasıl bir ilişki var?'),
      station('Sakin noktaları bul', 'px', [0, 0.5, 1.03], 'Eş fazlı kaynakları sabit tut. Üç noktadaki yol farkını karşılaştır.',
        'Yol farkının dalga boyuna oranından güçlenme ve sönme koşullarını açıkla.',
        'Önceki deneydeki yarık genişliği yerine burada hangi mesafeyi dalga boyuyla karşılaştırdın?'),
      station('Çift yarığı sına', 'd', [0.12, 0.24, 0.48], 'Aynı ışık ve ekran uzaklığında yarıklar arası mesafeyi değiştir.',
        'Saçak aralığı için ölçüme dayalı bir bağıntı kur. Yarıklar yakınlaşırsa ne beklersin?',
        'Sudaki iki kaynakla buradaki iki yarığın ortak rolünü açıkla.'),
      station('Tek yarığı ayarla', 'w', [0.08, 0.16, 0.32], 'Tek yarıkta merkezi aydınlık bölgenin genişliğini ölç.',
        'Yarık genişliği ile merkezi saçak genişliğini ilişkilendir. İlk minimumun konumu nasıl değişti?',
        'Çift yarıkta değiştirdiğin mesafe ile tek yarıktaki açıklığı şekil üzerinden ayır.'),
      station('Tayfı düzenle', 'spektrumBand', ['radyo', 'kizilotesi', 'gorunur', 'morotesi'], 'Serginin dört tayf kartını dalga boyuna göre diz.',
        'Frekans ve enerji sıralamasını dalga boyu sıralamanla karşılaştır. Her sınıfa örnek ver.',
        'Kırınım deneyinde kullandığın ışığın dalga boyu tayfın neresinde?'),
      station('Renkleri çöz', 'lambda', [430, 550, 680], 'Prizmayı değiştirmeden üç dalga boyu için sapmayı ölç.',
        'Renkleri dalga boyu ve sapma açısına göre sırala. Hangi örüntüyü buldun?',
        'Tayfın görünür aralığındaki frekans sıralamasını renklerle nasıl gösterirsin?'),
      station('Cihaz etiketlerini yaz', 'device', ['sonar', 'radio', 'thermal'], 'Üç cihazda kullanılan dalgaların türünü araştır.',
        'Hangi cihaz maddesel ortama gerek duyar? Bir cihaz hakkında soru sor ve kaynağını göstererek ölçümle karşılaştır.',
        'Prizmadaki görünür renklerin dışında kalan bir dalgayı hangi cihaz kullanıyor?')
    ]
  },
  '12.4': {
    name: 'Modern Fizik Müzesi', product: 'Kuantumdan maddeye müze kataloğum',
    brief: 'Bir müze küratörü olarak ışığın enerji paketlerinden atomun yapısına uzanan bir anlatı kur. Her vitrinde gözlem ile modelin yorumunu ayır.',
    closing: 'İki vitrinin ölçümünü kullanarak klasik açıklamanın nerede yetersiz kaldığını anlat. Son vitrin için bir araştırma sorusu bırak.',
    stops: [
      station('Tayfın bilmecesi', 'T', [2500, 5000], 'Sıcaklık değişince tepe dalga boyunu ve eğrilerin ayrıldığı bölgeyi incele.',
        'Tayf gözlemi hangi soruyu doğuruyor? Planck sabitinin enerji paketleri fikrindeki rolünü açıkla.'),
      station('Foton eşiğini bul', 'lambda', [300, 500, 650], 'Sabit şiddette aynı metalin üç dalga boyuna tepkisini izle.',
        'Foton enerjisi ve iş fonksiyonunu karşılaştır. Elektron çıkışını hangi koşul belirliyor?',
        'Planck modelindeki frekans-enerji ilişkisi eşik gözlemini nasıl açıklıyor?'),
      station('Fotosel köşesi', 'isikSiddeti', [20, 80], 'Sanal güneş paneline düşen ışığın şiddetini değiştir.',
        'Bir fotosel uygulaması için soru kur. Akım ve güç kayıtlarını bir kaynakla karşılaştır.',
        'Önceki vitrinde değiştirdiğin dalga boyu ile bu deneydeki ışık şiddeti aynı bilgiyi mi veriyor?', { base: { uygulama: 'gunes' } }),
      station('Işık yayan kristal', 'voltage', [1, 2.2, 2.8], 'Sanal LED modelinde gerilim değiştikçe akımı ve ışığı izle.',
        'Akımın belirginleştiği aralığı bul. Yarı iletkenlerin bir kullanımını araştır ve neden önemli olduğunu kaynakla açıkla.',
        'Güneş paneli ile LED için enerji dönüşüm oklarını karşılaştır.'),
      station('Soğuk malzemeler', 'tempK', [77, 92, 110], 'Aynı malzemeyi kritik sıcaklığın çevresinde incele.',
        'Direnç ve durum bilgisinden hangi soruyu çıkarırsın? Bir süper iletken uygulamasını ve soğutma sınırlılığını araştır.',
        'LED’deki geçişi ve bu malzemedeki değişimi hangi farklı koşullar belirliyor?'),
      station('Parçacık çekmeceleri', 'particle', ['electron', 'proton', 'neutron', 'bosons'], 'Sergi kartlarını yük, yapı ve rollerine göre düzenle.',
        'Temel ve bileşik parçacıkları ayır. Kuark, lepton ve etkileşim taşıyıcılarını modelde nereye yerleştirdin?',
        'Malzemenin elektriksel davranışını konuşurken hangi yüklü parçacığı kullanmıştın?'),
      station('Atomu yeniden kur', 'atom', ['h', 'he', 'li'], 'Üç nötr atomun bileşenlerini ve elektron bulutlarını karşılaştır.',
        'Çekirdeği ve olasılık bulutunu ilişkilendir. Nötr atomlarda hangi sayıların eşit olduğunu örnekle göster.',
        'Parçacık çekmecelerindeki hangi kartları atom modelinde kullandın?'),
      station('Enerji tartışması', 'reaction', ['fission', 'fusion'], 'Müzedeki iki temsilî çekirdek tepkimesinin enerji kayıtlarını karşılaştır.',
        'Nükleer enerjinin barışçıl kullanımı hakkında bir soru kur. İki güvenilir kaynağın gerekçelerini ve modelin yanıtlayamadığı bir noktayı yaz.',
        'Atom modelinde hangi bölüm değişiyor? Elektronların enerji değişiminden nasıl ayrılır?')
    ]
  }
};

// Reproduce the selected observation with the simulation's own time evolution.
export function prepareCourseTrial(sim, state, trial) {
  Object.assign(state, trial.values, { t: 0, finished: false });
  sim.init?.(state);
  const frames = Math.round(trial.seconds * 60);
  for (let i = 0; i < frames && !state.finished; i++) {
    state.t = (i + 1) / 60;
    sim.update?.(state, 1 / 60);
  }
}

export function withCourseProject(sim) {
  const match = /^FİZ\.(1[012]\.\d+)\.(\d+)$/.exec(sim.code);
  if (!match) return sim;
  const [, id, number] = match;
  const course = courses[id];
  const stop = course.stops[Number(number) - 1];
  const ctrl = sim.controls.find(c => c.id === stop.variable);
  const defaults = Object.fromEntries(sim.controls.map(c => [c.id, c.default]));
  const screen = stop.screen || sim.screens?.[0]?.id;
  const trials = stop.levels.map(value => ({
    label: ctrl.options?.find(o => o.value === value)?.label || String(value).replace('.', ',') + (ctrl.unit ? ' ' + ctrl.unit : ''),
    values: { ...defaults, ...stop.base, [ctrl.id]: value },
    seconds: stop.seconds || 0, screen
  }));
  return {
    ...sim, projectUnit: id, projectName: course.name,
    study(state, notes) {
      const active = trials.find(t => (!screen || screen === state.activeScreen) &&
        (!t.seconds || Math.abs(state.t - t.seconds) < 0.0001) &&
        Object.entries(t.values).every(([k, v]) => state[k] === v));
      const pending = trials.find(t => !notes.has(t.label));
      const plan = '“' + ctrl.label + '” değiştiğinde nasıl bir sonuç bekliyorsun?';
      return {
        title: stop.title, trials, pending, capture: active?.label, records: [],
        missing: pending ? 'Sıradaki gözlem · ' + pending.label : '',
        plan, prompts: [plan, stop.prompt], review: 'Seçtiğim kayıtlar bu istasyondaki kararımı destekliyor mu?',
        observe() {
          const { headers, row, metrics } = sim.measure(state);
          const context = sim.screens?.find(s => s.id === state.activeScreen)?.label;
          const values = headers.map((h, i) => h + ' ' + row[i]);
          if (stop.variable === 'contactMs') {
            const force = metrics.find(m => m.label === 'Ort. İtme Kuvveti');
            values.push(force.label + ' ' + force.value + ' ' + force.unit);
          }
          return [context, ...values].filter(Boolean).join(' · ');
        }
      };
    }
  };
}

export function buildCourseProjects(sims) {
  return Object.entries(courses).map(([id, course]) => {
    const [grade, unit] = id.split('.').map(Number);
    const stations = course.stops.map((stop, index) => {
      const code = 'FİZ.' + id + '.' + (index + 1);
      const sim = sims.find(s => s.code === code);
      const name = sim.title.split(/[:(]/)[0].trim();
      return { code, index, name, title: stop.title, brief: stop.brief, bridge: stop.bridge };
    });
    return { id, grade, unit, stations, name: course.name, brief: course.brief,
      product: course.product, closing: course.closing };
  });
}
