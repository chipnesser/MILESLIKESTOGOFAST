// Records tools/song.js into audio/kettle-bottoms.mp3. Needs playwright and ffmpeg. Not needed to play the game.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({ path: path.join(__dirname, 'song.js') });
  const d = await p.evaluate(async () => { const a = await Song.render(), l = a.getChannelData(0), r = a.getChannelData(1), i = new Float32Array(l.length * 2); for (let k = 0; k < l.length; k++) { i[2 * k] = l[k]; i[2 * k + 1] = r[k]; } let s = ''; const u = new Uint8Array(i.buffer); for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); });
  await b.close(); const one = Buffer.from(d, 'base64'), raw = path.join(require('os').tmpdir(), 'song.raw'); fs.writeFileSync(raw, Buffer.concat([one, one.subarray(0, 44100 * 8 * 3)]));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw, '-af', 'volume=' + (process.argv[2] || '0dB') + ',treble=g=6:f=2500,bass=g=-2:f=150,alimiter=limit=0.9:level=false', '-b:a', '160k', path.join(__dirname, '../audio/kettle-bottoms.mp3')]);
})();
