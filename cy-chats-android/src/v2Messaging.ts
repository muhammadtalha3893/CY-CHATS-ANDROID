// CY-CHATS v2.0 — Encrypted Polls, Scheduled Messages, Reminders, Personal Saved Vault, Waveforms & Documents

export interface EncryptedPollPayload {
  type: 'poll';
  poll_id: string;
  question: string;
  options: string[];
  multi?: boolean;
}

export interface PollTallyOption {
  index: number;
  label: string;
  count: number;
  percent: number;
  votedByMe: boolean;
  voters: string[];
}

export function generateShortId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${hex}`;
}

export function tallyPollVotes(
  options: string[],
  votesByVoter: Map<string, { name: string; choices: number[] }>,
  myUserId: string
): { totalVotes: number; totalVoters: number; rows: PollTallyOption[] } {
  const counts = options.map(() => 0);
  const voterNames: string[][] = options.map(() => []);
  const myChoices = new Set<number>(votesByVoter.get(myUserId)?.choices || []);

  let totalVotes = 0;
  let totalVoters = 0;
  for (const [, info] of votesByVoter.entries()) {
    if (info.choices.length > 0) totalVoters += 1;
    for (const idx of info.choices) {
      if (idx >= 0 && idx < options.length) {
        counts[idx] += 1;
        voterNames[idx].push(info.name);
        totalVotes += 1;
      }
    }
  }

  const rows: PollTallyOption[] = options.map((label, index) => ({
    index,
    label,
    count: counts[index],
    percent: totalVotes > 0 ? Math.round((counts[index] / totalVotes) * 100) : 0,
    votedByMe: myChoices.has(index),
    voters: voterNames[index],
  }));

  return { totalVotes, totalVoters, rows };
}

/* ==================== Scheduled Encrypted Messages ==================== */

export interface ScheduledMessageItem {
  id: string;
  peerId: string;
  peerName: string;
  text: string;
  sendAtMs: number;
  createdAt: string;
}

const SCHED_PREFIX = 'cy-scheduled-msgs-v2:';

function norm(ownerKey: string): string {
  return (ownerKey || 'default').toLowerCase().trim();
}

export function loadScheduledMessages(ownerKey: string): ScheduledMessageItem[] {
  if (!ownerKey) return [];
  try {
    const raw = localStorage.getItem(`${SCHED_PREFIX}${norm(ownerKey)}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as ScheduledMessageItem[]) : [];
  } catch {
    return [];
  }
}

function saveScheduledMessages(ownerKey: string, list: ScheduledMessageItem[]): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${SCHED_PREFIX}${norm(ownerKey)}`, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function addScheduledMessage(
  ownerKey: string,
  item: Omit<ScheduledMessageItem, 'id' | 'createdAt'>
): ScheduledMessageItem {
  const list = loadScheduledMessages(ownerKey);
  const next: ScheduledMessageItem = {
    ...item,
    id: generateShortId('sched'),
    createdAt: new Date().toISOString(),
  };
  list.push(next);
  list.sort((a, b) => a.sendAtMs - b.sendAtMs);
  saveScheduledMessages(ownerKey, list);
  return next;
}

export function removeScheduledMessage(ownerKey: string, id: string): void {
  const list = loadScheduledMessages(ownerKey).filter((x) => x.id !== id);
  saveScheduledMessages(ownerKey, list);
}

export function getDueScheduledMessages(ownerKey: string): ScheduledMessageItem[] {
  const now = Date.now();
  return loadScheduledMessages(ownerKey).filter((x) => x.sendAtMs <= now);
}

/* ==================== Local Bubble Reminders ==================== */

export interface MessageReminderItem {
  id: string;
  peerId: string;
  peerName: string;
  snippet: string;
  remindAtMs: number;
}

const REMIND_PREFIX = 'cy-msg-reminders-v2:';

export function loadMessageReminders(ownerKey: string): MessageReminderItem[] {
  if (!ownerKey) return [];
  try {
    const raw = localStorage.getItem(`${REMIND_PREFIX}${norm(ownerKey)}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as MessageReminderItem[]) : [];
  } catch {
    return [];
  }
}

