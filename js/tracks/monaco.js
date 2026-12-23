// Monaco, simplified and widened a little so it's drivable. Up to the casino, down round the hairpin, through the tunnel and back by the sea.
window.TRACKS = window.TRACKS || {};
TRACKS.monaco = {
  name: 'Monaco', place: 'Monte Carlo', laps: 3, halfWidth: 6.6, wall: 9.4, startAt: .35,
  points: [
    [20, 420, 42, 'Sainte Dévote'], [220, 560, 130, 'Beau Rivage'], [420, 780, 60, 'Massenet'], [470, 890, 45, 'Casino Square'], [670, 890, 36, 'Mirabeau'], [676, 780, 25, 'The Hairpin'], [750, 780, 25], [756, 868, 26], [850, 864, 32, 'Portier'],
    [850, 640, 220, 'The Tunnel'], [650, 450, 48, 'Nouvelle Chicane'], [630, 350, 48], [450, 250, 50, 'Tabac'], [410, 90, 48, 'Swimming Pool'], [270, 10, 48], [220, -140, 32, 'La Rascasse'], [10, -140, 36, 'Anthony Noghès']
  ],
  hills: [[0,7],[.10,8],[.22,26],[.33,40],[.40,33],[.46,22],[.53,8],[.62,6],[.8,5]],
  sea: [.772, -.635, 282], tunnel: ['Portier', 'Nouvelle Chicane'], yachts: true,
  look: { city: 'day', grass: [0xb9b2a2, 0xa9a292, 0x8fa06a], verge: [0xcfc8b8, 0xc4bdac], trees: [0x4f8d38, 0x5f9a35, 0x3f7a35], pines: .3, forest: 420, edge: 27, rise: .5, buildings: [0xf6d9b0, 0xf2b99a, 0xfbeed6, 0xe9c48c, 0xf0a78c, 0xffffff], tall: [12, 18, 26, 34] },
  stands: [['Tabac', -60, -14], ['Swimming Pool', -30, 14]], bridge: ['Massenet', 20, 'MONTE CARLO']
};
