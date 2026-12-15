/**
 * Dual-mode Background Music Engine:
 * 1) Plays `./audio/ncs-track.mp3` automatically if the user drops an official NCS MP3 into `public/audio/`.
 * 2) Otherwise runs a built-in 128 BPM melodic electronic synth sequencer (zero external files, zero CORS issues).
 */
class BackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private timerId: number | null = null;
  private step = 0;
  private playing = false;
  private volume = 0.35;
  private mp3Checked = false;
  private hasMp3 = false;

  // Classic uplifting 128 BPM C-minor -> Ab -> Eb -> Bb chord progression (MIDI notes)
  private readonly CHORDS = [
    [48, 60, 63, 67, 72], // Cm
    [44, 56, 60, 63, 68], // Ab
    [51, 63, 67, 70, 75], // Eb
    [46, 58, 62, 65, 70]  // Bb
  ];
  private readonly ARP_PATTERN = [0, 2, 3, 4, 2, 3, 4, 2, 1, 2, 3, 4, 3, 2, 1, 2];

  private midiToFreq(m: number): number {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playKick(ctx: AudioContext, time: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    g.gain.setValueAtTime(0.42, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  private playHat(ctx: AudioContext, time: number, open = false) {
    if (!this.masterGain) return;
    const bufLen = Math.floor(ctx.sampleRate * (open ? 0.09 : 0.035));
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(open ? 0.09 : 0.05, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.085 : 0.03));

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(time);
  }

  private playClap(ctx: AudioContext, time: number) {
    if (!this.masterGain) return;
    const bufLen = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(time);
  }

  private playBass(ctx: AudioContext, freq: number, time: number, dur: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);
    g.gain.setValueAtTime(0.14, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playPluck(ctx: AudioContext, freq: number, time: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + 0.18);
    g.gain.setValueAtTime(0.11, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.19);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  private scheduleStep() {
    if (!this.playing) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.02;
    const stepInBar = this.step % 16;
    const barIdx = Math.floor(this.step / 16) % this.CHORDS.length;
    const chord = this.CHORDS[barIdx];

    // 4-on-the-floor kick
    if (stepInBar % 4 === 0) {
      this.playKick(ctx, now);
    }
    // Snare/Clap on 2 & 4
    if (stepInBar === 4 || stepInBar === 12) {
      this.playClap(ctx, now);
    }
    // Off-beat driving electronic hi-hats
    if (stepInBar % 4 === 2) {
      this.playHat(ctx, now, true);
    } else if (stepInBar % 2 === 1) {
      this.playHat(ctx, now, false);
    }

    // Pumping off-beat sub-bass
    if (stepInBar % 2 === 0) {
      this.playBass(ctx, this.midiToFreq(chord[0] - 12), now, 0.19);
    }

    // Melodic future-bass arp pluck
    const noteIdx = this.ARP_PATTERN[stepInBar];
    const arpMidi = chord[Math.min(noteIdx + 1, chord.length - 1)] + (stepInBar % 8 === 6 ? 12 : 0);
    this.playPluck(ctx, this.midiToFreq(arpMidi), now);

    this.step++;
  }

  async start(): Promise<'mp3' | 'synth'> {
    if (this.playing) return this.hasMp3 ? 'mp3' : 'synth';
    this.playing = true;

    if (!this.mp3Checked) {
      this.mp3Checked = true;
      try {
        const res = await fetch('./audio/ncs-track.mp3', { method: 'HEAD' });
        const ct = res.headers.get('content-type') || '';
        this.hasMp3 = res.ok && ct.includes('audio');
      } catch {
        this.hasMp3 = false;
      }
    }

    if (!this.playing) return 'synth';

    if (this.hasMp3) {
      if (!this.audioEl) {
        this.audioEl = new Audio('./audio/ncs-track.mp3');
        this.audioEl.loop = true;
      }
      this.audioEl.volume = this.volume;
      await this.audioEl.play().catch(() => {});
      return 'mp3';
    }

    this.ensureAudioContext();
    const stepMs = (60 / 128 / 4) * 1000; // 128 BPM 16th-note pulse
    this.timerId = window.setInterval(() => this.scheduleStep(), stepMs);
    return 'synth';
  }

  stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }
}

export const bgMusic = new BackgroundMusicEngine();
