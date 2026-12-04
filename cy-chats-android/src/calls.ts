import { apiRequest } from './api';
import {
  type CanonicalRsaPublicJwk,
  computeDtlsCallSas,
  decryptCallSignalEnvelope,
  encryptCallSignalEnvelope,
  encryptMessageEnvelope,
} from './crypto';
import { esc, ico, initialsFromIdentity } from './icons';
import { startIncomingRingtone, startOutgoingRingback, stopCallRinging } from './sounds';

export type CallMediaKind = 'audio' | 'video';
export type CallOutcome = 'completed' | 'missed' | 'declined';

interface IncomingSignalRecord {
  id: number;
  call_id: string;
  from_id: string;
  from_name: string;
  from_username: string;
  signal_type: 'offer' | 'answer' | 'ice' | 'hangup';
  iv: string;
  wrapped_key: string;
  ciphertext: string;
  tag: string;
}

interface CallManagerDeps {
  getOwnAuth: () => {
    authenticated: boolean;
    mfaVerified: boolean;
    userId: string;
    publicJwk: CanonicalRsaPublicJwk | null;
    privateKey: CryptoKey | null;
  };
  lookupContactKey: (peerUserId: string) => Promise<{
    displayName: string;
    publicJwk: CanonicalRsaPublicJwk;
  }>;
  isPeerBlocked?: (peerUserId: string) => boolean;
  onCallHistoryEvent: () => void;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

const DEFAULT_STUN: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

function extractSdpDtlsFingerprint(sdp?: string | null): string | null {
  if (!sdp) return null;
  const match = sdp.match(/^a=fingerprint:([^\r\n]+)/m);
  return match ? match[1].trim().toUpperCase() : null;
}

export function createE2eeCallController(deps: CallManagerDeps) {
  let lastSignalId = 0;
  let sseSource: EventSource | null = null;
  let activeCallId: string | null = null;
  let callState: 'idle' | 'outgoing' | 'incoming' | 'active' | 'ended' = 'idle';
  let peerUserId: string | null = null;
  let peerDisplayName = '';
  let peerPublicJwk: CanonicalRsaPublicJwk | null = null;
  let callKind: CallMediaKind = 'audio';
  let isCallerRole = false;
  let pc: RTCPeerConnection | null = null;
  let localStream: MediaStream | null = null;
  let screenStream: MediaStream | null = null;
  let remoteStream: MediaStream | null = null;
  let localDtlsFingerprint: string | null = null;
  let remoteDtlsFingerprint: string | null = null;
  let dtlsSasDigits = '';
  let dtlsSasVerified = false;
  let micMuted = false;
  let camOff = false;
  let noiseCancellationOn = true;
  let voiceFilterMode: 'normal' | 'deep' | 'radio' | 'crisp' = 'normal';
  let callQualityText = 'HD';
  let callQualityClass: 'good' | 'fair' | 'poor' = 'good';
  let qualityPollTimerId: number | undefined;
  let ncAudioCtx: AudioContext | null = null;
  let ncProcessedStream: MediaStream | null = null;
  let rawAudioTrack: MediaStreamTrack | null = null;
  let isScreenSharing = false;
  let nativeScreenCanvas: HTMLCanvasElement | null = null;
  let nativeScreenActive = false;
  let remoteIsShowingVideo = false;
  let screenShareNote = '';
  let callTimerId: number | undefined;
  let ringTimeoutId: number | undefined;
  let endedDismissTimerId: number | undefined;
  let callConnectedAt = 0;
  let precomputedByeBody: string | null = null;
  let pendingIceQueue: RTCIceCandidateInit[] = [];
  let incomingPendingOffer: {
    callId: string;
    fromId: string;
    fromName: string;
    fromUsername: string;
    sdp: RTCSessionDescriptionInit;
    kind: CallMediaKind;
  } | null = null;

  const overlay = document.getElementById('callOverlay');

  function formatDuration(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function clearTimersAndMedia(): void {
    if (callTimerId !== undefined) {
      window.clearInterval(callTimerId);
      callTimerId = undefined;
    }
    if (qualityPollTimerId !== undefined) {
      window.clearInterval(qualityPollTimerId);
      qualityPollTimerId = undefined;
    }
    voiceFilterMode = 'normal';
    callQualityText = 'HD';
    callQualityClass = 'good';
    if (ringTimeoutId !== undefined) {
      window.clearTimeout(ringTimeoutId);
      ringTimeoutId = undefined;
    }
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    if (nativeScreenActive) {
      nativeScreenActive = false;
      try {
        (window as any).CyAndroid?.stopScreenShare?.();
      } catch {
        // Ignore
      }
      (window as any).__cyOnNativeScreenFrame = undefined;
      (window as any).__cyOnNativeScreenShareState = undefined;
      nativeScreenCanvas = null;
    }
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      screenStream = null;
    }
    if (ncProcessedStream) {
      ncProcessedStream.getTracks().forEach((t) => t.stop());
      ncProcessedStream = null;
    }
    if (ncAudioCtx) {
      try {
        void ncAudioCtx.close();
      } catch {
        // Ignore
      }
      ncAudioCtx = null;
    }
    rawAudioTrack = null;
    if (pc) {
      try {
        pc.close();
      } catch {
        // Ignore
      }
      pc = null;
    }
    remoteStream = null;
    precomputedByeBody = null;
    pendingIceQueue = [];
    localDtlsFingerprint = null;
    remoteDtlsFingerprint = null;
    dtlsSasDigits = '';
    dtlsSasVerified = false;
    micMuted = false;
    camOff = false;
    isScreenSharing = false;
    remoteIsShowingVideo = false;
    screenShareNote = '';
    callConnectedAt = 0;
  }

  function fullReset(): void {
    stopCallRinging();
    clearTimersAndMedia();
    if (endedDismissTimerId !== undefined) {
      window.clearTimeout(endedDismissTimerId);
      endedDismissTimerId = undefined;
    }
    activeCallId = null;
    callState = 'idle';
    peerUserId = null;
    peerPublicJwk = null;
    incomingPendingOffer = null;
    if (overlay) {
      overlay.classList.remove('open');
      overlay.innerHTML = '';
    }
  }

  // Auto-hangup on tab close (beforeunload / pagehide) using pre-encrypted bye signal + keepalive fetch
  const onUnloadBye = () => {
    if (precomputedByeBody && (callState === 'outgoing' || callState === 'incoming' || callState === 'active')) {
      try {
        void fetch('/api/calls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: precomputedByeBody,
          keepalive: true,
          credentials: 'same-origin',
        });
      } catch {
        // Ignore unload network error
      }
    }
  };
  window.addEventListener('beforeunload', onUnloadBye);
  window.addEventListener('pagehide', onUnloadBye);

