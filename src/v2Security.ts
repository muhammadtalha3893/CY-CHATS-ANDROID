// CY-CHATS v2.0 — Advanced Security, Stealth, Duress Vault, Hidden Chats, Auto-Wipe, Security Score & .cyvault Backup

const DURESS_HASH_PREFIX = 'cy-duress-pin-v2:';
const HIDDEN_CHATS_PREFIX = 'cy-hidden-chats-v2:';
const SECRET_CODE_PREFIX = 'cy-secret-code-v2:';
const PRIVACY_CURTAIN_KEY = 'cy-privacy-curtain-v2';
const AUTO_WIPE_LIMIT_PREFIX = 'cy-autowipe-limit-v2:';
const AUTO_WIPE_FAILS_PREFIX = 'cy-autowipe-fails-v2:';
const BURNED_TEXTS_PREFIX = 'cy-burned-texts-v2:';
const TYPING_PRIVACY_PREFIX = 'cy-typing-privacy-v2:';

function normKey(ownerKey: string): string {
  return (ownerKey || 'default').toLowerCase().trim();
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ==================== 1. Duress / Decoy PIN (Panic Vault) ==================== */

export async function saveDuressPin(ownerKey: string, pin: string): Promise<void> {
  if (!ownerKey || !pin.trim()) return;
  const hash = await sha256Hex(`cy-duress-salt:${normKey(ownerKey)}:${pin.trim()}`);
  try {
    localStorage.setItem(`${DURESS_HASH_PREFIX}${normKey(ownerKey)}`, hash);
  } catch {
    // Ignore
  }
}

export function clearDuressPin(ownerKey: string): void {
  if (!ownerKey) return;
  try {
    localStorage.removeItem(`${DURESS_HASH_PREFIX}${normKey(ownerKey)}`);
  } catch {
    // Ignore
  }
}

export function hasDuressPin(ownerKey: string): boolean {
  if (!ownerKey) return false;
  try {
    return Boolean(localStorage.getItem(`${DURESS_HASH_PREFIX}${normKey(ownerKey)}`));
  } catch {
    return false;
  }
}

export async function matchesDuressPin(ownerKey: string, candidate: string): Promise<boolean> {
  if (!ownerKey || !candidate.trim()) return false;
  try {
    const saved = localStorage.getItem(`${DURESS_HASH_PREFIX}${normKey(ownerKey)}`);
    if (!saved) return false;
    const hash = await sha256Hex(`cy-duress-salt:${normKey(ownerKey)}:${candidate.trim()}`);
    return hash === saved;
  } catch {
    return false;
  }
}

export interface DecoyChatItem {
  id: string;
  name: string;
  preview: string;
  time: string;
  messages: Array<{ out: boolean; text: string; time: string }>;
}

export const DECOY_VAULT_CHATS: DecoyChatItem[] = [
  {
    id: 'decoy-family',
    name: 'Home Groceries',
    preview: 'Picked up milk, eggs, and bread 👍',
    time: '10:14 AM',
    messages: [
      { out: false, text: 'Can you grab milk and bread on the way home?', time: '9:50 AM' },
      { out: true, text: 'Sure, anything else?', time: '9:52 AM' },
      { out: false, text: 'Maybe a dozen eggs too, thanks!', time: '9:53 AM' },
      { out: true, text: 'Picked up milk, eggs, and bread 👍', time: '10:14 AM' },
    ],
  },
  {
    id: 'decoy-work',
    name: 'Office Standup',
    preview: 'Meeting moved to 3:00 PM tomorrow.',
    time: 'Yesterday',
    messages: [
      { out: false, text: 'Quick reminder: weekly sync slides are due Friday.', time: 'Yesterday' },
      { out: true, text: 'Got it, updating my section now.', time: 'Yesterday' },
      { out: false, text: 'Meeting moved to 3:00 PM tomorrow.', time: 'Yesterday' },
    ],
  },
  {
    id: 'decoy-gym',
    name: 'Weekend Football',
    preview: 'See you guys at the park at 7!',
    time: 'Mon',
    messages: [
      { out: false, text: 'Weather looks clear for Saturday morning.', time: 'Mon' },
      { out: true, text: 'Count me in. See you guys at the park at 7!', time: 'Mon' },
    ],
  },
];

/* ==================== 2. Individual Hidden / Locked Chats (Secret Folder) ==================== */

export function loadHiddenChatsSet(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${HIDDEN_CHATS_PREFIX}${normKey(ownerKey)}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function setChatHiddenLocked(ownerKey: string, chatKey: string, hidden: boolean): void {
  if (!ownerKey || !chatKey) return;
  const set = loadHiddenChatsSet(ownerKey);
  if (hidden) set.add(chatKey);
  else set.delete(chatKey);
  try {
    localStorage.setItem(`${HIDDEN_CHATS_PREFIX}${normKey(ownerKey)}`, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore
  }
}

export function getSecretFolderCode(ownerKey: string): string {
  if (!ownerKey) return '#777';
  try {
    const code = localStorage.getItem(`${SECRET_CODE_PREFIX}${normKey(ownerKey)}`);
    return code && code.trim().length >= 3 ? code.trim() : '#777';
  } catch {
    return '#777';
  }
}

export function setSecretFolderCode(ownerKey: string, code: string): void {
  if (!ownerKey || code.trim().length < 3) return;
  try {
    localStorage.setItem(`${SECRET_CODE_PREFIX}${normKey(ownerKey)}`, code.trim());
  } catch {
    // Ignore
  }
}

/* ==================== 3. Shoulder-Surfing Shield (Privacy Curtain Blur) ==================== */

export function isPrivacyCurtainOn(): boolean {
  try {
    return localStorage.getItem(PRIVACY_CURTAIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function setPrivacyCurtainOn(on: boolean): void {
  try {
    localStorage.setItem(PRIVACY_CURTAIN_KEY, on ? '1' : '0');
  } catch {
    // Ignore
  }
  document.body.classList.toggle('wa-privacy-curtain', on);
}

/* ==================== 4. Dead-Man's Switch / Auto-Wipe After Failed Unlocks ==================== */

export type AutoWipeLimit = 0 | 5 | 10;

export function getAutoWipeLimit(ownerKey: string): AutoWipeLimit {
  if (!ownerKey) return 0;
  try {
    const n = Number(localStorage.getItem(`${AUTO_WIPE_LIMIT_PREFIX}${normKey(ownerKey)}`) || '0');
    return n === 5 || n === 10 ? n : 0;
  } catch {
    return 0;
  }
}

export function setAutoWipeLimit(ownerKey: string, limit: AutoWipeLimit): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${AUTO_WIPE_LIMIT_PREFIX}${normKey(ownerKey)}`, String(limit));
    localStorage.removeItem(`${AUTO_WIPE_FAILS_PREFIX}${normKey(ownerKey)}`);
  } catch {
    // Ignore
  }
}

export function recordFailedUnlockAttempt(ownerKey: string): {
  attempts: number;
  limit: AutoWipeLimit;
  shouldWipe: boolean;
} {
  const limit = getAutoWipeLimit(ownerKey);
  if (!ownerKey || limit === 0) return { attempts: 0, limit: 0, shouldWipe: false };
  const key = `${AUTO_WIPE_FAILS_PREFIX}${normKey(ownerKey)}`;
  const next = Number(localStorage.getItem(key) || '0') + 1;
  try {
    localStorage.setItem(key, String(next));
  } catch {
    // Ignore
  }
  return { attempts: next, limit, shouldWipe: next >= limit };
}

export function resetFailedUnlockAttempts(ownerKey: string): void {
  if (!ownerKey) return;
  try {
    localStorage.removeItem(`${AUTO_WIPE_FAILS_PREFIX}${normKey(ownerKey)}`);
  } catch {
    // Ignore
  }
}

export function executeLocalVaultWipe(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('cy-')) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

/* ==================== 5. Burn-After-Reading Text Tracker ==================== */

export function loadBurnedMsgIds(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${BURNED_TEXTS_PREFIX}${normKey(ownerKey)}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markBurnMsgBurned(ownerKey: string, msgId: string): void {
  if (!ownerKey || !msgId) return;
  const set = loadBurnedMsgIds(ownerKey);
  set.add(msgId);
  try {
    localStorage.setItem(`${BURNED_TEXTS_PREFIX}${normKey(ownerKey)}`, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore
  }
}

/* ==================== 6. Typing & Recording Indicator Privacy ==================== */

export function isTypingBroadcastEnabled(ownerKey: string): boolean {
  if (!ownerKey) return true;
  try {
    return localStorage.getItem(`${TYPING_PRIVACY_PREFIX}${normKey(ownerKey)}`) !== '0';
  } catch {
    return true;
  }
}

export function setTypingBroadcastEnabled(ownerKey: string, enabled: boolean): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${TYPING_PRIVACY_PREFIX}${normKey(ownerKey)}`, enabled ? '1' : '0');
  } catch {
    // Ignore
  }
}

/* ==================== 7. Live Security Score & Privacy Audit Engine ==================== */

export interface SecurityAuditCheck {
  id: 'app_lock' | 'biometric' | 'verified_keys' | 'last_seen' | 'duress_wipe' | 'photo_privacy';
  title: string;
  detail: string;
  passed: boolean;
  points: number;
  fixLabel: string;
}

export interface SecurityAuditResult {
  score: number;
  grade: 'Fortress' | 'Strong' | 'Moderate' | 'Needs Attention';
  checks: SecurityAuditCheck[];
}

export function computeSecurityAudit(input: {
  appLockEnabled: boolean;
  biometricEnabled: boolean;
  verifiedContactsCount: number;
  totalContactsCount: number;
  lastSeenRestricted: boolean;
  photoPrivacyRestricted: boolean;
  duressOrAutoWipeEnabled: boolean;
}): SecurityAuditResult {
  const checks: SecurityAuditCheck[] = [
    {
      id: 'app_lock',
      title: 'App Launch Vault Lock',
      detail: input.appLockEnabled
        ? 'App locks automatically behind your vault shield.'
        : 'Enable App Lock so chats require unlock after leaving.',
      passed: input.appLockEnabled,
      points: 20,
      fixLabel: 'Configure App Lock',
    },
    {
      id: 'biometric',
      title: 'Hardware Biometric Unlock',
      detail: input.biometricEnabled
        ? 'AndroidKeyStore AES-256 fingerprint unlock is active.'
        : 'Link fingerprint/biometrics for fast hardware-backed unlock.',
      passed: input.biometricEnabled,
      points: 20,
      fixLabel: 'Set up Biometrics',
    },
    {
      id: 'verified_keys',
      title: 'Verified Contact Key Fingerprints',
      detail:
        input.verifiedContactsCount > 0
          ? `${input.verifiedContactsCount} contact key${input.verifiedContactsCount === 1 ? '' : 's'} verified against MITM.`
          : input.totalContactsCount > 0
            ? 'Verify a contact’s QR/key fingerprint to prevent MITM attacks.'
            : 'Add and verify contacts to earn full MITM protection.',
      passed: input.verifiedContactsCount > 0,
      points: 15,
      fixLabel: 'Open Contacts',
    },
    {
      id: 'last_seen',
      title: 'Restricted Online & Last Seen',
      detail: input.lastSeenRestricted
        ? 'Online presence is restricted from strangers.'
        : 'Currently set to Everyone. Restrict to Contacts or Nobody.',
      passed: input.lastSeenRestricted,
      points: 15,
      fixLabel: 'Adjust Last Seen',
    },
    {
      id: 'photo_privacy',
      title: 'Profile Photo Privacy Shield',
      detail: input.photoPrivacyRestricted
        ? 'Profile photo is limited to trusted contacts.'
        : 'Currently visible to Everyone. Limit to Contacts or Nobody.',
      passed: input.photoPrivacyRestricted,
      points: 15,
      fixLabel: 'Adjust Photo Privacy',
    },
    {
      id: 'duress_wipe',
      title: 'Duress PIN or Auto-Wipe Guard',
      detail: input.duressOrAutoWipeEnabled
        ? 'Panic defense (Duress PIN / Auto-Wipe) is armed.'
        : 'Set a Duress Decoy PIN or Auto-Wipe after failed unlocks.',
      passed: input.duressOrAutoWipeEnabled,
      points: 15,
      fixLabel: 'Arm Defense',
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0);
  const grade: SecurityAuditResult['grade'] =
    score >= 85 ? 'Fortress' : score >= 65 ? 'Strong' : score >= 40 ? 'Moderate' : 'Needs Attention';

  return { score, grade, checks };
}

/* ==================== 8. Offline Encrypted Backup Export / Import (.cyvault) ==================== */

function toB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveBackupAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: 150_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function exportEncryptedCyVault(password: string): Promise<{ filename: string; content: string; keyCount: number }> {
  if (!password || password.length < 6) {
    throw new Error('Choose a backup password of at least 6 characters.');
  }
  const dump: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('cy-')) {
      const v = localStorage.getItem(k);
      if (v !== null) dump[k] = v;
    }
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveBackupAesKey(password, salt);
  const plainBytes = new TextEncoder().encode(
    JSON.stringify({ format: 'cyvault-v2', created_at: new Date().toISOString(), entries: dump })
  );
  const ctBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer, tagLength: 128 },
    aesKey,
    plainBytes.buffer as ArrayBuffer
  );
  const envelope = {
    magic: 'CYVAULT_V2',
    kdf: 'PBKDF2-SHA256-150000',
    cipher: 'AES-256-GCM',
    salt_b64: toB64(salt),
    iv_b64: toB64(iv),
    ciphertext_b64: toB64(new Uint8Array(ctBuf)),
  };
  const dateStr = new Date().toISOString().slice(0, 10);
  return {
    filename: `cy-chats-backup-${dateStr}.cyvault`,
    content: JSON.stringify(envelope, null, 2),
    keyCount: Object.keys(dump).length,
  };
}

export async function importEncryptedCyVault(fileText: string, password: string): Promise<number> {
  if (!password) throw new Error('Enter the password used to encrypt this .cyvault backup.');
  let parsed: any;
  try {
    parsed = JSON.parse(fileText);
  } catch {
    throw new Error('Invalid .cyvault file format.');
  }
  if (parsed?.magic !== 'CYVAULT_V2' || !parsed?.salt_b64 || !parsed?.iv_b64 || !parsed?.ciphertext_b64) {
    throw new Error('Unrecognized .cyvault backup header.');
  }
  const salt = fromB64(parsed.salt_b64);
  const iv = fromB64(parsed.iv_b64);
  const ct = fromB64(parsed.ciphertext_b64);
  const aesKey = await deriveBackupAesKey(password, salt);
  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer, tagLength: 128 },
      aesKey,
      ct.buffer as ArrayBuffer
    );
  } catch {
    throw new Error('Incorrect backup password or corrupted .cyvault file.');
  }
  const payload = JSON.parse(new TextDecoder().decode(plainBuf));
  const entries = payload?.entries;
  if (!entries || typeof entries !== 'object') {
    throw new Error('Backup contains no valid CY-CHATS entries.');
  }
  let count = 0;
  for (const [k, v] of Object.entries(entries)) {
    if (k.startsWith('cy-') && typeof v === 'string') {
      try {
        localStorage.setItem(k, v);
        count += 1;
      } catch {
        // Quota
      }
    }
  }
  return count;
}
