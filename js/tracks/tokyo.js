// Tokyo at night. There's no famous race track downtown, so this one is made up.
window.TRACKS = window.TRACKS || {};
TRACKS.tokyo = {
  name: 'Tokyo Nights', place: 'Tokyo, Japan', laps: 3, halfWidth: 7.6, wall: 11, startAt: .5,
  points: [
    [0, 420, 48, 'Neon Corner'], [230, 440, 50, 'Ramen Alley'], [255, 650, 48, 'Arcade Turn'], [570, 660, 65, 'Tower Bend'], [590, 430, 46, 'The Scramble'], [410, 400, 46], [390, 220, 46, 'Karaoke Corner'],
    [650, 180, 55, 'Lantern Row'], [670, -90, 65, 'River Bend'], [370, -130, 120], [220, -40, 60, 'Cherry Esses'], [0, -165, 55, 'Shrine Turn']
  ],
  hills: [[0,8],[.14,8],[.26,17],[.38,20],[.5,9],[.62,7],[.74,14],[.88,7]],
  look: { city: 'night', haze: 0x2b1a4e, sky: [0x51286e, 0x0a0a2a], grass: [0x23233a, 0x1c1c30, 0x2a2844], verge: [0x3a3a55, 0x33334c], road: [0x2a2c3a, 0x262835], trees: [0xff9ccc, 0xffb6d9, 0xf57fb8], pines: 0, forest: 420, edge: 27, buildings: [0x6a6f9c, 0x555a86, 0x7b6fa0, 0x4d5f8c], tall: [20, 34, 52, 78] },
  stands: [], bridge: ['Tower Bend', 60, 'TOKYO NIGHTS'], tower: [330, 540], fuji: true,
  neon: ['ラーメン', 'カラオケ', '寿司', 'ゲーム', '東京', '居酒屋', 'レース', 'うどん']
};