  async function preparePrecomputedBye(toId: string, callId: string, recipJwk: CanonicalRsaPublicJwk): Promise<void> {
    try {
      const env = await encryptCallSignalEnvelope(JSON.stringify({ reason: 'bye' }), recipJwk);
      precomputedByeBody = JSON.stringify({
        call_id: callId,
        to_user_id: toId,
        signal_type: 'hangup',
        ...env,
      });
    } catch {
      precomputedByeBody = null;
    }
  }

  async function sendEncryptedSignal(
    toId: string,
    callId: string,
    signalType: 'offer' | 'answer' | 'ice' | 'hangup',
    payloadObj: unknown,
    recipJwk: CanonicalRsaPublicJwk
  ): Promise<void> {
    const env = await encryptCallSignalEnvelope(JSON.stringify(payloadObj), recipJwk);
    await apiRequest('/calls', {
      method: 'POST',
      body: {
        call_id: callId,
        to_user_id: toId,
        signal_type: signalType,
        ...env,
      },
    });
  }

  // Persist encrypted call timeline event {type:"call", duration, outcome, kind} so both histories match
  async function persistEncryptedCallTimelineEvent(
    targetId: string,
    recipJwk: CanonicalRsaPublicJwk,
    durationSeconds: number,
    outcome: CallOutcome,
    kind: CallMediaKind
  ): Promise<void> {
    const own = deps.getOwnAuth();
    if (!own.publicJwk) return;
    try {
      const eventPlain = JSON.stringify({
        type: 'call',
        duration: Math.max(0, Math.round(durationSeconds)),
        outcome,
        kind,
      });
      const env = await encryptMessageEnvelope(eventPlain, targetId, recipJwk, own.publicJwk);
      await apiRequest('/messages', {
        method: 'POST',
        body: env,
      });
      deps.onCallHistoryEvent();
    } catch {
      // Non-fatal if call event persistence fails
    }
  }

  async function fetchShortLivedIceServers(): Promise<RTCIceServer[]> {
    try {
      const res = await apiRequest<{ ice_servers?: RTCIceServer[] }>('/calls?ice=1');
      if (Array.isArray(res?.ice_servers) && res.ice_servers.length > 0) {
        return res.ice_servers;
      }
    } catch {
      // Fallback to STUN
    }
    return DEFAULT_STUN;
  }

  function buildNoiseCancelledTrack(sourceAudioTrack: MediaStreamTrack): MediaStreamTrack {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return sourceAudioTrack;
      if (ncAudioCtx) {
        try {
          void ncAudioCtx.close();
        } catch {
          // Ignore
        }
      }
      const ctx = new AudioCtx();
      ncAudioCtx = ctx;
      const srcStream = new MediaStream([sourceAudioTrack]);
      const srcNode = ctx.createMediaStreamSource(srcStream);

      // Studio voice cleanup: remove low fan/AC/wind rumble (<95 Hz) & high hiss (>7.5 kHz) + level speech
      const highPass = ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 95;
      highPass.Q.value = 0.8;

      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 7500;
      lowPass.Q.value = 0.7;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -28;
      compressor.knee.value = 24;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;

      const dest = ctx.createMediaStreamDestination();
      let tail: AudioNode = srcNode;

      if (noiseCancellationOn) {
        tail.connect(highPass);
        highPass.connect(lowPass);
        lowPass.connect(compressor);
        tail = compressor;
      }

      if (voiceFilterMode === 'deep') {
        const bassBoost = ctx.createBiquadFilter();
        bassBoost.type = 'lowshelf';
        bassBoost.frequency.value = 260;
        bassBoost.gain.value = 14;
        const trebleCut = ctx.createBiquadFilter();
        trebleCut.type = 'lowpass';
        trebleCut.frequency.value = 1650;
        tail.connect(bassBoost);
        bassBoost.connect(trebleCut);
        tail = trebleCut;
      } else if (voiceFilterMode === 'radio') {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1250;
        bp.Q.value = 2.6;
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
          const x = (i * 2) / 256 - 1;
          curve[i] = Math.tanh(x * 3.5);
        }
        shaper.curve = curve;
        tail.connect(bp);
        bp.connect(shaper);
        tail = shaper;
      } else if (voiceFilterMode === 'crisp') {
        const hiShelf = ctx.createBiquadFilter();
        hiShelf.type = 'highshelf';
        hiShelf.frequency.value = 1400;
        hiShelf.gain.value = 11;
        const hp2 = ctx.createBiquadFilter();
        hp2.type = 'highpass';
        hp2.frequency.value = 380;
        tail.connect(hp2);
        hp2.connect(hiShelf);
        tail = hiShelf;
      }

      tail.connect(dest);