function saveMessageReminders(ownerKey: string, list: MessageReminderItem[]): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${REMIND_PREFIX}${norm(ownerKey)}`, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function addMessageReminder(
  ownerKey: string,
  item: Omit<MessageReminderItem, 'id'>
): MessageReminderItem {
  const list = loadMessageReminders(ownerKey);
  const next: MessageReminderItem = { ...item, id: generateShortId('rem') };
  list.push(next);
  list.sort((a, b) => a.remindAtMs - b.remindAtMs);
  saveMessageReminders(ownerKey, list);
  return next;
}

export function removeMessageReminder(ownerKey: string, id: string): void {
  saveMessageReminders(
    ownerKey,
    loadMessageReminders(ownerKey).filter((x) => x.id !== id)
  );
}

export function popDueReminders(ownerKey: string): MessageReminderItem[] {
  const now = Date.now();
  const all = loadMessageReminders(ownerKey);
  const due = all.filter((x) => x.remindAtMs <= now);
  if (due.length > 0) {
    saveMessageReminders(
      ownerKey,
      all.filter((x) => x.remindAtMs > now)
    );
  }
  return due;
}

/* ==================== Personal "Saved Vault" (Note to Self) ==================== */

export interface SavedVaultItem {
  id: string;
  text: string;
  tag: 'note' | 'password' | 'photo' | 'file';
  imageDataUrl?: string;
  fileName?: string;
  createdAt: string;
}

const SAVED_VAULT_PREFIX = 'cy-saved-vault-v2:';

export function loadSavedVaultItems(ownerKey: string): SavedVaultItem[] {
  if (!ownerKey) return [];
  try {
    const raw = localStorage.getItem(`${SAVED_VAULT_PREFIX}${norm(ownerKey)}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as SavedVaultItem[]) : [];
  } catch {
    return [];
  }
}

function saveSavedVaultItems(ownerKey: string, list: SavedVaultItem[]): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${SAVED_VAULT_PREFIX}${norm(ownerKey)}`, JSON.stringify(list));
  } catch {
    // Quota
  }
}

export function addSavedVaultItem(
  ownerKey: string,
  item: Omit<SavedVaultItem, 'id' | 'createdAt'>
): SavedVaultItem {
  const list = loadSavedVaultItems(ownerKey);
  const next: SavedVaultItem = {
    ...item,
    id: generateShortId('vault'),
    createdAt: new Date().toISOString(),
  };
  list.unshift(next);
  saveSavedVaultItems(ownerKey, list.slice(0, 120));
  return next;
}

export function deleteSavedVaultItem(ownerKey: string, id: string): void {
  saveSavedVaultItems(
    ownerKey,
    loadSavedVaultItems(ownerKey).filter((x) => x.id !== id)
  );
}

/* ==================== Voice Note Waveform & Document Formatting ==================== */

export function generateWaveformBars(seedId: string, count = 24): number[] {
  let h = 2166136261;
  for (let i = 0; i < seedId.length; i++) {
    h ^= seedId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    h ^= i + 17;
    h = Math.imul(h, 16777619);
    const val = ((h >>> 0) % 72) + 22; // 22% to 94% height
    bars.push(val);
  }
  return bars;
}

export function formatBytesShort(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function fileExtensionBadge(fileName: string, mime: string): string {
  const extMatch = (fileName || '').match(/\.([a-z0-9]{1,5})$/i);
  if (extMatch) return extMatch[1].toUpperCase();
  if (mime.includes('pdf')) return 'PDF';
  if (mime.includes('zip')) return 'ZIP';
  if (mime.includes('text')) return 'TXT';
  return 'FILE';
}
