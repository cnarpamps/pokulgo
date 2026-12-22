export type LofiTrackCategory = 'natural' | 'rhythmic';

export type LofiTrackId =
  | 'natural-rain'
  | 'natural-forest'
  | 'natural-ocean'
  | 'natural-fireplace'
  | 'natural-stream'
  | 'rainy-chords'
  | 'library-piano'
  | 'rhythmic-synth'
  | 'rhythmic-acoustic'
  | 'rhythmic-jazz';

export interface LofiTrackInfo {
  id: LofiTrackId;
  category: LofiTrackCategory;
  title: string;
  subtitle: string;
  badge: string;
}

export const LOFI_TRACKS: LofiTrackInfo[] = [
  // 5 Doğal Ses
  {
    id: 'natural-rain',
    category: 'natural',
    title: 'Yağmur Sesi',
    subtitle: 'Sakin yaz yağmuru ve yumuşak damla dokusu',
    badge: 'Doğal',
  },
  {
    id: 'natural-forest',
    category: 'natural',
    title: 'Orman & Kuşlar',
    subtitle: 'Hafif yaprak esintisi ve huzurlu kuş ötüşleri',
    badge: 'Doğal',
  },
  {
    id: 'natural-ocean',
    category: 'natural',
    title: 'Okyanus Dalgaları',
    subtitle: 'Derin nefes ritminde gelip giden kıyı dalgaları',
    badge: 'Doğal',
  },
  {
    id: 'natural-fireplace',
    category: 'natural',
    title: 'Şömine Çıtırtısı',
    subtitle: 'Sıcak odun çıtırtısı ve sakin kış atmosferi',
    badge: 'Doğal',
  },
  {
    id: 'natural-stream',
    category: 'natural',
    title: 'Dağ Deresi',
    subtitle: 'Berrak su akışı ve serin vadi esintisi',
    badge: 'Doğal',
  },
  // 5 Ritimli Müzik
  {
    id: 'rainy-chords',
    category: 'rhythmic',
    title: 'Yağmurlu Gece Lo-Fi',
    subtitle: 'Sıcak Rhodes akorları & yumuşak boom-bap ritim',
    badge: '70 BPM',
  },
  {
    id: 'library-piano',
    category: 'rhythmic',
    title: 'Kütüphane Piyano Groove',
    subtitle: 'Sakin piyano arpejleri & hafif fırça ritim',
    badge: '74 BPM',
  },
  {
    id: 'rhythmic-synth',
    category: 'rhythmic',
    title: 'Odak Synth Ritim',
    subtitle: 'Yumuşak analog synth & modern çalışma temposu',
    badge: '82 BPM',
  },
  {
    id: 'rhythmic-acoustic',
    category: 'rhythmic',
    title: 'Akustik & Bas Ritmi',
    subtitle: 'Sıcak telli akorlar & dengeli yürüyen bas vuruşu',
    badge: '78 BPM',
  },
  {
    id: 'rhythmic-jazz',
    category: 'rhythmic',
    title: 'Cafe Jazz Fırça Davul',
    subtitle: 'Caz dokunuşlu dokuzlu akorlar & swing ritmi',
    badge: '84 BPM',
  },
];

export const NATURAL_TRACKS = LOFI_TRACKS.filter((t) => t.category === 'natural');
export const RHYTHMIC_TRACKS = LOFI_TRACKS.filter((t) => t.category === 'rhythmic');

type RhythmicTrackId =
  | 'rainy-chords'
  | 'library-piano'
  | 'rhythmic-synth'
  | 'rhythmic-acoustic'
  | 'rhythmic-jazz';