      ncProcessedStream = dest.stream;
      const cleanTrack = dest.stream.getAudioTracks()[0];
      if (cleanTrack) {
        cleanTrack.enabled = !micMuted;
        return cleanTrack;
      }
    } catch {
      // Fallback to raw hardware-suppressed track if AudioContext unavailable
    }
    return sourceAudioTrack;
  }

  async function applyNoiseCancellationLive(): Promise<void> {
    if (!rawAudioTrack) return;
    try {
      await rawAudioTrack.applyConstraints({
        echoCancellation: true,
        noiseSuppression: noiseCancellationOn,
        autoGainControl: noiseCancellationOn,
      });
    } catch {
      // Some WebViews ignore dynamic applyConstraints; Web Audio DSP below still applies!
    }
    const needsDsp = noiseCancellationOn || voiceFilterMode !== 'normal';
    const targetTrack = needsDsp ? buildNoiseCancelledTrack(rawAudioTrack) : rawAudioTrack;
    targetTrack.enabled = !micMuted;
    if (pc) {
      const audioSender = pc.getSenders().find((s) => s.track?.kind === 'video' ? false : s.track?.kind === 'audio');
      if (audioSender) {
        try {
          await audioSender.replaceTrack(targetTrack);
        } catch {
          // Ignore
        }
      }
    }
  }

  async function cycleVoiceFilter(): Promise<void> {
    const order: Array<'normal' | 'deep' | 'radio' | 'crisp'> = ['normal', 'deep', 'radio', 'crisp'];
    const idx = order.indexOf(voiceFilterMode);
    voiceFilterMode = order[(idx + 1) % order.length];
    await applyNoiseCancellationLive();
    const labelMap = { normal: 'Normal voice', deep: 'Deep privacy voice', radio: 'Cyber radio voice', crisp: 'High/crisp voice' };
    deps.onToast(`Voice filter: ${labelMap[voiceFilterMode]}`);
    renderCallModal();
  }

  async function toggleNoiseCancellation(): Promise<void> {
    noiseCancellationOn = !noiseCancellationOn;
    await applyNoiseCancellationLive();
    deps.onToast(noiseCancellationOn ? 'Noise cancellation ON — clearer voice' : 'Noise cancellation OFF');
    renderCallModal();
  }

  // Pre-flight device & permission check with graceful error messages
  async function preflightAcquireMedia(kind: CallMediaKind): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('WebRTC microphone/camera capture is not available in this browser.');
    }

    if (navigator.mediaDevices.enumerateDevices) {
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      if (devices.length > 0) {
        const hasMic = devices.some((d) => d.kind === 'audioinput');
        const hasCam = devices.some((d) => d.kind === 'videoinput');
        if (!hasMic && !hasCam) {
          throw new Error('No microphone or camera was detected on this device.');
        }
        if (kind === 'video' && !hasCam && hasMic) {
          throw new Error('No camera detected — start or answer as a voice call instead.');
        }
      }
    }

    let rawStream: MediaStream;
    try {
      rawStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: noiseCancellationOn,
          autoGainControl: noiseCancellationOn,
        },
        video: kind === 'video' ? { width: { ideal: 640 }, height: { ideal: 480 } } : false,
      });
    } catch (err: any) {
      // Retry with plain audio if advanced constraints fail on OEM device
      try {
        rawStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: kind === 'video' ? { width: { ideal: 640 }, height: { ideal: 480 } } : false,
        });
      } catch (err2: any) {
        const name = err2?.name || err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          throw new Error(
            `Microphone${kind === 'video' ? '/camera' : ''} permission was denied. Allow access in Android App Settings and try again.`
          );
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          throw new Error(`Required ${kind === 'video' ? 'camera or microphone' : 'microphone'} device was not found.`);
        }
        if (name === 'NotReadableError') {
          throw new Error('Your camera or microphone is currently in use by another application.');
        }
        throw new Error(err2?.message || err?.message || 'Unable to access microphone or camera.');
      }
    }

    const micTrack = rawStream.getAudioTracks()[0] || null;
    rawAudioTrack = micTrack;
    if (micTrack && noiseCancellationOn) {
      const cleanTrack = buildNoiseCancelledTrack(micTrack);
      const videoTracks = rawStream.getVideoTracks();
      return new MediaStream([cleanTrack, ...videoTracks]);
    }
    return rawStream;
  }

  async function refreshDtlsSasFromSession(): Promise<void> {
    const own = deps.getOwnAuth();
    if (!own.userId || !peerUserId || !pc) return;

    // Try WebRTC certificate stats first when DTLS is connected, fallback to negotiated SDP fingerprints
    if (pc.getStats) {
      try {
        const stats = await pc.getStats();
        let activePair: any = null;
        stats.forEach((report) => {
          if (report.type === 'candidate-pair' && (report.nominated || report.state === 'succeeded')) {
            activePair = report;
          }
        });
        if (activePair) {
          let transportReport: any = null;
          stats.forEach((r) => {
            if (r.type === 'transport' && r.selectedCandidatePairId === activePair.id) {
              transportReport = r;
            }
          });
          if (transportReport?.localCertificateId && transportReport?.remoteCertificateId) {
            const locCert = stats.get(transportReport.localCertificateId);
            const remCert = stats.get(transportReport.remoteCertificateId);
            if (locCert?.fingerprint && remCert?.fingerprint) {
              localDtlsFingerprint = `${String(locCert.fingerprintAlgorithm || 'sha-256').toUpperCase()} ${String(locCert.fingerprint).toUpperCase()}`;
              remoteDtlsFingerprint = `${String(remCert.fingerprintAlgorithm || 'sha-256').toUpperCase()} ${String(remCert.fingerprint).toUpperCase()}`;
            }
          }
        }
      } catch {
        // Fallback to SDP DTLS fingerprint attributes
      }
    }

    if (!localDtlsFingerprint) {
      localDtlsFingerprint = extractSdpDtlsFingerprint(pc.localDescription?.sdp);
    }
    if (!remoteDtlsFingerprint) {
      remoteDtlsFingerprint = extractSdpDtlsFingerprint(pc.remoteDescription?.sdp);
    }

    if (localDtlsFingerprint && remoteDtlsFingerprint) {
      dtlsSasDigits = await computeDtlsCallSas(
        own.userId,
        localDtlsFingerprint,
        peerUserId,
        remoteDtlsFingerprint
      );
      renderCallModal();
    }
  }

  function renderEndedCallModal(summaryText: string): void {
    stopCallRinging();
    callState = 'ended';
    if (!overlay) return;
    overlay.classList.add('open');
    overlay.innerHTML = `
      <div class="call-card">
        <div class="chip" style="margin-bottom:12px">${ico('phone')}<span>Call ended</span></div>
        <h3 style="margin-bottom:6px">${esc(peerDisplayName || 'Contact')}</h3>
        <div class="muted" style="font-size:14px;margin-bottom:18px">${esc(summaryText)}</div>
        <button type="button" class="btn btn-ghost btn-sm" id="btnDismissEndedCall">Close</button>
      </div>
    `;
    document.getElementById('btnDismissEndedCall')?.addEventListener('click', () => fullReset());
    if (endedDismissTimerId !== undefined) window.clearTimeout(endedDismissTimerId);
    endedDismissTimerId = window.setTimeout(() => {
      if (callState === 'ended') fullReset();
    }, 2800);
  }

  async function renegotiateWithPeer(): Promise<void> {
    if (!pc || !peerUserId || !activeCallId || !peerPublicJwk) return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendEncryptedSignal(
        peerUserId,
        activeCallId,
        'offer',
        { sdp: offer, kind: 'video', renegotiate: true },
        peerPublicJwk
      );
    } catch {
      // Non-fatal if peer temporarily unavailable
    }
  }

  async function stopScreenShare(): Promise<void> {
    if (!isScreenSharing && !screenStream && !nativeScreenActive) return;
    if (nativeScreenActive) {
      nativeScreenActive = false;
      try {
        (window as any).CyAndroid?.stopScreenShare?.();
      } catch {
        // Ignore
      }
      (window as any).__cyOnNativeScreenFrame = undefined;
      (window as any).__cyOnNativeScreenShareState = undefined;
      nativeScreenCanvas = null;
    }
    const prevScreen = screenStream;
    screenStream = null;
    isScreenSharing = false;
    screenShareNote = '';

    if (prevScreen) {
      prevScreen.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
    }

    if (pc) {
      const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
      const camTrack = localStream?.getVideoTracks()[0] || null;
      if (videoSender) {
        try {
          await videoSender.replaceTrack(camTrack);
        } catch {
          // Ignore
        }
      }
    }
    renderCallModal();
  }

  async function startNativeAndroidScreenShare(): Promise<void> {
    if (!pc) return;
    const cyAndroid = (window as any).CyAndroid;
    if (!cyAndroid || typeof cyAndroid.startScreenShare !== 'function') return;

    screenShareNote = 'Requesting Android screen capture permission…';
    renderCallModal();

    const canvas = document.createElement('canvas');
    canvas.width = 406;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    nativeScreenCanvas = canvas;

    let drawing = false;
    const img = new Image();

    (window as any).__cyOnNativeScreenFrame = (dataUrl: string, w?: number, h?: number) => {
      if (!nativeScreenActive || !nativeScreenCanvas || drawing) return;
      if (w && h && (nativeScreenCanvas.width !== w || nativeScreenCanvas.height !== h)) {
        nativeScreenCanvas.width = w;
        nativeScreenCanvas.height = h;
      }
      drawing = true;
      img.onload = () => {
        try {
          const c = nativeScreenCanvas?.getContext('2d');
          if (c && nativeScreenCanvas) {
            c.drawImage(img, 0, 0, nativeScreenCanvas.width, nativeScreenCanvas.height);
          }
        } catch {
          // Ignore frame draw error
        }
        drawing = false;
      };
      img.onerror = () => {
        drawing = false;
      };
      img.src = dataUrl;
    };

    const waitState = new Promise<'started' | 'cancelled' | 'error'>((resolve) => {
      let settled = false;
      const done = (st: 'started' | 'cancelled' | 'error') => {
        if (settled) return;
        settled = true;
        resolve(st);
      };
      (window as any).__cyOnNativeScreenShareState = (st: string) => {
        if (st === 'started') {
          done('started');
        } else if (st === 'stopped') {
          void stopScreenShare();
        } else if (st === 'cancelled') {
          done('cancelled');
        } else {
          done('error');
        }
      };
      window.setTimeout(() => done('cancelled'), 45_000);
    });

    cyAndroid.startScreenShare();
    const outcome = await waitState;
    if (outcome !== 'started' || !pc) {
      (window as any).__cyOnNativeScreenFrame = undefined;
      (window as any).__cyOnNativeScreenShareState = undefined;
      nativeScreenCanvas = null;
      screenShareNote =
        outcome === 'cancelled'
          ? 'Screen sharing permission was cancelled.'
          : 'Could not start Android screen capture on this device.';
      renderCallModal();
      return;
    }

    try {
      nativeScreenActive = true;
      const captured = canvas.captureStream(10);
      const screenTrack = captured.getVideoTracks()[0];
      if (!screenTrack) {
        await stopScreenShare();
        screenShareNote = 'Screen video stream unavailable on this device.';
        renderCallModal();
        return;
      }
      screenStream = captured;
      isScreenSharing = true;
      callKind = 'video';
      screenShareNote = '';

      screenTrack.onended = () => {
        void stopScreenShare();
      };

      const existingVideoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (existingVideoSender) {
        await existingVideoSender.replaceTrack(screenTrack);
      } else {
        pc.addTrack(screenTrack, captured);
        await renegotiateWithPeer();
      }
      renderCallModal();
    } catch (err) {
      await stopScreenShare();
      screenShareNote = err instanceof Error ? err.message : 'Failed to attach screen share track.';
      renderCallModal();
    }
  }

  async function toggleScreenShare(): Promise<void> {
    if (isScreenSharing) {
      await stopScreenShare();
      return;
    }
    if (!pc) return;
    screenShareNote = '';

    // 1. Native Android APK MediaProjection screen capture (works in Android WebView!)
    const cyAndroid = (window as any).CyAndroid;
    if (cyAndroid && typeof cyAndroid.startScreenShare === 'function') {
      await startNativeAndroidScreenShare();
      return;
    }

    // 2. Standard browser getDisplayMedia fallback
    const mediaDevices = navigator.mediaDevices as MediaDevices & {
      getDisplayMedia?: (constraints?: MediaStreamConstraints) => Promise<MediaStream>;
    };
    if (!mediaDevices || typeof mediaDevices.getDisplayMedia !== 'function') {
      screenShareNote = 'Screen sharing is not supported in this browser.';
      renderCallModal();
      return;
    }

    try {
      const captured = await mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const screenTrack = captured.getVideoTracks()[0];
      if (!screenTrack) {
        captured.getTracks().forEach((t) => t.stop());
        return;
      }
      screenStream = captured;
      isScreenSharing = true;
      callKind = 'video';

      screenTrack.onended = () => {
        void stopScreenShare();
      };

      const existingVideoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (existingVideoSender) {
        await existingVideoSender.replaceTrack(screenTrack);
      } else {
        pc.addTrack(screenTrack, captured);
        await renegotiateWithPeer();
      }
      renderCallModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !/cancel|abort|denied/i.test(msg)) {
        screenShareNote = `Screen share unavailable: ${msg}`;
      } else {
        screenShareNote = 'Screen sharing permission was cancelled or is blocked on this device.';
      }
      renderCallModal();
    }
  }

  function renderCallModal(): void {
    if (!overlay) return;
    if (callState === 'idle') {
      overlay.classList.remove('open');
      overlay.innerHTML = '';
      return;
    }
    overlay.classList.add('open');

    // State 1: WhatsApp-Style Incoming Call Pop-Up (Direct Answer / Decline — no confusing voice-vs-video choice!)
    if (callState === 'incoming' && incomingPendingOffer) {
      const callerHandle = incomingPendingOffer.fromUsername
        ? `@${incomingPendingOffer.fromUsername}`
        : incomingPendingOffer.fromName;
      const isVidCall = incomingPendingOffer.kind === 'video';
      const callerInitials = initialsFromIdentity(incomingPendingOffer.fromName, null);
      overlay.innerHTML = `
        <div class="call-card wa-call-popup">
          <div class="wa-call-e2ee-pill">${ico('lock')}<span>End-to-end encrypted</span></div>
          <div class="wa-call-avatar-ring">
            <div class="wa-call-avatar">${esc(callerInitials)}</div>
          </div>
          <h2 class="wa-call-caller-name">${esc(incomingPendingOffer.fromName)}</h2>
          <div class="wa-call-caller-sub">${isVidCall ? 'Incoming video call' : 'Incoming voice call'} · ${esc(callerHandle)}</div>
          <button type="button" class="wa-call-nc-pill${noiseCancellationOn ? ' is-on' : ''}" id="btnToggleNcPre">
            ${ico('noiseCancel')}<span>Noise cancellation: <strong>${noiseCancellationOn ? 'ON' : 'OFF'}</strong></span>
          </button>
          <div class="wa-call-popup-actions">
            <div class="wa-call-btn-col">
              <button type="button" class="wa-call-circle decline" id="btnDeclineCall" aria-label="Decline call">${ico('x')}</button>
              <span class="wa-call-btn-lbl">Decline</span>
            </div>
            <div class="wa-call-btn-col">
              <button type="button" class="wa-call-circle accept" id="btnAcceptCallDirect" aria-label="Accept ${isVidCall ? 'video' : 'voice'} call">${ico(isVidCall ? 'video' : 'phone')}</button>
              <span class="wa-call-btn-lbl">${isVidCall ? 'Accept' : 'Answer'}</span>
            </div>
          </div>
        </div>
      `;
      document.getElementById('btnToggleNcPre')?.addEventListener('click', () => {
        noiseCancellationOn = !noiseCancellationOn;
        renderCallModal();
      });
      document
        .getElementById('btnAcceptCallDirect')
        ?.addEventListener('click', () => void acceptIncomingCall(incomingPendingOffer!.kind));
      document.getElementById('btnDeclineCall')?.addEventListener('click', () => void declineIncomingCall());
      return;
    }

    // State 2: Outgoing (WhatsApp-style dark ringing screen)
    if (callState === 'outgoing') {
      const peerInitials = initialsFromIdentity(peerDisplayName, null);
      overlay.innerHTML = `
        <div class="call-card wa-call-popup">
          <div class="wa-call-e2ee-pill">${ico('lock')}<span>End-to-end encrypted</span></div>
          ${
            callKind === 'video'
              ? `<div class="call-videos" style="margin:12px 0"><video id="localCallVideo" autoplay muted playsinline class="call-remote-video"></video></div>`
              : `<div class="wa-call-avatar-ring"><div class="wa-call-avatar">${esc(peerInitials)}</div></div>`
          }
          <h2 class="wa-call-caller-name">${esc(peerDisplayName)}</h2>
          <div class="wa-call-caller-sub">Ringing… (${callKind === 'video' ? 'Video' : 'Voice'} call)</div>
          <button type="button" class="wa-call-nc-pill${noiseCancellationOn ? ' is-on' : ''}" id="btnToggleNcOut">
            ${ico('noiseCancel')}<span>Noise cancellation: <strong>${noiseCancellationOn ? 'ON' : 'OFF'}</strong></span>
          </button>
          <div class="wa-call-popup-actions">
            <div class="wa-call-btn-col">
              <button type="button" class="wa-call-circle decline" id="btnCancelOutgoingCall" aria-label="Cancel call">${ico('x')}</button>
              <span class="wa-call-btn-lbl">End</span>
            </div>
          </div>
        </div>
      `;
      const locEl = document.getElementById('localCallVideo') as HTMLVideoElement | null;
      if (locEl && localStream) locEl.srcObject = localStream;
      document.getElementById('btnToggleNcOut')?.addEventListener('click', () => void toggleNoiseCancellation());
      document.getElementById('btnCancelOutgoingCall')?.addEventListener('click', () => void finishAndCloseCall('missed', true));
      return;
    }

    // State 3: Active Call (WhatsApp-Style Controls: Mic, Camera, Screen Share, DTLS SAS, Hangup)
    if (callState === 'active') {
      const elapsedSec = callConnectedAt > 0 ? Math.floor((Date.now() - callConnectedAt) / 1000) : 0;
      const showVideoStage = callKind === 'video' || isScreenSharing || remoteIsShowingVideo;
      const sasChipHtml = dtlsSasVerified
        ? `<span class="chip success" id="callSasStatusChip">${ico('shield')}DTLS verified</span>`
        : `<span class="chip caution" id="callSasStatusChip">${ico('lock')}E2EE · Compare SAS</span>`;

      const sasBlockHtml = dtlsSasDigits
        ? `<details class="wa-call-sas-details">
            <summary>Verify call security code (60-digit SAS)</summary>
            <div style="margin-top:8px">
              <div class="mono tiny" style="letter-spacing:.7px;line-height:1.7;word-spacing:3px">${esc(dtlsSasDigits)}</div>
              ${
                dtlsSasVerified
                  ? '<div class="tiny" style="color:var(--success);font-weight:700;margin-top:6px">Verified</div>'
                  : '<button type="button" class="btn btn-primary btn-sm" id="btnMarkCallSasVerified" style="margin-top:8px">Mark verified</button>'
              }
            </div>
          </details>`
        : `<div class="tiny muted" style="margin-top:8px">Securing DTLS-SRTP media channel…</div>`;

      overlay.innerHTML = `
        <div class="call-card call-stage wa-call-active-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${sasChipHtml}
              <span class="wa-call-qual-pill is-${callQualityClass}" id="callQualityPill">${esc(callQualityText)}</span>
            </div>
            <span class="mono tiny" id="callStatusTimer" style="color:#a7f3d0;font-weight:700">${callConnectedAt > 0 ? formatDuration(elapsedSec) : 'Connecting…'}</span>
          </div>
          <h3 style="margin-bottom:8px;color:#fff">${esc(peerDisplayName)}</h3>
          ${
            isScreenSharing
              ? `<div class="wa-screen-share-banner">${ico('screenShare')}<span>You're sharing your screen</span><button type="button" id="btnStopShareBanner">Stop</button></div>`
              : ''
          }
          ${screenShareNote ? `<div class="wa-screen-share-note">${esc(screenShareNote)}</div>` : ''}
          <div class="call-videos" style="${!showVideoStage ? 'min-height:92px' : ''}">
            <video id="remoteCallVideo" autoplay playsinline class="call-remote-video" style="${!showVideoStage ? 'height:76px;opacity:.18' : ''}"></video>
            <video id="localCallVideo" autoplay muted playsinline class="call-local-video" style="${!showVideoStage ? 'display:none' : ''}"></video>
          </div>
          ${sasBlockHtml}
          <div class="wa-call-controls-dock">
            <button type="button" class="wa-call-ctrl-btn${micMuted ? ' is-off' : ''}" id="btnToggleMic" title="${micMuted ? 'Unmute mic' : 'Mute mic'}">
              ${ico('mic')}
              <span>${micMuted ? 'Unmute' : 'Mute'}</span>
            </button>
            <button type="button" class="wa-call-ctrl-btn${noiseCancellationOn ? ' is-sharing' : ''}" id="btnToggleNcActive" title="Toggle Noise Cancellation">
              ${ico('noiseCancel')}
              <span>${noiseCancellationOn ? 'NC On' : 'NC Off'}</span>
            </button>
            <button type="button" class="wa-call-ctrl-btn${voiceFilterMode !== 'normal' ? ' is-sharing' : ''}" id="btnCycleVoiceFilter" title="Privacy Voice Filter">
              ${ico('voiceMod')}
              <span>${voiceFilterMode === 'normal' ? 'Voice' : voiceFilterMode.charAt(0).toUpperCase() + voiceFilterMode.slice(1)}</span>
            </button>
            ${
              callKind === 'video'
                ? `<button type="button" class="wa-call-ctrl-btn${camOff ? ' is-off' : ''}" id="btnToggleCam" title="${camOff ? 'Camera on' : 'Camera off'}">
                    ${ico('video')}
                    <span>${camOff ? 'Cam on' : 'Camera'}</span>
                  </button>`
                : ''
            }
            <button type="button" class="wa-call-ctrl-btn${isScreenSharing ? ' is-sharing' : ''}" id="btnToggleScreenShare" title="${isScreenSharing ? 'Stop sharing screen' : 'Share screen'}">
              ${ico(isScreenSharing ? 'screenShareOff' : 'screenShare')}
              <span>${isScreenSharing ? 'Stop' : 'Share'}</span>
            </button>
            <button type="button" class="wa-call-ctrl-btn is-hangup" id="btnHangupCall" title="End call">
              ${ico('x')}
              <span>End</span>
            </button>
          </div>
        </div>
      `;

      const remEl = document.getElementById('remoteCallVideo') as HTMLVideoElement | null;
      const locEl = document.getElementById('localCallVideo') as HTMLVideoElement | null;
      if (remEl && remoteStream) remEl.srcObject = remoteStream;
      if (locEl) {
        if (isScreenSharing && screenStream) locEl.srcObject = screenStream;
        else if (localStream) locEl.srcObject = localStream;
      }

      document.getElementById('btnMarkCallSasVerified')?.addEventListener('click', () => {
        dtlsSasVerified = true;
        renderCallModal();
      });

      document.getElementById('btnToggleMic')?.addEventListener('click', () => {
        micMuted = !micMuted;
        localStream?.getAudioTracks().forEach((t) => {
          t.enabled = !micMuted;
        });
        if (rawAudioTrack) rawAudioTrack.enabled = !micMuted;
        renderCallModal();
      });

      document.getElementById('btnToggleNcActive')?.addEventListener('click', () => {
        void toggleNoiseCancellation();
      });
      document.getElementById('btnCycleVoiceFilter')?.addEventListener('click', () => {
        void cycleVoiceFilter();
      });

      document.getElementById('btnToggleCam')?.addEventListener('click', () => {
        camOff = !camOff;
        localStream?.getVideoTracks().forEach((t) => {
          t.enabled = !camOff;
        });
        renderCallModal();
      });

      document.getElementById('btnToggleScreenShare')?.addEventListener('click', () => {
        void toggleScreenShare();
      });
      document.getElementById('btnStopShareBanner')?.addEventListener('click', () => {
        void stopScreenShare();
      });

      document.getElementById('btnHangupCall')?.addEventListener('click', () =>
        void finishAndCloseCall(callConnectedAt > 0 ? 'completed' : 'missed', true)
      );
    }
  }

  function markCallConnected(): void {
    if (ringTimeoutId !== undefined) {
      window.clearTimeout(ringTimeoutId);
      ringTimeoutId = undefined;
    }
    if (callConnectedAt === 0) {
      callConnectedAt = Date.now();
    }
    callState = 'active';
    if (callTimerId !== undefined) window.clearInterval(callTimerId);
    callTimerId = window.setInterval(() => {
      const el = document.getElementById('callStatusTimer');
      if (el && callConnectedAt > 0) {
        el.textContent = formatDuration(Math.floor((Date.now() - callConnectedAt) / 1000));
      }
    }, 1000);
    if (qualityPollTimerId !== undefined) window.clearInterval(qualityPollTimerId);
    qualityPollTimerId = window.setInterval(() => {
      if (!pc || !pc.getStats) return;
      void pc
        .getStats()
        .then((stats) => {
          let rttMs: number | null = null;
          stats.forEach((rep: any) => {
            if (rep.type === 'candidate-pair' && (rep.nominated || rep.state === 'succeeded')) {
              if (typeof rep.currentRoundTripTime === 'number') {
                rttMs = Math.round(rep.currentRoundTripTime * 1000);
              }
            }
          });
          if (rttMs !== null) {
            if (rttMs <= 120) {
              callQualityClass = 'good';
              callQualityText = `HD · ${rttMs}ms`;
            } else if (rttMs <= 260) {
              callQualityClass = 'fair';
              callQualityText = `Good · ${rttMs}ms`;
            } else {
              callQualityClass = 'poor';
              callQualityText = `Weak · ${rttMs}ms`;
            }
            const pill = document.getElementById('callQualityPill');
            if (pill) {
              pill.className = `wa-call-qual-pill is-${callQualityClass}`;
              pill.textContent = callQualityText;
            }
          }
        })
        .catch(() => {});
    }, 2500);
    void refreshDtlsSasFromSession();
  }

  async function createConfiguredPeerConnection(
    targetId: string,
    callId: string,
    recipJwk: CanonicalRsaPublicJwk
  ): Promise<RTCPeerConnection> {
    const iceServers = await fetchShortLivedIceServers();
    const connection = new RTCPeerConnection({ iceServers });
    remoteStream = new MediaStream();

    connection.ontrack = (ev) => {
      if (ev.track) {
        remoteStream?.addTrack(ev.track);
        if (ev.track.kind === 'video') {
          remoteIsShowingVideo = true;
          callKind = 'video';
          renderCallModal();
        }
      }
      ev.streams[0]?.getTracks().forEach((t) => {
        if (remoteStream && !remoteStream.getTracks().some((x) => x.id === t.id)) {
          remoteStream.addTrack(t);
        }
      });
      const remEl = document.getElementById('remoteCallVideo') as HTMLVideoElement | null;
      if (remEl && remoteStream) remEl.srcObject = remoteStream;
    };

    connection.onicecandidate = (ev) => {
      if (ev.candidate) {
        void sendEncryptedSignal(targetId, callId, 'ice', { candidate: ev.candidate.toJSON() }, recipJwk).catch(
          () => {}
        );
      }
    };

    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'connected') {
        markCallConnected();
      } else if (connection.connectionState === 'failed' || connection.connectionState === 'disconnected') {
        void finishAndCloseCall(callConnectedAt > 0 ? 'completed' : 'missed', false);
      }
    };

    return connection;
  }

  async function finishAndCloseCall(outcome: CallOutcome, notifyRemote: boolean): Promise<void> {
    const cid = activeCallId;
    const pid = peerUserId;
    const jwk = peerPublicJwk;
    const kind = callKind;
    const wasCaller = isCallerRole;
    const durationSec = callConnectedAt > 0 ? Math.floor((Date.now() - callConnectedAt) / 1000) : 0;

    clearTimersAndMedia();
    activeCallId = null;

    const summary =
      outcome === 'missed'
        ? 'Missed · unanswered'
        : outcome === 'declined'
          ? 'Declined'
          : `Duration · ${formatDuration(durationSec)}`;
    renderEndedCallModal(summary);

    if (notifyRemote && cid && pid && jwk) {
      await sendEncryptedSignal(pid, cid, 'hangup', { reason: outcome, duration: durationSec }, jwk).catch(() => {});
    }

    // Persist matching encrypted call timeline event once (by initiator or declining recipient)
    if (pid && jwk && (notifyRemote || (wasCaller && outcome === 'missed'))) {
      await persistEncryptedCallTimelineEvent(pid, jwk, durationSec, outcome, kind);
    }
  }

  async function startOutgoingCall(targetUserId: string, kind: CallMediaKind): Promise<void> {
    const own = deps.getOwnAuth();
    if (!own.authenticated || !own.mfaVerified || !own.privateKey || !own.publicJwk) {
      deps.onError('Unlock your private key on the Dashboard before starting an encrypted call.');
      return;
    }
    if (callState !== 'idle' && callState !== 'ended') {
      deps.onError('Only one active call is allowed at a time.');
      return;
    }
    fullReset();

    try {
      const peerInfo = await deps.lookupContactKey(targetUserId);
      localStream = await preflightAcquireMedia(kind);

      activeCallId = crypto.randomUUID();
      peerUserId = targetUserId;
      peerDisplayName = peerInfo.displayName;
      peerPublicJwk = peerInfo.publicJwk;
      callKind = kind;
      isCallerRole = true;
      callState = 'outgoing';
      startOutgoingRingback();

      await preparePrecomputedBye(targetUserId, activeCallId, peerInfo.publicJwk);
      pc = await createConfiguredPeerConnection(targetUserId, activeCallId, peerInfo.publicJwk);
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }

      renderCallModal();

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      localDtlsFingerprint = extractSdpDtlsFingerprint(pc.localDescription?.sdp);

      await sendEncryptedSignal(
        targetUserId,
        activeCallId,
        'offer',
        { sdp: pc.localDescription, kind },
        peerInfo.publicJwk
      );

      // 35s unanswered ring timeout -> missed call
      ringTimeoutId = window.setTimeout(() => {
        if (callState === 'outgoing') {
          void finishAndCloseCall('missed', true);
        }
      }, 35_000);
    } catch (err) {
      fullReset();
      deps.onError(err instanceof Error ? err.message : 'Unable to start call.');
    }
  }

  async function acceptIncomingCall(answerKind: CallMediaKind): Promise<void> {
    if (!incomingPendingOffer) return;
    stopCallRinging();
    const offerInfo = incomingPendingOffer;
    const own = deps.getOwnAuth();
    if (!own.privateKey || !own.publicJwk) {
      deps.onError('Unlock your private key on the Dashboard first to answer encrypted calls.');
      fullReset();
      return;
    }

    try {
      const peerInfo = await deps.lookupContactKey(offerInfo.fromId);
      localStream = await preflightAcquireMedia(answerKind);

      activeCallId = offerInfo.callId;
      peerUserId = offerInfo.fromId;
      peerDisplayName = offerInfo.fromName;
      peerPublicJwk = peerInfo.publicJwk;
      callKind = answerKind;
      isCallerRole = false;
      incomingPendingOffer = null;
      callState = 'active';

      await preparePrecomputedBye(offerInfo.fromId, offerInfo.callId, peerInfo.publicJwk);
      pc = await createConfiguredPeerConnection(offerInfo.fromId, offerInfo.callId, peerInfo.publicJwk);
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }

      await pc.setRemoteDescription(new RTCSessionDescription(offerInfo.sdp));
      remoteDtlsFingerprint = extractSdpDtlsFingerprint(offerInfo.sdp.sdp);

      for (const c of pendingIceQueue) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      pendingIceQueue = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      localDtlsFingerprint = extractSdpDtlsFingerprint(pc.localDescription?.sdp);

      await sendEncryptedSignal(
        offerInfo.fromId,
        offerInfo.callId,
        'answer',
        { sdp: pc.localDescription, kind: answerKind },
        peerInfo.publicJwk
      );

      renderCallModal();
      await refreshDtlsSasFromSession();
    } catch (err) {
      fullReset();
      deps.onError(err instanceof Error ? err.message : 'Could not answer encrypted call.');
    }
  }

  async function declineIncomingCall(): Promise<void> {
    if (!incomingPendingOffer) {
      fullReset();
      return;
    }
    const targetId = incomingPendingOffer.fromId;
    const cid = incomingPendingOffer.callId;
    const kind = incomingPendingOffer.kind;
    peerDisplayName = incomingPendingOffer.fromName;
    incomingPendingOffer = null;

    try {
      const peerInfo = await deps.lookupContactKey(targetId);
      await sendEncryptedSignal(targetId, cid, 'hangup', { reason: 'declined', duration: 0 }, peerInfo.publicJwk);
      await persistEncryptedCallTimelineEvent(targetId, peerInfo.publicJwk, 0, 'declined', kind);
    } catch {
      // Ignore
    }
    renderEndedCallModal('Declined');
  }

  async function handleIncomingSignalRecord(s: IncomingSignalRecord): Promise<void> {
    if (s.id <= lastSignalId) return;
    lastSignalId = s.id;

    const own = deps.getOwnAuth();
    if (!own.privateKey) return;

    let parsed: any;
    try {
      const plain = await decryptCallSignalEnvelope(s, own.privateKey);
      parsed = JSON.parse(plain);
    } catch {
      return;
    }

    if (s.signal_type === 'offer') {
      // Mid-call renegotiation (e.g. remote peer started screen sharing during an audio/video call!)
      if (callState === 'active' && pc && s.call_id === activeCallId && parsed?.renegotiate) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(parsed.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          if (peerPublicJwk) {
            await sendEncryptedSignal(s.from_id, s.call_id, 'answer', { sdp: answer }, peerPublicJwk);
          }
          remoteIsShowingVideo = true;
          callKind = 'video';
          renderCallModal();
        } catch {
          // Ignore renegotiation error
        }
        return;
      }

      // Auto-decline calls from blocked contacts silently
      if (deps.isPeerBlocked?.(s.from_id)) {
        try {
          const peerInfo = await deps.lookupContactKey(s.from_id);
          await sendEncryptedSignal(s.from_id, s.call_id, 'hangup', { reason: 'declined' }, peerInfo.publicJwk);
        } catch {
          // Ignore
        }
        return;
      }

      // Simultaneous-call limit: auto-reject with busy hangup if already in a call
      if (callState === 'outgoing' || callState === 'incoming' || callState === 'active') {
        try {
          const peerInfo = await deps.lookupContactKey(s.from_id);
          await sendEncryptedSignal(s.from_id, s.call_id, 'hangup', { reason: 'declined', busy: true }, peerInfo.publicJwk);
        } catch {
          // Ignore
        }
        return;
      }

      if (endedDismissTimerId !== undefined) window.clearTimeout(endedDismissTimerId);
      activeCallId = s.call_id;
      peerUserId = s.from_id;
      peerDisplayName = s.from_name;
      incomingPendingOffer = {
        callId: s.call_id,
        fromId: s.from_id,
        fromName: s.from_name,
        fromUsername: s.from_username,
        sdp: parsed.sdp,
        kind: parsed.kind === 'video' ? 'video' : 'audio',
      };
      callState = 'incoming';
      startIncomingRingtone(
        s.from_name || (s.from_username ? `@${s.from_username}` : 'Contact'),
        parsed.kind === 'video' ? 'video' : 'audio'
      );
      renderCallModal();
      return;
    }

    if (s.signal_type === 'answer' && pc && s.call_id === activeCallId) {
      stopCallRinging();
      await pc.setRemoteDescription(new RTCSessionDescription(parsed.sdp));
      remoteDtlsFingerprint = extractSdpDtlsFingerprint(parsed.sdp?.sdp);
      for (const c of pendingIceQueue) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      pendingIceQueue = [];
      callState = 'active';
      renderCallModal();
      await refreshDtlsSasFromSession();
      return;
    }

    if (s.signal_type === 'ice') {
      if (pc && pc.remoteDescription && s.call_id === activeCallId) {
        await pc.addIceCandidate(new RTCIceCandidate(parsed.candidate)).catch(() => {});
      } else if (s.call_id === activeCallId || s.call_id === incomingPendingOffer?.callId) {
        pendingIceQueue.push(parsed.candidate);
      }
      return;
    }

    if (s.signal_type === 'hangup') {
      if (s.call_id === activeCallId || s.call_id === incomingPendingOffer?.callId) {
        const reason: CallOutcome =
          parsed?.reason === 'declined'
            ? 'declined'
            : callConnectedAt > 0
              ? 'completed'
              : 'missed';
        const dur =
          typeof parsed?.duration === 'number'
            ? parsed.duration
            : callConnectedAt > 0
              ? Math.floor((Date.now() - callConnectedAt) / 1000)
              : 0;
        clearTimersAndMedia();
        activeCallId = null;
        incomingPendingOffer = null;
        renderEndedCallModal(
          reason === 'declined'
            ? 'Call declined'
            : reason === 'missed'
              ? 'Missed · unanswered'
              : `Duration · ${formatDuration(dur)}`
        );
        deps.onCallHistoryEvent();
      }
    }
  }

  function startSseSignalling(): void {
    if (sseSource || typeof EventSource === 'undefined') return;
    try {
      sseSource = new EventSource(`/api/calls?stream=1&since_id=${lastSignalId}`, {
        withCredentials: true,
      });
      sseSource.addEventListener('signal', (ev: MessageEvent) => {
        try {
          const sig = JSON.parse(ev.data) as IncomingSignalRecord;
          void handleIncomingSignalRecord(sig);
        } catch {
          // Ignore malformed SSE frame
        }
      });
      sseSource.onerror = () => {
        // Browser EventSource automatically reconnects with Last-Event-ID
      };
    } catch {
      sseSource = null;
    }
  }

  function stopSseSignalling(): void {
    if (sseSource) {
      sseSource.close();
      sseSource = null;
    }
  }

  async function pollIncomingSignals(): Promise<void> {
    const own = deps.getOwnAuth();
    if (!own.authenticated || !own.mfaVerified || !own.privateKey) {
      stopSseSignalling();
      return;
    }
    startSseSignalling();
    try {
      const res = await apiRequest<{ signals: IncomingSignalRecord[] }>(`/calls?since_id=${lastSignalId}`);
      for (const s of res?.signals || []) {
        await handleIncomingSignalRecord(s);
      }
    } catch {
      // Ignore transient poll errors
    }
  }

  return {
    startOutgoingCall,
    pollIncomingSignals,
    reset: () => {
      stopSseSignalling();
      fullReset();
    },
  };
}
