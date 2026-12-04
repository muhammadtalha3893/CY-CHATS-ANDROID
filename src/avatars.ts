import { esc, ico } from './icons';

const AVATAR_PREFIX = 'cy-avatar:';
const FRIENDS_SINCE_PREFIX = 'cy-friends-since:';

function photoKey(userId: string): string {
  return `${AVATAR_PREFIX}${(userId || 'me').toLowerCase().trim()}`;
}

export function loadProfilePhoto(userId: string): string | null {
  if (!userId) return null;
  try {
    const val = localStorage.getItem(photoKey(userId));
    return val && val.startsWith('data:image/') ? val : null;
  } catch {
    return null;
  }
}

export function saveProfilePhoto(userId: string, dataUrl: string): void {
  if (!userId) return;
  try {
    localStorage.setItem(photoKey(userId), dataUrl);
  } catch {
    // Storage full
  }
}

export function clearProfilePhoto(userId: string): void {
  if (!userId) return;
  try {
    localStorage.removeItem(photoKey(userId));
  } catch {
    // Ignore
  }
}

/** Center-crop and compress a selected image file into a crisp 256x256 JPEG data URL (strips EXIF too). */
export function processProfilePhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable on this device.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - side) / 2);
        const sy = Math.floor((img.height - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function renderAvatarInnerHtml(photoUrl: string | null, initials: string): string {
  if (photoUrl) {
    return `<img src="${esc(photoUrl)}" alt="" class="avatar-img">`;
  }
  return esc(initials);
}

/* ===== E2EE Peer Profile Photo Sync Store ===== */
const PEER_AVATAR_PREFIX = 'cy-peer-avatar-v1:';
const PEER_AVATAR_TS_PREFIX = 'cy-peer-avatar-ts-v1:';
const AVATAR_SYNC_SENT_PREFIX = 'cy-avatar-sync-sent-v1:';

export function loadPeerAvatar(ownerKey: string, peerId: string): string | null {
  if (!ownerKey || !peerId) return null;
  try {
    const val = localStorage.getItem(
      `${PEER_AVATAR_PREFIX}${ownerKey.toLowerCase().trim()}:${peerId.toLowerCase().trim()}`
    );
    return val && val.startsWith('data:image/') ? val : null;
  } catch {
    return null;
  }
}

export function getPeerAvatarUpdatedAt(ownerKey: string, peerId: string): string {
  if (!ownerKey || !peerId) return '';
  try {
    return (
      localStorage.getItem(
        `${PEER_AVATAR_TS_PREFIX}${ownerKey.toLowerCase().trim()}:${peerId.toLowerCase().trim()}`
      ) || ''
    );
  } catch {
    return '';
  }
}

export function savePeerAvatar(
  ownerKey: string,
  peerId: string,
  dataUrl: string | null,
  updatedAt: string
): void {
  if (!ownerKey || !peerId) return;
  const k = `${ownerKey.toLowerCase().trim()}:${peerId.toLowerCase().trim()}`;
  const prevTs = getPeerAvatarUpdatedAt(ownerKey, peerId);
  if (prevTs && updatedAt && updatedAt < prevTs) return;
  try {
    if (dataUrl && dataUrl.startsWith('data:image/')) {
      localStorage.setItem(`${PEER_AVATAR_PREFIX}${k}`, dataUrl);
    } else {
      localStorage.removeItem(`${PEER_AVATAR_PREFIX}${k}`);
    }
    if (updatedAt) {
      localStorage.setItem(`${PEER_AVATAR_TS_PREFIX}${k}`, updatedAt);
    }
  } catch {
    // Storage full
  }
}

export function computeAvatarSignature(dataUrl: string | null): string {
  if (!dataUrl) return 'none';
  let h = 2166136261;
  const step = Math.max(1, Math.floor(dataUrl.length / 256));
  for (let i = 0; i < dataUrl.length; i += step) {
    h ^= dataUrl.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `v1-${dataUrl.length}-${(h >>> 0).toString(36)}`;
}

function loadAvatarSyncSentMap(ownerKey: string): Record<string, string> {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${AVATAR_SYNC_SENT_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getAvatarSyncedVersionForPeer(ownerKey: string, peerId: string): string {
  return loadAvatarSyncSentMap(ownerKey)[peerId.toLowerCase().trim()] || '';
}

export function markAvatarSyncedForPeer(ownerKey: string, peerId: string, versionSig: string): void {
  if (!ownerKey || !peerId) return;
  const map = loadAvatarSyncSentMap(ownerKey);
  map[peerId.toLowerCase().trim()] = versionSig;
  try {
    localStorage.setItem(`${AVATAR_SYNC_SENT_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function dataUrlToFile(dataUrl: string, filename = 'avatar.jpg'): File {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bin = atob(parts[1] || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mime });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Failed to convert image blob.'));
    r.onload = () => resolve(String(r.result || ''));
    r.readAsDataURL(blob);
  });
}

/** Interactive Profile Photo Crop, Zoom, Pan & Rotate editor (works on new File OR existing dataUrl). */
export function openProfilePhotoCropEditor(opts: {
  sourceFile?: File;
  sourceDataUrl?: string;
  openModal: (html: string) => void;
  closeModal: () => void;
  onSave: (croppedDataUrl: string) => void;
  onCancel?: () => void;
}): void {
  const { sourceFile, sourceDataUrl, openModal, closeModal, onSave, onCancel } = opts;
  const img = new Image();
  let objectUrl: string | null = null;
  let zoom = 1;
  let rotation = 0; // degrees (0, 90, 180, 270)
  let panX = 0;
  let panY = 0;

  const cleanup = () => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  };

  openModal(`
    <div id="modalTitle" class="sheet-title">${ico('camera')}<span>Edit Profile Photo</span></div>
    <div class="wa-avatar-edit-stage">
      <canvas id="waAvatarEditCanvas" width="260" height="260" class="wa-avatar-edit-canvas"></canvas>
      <div class="wa-avatar-circle-mask" aria-hidden="true"></div>
    </div>
    <div class="wa-avatar-edit-controls">
      <label class="tiny muted" style="display:flex;align-items:center;gap:8px;flex:1">
        <span>Zoom</span>
        <input type="range" id="waAvatarZoom" min="1" max="3" step="0.05" value="1" style="flex:1;accent-color:var(--brand)">
      </label>
      <button type="button" class="btn btn-ghost btn-sm" id="waAvatarRotate">${ico('refresh')}<span>Rotate</span></button>
    </div>
    <div class="tiny muted" style="text-align:center;margin-bottom:10px">Drag photo to reposition · Pinch or slide to zoom</div>
    <div class="wa-sheet-actions">
      <button type="button" class="btn btn-primary btn-block" id="waAvatarSaveBtn">${ico('check')}<span>Save Profile Photo</span></button>
      <button type="button" class="btn btn-ghost btn-block" id="waAvatarCancelBtn">Cancel</button>
    </div>
  `);

  const canvas = document.getElementById('waAvatarEditCanvas') as HTMLCanvasElement | null;
  const zoomInp = document.getElementById('waAvatarZoom') as HTMLInputElement | null;
  const rotateBtn = document.getElementById('waAvatarRotate');
  const saveBtn = document.getElementById('waAvatarSaveBtn');
  const cancelBtn = document.getElementById('waAvatarCancelBtn');

  const draw = (targetCanvas: HTMLCanvasElement, outSize: number) => {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx || !img.naturalWidth || !img.naturalHeight) return;
    const scaleFactor = outSize / 260;
    ctx.clearRect(0, 0, outSize, outSize);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, outSize, outSize);

    const baseScale = Math.max(outSize / img.naturalWidth, outSize / img.naturalHeight);
    const drawW = img.naturalWidth * baseScale * zoom;
    const drawH = img.naturalHeight * baseScale * zoom;

    ctx.save();
    ctx.translate(outSize / 2 + panX * scaleFactor, outSize / 2 + panY * scaleFactor);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  };

  img.onload = () => {
    if (canvas) draw(canvas, 260);
  };

  if (sourceFile) {
    objectUrl = URL.createObjectURL(sourceFile);
    img.src = objectUrl;
  } else if (sourceDataUrl) {
    img.src = sourceDataUrl;
  }

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const onDown = (cx: number, cy: number) => {
    dragging = true;
    lastX = cx;
    lastY = cy;
  };
  const onMove = (cx: number, cy: number) => {
    if (!dragging) return;
    panX = Math.max(-180, Math.min(180, panX + (cx - lastX)));
    panY = Math.max(-180, Math.min(180, panY + (cy - lastY)));
    lastX = cx;
    lastY = cy;
    if (canvas) draw(canvas, 260);
  };
  const onUp = () => {
    dragging = false;
  };

  canvas?.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    onDown(e.clientX, e.clientY);
  });
  canvas?.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY));
  canvas?.addEventListener('pointerup', onUp);
  canvas?.addEventListener('pointercancel', onUp);

  zoomInp?.addEventListener('input', () => {
    zoom = Number(zoomInp.value || '1');
    if (canvas) draw(canvas, 260);
  });
  rotateBtn?.addEventListener('click', () => {
    rotation = (rotation + 90) % 360;
    if (canvas) draw(canvas, 260);
  });
  cancelBtn?.addEventListener('click', () => {
    cleanup();
    closeModal();
    onCancel?.();
  });
  saveBtn?.addEventListener('click', () => {
    const out = document.createElement('canvas');
    out.width = 320;
    out.height = 320;
    draw(out, 320);
    const dataUrl = out.toDataURL('image/jpeg', 0.86);
    cleanup();
    closeModal();
    onSave(dataUrl);
  });
}

/* ===== Persistent Friends-Since Tracker (fallback when backend omits accepted_at) ===== */
export function loadFriendsSinceMap(ownerKey: string): Record<string, string> {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${FRIENDS_SINCE_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function recordFriendSinceIfMissing(ownerKey: string, peerId: string, candidateIso?: string): string {
  if (!ownerKey || !peerId) return candidateIso || new Date().toISOString();
  const key = peerId.toLowerCase().trim();
  const map = loadFriendsSinceMap(ownerKey);
  const existing = map[key];
  const validCandidate =
    candidateIso && !Number.isNaN(new Date(candidateIso).getTime()) ? candidateIso : null;

  if (validCandidate) {
    if (!existing || new Date(validCandidate).getTime() < new Date(existing).getTime()) {
      map[key] = validCandidate;
      try {
        localStorage.setItem(`${FRIENDS_SINCE_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
      } catch {
        // Ignore
      }
      return validCandidate;
    }
    return existing;
  }

  if (existing) return existing;

  const nowIso = new Date().toISOString();
  map[key] = nowIso;
  try {
    localStorage.setItem(`${FRIENDS_SINCE_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
  } catch {
    // Ignore
  }
  return nowIso;
}
