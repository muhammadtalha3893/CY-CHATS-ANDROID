// CY-CHATS v1.6 — Encrypted Group Chats, Delivery/Read Receipts (Single/Double/Blue Ticks), and Manual Unread

export const GROUP_PEER_PREFIX = 'group:';
export const CY_SIGNAL_TARGET_ID = '__cy_signal__';

const KNOWN_SILENT_CONTROL_TYPES = new Set([
  'reaction',
  'revoke_msg',
  'revoke_chat',
  'receipt',
  'presence',
  'typing',
  'ack',
  'delivery',
  'read',
  'status',
  'heartbeat',
  'ping',
  'pong',
  'sync',
  'group_meta',
]);

/**
 * Returns true if a parsed JSON payload is a machine/protocol control packet
 * (such as receipts, status pings, presence, or cross-OS metadata packets) that
 * must NEVER be displayed as raw `{type:... status:...}` text to the user.
 */
export function isOpaqueControlJson(parsed: unknown): boolean {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const obj = parsed as Record<string, unknown>;
  const t = typeof obj.type === 'string' ? obj.type.toLowerCase().trim() : '';
  if (t && KNOWN_SILENT_CONTROL_TYPES.has(t)) return true;
  if (obj.target_id === CY_SIGNAL_TARGET_ID) return true;
  // Detect generic cross-OS status/receipt/ack envelopes that have no human text/media
  const hasHumanText =
    (typeof obj.text === 'string' && obj.text.trim().length > 0) ||
    (typeof obj.body === 'string' && obj.body.trim().length > 0) ||
    (typeof obj.message === 'string' && obj.message.trim().length > 0) ||
    (typeof obj.content === 'string' && obj.content.trim().length > 0);
  const hasMediaOrCall =
    Boolean(obj.media) ||
    t === 'call' ||
    t === 'media' ||
    t === 'view_once' ||
    t === 'voice' ||
    t === 'reply' ||
    t === 'group_msg' ||
    t === 'poll' ||
    t === 'burn_text' ||
    t === 'document';
  if (hasHumanText || hasMediaOrCall) return false;
  if (
    'type' in obj ||
    'status' in obj ||
    'client_id' in obj ||
    'clientId' in obj ||
    'up_to' in obj ||
    'cy_sig' in obj ||
    'event' in obj
  ) {
    return true;
  }
  return false;
}

/** Extracts clean human text from a cross-OS JSON payload if present, never raw JSON. */
export function extractHumanTextFromJson(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  for (const key of ['text', 'body', 'message', 'content']) {
    if (typeof obj[key] === 'string' && obj[key].trim().length > 0) {
      return obj[key] as string;
    }
  }
  return null;
}

export function formatLastSeenStatus(lastSeenIso?: string | null): { isOnline: boolean; label: string } | null {
  if (!lastSeenIso) return null;
  const ts = Date.parse(lastSeenIso);
  if (Number.isNaN(ts)) return null;
  const diffMs = Date.now() - ts;
  if (diffMs <= 95_000) {
    return { isOnline: true, label: 'Online' };
  }
  const d = new Date(ts);
  const now = new Date();
  const timePart = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isSameDay) {
    return { isOnline: false, label: `Last seen today at ${timePart}` };
  }
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yest.getFullYear() &&
    d.getMonth() === yest.getMonth() &&
    d.getDate() === yest.getDate();
  if (isYesterday) {
    return { isOnline: false, label: `Last seen yesterday at ${timePart}` };
  }
  const datePart = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { isOnline: false, label: `Last seen ${datePart} at ${timePart}` };
}

export function isGroupChatKey(key: string): boolean {
  return key.startsWith(GROUP_PEER_PREFIX);
}

export function groupIdFromKey(key: string): string {
  return key.startsWith(GROUP_PEER_PREFIX) ? key.slice(GROUP_PEER_PREFIX.length) : key;
}

export function groupKeyFromId(groupId: string): string {
  return `${GROUP_PEER_PREFIX}${groupId}`;
}

/* ==================== 1. Delivery & Read Receipts ==================== */

export interface PeerReceiptState {
  deliveredUpTo: string;
  readUpTo: string;
  lastOnlineAt: string;
}

export type TickStatus = 'sent' | 'delivered' | 'read';

const RECEIPT_SENT_CURSOR_PREFIX = 'cy-rcpt-sent-v1:';

