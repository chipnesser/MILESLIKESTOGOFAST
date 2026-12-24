// The Italian Riviera, shuffled and shrunk. Out along the water, up the hairpins, and home on the high road with the sea far below.
// riviera.js in the js folder draws the scenery.
window.TRACKS = window.TRACKS || {};
TRACKS.riviera = {
  name: 'Italian Riviera', place: 'Liguria, Italy', laps: 1, coast: true, low: [-1, 1], mapTall: 3, halfWidth: 7.2, wall: 11.5, startAt: .5,
  points: [
    [190, -60, 120, 'Punta Chiappa'], [440, 60, 110, 'Camogli'], [720, -85, 105, 'Portofino Point'], [980, 55, 95], [1260, -100, 110, 'Rapallo'], [1530, 45, 120], [1810, -70, 100, 'Sestri Point'], [2090, 70, 100, 'Vernazza'], [2390, -90, 110, 'Manarola'], [2690, 10, 120],
    [3010, -40, 62, 'Riomaggiore'], [3030, 150, 46, 'The Staircase'], [2840, 170, 40], [2850, 330, 44, 'Lemon Hairpin'],
    [2570, 290, 130], [2290, 400, 110, 'Olive Grove'], [1990, 280, 115, 'Bella Vista'], [1700, 400, 105], [1400, 290, 120, 'Bracco Pass'], [1110, 410, 105], [820, 285, 110, 'Terrace Bend'], [540, 400, 120], [250, 290, 110, 'Ruta'], [-60, 370, 120],
    [-380, 270, 75, 'The Drop'], [-380, -60, 85, 'Harbour Turn']
  ],
  hills: [[0, 8], [.062, 4.5], [.13, 13], [.18, 8], [.24, 14], [.298, 5], [.34, 9], [.41, 14], [.52, 62], [.60, 74], [.68, 64], [.76, 78], [.84, 62], [.965, 9]],
  villages: ['Camogli', 'Vernazza', 'Bracco Pass'], beaches: ['Camogli', 'Vernazza'], tunnels: [['Sestri Point', -70, 200]],
  look: { grass: [0x8f9c4e, 0x7a8f45, 0xb3a566], verge: [0xc9b88f, 0xbdab80], trees: [0x7f9a4a, 0x8fa65a, 0x5f8a3f], pines: 0, forest: 0, haze: 0xd5eaf3, road: [0x5b5f66, 0x555960] },
  stands: [], bridge: ['Rapallo', 30, 'CIAO!']
};
