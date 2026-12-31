// Plays the soundtrack made by mix.js, in step with the show.
const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, tap, hum, mix, track, boomBuf, src, muted = false, playing = false, clock = () => 0;
  const buffer = (chans, rate) => { const b = ctx.createBuffer(chans.length, chans[0].length, rate); chans.forEach((c, i) => b.getChannelData(i).set(c)); return b; };
  function load() { if (!ctx || !mix) return; track = buffer([mix.L, mix.R], mix.rate); boomBuf = buffer([mix.boom], mix.rate); mix = null; if (playing) start(); }
  function halt() { if (src) { try { src.stop(); } catch (e) {} src = null; } }
  function start() {
    halt(); if (!ctx || !track) return; const at = Math.max(0, clock()); if (at >= track.duration) return;
    src = ctx.createBufferSource(); src.buffer = track; src.connect(out); if (tap) src.connect(tap); src.start(0, at);
  }
  return {
    prepare(shells, fires, len) {
      const job = { shells: shells.map(({ t, x, lift, vol, crackle }) => ({ t, x, lift, vol, crackle })), fires, len, rate: 44100 }, done = m => { mix = m; load(); };
      const here = () => setTimeout(() => done(renderMix(job)), 50); // no worker available, e.g. opened as a local file
      try { const w = new Worker('mix.js'); w.onmessage = e => { done(e.data); w.terminate(); }; w.onerror = here; w.postMessage(job); } catch (e) { here(); }
    },
    // Must be called from a tap.
    unlock() {
      if (!AC) return;
      if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination); }
      ctx.resume(); load();
    },
    play(getTime) { clock = getTime; playing = true; start(); },
    stop() { playing = false; halt(); },
    boom(v) { if (!ctx || !boomBuf) return; const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v; s.buffer = boomBuf; s.connect(g); g.connect(out); if (tap) g.connect(tap); s.start(); },
    stream() {
      if (!ctx) return null; tap = ctx.createMediaStreamDestination();
      // Recorders wait for audio data, so feed silence until the music starts.
      hum = ctx.createOscillator(); const g = ctx.createGain(); g.gain.value = 0; hum.connect(g); g.connect(tap); hum.start();
      if (src) src.connect(tap); return tap.stream;
    },
    endStream() { tap = null; if (hum) { hum.stop(); hum = null; } },
    mute(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; }, get muted() { return muted; }, get ready() { return !!(mix || track); }
  };
})();
