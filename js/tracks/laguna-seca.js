// Laguna Seca, simplified. It runs anticlockwise and drops off a cliff at the Corkscrew.
window.TRACKS = window.TRACKS || {};
TRACKS.lagunaSeca = {
  name: 'Laguna Seca', place: 'Monterey, California', heading: 0, halfWidth: 7.5, wall: 16,
  road: [
    ['S', 125], ['L', 220, 15, 'Turn 1'], ['S', 102], ['L', 42, 175, 'Andretti Hairpin'],
    ['S', 139], ['R', 48, 80, 'Turn 3'], ['S', 146], ['R', 60, 70, 'Turn 4'],
    ['S', 301], ['L', 48, 95, 'Turn 5'], ['S', 245], ['L', 50, 75, 'Turn 6'],
    ['S', 256, 'Rahal Straight'], ['L', 250, 10], ['S', 65], ['L', 34, 80, 'The Corkscrew'], ['S', 35], ['R', 36, 75],
    ['S', 107], ['L', 80, 110, 'Rainey Curve'], ['S', 123], ['R', 55, 65, 'Turn 10'],
    ['S', 121], ['L', 32, 90, 'Turn 11'], ['S', 141]
  ],
  hills: [[0,8],[.08,11],[.16,4],[.3,3],[.42,6],[.5,14],[.58,24],[.65,38],[.678,38],[.735,20],[.84,11],[.9,6]],
  look: { grass: [0xc9a94e, 0xb8953f, 0xdcc06a], verge: [0xcdb35c, 0xc0a44e], trees: [0x5b7a35, 0x6b8a3c, 0x4c6b30, 0x7a8f45], pines: .25, forest: 1100 },
  stands: [['Andretti Hairpin', -45, 24], ['The Corkscrew', -40, 24], ['Turn 11', -40, 24]], bridge: ['Turn 4', 120, 'LAGUNA SECA']
};
