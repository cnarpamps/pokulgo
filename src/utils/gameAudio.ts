// Web Audio API synthesized sound effects for 7. Sınıf Maarif Games

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function playGameSound(
  type: 'click' | 'correct' | 'wrong' | 'win' | 'hint',
  muted: boolean
): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    wave: OscillatorType = 'sine',
    gainPeak = 0.08
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (type === 'click') {
    playTone(540, 0, 0.06, 'triangle', 0.05);
  } else if (type === 'hint') {
    playTone(660, 0, 0.09, 'sine', 0.06);
    playTone(880, 0.06, 0.11, 'sine', 0.05);
  } else if (type === 'correct') {
    playTone(523.25, 0, 0.1, 'triangle', 0.08);
    playTone(659.25, 0.07, 0.14, 'triangle', 0.08);
  } else if (type === 'wrong') {
    playTone(240, 0, 0.12, 'sawtooth', 0.05);
    playTone(185, 0.09, 0.16, 'sawtooth', 0.05);
  } else if (type === 'win') {
    playTone(523.25, 0, 0.11, 'triangle', 0.09);
    playTone(659.25, 0.09, 0.11, 'triangle', 0.09);
    playTone(783.99, 0.18, 0.13, 'triangle', 0.09);
    playTone(1046.5, 0.28, 0.28, 'triangle', 0.1);
  }
}
