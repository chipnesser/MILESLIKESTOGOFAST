// Plays the soundtrack recording on a loop. The notes themselves live in tools/song.js.
(function () {
  const FILE = 'audio/kettle-bottoms.mp3', LEN = 51.2; let src, gain, tag, begun = false;
  async function play(ac, out, level) {
    if (begun) return; begun = true;
    try {
      const r = await fetch(FILE); if (!r.ok) throw 0; const bytes = await r.arrayBuffer(), buf = await new Promise((ok, no) => ac.decodeAudioData(bytes, ok, no));
      src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 1; src.loopEnd = 1 + LEN; // the file runs a little past one loop so the join is seamless
      gain = ac.createGain(); gain.gain.value = 0; src.connect(gain); gain.connect(out); src.start(); fade(ac, level());
    } catch (e) { tag = new Audio(FILE); tag.loop = true; tag.volume = level(); tag.play().catch(() => {}); } // opened straight from a folder
  }
  function fade(ac, v) { if (gain) gain.gain.setTargetAtTime(v, ac.currentTime, .25); else if (tag) tag.volume = v; }
  window.Music = { play, fade };
})();
