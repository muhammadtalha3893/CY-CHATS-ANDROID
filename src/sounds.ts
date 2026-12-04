import { hapticFeedback } from './android';

interface NativeCyAndroidBridge {
  notifyMessage?: (senderHandle: string, playSound: boolean) => void;
  playMessageTone?: () => void;
  startIncomingCallAlert?: (callerName: string, kind: string, playSound: boolean) => void;
  stopIncomingCallAlert?: () => void;
}

function getNativeBridge(): NativeCyAndroidBridge | null {
  try {
    const b = (window as unknown as { CyAndroid?: NativeCyAndroidBridge }).CyAndroid;
    return b && typeof b === 'object' ? b : null;
  } catch {
    return null;
  }
}

const SOUND_PREF_KEY = 'cy-sounds-enabled';

let audioCtx: AudioContext | null = null;
let ringIntervalId: number | undefined;
let vibrateIntervalId: number | undefined;
let activeRingMode: 'none' | 'incoming' | 'outgoing' = 'none';

export function isSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
  if (!enabled) {
    stopCallRinging();
  }
}

function getAudioContext(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function installAudioUnlock(): void {
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };
  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('touchstart', unlock, { passive: true });
  document.addEventListener('keydown', unlock, { passive: true });
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    startOffset: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
  }
): void {
  const now = ctx.currentTime + opts.startOffset;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq && opts.endFreq !== opts.freq) {
    osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + opts.duration);
  }

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.001, opts.gain), now + 0.014);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

/** Subtle crisp WhatsApp-style pop when sending an encrypted message */
export function playMessageSentSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, {
    freq: 520,
    endFreq: 860,
    startOffset: 0,
    duration: 0.085,
    gain: 0.14,
    type: 'sine',
  });
}

/** Clean two-note chime + native Android heads-up alert when receiving a new encrypted message */
export function playMessageReceivedSound(senderHandle?: string): void {
  hapticFeedback('success');
  const enabled = isSoundEnabled();
  const native = getNativeBridge();
  if (native) {
    try {
      if (senderHandle && native.notifyMessage) {
        native.notifyMessage(senderHandle, enabled);
        return;
      }
      if (enabled && native.playMessageTone) {
        native.playMessageTone();
        return;
      }
    } catch {
      // Fallback to Web Audio below
    }
  }
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, {
    freq: 659.25, // E5
    startOffset: 0,
    duration: 0.13,
    gain: 0.17,
    type: 'triangle',
  });
  scheduleTone(ctx, {
    freq: 880, // A5
    startOffset: 0.11,
    duration: 0.22,
    gain: 0.19,
    type: 'sine',
  });
}

function playOutgoingBurst(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Classic dual-tone ringback (440 Hz + 480 Hz) for 1.1s
  scheduleTone(ctx, { freq: 440, startOffset: 0, duration: 1.05, gain: 0.09, type: 'sine' });
  scheduleTone(ctx, { freq: 480, startOffset: 0, duration: 1.05, gain: 0.09, type: 'sine' });
}

function playIncomingBurst(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Pleasant modern Android-style marimba/chime ringtone motif
  const notes = [
    { f: 587.33, t: 0.0, d: 0.17 }, // D5
    { f: 739.99, t: 0.14, d: 0.17 }, // F#5
    { f: 880.0, t: 0.28, d: 0.22 }, // A5
    { f: 1174.66, t: 0.46, d: 0.34 }, // D6
    { f: 880.0, t: 0.86, d: 0.18 }, // A5
    { f: 1174.66, t: 1.04, d: 0.38 }, // D6
  ];
  for (const n of notes) {
    scheduleTone(ctx, {
      freq: n.f,
      startOffset: n.t,
      duration: n.d,
      gain: 0.18,
      type: 'triangle',
    });
  }
}

export function startOutgoingRingback(): void {
  stopCallRinging();
  activeRingMode = 'outgoing';
  playOutgoingBurst();
  ringIntervalId = window.setInterval(() => {
    if (activeRingMode !== 'outgoing') {
      stopCallRinging();
      return;
    }
    playOutgoingBurst();
  }, 3200);
}

export function startIncomingRingtone(callerName = 'Contact', kind: 'audio' | 'video' = 'audio'): void {
  stopCallRinging();
  activeRingMode = 'incoming';
  const enabled = isSoundEnabled();
  const native = getNativeBridge();
  if (native && native.startIncomingCallAlert) {
    try {
      native.startIncomingCallAlert(callerName, kind, enabled);
      return;
    } catch {
      // Fallback to Web Audio ringtone
    }
  }
  const triggerVibrate = () => {
    hapticFeedback('warning');
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([320, 180, 320]);
      }
    } catch {
      // Vibration unavailable
    }
  };
  playIncomingBurst();
  triggerVibrate();
  ringIntervalId = window.setInterval(() => {
    if (activeRingMode !== 'incoming') {
      stopCallRinging();
      return;
    }
    playIncomingBurst();
  }, 2400);
  vibrateIntervalId = window.setInterval(() => {
    if (activeRingMode !== 'incoming') {
      stopCallRinging();
      return;
    }
    triggerVibrate();
  }, 2400);
}

export function stopCallRinging(): void {
  activeRingMode = 'none';
  const native = getNativeBridge();
  if (native && native.stopIncomingCallAlert) {
    try {
      native.stopIncomingCallAlert();
    } catch {
      // Ignore
    }
  }
  if (ringIntervalId !== undefined) {
    window.clearInterval(ringIntervalId);
    ringIntervalId = undefined;
  }
  if (vibrateIntervalId !== undefined) {
    window.clearInterval(vibrateIntervalId);
    vibrateIntervalId = undefined;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore
  }
}
