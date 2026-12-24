// The six cars and two dirt bikes. All original designs. To make a new one, copy a block and change the numbers.
// body: slices from nose to tail, each [z, half width, floor, shoulder, top]. cabin: [z, half width, base, roof].
// drive: 1 is normal. 1.05 is five percent better. "mud" is how well it copes with grass (0 to 1).
window.CARS = [
  { name: 'Vector Ten', tag: 'Sticks to the road', color: 0x98a4ae, wing: 1, drive: { grip: 1.04 },
    body: [[-2.12, .72, .34, .5, .56], [-1.95, .88, .22, .58, .68], [-1.35, .97, .18, .68, .82], [-.6, .95, .17, .72, .9], [.5, .96, .17, .76, .94], [1.35, 1.0, .18, .8, .98], [1.95, .92, .24, .8, .97], [2.1, .8, .4, .76, .9]], cabin: [[-.78, .7, .86, .88], [-.1, .74, .9, 1.27], [.45, .72, .9, 1.3], [1.45, .66, .92, 1.0]] },
  { name: 'Stiletto', tag: 'Fastest top speed', color: 0xe3261b, drive: { top: 1.05, push: 1.02, grip: .98 },
    body: [[-2.18, .62, .3, .4, .44], [-1.9, .88, .2, .5, .58], [-1.3, .98, .16, .62, .76], [-.5, .95, .15, .67, .85], [.6, .97, .15, .74, .92], [1.4, 1.02, .17, .8, .98], [2.0, .94, .26, .8, .95], [2.12, .84, .4, .76, .88]], cabin: [[-.98, .66, .8, .82], [-.25, .72, .87, 1.17], [.3, .7, .9, 1.19], [1.6, .5, .95, .98]] },
  { name: 'Breezer', tag: 'Top down, easy to steer', color: 0x1f5fe0, open: 1, drive: { top: .97, grip: 1.07 },
    body: [[-2.15, .76, .34, .6, .66], [-1.95, .87, .24, .68, .76], [-1.2, .9, .2, .76, .88], [-.5, .9, .19, .8, .93], [.9, .9, .19, .82, .95], [1.6, .9, .22, .84, .97], [2.1, .82, .36, .8, .93]], cabin: null },
  { name: 'Bumble Six', tag: 'Best brakes', color: 0xffc414, drive: { brake: 1.18, push: 1.03 },
    body: [[-2.0, .66, .36, .54, .62], [-1.8, .84, .24, .64, .76], [-1.2, .9, .2, .72, .85], [-.5, .88, .19, .75, .89], [.6, .92, .19, .8, .94], [1.3, .98, .2, .82, .97], [1.9, .9, .28, .74, .86], [2.08, .78, .42, .66, .76]], cabin: [[-.75, .66, .84, .87], [-.1, .7, .88, 1.27], [.4, .68, .9, 1.3], [1.15, .6, .92, 1.12], [1.75, .5, .84, .89]] },
  { name: 'Mudslinger', tag: 'Shrugs off the grass', color: 0x17a35a, rally: 1, drive: { push: 1.05, top: .97, mud: .65 },
    body: [[-1.95, .78, .4, .66, .74], [-1.8, .9, .3, .74, .84], [-1.1, .93, .28, .82, .95], [-.5, .92, .27, .86, 1.0], [1.0, .93, .27, .88, 1.02], [1.75, .92, .3, .88, 1.02], [1.95, .84, .44, .84, .98]], cabin: [[-.72, .76, .97, 1.0], [-.15, .76, 1.0, 1.45], [1.2, .74, 1.0, 1.45], [1.86, .72, 1.0, 1.05]] },
  { name: 'Brawler', tag: 'Quickest off the line', color: 0xff7a1a, drive: { push: 1.08, grip: .99 },
    body: [[-2.2, .8, .34, .62, .7], [-2.0, .9, .22, .7, .8], [-1.2, .94, .2, .78, .9], [-.5, .92, .2, .82, .96], [1.0, .93, .2, .84, .98], [1.7, .95, .22, .86, 1.0], [2.2, .86, .36, .84, .98]], cabin: [[-.78, .74, .93, .96], [-.1, .76, .96, 1.37], [.9, .74, .96, 1.37], [1.6, .7, .97, 1.0]] },
  // bikes jump off the line and love the dirt, but a big hit throws you off
  { name: 'Dust Devil', tag: 'Dirt bike, hang on!', color: 0x9a4bff, bike: 1, drive: { push: 1.2, top: .95, mud: .85 } },
  { name: 'Mud Hornet', tag: 'Dirt bike, hang on!', color: 0xa8e61d, bike: 1, drive: { push: 1.2, top: .95, mud: .85 } }
];
