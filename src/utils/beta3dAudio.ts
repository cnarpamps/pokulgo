// Procedural Web Audio API sound effects for Beta 3D Games (zero external audio files)

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      sharedCtx = new AudioCtor();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => undefined);
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playBeta3DTone(
  kind: 'click' | 'correct' | 'wrong' | 'victory',
  muted = false
): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const scheduleNote = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', peak = 0.09) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  if (kind === 'click') {
    scheduleNote(520, now, 0.07, 'triangle', 0.06);
    return;
  }
  if (kind === 'correct') {
    scheduleNote(523.25, now, 0.14, 'triangle', 0.09);
    scheduleNote(659.25, now + 0.07, 0.16, 'triangle', 0.09);
    scheduleNote(783.99, now + 0.14, 0.22, 'sine', 0.1);
    return;
  }
  if (kind === 'wrong') {
    scheduleNote(240, now, 0.18, 'sawtooth', 0.05);
    scheduleNote(185, now + 0.11, 0.22, 'triangle', 0.06);
    return;
  }
  if (kind === 'victory') {
    scheduleNote(523.25, now, 0.14, 'triangle', 0.09);
    scheduleNote(659.25, now + 0.09, 0.14, 'triangle', 0.09);
    scheduleNote(783.99, now + 0.18, 0.16, 'triangle', 0.1);
    scheduleNote(1046.5, now + 0.28, 0.34, 'sine', 0.11);
  }
}
