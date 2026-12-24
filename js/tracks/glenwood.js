// Glenwood Canyon, Colorado. Down one side of the river, through a tunnel, and back up the other side. Squeezed to about a quarter of the real length.
// The river is always on your left and the cliffs are always on your right. canyon.js draws the scenery.
window.TRACKS = window.TRACKS || {};
TRACKS.glenwood = {
  name: 'Glenwood Canyon', place: 'Colorado', laps: 1, canyon: true, low: [-1], mapTall: 5, halfWidth: 8, wall: 12, startAt: .45,
  points: [
    [3080, 150, 210, 'Bair Ranch'], [2740, 30, 190, 'Hanging Lake'], [2400, 170, 170], [2080, 50, 200, 'Cinnamon Creek'], [1740, 200, 160, 'Shoshone Rapids'], [1420, 60, 180], [1050, 190, 190, 'Grizzly Creek'], [700, 50, 200], [360, 160, 180, 'No Name'],
    [-60, 70, 105, 'Glenwood Springs'], [-60, -170, 105],
    [360, -100, 180], [700, -200, 200, 'Horseshoe Bend'], [1050, -60, 180], [1420, -190, 190, 'Railroad Curve'], [1740, -50, 160], [2080, -200, 190, 'Eagle Ledge'], [2400, -80, 170], [2740, -220, 190, 'French Creek'], [3080, -100, 210],
    [3620, -190, 105, 'Dotsero'], [3620, 70, 105]
  ],
  hills: [[0, 5], [.09, 2], [.17, 8], [.26, 2], [.35, 7], [.44, 2], [.52, 3], [.62, 8], [.71, 2], [.81, 7], [.91, 3]],
  tunnels: [['Glenwood Springs', -60, 330], ['Dotsero', -60, 340]], falls: 'Hanging Lake', train: ['Horseshoe Bend', 'French Creek'],
  look: { grass: [0xa9a066, 0x8f9558, 0x77854a], verge: [0xb79a6b, 0xab8f62], trees: [0xe8b52a, 0xd99a1f, 0x8f9a3a], pines: .55, forest: 0, haze: 0xd7e3ea, road: [0x565a60, 0x50545a] },
  stands: [], bridge: ['Shoshone Rapids', 30, 'CANNONBALL RUN']
};
