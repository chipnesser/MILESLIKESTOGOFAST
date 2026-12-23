// TRACK DATA. To add a track, copy this file, change the numbers, and add it to index.html.
// "road" is a list of pieces, driven in order from the start line:
//   ['S', length]              a straight, in metres
//   ['R' or 'L', radius, deg]  a right or left corner
// Add a name as the last item to give a piece a sign and a pop-up label.
// "hills" is [how far round the lap (0 to 1), height in metres].
window.TRACKS = window.TRACKS || {};
TRACKS.roadAmerica = {
  name: 'Road America', place: 'Elkhart Lake, Wisconsin', heading: 0, halfWidth: 7.5, wall: 16,
  road: [
    ['S', 253], ['R', 70, 88, 'Turn 1'], ['S', 47], ['R', 45, 92, 'Turn 3'],
    ['S', 205], ['L', 400, 12, 'Moraine Sweep'], ['S', 295], ['L', 32, 85, 'Turn 5'],
    ['S', 55], ['L', 36, 85, 'Turn 6'], ['S', 50], ['R', 60, 50, 'Turn 7'],
    ['S', 82, 'Hurry Downs'], ['L', 38, 80, 'Turn 8'], ['S', 118], ['R', 85, 190, 'The Carousel'],
    ['S', 94], ['R', 150, 45, 'The Kink'], ['S', 420, 'Kettle Bottoms'], ['R', 36, 95, 'Canada Corner'],
    ['S', 139], ['L', 60, 45, 'Turn 13'], ['S', 129], ['R', 42, 107, 'Turn 14'], ['S', 438]
  ],
  hills: [[0,20],[.07,26],[.14,25],[.29,3],[.35,13],[.40,16],[.46,6],[.56,9],[.66,11],[.75,1],[.82,0],[.88,5],[.94,12]],
  look: { grass: [0x6fa83a, 0x4f8a33, 0x9ab545], verge: [0x78b03e, 0x6ca439], trees: [0x5f9a35, 0x78ab38, 0xe8a32a, 0xe2702a, 0x4f8d38, 0xcf4a2a], pines: .5, forest: 2100 },
  stands: [['Turn 5', -40, 24], ['Canada Corner', -45, -24]], bridge: ['Turn 5', 28, 'ELKHART LAKE'],
  cows: [['Moraine Sweep', 140, -1], ['Kettle Bottoms', 190, -1]], barn: ['Moraine Sweep', 90]
};