interface ReceiptCursorMap {
  [peerId: string]: { delivered?: string; read?: string };
}

function loadReceiptCursors(ownerKey: string): ReceiptCursorMap {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${RECEIPT_SENT_CURSOR_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ReceiptCursorMap) : {};
  } catch {
    return {};
  }
}

export function getSentReceiptCursor(ownerKey: string, peerId: string, kind: 'delivered' | 'read'): string {
  const map = loadReceiptCursors(ownerKey);
  return map[peerId]?.[kind] || '';
}

export function markReceiptSentCursor(
  ownerKey: string,
  peerId: string,
  kind: 'delivered' | 'read',
  upToIso: string
): void {
  if (!ownerKey || !peerId || !upToIso) return;
  const map = loadReceiptCursors(ownerKey);
  const prev = map[peerId] || {};
  const current = prev[kind] || '';
  if (current && current >= upToIso) return;
  map[peerId] = { ...prev, [kind]: upToIso };
  try {
    localStorage.setItem(`${RECEIPT_SENT_CURSOR_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getMessageTickStatus(
  msgCreatedAt: string,
  receipt: PeerReceiptState | undefined,
  isBrowserOnline: boolean
): TickStatus {
  if (!isBrowserOnline) return 'sent';
  if (!receipt) return 'sent';
  if (receipt.readUpTo && receipt.readUpTo >= msgCreatedAt) return 'read';
  if (receipt.deliveredUpTo && receipt.deliveredUpTo >= msgCreatedAt) return 'delivered';
  return 'sent';
}

export function isPeerRecentlyOnline(receipt: PeerReceiptState | undefined): boolean {
  if (!receipt?.lastOnlineAt) return false;
  const ts = Date.parse(receipt.lastOnlineAt);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= 180_000; // active within last 3 minutes
}

/* ==================== 2. Manual Unread Overrides ==================== */

const MANUAL_UNREAD_PREFIX = 'cy-manual-unread-v1:';

export function loadManualUnreadSet(ownerKey: string): Set<string> {
  if (!ownerKey) return new Set();
  try {
    const raw = localStorage.getItem(`${MANUAL_UNREAD_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function setChatManualUnread(ownerKey: string, chatKey: string, unread: boolean): void {
  if (!ownerKey || !chatKey) return;
  const set = loadManualUnreadSet(ownerKey);
  if (unread) set.add(chatKey);
  else set.delete(chatKey);
  try {
    localStorage.setItem(
      `${MANUAL_UNREAD_PREFIX}${ownerKey.toLowerCase().trim()}`,
      JSON.stringify(Array.from(set))
    );
  } catch {
    // Ignore
  }
}

/* ==================== 3. End-to-End Encrypted Group Chats ==================== */

export interface CyGroupMember {
  id: string;
  name: string;
  username: string;
}

export interface CyGroupRecord {
  id: string;
  name: string;
  members: CyGroupMember[];
  createdBy: string;
  createdAt: string;
  admins?: string[];
  onlyAdminsCanEditInfo?: boolean;
  onlyAdminsCanSend?: boolean;
  leftByMe?: boolean;
  removedByAdmin?: boolean;
  deleted?: boolean;
  lastEventTs?: string;
  hidden?: boolean;
}

export function getGroupAdmins(group: CyGroupRecord): string[] {
  const memberIds = new Set(group.members.map((m) => m.id));
  const raw = Array.isArray(group.admins) && group.admins.length > 0 ? group.admins : [group.createdBy];
  const set = new Set<string>();
  if (group.createdBy && memberIds.has(group.createdBy)) {
    set.add(group.createdBy);
  }
  for (const id of raw) {
    if (id && memberIds.has(id)) set.add(id);
  }
  if (set.size === 0 && group.members.length > 0) {
    set.add(group.members[0].id);
  }
  return Array.from(set);
}

export function isUserGroupCreator(group: CyGroupRecord | null, userId: string): boolean {
  if (!group || !userId) return false;
  return group.createdBy === userId;
}

export function isUserGroupAdmin(group: CyGroupRecord | null, userId: string): boolean {
  if (!group || !userId) return false;
  if (group.leftByMe || group.removedByAdmin || group.deleted) return false;
  return getGroupAdmins(group).includes(userId);
}

export function isUserGroupMember(group: CyGroupRecord | null, userId: string): boolean {
  if (!group || !userId) return false;
  if (group.leftByMe || group.removedByAdmin || group.deleted) return false;
  return group.members.some((m) => m.id === userId);
}

const GROUPS_STORAGE_PREFIX = 'cy-groups-v1:';

export function loadGroupsMap(ownerKey: string): Record<string, CyGroupRecord> {
  if (!ownerKey) return {};
  try {
    const raw = localStorage.getItem(`${GROUPS_STORAGE_PREFIX}${ownerKey.toLowerCase().trim()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, CyGroupRecord>) : {};
  } catch {
    return {};
  }
}

function saveGroupsMap(ownerKey: string, map: Record<string, CyGroupRecord>): void {
  if (!ownerKey) return;
  try {
    localStorage.setItem(`${GROUPS_STORAGE_PREFIX}${ownerKey.toLowerCase().trim()}`, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function getGroupById(ownerKey: string, groupId: string): CyGroupRecord | null {
  const map = loadGroupsMap(ownerKey);
  return map[groupId] || null;
}

export function upsertGroupRecord(
  ownerKey: string,
  incoming: CyGroupRecord,
  sourceTs?: string
): CyGroupRecord {
  const map = loadGroupsMap(ownerKey);
  const existing = map[incoming.id];

  // Never let an older message/meta resurrect a deleted/left/kicked group or stale membership
  if (existing && existing.lastEventTs && sourceTs && sourceTs <= existing.lastEventTs) {
    return existing;
  }
  if (existing?.deleted) {
    return existing;
  }

  const memberById = new Map<string, CyGroupMember>();
  for (const m of existing?.members || []) {
    if (m.id) memberById.set(m.id, m);
  }
  for (const m of incoming.members || []) {
    if (m.id) memberById.set(m.id, m);
  }

  const createdBy = existing?.createdBy || incoming.createdBy || '';
  const mergedAdmins =
    Array.isArray(incoming.admins) && incoming.admins.length > 0
      ? incoming.admins
      : existing?.admins && existing.admins.length > 0
        ? existing.admins
        : createdBy
          ? [createdBy]
          : [];

  const merged: CyGroupRecord = {
    id: incoming.id,
    name: incoming.name || existing?.name || 'Group Chat',
    members: Array.from(memberById.values()),
    createdBy,
    createdAt: existing?.createdAt || incoming.createdAt || new Date().toISOString(),
    admins: mergedAdmins,
    onlyAdminsCanEditInfo:
      incoming.onlyAdminsCanEditInfo !== undefined
        ? incoming.onlyAdminsCanEditInfo
        : existing?.onlyAdminsCanEditInfo !== undefined
          ? existing.onlyAdminsCanEditInfo
          : true,
    onlyAdminsCanSend:
      incoming.onlyAdminsCanSend !== undefined
        ? incoming.onlyAdminsCanSend
        : existing?.onlyAdminsCanSend !== undefined
          ? existing.onlyAdminsCanSend
          : false,
    leftByMe: existing?.leftByMe,
    removedByAdmin: existing?.removedByAdmin,
    deleted: existing?.deleted,
    lastEventTs: existing?.lastEventTs,
    hidden: existing?.hidden ?? false,
  };
  map[merged.id] = merged;
  saveGroupsMap(ownerKey, map);
  return merged;
}

export type GroupAdminAction =
  | 'add_member'
  | 'remove_member'
  | 'promote_admin'
  | 'demote_admin'
  | 'update_settings'
  | 'leave_group'
  | 'delete_group';

export interface GroupAdminEventPayload {
  group_id: string;
  action: GroupAdminAction;
  target_id?: string;
  member?: CyGroupMember;
  name?: string;
  only_admins_edit?: boolean;
  only_admins_send?: boolean;
  members?: CyGroupMember[];
  admins?: string[];
}

/**
 * Applies a verified encrypted group admin/membership event with WhatsApp-style security:
 * - Only verified Admins can add/remove members, promote/demote, change settings, or delete.
 * - The Group Creator can NEVER be removed or demoted by another admin.
 * - Any member may leave the group; if the last admin leaves, the next member is promoted.
 */
export function applyVerifiedGroupEvent(
  ownerKey: string,
  myUserId: string,
  senderId: string,
  eventTs: string,
  evt: GroupAdminEventPayload
): CyGroupRecord | null {
  const map = loadGroupsMap(ownerKey);
  const g = map[evt.group_id];
  if (!g) return null;
  if (g.lastEventTs && eventTs && eventTs < g.lastEventTs) return g;

  const currentAdmins = getGroupAdmins(g);
  const senderIsAdmin = senderId === g.createdBy || currentAdmins.includes(senderId);

  const next: CyGroupRecord = {
    ...g,
    members: [...g.members],
    admins: [...currentAdmins],
    lastEventTs: eventTs || new Date().toISOString(),
  };

  if (evt.action === 'add_member') {
    if (!senderIsAdmin || !evt.member?.id) return g;
    if (!next.members.some((m) => m.id === evt.member!.id)) {
      next.members.push(evt.member);
    }
    if (evt.member.id === myUserId) {
      next.leftByMe = false;
      next.removedByAdmin = false;
      next.hidden = false;
    }
  } else if (evt.action === 'remove_member') {
    if (!senderIsAdmin || !evt.target_id) return g;
    // Creator is protected and cannot be removed by another admin
    if (evt.target_id === next.createdBy && senderId !== next.createdBy) return g;
    next.members = next.members.filter((m) => m.id !== evt.target_id);
    next.admins = (next.admins || []).filter((id) => id !== evt.target_id);
    if (evt.target_id === myUserId) {
      next.removedByAdmin = true;
    }
  } else if (evt.action === 'promote_admin') {
    if (!senderIsAdmin || !evt.target_id) return g;
    if (next.members.some((m) => m.id === evt.target_id) && !(next.admins || []).includes(evt.target_id)) {
      next.admins = [...(next.admins || []), evt.target_id];
    }
  } else if (evt.action === 'demote_admin') {
    if (!senderIsAdmin || !evt.target_id) return g;
    // Creator cannot be demoted by other admins
    if (evt.target_id === next.createdBy) return g;
    next.admins = (next.admins || []).filter((id) => id !== evt.target_id);
  } else if (evt.action === 'update_settings') {
    const canEdit = senderIsAdmin || next.onlyAdminsCanEditInfo === false;
    if (!canEdit) return g;
    if (typeof evt.name === 'string' && evt.name.trim()) {
      next.name = evt.name.trim().slice(0, 64);
    }
    if (senderIsAdmin) {
      if (typeof evt.only_admins_edit === 'boolean') next.onlyAdminsCanEditInfo = evt.only_admins_edit;
      if (typeof evt.only_admins_send === 'boolean') next.onlyAdminsCanSend = evt.only_admins_send;
    }
  } else if (evt.action === 'leave_group') {
    const leaverId = evt.target_id || senderId;
    if (leaverId !== senderId) return g; // Can only leave for yourself
    next.members = next.members.filter((m) => m.id !== leaverId);
    next.admins = (next.admins || []).filter((id) => id !== leaverId);
    if (next.admins.length === 0 && next.members.length > 0) {
      next.admins = [next.members[0].id];
    }
    if (leaverId === myUserId) {
      next.leftByMe = true;
    }
  } else if (evt.action === 'delete_group') {
    if (!senderIsAdmin) return g;
    next.deleted = true;
    next.hidden = true;
  }

  map[next.id] = next;
  saveGroupsMap(ownerKey, map);
  return next;
}

export function deleteGroupPermanentlyLocally(ownerKey: string, groupId: string): void {
  const map = loadGroupsMap(ownerKey);
  if (map[groupId]) {
    map[groupId] = {
      ...map[groupId],
      deleted: true,
      hidden: true,
      lastEventTs: new Date().toISOString(),
    };
    saveGroupsMap(ownerKey, map);
  }
}

export function renameGroupRecord(ownerKey: string, groupId: string, newName: string): CyGroupRecord | null {
  const map = loadGroupsMap(ownerKey);
  const existing = map[groupId];
  if (!existing) return null;
  existing.name = newName.trim() || existing.name;
  map[groupId] = existing;
  saveGroupsMap(ownerKey, map);
  return existing;
}

export function hideGroupLocally(ownerKey: string, groupId: string): void {
  const map = loadGroupsMap(ownerKey);
  if (map[groupId]) {
    map[groupId] = { ...map[groupId], hidden: true };
    saveGroupsMap(ownerKey, map);
  }
}

export function generateGroupId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `grp-${hex}`;
}

const SENDER_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#ef4444'];

export function colorForSenderId(senderId: string): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i++) {
    hash = (hash * 31 + senderId.charCodeAt(i)) >>> 0;
  }
  return SENDER_COLORS[hash % SENDER_COLORS.length];
}
