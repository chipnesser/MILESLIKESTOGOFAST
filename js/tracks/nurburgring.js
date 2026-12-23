// The Nürburgring Nordschleife, shrunk to about a third. The real one is 13 miles long.
// This track uses "points" instead of "road": [metres east, metres north, corner radius, corner name, name of the straight after it].
window.TRACKS = window.TRACKS || {};
TRACKS.nurburgring = {
  name: 'Nürburgring', place: 'Eifel mountains, Germany', laps: 1, halfWidth: 6.8, wall: 14, startAt: .55,
  points: [
    [40, -20, 80, 'Tiergarten'], [-70, 130, 60, 'Hatzenbach'], [-190, 190, 55], [-190, 320, 55], [-320, 390, 55], [-330, 530, 60, 'Hocheichen'],
    [-440, 680, 90, 'Flugplatz'], [-440, 960, 320, 'Schwedenkreuz'], [-510, 1190, 55, 'Aremberg', 'Fuchsröhre'], [-250, 1330, 200], [-30, 1360, 45, 'Adenauer Forst'], [0, 1500, 45],
    [200, 1560, 180, 'Metzgesfeld'], [430, 1540, 48, 'Kallenhard'], [450, 1390, 42, 'Wehrseifen'], [640, 1400, 50, 'Breidscheid'], [690, 1560, 60, 'Ex-Mühle'], [900, 1610, 45, 'Bergwerk'],
    [950, 1340, 220, 'Kesselchen'], [1150, 1130, 170], [1400, 1080, 60, 'Karussell'], [1480, 1190, 42], [1370, 1290, 48], [1420, 1430, 48, 'Hohe Acht'], [1650, 1420, 60],
    [1690, 1200, 90, 'Wippermann'], [1630, 1050, 70], [1690, 900, 55, 'Brünnchen'], [1570, 780, 60, 'Pflanzgarten'], [1590, 610, 60], [1470, 510, 55, 'Schwalbenschwanz'], [1500, 350, 80], [1420, 170, 60, 'Galgenkopf', 'Döttinger Höhe']
  ],
  hills: [[0,49],[.10,44],[.17,38],[.24,58],[.30,49],[.36,12],[.40,23],[.44,20],[.51,0],[.56,12],[.66,70],[.71,90],[.77,67],[.82,44],[.86,52],[.92,41]],
  look: { grass: [0x4f8a3a, 0x3d7434, 0x6b9a42], verge: [0x5f9a40, 0x548c3a], trees: [0x3f7a35, 0x55883a, 0x35692f, 0x8a9a3a], pines: .78, forest: 3800, edge: 29, haze: 0xc3d3d8 },
  stands: [['Tiergarten', -150, 21], ['Karussell', -40, 21], ['Brünnchen', -40, -21]], bridge: ['Breidscheid', 40, 'NÜRBURGRING'], castle: [420, 760]
};
