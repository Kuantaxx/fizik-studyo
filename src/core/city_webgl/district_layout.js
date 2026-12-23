// Metres in campus world coordinates. Only the central avenue carries through traffic.
export const districts = {
  parkland: { tr: 'Spor ve Eğlence Parkı', en: 'Sport and Leisure Park', color: 0x388955 },
  mobility: { tr: 'Ulaşım Vadisi', en: 'Mobility Valley', color: 0xb5543e },
  hydro: { tr: 'Baraj ve Enerji Adaları', en: 'Reservoir and Energy Islands', color: 0xbe831a },
  port: { tr: 'Yük Limanı', en: 'Cargo Harbour', color: 0x16768c },
  science: { tr: 'Bilim Kordonu', en: 'Science Quay', color: 0x058679 },
  civic: { tr: 'Sağlık ve Yapı Merkezi', en: 'Health and Structures Centre', color: 0x3e7ba5 },
  flight: { tr: 'Havacılık Sahası', en: 'Airfield', color: 0x48647e },
  space: { tr: 'Gökbilim ve Uzay Adaları', en: 'Astronomy and Space Islands', color: 0x6d5ca1 }
};
const sites = {
  park: [202, -154, 'parkland'],
  sport: [200, -114, 'parkland'],
  race: [202, -70, 'mobility'],
  bridge: [201, -29, 'mobility'],
  hospital: [201, 58, 'civic'],
  quake: [200, 105, 'civic'],
  dam: [246, -161, 'hydro'],
  grid: [247, -108, 'hydro'],
  wind_power: [286, -146, 'hydro'],
  port: [268, -52, 'port'],
  sound: [245, 8, 'science'],
  wave_resonance: [286, 0, 'science'],
  quantum: [242, 51, 'science'],
  scope: [284, 60, 'space'],
  air: [243, 115, 'flight'],
  rocket: [292, 122, 'space']
};

export function stationSite(id) {
  const [x, z, district] = sites[id];
  return { x, z, district };
}

// The footprints describe both the physical decks and the navigable land.
// Satellite islands join the waterfront via open timber bridges, aligned
// near the fronts of exhibits to give visitors a direct path to their signs.
export const waterfront = [
  [188, 230, -180, 150],
  [230, 262, -180, -84, 'hydro'],
  [262, 271, -136, -127, 'bridge'],
  [271, 303, -166, -122, 'hydro'],
  [230, 251, -44, -35, 'bridge'],
  [251, 283, -69, -30, 'port'],
  [230, 258, -12, 75, 'science'],
  [258, 270, 10, 20, 'bridge'],
  [270, 302, -16, 22, 'science'],
  [258, 268, 65, 74, 'bridge'],
  [268, 301, 42, 80, 'space'],
  [230, 262, 92, 150, 'flight'],
  [262, 277, 132, 141, 'bridge'],
  [277, 307, 104, 144, 'space']
];
export const quayEast = Math.max(...waterfront.map(([, right]) => right));

// Subtract shared edges once. This same list drives railing geometry and swept
// collision boxes, including openings to the campus and the awards pavilion.
function shoreline() {
  const edges = [];
  const adjoining = [...waterfront, [125, 188, 22, 34], [210, 232, -201, -180], [215, 227, 150, 162]];
  for (const [l, r, t, b] of waterfront) {
    for (const [vertical, line, start, end, neighbour] of [
      [true, l, t, b, 1],
      [true, r, t, b, 0],
      [false, t, l, r, 3],
      [false, b, l, r, 2]
    ]) {
      let free = [[start, end]];
      for (const other of adjoining) {
        if (other[neighbour] !== line) continue;
        const from = other[vertical ? 2 : 0],
          to = other[vertical ? 3 : 1];
        free = free.flatMap(([a, b]) =>
          [
            [a, Math.min(b, from)],
            [Math.max(a, to), b]
          ].filter(([x, y]) => y > x)
        );
      }
      for (const [a, b] of free) {
        const mid = (a + b) / 2;
        edges.push({
          x: vertical ? line : mid,
          z: vertical ? mid : line,
          width: vertical ? 0 : b - a,
          depth: vertical ? b - a : 0
        });
      }
    }
  }
  return edges;
}
export const shorelineEdges = shoreline();

// Fixed urban furniture and its physics footprints.
export const benches = [
  [195, -135],
  [199, -93],
  [194, -47],
  [196, 9],
  [193, 83],
  [198, 133],
  [255, -141],
  [252, 34],
  [271, 77],
  [253, 98]
];
export const trees = [
  ...[-176, -132, -95, -50, 5, 16, 39, 81, 127, 143].map((z) => [190, z]),
  [237, -135],
  [259, -170],
  [256, -88],
  [300, -161],
  [299, -125],
  [255, -9],
  [234, 35],
  [255, 58],
  [273, -13],
  [298, 16],
  [272, 47],
  [298, 49],
  [298, 75],
  [258, 96],
  [258, 119],
  [281, 107],
  [304, 139]
];
export const solarSite = [245, -88];
