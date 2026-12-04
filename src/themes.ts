// CY-CHATS v1.7 — Chat Themes & Wallpapers, Sender/Receiver Bubble Colors, Profile Photo Privacy, and Block List

/* ==================== 1. Chat Wallpaper & Bubble Theme Engine ==================== */

export interface ChatThemeConfig {
  wallpaperPresetId: string; // 'default' | preset id | 'solid' | 'image'
  wallpaperSolidColor?: string;
  wallpaperImageDataUrl?: string;
  wallpaperDim?: number; // 0..70 (%)
  senderBg: string;
  receiverBg: string;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  cssBackground: string;
  swatch: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'default',
    name: 'Classic',
    cssBackground: '',
    swatch: 'linear-gradient(135deg, #e5e7eb, #f3f4f6)',
  },
  {
    id: 'emerald-night',
    name: 'Emerald Night',
    cssBackground: 'radial-gradient(circle at 20% 20%, #0f3d30 0%, #081e19 65%, #051310 100%)',
    swatch: 'linear-gradient(135deg, #0f3d30, #051310)',
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    cssBackground: 'linear-gradient(155deg, #0c4a6e 0%, #0f172a 100%)',
    swatch: 'linear-gradient(135deg, #0284c7, #0f172a)',
  },
  {
    id: 'mint-paper',
    name: 'Mint Paper',
    cssBackground: 'linear-gradient(160deg, #ecfdf5 0%, #d1fae5 55%, #e6f4ea 100%)',
    swatch: 'linear-gradient(135deg, #d1fae5, #a7f3d0)',
  },
  {
    id: 'sunset-warm',
    name: 'Warm Sand',
    cssBackground: 'linear-gradient(160deg, #fef3c7 0%, #fde68a 45%, #fed7aa 100%)',
    swatch: 'linear-gradient(135deg, #fde68a, #fdba74)',
  },
  {
    id: 'royal-amethyst',
    name: 'Royal Dusk',
    cssBackground: 'linear-gradient(155deg, #3b0764 0%, #1e1b4b 60%, #0f172a 100%)',
    swatch: 'linear-gradient(135deg, #7e22ce, #1e1b4b)',
  },
  {
    id: 'rose-velvet',
    name: 'Rose Velvet',
    cssBackground: 'linear-gradient(155deg, #4c0519 0%, #1f1224 100%)',
    swatch: 'linear-gradient(135deg, #be123c, #1f1224)',
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    cssBackground: 'linear-gradient(180deg, #111827 0%, #030712 100%)',
    swatch: 'linear-gradient(135deg, #1f2937, #030712)',
  },
];

export const SENDER_BUBBLE_COLORS = [
  { name: 'Emerald', hex: '#059669' },
  { name: 'WhatsApp Teal', hex: '#005c4b' },
  { name: 'Ocean Blue', hex: '#0284c7' },
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Royal Purple', hex: '#7c3aed' },
  { name: 'Crimson Rose', hex: '#e11d48' },
  { name: 'Warm Amber', hex: '#d97706' },
  { name: 'Graphite', hex: '#334155' },
];

export const RECEIVER_BUBBLE_COLORS = [
  { name: 'Classic White', hex: '#ffffff' },
  { name: 'Soft Mint', hex: '#ecfdf5' },
  { name: 'Ice Blue', hex: '#eff6ff' },
  { name: 'Warm Cream', hex: '#fffbeb' },
  { name: 'Lavender', hex: '#f5f3ff' },
  { name: 'Dark Slate', hex: '#1e293b' },
  { name: 'Deep Forest', hex: '#132a24' },
  { name: 'Charcoal', hex: '#27272a' },
];

const DEFAULT_THEME: ChatThemeConfig = {
  wallpaperPresetId: 'default',
  wallpaperDim: 18,
  senderBg: '#059669',
  receiverBg: '',
};

const GLOBAL_THEME_PREFIX = 'cy-chat-theme-global-v1:';
const CHAT_THEME_PREFIX = 'cy-chat-theme-peer-v1:';

export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}

