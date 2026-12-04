import { esc, ico } from './icons';

/* ============== 1. Disappearing Messages (Per-Chat Timer) ============== */
const DISAPPEAR_PREFIX = 'cy-disappear-v1:';

export interface DisappearOption {
  seconds: number;
  label: string;
  shortLabel: string;
}

export const DISAPPEAR_OPTIONS: DisappearOption[] = [
  { seconds: 0, label: 'Off', shortLabel: 'Off' },
  { seconds: 60, label: '1 minute', shortLabel: '1m' },
  { seconds: 300, label: '5 minutes', shortLabel: '5m' },
  { seconds: 3600, label: '1 hour', shortLabel: '1h' },
  { seconds: 86400, label: '24 hours', shortLabel: '24h' },
  { seconds: 604800, label: '7 days', shortLabel: '7d' },
];

export function loadDisappearMap(ownerKey: string): Record<string, number> {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${DISAPPEAR_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function getDisappearSeconds(ownerKey: string, peerId: string): number {
  if (!ownerKey || !peerId) return 0;
  const map = loadDisappearMap(ownerKey);
  const val = Number(map[peerId.toLowerCase().trim()] || 0);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function setDisappearSeconds(ownerKey: string, peerId: string, seconds: number): void {
  if (!ownerKey || !peerId) return;
  const map = loadDisappearMap(ownerKey);
  const key = peerId.toLowerCase().trim();
  if (seconds > 0) {
    map[key] = seconds;
  } else {
    delete map[key];
  }
  try {
    localStorage.setItem(`${DISAPPEAR_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function formatDisappearShort(seconds: number): string {
  const found = DISAPPEAR_OPTIONS.find((o) => o.seconds === seconds);
  return found ? found.shortLabel : seconds > 0 ? `${Math.round(seconds / 60)}m` : 'Off';
}

export function formatTimeRemaining(expiresAtIso: string): string {
  const ms = Date.parse(expiresAtIso) - Date.now();
  if (Number.isNaN(ms) || ms <= 0) return 'Expired';
  const sec = Math.ceil(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.ceil(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.ceil(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.ceil(hr / 24)}d`;
}

/* ============== 2. View-Once Media Tracking ============== */
const VIEW_ONCE_PREFIX = 'cy-viewed-once-v1:';

export function loadViewedOnceIds(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${VIEW_ONCE_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markViewedOnce(ownerKey: string, msgId: string): void {
  if (!ownerKey || !msgId) return;
  const set = loadViewedOnceIds(ownerKey);
  set.add(msgId);
  try {
    localStorage.setItem(
      `${VIEW_ONCE_PREFIX}${ownerKey.toLowerCase().trim()}`,
      JSON.stringify(Array.from(set).slice(-1000))
    );
  } catch {
    // Ignore
  }
}

/* ============== 3. App-Launch Lock & Auto-Lock Preferences ============== */
const APP_LAUNCH_LOCK_KEY = 'cy-app-launch-lock';
const AUTO_LOCK_MIN_KEY = 'cy-auto-lock-minutes';
const APP_LOCK_DELAY_KEY = 'cy-app-lock-delay-v1';

// WhatsApp-style App Lock timing: 0 = Immediately, 1 = After 1 min, 5 = After 5 min, 15 = After 15 min, 30 = After 30 min
export const APP_LOCK_DELAY_OPTIONS = [
  { minutes: 0, label: 'Immediately' },
  { minutes: 1, label: 'After 1 minute' },
  { minutes: 5, label: 'After 5 minutes' },
  { minutes: 15, label: 'After 15 minutes' },
  { minutes: 30, label: 'After 30 minutes' },
] as const;

export function isAppLaunchLockEnabled(): boolean {
  try {
    return localStorage.getItem(APP_LAUNCH_LOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAppLaunchLockEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(APP_LAUNCH_LOCK_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore
  }
}

export function getAppLockDelayMinutes(): number {
  try {
    const raw = localStorage.getItem(APP_LOCK_DELAY_KEY);
    if (raw === null) return 0;
    const val = Number(raw);
    return [0, 1, 5, 15, 30].includes(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function setAppLockDelayMinutes(mins: number): void {
  try {
    localStorage.setItem(APP_LOCK_DELAY_KEY, String(mins));
    if (mins > 0) localStorage.setItem(AUTO_LOCK_MIN_KEY, String(mins));
  } catch {
    // Ignore
  }
}

export function formatAppLockDelayLabel(mins: number): string {
  const found = APP_LOCK_DELAY_OPTIONS.find((o) => o.minutes === mins);
  return found ? found.label : mins === 0 ? 'Immediately' : `After ${mins} min`;
}

export function getAutoLockMinutes(): number {
  try {
    const val = Number(localStorage.getItem(AUTO_LOCK_MIN_KEY) || '0');
    return [0, 1, 5, 15, 30].includes(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function setAutoLockMinutes(mins: number): void {
  try {
    localStorage.setItem(AUTO_LOCK_MIN_KEY, String(mins));
  } catch {
    // Ignore
  }
}

/* ============== 4. Encrypted Voice Note Recorder ============== */
export interface VoiceRecordingResult {
  file: File;
  durationSec: number;
}

export interface ActiveVoiceRecorder {
  stopAndSave: () => Promise<VoiceRecordingResult | null>;
  cancel: () => void;
  isRecording: () => boolean;
}

export async function startVoiceNoteRecording(
  onTick: (elapsedSec: number) => void
): Promise<ActiveVoiceRecorder> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Microphone access is unavailable on this device.');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Voice recording is not supported on this WebView.');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (firstErr) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      const name = firstErr instanceof Error ? firstErr.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error(
          'Microphone permission was declined. Please allow Microphone access for CY-CHATS in Android App Settings and try again.'
        );
      }
      throw new Error('Could not access microphone. Please grant Microphone permission and retry.');
    }
  }

  const preferredTypes = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/aac',
    'audio/ogg;codecs=opus',
  ];
  const chosenMime =
    typeof MediaRecorder.isTypeSupported === 'function'
      ? preferredTypes.find((t) => {
          try {
            return MediaRecorder.isTypeSupported(t);
          } catch {
            return false;
          }
        }) || ''
      : '';

  let recorder: MediaRecorder;
  try {
    recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks: BlobPart[] = [];
  const startedAt = Date.now();
  let recording = true;
  let cancelled = false;

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  onTick(0);
  const timerId = window.setInterval(() => {
    if (!recording) return;
    const sec = Math.floor((Date.now() - startedAt) / 1000);
    onTick(sec);
    if (sec >= 120) {
      try {
        recorder.stop();
      } catch {
        // Ignore
      }
    }
  }, 250);

  const cleanup = () => {
    recording = false;
    window.clearInterval(timerId);
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // Ignore
      }
    });
  };

  try {
    recorder.start(250);
  } catch {
    recorder.start();
  }

  return {
    isRecording: () => recording,
    cancel: () => {
      cancelled = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore
        }
      }
      cleanup();
    },
    stopAndSave: () =>
      new Promise<VoiceRecordingResult | null>((resolve) => {
        if (!recording && recorder.state === 'inactive') {
          resolve(null);
          return;
        }
        const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        recorder.onstop = () => {
          cleanup();
          if (cancelled || chunks.length === 0) {
            resolve(null);
            return;
          }
          const mime = recorder.mimeType || chosenMime || 'audio/webm';
          const ext = mime.includes('mp4') || mime.includes('aac') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
          const blob = new Blob(chunks, { type: mime });
          if (blob.size < 64) {
            resolve(null);
            return;
          }
          const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: mime });
          resolve({ file, durationSec: elapsed });
        };
        try {
          recorder.stop();
        } catch {
          cleanup();
          resolve(null);
        }
      }),
  };
}

export function formatDurationMMSS(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

/* ============== 5. Live Camera QR Safety-Number Scanner ============== */
interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export function openQrSafetyScannerModal(options: {
  peerName: string;
  expectedSafetyNumber: string;
  openModal: (html: string) => void;
  closeModal: () => void;
  onVerifiedMatch: () => void;
}): void {
  const { peerName, expectedSafetyNumber, openModal, closeModal, onVerifiedMatch } = options;
  const expectedDigits = expectedSafetyNumber.replace(/\D+/g, '');

  let stream: MediaStream | null = null;
  let scanTimerId: number | undefined;
  let closed = false;

  const stopCamera = () => {
    closed = true;
    if (scanTimerId !== undefined) {
      window.clearInterval(scanTimerId);
      scanTimerId = undefined;
    }
    if (stream) {
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      stream = null;
    }
  };

  openModal(`
    <div id="modalTitle" class="sheet-title">${ico('qr')}<span>Scan ${esc(peerName)}'s QR</span></div>
    <p class="tiny muted" style="margin:-4px 0 10px">Point your camera at ${esc(peerName)}'s CY-CHATS safety-number QR code to verify and pin automatically.</p>
    <div class="wa-qr-scan-stage">
      <video id="waQrVideo" class="wa-qr-video" autoplay playsinline muted></video>
      <div class="wa-qr-reticle" aria-hidden="true"></div>
    </div>
    <div id="waQrStatus" class="tiny muted" style="text-align:center;margin:10px 0">Starting camera…</div>
    <div class="wa-sheet-actions" style="margin-top:8px">
      <button type="button" class="btn btn-ghost btn-block" id="waQrCloseBtn">Cancel</button>
    </div>
  `);

  const statusEl = document.getElementById('waQrStatus');
  const videoEl = document.getElementById('waQrVideo') as HTMLVideoElement | null;

  const finishClose = () => {
    stopCamera();
    closeModal();
  };

  document.getElementById('waQrCloseBtn')?.addEventListener('click', finishClose);
  // Stop camera if user clicks backdrop outside modal
  const bd = document.getElementById('backdrop');
  const onBackdropClick = (ev: MouseEvent) => {
    if (ev.target === bd) {
      stopCamera();
      bd?.removeEventListener('click', onBackdropClick);
    }
  };
  bd?.addEventListener('click', onBackdropClick);

  const checkRawPayload = (raw: string): boolean => {
    const digits = raw.replace(/\D+/g, '');
    if (digits.length < 30) return false;
    if (digits === expectedDigits) {
      stopCamera();
      closeModal();
      onVerifiedMatch();
      return true;
    }
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:var(--danger-text);font-weight:600">QR mismatch — this code does not match ${esc(peerName)}'s safety number!</span>`;
    }
    return false;
  };

  void (async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (statusEl) statusEl.textContent = 'Camera unavailable on this device.';
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (closed) {
        stopCamera();
        return;
      }
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play().catch(() => {});
      }

      const DetectorCtor = (
        window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike }
      ).BarcodeDetector;

      if (!DetectorCtor) {
        if (statusEl) {
          statusEl.textContent =
            'Live QR scanning is not supported on this Android WebView — compare the 60 digits manually.';
        }
        return;
      }

      const detector = new DetectorCtor({ formats: ['qr_code'] });
      if (statusEl) statusEl.textContent = 'Align QR code inside the green square…';

      scanTimerId = window.setInterval(async () => {
        if (closed || !videoEl || videoEl.readyState < 2) return;
        try {
          const hits = await detector.detect(videoEl);
          for (const h of hits) {
            if (h.rawValue && checkRawPayload(h.rawValue)) return;
          }
        } catch {
          // Frame not ready
        }
      }, 320);
    } catch {
      if (statusEl) {
        statusEl.textContent = 'Camera permission denied — allow camera access to scan QR codes.';
      }
    }
  })();
}
