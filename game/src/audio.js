// Synthesised audio: radial engine, wind, scoop spray, drop whoosh,
// objective chime and the ash alarm. No audio files, starts on first input.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
    engine.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engine.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
    noise.buffer = buf; noise.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
  }
  function blip(freq, dur, type, vol) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    ensure,
    toggleMute() { muted = !muted; return muted; },
    update(state) {
      if (!ctx) return;
      const on = muted ? 0 : 1;
      engine.frequency.value = 48 + state.throttle * 74 + state.speed * 0.22;
      engineGain.gain.value = on * (0.018 + state.throttle * 0.05);
      windGain.gain.value = on * Math.min(0.09, state.speed / 900 + (state.scooping ? 0.05 : 0));
    },
    chime() { blip(880, 0.22, 'sine', 0.12); setTimeout(() => blip(1318, 0.3, 'sine', 0.1), 110); },
    alarm() { blip(392, 0.18, 'square', 0.05); },
    thud() { blip(72, 0.32, 'sine', 0.2); },
    splash() { blip(300, 0.4, 'triangle', 0.08); },
  };
}