export function loadGlobalChatTheme(ownerKey: string): ChatThemeConfig {
  if (!ownerKey) return { ...DEFAULT_THEME };
  try {
    const raw = localStorage.getItem(`${GLOBAL_THEME_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return { ...DEFAULT_THEME };
    return { ...DEFAULT_THEME, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function saveGlobalChatTheme(ownerKey: string, cfg: ChatThemeConfig): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${GLOBAL_THEME_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(cfg));
  } catch {
    // Storage full
  }
}

export function loadPeerChatThemeOverride(ownerKey: string, chatKey: string): ChatThemeConfig | null {
  if (!ownerKey || !chatKey) return null;
  try {
    const raw = localStorage.getItem(
      `${CHAT_THEME_PREFIX}${ownerKey.toLowerCase().trim()}:${chatKey.toLowerCase().trim()}`
    );
    if (!raw) return null;
    return { ...DEFAULT_THEME, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

export function savePeerChatThemeOverride(ownerKey: string, chatKey: string, cfg: ChatThemeConfig | null): void {
  if (!ownerKey || !chatKey) return;
  const k = `${CHAT_THEME_PREFIX}${ownerKey.toLowerCase().trim()}:${chatKey.toLowerCase().trim()}`;
  try {
    if (!cfg) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

export function resolveEffectiveChatTheme(ownerKey: string, chatKey?: string): ChatThemeConfig {
  if (chatKey) {
    const override = loadPeerChatThemeOverride(ownerKey, chatKey);
    if (override) return override;
  }
  return loadGlobalChatTheme(ownerKey);
}

export function applyChatThemeToElement(el: HTMLElement | null, cfg: ChatThemeConfig): void {
  if (!el) return;
  // Reset wallpaper inline vars
  el.style.removeProperty('--cy-chat-wall-bg');
  el.style.removeProperty('--cy-chat-wall-img');
  el.style.removeProperty('--cy-chat-wall-dim');
  el.style.removeProperty('--cy-out-bg');
  el.style.removeProperty('--cy-out-ink');
  el.style.removeProperty('--cy-in-bg');
  el.style.removeProperty('--cy-in-ink');

  if (cfg.wallpaperPresetId === 'image' && cfg.wallpaperImageDataUrl) {
    el.style.setProperty('--cy-chat-wall-img', `url("${cfg.wallpaperImageDataUrl}")`);
    el.style.setProperty('--cy-chat-wall-dim', `${Math.max(0, Math.min(75, cfg.wallpaperDim ?? 24)) / 100}`);
  } else if (cfg.wallpaperPresetId === 'solid' && cfg.wallpaperSolidColor) {
    el.style.setProperty('--cy-chat-wall-bg', cfg.wallpaperSolidColor);
  } else {
    const preset = WALLPAPER_PRESETS.find((p) => p.id === cfg.wallpaperPresetId);
    if (preset && preset.cssBackground) {
      el.style.setProperty('--cy-chat-wall-bg', preset.cssBackground);
    }
  }

  if (cfg.senderBg) {
    el.style.setProperty('--cy-out-bg', cfg.senderBg);
    el.style.setProperty('--cy-out-ink', isLightHexColor(cfg.senderBg) ? '#0f172a' : '#ffffff');
  }
  if (cfg.receiverBg) {
    el.style.setProperty('--cy-in-bg', cfg.receiverBg);
    el.style.setProperty('--cy-in-ink', isLightHexColor(cfg.receiverBg) ? '#0f172a' : '#f8fafc');
  }
}

export async function processWallpaperImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP image for your wallpaper.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read wallpaper image.'));
      i.src = objectUrl;
    });
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 720) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1280) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/* ==================== 2. Profile Photo Privacy Settings ==================== */

export type ProfilePhotoVisibility = 'everyone' | 'contacts' | 'except' | 'nobody';

export interface ProfilePhotoPrivacyConfig {
  visibility: ProfilePhotoVisibility;
  excludedUserIds: string[];
}

const PHOTO_PRIVACY_PREFIX = 'cy-photo-privacy-v1:';

export function loadProfilePhotoPrivacy(ownerKey: string): ProfilePhotoPrivacyConfig {
  if (!ownerKey) return { visibility: 'contacts', excludedUserIds: [] };
  try {
    const raw = localStorage.getItem(`${PHOTO_PRIVACY_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return { visibility: 'contacts', excludedUserIds: [] };
    const parsed = JSON.parse(raw);
    const vis: ProfilePhotoVisibility = ['everyone', 'contacts', 'except', 'nobody'].includes(parsed?.visibility)
      ? parsed.visibility
      : 'contacts';
    const exc = Array.isArray(parsed?.excludedUserIds) ? parsed.excludedUserIds.map(String) : [];
    return { visibility: vis, excludedUserIds: exc };
  } catch {
    return { visibility: 'contacts', excludedUserIds: [] };
  }
}

export function saveProfilePhotoPrivacy(ownerKey: string, cfg: ProfilePhotoPrivacyConfig): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${PHOTO_PRIVACY_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

export function formatPhotoPrivacyLabel(cfg: ProfilePhotoPrivacyConfig): string {
  if (cfg.visibility === 'everyone') return 'Everyone';
  if (cfg.visibility === 'nobody') return 'Nobody';
  if (cfg.visibility === 'except') {
    const n = cfg.excludedUserIds.length;
    return n > 0 ? `My contacts except ${n}` : 'My contacts';
  }
  return 'My contacts';
}

export function canPeerSeeMyProfilePhoto(
  ownerKey: string,
  peerId: string,
  isAcceptedContact: boolean
): boolean {
  const cfg = loadProfilePhotoPrivacy(ownerKey);
  if (cfg.visibility === 'nobody') return false;
  if (cfg.visibility === 'everyone') return true;
  if (cfg.visibility === 'contacts') return isAcceptedContact;
  // 'except'
  return isAcceptedContact && !cfg.excludedUserIds.includes(peerId);
}

/* ==================== 2b. Last Seen & Online Privacy Settings ==================== */

export type PresenceVisibility = 'everyone' | 'contacts' | 'except' | 'nobody';

export interface PresencePrivacyConfig {
  visibility: PresenceVisibility;
  excludedUserIds: string[];
  hideReadReceiptsForExcluded: boolean;
}

const PRESENCE_PRIVACY_PREFIX = 'cy-presence-privacy-v1:';

export function loadPresencePrivacy(ownerKey: string): PresencePrivacyConfig {
  if (!ownerKey) {
    return { visibility: 'everyone', excludedUserIds: [], hideReadReceiptsForExcluded: false };
  }
  try {
    const raw = localStorage.getItem(`${PRESENCE_PRIVACY_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) {
      return { visibility: 'everyone', excludedUserIds: [], hideReadReceiptsForExcluded: false };
    }
    const parsed = JSON.parse(raw);
    const vis: PresenceVisibility = ['everyone', 'contacts', 'except', 'nobody'].includes(parsed?.visibility)
      ? parsed.visibility
      : 'everyone';
    const exc = Array.isArray(parsed?.excludedUserIds) ? parsed.excludedUserIds.map(String) : [];
    return {
      visibility: vis,
      excludedUserIds: exc,
      hideReadReceiptsForExcluded: Boolean(parsed?.hideReadReceiptsForExcluded),
    };
  } catch {
    return { visibility: 'everyone', excludedUserIds: [], hideReadReceiptsForExcluded: false };
  }
}

export function savePresencePrivacy(ownerKey: string, cfg: PresencePrivacyConfig): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${PRESENCE_PRIVACY_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

export function canPeerSeeMyPresence(ownerKey: string, peerId: string, isAcceptedContact: boolean): boolean {
  const cfg = loadPresencePrivacy(ownerKey);
  if (cfg.visibility === 'nobody') return false;
  if (cfg.visibility === 'everyone') return true;
  if (cfg.visibility === 'contacts') return isAcceptedContact;
  // 'except'
  return isAcceptedContact && !cfg.excludedUserIds.includes(peerId);
}

export function canSendReadReceiptToPeer(ownerKey: string, peerId: string, isAcceptedContact: boolean): boolean {
  const cfg = loadPresencePrivacy(ownerKey);
  if (!cfg.hideReadReceiptsForExcluded) return true;
  return canPeerSeeMyPresence(ownerKey, peerId, isAcceptedContact);
}

export function formatPresencePrivacyLabel(cfg: PresencePrivacyConfig): string {
  if (cfg.visibility === 'everyone') return 'Everyone';
  if (cfg.visibility === 'nobody') return 'Nobody';
  if (cfg.visibility === 'except') {
    const n = cfg.excludedUserIds.length;
    return n > 0 ? `My contacts except ${n}` : 'My contacts';
  }
  return 'My contacts';
}

/* ==================== 3. Blocked Contacts Store ==================== */

const BLOCKED_PEERS_PREFIX = 'cy-blocked-peers-v1:';

export function loadBlockedPeersSet(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${BLOCKED_PEERS_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function isPeerBlocked(ownerKey: string, peerId: string): boolean {
  if (!ownerKey || !peerId) return false;
  return loadBlockedPeersSet(ownerKey).has(peerId);
}

export function setPeerBlocked(ownerKey: string, peerId: string, blocked: boolean): void {
  if (!ownerKey || !peerId) return;
  const set = loadBlockedPeersSet(ownerKey);
  if (blocked) set.add(peerId);
  else set.delete(peerId);
  try {
    localStorage.setItem(
      `${BLOCKED_PEERS_PREFIX}${ownerKey.toLowerCase().trim()}`,
      JSON.stringify(Array.from(set))
    );
  } catch {
    // Ignore
  }
}
