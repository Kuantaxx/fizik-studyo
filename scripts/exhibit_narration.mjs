// Keep the written exhibit labels independent from the Turkish speech input.
import {readFileSync} from 'node:fs';
import {basename, dirname} from 'node:path';
import {NEW_TY100_PROJECTS} from '../src/core/city_webgl/ty100_new_exhibits.js';
import {toSpokenTurkish} from '../src/core/turkish_narrator.js';

const file = process.argv[2];
const items = JSON.parse(readFileSync(file,'utf8'));
if (basename(dirname(file)) === 'ty100' && basename(file) === 'manifest.json') {
  for (const {id,narration} of NEW_TY100_PROJECTS) {
    if (!items.some(item => item.id === id)) items.push({id,text:narration});
  }
}

const readings = new Map([
  ['HÜRJET','Hür Jet'], ['1,4 Mach hıza','ses hızının 1,4 katına'],
  ['sinüs alfa eşittir bir bölü Mach açılı konik bir şok cephesinde birleşir',
   'konik bir şok cephesinde birleşir. Koninin yarı açısı alfa için sinüs alfa eşittir bir bölü Mach sayısı'],
  ['1.350 megavat','bin üç yüz elli megavat'], ['13.700 metre','on üç bin yedi yüz metre'],
  ['3.100 ton','üç bin yüz ton'], ['37,5’i','otuz yedi virgül beşi'], ['kilovatsaat','kilovat saat'],
  ['Ohm ( ohm )','om'], ['Pascal (Pa)','paskal'], ['Coulomb (C)','kulon'],
  ['Amper (A)','amper'], ['Joule (J)','jul'], [' / ',' veya '],
  ['M87*','em seksen yedi yıldız'], ['Sagittarius A*','Sagitarius A yıldız'],
  ['Blaise Pascal','Blez Paskal'], ['Boyle','Boyl'], ['Ampère','Amper'],
  ['Maxwell','Maksvel'], ['Bohr','Bor'], ['Huygens','Höygens'], ['Feynman','Faynman'],
  ['Curie','Küri'], ['Hawking','Hoking'], ['Hohmann','Homan'], ['Tsiolkovsky','Tsiolkovski'],
  ['L-400','le dört yüz'], ['Plan-S','Plan es'], ['S-bandı','es bandı'],
  ['delta v değerlerini','hız değişimi değerlerini'], ['h çarpı f','Planck sabiti çarpı frekans'],
  ['T10X','te on iks'], ['T625','te altı yüz yirmi beş'], ['TCG','te ce ge'],
  ['6A','altı a'], ['VVER-1200','ve ve e re bin iki yüz'], ['CENK-S AESA','Cenk es aesa'],
  ['ISS','Uluslararası Uzay İstasyonu'], ['AYAP-1','Ayap bir'], ['FGN-100-d1','fe ge ne yüz de bir'],
  ['DeltaV','Delta ve'], ['BKZS','be ka ze se'], ['İMECE-2','İmece iki'], ['Göktürk-Y','Göktürk ye']
]);
for (const item of items) {
  let text = item.text;
  for (const [written,spoken] of readings) text = text.replaceAll(written,spoken);
  item.text = toSpokenTurkish(text);
}
console.log(JSON.stringify(items));
