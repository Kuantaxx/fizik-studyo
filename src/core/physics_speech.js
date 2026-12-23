// Speech only. Preserve mathematical notation in the lesson and its controls.
const expressions = new Map([
  ['V₁, N₁ ve N₂', 'birincil gerilim, birincil ve ikincil sarım sayısı'],
  ['V₂, I₁ ve I₂', 'ikincil gerilim, birincil ve ikincil akım'],
  ['R(T)', 'direncin sıcaklığa bağlı değişim'], ['2B alan', 'iki boyutlu alan'],
  ['0,10’dan 0,75’e', 'sıfır virgül ondan sıfır virgül yetmiş beşe'],
  ['1 : 3 : 5 kuralı', 'bir, üç, beş kuralı'],
  ['elektrik → ses', 'elektrikten sese'], ['yankı → elektrik', 'yankıdan elektriğe'],
  ['öteleme + dönme', 'öteleme ve dönme'], ['proton + nötron', 'proton artı nötron'],
  ['Özindüksiyon katsayısı L’yi','Özindüksiyon katsayısı olan L’yi'],
  ['Mach 1)', 'mahh sayısı bir olduğunda)'],
  ['NPN', 'ne pe ne'], ['ABS', 'a be se'], ['(AC)', '(a ce)'], ['(QED)', '(kü e de)'],
  ['COP', 'performans katsayısı'], ['GPS', 'ci pi es'], ['RGB', 're ge be'], ['LCD', 'le ce de'],
  ['SI temel', 'uluslararası birim sistemindeki temel'], ['SI birim', 'uluslararası birim sistemindeki birim'],
  ['MR', 'emar'], ['EV, fiber', 'elektrikli araç, fiber'], ['X-ışın', 'iks ışın'], ['X ışın', 'iks ışın'],
  ['B’nin ilk konumunu', 'be aracının ilk konumunu'], ['U-boru', 'u boru'], ['U-Boru', 'U Boru'],
  ['α taneciklerinin (²⁺He)', 'alfa taneciklerinin, yani iki artı yüklü helyum iyonlarının,'],
  ['²⁺He', 'iki artı yüklü helyum iyonu'], ['He²⁺', 'iki artı yüklü helyum iyonu'],
  ['çinko sülfür (ZnS)', 'çinko sülfür'], ['>90° geri saçıldığını', '90 dereceden büyük açılarla geri saçıldığını'],
  ['Z=29', 'atom numarası 29'], ['Z=79', 'atom numarası 79'],
  ['grafikteki 1/sin⁴(θ/2) düşüşünü', 'grafikte saçılma sayısının, teta açısının yarısının sinüsünün dördüncü kuvvetiyle ters orantılı olarak azaldığını'],
  ['mesafesi d₀’ın','mesafesi olan de sıfırın'],
  ['0,05 mm / 0,02 mm', '0,05 mm veya 0,02 mm'],
  ['özindüksiyon EMK’sının','özindüksiyon elektromotor kuvvetinin'],
  ['özindüksiyon EMK','özindüksiyon elektromotor kuvveti'],
  ['1/sin⁴(θ/2)', 'bir bölü, teta bölü ikinin sinüsünün dördüncü kuvveti'],
  ['10^(−A/20)', 'on üzeri, parantez içinde eksi a bölü yirmi'],
  ['ΔI/Δt ≈ 0', 'akım değişiminin zaman aralığına oranı yaklaşık sıfır'],
  ['ΔI/Δt', 'akım değişimi bölü zaman aralığı'], ['4π²/g', 'dört çarpı pi kare bölü ge'],
  ['en büyük kaldırmada değil en yüksek L/D oranında yakalanır', 'kaldırma kuvvetinin sürükleme kuvvetine oranı en yüksek olduğunda elde edilir'],
  ['Hızlandırıcı gerilim (V)', 'Hızlandırıcı gerilim'], ['de Broglie','dö Broy'],
  ['Thomas Young’ın', 'Tomas Yang’ın'],
  ['λ/w', 'dalga boyunun yarık genişliğine'], ['L/D', 'kaldırma kuvvetinin sürükleme kuvvetine'],
  ['f < dₒ < 2f', 'cisim uzaklığı odak uzaklığı ile onun iki katı arasında'],
  ['dₒ < f', 'cisim uzaklığı odak uzaklığından küçük'],
  ['dₒ > f', 'cisim uzaklığı odak uzaklığından büyük'],
  ['n₁ > n₂', 'birinci kırılma indisi ikinciden büyük'],
  ['n₁ < n₂', 'birinci kırılma indisi ikinciden küçük'],
  ['θ₂ < θ₁', 'kırılma açısı gelme açısından küçük'],
  ['α > 0', 'alfa sıfırdan büyük'], ['α < 0', 'alfa sıfırdan küçük'],
  ['k < 0', 'ka sıfırdan küçük'], ['(-R)', '(eksi re)'], ['x = 0', 'iks eşittir sıfır'],
  ['W± ve Z⁰ bozonları', 'pozitif ve negatif yüklü çift ve bozonları ile yüksüz ze sıfır bozonu'],
  ['W±', 'çift ve artı ve çift ve eksi'], ['Z⁰', 'ze sıfır'],
  ['V = I çarpı R', 'gerilim eşittir akım çarpı direnç'],
  ['E = mc kare', 'enerji eşittir kütle çarpı ışık hızının karesi'],
  ['P çarpı V = sabit', 'basınç çarpı hacim eşittir sabit'],
  ['|M|–f₂', 'büyütmenin mutlak değeri ve ikinci odak uzaklığı'],
  ['v_maks–θ', 'maksimum sürat ve açı'], ['v_ideal', 'ideal sürat'],
  ['I_C–V_BB', 'kolektör akımı ve baz besleme gerilimi'],
  ['I_G–R₃', 'galvanometre akımı ve üçüncü direnç'],
  ['V_BB’yi', 'baz besleme gerilimini'], ['V_BB', 'baz besleme gerilimi'],
  ['I_C', 'ı alt ce'], ['E_g', 'e alt ge'], ['T_c', 'te alt ce'], ['T_H', 'te alt haş'],
  ['R_k', 're alt ka'], ['R_e', 're alt e'], ['m_d', 'me alt de'],
  ['v_ort', 've alt ortalama'], ['v_d', 've alt de'], ['v_k', 've alt ka'],
  ['T²–L', 'periyodun karesi ile uzunluk'], ['T–L', 'periyot ile uzunluk'],
  ['h–t²', 'yükseklik ve zamanın karesi'], ['V–I', 'gerilim ve akım'],
  ['F–t', 'kuvvet ve zaman'], ['F–x', 'kuvvet ve konum'], ['M–B₀', 'mıknatıslanmanın dış manyetik alana bağlı değişim'],
  ['x-t', 'konum zaman'], ['v-t', 'hız zaman'], ['a-t', 'ivme zaman'], ['d–i', 'yanal kayma ve geliş açısı'],
  ['I., II. ve III.', 'birinci, ikinci ve üçüncü'],
  ['N-S', 'kuzey güney'], ['N-N', 'kuzey kuzey'], ['N ve S kutupları', 'kuzey ve güney kutupları'],
  ['P–S', 'pe ve se'], ['P ve S', 'pe ve se'], ['P dalgası', 'pe dalgası'], ['S dalgası', 'se dalgası'],
  ['P’yi', 'peyi'], ['Δh’yi', 'delta haşı'], ['Δh’nin', 'delta haşın'], ['Δx’i', 'delta iksi'],
  ['Δh', 'delta haş'], ['Δx', 'delta iks'], ['Δt', 'delta küçük te'], ['ΔT', 'delta büyük te'],
  ['μᵣ', 'mü alt re'], ['μₛ', 'mü alt se'], ['θ’yı', 'tetayı'],
  ['2F ve F', 'iki fe ve fe'], ['(2f)', '(iki fe)'], ['t²', 'te kare'],
  ['negatif (−)', 'negatif'], ['pozitif (+)', 'pozitif'], ['emk’sini', 'elektromotor kuvvetini'],
  ['EMK’sının', 'elektromotor kuvvetinin'], ['EMK', 'elektromotor kuvvet'],
  ['(W)', '(çift ve)'], ['(Q)', '(kü)'], ['(AR)', '(a re)'],
  ['°X', 'iks derecesi'], ['~%30–36’sını', 'yaklaşık yüzde otuz ila otuz altısını'],
  ['1°–2°', 'bir ila iki derece'], ['0°–180°', 'sıfır ile 180 derece'],
  ['kWh / CO₂ kazancını', 'kilovat saat cinsinden enerji tasarrufunu ve karbondioksit salımındaki azalmayı'],
  ['1 kW elektrikle 3–4 kW ısı', 'bir kilovat elektrik gücüyle üç ila dört kilovat ısıtma gücü']
]);