// Jazz / Lo-Fi / Focus voicings (Hz)
const CHORD_PROGRESSIONS: Record<RhythmicTrackId, number[][]> = {
  // Fmaj7 -> Em7 -> Dm9 -> Cmaj9
  'rainy-chords': [
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
    [146.83, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63],
  ],
  // Am9 -> Fmaj7 -> Cmaj7 -> G6
  'library-piano': [
    [220.0, 261.63, 329.63, 493.88],
    [174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ],
  // Dmaj9 -> Bm7 -> Gmaj7 -> A6
  'rhythmic-synth': [
    [146.83, 220.0, 277.18, 329.63],
    [123.47, 185.0, 246.94, 293.66],
    [196.0, 246.94, 293.66, 369.99],
    [110.0, 164.81, 220.0, 277.18],
  ],
  // Em9 -> Cmaj7 -> Gmaj7 -> D6
  'rhythmic-acoustic': [
    [164.81, 196.0, 246.94, 369.99],
    [130.81, 196.0, 246.94, 329.63],
    [196.0, 246.94, 293.66, 369.99],
    [146.83, 220.0, 293.66, 369.99],
  ],
  // Dm9 -> G13 -> Cmaj9 -> A7alt
  'rhythmic-jazz': [
    [146.83, 174.61, 220.0, 329.63],
    [196.0, 246.94, 293.66, 329.63],
    [130.81, 164.81, 246.94, 293.66],
    [110.0, 174.61, 261.63, 329.63],
  ],
};

const TRACK_STEP_MS: Record<LofiTrackId, number> = {
  'natural-rain': 650,
  'natural-forest': 900,
  'natural-ocean': 1000,
  'natural-fireplace': 420,
  'natural-stream': 520,
  'rainy-chords': 428, // ~70 BPM eighth
  'library-piano': 405, // ~74 BPM eighth
  'rhythmic-synth': 366, // ~82 BPM eighth
  'rhythmic-acoustic': 385, // ~78 BPM eighth
  'rhythmic-jazz': 357, // ~84 BPM eighth
};

class LofiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private schedulerId: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;
  private track: LofiTrackId = 'rainy-chords';
  private volume = 0.45;
  private stepIndex = 0;

  private ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const masterFilter = this.ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 2100;
      masterFilter.Q.value = 0.6;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1150;

      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(this.masterGain);

      masterFilter.connect(this.masterGain);
      masterFilter.connect(delay);
      this.masterGain.connect(this.ctx.destination);

      (this.masterGain as unknown as { __inputFilter?: BiquadFilterNode }).__inputFilter = masterFilter;
    }
    return this.ctx;
  }

  private getInputNode(): AudioNode | null {
    if (!this.masterGain) return null;
    return (
      (this.masterGain as unknown as { __inputFilter?: BiquadFilterNode }).__inputFilter ||
      this.masterGain
    );
  }

  private startAmbience() {
    if (!this.ctx || !this.masterGain) return;
    this.stopAmbience();

    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      let sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;

      if (this.track === 'natural-fireplace') {
        if (Math.random() < 0.0009) {
          sample += (Math.random() * 2 - 1) * 0.25;
        }
      } else if (this.track === 'rainy-chords' || this.track === 'library-piano') {
        if (Math.random() < 0.00035) {
          sample += (Math.random() * 2 - 1) * 0.14;
        }
      }
      data[i] = Math.max(-0.9, Math.min(0.9, sample));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (this.track === 'natural-rain') {
      filter.type = 'lowpass';
      filter.frequency.value = 1650;
      gain.gain.value = 0.44;
    } else if (this.track === 'natural-forest') {
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.7;
      gain.gain.value = 0.24;
    } else if (this.track === 'natural-ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      gain.gain.value = 0.28;

      // Slow ocean swell LFO (~0.13 Hz -> ~7.7s wave cycle)
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const lfoFilterGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 0.18;
      lfoFilterGain.gain.value = 460;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.connect(lfoFilterGain);
      lfoFilterGain.connect(filter.frequency);
      lfo.start();
      this.lfoOsc = lfo;
      this.lfoGain = lfoGain;
    } else if (this.track === 'natural-fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 380;
      gain.gain.value = 0.34;
    } else if (this.track === 'natural-stream') {
      filter.type = 'bandpass';
      filter.frequency.value = 980;
      filter.Q.value = 0.65;
      gain.gain.value = 0.36;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 920;
      gain.gain.value = this.track === 'rainy-chords' ? 0.12 : 0.055;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.noiseSource = src;
    this.noiseGain = gain;
  }

  private stopAmbience() {
    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {
        // ignore
      }
      this.lfoOsc = null;
    }
    if (this.lfoGain) {
      try {
        this.lfoGain.disconnect();
      } catch {
        // ignore
      }
      this.lfoGain = null;
    }
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // ignore
      }
      this.noiseSource = null;
    }
    if (this.noiseGain) {
      try {
        this.noiseGain.disconnect();
      } catch {
        // ignore
      }
      this.noiseGain = null;
    }
  }

  private playToneNote(
    freq: number,
    startTime: number,
    duration: number,
    amp = 0.08,
    type: OscillatorType = 'triangle',
    bypassDelay = false
  ) {
    if (!this.ctx || !this.masterGain) return;
    const target = bypassDelay ? this.masterGain : this.getInputNode();
    if (!target) return;

    const osc = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    const detuneCents = (Math.random() - 0.5) * 9;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime(detuneCents, startTime);

    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(freq, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(amp, startTime + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(amp * 0.42, startTime + duration * 0.45);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(noteGain);
    oscSub.connect(noteGain);
    noteGain.connect(target);

    osc.start(startTime);
    oscSub.start(startTime);
    osc.stop(startTime + duration + 0.05);
    oscSub.stop(startTime + duration + 0.05);
  }

  private playSoftKick(startTime: number, punch = 0.24) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, startTime);
    osc.frequency.exponentialRampToValueAtTime(44, startTime + 0.14);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(punch, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.26);
  }

  private playSoftBrushHat(startTime: number, accent = false, brightness = 4200) {
    if (!this.ctx || !this.masterGain) return;
    const length = Math.floor(this.ctx.sampleRate * (accent ? 0.08 : 0.055));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.34));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = accent ? 2200 : brightness;
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.value = accent ? 0.08 : 0.036;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
  }

  private triggerNaturalEvent() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + 0.03;

    if (this.track === 'natural-rain') {
      // Gentle raindrop pings
      if (Math.random() < 0.75) {
        const freq = 950 + Math.random() * 1400;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.07);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.025 + Math.random() * 0.02, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.09);
      }
    } else if (this.track === 'natural-forest') {
      // Soft two-note bird warbles
      if (Math.random() < 0.68) {
        const base = 1750 + Math.random() * 900;
        const count = Math.random() < 0.5 ? 2 : 3;
        for (let k = 0; k < count; k++) {
          const t = now + k * 0.14;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, t);
          osc.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.2), t + 0.055);
          osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.1);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.03, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(t);
          osc.stop(t + 0.12);
        }
      }
    } else if (this.track === 'natural-fireplace') {
      // Cozy crackle bursts
      if (Math.random() < 0.85) {
        const bursts = 1 + Math.floor(Math.random() * 2);
        for (let b = 0; b < bursts; b++) {
          const t = now + Math.random() * 0.24;
          const len = Math.floor(this.ctx.sampleRate * 0.022);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1600 + Math.random() * 1900;
          bp.Q.value = 2.0;
          const g = this.ctx.createGain();
          g.gain.value = 0.08 + Math.random() * 0.07;
          src.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          src.start(t);
        }
      }
    } else if (this.track === 'natural-stream') {
      // Gentle bubbling brook tones
      if (Math.random() < 0.8) {
        const freq = 420 + Math.random() * 580;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.08);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.026, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.11);
      }
    }
  }

  private triggerStep() {
    if (!this.ctx || !this.isPlaying) return;

    if (this.track.startsWith('natural-')) {
      this.triggerNaturalEvent();
      this.stepIndex += 1;
      return;
    }

    const rhythmicTrack = this.track as RhythmicTrackId;
    const now = this.ctx.currentTime + 0.04;
    const step = this.stepIndex % 16;
    const chordIdx = Math.floor(this.stepIndex / 8) % 4;
    const progression = CHORD_PROGRESSIONS[rhythmicTrack];
    const chord = progression[chordIdx];

    if (rhythmicTrack === 'rainy-chords') {
      if (step % 8 === 0) {
        chord.forEach((freq, idx) => {
          this.playToneNote(freq, now + idx * 0.035, 3.1, 0.055, 'triangle');
        });
        this.playToneNote(chord[0] * 0.5, now, 2.8, 0.08, 'sine');
      }
      if (step === 3 || step === 11 || step === 14) {
        const melodyFreq = chord[(step + chordIdx) % chord.length] * 2;
        this.playToneNote(melodyFreq, now, 0.85, 0.032, 'sine');
      }
      if (step === 0 || step === 5 || step === 8 || step === 10) {
        this.playSoftKick(now, 0.24);
      }
      if (step === 4 || step === 12) {
        this.playSoftBrushHat(now, true);
      } else if (step % 2 === 0) {
        this.playSoftBrushHat(now, false);
      }
    } else if (rhythmicTrack === 'library-piano') {
      if (step % 8 === 0) {
        chord.forEach((freq, idx) => {
          this.playToneNote(freq, now + idx * 0.06, 3.2, 0.048, 'sine');
        });
        this.playToneNote(chord[0] * 0.5, now, 3.0, 0.068, 'sine');
      }
      if (step % 2 === 1) {
        const arpNote = chord[(step + chordIdx) % chord.length] * (step % 4 === 3 ? 2 : 1);
        this.playToneNote(arpNote, now, 0.95, 0.035, 'sine');
      }
      if (step === 0 || step === 8) {
        this.playSoftKick(now, 0.16);
      }
      if (step === 4 || step === 12) {
        this.playSoftBrushHat(now, true, 3200);
      } else if (step % 4 === 2) {
        this.playSoftBrushHat(now, false, 3600);
      }
    } else if (rhythmicTrack === 'rhythmic-synth') {
      if (step % 8 === 0) {
        chord.forEach((freq, idx) => {
          this.playToneNote(freq, now + idx * 0.02, 2.6, 0.04, 'sawtooth');
        });
      }
      // Pulsing synth bass on even steps
      if (step % 2 === 0) {
        this.playToneNote(chord[0] * 0.5, now, 0.34, 0.075, 'triangle', true);
      }
      if (step % 4 === 1 || step === 14) {
        const arp = chord[(step + chordIdx) % chord.length] * 2;
        this.playToneNote(arp, now, 0.45, 0.032, 'triangle');
      }
      if (step % 4 === 0) {
        this.playSoftKick(now, 0.25);
      }
      if (step % 4 === 2) {
        this.playSoftBrushHat(now, false, 5200);
      }
    } else if (rhythmicTrack === 'rhythmic-acoustic') {
      // Plucked strum at bar start + syncopation
      if (step % 8 === 0 || step === 6 || step === 14) {
        const amp = step % 8 === 0 ? 0.05 : 0.032;
        chord.forEach((freq, idx) => {
          this.playToneNote(freq, now + idx * 0.028, 1.35, amp, 'triangle');
        });
      }
      // Walking bass groove
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        const bassNote = step % 8 === 0 ? chord[0] * 0.5 : chord[1] * 0.5;
        this.playToneNote(bassNote, now, 0.9, 0.08, 'sine');
      }
      if (step === 0 || step === 6 || step === 8) {
        this.playSoftKick(now, 0.22);
      }
      if (step === 4 || step === 12) {
        this.playSoftBrushHat(now, true);
      } else if (step % 2 === 0) {
        this.playSoftBrushHat(now, false);
      }
    } else if (rhythmicTrack === 'rhythmic-jazz') {
      const swingOffset = step % 2 === 1 ? 0.055 : 0;
      if (step === 0 || step === 6 || step === 10) {
        chord.forEach((freq, idx) => {
          this.playToneNote(freq, now + swingOffset + idx * 0.025, 1.6, 0.044, 'triangle');
        });
      }
      // Upright walking bass on beats
      if (step % 2 === 0) {
        const bassFreq = chord[(step / 2) % chord.length] * 0.5;
        this.playToneNote(bassFreq, now, 0.6, 0.075, 'sine', true);
      }
      // Ride cymbal swing pattern
      this.playSoftBrushHat(now + swingOffset, step % 4 === 2, 5400);
      if (step === 0 || step === 8) {
        this.playSoftKick(now, 0.14);
      }
    }

    this.stepIndex += 1;
  }

  public async start(track?: LofiTrackId) {
    if (track) {
      this.track = track;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }

    this.isPlaying = true;
    this.stepIndex = 0;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.08);
    }
    this.startAmbience();

    if (this.schedulerId) {
      clearInterval(this.schedulerId);
    }

    const stepMs = TRACK_STEP_MS[this.track] || 428;
    this.triggerStep();
    this.schedulerId = setInterval(() => {
      this.triggerStep();
    }, stepMs);

    return true;
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopAmbience();
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      } catch {
        // ignore
      }
    }
  }

  public setTrack(nextTrack: LofiTrackId) {
    this.track = nextTrack;
    if (this.isPlaying) {
      this.start(nextTrack);
    }
  }

  public setVolume(nextVol: number) {
    const clamped = Math.max(0, Math.min(1, nextVol));
    this.volume = clamped;
    if (this.ctx && this.masterGain && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }
}

export const lofiAudioEngine = new LofiAudioEngine();
