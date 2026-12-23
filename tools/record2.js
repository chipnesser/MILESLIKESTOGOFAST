// Records the songs in tools/songs2.js into audio/. Needs playwright and ffmpeg. Not needed to play the game.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({ path: path.join(__dirname, 'songs2.js') });
  for (const id of ['boat-drinks', 'neon-rain']) {
    const [len, d] = await p.evaluate(async id => { const a = await Songs[id].render(), l = a.getChannelData(0), r = a.getChannelData(1); let pk = 0; for (let k = 0; k < l.length; k++) pk = Math.max(pk, Math.abs(l[k]), Math.abs(r[k])); const i = new Float32Array(l.length * 2); for (let k = 0; k < l.length; k++) { i[2 * k] = l[k] / pk * .95; i[2 * k + 1] = r[k] / pk * .95; } let s = ''; const u = new Uint8Array(i.buffer); for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return [Songs[id].LEN, btoa(s)]; }, id);
    const one = Buffer.from(d, 'base64'), raw = path.join(require('os').tmpdir(), id + '.raw'); fs.writeFileSync(raw, Buffer.concat([one, one.subarray(0, 44100 * 8 * 3)]));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw, '-af', 'treble=g=3:f=3000,acompressor=threshold=0.2:ratio=2.5:makeup=1.8,alimiter=limit=0.92:level=false', '-b:a', '128k', path.join(__dirname, '../audio', id + '.mp3')]); console.log(id, 'loop', len.toFixed(3));
  }
  await b.close();
})();