// Spell out names that the Turkish voices otherwise read letter by letter or with English vowels.
const terms = {
  'Coulomb':'Kulon', 'Ohm':'Om', 'ohm':'om', 'ohmmetre':'ommetre', 'Joule':'Jul',
  'Wheatstone':'Vitston', 'Atwood':'Etvud', 'Hooke':'Huk', 'Broglie':'Broy',
  'Bernoulli':'Bernuli', 'Torricelli':'Toriçelli', 'Faraday':'Faradey', 'Planck':'Plank',
  'Compton':'Kompton', 'Rutherford':'Radırford', 'Young':'Yang', 'Meissner':'Maysner',
  'Brix':'Briks', 'Mach':'mahh', 'Einstein':'Aynştayn', 'Thomson':'Tomson',
  'Doppler':'Dopler', 'Lorentz':'Lorents', 'Newton':'Nüton', 'Snell':'Snel'
};
const termPattern = new RegExp('(?<!\\p{L})(' + Object.keys(terms).join('|') + ')(?!\\p{L})','gu');

const units = {
  'kg/m³':'kilogram bölü metreküp', 'kg/m^3':'kilogram bölü metreküp', 'kg/m3':'kilogram bölü metreküp',
  'm/s²':'metre bölü saniye kare', 'm/s^2':'metre bölü saniye kare', 'm/s2':'metre bölü saniye kare',
  'km/sa':'kilometre bölü saat', 'km/h':'kilometre bölü saat', 'km/s':'kilometre bölü saniye',
  'm/s':'metre bölü saniye', 'N/m':'nüton bölü metre', 'W/m²':'vat bölü metrekare',
  'lm/W':'lümen bölü vat', 'N·m':'nüton metre', 'N·s':'nüton saniye', 'kg·m/s':'kilogram metre bölü saniye',
  'mm²':'milimetrekare', 'cm²':'santimetrekare', 'm²':'metrekare', 'm³':'metreküp', 'cm³':'santimetreküp',
  '°C':'santigrat derece', '°':'derece', 'Ω':'om', 'kΩ':'kilo om', 'kWh':'kilovat saat', 'kW':'kilovat',
  'Hz':'hertz', 'kHz':'kilohertz', 'MHz':'megahertz', 'GHz':'gigahertz',
  'Pa':'paskal', 'kPa':'kilopaskal', 'eV':'elektron volt', 'keV':'kiloelektron volt', 'MeV':'megaelektron volt',
  'kg':'kilogram', 'g':'gram', 'cm':'santimetre', 'mm':'milimetre', 'm':'metre', 'km':'kilometre',
  'nm':'nanometre', 'N':'nüton', 's':'saniye', 'V':'volt', 'W':'vat', 'A':'amper', 'J':'jul', 'kJ':'kilojul',
  'lm':'lümen', 'K':'kelvin', 'T':'tesla', 'C':'kulon', 'F':'farad', 'H':'henri', 'Bq':'bekerel',
  'nT':'nanotesla', 'mT':'militesla', 'mA':'miliamper', 'mV':'milivolt', 'ms':'milisaniye'
};
for (const u of ['T','N','A','C','F','V','W','m','s']) units['μ'+u] = 'mikro'+units[u];
units.μN = 'mikronewton';
function unitPattern(names) {
  return names.sort((a,b) => b.length - a.length).join('|').replaceAll('^','\\^');
}
const quantity = new RegExp('(\\d)\\s*('+unitPattern(Object.keys(units))+')(?![\\p{L}\\d/²³])','gu');
// A compound unit can also occur on its own, for example in a graph label.
const unambiguous = Object.keys(units).filter(u =>
  /[\/·²³Ωμ]/.test(u) || ['kWh','lm','kW','eV','Hz','°C'].includes(u));
