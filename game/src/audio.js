// All sound is synthesised with WebAudio: short oscillator blips and noise
// bursts, no audio files, nothing fetched. The context is created on the
// first user gesture, so a page that only shows the title screen stays silent.
export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context !== null) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    const length = Math.floor(context.sampleRate * 0.25);
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return context;
  }

  /** Resume (and create) the context from a user gesture. */
  function unlock() {
    const ctx = ensure();
    if (ctx !== null && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freqStart, freqEnd, duration, type, volume, when) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noise(duration, volume, filterFreq, when) {
    const ctx = ensure();
    if (ctx === null || muted || noiseBuffer === null) return;
    const start = ctx.currentTime + (when || 0);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 620, 0.16, 'sine', 0.16);
    },
    slide() {
      noise(0.18, 0.1, 900);
    },
    corn() {
      tone(880, 880, 0.09, 'triangle', 0.16);
      tone(1318, 1318, 0.12, 'triangle', 0.12, 0.07);
    },
    pie() {
      tone(659, 659, 0.1, 'triangle', 0.16);
      tone(880, 880, 0.1, 'triangle', 0.16, 0.09);
      tone(1174, 1174, 0.16, 'triangle', 0.14, 0.18);
    },
    feather() {
      tone(523, 1046, 0.25, 'sine', 0.14);
    },
    hit() {
      noise(0.22, 0.28, 500);
      tone(160, 60, 0.25, 'sawtooth', 0.18);
    },
    hide() {
      noise(0.3, 0.12, 1800);
    },
    gobble() {
      // Two honks: the turkey's own voice as the run starts.
      tone(340, 260, 0.1, 'square', 0.09);
      tone(300, 210, 0.14, 'square', 0.09, 0.12);
    },
    stageClear() {
      tone(523, 523, 0.12, 'triangle', 0.15);
      tone(659, 659, 0.12, 'triangle', 0.15, 0.11);
      tone(784, 784, 0.2, 'triangle', 0.15, 0.22);
    },
    escaped() {
      // A little fanfare for reaching the forest.
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((freq, index) => tone(freq, freq, 0.18, 'triangle', 0.16, index * 0.13));
    },
    caught() {
      // A short descending phrase: dinner is served.
      const notes = [392, 370, 349, 311];
      notes.forEach((freq, index) => tone(freq, freq * 0.94, 0.22, 'sawtooth', 0.1, index * 0.18));
    },
  };
}
