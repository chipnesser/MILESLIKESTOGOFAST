// Plays the soundtrack on a loop. The notes live in tools/ and the finished recordings in audio/.
(function () {
  const SONGS = [ // to add one: put the file in audio/ and its exact loop length in seconds here
    { id: 'kettle-bottoms', name: 'Alt rock', loop: 51.2 }, { id: 'boat-drinks', name: 'Reggae', loop: 24 * 4 * 60 / 152 }, { id: 'neon-rain', name: 'Neon synth', loop: 32 * 4 * 60 / 118 }
  ];
  let ac, out, level = () => 0, src, gain, tag, want = null, playing = null; const ready = {};
  const stop = () => { if (gain) { const g = gain, s = src; g.gain.setTargetAtTime(0, ac.currentTime, .12); setTimeout(() => { try { s.stop(); } catch (e) {} g.disconnect(); }, 700); } if (tag) tag.pause(); src = gain = tag = null; };
  async function begin(id) {
    if (!ac || playing === id) return; playing = id; stop(); const song = SONGS.find(s => s.id === id); if (!song) return;
    try {
      if (!ready[id]) { const r = await fetch(`audio/${id}.mp3`); if (!r.ok) throw 0; const bytes = await r.arrayBuffer(); ready[id] = await new Promise((ok, no) => ac.decodeAudioData(bytes, ok, no)); }
      if (playing !== id) return; src = ac.createBufferSource(); src.buffer = ready[id]; src.loop = true; src.loopStart = 1; src.loopEnd = 1 + song.loop; // the file runs a little past one loop so the join is seamless
      gain = ac.createGain(); gain.gain.value = 0; src.connect(gain); gain.connect(out); src.start(); fade(ac, level());
    } catch (e) { if (playing !== id) return; tag = new Audio(`audio/${id}.mp3`); tag.loop = true; tag.volume = level(); tag.play().catch(() => {}); } // opened straight from a folder
  }
  function fade(_, v) { if (gain) gain.gain.setTargetAtTime(v, ac.currentTime, .25); else if (tag) tag.volume = v; }
  window.Music = { SONGS, fade, play(a, o, l) { ac = a; out = o; level = l; begin(want || SONGS[0].id); }, choose(id) { want = id; begin(id); }, get playing() { return playing; } };
})();