const standaloneUnit = new RegExp('(?<![\\p{L}\\d])('+unitPattern(unambiguous)+')(?![\\p{L}\\d])','gu');
const symbols = { A:'a', B:'be', F:'fe', I:'ı', L:'le', M:'me', N:'ne', O:'o', P:'pe', R:'re', S:'se', T:'te', V:'ve',
  a:'a', b:'be', c:'ce', d:'de', e:'e', f:'fe', g:'ge', h:'haş', i:'i', k:'ka', m:'me', n:'ne', q:'kü', r:'re', t:'te', v:'ve', x:'iks', y:'ye', θ:'teta' };
const digitNames = ['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'];

export function physicsSpeech(text) {
  let s = text.replaceAll('µ','μ')
    .replace(/TYMM (\d+)\.(\d+)/g, 'Türkiye Yüzyılı Maarif Modeli, $1. sınıf, $2. ünite')
    .replace(/Etkinlik 3\.1/g,'etkinlik üç nokta bir');
  for (const [source,spoken] of expressions) s=s.replaceAll(source,spoken);
  s=s.replaceAll('CO₂','karbondioksit')
    .replace(/E\s*=\s*m\s*[·×]?\s*c(?:²|\^2)/g,'enerji eşittir kütle çarpı ışık hızının karesi')
    .replace(/V\s*=\s*I\s*[·×*]\s*R/g,'gerilim eşittir akım çarpı direnç')
    .replace(/F\s*=\s*m\s*[·×*]\s*a/g,'kuvvet eşittir kütle çarpı ivme')
    .replace(/([×x]\s*)?10(?:\^([−+-]?\d+)|([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))/gu,
      (_,mul,plain,sup)=>(mul?' çarpı ':'')+'on üzeri '+(plain || [...sup].map(c=>'0123456789-+'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'.indexOf(c)]).join('')))
    .replace(termPattern,word=>terms[word])
    .replaceAll('Nüton’ın','Nüton’un')
    .replace(quantity, (_,d,u)=>d+' '+units[u])
    .replace(standaloneUnit,u=>units[u])
    .replace(/(metre|saniye|derece|volt|gram|om|kelvin)[’'](den|dan|tan|ye|ya|nin|nın|de|da|yi|yı|a|e)(?!\p{L})/gu,
      (_,unit,ending)=>unit+(unit==='volt' && ending==='dan'?'tan':ending))
    .replace(/nüton[’']a/g,'nütona')
    .replace(/([A-Za-zθ])([₀-₉])/g,(_,l,d)=>(symbols[l]||l)+' '+digitNames['₀₁₂₃₄₅₆₇₈₉'.indexOf(d)])
    .replace(/iki’yi/g,'ikiyi').replace(/sıfır’ın/g,'sıfırın')
    .replaceAll('m’yi','meyi').replaceAll('L’yi','leyi').replaceAll('k’yı','kayı')
    .replaceAll('θ',' teta ').replaceAll('φ',' fi ').replaceAll('γ',' gama ')
    .replaceAll('α',' alfa ').replaceAll('τ',' tau ').replaceAll('λ',' lambda ')
    .replace(/(?<![\p{L}\d])([BFILMNPRSTVbcdfhkmnqrtvxy])(?![\p{L}\d_’'])/gu,(_,l)=>symbols[l])
    .replace(/(?<!\d)(\d+)[.,](\d+)(?!\d)/g,(_,whole,frac)=>whole+' virgül '+[...frac].map(d=>digitNames[d]).join(' '))
    .replace(/(\d)\s*[–—](?=\d)/g,'$1 ila ')
    .replace(/~(?=\d)/g,'yaklaşık ').replace(/\+(?=\d)/g,'artı ')
    .replace(/(?<![\p{L}\d])-(?=\d)/gu,'eksi ')
    .replaceAll('>=','≥').replaceAll('<=','≤')
    .replaceAll('=',' eşittir ').replaceAll('×',' çarpı ').replaceAll('>',' büyüktür ').replaceAll('<',' küçüktür ')
    .replaceAll('&',' ve ')
    .replace(/\( +/g,'(').replace(/ +\)/g,')');
  return s;
}
