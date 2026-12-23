// The oddball. Same rules, but you're on a jet ski. "ride" picks the vehicle and "water" picks the scenery.
window.TRACKS = window.TRACKS || {};
TRACKS.jetSkiBay = {
  name: 'Jet Ski Bay', place: 'Somewhere very pink', laps: 2, ride: 'jetski', water: true, halfWidth: 10, wall: 22, startAt: .6,
  points: [
    [0, 330, 60, 'Flamingo Point'], [210, 370, 55, 'Palm Hook'], [260, 170, 50], [440, 150, 50, 'Yacht Row'], [500, 390, 60], [720, 390, 65, 'Sunset Bend'],
    [740, 60, 80, 'Pelican Turn'], [520, -40, 90, 'Dolphin Sweep'], [330, -20, 55], [240, -210, 55, 'Tiki Corner'], [0, -200, 70, 'Marina Turn']
  ],
  hills: [[0, 0], [.5, 0]], ramps: 4 // how many jumps; they go on the longest straights
};
