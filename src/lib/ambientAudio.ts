// Web Audio API ambient soundscape mixer (Rain, Vinyl Crackle, Warm Sub)

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private active: Record<string, { stop: () => void; gain: GainNode }> = {};
  private muted = false;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.65;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.65;
    return this.muted;
  }

  toggle(layer: 'rain' | 'vinyl' | 'sub'): boolean {
    this.ensureContext();
    if (this.active[layer]) {
      this.active[layer].stop();
      delete this.active[layer];
      return false;
    }

    const ctx = this.ctx!;
    const master = this.master!;

    if (layer === 'rain' || layer === 'vinyl') {
      const size = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] =
          layer === 'vinyl'
            ? Math.random() < 0.0035
              ? (Math.random() * 2 - 1) * 0.75
              : (Math.random() * 2 - 1) * 0.03
            : (Math.random() * 2 - 1) * 0.22;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = layer === 'rain' ? 'bandpass' : 'highpass';
      filter.frequency.value = layer === 'rain' ? 920 : 2400;

      const gain = ctx.createGain();
      gain.gain.value = layer === 'rain' ? 0.45 : 0.35;

      src.connect(filter).connect(gain).connect(master);
      src.start();
      this.active[layer] = { stop: () => src.stop(), gain };
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 55;
      const gain = ctx.createGain();
      gain.gain.value = 0.14;
      osc.connect(gain).connect(master);
      osc.start();
      this.active[layer] = { stop: () => osc.stop(), gain };
    }
    return true;
  }

  playStepNote(type: 'KICK' | 'SNARE' | 'HIHAT' | 'PAD') {
    this.ensureContext();
    const ctx = this.ctx!;
    const master = this.master!;
    const now = ctx.currentTime;

    if (type === 'KICK') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(0.6, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === 'SNARE' || type === 'HIHAT') {
      const dur = type === 'SNARE' ? 0.12 : 0.04;
      const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = type === 'SNARE' ? 'bandpass' : 'highpass';
      filt.frequency.value = type === 'SNARE' ? 1800 : 7500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(type === 'SNARE' ? 0.25 : 0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filt).connect(g).connect(master);
      src.start(now);
    } else {
      const notes = [261.63, 329.63, 392.0, 440.0];
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
