import { esc, ico } from './icons';

export type ImageFilterId = 'none' | 'vivid' | 'bw' | 'warm';

const FILTER_CSS: Record<ImageFilterId, string> = {
  none: 'none',
  vivid: 'contrast(1.16) saturate(1.38)',
  bw: 'grayscale(1) contrast(1.1)',
  warm: 'sepia(0.28) saturate(1.18) brightness(1.04)',
};

export interface MediaEditorResult {
  file: File;
  caption: string;
  copies: 1 | 2;
  viewOnce: boolean;
  watermarked?: boolean;
  exifScrubbed?: boolean;
}

/**
 * Opens a WhatsApp-style interactive preview & editor inside the app modal:
 * - Images: interactive freeform custom drag-to-crop, Rotate 90°, Filters, EXIF Scrub, Recipient Watermark, Caption, Send 1x/2x
 * - Videos: live inline player preview, Caption, Send 1x/2x
 */
export function openMediaPreviewEditor(options: {
  file: File;
  initialCaption: string;
  recipientLabel?: string;
  openModal: (html: string) => void;
  closeModal: () => void;
  onConfirmSend: (res: MediaEditorResult) => void;
  onCancel?: () => void;
}): void {
  const { file, initialCaption, recipientLabel, openModal, closeModal, onConfirmSend, onCancel } = options;
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const kb = Math.max(1, Math.round(file.size / 1024));
  const objectUrl = URL.createObjectURL(file);

  const cleanupUrl = () => {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Ignore
    }
  };

  if (isVideo) {
    let copies: 1 | 2 = 1;
    let viewOnce = false;
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('video')}<span>Preview video</span></div>
      <div class="wa-media-edit-stage">
        <video id="waVideoPreview" class="wa-media-edit-video" src="${esc(objectUrl)}" controls playsinline preload="metadata"></video>
      </div>
      <div class="tiny muted" style="margin:6px 0 10px">${esc(file.name)} · ${kb} KB · Encrypted before upload</div>
      <div class="wa-img-tools" style="justify-content:space-between">
        <button type="button" class="wa-pill" id="waMediaViewOnceBtn" title="Recipient can view this video only once"><span class="wa-vo-badge">1</span> View once</button>
        <div style="display:flex;gap:6px">
          <button type="button" class="wa-pill active" data-media-copies="1">1x</button>
          <button type="button" class="wa-pill" data-media-copies="2">2x</button>
        </div>
      </div>
      <div class="wa-media-edit-caption-row">
        <input type="text" id="waMediaCaptionInput" value="${esc(initialCaption)}" placeholder="Add a caption (optional)" maxlength="400">
      </div>
      <div class="wa-media-edit-actions">
        <button type="button" class="btn btn-ghost btn-sm" id="waMediaCancelBtn">Cancel</button>
        <button type="button" class="btn btn-primary btn-sm" id="waMediaSendBtn">${ico('send')}<span>Send video</span></button>
      </div>
    `);

    const voBtn = document.getElementById('waMediaViewOnceBtn');
    voBtn?.addEventListener('click', () => {
      viewOnce = !viewOnce;
      voBtn.classList.toggle('active', viewOnce);
    });

    document.querySelectorAll<HTMLButtonElement>('[data-media-copies]').forEach((b) => {
      b.addEventListener('click', () => {
        copies = b.dataset.mediaCopies === '2' ? 2 : 1;
        document.querySelectorAll<HTMLButtonElement>('[data-media-copies]').forEach((x) => {
          x.classList.toggle('active', x === b);
        });
      });
    });

    document.getElementById('waMediaCancelBtn')?.addEventListener('click', () => {
      cleanupUrl();
      closeModal();
      onCancel?.();
    });
    document.getElementById('waMediaSendBtn')?.addEventListener('click', () => {
      const cap = (document.getElementById('waMediaCaptionInput') as HTMLInputElement | null)?.value.trim() || '';
      cleanupUrl();
      closeModal();
      onConfirmSend({ file, caption: cap, copies, viewOnce });
    });
    return;
  }

  if (!isImage) {
    cleanupUrl();
    onConfirmSend({ file, caption: initialCaption, copies: 1, viewOnce: false });
    return;
  }

  // Interactive Image Preview & Editor (Freeform Crop, Rotate 90°, Filters, View Once, Caption, Send 1x/2x)
  let rotationDeg = 0;
  let activeFilter: ImageFilterId = 'none';
  let copies: 1 | 2 = 1;
  let viewOnce = false;
  let watermarkOn = false;
  let cropActive = false;
  // Normalized freeform crop rectangle [0..1] in rotated image space
  let crop = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
  let loadedImg: HTMLImageElement | null = null;

  openModal(`
    <div id="modalTitle" class="sheet-title">${ico('camera')}<span>Preview &amp; edit photo</span></div>
    <div class="tiny" style="color:var(--brand);font-weight:600;margin:-4px 0 8px;display:flex;align-items:center;gap:6px">${ico('shieldCheck')}<span>EXIF &amp; GPS metadata auto-scrubbed before encryption</span></div>
    <div class="wa-media-edit-stage" id="waCropStage">
      <div class="wa-crop-inner" id="waCropInner">
        <canvas id="waImgEditCanvas" class="wa-media-edit-canvas"></canvas>
        <div class="wa-crop-overlay" id="waCropOverlay" hidden>
          <div class="wa-crop-box" id="waCropBox">
            <span class="wa-crop-handle nw" data-crop-handle="nw"></span>
            <span class="wa-crop-handle ne" data-crop-handle="ne"></span>
            <span class="wa-crop-handle sw" data-crop-handle="sw"></span>
            <span class="wa-crop-handle se" data-crop-handle="se"></span>
          </div>
        </div>
      </div>
    </div>
    <div class="wa-img-tools">
      <button type="button" class="wa-pill" id="waImgRotateBtn">${ico('refresh')} Rotate</button>
      <button type="button" class="wa-pill" id="waImgCropBtn">Free Crop</button>
      <button type="button" class="wa-pill" id="waImgWatermarkBtn" title="Stamp subtle anti-leak recipient watermark">${ico('shield')} Watermark</button>
      <button type="button" class="wa-pill" id="waImgCropResetBtn" style="display:none">Reset</button>
    </div>
    <div class="wa-img-filters">
      <button type="button" class="wa-pill active" data-img-filter="none">Original</button>
      <button type="button" class="wa-pill" data-img-filter="vivid">Vivid</button>
      <button type="button" class="wa-pill" data-img-filter="bw">B&amp;W</button>
      <button type="button" class="wa-pill" data-img-filter="warm">Warm</button>
    </div>
    <div class="wa-img-tools" style="justify-content:space-between;margin-top:4px">
      <button type="button" class="wa-pill" id="waMediaViewOnceBtn" title="Recipient can view this photo only once"><span class="wa-vo-badge">1</span> View once</button>
      <div style="display:flex;gap:6px">
        <button type="button" class="wa-pill active" data-media-copies="1">1x</button>
        <button type="button" class="wa-pill" data-media-copies="2">2x</button>
      </div>
    </div>
    <div class="wa-media-edit-caption-row">
      <input type="text" id="waMediaCaptionInput" value="${esc(initialCaption)}" placeholder="Add a caption (optional)" maxlength="400">
    </div>
    <div class="wa-media-edit-actions">
      <button type="button" class="btn btn-ghost btn-sm" id="waMediaCancelBtn">Cancel</button>
      <button type="button" class="btn btn-primary btn-sm" id="waMediaSendBtn">${ico('send')}<span>Send photo</span></button>
    </div>
  `);

  const canvas = document.getElementById('waImgEditCanvas') as HTMLCanvasElement | null;
  const cropOverlay = document.getElementById('waCropOverlay') as HTMLElement | null;
  const cropBox = document.getElementById('waCropBox') as HTMLElement | null;

  const syncCropBoxStyle = () => {
    if (!cropOverlay || !cropBox) return;
    cropOverlay.hidden = !cropActive;
    cropBox.style.left = `${(crop.x * 100).toFixed(2)}%`;
    cropBox.style.top = `${(crop.y * 100).toFixed(2)}%`;
    cropBox.style.width = `${(crop.w * 100).toFixed(2)}%`;
    cropBox.style.height = `${(crop.h * 100).toFixed(2)}%`;
  };

  /** Draw full rotated+filtered image (for preview or as intermediate for export crop) */
  const drawRotated = (targetCanvas: HTMLCanvasElement, maxSide: number): void => {
    if (!loadedImg) return;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    const srcW = loadedImg.naturalWidth;
    const srcH = loadedImg.naturalHeight;
    const swapped = rotationDeg % 180 !== 0;
    const rawW = swapped ? srcH : srcW;
    const rawH = swapped ? srcW : srcH;
    const scale = Math.min(1, maxSide / Math.max(rawW, rawH));
    const outW = Math.max(1, Math.round(rawW * scale));
    const outH = Math.max(1, Math.round(rawH * scale));

    targetCanvas.width = outW;
    targetCanvas.height = outH;
    ctx.save();
    ctx.clearRect(0, 0, outW, outH);
    ctx.filter = FILTER_CSS[activeFilter];
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    const drawW = swapped ? outH : outW;
    const drawH = swapped ? outW : outH;
    ctx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    if (watermarkOn) {
      ctx.save();
      const wmText = `CY-CHATS · ${recipientLabel || 'CONFIDENTIAL'}`;
      const fontSize = Math.max(12, Math.round(Math.min(outW, outH) * 0.042));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 2;
      ctx.textAlign = 'center';
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate(-0.42);
      const stepY = Math.max(64, Math.round(outH * 0.28));
      for (let y = -outH; y <= outH; y += stepY) {
        ctx.strokeText(wmText, 0, y);
        ctx.fillText(wmText, 0, y);
      }
      ctx.restore();
    }
  };

  const renderPreview = () => {
    if (canvas) drawRotated(canvas, 640);
    syncCropBoxStyle();
  };

  // Touch & pointer drag handler for freeform crop box and 4 corners
  type DragKind = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;
  let dragKind: DragKind = null;
  let startPx = 0;
  let startPy = 0;
  let startCrop = { ...crop };

  const onPointerDown = (ev: PointerEvent) => {
    if (!cropActive || !cropOverlay) return;
    const target = ev.target as HTMLElement | null;
    const handle = target?.dataset?.cropHandle as DragKind | undefined;
    if (handle) {
      dragKind = handle;
    } else if (target?.closest('#waCropBox')) {
      dragKind = 'move';
    } else {
      return;
    }
    ev.preventDefault();
    startPx = ev.clientX;
    startPy = ev.clientY;
    startCrop = { ...crop };
    cropOverlay.setPointerCapture?.(ev.pointerId);
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (!dragKind || !cropOverlay) return;
    const rect = cropOverlay.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ev.preventDefault();
    const dx = (ev.clientX - startPx) / rect.width;
    const dy = (ev.clientY - startPy) / rect.height;
    const minSize = 0.14;

    if (dragKind === 'move') {
      const nx = Math.max(0, Math.min(1 - startCrop.w, startCrop.x + dx));
      const ny = Math.max(0, Math.min(1 - startCrop.h, startCrop.y + dy));
      crop = { x: nx, y: ny, w: startCrop.w, h: startCrop.h };
    } else {
      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.w;
      let bottom = startCrop.y + startCrop.h;

      if (dragKind === 'nw' || dragKind === 'sw') {
        left = Math.max(0, Math.min(right - minSize, left + dx));
      }
      if (dragKind === 'ne' || dragKind === 'se') {
        right = Math.min(1, Math.max(left + minSize, right + dx));
      }
      if (dragKind === 'nw' || dragKind === 'ne') {
        top = Math.max(0, Math.min(bottom - minSize, top + dy));
      }
      if (dragKind === 'sw' || dragKind === 'se') {
        bottom = Math.min(1, Math.max(top + minSize, bottom + dy));
      }
      crop = { x: left, y: top, w: right - left, h: bottom - top };
    }
    syncCropBoxStyle();
  };

  const onPointerUp = () => {
    dragKind = null;
  };

  cropOverlay?.addEventListener('pointerdown', onPointerDown);
  cropOverlay?.addEventListener('pointermove', onPointerMove);
  cropOverlay?.addEventListener('pointerup', onPointerUp);
  cropOverlay?.addEventListener('pointercancel', onPointerUp);

  const img = new Image();
  img.onload = () => {
    loadedImg = img;
    renderPreview();
  };
  img.src = objectUrl;

  document.getElementById('waImgRotateBtn')?.addEventListener('click', () => {
    rotationDeg = (rotationDeg + 90) % 360;
    renderPreview();
  });

  const wmBtn = document.getElementById('waImgWatermarkBtn');
  wmBtn?.addEventListener('click', () => {
    watermarkOn = !watermarkOn;
    wmBtn.classList.toggle('active', watermarkOn);
    renderPreview();
  });

  const cropBtn = document.getElementById('waImgCropBtn');
  const cropResetBtn = document.getElementById('waImgCropResetBtn');
  cropBtn?.addEventListener('click', () => {
    cropActive = !cropActive;
    cropBtn.classList.toggle('active', cropActive);
    cropBtn.textContent = cropActive ? 'Free Crop ✓' : 'Free Crop';
    if (cropResetBtn) cropResetBtn.style.display = cropActive ? 'inline-flex' : 'none';
    syncCropBoxStyle();
  });

  cropResetBtn?.addEventListener('click', () => {
    crop = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
    syncCropBoxStyle();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-img-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = (btn.dataset.imgFilter as ImageFilterId) || 'none';
      document.querySelectorAll<HTMLButtonElement>('[data-img-filter]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderPreview();
    });
  });

  const imgVoBtn = document.getElementById('waMediaViewOnceBtn');
  imgVoBtn?.addEventListener('click', () => {
    viewOnce = !viewOnce;
    imgVoBtn.classList.toggle('active', viewOnce);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-media-copies]').forEach((btn) => {
    btn.addEventListener('click', () => {
      copies = btn.dataset.mediaCopies === '2' ? 2 : 1;
      document.querySelectorAll<HTMLButtonElement>('[data-media-copies]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  document.getElementById('waMediaCancelBtn')?.addEventListener('click', () => {
    cleanupUrl();
    closeModal();
    onCancel?.();
  });

  document.getElementById('waMediaSendBtn')?.addEventListener('click', async () => {
    const cap = (document.getElementById('waMediaCaptionInput') as HTMLInputElement | null)?.value.trim() || '';
    const sendBtn = document.getElementById('waMediaSendBtn') as HTMLButtonElement | null;
    if (sendBtn) sendBtn.disabled = true;

    try {
      const fullCanvas = document.createElement('canvas');
      drawRotated(fullCanvas, 1280);

      let outCanvas = fullCanvas;
      if (cropActive) {
        const sx = Math.round(crop.x * fullCanvas.width);
        const sy = Math.round(crop.y * fullCanvas.height);
        const sw = Math.max(16, Math.round(crop.w * fullCanvas.width));
        const sh = Math.max(16, Math.round(crop.h * fullCanvas.height));
        const cropped = document.createElement('canvas');
        cropped.width = sw;
        cropped.height = sh;
        const cctx = cropped.getContext('2d');
        if (cctx) {
          cctx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
          outCanvas = cropped;
        }
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86)
      );
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
      const finalFile = blob ? new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }) : file;
      cleanupUrl();
      closeModal();
      onConfirmSend({ file: finalFile, caption: cap, copies, viewOnce, watermarked: watermarkOn, exifScrubbed: true });
    } catch {
      cleanupUrl();
      closeModal();
      onConfirmSend({ file, caption: cap, copies, viewOnce });
    }
  });
}

/* ===== Persistent Local "Delete for Me" Hidden Messages Store ===== */
const HIDDEN_MSGS_PREFIX = 'cy-hidden-msgs:';

export function loadHiddenMessageIds(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${HIDDEN_MSGS_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function hideMessageIdsLocally(ownerKey: string, ids: string[]): void {
  if (!ownerKey || ids.length === 0) return;
  const set = loadHiddenMessageIds(ownerKey);
  for (const id of ids) set.add(id);
  try {
    localStorage.setItem(
      `${HIDDEN_MSGS_PREFIX}${ownerKey.toLowerCase().trim()}`,
      JSON.stringify(Array.from(set).slice(-1500))
    );
  } catch {
    // Storage full
  }
}

/* ===== Persistent WhatsApp-Style Unseen / Seen Message Timestamps ===== */
const SEEN_TS_PREFIX = 'cy-seen-ts:';

export function loadSeenMap(ownerKey: string): Record<string, string> {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${SEEN_TS_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function markPeerSeen(ownerKey: string, peerId: string, latestIso?: string): void {
  if (!ownerKey || !peerId) return;
  const key = peerId.toLowerCase().trim();
  const map = loadSeenMap(ownerKey);
  const ts = latestIso && !Number.isNaN(new Date(latestIso).getTime()) ? latestIso : new Date().toISOString();
  if (!map[key] || ts > map[key]) {
    map[key] = ts;
    try {
      localStorage.setItem(`${SEEN_TS_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
    } catch {
      // Ignore
    }
  }
}
