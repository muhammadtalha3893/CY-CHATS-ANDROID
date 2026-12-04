import { hapticFeedback, initAndroidShell, syncAndroidStatusBar } from './android';
import { ApiError, apiRequest, formatCountdown, withButtonBusy } from './api';
import {
  blobToDataUrl,
  clearProfilePhoto,
  computeAvatarSignature,
  dataUrlToFile,
  getAvatarSyncedVersionForPeer,
  getPeerAvatarUpdatedAt,
  loadPeerAvatar,
  loadProfilePhoto,
  markAvatarSyncedForPeer,
  openProfilePhotoCropEditor,
  recordFriendSinceIfMissing,
  renderAvatarInnerHtml,
  savePeerAvatar,
  saveProfilePhoto,
} from './avatars';
import { createE2eeCallController, type CallMediaKind } from './calls';
import {
  type CanonicalRsaPublicJwk,
  type EncryptedAttachmentMeta,
  type LiveTamperFixture,
  type MessageReactionSummary,
  type StoredMessageRecord,
  type WrappedPrivateKeyBundle,
  computeFingerprint,
  computeSafetyNumber,
  createLiveTamperFixture,
  decryptBinaryMediaBlob,
  decryptMessageEnvelope,
  encryptBinaryMediaFile,
  encryptMessageEnvelope,
  generateAndWrapIdentityKeys,
  truncateToUtf8Bytes,
  unwrapPrivateKey,
  utf8ByteLength,
  verifyLiveTamperCiphertext,
} from './crypto';
import {
  EMOJI_CATEGORIES,
  type EmojiCategoryId,
  filterEmojis,
  QUICK_REACTION_SIX,
} from './emojis';
import {
  APP_LOCK_DELAY_OPTIONS,
  DISAPPEAR_OPTIONS,
  type ActiveVoiceRecorder,
  formatAppLockDelayLabel,
  formatDisappearShort,
  formatDurationMMSS,
  formatTimeRemaining,
  getAppLockDelayMinutes,
  getAutoLockMinutes,
  getDisappearSeconds,
  isAppLaunchLockEnabled,
  loadViewedOnceIds,
  markViewedOnce,
  openQrSafetyScannerModal,
  setAppLockDelayMinutes,
  setAppLaunchLockEnabled,
  setAutoLockMinutes,
  setDisappearSeconds,
  startVoiceNoteRecording,
} from './features';
import {
  type ChatThemeConfig,
  type PresencePrivacyConfig,
  type PresenceVisibility,
  type ProfilePhotoPrivacyConfig,
  type ProfilePhotoVisibility,
  RECEIVER_BUBBLE_COLORS,
  SENDER_BUBBLE_COLORS,
  WALLPAPER_PRESETS,
  applyChatThemeToElement,
  canPeerSeeMyPresence,
  canPeerSeeMyProfilePhoto,
  canSendReadReceiptToPeer,
  formatPhotoPrivacyLabel,
  formatPresencePrivacyLabel,
  isPeerBlocked,
  loadBlockedPeersSet,
  loadGlobalChatTheme,
  loadPeerChatThemeOverride,
  loadPresencePrivacy,
  loadProfilePhotoPrivacy,
  processWallpaperImageFile,
  resolveEffectiveChatTheme,
  saveGlobalChatTheme,
  savePeerChatThemeOverride,
  savePresencePrivacy,
  saveProfilePhotoPrivacy,
  setPeerBlocked,
} from './themes';
import {
  type AutoWipeLimit,
  DECOY_VAULT_CHATS,
  clearDuressPin,
  computeSecurityAudit,
  executeLocalVaultWipe,
  exportEncryptedCyVault,
  getAutoWipeLimit,
  getSecretFolderCode,
  hasDuressPin,
  importEncryptedCyVault,
  isPrivacyCurtainOn,
  isTypingBroadcastEnabled,
  loadBurnedMsgIds,
  loadHiddenChatsSet,
  markBurnMsgBurned,
  matchesDuressPin,
  recordFailedUnlockAttempt,
  resetFailedUnlockAttempts,
  saveDuressPin,
  setAutoWipeLimit,
  setChatHiddenLocked,
  setPrivacyCurtainOn,
  setSecretFolderCode,
  setTypingBroadcastEnabled,
} from './v2Security';
import {
  addMessageReminder,
  addSavedVaultItem,
  addScheduledMessage,
  deleteSavedVaultItem,
  fileExtensionBadge,
  formatBytesShort,
  generateShortId,
  generateWaveformBars,
  getDueScheduledMessages,
  loadSavedVaultItems,
  loadScheduledMessages,
  popDueReminders,
  removeScheduledMessage,
  tallyPollVotes,
} from './v2Messaging';
import {
  CY_SIGNAL_TARGET_ID,
  type CyGroupMember,
  type CyGroupRecord,
  type GroupAdminEventPayload,
  type PeerReceiptState,
  type TickStatus,
  applyVerifiedGroupEvent,
  colorForSenderId,
  deleteGroupPermanentlyLocally,
  extractHumanTextFromJson,
  formatLastSeenStatus,
  generateGroupId,
  getGroupAdmins,
  getGroupById,
  getMessageTickStatus,
  getSentReceiptCursor,
  groupIdFromKey,
  groupKeyFromId,
  hideGroupLocally,
  isGroupChatKey,
  isOpaqueControlJson,
  isUserGroupAdmin,
  isUserGroupCreator,
  isUserGroupMember,
  loadGroupsMap,
  loadManualUnreadSet,
  markReceiptSentCursor,
  setChatManualUnread,
  upsertGroupRecord,
} from './groups';
import { esc, formatShortDate, formatShortTimestamp, ico, initialsFromIdentity } from './icons';
import {
  hideMessageIdsLocally,
  loadHiddenMessageIds,
  loadSeenMap,
  markPeerSeen,
  openMediaPreviewEditor,
} from './mediaEditor';
import {
  type PinEvaluation,
  cacheWrappedBundleLocally,
  clearCachedWrappedBundleLocally,
  evaluateContactPin,
  listPinnedContacts,
  loadCachedWrappedBundle,
  loadPinMap,
  saveContactPin,
} from './pins';
import { renderQrSvg } from './qr';
import {
  type ScreenDefinition,
  buildScreens,
  renderDesignNotesFooterHtml,
  renderEmptyMailboxHtml,
  renderFirstContactModalHtml,
  renderKeyChangeModalHtml,
  renderReauthModalHtml,
  renderWaThreadShellHtml,
} from './screens';
import {
  installAudioUnlock,
  isSoundEnabled,
  playMessageReceivedSound,
  playMessageSentSound,
  setSoundEnabled,
} from './sounds';

type DeviceKeyState = 'locked' | 'unlocked';
type ThemeMode = 'light' | 'dark';
type AuthMode = 'login' | 'signup';
type ContactsTab = 'contacts' | 'requests' | 'add';
type MailFolder = 'inbox' | 'sent' | 'archived';

const THEME_STORAGE_KEY = 'cy-theme';
const REACTION_EMOJIS = QUICK_REACTION_SIX;

interface AcceptedContactItem {
  user_id: string;
  username?: string;
  display_name: string;
  has_keys: boolean;
  key_fingerprint?: string;
  accepted_at?: string;
  created_at?: string;
  created_ts?: string;
  connected_at?: string;
  since?: string;
}

interface PendingContactRequestItem {
  request_id: string;
  user_id: string;
  username?: string;
  display_name: string;
  created_ts: string;
}

interface ActiveRecipientLookup {
  userId: string;
  displayName: string;
  hasKey: boolean;
  publicJwk: CanonicalRsaPublicJwk | null;
  fingerprint: string | null;
  safetyNumber: string | null;
  pin: PinEvaluation | null;
}

interface AppState {
  isDev: boolean;
  theme: ThemeMode;
  authMode: AuthMode;
  contactsTab: ContactsTab;
  focusEmailOnSignIn: boolean;
  openReactionTrayMsgId: string | null;
  lastPoppedReactionKey: string | null;
  authenticated: boolean;
  userId: string;
  username: string;
  email: string;
  displayName: string;
  totpEnrolled: boolean;
  mfaVerified: boolean;
  hasKeys: boolean;
  publicJwk: CanonicalRsaPublicJwk | null;
  wrappedPrivateKey: WrappedPrivateKeyBundle | null;
  ownFingerprint: string | null;
  keyState: DeviceKeyState;
  privateKeyInMemory: CryptoKey | null;
  issuedRecoveryCodes: string[] | null;
  lastRecoveryNotice: string | null;
  folder: MailFolder;
  selectedChatPeerId: string;
  editingMessageId: string | null;
  editingUsername: boolean;
  inbox: StoredMessageRecord[];
  sent: StoredMessageRecord[];
  archived: StoredMessageRecord[];
  messagesLoading: boolean;
  contacts: AcceptedContactItem[];
  incomingRequests: PendingContactRequestItem[];
  outgoingRequests: PendingContactRequestItem[];
  composeRecipientUserIdPrefill: string;
  activeRecipient: ActiveRecipientLookup | null;
  rateLimitUntilMs: number;
}

const G = <T extends Element = HTMLElement>(sel: string): T | null => document.querySelector<T>(sel);

function resolveInitialTheme(): ThemeMode {
  const fromDom = document.documentElement.dataset.theme;
  if (fromDom === 'dark' || fromDom === 'light') {
    return fromDom;
  }
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

async function sha256Prefix24(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input.toLowerCase().trim());
  const buf = new Uint8Array(bytes.byteLength);
  buf.set(bytes);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buf.buffer));
  let hex = '';
  for (let i = 0; i < 12; i++) hex += digest[i].toString(16).padStart(2, '0');
  return hex;
}

async function purgeLegacyBrowserTraces(): Promise<void> {
  const revokedHash = '5db0f02f63d0c08ef61bf16b';
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k) continue;
      // Remove legacy email-keyed v1 pin maps and legacy sb-* keys
      if (k.startsWith('sb-') || k === '__cy_ephemeral_oauth' || k.startsWith('cy_chats_pins_v1:')) {
        localStorage.removeItem(k);
        continue;
      }
      if (k.startsWith('cy_chats_wrapped_key_v1:')) {
        const suffix = k.slice(k.indexOf(':') + 1);
        if ((await sha256Prefix24(suffix)) === revokedHash) {
          localStorage.removeItem(k);
        }
      }
    }
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const sk = sessionStorage.key(i);
      if (sk && sk.startsWith('sb-')) {
        sessionStorage.removeItem(sk);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export function bootCyChats(): void {
  void purgeLegacyBrowserTraces();
  installAudioUnlock();
  const isDev = new URLSearchParams(window.location.search).get('dev') === '1';

  const state: AppState = {
    isDev,
    theme: resolveInitialTheme(),
    authMode: 'login',
    contactsTab: 'contacts',
    focusEmailOnSignIn: false,
    openReactionTrayMsgId: null,
    lastPoppedReactionKey: null,
    authenticated: false,
    userId: '',
    username: '',
    email: '',
    displayName: '',
    totpEnrolled: false,
    mfaVerified: false,
    hasKeys: false,
    publicJwk: null,
    wrappedPrivateKey: null,
    ownFingerprint: null,
    keyState: 'locked',
    privateKeyInMemory: null,
    issuedRecoveryCodes: null,
    lastRecoveryNotice: null,
    folder: 'inbox',
    selectedChatPeerId: '',
    editingMessageId: null,
    editingUsername: false,
    inbox: [],
    sent: [],
    archived: [],
    messagesLoading: false,
    contacts: [],
    incomingRequests: [],
    outgoingRequests: [],
    composeRecipientUserIdPrefill: '',
    activeRecipient: null,
    rateLimitUntilMs: 0,
  };

  // Track outgoing requests by user_id -> display_name to surface live acceptance toast
  const knownOutgoingByUserId = new Map<string, string>();
  let hasHydratedContactsOnce = false;
  // Track known inbox message IDs to pop out sender-username-only notifications on new incoming messages
  const knownInboxMessageIds = new Set<string>();
  let hasHydratedInboxOnce = false;
  const decryptedEditDrafts = new Map<string, string>();
  const decryptedMediaUrlCache = new Map<string, { url: string; mime: string; name: string }>();
  let pendingMediaFile: File | null = null;
  let emojiPickerOpen = false;
  let emojiPickerCategory: EmojiCategoryId = 'all';
  let emojiPickerQuery = '';

  const callController = createE2eeCallController({
    getOwnAuth: () => ({
      authenticated: state.authenticated,
      mfaVerified: state.mfaVerified,
      userId: state.userId,
      publicJwk: state.publicJwk,
      privateKey: state.privateKeyInMemory,
    }),
    isPeerBlocked: (peerUserId: string) => isPeerBlocked(state.userId || state.email, peerUserId),
    lookupContactKey: async (peerUserId: string) => {
      const res = await apiRequest<{
        user_id: string;
        display_name: string;
        has_key: boolean;
        public_jwk: CanonicalRsaPublicJwk | null;
      }>(`/auth/keys?user_id=${encodeURIComponent(peerUserId)}`);
      if (!res.has_key || !res.public_jwk) {
        throw new Error('This contact has not set up their encryption key yet.');
      }
      return { displayName: res.display_name || 'Contact', publicJwk: res.public_jwk };
    },
    onCallHistoryEvent: () => {
      void fetchMessages(true);
    },
    onToast: (msg) => showSuccessToast(msg),
    onError: (msg) => renderInlineError(SCREENS[currentIdx]?.num === 13 ? '#contactsErr' : '#dashBannerInfo', new Error(msg)),
  });

  function showSenderOnlyMessageNotification(senderUsernameRaw: string): void {
    const cleanHandle = senderUsernameRaw.replace(/^@+/, '').trim() || 'contact';
    playMessageReceivedSound(cleanHandle);
    const stack = G('#notifyStack');
    if (stack) {
      const card = document.createElement('div');
      card.className = 'notify-card';
      card.setAttribute('role', 'alert');
      card.innerHTML = `
        <div class="notify-icon">${ico('lock')}</div>
        <div class="notify-body">
          <div class="eyebrow" style="font-size:10px;margin-bottom:2px">NEW ENCRYPTED MESSAGE</div>
          <div style="font-weight:700;font-size:14px;color:var(--ink)">Message received from <span class="mono">@${esc(cleanHandle)}</span></div>
          <div class="tiny muted" style="margin-top:2px">Content hidden — open Messages to decrypt on this device.</div>
          <div style="margin-top:8px">
            <button type="button" class="btn btn-primary btn-sm" data-notify-open style="padding:5px 12px;min-height:30px;font-size:12.5px">Open Messages</button>
          </div>
        </div>
        <button type="button" class="notify-close" data-notify-close aria-label="Dismiss notification">${ico('x')}</button>
      `;
      stack.appendChild(card);

      const dismiss = () => {
        if (card.isConnected) card.remove();
      };
      const autoTimer = window.setTimeout(dismiss, 6500);
      card.querySelector('[data-notify-close]')?.addEventListener('click', () => {
        window.clearTimeout(autoTimer);
        dismiss();
      });
      card.querySelector('[data-notify-open]')?.addEventListener('click', () => {
        window.clearTimeout(autoTimer);
        dismiss();
        state.folder = 'inbox';
        goToScreenNumber(8);
      });
    }

    // Optional OS browser notification — strictly sender @username ONLY, never message text
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try {
        new Notification('CY-CHATS · New message', {
          body: `From @${cleanHandle}`,
          tag: `cy-msg-${Date.now()}`,
        });
      } catch {
        // Ignore browser notification errors
      }
    }
  }

  function applyTheme(mode: ThemeMode, persist = true): void {
    state.theme = mode;
    document.documentElement.dataset.theme = mode;
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        // Ignore storage write errors
      }
    }
    const isDark = mode === 'dark';
    const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    const iconSvg = isDark ? ico('sun') : ico('moon');
    document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.innerHTML = iconSvg;
    });
    void syncAndroidStatusBar(mode);
  }

  const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
  mql?.addEventListener?.('change', (ev) => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved !== 'light' && saved !== 'dark') {
        applyTheme(ev.matches ? 'dark' : 'light', false);
      }
    } catch {
      applyTheme(ev.matches ? 'dark' : 'light', false);
    }
  });

  const SCREENS: ScreenDefinition[] = buildScreens();
  const screensEl = G('#screens')!;
  SCREENS.forEach((s) => {
    const sec = document.createElement('section');
    sec.className = 'screen';
    sec.id = `screen-${s.num}`;
    sec.setAttribute('role', 'region');
    sec.setAttribute('aria-label', s.title);
    sec.innerHTML = s.html;
    screensEl.appendChild(sec);
  });

  const footer = document.createElement('footer');
  footer.className = 'container designnotes';
  footer.innerHTML = renderDesignNotesFooterHtml();
  const backdropEl = G<HTMLElement>('#backdrop')!;
  document.body.insertBefore(footer, backdropEl);

  const mobileNav = document.createElement('nav');
  mobileNav.className = 'mobile-tabbar';
  mobileNav.id = 'mobileBottomNav';
  mobileNav.setAttribute('aria-label', 'Mobile navigation');
  mobileNav.innerHTML = `
    <button type="button" class="m-tab" data-mobile-go="8" aria-label="Chats">
      <span class="m-tab-ico">${ico('chat')}<span class="m-tab-badge" id="mobileChatsBadge" hidden>0</span></span><span>Chats</span>
    </button>
    <button type="button" class="m-tab" data-mobile-go="13" aria-label="Contacts">
      <span class="m-tab-ico">${ico('user')}<span class="m-tab-badge" id="mobileContactsBadge" hidden>0</span></span><span>Contacts</span>
    </button>
    <button type="button" class="m-tab" data-mobile-go="14" aria-label="Security">
      ${ico('shield')}<span>Security</span>
    </button>
  `;
  document.body.insertBefore(mobileNav, backdropEl);

  // Mount fullscreen WhatsApp chat thread directly on document.body (outside .screen)
  // so CSS transforms/animations on .screen NEVER trap position:fixed or collapse height!
  const threadMount = document.createElement('div');
  threadMount.innerHTML = renderWaThreadShellHtml().trim();
  const mountedThreadEl = threadMount.firstElementChild;
  if (mountedThreadEl) {
    document.body.insertBefore(mountedThreadEl, backdropEl);
  }

  // Fullscreen Engaging Vault Lock Screen — ZERO chats or groups previewed until biometric/passphrase succeeds!
  const appLockOverlay = document.createElement('div');
  appLockOverlay.id = 'appLockOverlay';
  appLockOverlay.className = 'wa-app-lock';
  appLockOverlay.hidden = true;
  document.body.insertBefore(appLockOverlay, backdropEl);

  let lastBackgroundedAt = 0;

  function renderAppLockCardHtml(): string {
    const ownerId = state.userId || state.email;
    const ownPhoto = ownerId ? loadProfilePhoto(ownerId) : null;
    const init = initialsFromIdentity(state.displayName, state.email);
    const firstName = (state.displayName || state.username || 'there').split(/\s+/)[0];
    const canBio = Boolean(getCyAndroid()?.hasBiometricEnrollment?.(state.userId));
    return `
      <div class="wa-app-lock-card">
        <div class="wa-app-lock-badge">${ico('shieldCheck')}<span>End-to-End Encrypted Vault</span></div>
        <div class="wa-app-lock-avatar-wrap">
          <div class="wa-app-lock-avatar${ownPhoto ? ' has-photo' : ''}">${renderAvatarInnerHtml(ownPhoto, init)}</div>
          <span class="wa-app-lock-mini-lock">${ico('lock')}</span>
        </div>
        <h2 class="wa-app-lock-title">Welcome back, ${esc(firstName)}</h2>
        <p class="wa-app-lock-sub">Your private chats &amp; groups stay hidden until you verify your identity.</p>
        ${
          canBio
            ? `<button type="button" class="btn btn-primary btn-block wa-app-lock-bio-btn" id="btnAppLockBio">${ico('fingerprint')}<span>Unlock with Fingerprint</span></button>
               <div class="wa-app-lock-divider"><span>or enter your passphrase</span></div>`
            : ''
        }
        <form id="appLockPpForm" class="wa-app-lock-form" autocomplete="off">
          <div class="wa-app-lock-input-wrap">
            <input type="password" id="appLockPpInput" class="wa-app-lock-input" placeholder="Enter your encryption passphrase…" autocomplete="current-password">
            <button type="button" class="wa-app-lock-eye" id="btnAppLockEye" aria-label="Show passphrase">${ico('eye')}</button>
          </div>
          <div id="appLockErr" class="wa-app-lock-err" hidden></div>
          <button type="submit" class="btn ${canBio ? 'btn-ghost' : 'btn-primary'} btn-block" id="btnAppLockSubmit">${ico('lock')}<span>Unlock Chats</span></button>
        </form>
        <div class="wa-app-lock-footer">
          <button type="button" class="wa-app-lock-link" id="btnAppLockForgot">Forgot passphrase?</button>
          <span>·</span>
          <button type="button" class="wa-app-lock-link" id="btnAppLockSignOut">Sign out</button>
        </div>
      </div>
    `;
  }

  function showAppLockScreen(autoPromptBio = true): void {
    if (!state.authenticated || !state.mfaVerified || !state.hasKeys) return;
    if (state.keyState === 'unlocked') {
      setDeviceKeyState('locked', null);
    }
    appLockOverlay.innerHTML = renderAppLockCardHtml();
    appLockOverlay.hidden = false;
    appLockOverlay.style.display = 'flex';
    document.body.classList.add('wa-vault-locked');

    const canBio = Boolean(getCyAndroid()?.hasBiometricEnrollment?.(state.userId));
    const ppInp = G<HTMLInputElement>('#appLockPpInput');
    const errEl = G<HTMLElement>('#appLockErr');
    const submitBtn = G<HTMLButtonElement>('#btnAppLockSubmit');

    G('#btnAppLockBio')?.addEventListener('click', () => {
      if (state.userId) getCyAndroid()?.unlockWithBiometric?.(state.userId);
    });

    G('#btnAppLockEye')?.addEventListener('click', () => {
      if (!ppInp) return;
      ppInp.type = ppInp.type === 'password' ? 'text' : 'password';
    });

    G('#appLockPpForm')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const pp = ppInp?.value || '';
      if (!pp) {
        if (errEl) {
          errEl.textContent = 'Please enter your passphrase.';
          errEl.hidden = false;
        }
        ppInp?.focus();
        return;
      }
      if (!state.wrappedPrivateKey) {
        if (errEl) {
          errEl.textContent = 'Encrypted key bundle is still loading — please wait a second.';
          errEl.hidden = false;
        }
        return;
      }
      if (errEl) errEl.hidden = true;
      await withButtonBusy(submitBtn || null, 'Unlocking…', async () => {
        const ownerKeyLock = state.userId || state.email;
        // 1. Check Duress / Decoy PIN first — opens believable Decoy Inbox hiding all real chats!
        if (ownerKeyLock && (await matchesDuressPin(ownerKeyLock, pp))) {
          decoyVaultMode = true;
          hideAppLockScreen();
          hapticFeedback('tap');
          if (SCREENS[currentIdx]?.num === 8) {
            await renderMailbox(false);
          }
          return;
        }
        try {
          const priv = await unwrapPrivateKey(state.wrappedPrivateKey!, pp);
          decoyVaultMode = false;
          resetFailedUnlockAttempts(ownerKeyLock);
          lastUnlockedPassphrase = pp;
          setDeviceKeyState('unlocked', priv);
          hideAppLockScreen();
          hapticFeedback('success');
          showSuccessToast('Vault unlocked — welcome back!');
          if (SCREENS[currentIdx]?.num === 8) {
            await renderMailbox(Boolean(state.selectedChatPeerId));
          }
        } catch {
          hapticFeedback('warning');
          const failRes = recordFailedUnlockAttempt(ownerKeyLock);
          if (failRes.shouldWipe) {
            executeLocalVaultWipe();
            hideAppLockScreen();
            showErrorToast('Maximum failed attempts reached — local vault wiped.');
            await handleLogout();
            return;
          }
          if (errEl) {
            const rem = failRes.limit > 0 ? ` (${failRes.limit - failRes.attempts} left before auto-wipe)` : '';
            errEl.textContent = `Incorrect passphrase. Please try again.${rem}`;
            errEl.hidden = false;
          }
          ppInp?.select();
        }
      });
    });

    G('#btnAppLockForgot')?.addEventListener('click', () => {
      hideAppLockScreen();
      goToScreenNumber(11);
    });
    G('#btnAppLockSignOut')?.addEventListener('click', () => {
      hideAppLockScreen();
      openConfirmLogoutModal();
    });

    if (autoPromptBio && canBio && state.userId) {
      window.setTimeout(() => {
        if (!appLockOverlay.hidden) {
          getCyAndroid()?.unlockWithBiometric?.(state.userId);
        }
      }, 260);
    } else if (!canBio) {
      window.setTimeout(() => ppInp?.focus(), 140);
    }
  }

  function hideAppLockScreen(): void {
    appLockOverlay.hidden = true;
    appLockOverlay.style.display = 'none';
    document.body.classList.remove('wa-vault-locked');
  }

  function shouldRequireVaultLockOnCurrentScreen(): boolean {
    const curNum = SCREENS[currentIdx]?.num ?? 1;
    // Allow Forgot Passphrase (11) and Replace Keypair (12) without locking the user out
    if (curNum === 11 || curNum === 12) return false;
    return state.authenticated && state.mfaVerified && state.hasKeys && state.keyState !== 'unlocked';
  }

  // Track background pause time for WhatsApp-style "Lock after selected time"
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      lastBackgroundedAt = Date.now();
    } else if (document.visibilityState === 'visible') {
      if (
        isAppLaunchLockEnabled() &&
        state.authenticated &&
        state.mfaVerified &&
        state.hasKeys &&
        state.keyState === 'unlocked' &&
        lastBackgroundedAt > 0
      ) {
        const delayMins = getAppLockDelayMinutes();
        const elapsedMs = Date.now() - lastBackgroundedAt;
        if (delayMins === 0 || elapsedMs >= delayMins * 60_000) {
          showAppLockScreen(true);
        }
      }
      lastBackgroundedAt = 0;
    }
  });

  // Inactivity Auto-Lock Timer (respects App Lock selected time OR legacy Auto-Lock minutes)
  let lastActivityMs = Date.now();
  const bumpActivity = () => {
    lastActivityMs = Date.now();
  };
  document.addEventListener('pointerdown', bumpActivity, { passive: true });
  document.addEventListener('keydown', bumpActivity, { passive: true });
  document.addEventListener('touchstart', bumpActivity, { passive: true });

  window.setInterval(() => {
    const appLockOn = isAppLaunchLockEnabled();
    const delayMins = appLockOn ? getAppLockDelayMinutes() : getAutoLockMinutes();
    if (delayMins <= 0) return;
    if (!state.authenticated || !state.mfaVerified || state.keyState !== 'unlocked') return;
    if (Date.now() - lastActivityMs >= delayMins * 60_000) {
      showAppLockScreen(false);
      showSuccessToast(`Chats locked after ${delayMins} min of inactivity.`);
    }
  }, 15_000);

  // Auto-sweep disappearing messages every 15s while on Screen 8
  window.setInterval(() => {
    if (state.authenticated && state.keyState === 'unlocked' && SCREENS[currentIdx]?.num === 8) {
      if (document.querySelector('[data-has-expiry="1"]')) {
        void renderMailbox(false);
      }
    }
  }, 15_000);

  // Quoted reply, voice recorder, search & audio player state
  interface PendingReplyQuote {
    id: string;
    sender: string;
    preview: string;
  }
  let pendingReply: PendingReplyQuote | null = null;
  let activeVoiceRecorder: ActiveVoiceRecorder | null = null;
  let chatSearchQuery = '';
  let activeAudioEl: HTMLAudioElement | null = null;
  let activeAudioMsgId: string | null = null;
  const peerReceiptMap = new Map<string, PeerReceiptState>();
  const peerLastSeenMap = new Map<string, string>();
  const inFlightReceiptKeys = new Set<string>();
  const lastPresencePingSentAt = new Map<string, number>();

  // CY-CHATS v2.0 State: Decoy Vault, Privacy Curtain Blur, Burn-After-Reading, Typing Indicators, Polls & Voice Speed
  let decoyVaultMode = false;
  let burnAfterReadSeconds: 0 | 10 | 30 | 60 = 0;
  let activeVoiceRate: 1 | 1.5 | 2 = 1;
  const peerTypingStateMap = new Map<string, { activity: 'typing' | 'recording'; at: number }>();
  const lastTypingPingSentAt = new Map<string, number>();
  const pollVotesByPollId = new Map<string, Map<string, { name: string; choices: number[] }>>();
  const activeBurnCountdowns = new Map<string, number>();

  // Restore Privacy Curtain Blur Shield preference immediately
  setPrivacyCurtainOn(isPrivacyCurtainOn());

  function syncPrivacyCurtainButtons(): void {
    const on = isPrivacyCurtainOn();
    [G('#btnPrivacyCurtainChats'), G('#waThreadBlurBtn')].forEach((b) => {
      if (b) {
        b.classList.toggle('is-active-shield', on);
        b.title = on ? 'Privacy Curtain ON — tap to disable blur' : 'Privacy Curtain (Blur Shield)';
      }
    });
  }

  function togglePrivacyCurtain(): void {
    const next = !isPrivacyCurtainOn();
    setPrivacyCurtainOn(next);
    syncPrivacyCurtainButtons();
    hapticFeedback('tap');
    showSuccessToast(
      next ? 'Privacy Curtain ON — hold any message to peek.' : 'Privacy Curtain OFF.'
    );
  }

  function syncBurnBarUi(): void {
    const bar = G<HTMLElement>('#waBurnBar');
    if (!bar) return;
    if (burnAfterReadSeconds <= 0) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    bar.hidden = false;
    bar.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:6px">${ico('flame')}<strong>Burn after reading (${burnAfterReadSeconds}s)</strong> — next message self-destructs once read</span>
      <button type="button" class="icon-btn" id="btnClearBurnMode" style="width:26px;height:26px" aria-label="Turn off burn mode">${ico('x')}</button>
    `;
    G('#btnClearBurnMode')?.addEventListener('click', () => {
      burnAfterReadSeconds = 0;
      syncBurnBarUi();
    });
  }

  async function sendTypingActivitySignal(peerId: string, activity: 'typing' | 'recording'): Promise<void> {
    if (!peerId || isGroupChatKey(peerId) || decoyVaultMode) return;
    if (!navigator.onLine || state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    if (!isTypingBroadcastEnabled(ownerKey)) return;
    const now = Date.now();
    const last = lastTypingPingSentAt.get(`${peerId}:${activity}`) || 0;
    if (now - last < 4500) return;
    lastTypingPingSentAt.set(`${peerId}:${activity}`, now);
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      const payload = JSON.stringify({
        type: 'reaction',
        target_id: CY_SIGNAL_TARGET_ID,
        emoji: '·',
        cy_sig: 'typing',
        activity,
        ts: new Date().toISOString(),
      });
      const env = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 2000,
        reportedTextBytes: 1,
      });
      await apiRequest('/messages', { method: 'POST', body: env });
    } catch {
      // Non-fatal
    }
  }

  async function sendBurnOpenedSignal(peerId: string, targetMsgId: string): Promise<void> {
    if (!peerId || !targetMsgId || isGroupChatKey(peerId)) return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      const payload = JSON.stringify({
        type: 'reaction',
        target_id: CY_SIGNAL_TARGET_ID,
        emoji: '·',
        cy_sig: 'burn_opened',
        burned_msg_id: targetMsgId,
        ts: new Date().toISOString(),
      });
      const env = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 2000,
        reportedTextBytes: 1,
      });
      await apiRequest('/messages', { method: 'POST', body: env });
    } catch {
      // Ignore
    }
  }

  async function sendPollVoteSignal(chatKey: string, pollId: string, choices: number[]): Promise<void> {
    if (!chatKey || !pollId) return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    const targetIds: string[] = [];
    if (isGroupChatKey(chatKey)) {
      const grp = getGroupById(ownerKey, groupIdFromKey(chatKey));
      if (grp) {
        grp.members.forEach((m) => {
          if (m.id && m.id !== state.userId) targetIds.push(m.id);
        });
      }
    } else {
      targetIds.push(chatKey);
    }
    const payload = JSON.stringify({
      type: 'reaction',
      target_id: CY_SIGNAL_TARGET_ID,
      emoji: '·',
      cy_sig: 'poll_vote',
      poll_id: pollId,
      choices,
      voter_name: state.displayName || state.username || 'You',
      ts: new Date().toISOString(),
    });
    // Optimistically update local tally immediately!
    let voters = pollVotesByPollId.get(pollId);
    if (!voters) {
      voters = new Map();
      pollVotesByPollId.set(pollId, voters);
    }
    voters.set(state.userId, { name: state.displayName || 'You', choices });
    void renderMailbox(false);
    await Promise.all(
      targetIds.map(async (uid) => {
        try {
          const peerKey = await getCachedOrFetchPeerKey(uid, false);
          if (!peerKey?.publicJwk) return;
          const env = await encryptMessageEnvelope(payload, uid, peerKey.publicJwk, state.publicJwk!, {
            maxEnvelopeBytes: 2000,
            reportedTextBytes: 1,
          });
          await apiRequest('/messages', { method: 'POST', body: env });
        } catch {
          // Non-fatal
        }
      })
    );
    void fetchMessages(true);
  }

  async function sendEncryptedPoll(chatKey: string, question: string, options: string[], multi: boolean): Promise<void> {
    if (!chatKey || state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    const pollId = generateShortId('poll');
    if (isGroupChatKey(chatKey)) {
      const grp = getGroupById(ownerKey, groupIdFromKey(chatKey));
      if (!grp) return;
      const others = grp.members.filter((m) => m.id && m.id !== state.userId);
      const clientMsgId = generateShortId('gpoll');
      await Promise.all(
        others.map(async (member) => {
          try {
            const peerKey = await getCachedOrFetchPeerKey(member.id, false);
            if (!peerKey?.publicJwk) return;
            const grpPayload = {
              type: 'group_msg',
              group_id: grp.id,
              group_name: grp.name,
              members: grp.members,
              sender_name: state.displayName || state.username || 'Member',
              client_msg_id: clientMsgId,
              text: `📊 Poll: ${question}`,
              poll: { poll_id: pollId, question, options, multi },
            };
            const env = await encryptMessageEnvelope(
              JSON.stringify(grpPayload),
              member.id,
              peerKey.publicJwk,
              state.publicJwk!,
              { maxEnvelopeBytes: 3800, reportedTextBytes: 10 }
            );
            await apiRequest('/messages', { method: 'POST', body: env });
          } catch {
            // Skip member
          }
        })
      );
    } else {
      const peerKey = await getCachedOrFetchPeerKey(chatKey, false);
      if (!peerKey?.publicJwk) throw new Error('Recipient has no encryption key yet.');
      const payload = JSON.stringify({
        type: 'poll',
        poll_id: pollId,
        question,
        options,
        multi,
        text: `📊 Poll: ${question}`,
      });
      const env = await encryptMessageEnvelope(payload, chatKey, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 3800,
        reportedTextBytes: 10,
      });
      await apiRequest('/messages', { method: 'POST', body: env });
    }
    hapticFeedback('success');
    playMessageSentSound();
    void fetchMessages(true);
  }

  async function sendEncryptedDocumentFile(file: File): Promise<void> {
    const peerId = state.selectedChatPeerId;
    if (!peerId || state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    if (file.size > 3 * 1024 * 1024) {
      renderInlineError('#waThreadErr', new Error('Encrypted document must be 3 MB or smaller.'));
      return;
    }
    const ownerKey = state.userId || state.email;
    const enc = await encryptBinaryMediaFile(file);
    const mime = file.type || 'application/octet-stream';
    if (isGroupChatKey(peerId)) {
      const grp = getGroupById(ownerKey, groupIdFromKey(peerId));
      if (!grp) return;
      const others = grp.members.filter((m) => m.id && m.id !== state.userId);
      const clientMsgId = generateShortId('gdoc');
      await Promise.all(
        others.map(async (member) => {
          try {
            const peerKey = await getCachedOrFetchPeerKey(member.id, false);
            if (!peerKey?.publicJwk) return;
            const up = await apiRequest<{ blob_id: string }>('/media', {
              method: 'POST',
              body: { to_user_id: member.id, ciphertext_b64: enc.ciphertextB64 },
            });
            const meta: EncryptedAttachmentMeta = {
              blob_id: up.blob_id,
              mime,
              name: file.name,
              size: file.size,
              file_key: enc.fileKeyB64,
              file_iv: enc.fileIvB64,
            };
            const grpPayload = {
              type: 'group_msg',
              group_id: grp.id,
              group_name: grp.name,
              members: grp.members,
              sender_name: state.displayName || state.username || 'Member',
              client_msg_id: clientMsgId,
              text: `📄 ${file.name}`,
              document: true,
              media: meta,
            };
            const env = await encryptMessageEnvelope(
              JSON.stringify(grpPayload),
              member.id,
              peerKey.publicJwk,
              state.publicJwk!,
              { maxEnvelopeBytes: 3800, reportedTextBytes: 10, mediaBlobId: up.blob_id }
            );
            await apiRequest('/messages', { method: 'POST', body: env });
          } catch {
            // Skip unreachable member
          }
        })
      );
    } else {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) throw new Error('Recipient has no encryption key yet.');
      const up = await apiRequest<{ blob_id: string }>('/media', {
        method: 'POST',
        body: { to_user_id: peerId, ciphertext_b64: enc.ciphertextB64 },
      });
      const meta: EncryptedAttachmentMeta = {
        blob_id: up.blob_id,
        mime,
        name: file.name,
        size: file.size,
        file_key: enc.fileKeyB64,
        file_iv: enc.fileIvB64,
      };
      const payload = JSON.stringify({
        type: 'document',
        text: `📄 ${file.name}`,
        media: meta,
      });
      const env = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 3800,
        reportedTextBytes: 10,
        mediaBlobId: up.blob_id,
      });
      await apiRequest('/messages', { method: 'POST', body: env });
    }
    hapticFeedback('success');
    playMessageSentSound();
    showSuccessToast(`Encrypted file "${file.name}" sent!`);
    void fetchMessages(true);
  }

  // Background 10-second engine for Scheduled Encrypted Messages & Local Message Reminders
  let schedulerRunning = false;
  window.setInterval(() => {
    if (schedulerRunning || !state.authenticated || !state.mfaVerified || decoyVaultMode) return;
    const ownerKey = state.userId || state.email;
    if (!ownerKey) return;

    // 1. Fire any due local message reminders
    const dueRems = popDueReminders(ownerKey);
    for (const rem of dueRems) {
      showSuccessToast(`⏰ Reminder (${rem.peerName}): ${rem.snippet}`);
      try {
        getCyAndroid()?.showMessageNotification?.(`Reminder · ${rem.peerName}`, rem.snippet);
      } catch {
        // Ignore
      }
    }

    // 2. Dispatch any due scheduled encrypted messages when vault is unlocked
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk || !navigator.onLine) {
      return;
    }
    const dueMsgs = getDueScheduledMessages(ownerKey);
    if (dueMsgs.length === 0) return;
    schedulerRunning = true;
    void (async () => {
      try {
        for (const sm of dueMsgs) {
          removeScheduledMessage(ownerKey, sm.id);
          try {
            if (isGroupChatKey(sm.peerId)) {
              const grp = getGroupById(ownerKey, groupIdFromKey(sm.peerId));
              if (grp) {
                const others = grp.members.filter((m) => m.id && m.id !== state.userId);
                const cmid = generateShortId('gsched');
                await Promise.all(
                  others.map(async (m) => {
                    const pk = await getCachedOrFetchPeerKey(m.id, false);
                    if (!pk?.publicJwk) return;
                    const env = await encryptMessageEnvelope(
                      JSON.stringify({
                        type: 'group_msg',
                        group_id: grp.id,
                        group_name: grp.name,
                        members: grp.members,
                        sender_name: state.displayName || state.username || 'Member',
                        client_msg_id: cmid,
                        text: sm.text,
                      }),
                      m.id,
                      pk.publicJwk,
                      state.publicJwk!,
                      { maxEnvelopeBytes: 3800, reportedTextBytes: Math.max(1, utf8ByteLength(sm.text)) }
                    );
                    await apiRequest('/messages', { method: 'POST', body: env });
                  })
                );
              }
            } else {
              const pk = await getCachedOrFetchPeerKey(sm.peerId, false);
              if (pk?.publicJwk) {
                const env = await encryptMessageEnvelope(
                  sm.text,
                  sm.peerId,
                  pk.publicJwk,
                  state.publicJwk!,
                  { maxEnvelopeBytes: 2400, reportedTextBytes: Math.max(1, utf8ByteLength(sm.text)) }
                );
                await apiRequest('/messages', { method: 'POST', body: env });
              }
            }
            showSuccessToast(`⏰ Scheduled message sent to ${sm.peerName}!`);
          } catch {
            // Skip failed item
          }
        }
        void fetchMessages(true);
      } finally {
        schedulerRunning = false;
      }
    })();
  }, 10_000);

  function recordPeerLastSeen(peerId: string, iso: string): void {
    if (!peerId || !iso || peerId === state.userId) return;
    const prev = peerLastSeenMap.get(peerId);
    if (!prev || iso > prev) {
      peerLastSeenMap.set(peerId, iso);
    }
  }

  function renderTickIconHtml(status: TickStatus): string {
    if (status === 'read') {
      return `<span class="wa-tick is-read" title="Seen (blue double tick)">${ico('checkDouble')}</span>`;
    }
    if (status === 'delivered') {
      return `<span class="wa-tick is-delivered" title="Delivered (recipient online)">${ico('checkDouble')}</span>`;
    }
    return `<span class="wa-tick is-sent" title="Sent">${ico('check')}</span>`;
  }

  // Sends receipts & presence inside Web-Safe `type: "reaction"` with `target_id: "__cy_signal__"`
  // so Windows/Mac/Web CY-CHATS browsers silently hide it with ZERO raw JSON ever displayed!
  async function sendSilentReceipt(peerId: string, status: 'delivered' | 'read', upToIso: string): Promise<void> {
    if (!peerId || !upToIso || isGroupChatKey(peerId)) return;
    if (!navigator.onLine) return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    const isContact = state.contacts.some((c) => c.user_id === peerId);
    if (status === 'read' && !canSendReadReceiptToPeer(ownerKey, peerId, isContact)) return;
    const alreadySent = getSentReceiptCursor(ownerKey, peerId, status);
    if (alreadySent && alreadySent >= upToIso) return;
    const flightKey = `${peerId}:${status}:${upToIso}`;
    if (inFlightReceiptKeys.has(flightKey)) return;
    inFlightReceiptKeys.add(flightKey);
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      const allowPresence = canPeerSeeMyPresence(ownerKey, peerId, isContact);
      const payload = JSON.stringify({
        type: 'reaction',
        target_id: CY_SIGNAL_TARGET_ID,
        emoji: '·',
        cy_sig: 'receipt',
        status,
        up_to: upToIso,
        online_ts: allowPresence ? new Date().toISOString() : undefined,
      });
      const envelope = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 2000,
        reportedTextBytes: 1,
      });
      await apiRequest('/messages', { method: 'POST', body: envelope });
      markReceiptSentCursor(ownerKey, peerId, status, upToIso);
      if (status === 'read') {
        markReceiptSentCursor(ownerKey, peerId, 'delivered', upToIso);
      }
    } catch {
      // Non-fatal — retry automatically on next sync
    } finally {
      inFlightReceiptKeys.delete(flightKey);
    }
  }

  async function sendPresencePing(peerId: string): Promise<void> {
    if (!peerId || isGroupChatKey(peerId)) return;
    if (!navigator.onLine || document.visibilityState !== 'visible') return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    const isContact = state.contacts.some((c) => c.user_id === peerId);
    if (!canPeerSeeMyPresence(ownerKey, peerId, isContact)) return;
    const now = Date.now();
    const lastSent = lastPresencePingSentAt.get(peerId) || 0;
    if (now - lastSent < 55_000) return;
    lastPresencePingSentAt.set(peerId, now);
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      const payload = JSON.stringify({
        type: 'reaction',
        target_id: CY_SIGNAL_TARGET_ID,
        emoji: '·',
        cy_sig: 'presence',
        ts: new Date().toISOString(),
      });
      const envelope = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 2000,
        reportedTextBytes: 1,
      });
      await apiRequest('/messages', { method: 'POST', body: envelope });
    } catch {
      // Ignore transient failure
    }
  }

  // Periodic online presence heartbeat while viewing an active 1:1 chat thread
  window.setInterval(() => {
    if (
      state.authenticated &&
      state.mfaVerified &&
      state.keyState === 'unlocked' &&
      state.selectedChatPeerId &&
      !isGroupChatKey(state.selectedChatPeerId) &&
      document.visibilityState === 'visible'
    ) {
      void sendPresencePing(state.selectedChatPeerId);
    }
  }, 60_000);

  const inFlightAvatarSyncPeers = new Set<string>();
  const inFlightPeerAvatarFetches = new Set<string>();

  async function syncOwnProfilePhotoToPeer(peerId: string, force = false): Promise<void> {
    if (!peerId || peerId === state.userId || isGroupChatKey(peerId)) return;
    if (!navigator.onLine) return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const ownerKey = state.userId || state.email;
    const ownPhoto = loadProfilePhoto(ownerKey);
    const isContact = state.contacts.some((c) => c.user_id === peerId);
    const allowed = Boolean(ownPhoto) && canPeerSeeMyProfilePhoto(ownerKey, peerId, isContact);
    const targetSig = allowed ? computeAvatarSignature(ownPhoto) : 'none';
    const prevSent = getAvatarSyncedVersionForPeer(ownerKey, peerId);
    if (!force && prevSent === targetSig) return;
    if (!force && !prevSent && targetSig === 'none') return;
    if (inFlightAvatarSyncPeers.has(peerId)) return;
    inFlightAvatarSyncPeers.add(peerId);
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      let payloadObj: Record<string, unknown>;
      if (allowed && ownPhoto) {
        const avatarFile = dataUrlToFile(ownPhoto, 'profile-avatar.jpg');
        const enc = await encryptBinaryMediaFile(avatarFile);
        const upRes = await apiRequest<{ blob_id: string }>('/media', {
          method: 'POST',
          body: {
            to_user_id: peerId,
            ciphertext_b64: enc.ciphertextB64,
          },
        });
        payloadObj = {
          type: 'reaction',
          target_id: CY_SIGNAL_TARGET_ID,
          emoji: '·',
          cy_sig: 'avatar_sync',
          version: targetSig,
          updated_at: new Date().toISOString(),
          media: {
            blob_id: upRes.blob_id,
            mime: avatarFile.type,
            name: avatarFile.name,
            size: avatarFile.size,
            file_key: enc.fileKeyB64,
            file_iv: enc.fileIvB64,
          },
        };
      } else {
        payloadObj = {
          type: 'reaction',
          target_id: CY_SIGNAL_TARGET_ID,
          emoji: '·',
          cy_sig: 'avatar_sync',
          avatar_cleared: true,
          version: 'none',
          updated_at: new Date().toISOString(),
        };
      }
      const env = await encryptMessageEnvelope(
        JSON.stringify(payloadObj),
        peerId,
        peerKey.publicJwk,
        state.publicJwk,
        { maxEnvelopeBytes: 2400, reportedTextBytes: 1 }
      );
      await apiRequest('/messages', { method: 'POST', body: env });
      markAvatarSyncedForPeer(ownerKey, peerId, targetSig);
    } catch {
      // Retry next sync
    } finally {
      inFlightAvatarSyncPeers.delete(peerId);
    }
  }

  async function syncOwnProfilePhotoToAllContacts(force = false): Promise<void> {
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const targets = state.contacts.filter((c) => c.has_keys && c.user_id !== state.userId).map((c) => c.user_id);
    for (const pid of targets) {
      await syncOwnProfilePhotoToPeer(pid, force);
    }
  }

  async function ingestPeerAvatarSyncSignal(
    senderId: string,
    updatedAt: string,
    cleared: boolean,
    mediaMeta?: EncryptedAttachmentMeta | null
  ): Promise<void> {
    const ownerKey = state.userId || state.email;
    if (!ownerKey || !senderId || senderId === state.userId) return;
    const prevTs = getPeerAvatarUpdatedAt(ownerKey, senderId);
    if (prevTs && updatedAt && updatedAt <= prevTs) return;
    if (cleared || !mediaMeta?.blob_id) {
      savePeerAvatar(ownerKey, senderId, null, updatedAt);
      return;
    }
    const fetchKey = `${senderId}:${mediaMeta.blob_id}`;
    if (inFlightPeerAvatarFetches.has(fetchKey)) return;
    inFlightPeerAvatarFetches.add(fetchKey);
    try {
      const res = await apiRequest<{ ciphertext_b64: string }>(`/media?id=${encodeURIComponent(mediaMeta.blob_id)}`);
      const blob = await decryptBinaryMediaBlob(res.ciphertext_b64, mediaMeta.file_key, mediaMeta.file_iv, mediaMeta.mime);
      const dataUrl = await blobToDataUrl(blob);
      savePeerAvatar(ownerKey, senderId, dataUrl, updatedAt);
      renderContactsDom();
      void renderMailbox(false);
    } catch {
      // Non-fatal
    } finally {
      inFlightPeerAvatarFetches.delete(fetchKey);
    }
  }

  async function sendViewOnceOpenedSignal(peerId: string, targetMsgId: string): Promise<void> {
    if (!peerId || !targetMsgId || isGroupChatKey(peerId)) return;
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey?.publicJwk) return;
      const payload = JSON.stringify({
        type: 'reaction',
        target_id: CY_SIGNAL_TARGET_ID,
        emoji: '·',
        cy_sig: 'view_once_opened',
        opened_msg_id: targetMsgId,
        ts: new Date().toISOString(),
      });
      const env = await encryptMessageEnvelope(payload, peerId, peerKey.publicJwk, state.publicJwk, {
        maxEnvelopeBytes: 2000,
        reportedTextBytes: 1,
      });
      await apiRequest('/messages', { method: 'POST', body: env });
    } catch {
      // Ignore
    }
  }

  async function sendGroupMetaToMembers(group: CyGroupRecord): Promise<void> {
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const targets = group.members.filter((m) => m.id && m.id !== state.userId);
    const admins = getGroupAdmins(group);
    const payload = JSON.stringify({
      type: 'reaction',
      target_id: CY_SIGNAL_TARGET_ID,
      emoji: '·',
      cy_sig: 'group_meta',
      group_id: group.id,
      name: group.name,
      members: group.members,
      admins,
      only_admins_edit: group.onlyAdminsCanEditInfo !== false,
      only_admins_send: Boolean(group.onlyAdminsCanSend),
      created_by: group.createdBy,
      created_at: group.createdAt,
    });
    await Promise.all(
      targets.map(async (member) => {
        try {
          const peerKey = await getCachedOrFetchPeerKey(member.id, false);
          if (!peerKey?.publicJwk) return;
          const env = await encryptMessageEnvelope(payload, member.id, peerKey.publicJwk, state.publicJwk!, {
            maxEnvelopeBytes: 3800,
            reportedTextBytes: 1,
          });
          await apiRequest('/messages', { method: 'POST', body: env });
        } catch {
          // Skip member if temporarily missing keys
        }
      })
    );
  }

  async function sendGroupAdminEvent(
    group: CyGroupRecord,
    evt: GroupAdminEventPayload,
    extraRecipientIds: string[] = []
  ): Promise<void> {
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) return;
    const recipientIds = new Set<string>([
      ...group.members.map((m) => m.id),
      ...extraRecipientIds,
    ]);
    recipientIds.delete(state.userId);
    const payload = JSON.stringify({
      type: 'reaction',
      target_id: CY_SIGNAL_TARGET_ID,
      emoji: '·',
      cy_sig: 'group_event',
      ...evt,
      ts: new Date().toISOString(),
    });
    await Promise.all(
      Array.from(recipientIds).map(async (uid) => {
        if (!uid) return;
        try {
          const peerKey = await getCachedOrFetchPeerKey(uid, false);
          if (!peerKey?.publicJwk) return;
          const env = await encryptMessageEnvelope(payload, uid, peerKey.publicJwk, state.publicJwk!, {
            maxEnvelopeBytes: 3800,
            reportedTextBytes: 1,
          });
          await apiRequest('/messages', { method: 'POST', body: env });
        } catch {
          // Non-fatal
        }
      })
    );
  }

  // Long-press on any chat row in Chats list -> opens Quick Actions (Mark Read/Unread, Archive, Delete) without opening chat!
  let chatRowLongPressTimer: number | undefined;
  let chatRowLongPressFired = false;
  document.addEventListener(
    'touchstart',
    (ev) => {
      const row = (ev.target as HTMLElement | null)?.closest<HTMLElement>('.wa-chat-row-shell');
      if (!row || !row.dataset.chatKey) return;
      chatRowLongPressFired = false;
      const cKey = row.dataset.chatKey;
      const cName = row.dataset.chatName || 'Chat';
      const cUnread = row.dataset.chatUnread === '1';
      window.clearTimeout(chatRowLongPressTimer);
      chatRowLongPressTimer = window.setTimeout(() => {
        chatRowLongPressFired = true;
        hapticFeedback('tap');
        openChatRowActionsModal(cKey, cName, cUnread);
      }, 480);
    },
    { passive: true }
  );
  const cancelChatRowLongPress = () => {
    window.clearTimeout(chatRowLongPressTimer);
  };
  document.addEventListener('touchmove', cancelChatRowLongPress, { passive: true });
  document.addEventListener('touchend', cancelChatRowLongPress, { passive: true });
  document.addEventListener('touchcancel', cancelChatRowLongPress, { passive: true });

  window.addEventListener('online', () => {
    if (state.authenticated && state.mfaVerified) {
      void fetchMessages(true);
      void renderMailbox(false);
    }
  });
  window.addEventListener('offline', () => {
    if (state.authenticated && state.mfaVerified) {
      void renderMailbox(false);
    }
  });

  function renderReplyBar(): void {
    const host = G('#waReplyBarHost');
    if (!host) return;
    if (!pendingReply) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = `<div class="wa-reply-bar">
      <div class="wa-reply-bar-accent"></div>
      <div class="wa-reply-bar-body">
        <div class="wa-reply-bar-sender">Replying to ${esc(pendingReply.sender)}</div>
        <div class="wa-reply-bar-text">${esc(pendingReply.preview)}</div>
      </div>
      <button type="button" class="icon-btn" id="waCancelReplyBtn" aria-label="Cancel reply" style="width:30px;height:30px">${ico('x')}</button>
    </div>`;
    G('#waCancelReplyBtn')?.addEventListener('click', () => {
      pendingReply = null;
      renderReplyBar();
    });
  }

  function startReplyToMessage(msgId: string): void {
    const snap = lastMessageSnapshots.get(msgId);
    if (!snap) return;
    const sender = snap.isSentByMe ? 'You' : snap.peerName;
    const preview = snap.isMedia
      ? snap.displayText || 'Photo / Video'
      : snap.displayText
        ? snap.displayText.slice(0, 90)
        : 'Encrypted message';
    pendingReply = { id: msgId, sender, preview };
    closeModal();
    renderReplyBar();
    G<HTMLTextAreaElement>('#waThreadInput')?.focus();
  }

  function syncComposerMicSendButton(): void {
    const ta = G<HTMLTextAreaElement>('#waThreadInput');
    const btn = G<HTMLButtonElement>('#waThreadSendBtn');
    if (!btn) return;
    const hasText = Boolean((ta?.value || '').trim()) || Boolean(threadPendingMedia);
    btn.dataset.composerMode = hasText ? 'send' : 'mic';
    btn.innerHTML = hasText ? ico('send') : ico('mic');
    btn.setAttribute('aria-label', hasText ? 'Send encrypted message' : 'Record voice note');
    btn.title = hasText ? 'Send' : 'Record voice note';
  }

  function syncVoiceRecBarUi(recording: boolean): void {
    const recBar = G<HTMLElement>('#waVoiceRecBar');
    const compBar = G<HTMLElement>('#waComposerBarMain');
    if (recBar) {
      recBar.hidden = !recording;
      recBar.style.display = recording ? 'flex' : 'none';
    }
    if (compBar) {
      compBar.hidden = recording;
      compBar.style.display = recording ? 'none' : 'flex';
    }
  }

  // Swipe-to-reply gesture on chat bubbles inside #waThreadMessages
  let swipeBubbleEl: HTMLElement | null = null;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeDx = 0;
  let swipeTracking = false;

  document.addEventListener(
    'touchstart',
    (ev) => {
      if (ev.touches.length !== 1 || selectMode || !state.selectedChatPeerId) {
        swipeBubbleEl = null;
        return;
      }
      const b = (ev.target as HTMLElement | null)?.closest<HTMLElement>('.wa-bubble[data-popout-msg]');
      if (!b) {
        swipeBubbleEl = null;
        return;
      }
      swipeBubbleEl = b;
      swipeStartX = ev.touches[0].clientX;
      swipeStartY = ev.touches[0].clientY;
      swipeDx = 0;
      swipeTracking = false;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchmove',
    (ev) => {
      if (!swipeBubbleEl || ev.touches.length !== 1) return;
      const dx = ev.touches[0].clientX - swipeStartX;
      const dy = ev.touches[0].clientY - swipeStartY;
      if (!swipeTracking) {
        if (dx > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          swipeTracking = true;
        } else if (Math.abs(dy) > 12) {
          swipeBubbleEl = null;
          return;
        }
      }
      if (swipeTracking && dx > 0) {
        swipeDx = Math.min(68, dx * 0.72);
        swipeBubbleEl.style.transform = `translateX(${Math.round(swipeDx)}px)`;
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    () => {
      if (!swipeBubbleEl) return;
      const el = swipeBubbleEl;
      const dx = swipeDx;
      swipeBubbleEl = null;
      swipeDx = 0;
      swipeTracking = false;
      el.style.transform = '';
      if (dx >= 46 && el.dataset.popoutMsg) {
        hapticFeedback('tap');
        startReplyToMessage(el.dataset.popoutMsg);
      }
    },
    { passive: true }
  );

  // Pull-to-refresh floating Material indicator
  const ptrIndicator = document.createElement('div');
  ptrIndicator.id = 'ptrIndicator';
  ptrIndicator.className = 'ptr-indicator';
  ptrIndicator.setAttribute('aria-hidden', 'true');
  ptrIndicator.innerHTML = `<span class="ptr-spinner">${ico('refresh')}</span><span class="ptr-label">Pull to refresh</span>`;
  document.body.insertBefore(ptrIndicator, backdropEl);

  // Shared hidden profile photo picker
  const profilePhotoInput = document.createElement('input');
  profilePhotoInput.type = 'file';
  profilePhotoInput.id = 'profilePhotoInput';
  profilePhotoInput.accept = 'image/*';
  profilePhotoInput.hidden = true;
  document.body.appendChild(profilePhotoInput);

  function triggerProfilePhotoPicker(): void {
    profilePhotoInput.value = '';
    profilePhotoInput.click();
  }

  profilePhotoInput.addEventListener('change', () => {
    const file = profilePhotoInput.files?.[0];
    if (!file) return;
    const ownerId = state.userId || state.email;
    if (!ownerId) return;
    if (!file.type.startsWith('image/')) {
      showErrorToast('Please select a JPG, PNG, or WebP image.');
      return;
    }
    openProfilePhotoCropEditor({
      sourceFile: file,
      openModal,
      closeModal,
      onSave: (croppedDataUrl) => {
        saveProfilePhoto(ownerId, croppedDataUrl);
        syncAllBoundUi();
        renderContactsDom();
        void syncOwnProfilePhotoToAllContacts(true);
        hapticFeedback('success');
        showSuccessToast('Profile photo saved & syncing to contacts!');
      },
    });
  });

  let manualRefreshRunning = false;
  async function runManualRefresh(source: 'chats' | 'contacts' | 'pull' = 'chats'): Promise<void> {
    if (manualRefreshRunning || !state.authenticated || !state.mfaVerified) return;
    manualRefreshRunning = true;
    const msgBtn = G<HTMLButtonElement>('#refreshMsgs');
    const dirBtn = G<HTMLButtonElement>('#refreshContacts');
    msgBtn?.classList.add('is-spinning');
    dirBtn?.classList.add('is-spinning');
    ptrIndicator.classList.add('refreshing');
    hapticFeedback('tap');
    try {
      await Promise.all([fetchMessages(false), fetchContactsData(false)]);
      if (SCREENS[currentIdx]?.num === 8) {
        await renderMailbox(false);
      }
      if (source === 'contacts') {
        showSuccessToast('Contacts refreshed.');
      } else {
        showSuccessToast('Chats refreshed.');
      }
    } catch {
      showErrorToast('Refresh failed — check your connection.');
    } finally {
      manualRefreshRunning = false;
      msgBtn?.classList.remove('is-spinning');
      dirBtn?.classList.remove('is-spinning');
      ptrIndicator.classList.remove('refreshing', 'visible', 'ready');
      ptrIndicator.style.transform = '';
    }
  }

  // Pull-to-refresh + Horizontal swipe between main tabs (Chats <-> Contacts <-> Security)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchMode: 'none' | 'pull' | 'swipe' = 'none';
  let pullDistance = 0;
  const MAIN_TABS_ORDER = [8, 13, 14];

  document.addEventListener(
    'touchstart',
    (ev) => {
      if (ev.touches.length !== 1) return;
      if (document.body.classList.contains('in-wa-thread') || backdropEl.classList.contains('open')) {
        touchMode = 'none';
        return;
      }
      const target = ev.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [data-no-swipe]')) {
        touchMode = 'none';
        return;
      }
      const curNum = SCREENS[currentIdx]?.num ?? 1;
      if (!MAIN_TABS_ORDER.includes(curNum)) {
        touchMode = 'none';
        return;
      }
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
      pullDistance = 0;
      touchMode = 'none';
    },
    { passive: true }
  );

  document.addEventListener(
    'touchmove',
    (ev) => {
      if (ev.touches.length !== 1 || manualRefreshRunning) return;
      if (document.body.classList.contains('in-wa-thread') || backdropEl.classList.contains('open')) return;
      const curNum = SCREENS[currentIdx]?.num ?? 1;
      if (!MAIN_TABS_ORDER.includes(curNum)) return;

      const dx = ev.touches[0].clientX - touchStartX;
      const dy = ev.touches[0].clientY - touchStartY;

      if (touchMode === 'none') {
        if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          touchMode = 'swipe';
        } else if (dy > 14 && window.scrollY <= 2 && Math.abs(dy) > Math.abs(dx) * 1.3) {
          touchMode = 'pull';
        }
      }

      if (touchMode === 'pull' && dy > 0 && window.scrollY <= 2) {
        pullDistance = Math.min(115, dy * 0.55);
        ptrIndicator.classList.add('visible');
        ptrIndicator.style.transform = `translate(-50%, ${Math.round(pullDistance - 52)}px)`;
        const label = ptrIndicator.querySelector<HTMLElement>('.ptr-label');
        const ready = pullDistance >= 58;
        ptrIndicator.classList.toggle('ready', ready);
        if (label) label.textContent = ready ? 'Release to refresh' : 'Pull to refresh';
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    (ev) => {
      const curNum = SCREENS[currentIdx]?.num ?? 1;
      if (touchMode === 'pull') {
        const shouldRefresh = pullDistance >= 58;
        touchMode = 'none';
        pullDistance = 0;
        if (shouldRefresh) {
          ptrIndicator.style.transform = 'translate(-50%, 14px)';
          const label = ptrIndicator.querySelector<HTMLElement>('.ptr-label');
          if (label) label.textContent = 'Refreshing…';
          void runManualRefresh('pull');
        } else {
          ptrIndicator.classList.remove('visible', 'ready');
          ptrIndicator.style.transform = '';
        }
        return;
      }

      if (touchMode === 'swipe' && ev.changedTouches.length === 1 && MAIN_TABS_ORDER.includes(curNum)) {
        const dx = ev.changedTouches[0].clientX - touchStartX;
        const dy = ev.changedTouches[0].clientY - touchStartY;
        touchMode = 'none';
        if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          const tabIdx = MAIN_TABS_ORDER.indexOf(curNum);
          // Natural WhatsApp / Android ViewPager swipe:
          // drag finger left (dx < 0) -> slide rightwards to next tab (Chats -> Contacts -> Security)
          // drag finger right (dx > 0) -> slide leftwards to previous tab (Security -> Contacts -> Chats)
          if (dx < 0 && tabIdx < MAIN_TABS_ORDER.length - 1) {
            hapticFeedback('tap');
            pendingSlideDir = 'right';
            goToScreenNumber(MAIN_TABS_ORDER[tabIdx + 1]);
          } else if (dx > 0 && tabIdx > 0) {
            hapticFeedback('tap');
            pendingSlideDir = 'left';
            goToScreenNumber(MAIN_TABS_ORDER[tabIdx - 1]);
          }
        }
        return;
      }
      touchMode = 'none';
    },
    { passive: true }
  );

  let pendingSlideDir: 'none' | 'left' | 'right' = 'none';

  mobileNav.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-mobile-go]');
    if (!btn) return;
    const targetNum = Number(btn.dataset.mobileGo);
    if (!Number.isNaN(targetNum)) {
      hapticFeedback('tap');
      if (targetNum === 8) state.selectedChatPeerId = '';
      goToScreenNumber(targetNum);
    }
  });

  applyTheme(state.theme, false);

  if (state.isDev) {
    const switcherEl = document.createElement('nav');
    switcherEl.className = 'switcher';
    switcherEl.id = 'switcher';
    switcherEl.setAttribute('aria-label', 'Developer screen switcher');
    switcherEl.innerHTML = `
      <div class="sw-head">
        <strong>Screens (dev)</strong>
        <div class="sw-arrows" style="display:flex;gap:5px">
          <button id="swPrev" aria-label="Previous screen" title="Previous (←)">‹</button>
          <button id="swNext" aria-label="Next screen" title="Next (→)">›</button>
          <button class="sw-toggle" id="swToggle" aria-label="Collapse screen switcher" title="Collapse">–</button>
        </div>
      </div>
      <div class="sw-body" id="swBody"></div>
    `;
    document.body.insertBefore(switcherEl, backdropEl);

    const swBody = switcherEl.querySelector<HTMLElement>('#swBody')!;
    SCREENS.forEach((s, idx) => {
      const b = document.createElement('button');
      b.className = 'sw-item';
      b.dataset.idx = String(idx);
      b.innerHTML = `<span class="num">${String(s.num).padStart(2, '0')}</span><span>${esc(s.title)}</span>`;
      b.addEventListener('click', () => showByIndex(idx, true));
      swBody.appendChild(b);
    });
    const hint = document.createElement('div');
    hint.className = 'sw-hint';
    hint.textContent = '← → to move · number keys 1–9 · Esc closes dialogs';
    swBody.appendChild(hint);

    G('#swPrev')?.addEventListener('click', () => showByIndex(currentIdx - 1, true));
    G('#swNext')?.addEventListener('click', () => showByIndex(currentIdx + 1, true));
    G('#swToggle')?.addEventListener('click', () => {
      switcherEl.classList.toggle('collapsed');
      const t = G('#swToggle');
      if (t) t.textContent = switcherEl.classList.contains('collapsed') ? '+' : '–';
    });

    document.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && target.matches('input,textarea,select')) return;
      if (G('#backdrop')?.classList.contains('open')) return;
      if (e.key === 'ArrowLeft') showByIndex(currentIdx - 1, true);
      else if (e.key === 'ArrowRight') showByIndex(currentIdx + 1, true);
      else if (/^[1-9]$/.test(e.key)) {
        const n = parseInt(e.key, 10);
        const idx = SCREENS.findIndex((s) => s.num === n);
        if (idx >= 0) showByIndex(idx, true);
      } else if (e.key === '0') {
        const idx = SCREENS.findIndex((s) => s.num === 10);
        if (idx >= 0) showByIndex(idx, true);
      }
    });
  }

  /* ============== Toast (ONLY called on real succeeded actions) ============== */
  let toastTimer: number | undefined;
  function showSuccessToast(msg: string): void {
    const t = G('#toast');
    if (!t) return;
    hapticFeedback('success');
    t.innerHTML = `${ico('check')}<span>${esc(msg)}</span>`;
    t.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => t.classList.remove('show'), 3600);
  }

  function showErrorToast(msg: string): void {
    const t = G('#toast');
    if (!t) return;
    hapticFeedback('warning');
    t.innerHTML = `${ico('warn')}<span>${esc(msg)}</span>`;
    t.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => t.classList.remove('show'), 4200);
  }

  /* ============== Modal ============== */
  let lastFocus: HTMLElement | null = null;
  function openModal(html: string): void {
    const bd = G('#backdrop');
    const box = G('#modalBox');
    if (!bd || !box) return;
    box.innerHTML = html;
    bd.classList.add('open');
    lastFocus = document.activeElement as HTMLElement | null;
    const first = box.querySelector<HTMLElement>('button,input,a');
    first?.focus();
    tickRings();
  }

  function closeModal(): void {
    const bd = G('#backdrop');
    if (!bd) return;
    bd.classList.remove('open');
    lastFocus?.focus?.();
  }

  G('#backdrop')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement)?.id === 'backdrop') closeModal();
  });

  document.addEventListener('keydown', (e) => {
    const bd = G('#backdrop');
    if (!bd || !bd.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const box = G('#modalBox');
      if (!box) return;
      const focusable = Array.from(
        box.querySelectorAll<HTMLElement>('button,input,a,[tabindex]:not([tabindex="-1"])')
      ).filter((el) => !(el as HTMLButtonElement).disabled && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-close-modal]')) closeModal();
  });

  /* ============== Real-time 30-second TOTP countdown ring ============== */
  const CIRC = 119.4;
  function tickRings(): void {
    const nowSec = Date.now() / 1000;
    const elapsed = nowSec % 30;
    const frac = elapsed / 30;
    const remain = Math.max(1, Math.ceil(30 - elapsed));
    document.querySelectorAll<SVGCircleElement>('.ring .prog').forEach((c) => {
      c.setAttribute('stroke-dashoffset', (CIRC * frac).toFixed(2));
    });
    document.querySelectorAll<HTMLElement>('[data-ring-txt]').forEach((el) => {
      el.textContent = `New code in ${remain}s`;
    });
  }
  window.setInterval(tickRings, 500);
  tickRings();

  /* ============== Real 429 Rate-Limit Countdown Rendering ============== */
  const activeRateTargets = new Map<HTMLElement, number>();
  function renderInlineError(containerSel: string, err: unknown): void {
    const container = G(containerSel);
    if (!container) return;

    if (err instanceof ApiError && err.status === 429) {
      const seconds = err.retryAfter && err.retryAfter > 0 ? err.retryAfter : 60;
      const untilMs = Date.now() + seconds * 1000;
      state.rateLimitUntilMs = untilMs;
      activeRateTargets.set(container, untilMs);
      updateRateLimitNodes();
      return;
    }

    activeRateTargets.delete(container);
    const msg = err instanceof Error ? err.message : String(err || 'Operation failed.');
    container.innerHTML = `<div class="alert danger" style="margin-bottom:16px">${ico('warn')}<span>${esc(msg)}</span></div>`;
  }

  function clearInlineError(containerSel: string): void {
    const container = G(containerSel);
    if (!container) return;
    activeRateTargets.delete(container);
    container.innerHTML = '';
  }

  function updateRateLimitNodes(): void {
    const now = Date.now();
    for (const [el, untilMs] of activeRateTargets.entries()) {
      if (!el.isConnected) {
        activeRateTargets.delete(el);
        continue;
      }
      const remSec = Math.ceil((untilMs - now) / 1000);
      if (remSec <= 0) {
        activeRateTargets.delete(el);
        el.innerHTML = '';
      } else {
        el.innerHTML = `<div class="alert caution" style="margin-bottom:16px">${ico('clockm')}<span>Too many attempts — try again in <span class="mono">${formatCountdown(remSec)}</span>.</span></div>`;
      }
    }

    const globalRl = G('#globalRateLimitStatus');
    if (globalRl) {
      const rem = Math.ceil((state.rateLimitUntilMs - now) / 1000);
      if (rem > 0) {
        globalRl.innerHTML = `<div class="alert caution">${ico('clockm')}<span>Too many attempts — try again in <span class="mono">${formatCountdown(rem)}</span>.</span></div>`;
      }
    }
  }
  window.setInterval(updateRateLimitNodes, 1000);

  /* ============== Native Android Biometric & Background Sync Bridge ============== */
  interface CyAndroidNative {
    isBiometricAvailable?: () => boolean;
    hasBiometricEnrollment?: (userId: string) => boolean;
    enrollBiometric?: (userId: string, passphrase: string) => void;
    unlockWithBiometric?: (userId: string) => void;
    clearBiometric?: (userId: string) => void;
    startBackgroundSync?: (userId: string) => void;
    stopBackgroundSync?: () => void;
    openBatterySettings?: () => void;
    getAppIconDisguise?: () => string;
    setAppIconDisguise?: (mode: string) => boolean;
    showMessageNotification?: (title: string, body: string) => void;
  }

  function getCyAndroid(): CyAndroidNative | null {
    try {
      const b = (window as unknown as { CyAndroid?: CyAndroidNative }).CyAndroid;
      return b && typeof b === 'object' ? b : null;
    } catch {
      return null;
    }
  }

  let lastUnlockedPassphrase = '';

  function computeTotalUnseenIncoming(): number {
    if (!state.authenticated || !state.userId) return 0;
    const ownerKey = state.userId || state.email;
    const seenMap = loadSeenMap(ownerKey);
    const localHidden = loadHiddenMessageIds(ownerKey);
    let unseen = 0;
    for (const m of state.inbox) {
      if (m.sender_id === state.userId || localHidden.has(m.id)) continue;
      const seenTs = seenMap[m.sender_id.toLowerCase().trim()];
      if (!seenTs || m.created_at > seenTs) {
        unseen += 1;
      }
    }
    return unseen;
  }

  (window as unknown as { __cyBiometricCallback?: (res: any) => void }).__cyBiometricCallback = (
    res: { ok?: boolean; action?: string; passphrase?: string; error?: string }
  ) => {
    if (!res) return;
    if (res.action === 'enroll') {
      if (res.ok) {
        hapticFeedback('success');
        showSuccessToast('Fingerprint / Biometric Unlock enabled!');
        syncAllBoundUi();
        if (backdropEl.classList.contains('open') && G('#accBiometricBtn')) {
          openAccountSheetModal();
        }
      } else if (res.error) {
        showErrorToast(res.error);
      }
      return;
    }
    if (res.action === 'unlock') {
      if (res.ok && res.passphrase) {
        hideAppLockScreen();
        void handleUnlockPrivateKey(res.passphrase);
      } else if (res.error && !res.error.toLowerCase().includes('cancel')) {
        showErrorToast(res.error);
      }
    }
  };

  /* ============== Single Source of Truth for Device Key State ============== */
  function setDeviceKeyState(nextState: DeviceKeyState, unlockedKey: CryptoKey | null): void {
    state.keyState = unlockedKey ? nextState : 'locked';
    state.privateKeyInMemory = state.keyState === 'unlocked' ? unlockedKey : null;
    if (state.keyState !== 'unlocked') {
      lastUnlockedPassphrase = '';
    }
    syncAllBoundUi();
  }

  function syncAllBoundUi(): void {
    const isUnlocked = state.keyState === 'unlocked' && state.privateKeyInMemory !== null;

    document.querySelectorAll<HTMLElement>('[data-key-unlock-chip]').forEach((chip) => {
      chip.classList.toggle('is-locked', !isUnlocked);
      chip.classList.toggle('is-unlocked', isUnlocked);
      if (chip.classList.contains('key-status-btn')) {
        chip.innerHTML = isUnlocked ? ico('shieldCheck') : ico('lock');
        chip.setAttribute(
          'title',
          isUnlocked ? 'Key unlocked — tap to view your fingerprint' : 'Key locked — tap to unlock'
        );
      }
    });

    const lockedBanner = G<HTMLElement>('#lockedBanner');
    if (lockedBanner) {
      lockedBanner.style.display = isUnlocked ? 'none' : 'block';
    }

    const bioBtn = G<HTMLButtonElement>('#bioUnlockBtn');
    const lockSub = G<HTMLElement>('#waLockSubLabel');
    const nativeBio = getCyAndroid();
    const bioEnrolled =
      Boolean(state.authenticated && state.userId && nativeBio?.hasBiometricEnrollment?.(state.userId));
    if (bioBtn) {
      bioBtn.style.display = !isUnlocked && bioEnrolled ? 'inline-flex' : 'none';
    }
    if (lockSub) {
      lockSub.textContent = bioEnrolled
        ? 'Tap fingerprint icon or enter passphrase'
        : 'Key locked locally · AES-256-GCM';
    }

    const chatsBadge = G<HTMLElement>('#mobileChatsBadge');
    if (chatsBadge) {
      const unseen = computeTotalUnseenIncoming();
      chatsBadge.textContent = unseen > 99 ? '99+' : String(unseen);
      chatsBadge.hidden = unseen <= 0;
    }

    const mobBadge = G<HTMLElement>('#mobileContactsBadge');
    if (mobBadge) {
      const n = state.incomingRequests.length;
      mobBadge.textContent = n > 99 ? '99+' : String(n);
      mobBadge.hidden = n <= 0;
    }

    const initials = state.authenticated ? initialsFromIdentity(state.displayName, state.email) : '--';
    const ownPhoto = state.authenticated ? loadProfilePhoto(state.userId || state.email) : null;
    document.querySelectorAll<HTMLElement>('[data-user-avatar]').forEach((av) => {
      av.innerHTML = renderAvatarInnerHtml(ownPhoto, initials);
      av.classList.toggle('has-photo', Boolean(ownPhoto));
      av.title = state.authenticated ? state.displayName || state.username || 'Account' : 'Not signed in';
    });

    const welcomeH2 = G('#dashWelcomeTitle');
    if (welcomeH2) {
      const firstName = state.displayName ? state.displayName.split(/\s+/)[0] : '';
      welcomeH2.textContent = state.authenticated && firstName ? `Welcome back, ${firstName}` : 'Welcome back';
    }

    const statAcc = G('#statAccountEmail');
    if (statAcc) {
      statAcc.textContent = state.authenticated
        ? state.username
          ? `@${state.username}`
          : state.email
        : 'Not signed in';
    }
    const statRec = G('#statReceivedCount');
    if (statRec) statRec.textContent = String(state.inbox.length);
    const statSent = G('#statSentCount');
    if (statSent) statSent.textContent = String(state.sent.length);
    const tabArchCnt = G('#tabArchivedCount');
    if (tabArchCnt) {
      tabArchCnt.textContent = state.archived.length > 0 ? `(${state.archived.length})` : '';
    }

    document.querySelectorAll<HTMLElement>('[data-own-fingerprint]').forEach((el) => {
      el.textContent = state.ownFingerprint || 'Not yet generated';
    });

    const recoveryNoticeEl = G('#dashBannerInfo');
    if (recoveryNoticeEl) {
      recoveryNoticeEl.innerHTML = state.lastRecoveryNotice
        ? `<div class="alert info" style="margin-bottom:18px">${ico('info')}<span>${esc(state.lastRecoveryNotice)}</span></div>`
        : '';
    }
  }

  /* ============== Screen Navigation & Auth Guards ============== */
  let currentIdx = 0;

  function resolveRequiredScreenForSession(): number {
    if (!state.authenticated) return 1;
    if (!state.totpEnrolled) return 3;
    if (!state.mfaVerified) return 4;
    if (state.issuedRecoveryCodes && state.issuedRecoveryCodes.length > 0) return 6;
    if (!state.hasKeys) return 7;
    return 8;
  }

  function goToScreenNumber(screenNum: number, bypassGuard = false): void {
    let targetNum = screenNum;
    if (!bypassGuard && !state.isDev) {
      const publicScreens = new Set([1, 2, 14]);
      if (!state.authenticated && !publicScreens.has(targetNum)) {
        targetNum = 2;
      } else if (state.authenticated) {
        if (!state.totpEnrolled && targetNum !== 3 && targetNum !== 14) {
          targetNum = 3;
        } else if (state.totpEnrolled && !state.mfaVerified && targetNum !== 4 && targetNum !== 5) {
          targetNum = 4;
        } else if (state.issuedRecoveryCodes && state.issuedRecoveryCodes.length > 0 && targetNum !== 6) {
          targetNum = 6;
        } else if (state.mfaVerified && !state.hasKeys && targetNum !== 7 && targetNum !== 6 && targetNum !== 14) {
          targetNum = 7;
        }
      }
    }
    const idx = SCREENS.findIndex((s) => s.num === targetNum);
    if (idx >= 0) showByIndex(idx, bypassGuard);
  }

  function showByIndex(idx: number, _fromSwitcher = false): void {
    currentIdx = (idx + SCREENS.length) % SCREENS.length;
    const slideDir = pendingSlideDir;
    pendingSlideDir = 'none';
    document.querySelectorAll<HTMLElement>('.screen').forEach((el, i) => {
      const isNowActive = i === currentIdx;
      el.classList.remove('slide-in-right', 'slide-in-left');
      el.classList.toggle('active', isNowActive);
      if (isNowActive && slideDir === 'right') {
        el.classList.add('slide-in-right');
      } else if (isNowActive && slideDir === 'left') {
        el.classList.add('slide-in-left');
      }
    });
    document.querySelectorAll<HTMLElement>('.sw-item').forEach((el, i) => {
      el.classList.toggle('on', i === currentIdx);
    });
    const num = SCREENS[currentIdx].num;
    // Keep Security screen clean (CIA Triad only — no congested design notes footer)
    footer.style.display = 'none';
    const appTabScreens = new Set([8, 9, 10, 11, 12, 13, 14]);
    const inOpenThread = num === 8 && Boolean(state.selectedChatPeerId);
    const showMobTabs = appTabScreens.has(num) && !inOpenThread;
    mobileNav.classList.toggle('visible', showMobTabs);
    document.body.classList.toggle('has-mobile-tabbar', showMobTabs);
    document.body.classList.toggle('in-wa-thread', inOpenThread);
    mobileNav.querySelectorAll<HTMLButtonElement>('[data-mobile-go]').forEach((btn) => {
      const target = Number(btn.dataset.mobileGo);
      const active =
        target === num ||
        (target === 8 && (num === 9 || num === 10 || num === 11 || num === 12));
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
    closeModal();
    window.scrollTo({ top: 0, behavior: 'auto' });
    syncAllBoundUi();
    if (shouldRequireVaultLockOnCurrentScreen()) {
      if (appLockOverlay.hidden) showAppLockScreen(true);
    } else if (!appLockOverlay.hidden) {
      hideAppLockScreen();
    }
    void onEnterScreen(num);
    const activeSw = document.querySelector<HTMLElement>('.sw-item.on');
    activeSw?.scrollIntoView({ block: 'nearest' });
  }

  function setContactsTab(tab: ContactsTab): void {
    state.contactsTab = tab;
    document.querySelectorAll<HTMLButtonElement>('[data-contacts-tab]').forEach((btn) => {
      const on = btn.dataset.contactsTab === tab;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const pContacts = G('#contactsPaneContacts');
    const pReqs = G('#contactsPaneRequests');
    const pAdd = G('#contactsPaneAdd');
    if (pContacts) pContacts.style.display = tab === 'contacts' ? 'block' : 'none';
    if (pReqs) pReqs.style.display = tab === 'requests' ? 'block' : 'none';
    if (pAdd) pAdd.style.display = tab === 'add' ? 'block' : 'none';
  }

  // Delegated handlers
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const themeBtn = target.closest<HTMLButtonElement>('[data-theme-toggle]');
    if (themeBtn) {
      e.preventDefault();
      applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
      return;
    }

    const pickPhotoBtn = target.closest<HTMLElement>('[data-pick-profile-photo]');
    if (pickPhotoBtn) {
      e.preventDefault();
      triggerProfilePhotoPicker();
      return;
    }

    const aboutContactBtn = target.closest<HTMLElement>('[data-about-contact]');
    if (aboutContactBtn && aboutContactBtn.dataset.aboutContact) {
      e.preventDefault();
      openContactAboutModal(aboutContactBtn.dataset.aboutContact);
      return;
    }

    const chatActionsBtn = target.closest<HTMLElement>('[data-chat-actions]');
    if (chatActionsBtn && chatActionsBtn.dataset.chatActions) {
      e.preventDefault();
      e.stopPropagation();
      openChatRowActionsModal(
        chatActionsBtn.dataset.chatActions,
        chatActionsBtn.dataset.chatName || 'Chat',
        chatActionsBtn.dataset.chatUnread === '1'
      );
      return;
    }

    const callChoiceBtn = target.closest<HTMLElement>('[data-call-choice]');
    if (callChoiceBtn && callChoiceBtn.dataset.callChoice) {
      e.preventDefault();
      openCallChoiceModal(callChoiceBtn.dataset.callChoice);
      return;
    }

    const jumpMsgBtn = target.closest<HTMLElement>('[data-jump-msg]');
    if (jumpMsgBtn && jumpMsgBtn.dataset.jumpMsg) {
      e.preventDefault();
      const targetId = jumpMsgBtn.dataset.jumpMsg;
      const peerId = jumpMsgBtn.dataset.jumpPeer || '';
      const highlightTarget = () => {
        const bubble = document.querySelector<HTMLElement>(`[data-popout-msg="${CSS.escape(targetId)}"]`);
        if (bubble) {
          bubble.scrollIntoView({ behavior: 'smooth', block: 'center' });
          bubble.classList.add('wa-bubble-flash');
          window.setTimeout(() => bubble.classList.remove('wa-bubble-flash'), 1400);
        }
      };
      if (peerId && state.selectedChatPeerId !== peerId) {
        openChatThread(peerId);
        window.setTimeout(highlightTarget, 260);
      } else {
        highlightTarget();
      }
      return;
    }

    const voBtn = target.closest<HTMLElement>('[data-open-view-once]');
    if (voBtn && voBtn.dataset.openViewOnce) {
      e.preventDefault();
      const mid = voBtn.dataset.openViewOnce;
      const url = voBtn.dataset.voUrl || '';
      const blobId = voBtn.dataset.voBlob || '';
      const senderId = voBtn.dataset.voSender || '';
      const isVid = voBtn.dataset.voVideo === '1';
      const cap = voBtn.dataset.voCaption || '';
      if (!url) return;
      const ownerKey = state.userId || state.email;
      markViewedOnce(ownerKey, mid);
      if (senderId && senderId !== state.userId) {
        void sendViewOnceOpenedSignal(senderId, mid);
      }
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('lock')}<span>View-Once ${isVid ? 'Video' : 'Photo'}</span></div>
        <div class="wa-media-edit-stage">
          ${
            isVid
              ? `<video class="wa-media-edit-video" src="${esc(url)}" controls autoplay playsinline></video>`
              : `<img class="wa-media-edit-canvas" src="${esc(url)}" alt="View once media">`
          }
        </div>
        ${cap ? `<div style="font-size:14px;margin:8px 0">${esc(cap)}</div>` : ''}
        <div class="tiny muted" style="margin-bottom:10px">Protected by FLAG_SECURE · This media is wiped permanently once closed.</div>
        <button type="button" class="btn btn-primary btn-block" id="btnCloseViewOnce">Close &amp; wipe</button>
      `);
      const finishVo = () => {
        if (blobId) {
          const cached = decryptedMediaUrlCache.get(blobId);
          if (cached) {
            try {
              URL.revokeObjectURL(cached.url);
            } catch {
              // Ignore
            }
            decryptedMediaUrlCache.delete(blobId);
          }
        }
        closeModal();
        void renderMailbox(false);
      };
      G('#btnCloseViewOnce')?.addEventListener('click', finishVo);
      return;
    }

    const voSentBtn = target.closest<HTMLElement>('[data-vo-sent-info]');
    if (voSentBtn) {
      e.preventDefault();
      showSuccessToast('View-once media can only be opened once by the recipient.');
      return;
    }

    // Duress / Decoy Vault believable chat viewer
    const decoyBtn = target.closest<HTMLElement>('[data-decoy-open]');
    if (decoyBtn && decoyBtn.dataset.decoyOpen) {
      e.preventDefault();
      const dc = DECOY_VAULT_CHATS.find((d) => d.id === decoyBtn.dataset.decoyOpen);
      if (dc) {
        openModal(`
          <div id="modalTitle" class="sheet-title">${ico('chat')}<span>${esc(dc.name)}</span></div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">
            ${dc.messages
              .map(
                (dm) => `<div style="align-self:${dm.out ? 'flex-end' : 'flex-start'};background:${dm.out ? 'var(--brand-soft)' : 'var(--bg-soft)'};padding:8px 12px;border-radius:12px;max-width:85%">
                  <div style="font-size:14px">${esc(dm.text)}</div>
                  <div class="tiny muted" style="text-align:right;margin-top:2px">${esc(dm.time)}</div>
                </div>`
              )
              .join('')}
          </div>
          <button type="button" class="btn btn-ghost btn-block" data-close-modal>Close</button>
        `);
      }
      return;
    }

    // Encrypted Poll live voting
    const pollOptBtn = target.closest<HTMLButtonElement>('[data-poll-vote]');
    if (pollOptBtn && pollOptBtn.dataset.pollVote) {
      e.preventDefault();
      e.stopPropagation();
      const pollId = pollOptBtn.dataset.pollVote;
      const optIdx = Number(pollOptBtn.dataset.pollOpt || '0');
      const isMulti = pollOptBtn.dataset.pollMulti === '1';
      const curVoters = pollVotesByPollId.get(pollId);
      const prevChoices = curVoters?.get(state.userId)?.choices || [];
      let nextChoices: number[];
      if (isMulti) {
        nextChoices = prevChoices.includes(optIdx)
          ? prevChoices.filter((x) => x !== optIdx)
          : [...prevChoices, optIdx];
      } else {
        nextChoices = prevChoices.includes(optIdx) ? [] : [optIdx];
      }
      hapticFeedback('tap');
      if (state.selectedChatPeerId) {
        void sendPollVoteSignal(state.selectedChatPeerId, pollId, nextChoices);
      }
      return;
    }

    // Burn-After-Reading secret text reveal & self-destruct countdown!
    const burnBtn = target.closest<HTMLButtonElement>('[data-burn-reveal]');
    if (burnBtn && burnBtn.dataset.burnReveal) {
      e.preventDefault();
      e.stopPropagation();
      const mid = burnBtn.dataset.burnReveal;
      const secs = Math.max(5, Number(burnBtn.dataset.burnSecs || '15'));
      const senderId = burnBtn.dataset.burnSender || '';
      const secretText = burnBtn.dataset.burnText || '';
      const ownerKeyNow = state.userId || state.email;
      if (activeBurnCountdowns.has(mid)) return;

      const boxEl = document.querySelector<HTMLElement>(`[data-burn-box="${CSS.escape(mid)}"]`);
      if (!boxEl) return;
      hapticFeedback('tap');
      let remaining = secs;
      const renderRevealed = () => {
        boxEl.innerHTML = `<div class="wa-burn-revealed">
          <div class="wa-burn-countdown">${ico('flame')}<span>Self-destructing in <strong>${remaining}s</strong></span></div>
          <div class="wa-bubble-text">${esc(secretText)}</div>
        </div>`;
      };
      renderRevealed();
      const tid = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          window.clearInterval(tid);
          activeBurnCountdowns.delete(mid);
          markBurnMsgBurned(ownerKeyNow, mid);
          if (senderId && senderId !== state.userId) {
            void sendBurnOpenedSignal(senderId, mid);
          }
          boxEl.innerHTML = `<div class="wa-burn-pill is-burned">${ico('flame')}<span>Message burned &amp; wiped</span></div>`;
          hapticFeedback('warning');
        } else {
          renderRevealed();
        }
      }, 1000);
      activeBurnCountdowns.set(mid, tid);
      return;
    }

    // Voice Note Playback Speed Cycle (1x -> 1.5x -> 2x)
    const speedBtn = target.closest<HTMLButtonElement>('[data-voice-speed]');
    if (speedBtn) {
      e.preventDefault();
      e.stopPropagation();
      activeVoiceRate = activeVoiceRate === 1 ? 1.5 : activeVoiceRate === 1.5 ? 2 : 1;
      if (activeAudioEl) activeAudioEl.playbackRate = activeVoiceRate;
      document.querySelectorAll<HTMLButtonElement>('[data-voice-speed]').forEach((b) => {
        b.textContent = `${activeVoiceRate}×`;
      });
      hapticFeedback('tap');
      return;
    }

    // Voice Note Interactive 24-Bar Waveform Tap-to-Seek
    const seekEl = target.closest<HTMLElement>('[data-voice-seek]');
    if (seekEl && seekEl.dataset.voiceSeek) {
      e.preventDefault();
      e.stopPropagation();
      const mid = seekEl.dataset.voiceSeek;
      const rect = seekEl.getBoundingClientRect();
      const ratio = rect.width > 0 ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
      if (activeAudioEl && activeAudioMsgId === mid && Number.isFinite(activeAudioEl.duration) && activeAudioEl.duration > 0) {
        activeAudioEl.currentTime = ratio * activeAudioEl.duration;
      } else {
        const playBtnForMsg = document.querySelector<HTMLButtonElement>(`[data-voice-toggle="${CSS.escape(mid)}"]`);
        playBtnForMsg?.click();
      }
      return;
    }

    const voiceBtn = target.closest<HTMLButtonElement>('[data-voice-toggle]');
    if (voiceBtn && voiceBtn.dataset.voiceToggle) {
      e.preventDefault();
      const mid = voiceBtn.dataset.voiceToggle;
      const url = voiceBtn.dataset.voiceUrl || '';
      if (!url) return;
      const resetAllVoiceButtons = () => {
        document.querySelectorAll<HTMLButtonElement>('[data-voice-toggle]').forEach((b) => {
          b.innerHTML = ico('play');
          b.classList.remove('playing');
        });
      };
      if (activeAudioEl && activeAudioMsgId === mid) {
        if (activeAudioEl.paused) {
          activeAudioEl.playbackRate = activeVoiceRate;
          activeAudioEl
            .play()
            .then(() => {
              voiceBtn.innerHTML = ico('pause');
              voiceBtn.classList.add('playing');
            })
            .catch(() => {
              showErrorToast('Unable to resume voice note audio.');
            });
        } else {
          activeAudioEl.pause();
          voiceBtn.innerHTML = ico('play');
          voiceBtn.classList.remove('playing');
        }
        return;
      }
      if (activeAudioEl) {
        activeAudioEl.pause();
        activeAudioEl = null;
      }
      resetAllVoiceButtons();
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      audio.playbackRate = activeVoiceRate;
      activeAudioEl = audio;
      activeAudioMsgId = mid;
      voiceBtn.innerHTML = ico('pause');
      voiceBtn.classList.add('playing');
      const wfHost = document.querySelector<HTMLElement>(`[data-voice-seek="${CSS.escape(mid)}"]`);
      const durLabel = document.querySelector<HTMLElement>(`[data-voice-time="${CSS.escape(mid)}"]`);
      const paintWaveformProgress = (pct: number) => {
        if (!wfHost) return;
        const bars = wfHost.querySelectorAll<HTMLElement>('.wa-wf-bar');
        const litCount = Math.round((pct / 100) * bars.length);
        bars.forEach((bar, i) => bar.classList.toggle('is-lit', i < litCount));
      };
      audio.ontimeupdate = () => {
        if (audio.duration > 0 && Number.isFinite(audio.duration)) {
          paintWaveformProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
        }
        if (durLabel) durLabel.textContent = formatDurationMMSS(audio.currentTime);
      };
      audio.onended = () => {
        voiceBtn.innerHTML = ico('play');
        voiceBtn.classList.remove('playing');
        paintWaveformProgress(0);
        activeAudioEl = null;
        activeAudioMsgId = null;
      };
      audio.onerror = () => {
        voiceBtn.innerHTML = ico('play');
        voiceBtn.classList.remove('playing');
        activeAudioEl = null;
        activeAudioMsgId = null;
        showErrorToast('Unable to play this voice note audio.');
      };
      audio.load();
      void audio.play().catch(() => {
        voiceBtn.innerHTML = ico('play');
        voiceBtn.classList.remove('playing');
        activeAudioEl = null;
        activeAudioMsgId = null;
        showErrorToast('Tap play again to listen to this voice note.');
      });
      return;
    }

    const authModeBtn = target.closest<HTMLButtonElement>('[data-auth-mode]');
    if (authModeBtn) {
      e.preventDefault();
      const m = authModeBtn.dataset.authMode;
      if (m === 'login' || m === 'signup') {
        setAuthMode(m);
      }
      return;
    }

    const contactsTabBtn = target.closest<HTMLButtonElement>('[data-contacts-tab]');
    if (contactsTabBtn) {
      e.preventDefault();
      const ct = contactsTabBtn.dataset.contactsTab;
      if (ct === 'contacts' || ct === 'requests' || ct === 'add') {
        setContactsTab(ct);
      }
      return;
    }

    const reactChoiceBtn = target.closest<HTMLButtonElement>('[data-react-emoji][data-react-msg]');
    if (reactChoiceBtn) {
      e.preventDefault();
      const msgId = reactChoiceBtn.dataset.reactMsg || '';
      const emoji = reactChoiceBtn.dataset.reactEmoji || '';
      if (msgId && emoji) {
        void handleToggleReaction(msgId, emoji);
      }
      return;
    }

    const openTrayBtn = target.closest<HTMLButtonElement>('[data-open-react-tray]');
    if (openTrayBtn) {
      e.preventDefault();
      const msgId = openTrayBtn.dataset.openReactTray || '';
      state.openReactionTrayMsgId = state.openReactionTrayMsgId === msgId ? null : msgId;
      void renderMailbox();
      return;
    }

    if (state.openReactionTrayMsgId && !target.closest('.react-cluster')) {
      state.openReactionTrayMsgId = null;
      void renderMailbox();
    }

    const acceptReqBtn = target.closest<HTMLButtonElement>('[data-accept-req]');
    if (acceptReqBtn) {
      e.preventDefault();
      const reqId = acceptReqBtn.dataset.acceptReq || '';
      if (reqId) void handleContactRequestAction(acceptReqBtn, reqId, 'accept');
      return;
    }

    const declineReqBtn = target.closest<HTMLButtonElement>('[data-decline-req]');
    if (declineReqBtn) {
      e.preventDefault();
      const reqId = declineReqBtn.dataset.declineReq || '';
      if (reqId) void handleContactRequestAction(declineReqBtn, reqId, 'decline');
      return;
    }

    const cancelReqBtn = target.closest<HTMLButtonElement>('[data-cancel-req]');
    if (cancelReqBtn) {
      e.preventDefault();
      const reqId = cancelReqBtn.dataset.cancelReq || '';
      if (reqId) void handleContactRequestAction(cancelReqBtn, reqId, 'cancel');
      return;
    }

    const removeContactBtn = target.closest<HTMLButtonElement>('[data-remove-contact]');
    if (removeContactBtn) {
      e.preventDefault();
      const cid = removeContactBtn.dataset.removeContact || '';
      if (cid) openConfirmRemoveContactModal(cid);
      return;
    }

    const filterPeerBtn = target.closest<HTMLButtonElement>('[data-filter-peer]');
    if (filterPeerBtn) {
      e.preventDefault();
      state.selectedChatPeerId = filterPeerBtn.dataset.filterPeer || '';
      void renderMailbox();
      return;
    }

    const archiveMsgBtn = target.closest<HTMLButtonElement>('[data-archive-msg]');
    if (archiveMsgBtn) {
      e.preventDefault();
      const mid = archiveMsgBtn.dataset.archiveMsg || '';
      const mode = archiveMsgBtn.dataset.archiveMode === 'unarchive' ? 'unarchive' : 'archive';
      if (mid) void handleArchiveMessage(archiveMsgBtn, mid, mode);
      return;
    }

    const deleteMsgBtn = target.closest<HTMLButtonElement>('[data-delete-msg]');
    if (deleteMsgBtn) {
      e.preventDefault();
      const mid = deleteMsgBtn.dataset.deleteMsg || '';
      if (mid) {
        const snap = lastMessageSnapshots.get(mid);
        const peerId = snap?.peerId || state.selectedChatPeerId || '';
        openDeleteMessagesModal([mid], peerId);
      }
      return;
    }

    const startEditMsgBtn = target.closest<HTMLButtonElement>('[data-edit-msg]');
    if (startEditMsgBtn) {
      e.preventDefault();
      const mid = startEditMsgBtn.dataset.editMsg || '';
      state.editingMessageId = state.editingMessageId === mid ? null : mid;
      void renderMailbox();
      return;
    }

    const cancelEditMsgBtn = target.closest<HTMLButtonElement>('[data-cancel-edit-msg]');
    if (cancelEditMsgBtn) {
      e.preventDefault();
      state.editingMessageId = null;
      void renderMailbox();
      return;
    }

    const saveEditMsgBtn = target.closest<HTMLButtonElement>('[data-save-edit-msg]');
    if (saveEditMsgBtn) {
      e.preventDefault();
      const mid = saveEditMsgBtn.dataset.saveEditMsg || '';
      if (mid) void handleSaveEditedMessage(saveEditMsgBtn, mid);
      return;
    }

    const archiveChatBtn = target.closest<HTMLButtonElement>('[data-archive-chat]');
    if (archiveChatBtn) {
      e.preventDefault();
      const pid = archiveChatBtn.dataset.archiveChat || '';
      const mode = archiveChatBtn.dataset.archiveChatMode === 'unarchive_chat' ? 'unarchive_chat' : 'archive_chat';
      if (pid) void handleArchiveChatThread(archiveChatBtn, pid, mode);
      return;
    }

    const deleteChatBtn = target.closest<HTMLButtonElement>('[data-delete-chat]');
    if (deleteChatBtn) {
      e.preventDefault();
      const pid = deleteChatBtn.dataset.deleteChat || '';
      if (pid) openDeleteChatModal(pid);
      return;
    }

    const toggleEditUname = target.closest<HTMLButtonElement>('[data-toggle-edit-username]');
    if (toggleEditUname) {
      e.preventDefault();
      state.editingUsername = !state.editingUsername;
      renderContactsDom();
      return;
    }

    const saveUnameBtn = target.closest<HTMLButtonElement>('[data-save-username]');
    if (saveUnameBtn) {
      e.preventDefault();
      void handleSaveOwnUsername(saveUnameBtn);
      return;
    }

    const startCallBtn = target.closest<HTMLButtonElement>('[data-start-call]');
    if (startCallBtn) {
      e.preventDefault();
      const pid = startCallBtn.dataset.startCall || '';
      const kind: CallMediaKind = startCallBtn.dataset.callKind === 'video' ? 'video' : 'audio';
      if (pid) void callController.startOutgoingCall(pid, kind);
      return;
    }

    const zoomImg = target.closest<HTMLImageElement>('[data-zoom-src]');
    if (zoomImg && zoomImg.dataset.zoomSrc) {
      e.preventDefault();
      openModal(
        `<div id="modalTitle" style="position:absolute;left:-9999px">Encrypted attachment preview</div>
         <img src="${esc(zoomImg.dataset.zoomSrc)}" alt="${esc(zoomImg.alt || 'Attachment')}" style="max-width:100%;max-height:74vh;border-radius:12px;display:block;margin:0 auto">
         <div style="text-align:right;margin-top:14px"><button type="button" class="btn btn-ghost btn-sm" data-close-modal>Close</button></div>`
      );
      return;
    }

    const openChatBtn = target.closest<HTMLElement>('[data-open-chat]');
    if (openChatBtn && openChatBtn.dataset.openChat) {
      e.preventDefault();
      if (chatRowLongPressFired) {
        chatRowLongPressFired = false;
        return;
      }
      hapticFeedback('tap');
      openChatThread(openChatBtn.dataset.openChat);
      return;
    }

    const popoutMsgEl = target.closest<HTMLElement>('[data-popout-msg]');
    if (popoutMsgEl && popoutMsgEl.dataset.popoutMsg && !target.closest('a,video,[data-zoom-src],button')) {
      e.preventDefault();
      hapticFeedback('tap');
      const mid = popoutMsgEl.dataset.popoutMsg;
      if (selectMode) {
        toggleSelectedMessage(mid);
      } else {
        openMessagePopoutModal(mid);
      }
      return;
    }

    const verifyContactBtn = target.closest<HTMLElement>('[data-verify-contact]');
    if (verifyContactBtn && verifyContactBtn.dataset.verifyContact) {
      e.preventDefault();
      hapticFeedback('tap');
      void openVerifyKeyModal(
        verifyContactBtn.dataset.verifyContact,
        verifyContactBtn.dataset.verifyName || '',
        verifyContactBtn.dataset.verifyUsername || ''
      );
      return;
    }

    const openKeySheetBtn = target.closest<HTMLElement>('[data-open-key-sheet]');
    if (openKeySheetBtn) {
      e.preventDefault();
      hapticFeedback('tap');
      if (state.keyState !== 'unlocked') {
        goToScreenNumber(8);
        G<HTMLInputElement>('#unlockPp')?.focus();
      } else {
        openOwnKeySheetModal();
      }
      return;
    }

    const openAccountBtn = target.closest<HTMLElement>('[data-open-account-sheet]');
    if (openAccountBtn) {
      e.preventDefault();
      hapticFeedback('tap');
      openAccountSheetModal();
      return;
    }

    const copyBtn = target.closest<HTMLElement>('[data-copy-text]');
    if (copyBtn && copyBtn.dataset.copyText) {
      e.preventDefault();
      const txt = copyBtn.dataset.copyText;
      const lbl = copyBtn.dataset.copyLabel || 'Copied to clipboard.';
      void navigator.clipboard
        ?.writeText(txt)
        .then(() => {
          closeModal();
          showSuccessToast(lbl);
        })
        .catch(() => {
          showSuccessToast(lbl);
        });
      return;
    }

    const logoutBtn = target.closest<HTMLButtonElement>('[data-action="logout"]');
    if (logoutBtn) {
      e.preventDefault();
      openConfirmLogoutModal();
      return;
    }

    const msgContactBtn = target.closest<HTMLElement>('[data-message-userid]');
    if (msgContactBtn) {
      e.preventDefault();
      const uid = msgContactBtn.dataset.messageUserid || '';
      if (uid) {
        hapticFeedback('tap');
        closeModal();
        openChatThread(uid);
      }
      return;
    }

    const goEl = target.closest<HTMLElement>('[data-go]');
    if (goEl) {
      e.preventDefault();
      const n = parseInt(goEl.dataset.go || '1', 10);
      goToScreenNumber(n, state.isDev);
    }
  });

  /* ============== Email + Scrypt Auth -> Backend Session Cookie ============== */
  function setAuthMode(mode: AuthMode): void {
    state.authMode = mode;
    clearInlineError('#signinErr');
    const isSignup = mode === 'signup';
    document.querySelectorAll<HTMLButtonElement>('[data-auth-mode]').forEach((tab) => {
      const on = tab.dataset.authMode === mode;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const heading = G('#authHeading');
    if (heading) heading.textContent = isSignup ? 'Create your CY-CHATS account' : 'Sign in to CY-CHATS';
    const sub = G('#authSubcopy');
    if (sub) {
      sub.textContent = isSignup
        ? 'Register with your email address and a strong account password.'
        : 'Sign in with your email address and account password.';
    }
    const nameWrap = G('#authNameWrap');
    if (nameWrap) nameWrap.classList.toggle('is-hidden', !isSignup);
    const unameWrap = G('#authUsernameWrap');
    if (unameWrap) unameWrap.classList.toggle('is-hidden', !isSignup);
    const emailLabel = G('#authEmailLabel');
    if (emailLabel) emailLabel.textContent = isSignup ? 'Email address' : 'Email or @username';
    const emailInput = G<HTMLInputElement>('#authEmail');
    if (emailInput) {
      emailInput.placeholder = isSignup ? 'you@domain.com' : 'you@domain.com or @username';
    }
    const pwInput = G<HTMLInputElement>('#authPassword');
    if (pwInput) {
      pwInput.placeholder = isSignup ? 'Create a password (8+ characters)' : 'Your account password';
      pwInput.autocomplete = isSignup ? 'new-password' : 'current-password';
    }
    const submitBtn = G<HTMLButtonElement>('#btnSubmitEmailAuth');
    if (submitBtn) {
      submitBtn.innerHTML = `${ico('mail')}<span>${isSignup ? 'Create account' : 'Sign in'}</span>`;
    }
  }

  async function handleEmailAuthSubmit(ev: Event): Promise<void> {
    ev.preventDefault();
    clearInlineError('#signinErr');
    const emailInput = G<HTMLInputElement>('#authEmail');
    const pwInput = G<HTMLInputElement>('#authPassword');
    const nameInput = G<HTMLInputElement>('#authName');
    const unameInput = G<HTMLInputElement>('#authUsername');
    const submitBtn = G<HTMLButtonElement>('#btnSubmitEmailAuth');

    const rawIdentifier = (emailInput?.value || '').trim();
    const password = pwInput?.value || '';
    const displayName = (nameInput?.value || '').trim();
    const chosenUsername = (unameInput?.value || '').trim().replace(/^@+/, '').toLowerCase();

    if (state.authMode === 'signup') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier.toLowerCase())) {
        renderInlineError('#signinErr', new Error('Enter a valid email address to create an account.'));
        emailInput?.focus();
        return;
      }
      if (chosenUsername && !/^[a-z0-9_.]{3,24}$/.test(chosenUsername)) {
        renderInlineError(
          '#signinErr',
          new Error('Username must be 3–24 characters using letters, numbers, underscores, or periods.')
        );
        unameInput?.focus();
        return;
      }
      if (password.length < 8) {
        renderInlineError('#signinErr', new Error('Choose an account password with at least 8 characters.'));
        pwInput?.focus();
        return;
      }
    } else if (!rawIdentifier) {
      renderInlineError('#signinErr', new Error('Enter your email address or @username.'));
      emailInput?.focus();
      return;
    }

    if (!password) {
      renderInlineError('#signinErr', new Error('Enter your account password.'));
      pwInput?.focus();
      return;
    }

    const endpoint = state.authMode === 'signup' ? '/auth/signup' : '/auth/login';
    const busyText = state.authMode === 'signup' ? 'Creating account…' : 'Signing in…';

    await withButtonBusy(submitBtn, busyText, async () => {
      try {
        const authRes = await apiRequest(endpoint, {
          method: 'POST',
          body:
            state.authMode === 'signup'
              ? {
                  email: rawIdentifier.toLowerCase(),
                  username: chosenUsername || undefined,
                  password,
                  display_name: displayName || undefined,
                  provider: 'password',
                }
              : {
                  identifier: rawIdentifier,
                  email: rawIdentifier,
                  password,
                  provider: 'password',
                },
        });

        if (pwInput) pwInput.value = '';
        state.authenticated = true;
        state.userId = authRes.user_id || '';
        state.username = authRes.username || '';
        state.email = authRes.email;
        state.displayName = authRes.display_name || authRes.username || authRes.email.split('@')[0];
        state.totpEnrolled = Boolean(authRes.totp_enrolled);
        state.mfaVerified = Boolean(authRes.mfa_verified);
        state.hasKeys = Boolean(authRes.has_keys);
        setDeviceKeyState('locked', null);

        if (!state.totpEnrolled) {
          goToScreenNumber(3, true);
        } else {
          goToScreenNumber(4, true);
        }
      } catch (err) {
        renderInlineError('#signinErr', err);
      }
    });
  }

  async function loadTotpEnrollment(): Promise<void> {
    const qrBox = G('#enrollQrBox');
    const keyEl = G('#enrollSetupKey');
    clearInlineError('#enrollErr');
    if (!state.authenticated) {
      if (qrBox) {
        qrBox.innerHTML = `<div class="tiny muted" style="text-align:center;padding:24px">Sign in first to generate your personal authenticator QR code.</div>`;
      }
      if (keyEl) keyEl.textContent = 'Sign in required';
      return;
    }

    try {
      const data = await apiRequest<{ otpauth_url: string; secret: string; issuer: string }>('/auth/enroll', {
        method: 'POST',
        body: {},
      });
      if (qrBox) {
        qrBox.innerHTML = renderQrSvg(data.otpauth_url);
      }
      if (keyEl) {
        const grouped = (data.secret.match(/.{1,4}/g) || [data.secret]).join(' ');
        keyEl.textContent = grouped;
      }
    } catch (err) {
      renderInlineError('#enrollErr', err);
      if (qrBox) {
        qrBox.innerHTML = `<div class="tiny muted" style="text-align:center;padding:24px">Unable to load enrollment QR.</div>`;
      }
    }
  }

  async function handleConfirmEnrollment(): Promise<void> {
    const btn = G<HTMLButtonElement>('#btnConfirmEnroll');
    const codeInput = G<HTMLInputElement>('#enrollCode');
    const code = (codeInput?.value || '').replace(/\s+/g, '');
    clearInlineError('#enrollErr');

    if (!/^\d{6}$/.test(code)) {
      renderInlineError('#enrollErr', new Error('Enter the 6-digit numeric code from your authenticator app.'));
      codeInput?.focus();
      return;
    }

    await withButtonBusy(btn, 'Verifying code…', async () => {
      try {
        const res = await apiRequest<{ ok: boolean; recovery_codes: string[] }>('/auth/enroll/confirm', {
          method: 'POST',
          body: { code },
        });
        state.totpEnrolled = true;
        state.mfaVerified = true;
        state.issuedRecoveryCodes = Array.isArray(res.recovery_codes) ? res.recovery_codes : [];
        // Hydrate user_id if not yet fetched
        if (!state.userId) {
          const me = await apiRequest<any>('/auth/me').catch(() => null);
          if (me?.user_id) state.userId = me.user_id;
        }
        if (codeInput) codeInput.value = '';
        showSuccessToast('Authenticator connected.');
        goToScreenNumber(6, true);
      } catch (err) {
        renderInlineError('#enrollErr', err);
      }
    });
  }

  async function hydrateAuthenticatedKeyMetadata(payload: any): Promise<void> {
    if (payload.user_id) state.userId = payload.user_id;
    if (payload.username) state.username = payload.username;
    state.hasKeys = Boolean(payload.has_keys || payload.public_jwk);
    state.publicJwk = payload.public_jwk || null;
    const bundleOwnerKey = state.userId || state.email;
    if (payload.wrapped_private_key) {
      state.wrappedPrivateKey = payload.wrapped_private_key;
      if (bundleOwnerKey) cacheWrappedBundleLocally(bundleOwnerKey, payload.wrapped_private_key);
    } else if (bundleOwnerKey) {
      state.wrappedPrivateKey = loadCachedWrappedBundle(bundleOwnerKey);
    }
    state.ownFingerprint = state.publicJwk ? await computeFingerprint(state.publicJwk) : null;
  }

  async function handleVerifyTotpMfa(): Promise<void> {
    const btn = G<HTMLButtonElement>('#btnVerifyMfa');
    const input = G<HTMLInputElement>('#mfaCode');
    const code = (input?.value || '').replace(/\s+/g, '');
    clearInlineError('#mfaErr');

    if (!/^\d{6}$/.test(code)) {
      renderInlineError('#mfaErr', new Error('Enter the current 6-digit code from your authenticator app.'));
      input?.focus();
      return;
    }

    await withButtonBusy(btn, 'Verifying…', async () => {
      try {
        const res = await apiRequest('/auth/verify', {
          method: 'POST',
          body: { code },
        });
        state.mfaVerified = true;
        state.lastRecoveryNotice = null;
        if (!state.userId) {
          const me = await apiRequest<any>('/auth/me').catch(() => null);
          if (me?.user_id) state.userId = me.user_id;
        }
        await hydrateAuthenticatedKeyMetadata(res);
        setDeviceKeyState('locked', null);
        if (input) input.value = '';

        if (!state.hasKeys) {
          goToScreenNumber(7, true);
        } else {
          goToScreenNumber(8, true);
        }
      } catch (err) {
        renderInlineError('#mfaErr', err);
      }
    });
  }

  async function handleVerifyRecoveryCode(): Promise<void> {
    const btn = G<HTMLButtonElement>('#btnVerifyRecovery');
    const input = G<HTMLInputElement>('#recInput');
    const raw = (input?.value || '').trim();
    clearInlineError('#recErr');

    if (raw.replace(/[^A-Za-z0-9]/g, '').length < 6) {
      renderInlineError('#recErr', new Error('Enter one of your saved backup recovery codes.'));
      input?.focus();
      return;
    }

    await withButtonBusy(btn, 'Verifying recovery code…', async () => {
      try {
        const res = await apiRequest('/auth/verify', {
          method: 'POST',
          body: { recovery_code: raw },
        });
        state.mfaVerified = true;
        const rem = typeof res.remaining_recovery_codes === 'number' ? res.remaining_recovery_codes : null;
        state.lastRecoveryNotice =
          rem !== null
            ? `Recovery code accepted and permanently deactivated — it cannot be used again. You have ${rem} unused backup code${rem === 1 ? '' : 's'} remaining.`
            : 'Recovery code accepted and permanently deactivated — it cannot be used again.';

        if (!state.userId) {
          const me = await apiRequest<any>('/auth/me').catch(() => null);
          if (me?.user_id) state.userId = me.user_id;
        }
        await hydrateAuthenticatedKeyMetadata(res);
        setDeviceKeyState('locked', null);
        if (input) input.value = '';

        if (!state.hasKeys) {
          goToScreenNumber(7, true);
        } else {
          goToScreenNumber(8, true);
        }
      } catch (err) {
        renderInlineError('#recErr', err);
      }
    });
  }

  async function handleLogout(btn?: HTMLButtonElement): Promise<void> {
    await withButtonBusy(btn || null, 'Signing out…', async () => {
      const prevOwnerKey = state.userId || state.email;
      await apiRequest('/auth/logout', { method: 'POST', body: {} }).catch(() => {});
      clearCachedWrappedBundleLocally(prevOwnerKey);
      lastUnlockedPassphrase = '';
      getCyAndroid()?.stopBackgroundSync?.();
      stopMessagePolling();
      callController.reset();
      for (const item of decryptedMediaUrlCache.values()) {
        URL.revokeObjectURL(item.url);
      }
      decryptedMediaUrlCache.clear();
      pendingMediaFile = null;
      peerKeyCache.clear();
      selectMode = false;
      selectedMsgIds.clear();
      emojiPickerOpen = false;
      knownOutgoingByUserId.clear();
      hasHydratedContactsOnce = false;
      knownInboxMessageIds.clear();
      hasHydratedInboxOnce = false;
      decryptedEditDrafts.clear();
      state.authenticated = false;
      state.userId = '';
      state.username = '';
      state.email = '';
      state.displayName = '';
      state.totpEnrolled = false;
      state.mfaVerified = false;
      state.hasKeys = false;
      state.publicJwk = null;
      state.wrappedPrivateKey = null;
      state.ownFingerprint = null;
      state.issuedRecoveryCodes = null;
      state.lastRecoveryNotice = null;
      state.folder = 'inbox';
      state.selectedChatPeerId = '';
      state.editingMessageId = null;
      state.editingUsername = false;
      state.inbox = [];
      state.sent = [];
      state.archived = [];
      state.contacts = [];
      state.incomingRequests = [];
      state.outgoingRequests = [];
      state.activeRecipient = null;
      setDeviceKeyState('locked', null);
      showSuccessToast('Signed out and wiped cached key material.');
      goToScreenNumber(1, true);
    });
  }

  /* ============== Passphrase Rules & Real Key Creation ============== */
  function evaluatePassphraseRules(v: string) {
    return {
      len: v.length >= 12,
      case: /[a-z]/.test(v) && /[A-Z]/.test(v),
      num: /\d/.test(v),
      sym: /[^A-Za-z0-9]/.test(v),
    };
  }

  function isStrongPassphrase(v: string): boolean {
    const r = evaluatePassphraseRules(v);
    return r.len && r.case && r.num && r.sym;
  }

  function wireScreen7Passphrase(): void {
    const pw = G<HTMLInputElement>('#ppNew');
    const cf = G<HTMLInputElement>('#ppConfirm');
    const bar = G<HTMLElement>('#ppBar');
    const lbl = G<HTMLElement>('#ppStrength');
    const btn = G<HTMLButtonElement>('#createKeys');
    const match = G<HTMLElement>('#ppMatch');
    if (!pw || !cf || !bar || !lbl || !btn || !match) return;

    const evalPw = () => {
      const v = pw.value;
      const r = evaluatePassphraseRules(v);
      let passed = 0;
      document.querySelectorAll<HTMLElement>('#ppRules li').forEach((li) => {
        const ruleName = li.dataset.rule as keyof typeof r;
        const ok = Boolean(r[ruleName]);
        li.classList.toggle('ok', ok);
        if (ok) passed++;
      });
      const score = passed + (v.length >= 16 ? 1 : 0) + (v.length >= 20 ? 1 : 0);
      const pct = Math.min(100, (score / 6) * 100);
      const colors = [
        'var(--meter-weak)',
        'var(--meter-weak)',
        'var(--meter-fair)',
        'var(--meter-fair)',
        'var(--meter-good)',
        'var(--success)',
      ];
      bar.style.width = `${pct}%`;
      bar.style.background = colors[Math.min(score, 5)];
      const words = ['too short', 'weak', 'fair', 'okay', 'strong', 'very strong'];
      lbl.textContent = `Strength — ${v ? words[Math.min(score, 5)] : 'start typing'}`;

      const allRules = r.len && r.case && r.num && r.sym;
      const matched = cf.value.length > 0 && cf.value === pw.value;
      if (cf.value.length) {
        match.textContent = matched ? 'Passphrases match.' : "Passphrases don't match yet.";
        match.style.color = matched ? 'var(--success)' : 'var(--danger-text)';
      } else {
        match.textContent = '';
      }
      btn.disabled = !(allRules && matched);
    };

    pw.oninput = evalPw;
    cf.oninput = evalPw;
    evalPw();

    btn.onclick = async (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      clearInlineError('#ppErr');
      const passphrase = pw.value;

      await withButtonBusy(btn, 'Generating RSA-OAEP-2048 keys…', async () => {
        try {
          const generated = await generateAndWrapIdentityKeys(passphrase);
          await apiRequest('/auth/keys', {
            method: 'POST',
            body: {
              public_jwk: generated.publicJwk,
              wrapped_private_key: generated.wrappedPrivateKey,
            },
          });

          pw.value = '';
          cf.value = '';
          state.hasKeys = true;
          state.publicJwk = generated.publicJwk;
          state.wrappedPrivateKey = generated.wrappedPrivateKey;
          state.ownFingerprint = generated.fingerprint;
          const ownerKey = state.userId || state.email;
          if (ownerKey) cacheWrappedBundleLocally(ownerKey, generated.wrappedPrivateKey);
          setDeviceKeyState('unlocked', generated.privateKey);

          showSuccessToast('Encryption keys generated and unlocked on this device.');
          goToScreenNumber(8, true);
        } catch (err) {
          renderInlineError('#ppErr', err);
        }
      });
    };
  }

  /* ============== Real Unlock & Live Email-Free Messaging ============== */
  async function handleUnlockPrivateKey(biometricPassphrase?: string): Promise<void> {
    const btn = G<HTMLButtonElement>('#unlockBtn');
    const ppInput = G<HTMLInputElement>('#unlockPp');
    clearInlineError('#unlockErr');

    const passphrase = biometricPassphrase ?? (ppInput?.value || '');
    if (!passphrase) {
      renderInlineError('#unlockErr', new Error('Enter your encryption passphrase to unlock your key.'));
      ppInput?.focus();
      return;
    }

    const ownerKey = state.userId || state.email;
    const bundle = state.wrappedPrivateKey || (ownerKey ? loadCachedWrappedBundle(ownerKey) : null);
    if (!bundle) {
      renderInlineError(
        '#unlockErr',
        new Error('No encrypted private key bundle found for this account. Complete key setup first.')
      );
      return;
    }

    await withButtonBusy(btn, 'Unlocking…', async () => {
      try {
        const unwrappedKey = await unwrapPrivateKey(bundle, passphrase);
        lastUnlockedPassphrase = passphrase;
        if (ppInput) ppInput.value = '';
        clearInlineError('#unlockErr');
        setDeviceKeyState('unlocked', unwrappedKey);
        hideAppLockScreen();
        await renderMailbox();
        showSuccessToast(biometricPassphrase ? 'Unlocked with fingerprint!' : 'Key unlocked on this device.');
      } catch {
        setDeviceKeyState('locked', null);
        renderInlineError(
          '#unlockErr',
          new Error('Incorrect passphrase — AES-GCM authentication failed. Your key remains locked.')
        );
      }
    });
  }

  function renderCompactBubbleReactionsHtml(
    messageId: string,
    reactions: MessageReactionSummary[] = []
  ): string {
    if (!reactions.length) return '';
    return `<div class="wa-bubble-reacts">${reactions
      .map((r) => {
        const popKey = `${messageId}:${r.emoji}`;
        const popped = state.lastPoppedReactionKey === popKey ? ' just-popped' : '';
        const mine = r.reacted_by_me ? ' mine' : '';
        return `<span class="wa-react-chip${mine}${popped}">${esc(r.emoji)}${r.count > 1 ? `<small>${r.count}</small>` : ''}</span>`;
      })
      .join('')}</div>`;
  }

  // Part A: Encrypted reactions — sends a tiny E2EE envelope {type:"reaction", emoji, target_id} via POST /api/messages
  async function handleToggleReaction(messageId: string, emoji: string): Promise<void> {
    state.openReactionTrayMsgId = null;
    document.querySelectorAll('article.msg.touch-react-open').forEach((el) => el.classList.remove('touch-react-open'));

    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) {
      renderInlineError('#dashBannerInfo', new Error('Unlock your private key above to send end-to-end encrypted reactions.'));
      return;
    }

    const allMsgs = [...state.inbox, ...state.sent, ...state.archived];
    const targetMsg = allMsgs.find((m) => m.id === messageId);
    if (!targetMsg) return;

    const peerId = targetMsg.sender_id === state.userId ? targetMsg.recipient_id : targetMsg.sender_id;

    try {
      const keyData = await apiRequest<{
        user_id: string;
        has_key: boolean;
        public_jwk: CanonicalRsaPublicJwk | null;
      }>(`/auth/keys?user_id=${encodeURIComponent(peerId)}`);
      if (!keyData.has_key || !keyData.public_jwk) {
        throw new Error('Contact public key unavailable for encrypted reaction.');
      }

      const reactionPlaintext = JSON.stringify({
        type: 'reaction',
        emoji,
        target_id: messageId,
      });
      const envelope = await encryptMessageEnvelope(
        reactionPlaintext,
        peerId,
        keyData.public_jwk,
        state.publicJwk
      );
      await apiRequest('/messages', {
        method: 'POST',
        body: envelope,
      });

      state.lastPoppedReactionKey = `${messageId}:${emoji}`;
      closeModal();
      hapticFeedback('tap');
      await fetchMessages(true);
      window.setTimeout(() => {
        state.lastPoppedReactionKey = null;
      }, 450);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send encrypted reaction.';
      renderInlineError('#dashBannerInfo', new Error(msg));
    }
  }

  async function resolveDecryptedMediaObjectUrl(
    meta: EncryptedAttachmentMeta
  ): Promise<{ url: string; mime: string; name: string } | null> {
    const cached = decryptedMediaUrlCache.get(meta.blob_id);
    if (cached) return cached;
    try {
      const blobRes = await apiRequest<{ blob_id: string; ciphertext_b64: string }>(
        `/media?id=${encodeURIComponent(meta.blob_id)}`
      );
      const decryptedBlob = await decryptBinaryMediaBlob(
        blobRes.ciphertext_b64,
        meta.file_key,
        meta.file_iv,
        meta.mime
      );
      const url = URL.createObjectURL(decryptedBlob);
      const entry = { url, mime: decryptedBlob.type, name: meta.name || 'attachment' };
      decryptedMediaUrlCache.set(meta.blob_id, entry);
      return entry;
    } catch {
      return null;
    }
  }

  async function handleArchiveMessage(
    btn: HTMLButtonElement,
    messageId: string,
    mode: 'archive' | 'unarchive'
  ): Promise<void> {
    await withButtonBusy(btn, mode === 'archive' ? 'Archiving…' : 'Restoring…', async () => {
      try {
        await apiRequest('/messages', {
          method: 'PUT',
          body: { action: mode, message_id: messageId },
        });
        state.editingMessageId = null;
        closeModal();
        await fetchMessages(true);
        showSuccessToast(mode === 'archive' ? 'Message archived.' : 'Message restored from archive.');
      } catch (err) {
        renderInlineError('#dashBannerInfo', err);
      }
    });
  }

  /* ============== Fast Peer Key Cache, Multi-Select & Confirmation Popups ============== */
  interface CachedPeerKey {
    userId: string;
    displayName: string;
    publicJwk: CanonicalRsaPublicJwk;
    fingerprint: string;
    fetchedAt: number;
  }
  const peerKeyCache = new Map<string, CachedPeerKey>();
  const PEER_KEY_CACHE_TTL_MS = 5 * 60 * 1000;

  async function getCachedOrFetchPeerKey(
    peerId: string,
    forceFresh = false
  ): Promise<CachedPeerKey | null> {
    const cached = peerKeyCache.get(peerId);
    if (!forceFresh && cached && Date.now() - cached.fetchedAt < PEER_KEY_CACHE_TTL_MS) {
      return cached;
    }
    const keyData = await apiRequest<{
      user_id: string;
      display_name?: string;
      has_key: boolean;
      public_jwk: CanonicalRsaPublicJwk | null;
    }>(`/auth/keys?user_id=${encodeURIComponent(peerId)}`);
    if (!keyData.has_key || !keyData.public_jwk) return null;
    const fp = await computeFingerprint(keyData.public_jwk);
    const entry: CachedPeerKey = {
      userId: keyData.user_id,
      displayName: keyData.display_name || resolvePeerInfo(peerId).name,
      publicJwk: keyData.public_jwk,
      fingerprint: fp,
      fetchedAt: Date.now(),
    };
    peerKeyCache.set(peerId, entry);
    return entry;
  }

  function prewarmPeerKey(peerId: string): void {
    if (!peerId || !state.authenticated || !state.mfaVerified) return;
    void getCachedOrFetchPeerKey(peerId, false).catch(() => {});
  }

  async function sendSilentControlEnvelope(
    peerId: string,
    payloadObj: Record<string, unknown>
  ): Promise<void> {
    if (!peerId || state.keyState !== 'unlocked' || !state.publicJwk) return;
    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey) return;
      const jsonStr = JSON.stringify(payloadObj);
      const envelope = await encryptMessageEnvelope(
        jsonStr,
        peerId,
        peerKey.publicJwk,
        state.publicJwk,
        { maxEnvelopeBytes: 1000, reportedTextBytes: 1 }
      );
      await apiRequest('/messages', { method: 'POST', body: envelope });
    } catch {
      // Best-effort silent E2EE sync envelope
    }
  }

  let selectMode = false;
  const selectedMsgIds = new Set<string>();

  function syncSelectHeaderUi(): void {
    const mainHead = G<HTMLElement>('#waThreadHeaderMain');
    const selHead = G<HTMLElement>('#waSelectHeader');
    const cntEl = G<HTMLElement>('#waSelectCount');
    const delBtn = G<HTMLButtonElement>('#waSelectDeleteBtn');
    if (mainHead) {
      mainHead.hidden = selectMode;
      mainHead.style.display = selectMode ? 'none' : 'flex';
    }
    if (selHead) {
      selHead.hidden = !selectMode;
      selHead.style.display = selectMode ? 'flex' : 'none';
    }
    if (cntEl) cntEl.textContent = `${selectedMsgIds.size} selected`;
    if (delBtn) delBtn.disabled = selectedMsgIds.size === 0;
  }

  function enterSelectMode(initialMsgId?: string): void {
    selectMode = true;
    selectedMsgIds.clear();
    if (initialMsgId) selectedMsgIds.add(initialMsgId);
    closeModal();
    syncSelectHeaderUi();
    void renderMailbox(false);
  }

  function exitSelectMode(): void {
    if (!selectMode && selectedMsgIds.size === 0) return;
    selectMode = false;
    selectedMsgIds.clear();
    syncSelectHeaderUi();
    void renderMailbox(false);
  }

  function toggleSelectedMessage(msgId: string): void {
    if (selectedMsgIds.has(msgId)) {
      selectedMsgIds.delete(msgId);
      if (selectedMsgIds.size === 0) {
        exitSelectMode();
        return;
      }
    } else {
      selectedMsgIds.add(msgId);
    }
    syncSelectHeaderUi();
    document.querySelectorAll<HTMLElement>(`[data-popout-msg="${CSS.escape(msgId)}"]`).forEach((el) => {
      el.classList.toggle('is-selected', selectedMsgIds.has(msgId));
    });
    document.querySelectorAll<HTMLElement>(`[data-select-box="${CSS.escape(msgId)}"]`).forEach((cb) => {
      cb.classList.toggle('checked', selectedMsgIds.has(msgId));
      cb.innerHTML = selectedMsgIds.has(msgId) ? ico('check') : '';
    });
  }

  function openConfirmLogoutModal(): void {
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Sign out of CY-CHATS?</span></div>
      <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
        Are you sure you want to sign out? Your unlocked encryption key will be cleared from memory until you sign back in.
      </p>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-danger btn-block" id="btnConfirmLogout">${ico('x')}<span>Yes, sign out</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);
    G<HTMLButtonElement>('#btnConfirmLogout')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      void handleLogout(btn);
    });
  }

  function openConfirmRemoveContactModal(contactUserId: string): void {
    const c = state.contacts.find((item) => item.user_id === contactUserId);
    const name = c?.display_name || 'this contact';
    const handle = c?.username ? ` (@${c.username})` : '';
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Remove friend?</span></div>
      <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
        Are you sure you want to unfriend and remove <strong>${esc(name)}</strong>${esc(handle)} from your contacts? Neither of you will be able to send encrypted messages or calls until you reconnect.
      </p>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-danger btn-block" id="btnConfirmRemoveContact">${ico('trash')}<span>Yes, remove contact</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);
    G<HTMLButtonElement>('#btnConfirmRemoveContact')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      void handleRemoveContact(btn, contactUserId).finally(() => closeModal());
    });
  }

  function openDeleteMessagesModal(messageIds: string[], peerId: string): void {
    if (messageIds.length === 0) return;
    const count = messageIds.length;
    const plural = count === 1 ? 'this message' : `${count} selected messages`;
    const allKnown = new Map(
      [...state.inbox, ...state.sent, ...state.archived].map((m) => [m.id, m])
    );
    // ONLY the sender can delete their own message(s) for everyone — never receiver's messages
    const canDeleteForEveryone = messageIds.every((id) => {
      const rec = allKnown.get(id);
      return Boolean(rec && rec.sender_id === state.userId);
    });

    const ownerKey = state.userId || state.email;

    const confirmDeleteForMe = () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Are you sure?</span></div>
        <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
          You are about to delete <strong>${esc(plural)}</strong> from your device only. Your contact will still keep their copy. This cannot be undone.
        </p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmDelMe">${ico('trash')}<span>Yes, delete for me</span></button>
          <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
        </div>
      `);
      G<HTMLButtonElement>('#btnConfirmDelMe')?.addEventListener('click', () => {
        hideMessageIdsLocally(ownerKey, messageIds);
        exitSelectMode();
        closeModal();
        void renderMailbox(false);
        showSuccessToast(count === 1 ? 'Message deleted for you.' : `${count} messages deleted for you.`);
      });
    };

    const confirmDeleteForEveryone = () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Delete for everyone?</span></div>
        <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
          Are you sure you want to permanently delete <strong>${esc(plural)}</strong> for both you and your contact? This action cannot be undone.
        </p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmDelEveryone">${ico('trash')}<span>Yes, delete for everyone</span></button>
          <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
        </div>
      `);
      G<HTMLButtonElement>('#btnConfirmDelEveryone')?.addEventListener('click', (ev) => {
        const btn = ev.currentTarget as HTMLButtonElement;
        void withButtonBusy(btn, 'Deleting…', async () => {
          hideMessageIdsLocally(ownerKey, messageIds);
          for (const mid of messageIds) {
            await apiRequest('/messages', {
              method: 'DELETE',
              body: { message_id: mid },
            }).catch(() => {});
            if (peerId) {
              await sendSilentControlEnvelope(peerId, {
                type: 'reaction',
                target_id: CY_SIGNAL_TARGET_ID,
                emoji: '·',
                cy_sig: 'revoke_msg',
                revoke_target_id: mid,
              });
            }
            decryptedEditDrafts.delete(mid);
          }
          state.editingMessageId = null;
          exitSelectMode();
          closeModal();
          await fetchMessages(true);
          showSuccessToast(
            count === 1 ? 'Message deleted for everyone.' : `${count} messages deleted for everyone.`
          );
        });
      });
    };

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('trash')}<span>Delete ${count === 1 ? 'message' : `${count} messages`}</span></div>
      <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 14px">
        ${
          canDeleteForEveryone
            ? `Choose how you want to delete <strong>${esc(plural)}</strong>:`
            : `You can delete received messages from your device only.`
        }
      </p>
      <div class="wa-sheet-actions">
        ${canDeleteForEveryone ? `<button type="button" class="btn btn-danger btn-block" id="btnChoiceDelEveryone">${ico('trash')}<span>Delete for everyone</span></button>` : ''}
        <button type="button" class="btn btn-ghost btn-block" id="btnChoiceDelMe">${ico('trash')}<span>Delete for me</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);

    G<HTMLButtonElement>('#btnChoiceDelMe')?.addEventListener('click', confirmDeleteForMe);
    G<HTMLButtonElement>('#btnChoiceDelEveryone')?.addEventListener('click', confirmDeleteForEveryone);
  }

  function openDeleteChatModal(peerUserId: string): void {
    const info = resolvePeerInfo(peerUserId);
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Clear entire chat?</span></div>
      <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
        Are you sure you want to clear your conversation with <strong>${esc(info.name)}</strong>? All messages will be removed from <strong>your side only</strong> — ${esc(info.name)} will keep their copy.
      </p>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-danger btn-block" id="btnDelChatMeOnly">${ico('trash')}<span>Yes, clear from my side</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);

    const ownerKey = state.userId || state.email;

    G<HTMLButtonElement>('#btnDelChatMeOnly')?.addEventListener('click', () => {
      const allPeerIds = [...state.inbox, ...state.sent, ...state.archived]
        .filter((m) => m.sender_id === peerUserId || m.recipient_id === peerUserId)
        .map((m) => m.id);
      hideMessageIdsLocally(ownerKey, allPeerIds);
      state.selectedChatPeerId = '';
      exitSelectMode();
      closeModal();
      syncMobileThreadShell();
      void renderMailbox(false);
      showSuccessToast('Chat cleared from your side.');
    });
  }

  async function handleArchiveChatThread(
    btn: HTMLButtonElement,
    peerUserId: string,
    mode: 'archive_chat' | 'unarchive_chat'
  ): Promise<void> {
    await withButtonBusy(btn, mode === 'archive_chat' ? 'Archiving chat…' : 'Restoring chat…', async () => {
      try {
        await apiRequest('/messages', {
          method: 'PUT',
          body: { action: mode, peer_user_id: peerUserId },
        });
        state.selectedChatPeerId = '';
        closeModal();
        await fetchMessages(true);
        showSuccessToast(mode === 'archive_chat' ? 'Chat archived.' : 'Chat restored from archive.');
      } catch (err) {
        renderInlineError('#dashBannerInfo', err);
      }
    });
  }

  async function handleSaveEditedMessage(btn: HTMLButtonElement, messageId: string): Promise<void> {
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) {
      renderInlineError('#dashBannerInfo', new Error('Unlock your private key before editing a message.'));
      return;
    }

    const ta = G<HTMLTextAreaElement>(`#editMsgInput-${messageId}`);
    const newText = (ta?.value || '').trim();
    if (!newText) {
      renderInlineError('#dashBannerInfo', new Error('Edited message cannot be empty.'));
      ta?.focus();
      return;
    }
    if (utf8ByteLength(newText) > 2000) {
      renderInlineError('#dashBannerInfo', new Error('Edited message exceeds the 2,000-byte limit.'));
      return;
    }

    const allMsgs = [...state.sent, ...state.archived, ...state.inbox];
    const targetMsg = allMsgs.find((m) => m.id === messageId);
    if (!targetMsg) return;

    await withButtonBusy(btn, 'Re-encrypting…', async () => {
      try {
        const keyRes = await apiRequest<{
          user_id: string;
          has_key: boolean;
          public_jwk: CanonicalRsaPublicJwk | null;
        }>(`/auth/keys?user_id=${encodeURIComponent(targetMsg.recipient_id)}`);
        if (!keyRes.has_key || !keyRes.public_jwk) {
          throw new Error('Recipient encryption key is unavailable.');
        }

        const envelope = await encryptMessageEnvelope(
          newText,
          targetMsg.recipient_id,
          keyRes.public_jwk,
          state.publicJwk!
        );
        const updatedRow = await apiRequest<StoredMessageRecord>('/messages', {
          method: 'PUT',
          body: {
            action: 'edit',
            message_id: messageId,
            iv: envelope.iv,
            wrapped_key: envelope.wrapped_key,
            sender_wrapped_key: envelope.sender_wrapped_key,
            ciphertext: envelope.ciphertext,
            tag: envelope.tag,
            recipient_fingerprint: envelope.recipient_fingerprint,
            char_length: envelope.char_length,
          },
        });

        state.editingMessageId = null;
        decryptedEditDrafts.set(messageId, newText);
        const replaceUpdated = (arr: StoredMessageRecord[]) =>
          arr.map((item) => (item.id === messageId ? { ...item, ...updatedRow } : item));
        state.sent = replaceUpdated(state.sent);
        state.archived = replaceUpdated(state.archived);
        closeModal();
        await renderMailbox();
        showSuccessToast('Message edited and re-encrypted.');
        void fetchMessages(true);
      } catch (err) {
        renderInlineError('#dashBannerInfo', err);
      }
    });
  }

  /* ============== WhatsApp-style Popouts, Verify Key Sheet & Chat Thread ============== */
  interface PopoutMessageSnapshot {
    record: StoredMessageRecord;
    isSentByMe: boolean;
    peerId: string;
    peerName: string;
    displayText: string;
    isMedia: boolean;
    isCall: boolean;
    isLocked: boolean;
    isUndecryptable: boolean;
    isArchived: boolean;
    reactions: MessageReactionSummary[];
  }

  const lastMessageSnapshots = new Map<string, PopoutMessageSnapshot>();
  let threadPendingMedia: File | null = null;
  let threadEmojiOpen = false;
  let threadEmojiCat: EmojiCategoryId = 'smileys';

  function formatSafetyNumberGrid(safetyNumber: string): string {
    return safetyNumber
      .split(/\s+/)
      .filter(Boolean)
      .map((blk) => `<span>${esc(blk)}</span>`)
      .join('');
  }

  function resolvePeerInfo(peerId: string): { name: string; username: string } {
    const c = state.contacts.find((item) => item.user_id === peerId);
    if (c) {
      return { name: c.display_name || c.username || 'Contact', username: c.username || '' };
    }
    const all = [...state.inbox, ...state.sent, ...state.archived];
    for (const m of all) {
      if (m.sender_id === peerId) {
        return { name: m.sender_name || m.sender_username || 'Contact', username: m.sender_username || '' };
      }
      if (m.recipient_id === peerId) {
        return { name: m.recipient_name || m.recipient_username || 'Contact', username: m.recipient_username || '' };
      }
    }
    return { name: 'Contact', username: '' };
  }

  function openOwnKeySheetModal(): void {
    const fp = state.ownFingerprint || 'Not generated yet';
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('shieldCheck')}Your Device Encryption Key</div>
      <p class="tiny muted" style="margin:0 0 12px">Your RSA-OAEP-2048 private key is unlocked in device memory only. Share your fingerprint or compare safety numbers with contacts.</p>
      <div class="wa-fp-box">
        <div class="eyebrow" style="margin-bottom:6px">YOUR SHA-256 FINGERPRINT</div>
        <div class="mono" style="font-size:13px;word-break:break-all;color:var(--ink)">${esc(fp)}</div>
      </div>
      <div class="wa-sheet-actions">
        ${state.ownFingerprint ? `<button type="button" class="btn btn-primary btn-block" data-copy-text="${esc(fp)}" data-copy-label="Fingerprint copied.">${ico('copy')}Copy my fingerprint</button>` : ''}
        <button type="button" class="btn btn-ghost btn-block" id="btnLockDeviceNow">${ico('lock')}Lock messages on this device</button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Done</button>
      </div>
    `);
    G('#btnLockDeviceNow')?.addEventListener('click', () => {
      setDeviceKeyState('locked', null);
      closeModal();
      void renderMailbox();
      showSuccessToast('Encryption key locked on this device.');
    });
  }

  function openChatRowActionsModal(chatKey: string, chatName: string, isCurrentlyUnread: boolean): void {
    const ownerKey = state.userId || state.email;
    const isGroup = isGroupChatKey(chatKey);
    const isArchivedView = state.folder === 'archived';
    const isHiddenLocked = loadHiddenChatsSet(ownerKey).has(chatKey);
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico(isGroup ? 'users' : 'chat')}<span>${esc(chatName)}</span></div>
      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" id="btnChatQuickMarkRead">
          ${ico(isCurrentlyUnread ? 'checkDouble' : 'mailUnread')}
          <span>${isCurrentlyUnread ? 'Mark as seen (read)' : 'Mark as unseen (unread)'}</span>
        </button>
        <button type="button" class="wa-sheet-row" id="btnChatQuickHideLock">
          ${ico('lock')}
          <span>${isHiddenLocked ? 'Unhide from Secret Folder' : 'Hide & lock in Secret Folder'}</span>
        </button>
        ${
          isGroup
            ? `<button type="button" class="wa-sheet-row" id="btnChatQuickGroupInfo">${ico('users')}<span>Group info &amp; members</span></button>`
            : `<button type="button" class="wa-sheet-row" data-archive-chat="${esc(chatKey)}" data-archive-chat-mode="${isArchivedView ? 'unarchive_chat' : 'archive_chat'}">${ico('archive')}<span>${isArchivedView ? 'Unarchive chat' : 'Archive chat'}</span></button>
               <button type="button" class="wa-sheet-row" data-about-contact="${esc(chatKey)}">${ico('info')}<span>Contact info</span></button>`
        }
        <button type="button" class="wa-sheet-row danger" id="btnChatQuickDelete">${ico('trash')}<span>${isGroup ? 'Delete group (my side)' : 'Delete chat (my side)'}</span></button>
      </div>
    `);

    G('#btnChatQuickHideLock')?.addEventListener('click', () => {
      setChatHiddenLocked(ownerKey, chatKey, !isHiddenLocked);
      closeModal();
      if (!isHiddenLocked) {
        const code = getSecretFolderCode(ownerKey);
        showSuccessToast(`Chat hidden! Type "${code}" in Search to reveal hidden chats.`);
      } else {
        showSuccessToast('Chat restored to main Chats list.');
      }
      void renderMailbox(false);
    });

    G('#btnChatQuickMarkRead')?.addEventListener('click', () => {
      if (isCurrentlyUnread) {
        setChatManualUnread(ownerKey, chatKey, false);
        markPeerSeen(ownerKey, chatKey, new Date().toISOString());
        if (!isGroup) {
          const latestIncoming = state.inbox
            .filter((m) => m.sender_id === chatKey)
            .map((m) => m.created_at)
            .sort()
            .pop();
          if (latestIncoming) void sendSilentReceipt(chatKey, 'read', latestIncoming);
        }
        showSuccessToast(`Marked "${chatName}" as seen.`);
      } else {
        setChatManualUnread(ownerKey, chatKey, true);
        showSuccessToast(`Marked "${chatName}" as unseen.`);
      }
      closeModal();
      void renderMailbox(false);
    });

    G('#btnChatQuickGroupInfo')?.addEventListener('click', () => {
      openGroupInfoModal(groupIdFromKey(chatKey));
    });

    G('#btnChatQuickDelete')?.addEventListener('click', () => {
      if (isGroup) {
        const gid = groupIdFromKey(chatKey);
        openModal(`
          <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Delete "${esc(chatName)}"?</span></div>
          <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
            This will remove the group chat from <strong>your device only</strong>. Other members will still keep their copy.
          </p>
          <div class="wa-sheet-actions">
            <button type="button" class="btn btn-danger btn-block" id="btnConfirmDelGrpQuick">${ico('trash')}<span>Yes, delete for me</span></button>
            <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
          </div>
        `);
        G('#btnConfirmDelGrpQuick')?.addEventListener('click', () => {
          hideGroupLocally(ownerKey, gid);
          closeModal();
          if (state.selectedChatPeerId === chatKey) closeChatThread();
          showSuccessToast(`Group "${chatName}" deleted on your side.`);
          void renderMailbox(false);
        });
      } else {
        openDeleteChatModal(chatKey);
      }
    });
  }

  function openChangeUsernameModal(): void {
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('atSign')}<span>Change Username</span></div>
      <p class="tiny muted" style="margin:-4px 0 12px">Your contacts can find and message you using your <code>@username</code>. Use 3–24 letters, numbers, underscores, or periods.</p>
      <div class="field" style="margin-bottom:10px">
        <label for="accNewUsernameInput">New username</label>
        <input id="accNewUsernameInput" type="text" value="${esc(state.username || '')}" placeholder="e.g. ali_khan" autocomplete="off" autocapitalize="none" spellcheck="false">
      </div>
      <div id="accUsernameErr" class="inline-err" style="display:none;margin-bottom:10px"></div>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-primary btn-block" id="btnSaveAccountUsername">Save username</button>
        <button type="button" class="btn btn-ghost btn-block" id="btnBackToAccountCat">Back</button>
      </div>
    `);
    const inp = G<HTMLInputElement>('#accNewUsernameInput');
    inp?.focus();
    inp?.select();
    G('#btnBackToAccountCat')?.addEventListener('click', () => openSettingsCategoryModal('account'));
    G('#btnSaveAccountUsername')?.addEventListener('click', async () => {
      clearInlineError('#accUsernameErr');
      const btn = G<HTMLButtonElement>('#btnSaveAccountUsername')!;
      const candidate = (inp?.value || '').trim().replace(/^@+/, '').toLowerCase();
      if (!/^[a-z0-9_.]{3,24}$/.test(candidate)) {
        renderInlineError(
          '#accUsernameErr',
          new Error('Username must be 3–24 characters using letters, numbers, underscores, or periods.')
        );
        inp?.focus();
        return;
      }
      await withButtonBusy(btn, 'Updating…', async () => {
        try {
          const res = await apiRequest<{ ok: boolean; username: string }>('/auth/me', {
            method: 'PUT',
            body: { username: candidate },
          });
          state.username = res.username;
          syncAllBoundUi();
          renderContactsDom();
          showSuccessToast(`Username updated to @${res.username}!`);
          openSettingsCategoryModal('account');
        } catch (err) {
          renderInlineError('#accUsernameErr', err);
        }
      });
    });
  }

  function openProfilePhotoPrivacyModal(returnTo: 'photo' | 'privacy' = 'photo'): void {
    const ownerKey = state.userId || state.email;
    const cur = loadProfilePhotoPrivacy(ownerKey);
    const excludedSet = new Set(cur.excludedUserIds);

    const render = (selectedVis: ProfilePhotoVisibility) => {
      const contactsChecklist =
        selectedVis === 'except'
          ? `<div class="eyebrow" style="margin:10px 0 6px">HIDE MY PHOTO FROM:</div>
             <div class="wa-group-pick-list" style="max-height:170px">
               ${
                 state.contacts.length > 0
                   ? state.contacts
                       .map(
                         (c) => `<label class="wa-group-pick-row">
                           <input type="checkbox" class="wa-photo-exc-cb" value="${esc(c.user_id)}" ${excludedSet.has(c.user_id) ? 'checked' : ''}>
                           <div style="flex:1;min-width:0">
                             <div style="font-weight:600;font-size:13.5px">${esc(c.display_name)}</div>
                             ${c.username ? `<div class="tiny muted mono">@${esc(c.username)}</div>` : ''}
                           </div>
                         </label>`
                       )
                       .join('')
                   : `<div class="tiny muted" style="padding:10px">No contacts yet.</div>`
               }
             </div>`
          : '';

      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackPhotoPriv">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('eye')}<span>Profile Photo Privacy</span></div>
        </div>
        <p class="tiny muted" style="margin:8px 0 12px">Choose who can see your profile photo.</p>
        <div class="wa-sheet-list">
          ${(
            [
              { id: 'everyone', label: 'Everyone' },
              { id: 'contacts', label: 'My contacts' },
              { id: 'except', label: 'My contacts except…' },
              { id: 'nobody', label: 'Nobody' },
            ] as const
          )
            .map(
              (opt) =>
                `<button type="button" class="wa-sheet-row" data-photo-vis="${opt.id}">
                  ${ico(selectedVis === opt.id ? 'check' : 'eye')}
                  <span>${opt.label}</span>
                </button>`
            )
            .join('')}
        </div>
        ${contactsChecklist}
        <div class="wa-sheet-actions" style="margin-top:12px">
          <button type="button" class="btn btn-primary btn-block" id="btnSavePhotoPrivacy">Save privacy setting</button>
        </div>
      `);

      G('#btnBackPhotoPriv')?.addEventListener('click', () => {
        if (returnTo === 'privacy') openSettingsCategoryModal('privacy');
        else openProfilePhotoManagerModal();
      });

      document.querySelectorAll<HTMLButtonElement>('[data-photo-vis]').forEach((b) => {
        b.addEventListener('click', () => {
          const nextVis = b.dataset.photoVis as ProfilePhotoVisibility;
          render(nextVis);
        });
      });

      document.querySelectorAll<HTMLInputElement>('.wa-photo-exc-cb').forEach((cb) => {
        cb.addEventListener('change', () => {
          if (cb.checked) excludedSet.add(cb.value);
          else excludedSet.delete(cb.value);
        });
      });

      G('#btnSavePhotoPrivacy')?.addEventListener('click', () => {
        const nextCfg: ProfilePhotoPrivacyConfig = {
          visibility: selectedVis,
          excludedUserIds: selectedVis === 'except' ? Array.from(excludedSet) : [],
        };
        saveProfilePhotoPrivacy(ownerKey, nextCfg);
        void syncOwnProfilePhotoToAllContacts(true);
        showSuccessToast(`Profile photo visible to: ${formatPhotoPrivacyLabel(nextCfg)}.`);
        if (returnTo === 'privacy') openSettingsCategoryModal('privacy');
        else openProfilePhotoManagerModal();
      });
    };

    render(cur.visibility);
  }

  function openProfilePhotoManagerModal(): void {
    const ownerId = state.userId || state.email;
    const ownPhoto = ownerId ? loadProfilePhoto(ownerId) : null;
    const init = initialsFromIdentity(state.displayName, state.email);
    const priv = loadProfilePhotoPrivacy(ownerId);

    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackPhotoMgr">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('camera')}<span>Profile Photo</span></div>
      </div>
      <div style="text-align:center;margin:14px 0">
        <div class="avatar you-badge${ownPhoto ? ' has-photo' : ''}" id="photoMgrPreview" style="width:128px;height:128px;font-size:38px;margin:0 auto;cursor:${ownPhoto ? 'zoom-in' : 'default'}">
          ${renderAvatarInnerHtml(ownPhoto, init)}
        </div>
        <div class="tiny muted" style="margin-top:8px">Visible to: <strong>${esc(formatPhotoPrivacyLabel(priv))}</strong></div>
      </div>
      <div class="wa-sheet-list">
        ${ownPhoto ? `<button type="button" class="wa-sheet-row" id="btnViewProfilePhoto">${ico('eye')}<span>View full photo</span></button>` : ''}
        <button type="button" class="wa-sheet-row" id="btnUploadProfilePhoto">${ico('camera')}<span>${ownPhoto ? 'Upload new photo' : 'Upload profile photo'}</span></button>
        ${ownPhoto ? `<button type="button" class="wa-sheet-row" id="btnEditProfilePhoto">${ico('edit')}<span>Edit / crop &amp; rotate photo</span></button>` : ''}
        <button type="button" class="wa-sheet-row" id="btnProfilePhotoPrivacy">${ico('shieldCheck')}<span>Who can see my photo: <strong>${esc(formatPhotoPrivacyLabel(priv))}</strong></span></button>
        ${ownPhoto ? `<button type="button" class="wa-sheet-row danger" id="btnRemoveProfilePhoto">${ico('trash')}<span>Remove profile photo</span></button>` : ''}
      </div>
    `);

    G('#btnBackPhotoMgr')?.addEventListener('click', () => openSettingsCategoryModal('account'));
    const viewFull = () => {
      if (!ownPhoto) return;
      openModal(`
        <div class="wa-cat-back-head" style="margin-bottom:10px">
          <button type="button" class="icon-btn" id="btnBackFromViewPhoto">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${esc(state.displayName || 'Profile Photo')}</div>
        </div>
        <div style="text-align:center">
          <img src="${esc(ownPhoto)}" alt="Profile photo" style="width:100%;max-width:320px;border-radius:18px;display:block;margin:0 auto">
        </div>
      `);
      G('#btnBackFromViewPhoto')?.addEventListener('click', () => openProfilePhotoManagerModal());
    };
    G('#photoMgrPreview')?.addEventListener('click', viewFull);
    G('#btnViewProfilePhoto')?.addEventListener('click', viewFull);
    G('#btnUploadProfilePhoto')?.addEventListener('click', () => triggerProfilePhotoPicker());
    G('#btnEditProfilePhoto')?.addEventListener('click', () => {
      if (!ownPhoto || !ownerId) return;
      openProfilePhotoCropEditor({
        sourceDataUrl: ownPhoto,
        openModal,
        closeModal,
        onSave: (cropped) => {
          saveProfilePhoto(ownerId, cropped);
          syncAllBoundUi();
          renderContactsDom();
          void syncOwnProfilePhotoToAllContacts(true);
          showSuccessToast('Profile photo updated & syncing to contacts!');
          openProfilePhotoManagerModal();
        },
        onCancel: () => openProfilePhotoManagerModal(),
      });
    });
    G('#btnProfilePhotoPrivacy')?.addEventListener('click', () => openProfilePhotoPrivacyModal('photo'));
    G('#btnRemoveProfilePhoto')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Remove profile photo?</span></div>
        <p class="muted" style="font-size:14px;margin:0 0 16px">Your initials will be shown instead.</p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmRemAvatar">Yes, remove photo</button>
          <button type="button" class="btn btn-ghost btn-block" id="btnCancelRemAvatar">Cancel</button>
        </div>
      `);
      G('#btnCancelRemAvatar')?.addEventListener('click', () => openProfilePhotoManagerModal());
      G('#btnConfirmRemAvatar')?.addEventListener('click', () => {
        if (ownerId) clearProfilePhoto(ownerId);
        syncAllBoundUi();
        renderContactsDom();
        void syncOwnProfilePhotoToAllContacts(true);
        showSuccessToast('Profile photo removed.');
        openProfilePhotoManagerModal();
      });
    });
  }

  function openAppLockSettingsModal(): void {
    const enabled = isAppLaunchLockEnabled();
    const curDelay = getAppLockDelayMinutes();
    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackAppLock">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('lock')}<span>App Lock</span></div>
      </div>
      <p class="tiny muted" style="margin:8px 0 12px">Require fingerprint or passphrase to view chats &amp; groups after leaving CY-CHATS or being inactive.</p>
      <div class="wa-sheet-list" style="margin-bottom:12px">
        <button type="button" class="wa-sheet-row" id="btnToggleAppLockEnabled">
          ${ico('fingerprint')}
          <span>Unlock with biometrics / passphrase: <strong>${enabled ? 'ON' : 'OFF'}</strong></span>
        </button>
      </div>
      ${
        enabled
          ? `<div class="eyebrow" style="margin-bottom:6px">AUTOMATICALLY LOCK</div>
             <div class="wa-sheet-list">
               ${APP_LOCK_DELAY_OPTIONS.map(
                 (o) =>
                   `<button type="button" class="wa-sheet-row" data-applock-delay="${o.minutes}">
                     ${ico(curDelay === o.minutes ? 'check' : 'timer')}
                     <span>${esc(o.label)}</span>
                   </button>`
               ).join('')}
             </div>`
          : `<div class="tiny muted" style="padding:6px 2px">Turn App Lock ON to choose when CY-CHATS locks automatically (Immediately, 1m, 5m, 15m, or 30m).</div>`
      }
    `);

    G('#btnBackAppLock')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
    G('#btnToggleAppLockEnabled')?.addEventListener('click', () => {
      const next = !isAppLaunchLockEnabled();
      setAppLaunchLockEnabled(next);
      showSuccessToast(next ? `App Lock ON (${formatAppLockDelayLabel(getAppLockDelayMinutes())}).` : 'App Lock turned off.');
      openAppLockSettingsModal();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-applock-delay]').forEach((b) => {
      b.addEventListener('click', () => {
        const mins = Number(b.dataset.applockDelay || '0');
        setAppLockDelayMinutes(mins);
        setAutoLockMinutes(mins);
        showSuccessToast(`App Lock set to: ${formatAppLockDelayLabel(mins)}.`);
        openAppLockSettingsModal();
      });
    });
  }

  function openSavedVaultModal(): void {
    const ownerKey = state.userId || state.email;
    if (!ownerKey) return;
    const render = () => {
      const items = loadSavedVaultItems(ownerKey);
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('vault')}<span>Saved Vault (Note to Self)</span></div>
        <div class="tiny muted" style="margin:-6px 0 10px">Private personal vault for passwords, Wi-Fi keys, notes &amp; snippets — included in .cyvault backups.</div>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <input type="text" id="inpVaultNote" placeholder="Save a private note, password, or link…" style="flex:1" autocomplete="off">
          <select id="selVaultTag" style="width:auto;min-width:84px">
            <option value="note">Note</option>
            <option value="password">Secret</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" id="btnAddVaultNote">${ico('plus')}</button>
        </div>
        <div class="wa-group-pick-list" style="max-height:280px">
          ${
            items.length > 0
              ? items
                  .map(
                    (it) => `<div class="wa-vault-item">
                      <div style="flex:1;min-width:0">
                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
                          <span class="wa-admin-badge">${it.tag === 'password' ? '🔐 Secret' : '📝 Note'}</span>
                          <span class="tiny muted">${esc(formatShortTimestamp(it.createdAt))}</span>
                        </div>
                        <div class="${it.tag === 'password' ? 'mono ' : ''}wa-vault-text">${esc(it.text)}</div>
                      </div>
                      <div style="display:flex;gap:4px">
                        <button type="button" class="icon-btn" style="width:30px;height:30px" data-copy-text="${esc(it.text)}" data-copy-label="Copied from Saved Vault." title="Copy">${ico('copy')}</button>
                        <button type="button" class="icon-btn danger-ico" style="width:30px;height:30px" data-del-vault="${esc(it.id)}" title="Delete">${ico('trash')}</button>
                      </div>
                    </div>`
                  )
                  .join('')
              : `<div class="tiny muted" style="text-align:center;padding:24px 8px">Your Saved Vault is empty. Store sensitive notes or keys privately here.</div>`
          }
        </div>
      `);
      const saveNow = () => {
        const inp = G<HTMLInputElement>('#inpVaultNote');
        const sel = G<HTMLSelectElement>('#selVaultTag');
        const txt = (inp?.value || '').trim();
        if (!txt) return;
        addSavedVaultItem(ownerKey, {
          text: txt,
          tag: sel?.value === 'password' ? 'password' : 'note',
        });
        hapticFeedback('tap');
        render();
      };
      G('#btnAddVaultNote')?.addEventListener('click', saveNow);
      G('#inpVaultNote')?.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter') {
          e.preventDefault();
          saveNow();
        }
      });
      document.querySelectorAll<HTMLButtonElement>('[data-del-vault]').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.delVault) deleteSavedVaultItem(ownerKey, b.dataset.delVault);
          render();
        });
      });
    };
    render();
  }

  function openSecurityAuditModal(): void {
    const ownerKey = state.userId || state.email;
    const pinMap = loadPinMap(ownerKey);
    const verifiedCount = Object.keys(pinMap).length;
    const presPriv = loadPresencePrivacy(ownerKey);
    const photoPriv = loadProfilePhotoPrivacy(ownerKey);
    const audit = computeSecurityAudit({
      appLockEnabled: isAppLaunchLockEnabled(),
      biometricEnabled: Boolean(getCyAndroid()?.hasBiometricEnrollment?.(state.userId)),
      verifiedContactsCount: verifiedCount,
      totalContactsCount: state.contacts.length,
      lastSeenRestricted: presPriv.visibility !== 'everyone',
      photoPrivacyRestricted: photoPriv.visibility !== 'everyone',
      duressOrAutoWipeEnabled: hasDuressPin(ownerKey) || getAutoWipeLimit(ownerKey) > 0,
    });

    const ringColor = audit.score >= 85 ? '#10b981' : audit.score >= 65 ? '#22c55e' : audit.score >= 40 ? '#f59e0b' : '#ef4444';
    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackAudit">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('sparkles')}<span>Security Score &amp; Audit</span></div>
      </div>
      <div class="wa-audit-hero">
        <div class="wa-audit-ring" style="border-color:${ringColor}">
          <div class="wa-audit-score" style="color:${ringColor}">${audit.score}%</div>
          <div class="tiny muted">${esc(audit.grade)}</div>
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:15px">Privacy Defense Rating</div>
          <div class="tiny muted" style="margin-top:3px">Complete the checks below to harden your CY-CHATS vault to 100% Fortress grade.</div>
        </div>
      </div>
      <div class="wa-sheet-list" style="margin-top:10px">
        ${audit.checks
          .map(
            (ch) => `<div class="wa-audit-row">
              <span style="color:${ch.passed ? 'var(--brand)' : '#f59e0b'};flex:none">${ico(ch.passed ? 'shieldCheck' : 'warn')}</span>
              <div style="flex:1;min-width:0">
                <div style="font-weight:600;font-size:13.5px">${esc(ch.title)} <span class="tiny muted">(+${ch.points}%)</span></div>
                <div class="tiny muted">${esc(ch.detail)}</div>
              </div>
              ${!ch.passed ? `<button type="button" class="btn btn-primary btn-sm" data-audit-fix="${ch.id}">Fix</button>` : `<span class="wa-admin-badge">Done</span>`}
            </div>`
          )
          .join('')}
      </div>
    `);
    G('#btnBackAudit')?.addEventListener('click', () => openAccountSheetModal());
    document.querySelectorAll<HTMLButtonElement>('[data-audit-fix]').forEach((b) => {
      b.addEventListener('click', () => {
        const fid = b.dataset.auditFix;
        if (fid === 'app_lock') openAppLockSettingsModal();
        else if (fid === 'biometric') openSettingsCategoryModal('privacy');
        else if (fid === 'verified_keys') {
          closeModal();
          goToScreenNumber(13);
        } else if (fid === 'last_seen') openPresencePrivacyModal();
        else if (fid === 'photo_privacy') openProfilePhotoPrivacyModal('privacy');
        else if (fid === 'duress_wipe') openDuressAutoWipeModal();
      });
    });
  }

  function openDuressAutoWipeModal(): void {
    const ownerKey = state.userId || state.email;
    const render = () => {
      const hasDuress = hasDuressPin(ownerKey);
      const wipeLim = getAutoWipeLimit(ownerKey);
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackDuress">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('shield')}<span>Duress PIN &amp; Auto-Wipe</span></div>
        </div>
        <div class="eyebrow" style="margin:10px 0 6px">DURESS / DECOY VAULT PIN</div>
        <p class="tiny muted" style="margin:0 0 8px">Entering this secondary PIN on the Lock Screen opens a clean decoy inbox hiding all your real encrypted chats.</p>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <input type="password" id="inpDuressPin" placeholder="${hasDuress ? 'Enter new Duress PIN to replace' : 'Create Duress PIN (min 4 chars)'}" style="flex:1" autocomplete="new-password">
          <button type="button" class="btn btn-primary btn-sm" id="btnSaveDuressPin">Save</button>
        </div>
        ${hasDuress ? `<button type="button" class="btn btn-ghost btn-sm" id="btnClearDuressPin" style="margin-bottom:12px">Remove Duress PIN</button>` : ''}

        <div class="eyebrow" style="margin:10px 0 6px">DEAD-MAN'S AUTO-WIPE ON FAILED UNLOCKS</div>
        <p class="tiny muted" style="margin:0 0 8px">Automatically wipe cached keys, groups, and local vault data after repeated wrong passphrase attempts.</p>
        <div class="wa-sheet-list">
          ${(
            [
              { val: 0, label: 'Off (never auto-wipe)' },
              { val: 5, label: 'Wipe after 5 failed attempts' },
              { val: 10, label: 'Wipe after 10 failed attempts' },
            ] as const
          )
            .map(
              (o) => `<button type="button" class="wa-sheet-row" data-wipe-lim="${o.val}">
                ${ico(wipeLim === o.val ? 'check' : 'warn')}
                <span>${o.label}</span>
              </button>`
            )
            .join('')}
        </div>
      `);
      G('#btnBackDuress')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
      G('#btnSaveDuressPin')?.addEventListener('click', async () => {
        const pin = (G<HTMLInputElement>('#inpDuressPin')?.value || '').trim();
        if (pin.length < 4) {
          showErrorToast('Duress PIN must be at least 4 characters.');
          return;
        }
        await saveDuressPin(ownerKey, pin);
        showSuccessToast('Duress / Decoy Vault PIN armed!');
        render();
      });
      G('#btnClearDuressPin')?.addEventListener('click', () => {
        clearDuressPin(ownerKey);
        showSuccessToast('Duress PIN removed.');
        render();
      });
      document.querySelectorAll<HTMLButtonElement>('[data-wipe-lim]').forEach((b) => {
        b.addEventListener('click', () => {
          const lim = Number(b.dataset.wipeLim || '0') as AutoWipeLimit;
          setAutoWipeLimit(ownerKey, lim);
          showSuccessToast(lim > 0 ? `Auto-wipe armed for ${lim} failed unlocks.` : 'Auto-wipe disabled.');
          render();
        });
      });
    };
    render();
  }

  function openHiddenChatsSettingsModal(): void {
    const ownerKey = state.userId || state.email;
    const render = () => {
      const code = getSecretFolderCode(ownerKey);
      const hiddenIds = Array.from(loadHiddenChatsSet(ownerKey));
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackHidden">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('lock')}<span>Secret Hidden Chats</span></div>
        </div>
        <p class="tiny muted" style="margin:8px 0 10px">Hidden chats disappear from your Chats list. Type your <strong>Secret Code</strong> into the Chats search bar to reveal them anytime.</p>
        <div style="display:flex;gap:6px;margin-bottom:12px">
          <input type="text" id="inpSecretCode" value="${esc(code)}" placeholder="#777" maxlength="20" style="flex:1">
          <button type="button" class="btn btn-primary btn-sm" id="btnSaveSecretCode">Save code</button>
        </div>
        <div class="eyebrow" style="margin-bottom:6px">HIDDEN CHATS (${hiddenIds.length})</div>
        <div class="wa-group-pick-list" style="max-height:200px">
          ${
            hiddenIds.length > 0
              ? hiddenIds
                  .map((ck) => {
                    const name = isGroupChatKey(ck)
                      ? getGroupById(ownerKey, groupIdFromKey(ck))?.name || 'Hidden Group'
                      : resolvePeerInfo(ck).name;
                    return `<div class="wa-group-pick-row" style="justify-content:space-between">
                      <span style="font-weight:600;font-size:13.5px">${esc(name)}</span>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="btn btn-ghost btn-sm" data-open-hidden-chat="${esc(ck)}">Open</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-unhide-chat="${esc(ck)}">Unhide</button>
                      </div>
                    </div>`;
                  })
                  .join('')
              : `<div class="tiny muted" style="padding:14px 6px;text-align:center">No hidden chats yet. Long-press or tap ⋮ on any chat to hide &amp; lock it.</div>`
          }
        </div>
      `);
      G('#btnBackHidden')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
      G('#btnSaveSecretCode')?.addEventListener('click', () => {
        const val = (G<HTMLInputElement>('#inpSecretCode')?.value || '').trim();
        if (val.length < 3) {
          showErrorToast('Secret code must be at least 3 characters (e.g. #777).');
          return;
        }
        setSecretFolderCode(ownerKey, val);
        showSuccessToast(`Secret code saved: "${val}" — type it in Search to reveal hidden chats.`);
        render();
      });
      document.querySelectorAll<HTMLButtonElement>('[data-open-hidden-chat]').forEach((b) => {
        b.addEventListener('click', () => {
          const ck = b.dataset.openHiddenChat || '';
          if (!ck) return;
          closeModal();
          openChatThread(ck);
        });
      });
      document.querySelectorAll<HTMLButtonElement>('[data-unhide-chat]').forEach((b) => {
        b.addEventListener('click', () => {
          const ck = b.dataset.unhideChat || '';
          if (!ck) return;
          setChatHiddenLocked(ownerKey, ck, false);
          showSuccessToast('Chat restored to main Chats list.');
          render();
          void renderMailbox(false);
        });
      });
    };
    render();
  }

  function openAppIconDisguiseModal(): void {
    const native = getCyAndroid();
    const current = native?.getAppIconDisguise?.() || 'default';
    const opts = [
      { id: 'default', label: 'CY-CHATS (Default Emerald Shield)', sub: 'Standard CY-CHATS icon & name' },
      { id: 'calc', label: 'Calculator', sub: 'Disguise home screen icon & label as Calculator' },
      { id: 'notes', label: 'Quick Notes', sub: 'Disguise home screen icon & label as Quick Notes' },
      { id: 'weather', label: 'Weather', sub: 'Disguise home screen icon & label as Weather' },
    ];
    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackDisguise">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('eyeOff')}<span>Stealth App Icon Disguise</span></div>
      </div>
      <p class="tiny muted" style="margin:8px 0 12px">Switch CY-CHATS’s Android launcher icon &amp; name for extra privacy. Your launcher updates within a few seconds.</p>
      <div class="wa-sheet-list">
        ${opts
          .map(
            (o) => `<button type="button" class="wa-sheet-row" data-disguise-mode="${o.id}">
              ${ico(current === o.id ? 'check' : 'sparkles')}
              <span style="flex:1;text-align:left">
                <div style="font-weight:600">${esc(o.label)}</div>
                <div class="tiny muted">${esc(o.sub)}</div>
              </span>
            </button>`
          )
          .join('')}
      </div>
    `);
    G('#btnBackDisguise')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
    document.querySelectorAll<HTMLButtonElement>('[data-disguise-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        const mode = b.dataset.disguiseMode || 'default';
        if (!native?.setAppIconDisguise) {
          showErrorToast('Stealth launcher icon disguise is available in the CY-CHATS Android APK.');
          return;
        }
        const ok = native.setAppIconDisguise(mode);
        if (ok) {
          showSuccessToast(`Launcher icon switched to "${mode === 'default' ? 'CY-CHATS' : mode}". Home screen updates shortly.`);
          openAppIconDisguiseModal();
        } else {
          showErrorToast('Could not switch launcher icon on this device.');
        }
      });
    });
  }

  function openCyVaultBackupModal(): void {
    const importInput = document.createElement('input');
    importInput.type = 'file';
    importInput.accept = '.cyvault,application/json,text/plain,*/*';
    importInput.hidden = true;

    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackBackup">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('download')}<span>Encrypted .cyvault Backup</span></div>
      </div>
      <p class="tiny muted" style="margin:8px 0 12px">Export or restore your groups, themes, pinned keys, privacy settings, and Saved Vault offline using PBKDF2-SHA256 + AES-256-GCM. Zero cloud exposure.</p>
      <div class="field" style="margin-bottom:10px">
        <label for="inpBackupPw">Backup encryption password</label>
        <input type="password" id="inpBackupPw" placeholder="At least 6 characters" autocomplete="new-password">
      </div>
      <div id="backupErr" class="inline-err" style="display:none;margin-bottom:10px"></div>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-primary btn-block" id="btnExportCyVault">${ico('download')}<span>Export Encrypted .cyvault</span></button>
        <button type="button" class="btn btn-ghost btn-block" id="btnImportCyVault">${ico('vault')}<span>Import &amp; Restore .cyvault</span></button>
      </div>
    `);

    G('#btnBackBackup')?.addEventListener('click', () => openAccountSheetModal());
    G('#btnExportCyVault')?.addEventListener('click', async () => {
      clearInlineError('#backupErr');
      const pw = G<HTMLInputElement>('#inpBackupPw')?.value || '';
      try {
        const res = await exportEncryptedCyVault(pw);
        const blob = new Blob([res.content], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        showSuccessToast(`Exported ${res.filename} (${res.keyCount} encrypted vault entries)!`);
      } catch (err) {
        renderInlineError('#backupErr', err);
      }
    });
    G('#btnImportCyVault')?.addEventListener('click', () => {
      clearInlineError('#backupErr');
      const pw = G<HTMLInputElement>('#inpBackupPw')?.value || '';
      if (!pw) {
        renderInlineError('#backupErr', new Error('Enter your backup password above before choosing the .cyvault file.'));
        return;
      }
      importInput.value = '';
      importInput.click();
    });
    importInput.addEventListener('change', async () => {
      const f = importInput.files?.[0];
      if (!f) return;
      const pw = G<HTMLInputElement>('#inpBackupPw')?.value || '';
      try {
        const txt = await f.text();
        const count = await importEncryptedCyVault(txt, pw);
        showSuccessToast(`Restored ${count} encrypted entries from .cyvault!`);
        syncAllBoundUi();
        renderContactsDom();
        void renderMailbox(false);
        closeModal();
      } catch (err) {
        renderInlineError('#backupErr', err);
      }
    });
  }

  function openCreatePollModal(): void {
    const chatKey = state.selectedChatPeerId;
    if (!chatKey) return;
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('barChart')}<span>Create Encrypted Poll</span></div>
      <div class="field" style="margin-bottom:10px">
        <label for="pollQuestionInp">Question</label>
        <input type="text" id="pollQuestionInp" placeholder="e.g. Where should we meet?" maxlength="140">
      </div>
      <div class="eyebrow" style="margin-bottom:6px">OPTIONS (2–5)</div>
      <div id="pollOptsList" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
        <input type="text" class="wa-poll-opt-inp" placeholder="Option 1" maxlength="60">
        <input type="text" class="wa-poll-opt-inp" placeholder="Option 2" maxlength="60">
        <input type="text" class="wa-poll-opt-inp" placeholder="Option 3 (optional)" maxlength="60">
        <input type="text" class="wa-poll-opt-inp" placeholder="Option 4 (optional)" maxlength="60">
      </div>
      <label class="wa-group-pick-row" style="margin-bottom:12px">
        <input type="checkbox" id="cbPollMulti" class="wa-group-member-cb">
        <span style="font-size:13px">Allow multiple answers</span>
      </label>
      <div id="pollErr" class="inline-err" style="display:none;margin-bottom:8px"></div>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-primary btn-block" id="btnSendPollNow">${ico('send')}<span>Send Encrypted Poll</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);
    G('#pollQuestionInp')?.focus();
    G('#btnSendPollNow')?.addEventListener('click', async () => {
      clearInlineError('#pollErr');
      const q = (G<HTMLInputElement>('#pollQuestionInp')?.value || '').trim();
      const opts = Array.from(document.querySelectorAll<HTMLInputElement>('.wa-poll-opt-inp'))
        .map((i) => i.value.trim())
        .filter(Boolean);
      const multi = Boolean(G<HTMLInputElement>('#cbPollMulti')?.checked);
      if (!q) {
        renderInlineError('#pollErr', new Error('Enter a poll question.'));
        return;
      }
      if (opts.length < 2) {
        renderInlineError('#pollErr', new Error('Enter at least 2 poll options.'));
        return;
      }
      const btn = G<HTMLButtonElement>('#btnSendPollNow')!;
      await withButtonBusy(btn, 'Encrypting poll…', async () => {
        try {
          await sendEncryptedPoll(chatKey, q, opts, multi);
          closeModal();
          showSuccessToast('Encrypted poll sent!');
        } catch (err) {
          renderInlineError('#pollErr', err);
        }
      });
    });
  }

  function openScheduleMessageModal(): void {
    const chatKey = state.selectedChatPeerId;
    if (!chatKey) return;
    const ownerKey = state.userId || state.email;
    const peerName = isGroupChatKey(chatKey)
      ? getGroupById(ownerKey, groupIdFromKey(chatKey))?.name || 'Group'
      : resolvePeerInfo(chatKey).name;
    const draftText = (G<HTMLTextAreaElement>('#waThreadInput')?.value || '').trim();
    const existing = loadScheduledMessages(ownerKey).filter((s) => s.peerId === chatKey);
    const defaultDt = new Date(Date.now() + 15 * 60_000);
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const localIso = `${defaultDt.getFullYear()}-${pad2(defaultDt.getMonth() + 1)}-${pad2(defaultDt.getDate())}T${pad2(defaultDt.getHours())}:${pad2(defaultDt.getMinutes())}`;

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('clock')}<span>Schedule Encrypted Message</span></div>
      <div class="tiny muted" style="margin:-6px 0 10px">To: <strong>${esc(peerName)}</strong></div>
      <div class="field" style="margin-bottom:8px">
        <label for="schedMsgText">Message</label>
        <textarea id="schedMsgText" rows="2" placeholder="Write message to send later…">${esc(draftText)}</textarea>
      </div>
      <div class="field" style="margin-bottom:10px">
        <label for="schedMsgTime">Send time</label>
        <input type="datetime-local" id="schedMsgTime" value="${localIso}">
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="wa-pill" data-sched-quick="5">+5 min</button>
        <button type="button" class="wa-pill" data-sched-quick="60">+1 hour</button>
        <button type="button" class="wa-pill" data-sched-quick="1440">Tomorrow</button>
      </div>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-primary btn-block" id="btnConfirmSchedMsg">${ico('clock')}<span>Schedule Message</span></button>
      </div>
      ${
        existing.length > 0
          ? `<div class="eyebrow" style="margin:14px 0 6px">PENDING FOR THIS CHAT (${existing.length})</div>
             <div class="wa-group-pick-list" style="max-height:130px">
               ${existing
                 .map(
                   (s) => `<div class="wa-group-pick-row" style="justify-content:space-between">
                     <div style="min-width:0;flex:1">
                       <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.text)}</div>
                       <div class="tiny muted">${esc(formatShortTimestamp(new Date(s.sendAtMs).toISOString()))}</div>
                     </div>
                     <button type="button" class="icon-btn danger-ico" style="width:28px;height:28px" data-cancel-sched="${esc(s.id)}">${ico('trash')}</button>
                   </div>`
                 )
                 .join('')}
             </div>`
          : ''
      }
    `);

    document.querySelectorAll<HTMLButtonElement>('[data-sched-quick]').forEach((b) => {
      b.addEventListener('click', () => {
        const mins = Number(b.dataset.schedQuick || '15');
        const dt = new Date(Date.now() + mins * 60_000);
        const v = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
        const inp = G<HTMLInputElement>('#schedMsgTime');
        if (inp) inp.value = v;
      });
    });
    document.querySelectorAll<HTMLButtonElement>('[data-cancel-sched]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.cancelSched) removeScheduledMessage(ownerKey, b.dataset.cancelSched);
        openScheduleMessageModal();
      });
    });
    G('#btnConfirmSchedMsg')?.addEventListener('click', () => {
      const txt = (G<HTMLTextAreaElement>('#schedMsgText')?.value || '').trim();
      const val = G<HTMLInputElement>('#schedMsgTime')?.value || '';
      const ts = Date.parse(val);
      if (!txt) {
        showErrorToast('Enter a message to schedule.');
        return;
      }
      if (Number.isNaN(ts) || ts <= Date.now() + 15_000) {
        showErrorToast('Choose a future date & time.');
        return;
      }
      addScheduledMessage(ownerKey, { peerId: chatKey, peerName, text: txt, sendAtMs: ts });
      const ta = G<HTMLTextAreaElement>('#waThreadInput');
      if (ta && ta.value.trim() === txt) ta.value = '';
      closeModal();
      showSuccessToast(`Scheduled for ${formatShortTimestamp(new Date(ts).toISOString())}!`);
    });
  }

  function openReminderPickerModal(peerId: string, peerName: string, snippet: string): void {
    const ownerKey = state.userId || state.email;
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('bell')}<span>Remind Me About Message</span></div>
      <div class="wa-fp-box" style="margin:0 0 12px;font-size:13px">${esc(snippet.slice(0, 120) || 'Encrypted message')}</div>
      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" data-rem-mins="1">${ico('clock')}<span>In 1 minute (quick test)</span></button>
        <button type="button" class="wa-sheet-row" data-rem-mins="15">${ico('clock')}<span>In 15 minutes</span></button>
        <button type="button" class="wa-sheet-row" data-rem-mins="60">${ico('clock')}<span>In 1 hour</span></button>
        <button type="button" class="wa-sheet-row" data-rem-mins="180">${ico('clock')}<span>In 3 hours</span></button>
        <button type="button" class="wa-sheet-row" data-rem-mins="1440">${ico('clock')}<span>Tomorrow (24 hours)</span></button>
      </div>
    `);
    document.querySelectorAll<HTMLButtonElement>('[data-rem-mins]').forEach((b) => {
      b.addEventListener('click', () => {
        const mins = Number(b.dataset.remMins || '15');
        addMessageReminder(ownerKey, {
          peerId,
          peerName,
          snippet: snippet.slice(0, 90) || 'Encrypted message',
          remindAtMs: Date.now() + mins * 60_000,
        });
        closeModal();
        showSuccessToast(`Reminder set for ${mins === 1 ? '1 minute' : mins < 60 ? `${mins} minutes` : `${mins / 60} hour(s)`} from now!`);
      });
    });
  }

  function openThreadToolsSheet(): void {
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('paperclip')}<span>Attach &amp; Encrypted Tools</span></div>
      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" id="toolPickMedia">${ico('camera')}<span>Photo or Video <span class="tiny muted">(EXIF scrubbed · Watermark · View-Once)</span></span></button>
        <button type="button" class="wa-sheet-row" id="toolPickDoc">${ico('fileText')}<span>Encrypted Document / File <span class="tiny muted">(PDF, ZIP, DOC, up to 3 MB)</span></span></button>
        <button type="button" class="wa-sheet-row" id="toolCreatePoll">${ico('barChart')}<span>Create Encrypted Poll</span></button>
        <button type="button" class="wa-sheet-row" id="toolBurnText">${ico('flame')}<span>Burn-After-Reading Text: <strong>${burnAfterReadSeconds > 0 ? `${burnAfterReadSeconds}s ON` : 'Off'}</strong></span></button>
        <button type="button" class="wa-sheet-row" id="toolScheduleMsg">${ico('clock')}<span>Schedule Encrypted Message</span></button>
      </div>
    `);
    G('#toolPickMedia')?.addEventListener('click', () => {
      closeModal();
      G<HTMLInputElement>('#waThreadMediaInput')?.click();
    });
    G('#toolPickDoc')?.addEventListener('click', () => {
      closeModal();
      G<HTMLInputElement>('#waThreadDocInput')?.click();
    });
    G('#toolCreatePoll')?.addEventListener('click', () => openCreatePollModal());
    G('#toolScheduleMsg')?.addEventListener('click', () => openScheduleMessageModal());
    G('#toolBurnText')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('flame')}<span>Burn After Reading</span></div>
        <p class="tiny muted" style="margin:-4px 0 12px">Your next text message stays locked until the recipient taps to reveal it, then counts down and self-destructs on both devices.</p>
        <div class="wa-sheet-list">
          <button type="button" class="wa-sheet-row" data-set-burn="0">${ico(burnAfterReadSeconds === 0 ? 'check' : 'x')}<span>Off (normal message)</span></button>
          <button type="button" class="wa-sheet-row" data-set-burn="10">${ico(burnAfterReadSeconds === 10 ? 'check' : 'flame')}<span>Burn in 10 seconds after reading</span></button>
          <button type="button" class="wa-sheet-row" data-set-burn="30">${ico(burnAfterReadSeconds === 30 ? 'check' : 'flame')}<span>Burn in 30 seconds after reading</span></button>
          <button type="button" class="wa-sheet-row" data-set-burn="60">${ico(burnAfterReadSeconds === 60 ? 'check' : 'flame')}<span>Burn in 60 seconds after reading</span></button>
        </div>
      `);
      document.querySelectorAll<HTMLButtonElement>('[data-set-burn]').forEach((b) => {
        b.addEventListener('click', () => {
          burnAfterReadSeconds = Number(b.dataset.setBurn || '0') as 0 | 10 | 30 | 60;
          syncBurnBarUi();
          closeModal();
          if (burnAfterReadSeconds > 0) {
            showSuccessToast(`🔥 Next text will burn ${burnAfterReadSeconds}s after being read!`);
            G<HTMLTextAreaElement>('#waThreadInput')?.focus();
          }
        });
      });
    });
  }

  function openPresencePrivacyModal(): void {
    const ownerKey = state.userId || state.email;
    const cur = loadPresencePrivacy(ownerKey);
    const excludedSet = new Set(cur.excludedUserIds);
    let hideReceipts = cur.hideReadReceiptsForExcluded;

    const render = (selectedVis: PresenceVisibility) => {
      const contactsChecklist =
        selectedVis === 'except'
          ? `<div class="eyebrow" style="margin:10px 0 6px">HIDE MY ONLINE &amp; LAST SEEN FROM:</div>
             <div class="wa-group-pick-list" style="max-height:170px">
               ${
                 state.contacts.length > 0
                   ? state.contacts
                       .map(
                         (c) => `<label class="wa-group-pick-row">
                           <input type="checkbox" class="wa-pres-exc-cb" value="${esc(c.user_id)}" ${excludedSet.has(c.user_id) ? 'checked' : ''}>
                           <div style="flex:1;min-width:0">
                             <div style="font-weight:600;font-size:13.5px">${esc(c.display_name)}</div>
                             ${c.username ? `<div class="tiny muted mono">@${esc(c.username)}</div>` : ''}
                           </div>
                         </label>`
                       )
                       .join('')
                   : `<div class="tiny muted" style="padding:10px">No contacts yet.</div>`
               }
             </div>`
          : '';

      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackPresPriv">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('timer')}<span>Last Seen &amp; Online</span></div>
        </div>
        <p class="tiny muted" style="margin:8px 0 12px">Control who can see when you are online or your last seen timestamp.</p>
        <div class="wa-sheet-list">
          ${(
            [
              { id: 'everyone', label: 'Everyone' },
              { id: 'contacts', label: 'My contacts' },
              { id: 'except', label: 'My contacts except…' },
              { id: 'nobody', label: 'Nobody' },
            ] as const
          )
            .map(
              (opt) =>
                `<button type="button" class="wa-sheet-row" data-pres-vis="${opt.id}">
                  ${ico(selectedVis === opt.id ? 'check' : 'timer')}
                  <span>${opt.label}</span>
                </button>`
            )
            .join('')}
        </div>
        ${contactsChecklist}
        <label class="wa-group-pick-row" style="margin-top:10px">
          <input type="checkbox" id="cbHideReceiptsExcluded" class="wa-group-member-cb" ${hideReceipts ? 'checked' : ''}>
          <span style="font-size:13px">Also hide blue tick read receipts from hidden contacts</span>
        </label>
        <div class="wa-sheet-actions" style="margin-top:12px">
          <button type="button" class="btn btn-primary btn-block" id="btnSavePresencePrivacy">Save privacy setting</button>
        </div>
      `);

      G('#btnBackPresPriv')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
      document.querySelectorAll<HTMLButtonElement>('[data-pres-vis]').forEach((b) => {
        b.addEventListener('click', () => render(b.dataset.presVis as PresenceVisibility));
      });
      document.querySelectorAll<HTMLInputElement>('.wa-pres-exc-cb').forEach((cb) => {
        cb.addEventListener('change', () => {
          if (cb.checked) excludedSet.add(cb.value);
          else excludedSet.delete(cb.value);
        });
      });
      G<HTMLInputElement>('#cbHideReceiptsExcluded')?.addEventListener('change', (e) => {
        hideReceipts = (e.target as HTMLInputElement).checked;
      });
      G('#btnSavePresencePrivacy')?.addEventListener('click', () => {
        const nextCfg: PresencePrivacyConfig = {
          visibility: selectedVis,
          excludedUserIds: selectedVis === 'except' ? Array.from(excludedSet) : [],
          hideReadReceiptsForExcluded: hideReceipts,
        };
        savePresencePrivacy(ownerKey, nextCfg);
        showSuccessToast(`Last seen & online visible to: ${formatPresencePrivacyLabel(nextCfg)}.`);
        openSettingsCategoryModal('privacy');
      });
    };

    render(cur.visibility);
  }

  function openBlockedContactsModal(): void {
    const ownerKey = state.userId || state.email;
    const blockedIds = Array.from(loadBlockedPeersSet(ownerKey));
    const listHtml =
      blockedIds.length > 0
        ? blockedIds
            .map((pid) => {
              const info = resolvePeerInfo(pid);
              return `<div class="wa-group-pick-row" style="justify-content:space-between">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:14px">${esc(info.name)}</div>
                  ${info.username ? `<div class="tiny muted mono">@${esc(info.username)}</div>` : ''}
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-unblock-uid="${esc(pid)}">Unblock</button>
              </div>`;
            })
            .join('')
        : `<div class="tiny muted" style="padding:18px 4px;text-align:center">No blocked contacts.</div>`;

    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackBlocked">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('ban')}<span>Blocked Contacts</span></div>
      </div>
      <div class="wa-group-pick-list" style="margin-top:10px">${listHtml}</div>
    `);
    G('#btnBackBlocked')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
    document.querySelectorAll<HTMLButtonElement>('[data-unblock-uid]').forEach((b) => {
      b.addEventListener('click', () => {
        const pid = b.dataset.unblockUid || '';
        setPeerBlocked(ownerKey, pid, false);
        showSuccessToast('Contact unblocked.');
        openBlockedContactsModal();
        void renderMailbox(false);
      });
    });
  }

  function toggleBlockPeerWithConfirm(peerId: string, peerName: string): void {
    const ownerKey = state.userId || state.email;
    const currentlyBlocked = isPeerBlocked(ownerKey, peerId);
    if (currentlyBlocked) {
      setPeerBlocked(ownerKey, peerId, false);
      closeModal();
      showSuccessToast(`Unblocked ${peerName}.`);
      void renderMailbox(false);
      return;
    }
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('ban')}<span>Block ${esc(peerName)}?</span></div>
      <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
        Blocked contacts will no longer be able to ring your phone or send you message alerts. You can unblock them anytime from Chat options or Privacy Settings.
      </p>
      <div class="wa-sheet-actions">
        <button type="button" class="btn btn-danger btn-block" id="btnConfirmBlockPeer">${ico('ban')}<span>Yes, block ${esc(peerName)}</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);
    G('#btnConfirmBlockPeer')?.addEventListener('click', () => {
      setPeerBlocked(ownerKey, peerId, true);
      closeModal();
      showSuccessToast(`${peerName} blocked.`);
      void renderMailbox(false);
    });
  }

  function openChatThemeModal(scopeChatKey?: string, chatName?: string): void {
    const ownerKey = state.userId || state.email;
    const isPerChat = Boolean(scopeChatKey);
    const draft: ChatThemeConfig = {
      ...(isPerChat && scopeChatKey
        ? resolveEffectiveChatTheme(ownerKey, scopeChatKey)
        : loadGlobalChatTheme(ownerKey)),
    };

    const wallInput = document.createElement('input');
    wallInput.type = 'file';
    wallInput.accept = 'image/*';
    wallInput.hidden = true;

    const render = () => {
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackTheme">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('palette')}<span>${isPerChat ? `Theme · ${esc(chatName || 'Chat')}` : 'Chat Theme & Wallpaper'}</span></div>
        </div>
        <div class="wa-theme-preview-box" id="waThemePreviewBox">
          <div class="wa-theme-preview-in">Hey! How does this new theme look?</div>
          <div class="wa-theme-preview-out">Looks awesome &amp; super clean! 🔒</div>
        </div>

        <div class="eyebrow" style="margin:10px 0 6px">CHAT WALLPAPER</div>
        <div class="wa-wall-grid">
          ${WALLPAPER_PRESETS.map(
            (p) =>
              `<button type="button" class="wa-wall-chip${draft.wallpaperPresetId === p.id ? ' active' : ''}" data-wall-preset="${p.id}" title="${esc(p.name)}">
                <span class="wa-wall-swatch" style="background:${p.swatch}"></span>
                <span>${esc(p.name)}</span>
              </button>`
          ).join('')}
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin:8px 0 10px;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost btn-sm" id="btnUploadWallImg">${ico('image')}<span>Upload wallpaper photo</span></button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer">
            <span>Solid color</span>
            <input type="color" id="inpWallSolidColor" value="${esc(draft.wallpaperSolidColor || '#0f2922')}" style="width:20px;height:20px;border:none;background:none;padding:0;margin-left:4px">
          </label>
          ${draft.wallpaperImageDataUrl ? `<button type="button" class="btn btn-ghost btn-sm" id="btnRemoveWallImg">${ico('trash')}<span>Remove photo</span></button>` : ''}
        </div>
        ${
          draft.wallpaperPresetId === 'image' && draft.wallpaperImageDataUrl
            ? `<label class="tiny muted" style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                <span>Wallpaper dim</span>
                <input type="range" id="inpWallDim" min="0" max="70" value="${draft.wallpaperDim ?? 24}" style="flex:1;accent-color:var(--brand)">
              </label>`
            : ''
        }

        <div class="eyebrow" style="margin:8px 0 6px">YOUR MESSAGE BUBBLE COLOR (SENDER)</div>
        <div class="wa-color-row">
          ${SENDER_BUBBLE_COLORS.map(
            (c) =>
              `<button type="button" class="wa-color-dot${draft.senderBg.toLowerCase() === c.hex ? ' active' : ''}" data-sender-col="${c.hex}" style="background:${c.hex}" title="${esc(c.name)}"></button>`
          ).join('')}
          <input type="color" id="inpSenderCustom" class="wa-color-picker" value="${esc(draft.senderBg || '#059669')}" title="Custom sender color">
        </div>

        <div class="eyebrow" style="margin:10px 0 6px">CONTACT MESSAGE BUBBLE COLOR (RECEIVER)</div>
        <div class="wa-color-row">
          ${RECEIVER_BUBBLE_COLORS.map(
            (c) =>
              `<button type="button" class="wa-color-dot${(draft.receiverBg || '').toLowerCase() === c.hex ? ' active' : ''}" data-recv-col="${c.hex}" style="background:${c.hex}" title="${esc(c.name)}"></button>`
          ).join('')}
          <input type="color" id="inpRecvCustom" class="wa-color-picker" value="${esc(draft.receiverBg || '#ffffff')}" title="Custom receiver color">
        </div>

        <div class="wa-sheet-actions" style="margin-top:14px">
          <button type="button" class="btn btn-primary btn-block" id="btnSaveChatTheme">${ico('check')}<span>Apply ${isPerChat ? 'to this chat' : 'to all chats'}</span></button>
          <button type="button" class="btn btn-ghost btn-block" id="btnResetChatTheme">${isPerChat ? 'Reset to default theme' : 'Reset to Classic'}</button>
        </div>
      `);

      const prevBox = G<HTMLElement>('#waThemePreviewBox');
      applyChatThemeToElement(prevBox, draft);

      G('#btnBackTheme')?.addEventListener('click', () => {
        if (isPerChat) closeModal();
        else openAccountSheetModal();
      });

      document.querySelectorAll<HTMLButtonElement>('[data-wall-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          draft.wallpaperPresetId = b.dataset.wallPreset || 'default';
          render();
        });
      });
      G<HTMLInputElement>('#inpWallSolidColor')?.addEventListener('input', (e) => {
        draft.wallpaperPresetId = 'solid';
        draft.wallpaperSolidColor = (e.target as HTMLInputElement).value;
        applyChatThemeToElement(G<HTMLElement>('#waThemePreviewBox'), draft);
      });
      G('#btnUploadWallImg')?.addEventListener('click', () => {
        wallInput.value = '';
        wallInput.click();
      });
      G('#btnRemoveWallImg')?.addEventListener('click', () => {
        draft.wallpaperImageDataUrl = undefined;
        draft.wallpaperPresetId = 'default';
        render();
      });
      G<HTMLInputElement>('#inpWallDim')?.addEventListener('input', (e) => {
        draft.wallpaperDim = Number((e.target as HTMLInputElement).value || '24');
        applyChatThemeToElement(G<HTMLElement>('#waThemePreviewBox'), draft);
      });

      document.querySelectorAll<HTMLButtonElement>('[data-sender-col]').forEach((b) => {
        b.addEventListener('click', () => {
          draft.senderBg = b.dataset.senderCol || '#059669';
          render();
        });
      });
      G<HTMLInputElement>('#inpSenderCustom')?.addEventListener('input', (e) => {
        draft.senderBg = (e.target as HTMLInputElement).value;
        applyChatThemeToElement(G<HTMLElement>('#waThemePreviewBox'), draft);
      });

      document.querySelectorAll<HTMLButtonElement>('[data-recv-col]').forEach((b) => {
        b.addEventListener('click', () => {
          draft.receiverBg = b.dataset.recvCol || '';
          render();
        });
      });
      G<HTMLInputElement>('#inpRecvCustom')?.addEventListener('input', (e) => {
        draft.receiverBg = (e.target as HTMLInputElement).value;
        applyChatThemeToElement(G<HTMLElement>('#waThemePreviewBox'), draft);
      });

      G('#btnSaveChatTheme')?.addEventListener('click', () => {
        if (isPerChat && scopeChatKey) {
          savePeerChatThemeOverride(ownerKey, scopeChatKey, draft);
        } else {
          saveGlobalChatTheme(ownerKey, draft);
        }
        applyChatThemeToElement(G<HTMLElement>('#waThreadView'), resolveEffectiveChatTheme(ownerKey, state.selectedChatPeerId));
        closeModal();
        hapticFeedback('success');
        showSuccessToast(isPerChat ? `Theme applied to ${chatName || 'chat'}!` : 'Default chat theme updated!');
      });

      G('#btnResetChatTheme')?.addEventListener('click', () => {
        if (isPerChat && scopeChatKey) {
          savePeerChatThemeOverride(ownerKey, scopeChatKey, null);
        } else {
          saveGlobalChatTheme(ownerKey, {
            wallpaperPresetId: 'default',
            wallpaperDim: 18,
            senderBg: '#059669',
            receiverBg: '',
          });
        }
        applyChatThemeToElement(G<HTMLElement>('#waThreadView'), resolveEffectiveChatTheme(ownerKey, state.selectedChatPeerId));
        closeModal();
        showSuccessToast('Chat theme reset to default.');
      });
    };

    wallInput.onchange = async () => {
      const f = wallInput.files?.[0];
      if (!f) return;
      try {
        draft.wallpaperImageDataUrl = await processWallpaperImageFile(f);
        draft.wallpaperPresetId = 'image';
        render();
      } catch (err) {
        showErrorToast(err instanceof Error ? err.message : 'Unable to load wallpaper image.');
      }
    };

    render();
  }

  async function openChatMediaLinksModal(chatKey: string, chatName: string): Promise<void> {
    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory) {
      showErrorToast('Unlock your key to browse decrypted Media & Links.');
      return;
    }
    const isGroup = isGroupChatKey(chatKey);
    const gid = isGroup ? groupIdFromKey(chatKey) : '';
    const allRecs = Array.from(
      new Map([...state.inbox, ...state.sent, ...state.archived].map((m) => [m.id, m])).values()
    ).sort((a, b) => b.created_at.localeCompare(a.created_at));

    const mediaItems: Array<{ id: string; url: string; mime: string; timeStr: string }> = [];
    const linkItems: Array<{ id: string; url: string; text: string; timeStr: string }> = [];
    const voiceItems: Array<{ id: string; url: string; duration: number; timeStr: string; sender: string }> = [];

    const urlRegex = /((?:https?:\/\/|www\.)[^\s<>"]+)/gi;

    for (const m of allRecs) {
      if (!isGroup && m.sender_id !== chatKey && m.recipient_id !== chatKey) continue;
      let plain = '';
      try {
        plain = await decryptMessageEnvelope(m, state.privateKeyInMemory, m.sender_id === state.userId);
      } catch {
        continue;
      }
      let text = plain;
      let mediaMeta: EncryptedAttachmentMeta | null = null;
      let isVoice = false;
      let vDur = 1;
      let isViewOnce = false;

      if (plain.startsWith('{')) {
        try {
          const p = JSON.parse(plain);
          if (isOpaqueControlJson(p)) {
            continue;
          }
          if (isGroup) {
            if (p?.type !== 'group_msg' || p.group_id !== gid) continue;
          } else if (p?.type === 'group_msg') {
            continue;
          }
          if (p?.expires_at && Date.parse(p.expires_at) <= Date.now()) continue;
          text = typeof p?.text === 'string' ? p.text : '';
          if (p?.media?.blob_id) {
            mediaMeta = p.media as EncryptedAttachmentMeta;
            const isAudMime = String(p?.media?.mime || '').startsWith('audio/');
            if (p?.type === 'voice' || p?.voice || p?.voice_duration || isAudMime) {
              isVoice = true;
              vDur = Number(p.duration || p.voice_duration || 1);
            } else {
              isViewOnce = p?.type === 'view_once' || Boolean(p?.view_once);
            }
          }
        } catch {
          if (isGroup) continue;
        }
      } else if (isGroup) {
        continue;
      }

      const timeStr = formatShortTimestamp(m.created_at);
      if (mediaMeta && !isViewOnce) {
        const resolved = await resolveDecryptedMediaObjectUrl(mediaMeta);
        if (resolved) {
          if (isVoice) {
            voiceItems.push({
              id: m.id,
              url: resolved.url,
              duration: vDur,
              timeStr,
              sender: m.sender_id === state.userId ? 'You' : m.sender_name || chatName,
            });
          } else {
            mediaItems.push({ id: m.id, url: resolved.url, mime: resolved.mime, timeStr });
          }
        }
      }
      if (text) {
        const matches = text.match(urlRegex);
        if (matches) {
          for (const rawUrl of matches) {
            const href = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
            linkItems.push({ id: m.id, url: href, text: text.slice(0, 90), timeStr });
          }
        }
      }
    }

    let activeTab: 'media' | 'links' | 'voice' = 'media';

    const renderGallery = () => {
      let bodyHtml = '';
      if (activeTab === 'media') {
        bodyHtml =
          mediaItems.length > 0
            ? `<div class="wa-gallery-grid">
                ${mediaItems
                  .map((it) =>
                    it.mime.startsWith('video/')
                      ? `<div class="wa-gallery-tile"><video src="${esc(it.url)}" playsinline muted preload="metadata"></video><span class="wa-gallery-vid-tag">${ico('video')}</span></div>`
                      : `<button type="button" class="wa-gallery-tile" data-zoom-src="${esc(it.url)}"><img src="${esc(it.url)}" alt="Shared media"></button>`
                  )
                  .join('')}
              </div>`
            : `<div class="tiny muted" style="text-align:center;padding:24px 8px">No photos or videos shared in this chat yet.</div>`;
      } else if (activeTab === 'links') {
        bodyHtml =
          linkItems.length > 0
            ? `<div class="wa-sheet-list">
                ${linkItems
                  .map(
                    (lk) => `<a class="wa-sheet-row" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">
                      ${ico('link')}
                      <span style="min-width:0;flex:1">
                        <div style="font-weight:600;color:var(--brand);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(lk.url)}</div>
                        <div class="tiny muted">${esc(lk.timeStr)}</div>
                      </span>
                    </a>`
                  )
                  .join('')}
              </div>`
            : `<div class="tiny muted" style="text-align:center;padding:24px 8px">No links shared in this chat yet.</div>`;
      } else {
        bodyHtml =
          voiceItems.length > 0
            ? `<div class="wa-sheet-list">
                ${voiceItems
                  .map(
                    (vc) => `<div class="wa-sheet-row" style="cursor:default">
                      <button type="button" class="wa-voice-play-btn" style="width:32px;height:32px" data-voice-toggle="${esc(vc.id)}" data-voice-url="${esc(vc.url)}">${ico('play')}</button>
                      <span style="min-width:0;flex:1">
                        <div style="font-weight:600;font-size:13.5px">${esc(vc.sender)} · ${formatDurationMMSS(vc.duration)}</div>
                        <div class="tiny muted">${esc(vc.timeStr)}</div>
                      </span>
                    </div>`
                  )
                  .join('')}
              </div>`
            : `<div class="tiny muted" style="text-align:center;padding:24px 8px">No voice notes shared in this chat yet.</div>`;
      }

      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('image')}<span>Media, Links &amp; Voice</span></div>
        <div class="tiny muted" style="margin:-6px 0 10px">${esc(chatName)}</div>
        <div class="wa-gallery-tabs">
          <button type="button" class="wa-pill${activeTab === 'media' ? ' active' : ''}" data-gal-tab="media">Media (${mediaItems.length})</button>
          <button type="button" class="wa-pill${activeTab === 'links' ? ' active' : ''}" data-gal-tab="links">Links (${linkItems.length})</button>
          <button type="button" class="wa-pill${activeTab === 'voice' ? ' active' : ''}" data-gal-tab="voice">Voice (${voiceItems.length})</button>
        </div>
        <div style="max-height:55vh;overflow-y:auto;margin-top:10px">${bodyHtml}</div>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal style="margin-top:12px">Close</button>
      `);

      document.querySelectorAll<HTMLButtonElement>('[data-gal-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          activeTab = b.dataset.galTab as 'media' | 'links' | 'voice';
          renderGallery();
        });
      });
    };

    renderGallery();
  }

  function openSettingsCategoryModal(category: 'account' | 'privacy' | 'notifications' | 'keys'): void {
    const ownerId = state.userId || state.email;
    const ownPhoto = ownerId ? loadProfilePhoto(ownerId) : null;
    const photoPriv = loadProfilePhotoPrivacy(ownerId);
    const isUnlocked = state.keyState === 'unlocked' && state.privateKeyInMemory !== null;
    const soundsOn = isSoundEnabled();
    const notifAvailable = typeof Notification !== 'undefined' && Notification.permission === 'default';

    if (category === 'account') {
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackSettings">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('atSign')}<span>Account</span></div>
        </div>
        <div class="wa-sheet-list" style="margin-top:8px">
          <button type="button" class="wa-sheet-row" id="accEditUsername">${ico('atSign')}<span>Change username: <strong>${state.username ? `@${esc(state.username)}` : 'Set username'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accManagePhoto">${ico('camera')}<span>Profile photo: <strong>${ownPhoto ? 'View, edit or remove' : 'Upload photo'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accPhotoPrivacyQuick">${ico('eye')}<span>Profile photo privacy: <strong>${esc(formatPhotoPrivacyLabel(photoPriv))}</strong></span></button>
          <button type="button" class="wa-sheet-row danger" data-action="logout">${ico('x')}<span>Sign out</span></button>
        </div>
      `);
      G('#btnBackSettings')?.addEventListener('click', () => openAccountSheetModal());
      G('#accEditUsername')?.addEventListener('click', () => openChangeUsernameModal());
      G('#accManagePhoto')?.addEventListener('click', () => openProfilePhotoManagerModal());
      G('#accPhotoPrivacyQuick')?.addEventListener('click', () => openProfilePhotoPrivacyModal('photo'));
      return;
    }

    if (category === 'privacy') {
      const bioEnabled = Boolean(getCyAndroid()?.hasBiometricEnrollment?.(state.userId));
      const appLockOn = isAppLaunchLockEnabled();
      const presPriv = loadPresencePrivacy(ownerId);
      const blockedCount = loadBlockedPeersSet(ownerId).size;
      const typingOn = isTypingBroadcastEnabled(ownerId);
      const duressArmed = hasDuressPin(ownerId) || getAutoWipeLimit(ownerId) > 0;
      const hiddenCnt = loadHiddenChatsSet(ownerId).size;
      const curDisguise = getCyAndroid()?.getAppIconDisguise?.() || 'default';
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackSettings">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('shieldCheck')}<span>Privacy &amp; Security</span></div>
        </div>
        <div class="wa-sheet-list" style="margin-top:8px">
          <button type="button" class="wa-sheet-row" id="accPresencePrivMenu">${ico('timer')}<span>Last seen &amp; online: <strong>${esc(formatPresencePrivacyLabel(presPriv))}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accPhotoPrivMenu">${ico('eye')}<span>Profile photo privacy: <strong>${esc(formatPhotoPrivacyLabel(photoPriv))}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accTypingPrivBtn">${ico('chat')}<span>Typing &amp; recording indicators: <strong>${typingOn ? 'On' : 'Off'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accAppLockMenu">${ico('lock')}<span>App lock: <strong>${appLockOn ? formatAppLockDelayLabel(getAppLockDelayMinutes()) : 'Off'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accBiometricBtn">${ico('fingerprint')}<span>Biometric unlock: <strong>${bioEnabled ? 'Enabled' : 'Set up'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accDuressMenu">${ico('shield')}<span>Duress PIN &amp; Auto-Wipe: <strong>${duressArmed ? 'Armed' : 'Off'}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accHiddenChatsMenu">${ico('lock')}<span>Secret hidden chats: <strong>${hiddenCnt}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accDisguiseIconMenu">${ico('eyeOff')}<span>Stealth app icon: <strong>${curDisguise === 'default' ? 'Default' : esc(curDisguise)}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accBlockedMenu">${ico('ban')}<span>Blocked contacts: <strong>${blockedCount}</strong></span></button>
          <button type="button" class="wa-sheet-row" id="accGoSecurity">${ico('shield')}<span>Security · CIA Triad</span></button>
        </div>
      `);
      G('#btnBackSettings')?.addEventListener('click', () => openAccountSheetModal());
      G('#accPresencePrivMenu')?.addEventListener('click', () => openPresencePrivacyModal());
      G('#accTypingPrivBtn')?.addEventListener('click', () => {
        setTypingBroadcastEnabled(ownerId, !typingOn);
        showSuccessToast(!typingOn ? 'Typing & recording indicators enabled.' : 'Typing & recording indicators hidden.');
        openSettingsCategoryModal('privacy');
      });
      G('#accAppLockMenu')?.addEventListener('click', () => openAppLockSettingsModal());
      G('#accPhotoPrivMenu')?.addEventListener('click', () => openProfilePhotoPrivacyModal('privacy'));
      G('#accDuressMenu')?.addEventListener('click', () => openDuressAutoWipeModal());
      G('#accHiddenChatsMenu')?.addEventListener('click', () => openHiddenChatsSettingsModal());
      G('#accDisguiseIconMenu')?.addEventListener('click', () => openAppIconDisguiseModal());
      G('#accBlockedMenu')?.addEventListener('click', () => openBlockedContactsModal());
      G('#accBiometricBtn')?.addEventListener('click', () => {
        const native = getCyAndroid();
        if (!native || !native.isBiometricAvailable?.()) {
          showErrorToast('Fingerprint / biometric unlock is available on Android devices with a fingerprint set up in Settings.');
          return;
        }
        const alreadyEnrolled = Boolean(native.hasBiometricEnrollment?.(state.userId));
        if (alreadyEnrolled) {
          openModal(`
            <div id="modalTitle" class="sheet-title">${ico('fingerprint')}<span>Biometric Unlock</span></div>
            <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
              Fingerprint unlock is currently <strong>enabled</strong> on this device.
            </p>
            <div class="wa-sheet-actions">
              <button type="button" class="btn btn-danger btn-block" id="btnDisableBio">Disable Biometric Unlock</button>
              <button type="button" class="btn btn-ghost btn-block" id="btnCancelBio">Back</button>
            </div>
          `);
          G('#btnCancelBio')?.addEventListener('click', () => openSettingsCategoryModal('privacy'));
          G('#btnDisableBio')?.addEventListener('click', () => {
            native.clearBiometric?.(state.userId);
            syncAllBoundUi();
            showSuccessToast('Biometric unlock disabled.');
            openSettingsCategoryModal('privacy');
          });
          return;
        }
        if (!isUnlocked || !lastUnlockedPassphrase) {
          closeModal();
          showErrorToast('Unlock your chats with your passphrase once first, then set up Biometric Unlock.');
          return;
        }
        native.enrollBiometric?.(state.userId, lastUnlockedPassphrase);
      });
      G('#accGoSecurity')?.addEventListener('click', () => {
        closeModal();
        goToScreenNumber(14);
      });
      return;
    }

    if (category === 'notifications') {
      openModal(`
        <div class="wa-cat-back-head">
          <button type="button" class="icon-btn" id="btnBackSettings">${ico('back')}</button>
          <div id="modalTitle" class="sheet-title" style="margin:0">${ico('bell')}<span>Notifications &amp; Calls</span></div>
        </div>
        <div class="wa-sheet-list" style="margin-top:8px">
          <button type="button" class="wa-sheet-row" id="accToggleSounds">${ico(soundsOn ? 'volume' : 'volumeOff')}<span>Sounds &amp; ringtones: <strong>${soundsOn ? 'On' : 'Off'}</strong></span></button>
          ${notifAvailable ? `<button type="button" class="wa-sheet-row" id="accEnableAlerts">${ico('bell')}<span>Enable message alerts</span></button>` : ''}
          ${getCyAndroid()?.openBatterySettings ? `<button type="button" class="wa-sheet-row" id="accBatteryBtn">${ico('bolt')}<span>Background battery settings</span></button>` : ''}
        </div>
      `);
      G('#btnBackSettings')?.addEventListener('click', () => openAccountSheetModal());
      G('#accToggleSounds')?.addEventListener('click', () => {
        const next = !isSoundEnabled();
        setSoundEnabled(next);
        if (next) playMessageReceivedSound();
        showSuccessToast(next ? 'Sounds & ringtones enabled.' : 'Sounds & ringtones muted.');
        openSettingsCategoryModal('notifications');
      });
      G('#accEnableAlerts')?.addEventListener('click', async () => {
        if (typeof Notification !== 'undefined') {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') showSuccessToast('Sender-only alerts enabled.');
        }
        openSettingsCategoryModal('notifications');
      });
      G('#accBatteryBtn')?.addEventListener('click', () => {
        closeModal();
        getCyAndroid()?.openBatterySettings?.();
      });
      return;
    }

    // category === 'keys'
    openModal(`
      <div class="wa-cat-back-head">
        <button type="button" class="icon-btn" id="btnBackSettings">${ico('back')}</button>
        <div id="modalTitle" class="sheet-title" style="margin:0">${ico('key')}<span>Encryption Keys</span></div>
      </div>
      ${
        state.ownFingerprint
          ? `<div class="wa-fp-box" style="margin:10px 0 12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span class="eyebrow">MY KEY FINGERPRINT (SHA-256)</span>
                <button type="button" class="link-btn tiny" data-copy-text="${esc(state.ownFingerprint)}" data-copy-label="Fingerprint copied.">Copy</button>
              </div>
              <div class="mono tiny" style="word-break:break-all;color:var(--ink)">${esc(state.ownFingerprint)}</div>
            </div>`
          : ''
      }
      <div class="wa-sheet-list">
        ${isUnlocked ? `<button type="button" class="wa-sheet-row" id="accLockKey">${ico('lock')}<span>Lock messages now</span></button>` : ''}
        <button type="button" class="wa-sheet-row" id="accReplaceKey">${ico('key')}<span>Replace encryption keypair</span></button>
      </div>
    `);
    G('#btnBackSettings')?.addEventListener('click', () => openAccountSheetModal());
    G('#accLockKey')?.addEventListener('click', () => {
      closeModal();
      showAppLockScreen(false);
      showSuccessToast('Vault locked on this device.');
    });
    G('#accReplaceKey')?.addEventListener('click', () => {
      closeModal();
      goToScreenNumber(12);
    });
  }

  function openAccountSheetModal(): void {
    const ownerId = state.userId || state.email;
    const init = initialsFromIdentity(state.displayName, state.email);
    const ownPhoto = ownerId ? loadProfilePhoto(ownerId) : null;
    const isUnlocked = state.keyState === 'unlocked' && state.privateKeyInMemory !== null;
    const appLockOn = isAppLaunchLockEnabled();
    const soundsOn = isSoundEnabled();

    openModal(`
      <div id="modalTitle" style="position:absolute;left:-9999px">Settings</div>
      <div class="wa-account-head" style="margin-bottom:12px">
        <button type="button" class="wa-photo-avatar-btn" id="accPhotoBtn" title="View or edit profile photo" aria-label="View or edit profile photo">
          <div class="avatar you-badge${ownPhoto ? ' has-photo' : ''}" style="width:56px;height:56px;font-size:18px">${renderAvatarInnerHtml(ownPhoto, init)}</div>
          <span class="wa-photo-cam">${ico('camera')}</span>
        </button>
        <div style="min-width:0;flex:1">
          <div style="font-weight:700;font-size:17px">${esc(state.displayName || 'CY-CHATS User')}</div>
          <div class="mono tiny muted">${state.username ? `@${esc(state.username)}` : 'Tap Account to set @username'}</div>
        </div>
        <span class="chip ${isUnlocked ? 'success' : 'caution'}">${isUnlocked ? 'Unlocked' : 'Locked'}</span>
      </div>
      <div class="wa-settings-cats">
        <button type="button" class="wa-settings-cat-row" id="accOpenSecurityAudit">
          <span class="wa-cat-ico">${ico('sparkles')}</span>
          <span class="wa-cat-body">
            <strong>Security Score &amp; Privacy Audit</strong>
            <span>Live defense rating, Duress PIN &amp; one-tap hardening</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" id="accOpenSavedVault">
          <span class="wa-cat-ico">${ico('vault')}</span>
          <span class="wa-cat-body">
            <strong>Saved Vault (Note to Self)</strong>
            <span>Private encrypted notes, passwords &amp; personal snippets</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" data-settings-cat="account">
          <span class="wa-cat-ico">${ico('atSign')}</span>
          <span class="wa-cat-body">
            <strong>Account</strong>
            <span>Change @username, profile photo &amp; privacy, sign out</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" id="accOpenThemeStudio">
          <span class="wa-cat-ico">${ico('palette')}</span>
          <span class="wa-cat-body">
            <strong>Chat Theme &amp; Wallpaper</strong>
            <span>Wallpapers, custom photo, sender &amp; receiver colors</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" id="accOpenCyVaultBackup">
          <span class="wa-cat-ico">${ico('download')}</span>
          <span class="wa-cat-body">
            <strong>Encrypted .cyvault Backup</strong>
            <span>Offline AES-256 export &amp; restore — zero cloud exposure</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" data-settings-cat="privacy">
          <span class="wa-cat-ico">${ico('shieldCheck')}</span>
          <span class="wa-cat-body">
            <strong>Privacy &amp; Security</strong>
            <span>App lock (${appLockOn ? formatAppLockDelayLabel(getAppLockDelayMinutes()) : 'Off'}), biometrics, blocked</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" data-settings-cat="notifications">
          <span class="wa-cat-ico">${ico('bell')}</span>
          <span class="wa-cat-body">
            <strong>Notifications &amp; Calls</strong>
            <span>Sounds ${soundsOn ? 'on' : 'muted'}, alerts, background battery</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
        <button type="button" class="wa-settings-cat-row" data-settings-cat="keys">
          <span class="wa-cat-ico">${ico('key')}</span>
          <span class="wa-cat-body">
            <strong>Encryption Keys</strong>
            <span>Key fingerprint, lock vault, rotate keypair</span>
          </span>
          <span class="wa-cat-chev">${ico('chevronRight')}</span>
        </button>
      </div>
    `);

    G('#accPhotoBtn')?.addEventListener('click', () => openProfilePhotoManagerModal());
    G('#accOpenSecurityAudit')?.addEventListener('click', () => openSecurityAuditModal());
    G('#accOpenSavedVault')?.addEventListener('click', () => openSavedVaultModal());
    G('#accOpenCyVaultBackup')?.addEventListener('click', () => openCyVaultBackupModal());
    G('#accOpenThemeStudio')?.addEventListener('click', () => openChatThemeModal());
    document.querySelectorAll<HTMLButtonElement>('[data-settings-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.settingsCat as 'account' | 'privacy' | 'notifications' | 'keys';
        openSettingsCategoryModal(cat);
      });
    });
  }

  function openCreateGroupModal(): void {
    const eligible = state.contacts.filter((c) => c.has_keys);
    const listHtml =
      eligible.length > 0
        ? eligible
            .map((c) => {
              const init = initialsFromIdentity(c.display_name, null);
              return `<label class="wa-group-pick-row">
                <input type="checkbox" class="wa-group-member-cb" value="${esc(c.user_id)}">
                <div class="avatar" style="width:36px;height:36px;font-size:13px">${esc(init)}</div>
                <div style="flex:1;min-width:0">
                  <div style="font-weight:600;font-size:14px">${esc(c.display_name)}</div>
                  <div class="tiny muted mono">${c.username ? `@${esc(c.username)}` : 'Contact'}</div>
                </div>
              </label>`;
            })
            .join('')
        : `<div class="muted tiny" style="padding:14px 4px;text-align:center">Add contacts with encryption keys first to create a group.</div>`;

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('users')}<span>New Encrypted Group</span></div>
      <div class="field" style="margin-bottom:10px">
        <label for="newGroupNameInput">Group name</label>
        <input id="newGroupNameInput" type="text" maxlength="50" placeholder="e.g. Family, Cyber Team, Friends…" autocomplete="off">
      </div>
      <div class="eyebrow" style="margin-bottom:6px">SELECT MEMBERS</div>
      <div class="wa-group-pick-list">${listHtml}</div>
      <div id="createGroupErr" class="inline-err" style="display:none;margin-top:8px"></div>
      <div class="wa-sheet-actions" style="margin-top:12px">
        <button type="button" class="btn btn-primary btn-block" id="btnConfirmCreateGroup">${ico('users')}<span>Create Group</span></button>
        <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
      </div>
    `);

    G('#newGroupNameInput')?.focus();
    G('#btnConfirmCreateGroup')?.addEventListener('click', async () => {
      clearInlineError('#createGroupErr');
      if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) {
        renderInlineError('#createGroupErr', new Error('Unlock your encryption key before creating a group.'));
        return;
      }
      const gName = (G<HTMLInputElement>('#newGroupNameInput')?.value || '').trim();
      if (!gName) {
        renderInlineError('#createGroupErr', new Error('Enter a group name.'));
        G<HTMLInputElement>('#newGroupNameInput')?.focus();
        return;
      }
      const selectedIds = Array.from(document.querySelectorAll<HTMLInputElement>('.wa-group-member-cb:checked')).map(
        (el) => el.value
      );
      if (selectedIds.length < 1) {
        renderInlineError('#createGroupErr', new Error('Select at least 1 contact to start a group.'));
        return;
      }
      const btn = G<HTMLButtonElement>('#btnConfirmCreateGroup')!;
      await withButtonBusy(btn, 'Creating encrypted group…', async () => {
        const members: CyGroupMember[] = [
          {
            id: state.userId,
            name: state.displayName || state.username || 'You',
            username: state.username || '',
          },
          ...selectedIds.map((uid) => {
            const c = state.contacts.find((x) => x.user_id === uid);
            return {
              id: uid,
              name: c?.display_name || 'Contact',
              username: c?.username || '',
            };
          }),
        ];
        const group: CyGroupRecord = {
          id: generateGroupId(),
          name: gName,
          members,
          createdBy: state.userId,
          createdAt: new Date().toISOString(),
          admins: [state.userId],
          onlyAdminsCanEditInfo: true,
          onlyAdminsCanSend: false,
        };
        const ownerKey = state.userId || state.email;
        upsertGroupRecord(ownerKey, group);
        await sendGroupMetaToMembers(group);
        closeModal();
        showSuccessToast(`Encrypted group "${gName}" created (You are Admin).`);
        openChatThread(groupKeyFromId(group.id));
      });
    });
  }

  function openGroupInfoModal(groupId: string): void {
    const ownerKey = state.userId || state.email;
    const group = getGroupById(ownerKey, groupId);
    if (!group) return;
    const admins = getGroupAdmins(group);
    const amAdmin = isUserGroupAdmin(group, state.userId);
    const amCreator = isUserGroupCreator(group, state.userId);
    const amMember = isUserGroupMember(group, state.userId);
    const canEditInfo = amMember && (amAdmin || group.onlyAdminsCanEditInfo === false);
    const existingIds = new Set(group.members.map((m) => m.id));
    const addable = amAdmin ? state.contacts.filter((c) => c.has_keys && !existingIds.has(c.user_id)) : [];

    const statusBannerHtml = group.removedByAdmin
      ? `<div class="alert warn" style="margin-bottom:10px">${ico('warn')}<span>You were removed from this group by an admin.</span></div>`
      : group.leftByMe
        ? `<div class="alert info" style="margin-bottom:10px">${ico('info')}<span>You left this group. You can still delete it from your device.</span></div>`
        : '';

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('users')}<span>${esc(group.name)}</span></div>
      <div class="tiny muted" style="margin:-6px 0 10px">
        ${group.members.length} members · ${amCreator ? 'Group Creator & Admin' : amAdmin ? 'Group Admin' : 'End-to-end encrypted group'}
      </div>
      ${statusBannerHtml}
      <div class="eyebrow" style="margin-bottom:6px">MEMBERS (${group.members.length})${amAdmin ? ' · TAP MEMBER TO MANAGE' : ''}</div>
      <div class="wa-group-pick-list" style="max-height:200px;margin-bottom:12px">
        ${group.members
          .map((m) => {
            const isCreator = m.id === group.createdBy;
            const isAdm = admins.includes(m.id);
            const peerPhoto = m.id === state.userId ? loadProfilePhoto(ownerKey) : loadPeerAvatar(ownerKey, m.id);
            const badgeHtml = isCreator
              ? `<span class="wa-admin-badge">Creator</span>`
              : isAdm
                ? `<span class="wa-admin-badge">Admin</span>`
                : '';
            const clickable = m.id !== state.userId;
            return `<button type="button" class="wa-group-pick-row" data-grp-member-id="${esc(m.id)}" style="width:100%;text-align:left;background:transparent;border:none;cursor:${clickable ? 'pointer' : 'default'}"${clickable ? '' : ' disabled'}>
              <div class="avatar${peerPhoto ? ' has-photo' : ''}" style="width:34px;height:34px;font-size:12px">${renderAvatarInnerHtml(peerPhoto, initialsFromIdentity(m.name, null))}</div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span>${esc(m.id === state.userId ? `${m.name} (You)` : m.name)}</span>
                  ${badgeHtml}
                </div>
                ${m.username ? `<div class="tiny muted mono">@${esc(m.username)}</div>` : ''}
              </div>
              ${clickable && amAdmin ? `<span class="tiny muted">${ico('more')}</span>` : ''}
            </button>`;
          })
          .join('')}
      </div>

      ${
        amAdmin
          ? `<div class="eyebrow" style="margin-bottom:6px">ADMIN SECURITY &amp; PERMISSIONS</div>
             <div class="wa-sheet-list" style="margin-bottom:10px">
               <button type="button" class="wa-sheet-row" id="btnToggleGrpAdminEdit">
                 ${ico('shieldCheck')}
                 <span>Edit group info: <strong>${group.onlyAdminsCanEditInfo !== false ? 'Only admins' : 'All members'}</strong></span>
               </button>
               <button type="button" class="wa-sheet-row" id="btnToggleGrpAdminSend">
                 ${ico('lock')}
                 <span>Send messages: <strong>${group.onlyAdminsCanSend ? 'Only admins' : 'All members'}</strong></span>
               </button>
             </div>`
          : ''
      }

      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" id="btnGroupMediaLinks">${ico('image')}<span>Media, links &amp; voice</span></button>
        <button type="button" class="wa-sheet-row" id="btnGroupChatTheme">${ico('palette')}<span>Chat theme &amp; wallpaper</span></button>
        ${canEditInfo ? `<button type="button" class="wa-sheet-row" id="btnRenameGroup">${ico('edit')}<span>Rename group</span></button>` : ''}
        ${amAdmin && addable.length > 0 ? `<button type="button" class="wa-sheet-row" id="btnAddGroupMember">${ico('plus')}<span>Add member (${addable.length} available)</span></button>` : ''}
        ${amMember ? `<button type="button" class="wa-sheet-row danger" id="btnLeaveGroup">${ico('logout')}<span>Leave group</span></button>` : ''}
        ${
          amAdmin
            ? `<button type="button" class="wa-sheet-row danger" id="btnDeleteGroupAll">${ico('trash')}<span>Delete group (for everyone)</span></button>`
            : `<button type="button" class="wa-sheet-row danger" id="btnDeleteGroupMe">${ico('trash')}<span>Delete group from my device</span></button>`
        }
      </div>
    `);

    // Member click handler (Admin role management + quick DM / contact info)
    document.querySelectorAll<HTMLButtonElement>('[data-grp-member-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.grpMemberId || '';
        if (!targetId || targetId === state.userId) return;
        const member = group.members.find((x) => x.id === targetId);
        if (!member) return;
        const targetIsCreator = targetId === group.createdBy;
        const targetIsAdmin = admins.includes(targetId);

        openModal(`
          <div class="wa-cat-back-head">
            <button type="button" class="icon-btn" id="btnBackGrpMem">${ico('back')}</button>
            <div id="modalTitle" class="sheet-title" style="margin:0">${esc(member.name)}</div>
          </div>
          <div class="tiny muted" style="margin:4px 0 12px">
            ${member.username ? `@${esc(member.username)} · ` : ''}${targetIsCreator ? 'Group Creator' : targetIsAdmin ? 'Group Admin' : 'Group Member'}
          </div>
          <div class="wa-sheet-list">
            <button type="button" class="wa-sheet-row" id="btnGrpMemMessage">${ico('chat')}<span>Message ${esc(member.name)}</span></button>
            <button type="button" class="wa-sheet-row" id="btnGrpMemAbout">${ico('info')}<span>View contact info</span></button>
            ${
              amAdmin && !targetIsCreator
                ? targetIsAdmin
                  ? `<button type="button" class="wa-sheet-row" id="btnGrpMemDemote">${ico('shield')}<span>Dismiss as group admin</span></button>`
                  : `<button type="button" class="wa-sheet-row" id="btnGrpMemPromote">${ico('shieldCheck')}<span>Make group admin</span></button>`
                : ''
            }
            ${
              amAdmin && !targetIsCreator
                ? `<button type="button" class="wa-sheet-row danger" id="btnGrpMemRemove">${ico('ban')}<span>Remove ${esc(member.name)} from group</span></button>`
                : ''
            }
          </div>
        `);

        G('#btnBackGrpMem')?.addEventListener('click', () => openGroupInfoModal(groupId));
        G('#btnGrpMemMessage')?.addEventListener('click', () => {
          closeModal();
          openChatThread(targetId);
        });
        G('#btnGrpMemAbout')?.addEventListener('click', () => openContactAboutModal(targetId));

        G('#btnGrpMemPromote')?.addEventListener('click', async () => {
          const ts = new Date().toISOString();
          const evt: GroupAdminEventPayload = { group_id: groupId, action: 'promote_admin', target_id: targetId };
          const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
          if (updated) {
            await sendGroupAdminEvent(updated, evt);
            showSuccessToast(`${member.name} is now a Group Admin.`);
          }
          openGroupInfoModal(groupId);
        });

        G('#btnGrpMemDemote')?.addEventListener('click', async () => {
          const ts = new Date().toISOString();
          const evt: GroupAdminEventPayload = { group_id: groupId, action: 'demote_admin', target_id: targetId };
          const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
          if (updated) {
            await sendGroupAdminEvent(updated, evt);
            showSuccessToast(`${member.name} is no longer an admin.`);
          }
          openGroupInfoModal(groupId);
        });

        G('#btnGrpMemRemove')?.addEventListener('click', () => {
          openModal(`
            <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Remove ${esc(member.name)}?</span></div>
            <p class="muted" style="font-size:14px;margin:0 0 16px">
              <strong>${esc(member.name)}</strong> will be removed from <strong>${esc(group.name)}</strong> and will no longer receive new group messages.
            </p>
            <div class="wa-sheet-actions">
              <button type="button" class="btn btn-danger btn-block" id="btnConfirmKickMem">${ico('ban')}<span>Yes, remove from group</span></button>
              <button type="button" class="btn btn-ghost btn-block" id="btnCancelKickMem">Cancel</button>
            </div>
          `);
          G('#btnCancelKickMem')?.addEventListener('click', () => openGroupInfoModal(groupId));
          G('#btnConfirmKickMem')?.addEventListener('click', async () => {
            const ts = new Date().toISOString();
            const evt: GroupAdminEventPayload = { group_id: groupId, action: 'remove_member', target_id: targetId };
            const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
            if (updated) {
              await sendGroupAdminEvent(updated, evt, [targetId]);
              showSuccessToast(`Removed ${member.name} from ${group.name}.`);
            }
            openGroupInfoModal(groupId);
            void renderMailbox(false);
          });
        });
      });
    });

    G('#btnToggleGrpAdminEdit')?.addEventListener('click', async () => {
      const nextVal = group.onlyAdminsCanEditInfo === false;
      const ts = new Date().toISOString();
      const evt: GroupAdminEventPayload = {
        group_id: groupId,
        action: 'update_settings',
        only_admins_edit: nextVal,
      };
      const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
      if (updated) {
        await sendGroupAdminEvent(updated, evt);
        showSuccessToast(nextVal ? 'Only admins can edit group info.' : 'All members can edit group info.');
      }
      openGroupInfoModal(groupId);
    });

    G('#btnToggleGrpAdminSend')?.addEventListener('click', async () => {
      const nextVal = !group.onlyAdminsCanSend;
      const ts = new Date().toISOString();
      const evt: GroupAdminEventPayload = {
        group_id: groupId,
        action: 'update_settings',
        only_admins_send: nextVal,
      };
      const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
      if (updated) {
        await sendGroupAdminEvent(updated, evt);
        showSuccessToast(nextVal ? 'Only admins can send messages in this group.' : 'All members can send messages.');
      }
      openGroupInfoModal(groupId);
      void renderMailbox(false);
    });

    G('#btnGroupMediaLinks')?.addEventListener('click', () => {
      void openChatMediaLinksModal(groupKeyFromId(groupId), group.name);
    });
    G('#btnGroupChatTheme')?.addEventListener('click', () => {
      openChatThemeModal(groupKeyFromId(groupId), group.name);
    });

    G('#btnRenameGroup')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('edit')}<span>Rename Group</span></div>
        <div class="field" style="margin-bottom:12px">
          <label for="renameGroupInp">New group name</label>
          <input id="renameGroupInp" type="text" value="${esc(group.name)}" maxlength="50">
        </div>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-primary btn-block" id="btnConfirmRenameGroup">Save name</button>
          <button type="button" class="btn btn-ghost btn-block" id="btnCancelRenameGroup">Cancel</button>
        </div>
      `);
      G('#btnCancelRenameGroup')?.addEventListener('click', () => openGroupInfoModal(groupId));
      G('#btnConfirmRenameGroup')?.addEventListener('click', async () => {
        const nextName = (G<HTMLInputElement>('#renameGroupInp')?.value || '').trim();
        if (!nextName) return;
        const ts = new Date().toISOString();
        const evt: GroupAdminEventPayload = { group_id: groupId, action: 'update_settings', name: nextName };
        const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
        if (updated) await sendGroupAdminEvent(updated, evt);
        closeModal();
        showSuccessToast(`Group renamed to "${nextName}".`);
        void renderMailbox(false);
      });
    });

    G('#btnAddGroupMember')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('plus')}<span>Add Member to ${esc(group.name)}</span></div>
        <div class="wa-picker-list">
          ${addable
            .map((c) => {
              const pPhoto = loadPeerAvatar(ownerKey, c.user_id);
              return `<button type="button" class="wa-picker-row" data-add-member-uid="${esc(c.user_id)}">
                <div class="avatar${pPhoto ? ' has-photo' : ''}">${renderAvatarInnerHtml(pPhoto, initialsFromIdentity(c.display_name, null))}</div>
                <div style="flex:1;text-align:left">
                  <div style="font-weight:600;font-size:14px">${esc(c.display_name)}</div>
                  <div class="tiny muted mono">${c.username ? `@${esc(c.username)}` : 'Contact'}</div>
                </div>
                ${ico('plus')}
              </button>`;
            })
            .join('')}
        </div>
      `);
      document.querySelectorAll<HTMLButtonElement>('[data-add-member-uid]').forEach((b) => {
        b.addEventListener('click', async () => {
          const uid = b.dataset.addMemberUid || '';
          const c = addable.find((x) => x.user_id === uid);
          if (!c) return;
          const newMem: CyGroupMember = { id: c.user_id, name: c.display_name, username: c.username || '' };
          const ts = new Date().toISOString();
          const evt: GroupAdminEventPayload = { group_id: groupId, action: 'add_member', member: newMem };
          const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
          if (updated) {
            await sendGroupMetaToMembers(updated);
            await sendGroupAdminEvent(updated, evt, [c.user_id]);
          }
          showSuccessToast(`Added ${c.display_name} to ${group.name}.`);
          openGroupInfoModal(groupId);
        });
      });
    });

    G('#btnLeaveGroup')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('logout')}<span>Leave "${esc(group.name)}"?</span></div>
        <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
          You will no longer send or receive new messages in this group.${amAdmin ? ' If you are the last admin, the next member will automatically become admin.' : ''}
        </p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmLeaveGrp">${ico('logout')}<span>Leave group</span></button>
          <button type="button" class="btn btn-ghost btn-block" id="btnCancelLeaveGrp">Cancel</button>
        </div>
      `);
      G('#btnCancelLeaveGrp')?.addEventListener('click', () => openGroupInfoModal(groupId));
      G('#btnConfirmLeaveGrp')?.addEventListener('click', async () => {
        const ts = new Date().toISOString();
        const evt: GroupAdminEventPayload = { group_id: groupId, action: 'leave_group', target_id: state.userId };
        const updated = applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
        if (updated) {
          await sendGroupAdminEvent(updated, evt);
        }
        closeModal();
        showSuccessToast(`You left "${group.name}".`);
        void renderMailbox(false);
      });
    });

    G('#btnDeleteGroupAll')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Delete "${esc(group.name)}"?</span></div>
        <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
          As a <strong>Group Admin</strong>, you can permanently delete this group for all members or remove it only from your device.
        </p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmDelGrpEveryone">${ico('trash')}<span>Delete group for everyone</span></button>
          <button type="button" class="btn btn-ghost btn-block" id="btnConfirmDelGrpLocal">Delete on my device only</button>
          <button type="button" class="btn btn-ghost btn-block" id="btnCancelDelGrp">Cancel</button>
        </div>
      `);
      G('#btnCancelDelGrp')?.addEventListener('click', () => openGroupInfoModal(groupId));
      G('#btnConfirmDelGrpEveryone')?.addEventListener('click', async () => {
        const ts = new Date().toISOString();
        const evt: GroupAdminEventPayload = { group_id: groupId, action: 'delete_group' };
        const memberTargets = group.members.map((m) => m.id);
        applyVerifiedGroupEvent(ownerKey, state.userId, state.userId, ts, evt);
        await sendGroupAdminEvent(group, evt, memberTargets);
        deleteGroupPermanentlyLocally(ownerKey, groupId);
        closeModal();
        if (state.selectedChatPeerId === groupKeyFromId(groupId)) closeChatThread();
        showSuccessToast(`Group "${group.name}" deleted for everyone.`);
        void renderMailbox(false);
      });
      G('#btnConfirmDelGrpLocal')?.addEventListener('click', () => {
        deleteGroupPermanentlyLocally(ownerKey, groupId);
        closeModal();
        if (state.selectedChatPeerId === groupKeyFromId(groupId)) closeChatThread();
        showSuccessToast(`Group "${group.name}" removed from your device.`);
        void renderMailbox(false);
      });
    });

    G('#btnDeleteGroupMe')?.addEventListener('click', () => {
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('warn')}<span>Delete "${esc(group.name)}"?</span></div>
        <p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">
          Remove this group chat permanently from your device?
        </p>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-danger btn-block" id="btnConfirmDelGrpInfo">${ico('trash')}<span>Delete group</span></button>
          <button type="button" class="btn btn-ghost btn-block" data-close-modal>Cancel</button>
        </div>
      `);
      G('#btnConfirmDelGrpInfo')?.addEventListener('click', () => {
        deleteGroupPermanentlyLocally(ownerKey, groupId);
        closeModal();
        if (state.selectedChatPeerId === groupKeyFromId(groupId)) closeChatThread();
        showSuccessToast(`Group "${group.name}" deleted.`);
        void renderMailbox(false);
      });
    });
  }

  function openNewChatPickerModal(): void {
    const readyContacts = state.contacts;
    const ownerKey = state.userId || state.email;
    const rows =
      readyContacts.length > 0
        ? readyContacts
            .map((c) => {
              const init = initialsFromIdentity(c.display_name, null);
              const handle = c.username ? `@${c.username}` : 'Accepted contact';
              const pin = c.key_fingerprint ? evaluateContactPin(ownerKey, c.user_id, c.key_fingerprint) : null;
              const badge =
                pin?.status === 'pinned'
                  ? `<span class="wa-verified-dot" title="Verified key">${ico('shieldCheck')}</span>`
                  : '';
              return `<button type="button" class="wa-picker-row" data-open-chat="${esc(c.user_id)}">
                <div class="avatar">${esc(init)}</div>
                <div style="flex:1;min-width:0;text-align:left">
                  <div style="font-weight:600;font-size:14.5px;display:flex;align-items:center;gap:5px">${esc(c.display_name)}${badge}</div>
                  <div class="tiny muted mono">${esc(handle)}${c.has_keys ? '' : ' · Setup pending'}</div>
                </div>
                ${ico('arrow')}
              </button>`;
            })
            .join('')
        : `<div class="muted tiny" style="padding:18px 4px;text-align:center">No accepted contacts yet. Add someone by their @username first.</div>`;

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('chat')}New encrypted chat</div>
      <button type="button" class="wa-picker-row wa-new-group-cta" id="pickerNewGroup">
        <div class="avatar wa-group-avatar">${ico('users')}</div>
        <div style="flex:1;min-width:0;text-align:left">
          <div style="font-weight:700;font-size:14.5px">New group</div>
          <div class="tiny muted">Chat with multiple contacts in one encrypted group</div>
        </div>
        ${ico('arrow')}
      </button>
      <div class="wa-picker-list">${rows}</div>
      <div style="display:flex;gap:8px;margin-top:14px">
        <button type="button" class="btn btn-primary btn-block" id="pickerAddContact">${ico('plus')}Add contact by @username</button>
      </div>
    `);
    G('#pickerNewGroup')?.addEventListener('click', () => {
      openCreateGroupModal();
    });

    G('#pickerAddContact')?.addEventListener('click', () => {
      closeModal();
      setContactsTab('add');
      goToScreenNumber(13);
    });
  }

  async function openVerifyKeyModal(
    peerUserId: string,
    fallbackName = '',
    fallbackUsername = ''
  ): Promise<void> {
    if (!state.authenticated || !state.publicJwk) {
      showSuccessToast('Sign in and create your keypair first.');
      return;
    }
    const resolved = resolvePeerInfo(peerUserId);
    const peerName = fallbackName || resolved.name;
    const peerUname = fallbackUsername || resolved.username;

    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('shield')}Verify Key Fingerprint</div>
      <div class="tiny muted" style="padding:16px 0;text-align:center">Fetching ${esc(peerName)}'s public key…</div>
    `);

    try {
      const data = await apiRequest<{
        user_id: string;
        display_name?: string;
        username?: string;
        has_key: boolean;
        public_jwk: CanonicalRsaPublicJwk | null;
      }>(`/auth/keys?user_id=${encodeURIComponent(peerUserId)}`);

      const name = data.display_name || peerName;
      const uname = data.username || peerUname;

      if (!data.has_key || !data.public_jwk) {
        openModal(`
          <div id="modalTitle" class="sheet-title">${ico('shield')}Verify Key Fingerprint</div>
          <div class="alert caution">${ico('clockm')}<span>${esc(name)} hasn't set up their encryption keypair yet.</span></div>
          <div style="margin-top:14px"><button type="button" class="btn btn-ghost btn-block" data-close-modal>Close</button></div>
        `);
        return;
      }

      const remoteFp = await computeFingerprint(data.public_jwk);
      const safetyNumber = await computeSafetyNumber(
        state.userId || state.email,
        state.publicJwk,
        data.user_id,
        data.public_jwk
      );
      const ownerKey = state.userId || state.email;
      const pin = evaluateContactPin(ownerKey, data.user_id, remoteFp);

      const statusChip =
        pin.status === 'pinned'
          ? `<span class="chip success">${ico('shieldCheck')}Verified · ${esc(formatShortDate(pin.verifiedAt))}</span>`
          : pin.status === 'changed'
            ? `<span class="chip danger">${ico('warn')}Key changed!</span>`
            : `<span class="chip caution">${ico('info')}Not yet verified</span>`;

      const changedDiffHtml =
        pin.status === 'changed'
          ? `<div class="alert danger" style="margin:10px 0;flex-direction:column;align-items:stretch;gap:6px">
              <strong>This contact's key changed on the server.</strong>
              <div class="tiny"><strong>Previous:</strong> <span class="mono">${esc(pin.oldFingerprint)}</span></div>
              <div class="tiny"><strong>Current:</strong> <span class="mono">${esc(pin.newFingerprint)}</span></div>
            </div>`
          : '';

      const verifyLabel =
        pin.status === 'pinned'
          ? 'Re-confirm verified key'
          : pin.status === 'changed'
            ? 'Accept & verify new key'
            : 'Verify & pin key fingerprint';

      const qrSvg = renderQrSvg(`CYCHATS-SN:${safetyNumber.replace(/\D+/g, '')}`);

      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('shieldCheck')}Verify Key Fingerprint</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <div>
            <div style="font-weight:700;font-size:15px">${esc(name)}</div>
            ${uname ? `<div class="mono tiny muted">@${esc(uname)}</div>` : ''}
          </div>
          ${statusChip}
        </div>
        ${changedDiffHtml}
        <div class="wa-qr-verify-box">
          <div class="wa-qr-svg-frame">${qrSvg}</div>
          <div class="tiny muted" style="margin-top:6px">Ask ${esc(name)} to scan this QR code, or scan theirs below.</div>
        </div>
        <div class="wa-fp-box" style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span class="eyebrow">60-DIGIT SAFETY NUMBER</span>
            <button type="button" class="link-btn tiny" data-copy-text="${esc(safetyNumber)}" data-copy-label="Safety number copied.">Copy</button>
          </div>
          <div class="wa-safety-grid">${formatSafetyNumberGrid(safetyNumber)}</div>
        </div>
        <div class="wa-fp-box" style="margin-top:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span class="eyebrow">CONTACT FINGERPRINT (SHA-256)</span>
            <button type="button" class="link-btn tiny" data-copy-text="${esc(remoteFp)}" data-copy-label="Fingerprint copied.">Copy</button>
          </div>
          <div class="mono" style="font-size:11.5px;word-break:break-all;color:var(--ink)">${esc(remoteFp)}</div>
        </div>
        <div class="wa-sheet-actions">
          <button type="button" class="btn btn-primary btn-block" id="btnScanPeerQr">${ico('qr')}<span>Scan ${esc(name)}'s QR code</span></button>
          <button type="button" class="btn btn-ghost btn-block" id="btnConfirmVerifyKey">${ico('shieldCheck')}<span>${verifyLabel}</span></button>
          <button type="button" class="btn btn-ghost btn-block" data-close-modal>Close</button>
        </div>
      `);

      const markPeerVerified = () => {
        saveContactPin(ownerKey, data.user_id, name, remoteFp);
        if (state.activeRecipient && state.activeRecipient.userId === data.user_id) {
          state.activeRecipient.pin = evaluateContactPin(ownerKey, data.user_id, remoteFp);
          renderComposeKeyStatusUI();
        }
        renderPinnedSidebar();
        renderContactsDom();
        void renderMailbox();
        closeModal();
        hapticFeedback('success');
        showSuccessToast(`Key fingerprint verified for ${name}!`);
      };

      G('#btnConfirmVerifyKey')?.addEventListener('click', markPeerVerified);
      G('#btnScanPeerQr')?.addEventListener('click', () => {
        openQrSafetyScannerModal({
          peerName: name,
          expectedSafetyNumber: safetyNumber,
          openModal,
          closeModal,
          onVerifiedMatch: markPeerVerified,
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch contact public key.';
      openModal(`
        <div id="modalTitle" class="sheet-title">${ico('shield')}Verify Key Fingerprint</div>
        <div class="alert danger">${ico('warn')}<span>${esc(msg)}</span></div>
        <div style="margin-top:14px"><button type="button" class="btn btn-ghost btn-block" data-close-modal>Close</button></div>
      `);
    }
  }

  function openMessagePopoutModal(messageId: string): void {
    const snap = lastMessageSnapshots.get(messageId);
    if (!snap) return;

    const { record: m, isSentByMe, displayText, isMedia, isCall, isLocked, isUndecryptable, isArchived } = snap;
    const canReact = !isLocked && !isUndecryptable && !isCall;
    const canCopy = !isLocked && !isUndecryptable && Boolean(displayText);
    const canEdit = isSentByMe && !isMedia && !isCall && !isLocked && !isUndecryptable;
    const timeStr = formatShortTimestamp(m.created_at);

    const previewText = isLocked
      ? 'Locked ciphertext — unlock your key to read.'
      : isUndecryptable
        ? 'Encrypted to a previous key this device no longer holds.'
        : displayText
          ? displayText.length > 180
            ? `${displayText.slice(0, 180)}…`
            : displayText
          : isMedia
            ? 'Encrypted media attachment'
            : 'Encrypted call event';

    const reactionRowHtml = canReact
      ? `<div class="wa-pop-react-bar" role="group" aria-label="Quick encrypted reactions">
          ${REACTION_EMOJIS.map(
            (em) =>
              `<button type="button" class="wa-pop-emoji" data-react-msg="${esc(m.id)}" data-react-emoji="${esc(em)}" aria-label="React ${esc(em)}">${em}</button>`
          ).join('')}
        </div>`
      : '';

    openModal(`
      <div id="modalTitle" style="position:absolute;left:-9999px">Message options</div>
      ${reactionRowHtml}
      <div class="wa-pop-preview">
        <div class="wa-pop-preview-meta">
          <span>${isSentByMe ? 'You' : esc(snap.peerName)} · ${esc(timeStr)}${m.edited_at ? ' · Edited' : ''}</span>
          <span class="wa-e2ee-mini">${ico('lock')}E2EE</span>
        </div>
        <div class="wa-pop-preview-body">${esc(previewText)}</div>
      </div>
      <div id="waPopEditWrap"></div>
      <div class="wa-sheet-list" id="waPopActionsList">
        <button type="button" class="wa-sheet-row" id="btnPopReplyMsg">${ico('reply')}<span>Reply</span></button>
        <button type="button" class="wa-sheet-row" id="btnPopRemindMsg">${ico('bell')}<span>Remind me about this</span></button>
        ${canCopy ? `<button type="button" class="wa-sheet-row" data-copy-text="${esc(displayText)}" data-copy-label="Message copied.">${ico('copy')}<span>Copy message</span></button>` : ''}
        ${canEdit ? `<button type="button" class="wa-sheet-row" id="btnPopStartEdit">${ico('edit')}<span>Edit message</span></button>` : ''}
        <button type="button" class="wa-sheet-row" id="btnPopSelectMsg">${ico('check')}<span>Select messages</span></button>
        <button type="button" class="wa-sheet-row" data-archive-msg="${esc(m.id)}" data-archive-mode="${isArchived ? 'unarchive' : 'archive'}">${ico('archive')}<span>${isArchived ? 'Unarchive message' : 'Archive message'}</span></button>
        <button type="button" class="wa-sheet-row danger" data-delete-msg="${esc(m.id)}">${ico('trash')}<span>Delete message</span></button>
      </div>
    `);

    G('#btnPopReplyMsg')?.addEventListener('click', () => {
      startReplyToMessage(m.id);
    });
    G('#btnPopRemindMsg')?.addEventListener('click', () => {
      openReminderPickerModal(snap.peerId, snap.peerName, displayText || previewText);
    });
    G('#btnPopSelectMsg')?.addEventListener('click', () => {
      enterSelectMode(m.id);
    });

    G('#btnPopStartEdit')?.addEventListener('click', () => {
      const editWrap = G('#waPopEditWrap');
      const actList = G('#waPopActionsList');
      if (!editWrap) return;
      if (actList) actList.style.display = 'none';
      editWrap.innerHTML = `
        <div style="margin-top:8px">
          <textarea id="editMsgInput-${esc(m.id)}" rows="3" style="min-height:84px;margin-bottom:10px">${esc(displayText)}</textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Cancel</button>
            <button type="button" class="btn btn-primary btn-sm" data-save-edit-msg="${esc(m.id)}">${ico('lock')}Save edit</button>
          </div>
        </div>`;
      G<HTMLTextAreaElement>(`#editMsgInput-${m.id}`)?.focus();
    });
  }

  function openContactAboutModal(peerId: string): void {
    const info = resolvePeerInfo(peerId);
    const contact = state.contacts.find((c) => c.user_id === peerId);
    const ownerKey = state.userId || state.email;
    const pinMap = loadPinMap(ownerKey);
    const isVerified = Boolean(pinMap[peerId.toLowerCase().trim()]);

    // Determine best "Friends since" timestamp: backend contact field -> earliest message -> saved local record
    const allWithPeer = [...state.inbox, ...state.sent, ...state.archived]
      .filter((m) => m.sender_id === peerId || m.recipient_id === peerId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    const apiTs =
      contact?.accepted_at ||
      contact?.created_at ||
      contact?.created_ts ||
      contact?.connected_at ||
      contact?.since ||
      allWithPeer[0]?.created_at;
    const sinceIso = recordFriendSinceIfMissing(ownerKey, peerId, apiTs);
    const sinceLabel = formatShortDate(sinceIso);
    const presenceStatus = formatLastSeenStatus(peerLastSeenMap.get(peerId));

    const init = initialsFromIdentity(info.name, null);
    const peerPhoto = loadPeerAvatar(ownerKey, peerId);
    openModal(`
      <div id="modalTitle" style="position:absolute;left:-9999px">About ${esc(info.name)}</div>
      <div class="wa-about-hero">
        <div class="avatar${peerPhoto ? ' has-photo' : ''}" id="btnAboutPeerAvatar" style="width:74px;height:74px;font-size:24px;margin:0 auto 10px;cursor:${peerPhoto ? 'zoom-in' : 'default'}">${renderAvatarInnerHtml(peerPhoto, init)}</div>
        <div style="font-weight:700;font-size:19px">${esc(info.name)}</div>
        ${info.username ? `<div class="mono muted" style="font-size:13.5px;margin-top:2px">@${esc(info.username)}</div>` : ''}
        ${
          presenceStatus
            ? `<div style="margin-top:6px;font-size:12.5px;font-weight:600;color:${presenceStatus.isOnline ? 'var(--brand)' : 'var(--ink-soft)'}">${presenceStatus.isOnline ? '● ' : ''}${esc(presenceStatus.label)}</div>`
            : ''
        }
        <div style="margin-top:8px">
          <span class="chip ${isVerified ? 'success' : ''}">${ico(isVerified ? 'shieldCheck' : 'lock')}${isVerified ? 'Key verified' : 'End-to-end encrypted'}</span>
        </div>
      </div>

      <div class="wa-fp-box" style="margin:14px 0">
        <div class="wa-about-meta-row">
          <span class="tiny muted">Status</span>
          <strong style="font-size:13px;color:${presenceStatus?.isOnline ? 'var(--brand)' : 'inherit'}">${esc(presenceStatus ? presenceStatus.label : 'Offline')}</strong>
        </div>
        <div class="wa-about-meta-row">
          <span class="tiny muted">Name</span>
          <strong style="font-size:13.5px">${esc(info.name)}</strong>
        </div>
        <div class="wa-about-meta-row">
          <span class="tiny muted">Username</span>
          <strong class="mono" style="font-size:13px">${info.username ? `@${esc(info.username)}` : '—'}</strong>
        </div>
        <div class="wa-about-meta-row">
          <span class="tiny muted">Friends since</span>
          <strong style="font-size:13.5px">${esc(sinceLabel)}</strong>
        </div>
      </div>

      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" data-verify-contact="${esc(peerId)}" data-verify-name="${esc(info.name)}" data-verify-username="${esc(info.username)}">${ico('shieldCheck')}<span>Verify key fingerprint</span></button>
        <button type="button" class="wa-sheet-row" data-start-call="${esc(peerId)}" data-call-kind="audio">${ico('phone')}<span>Encrypted voice call</span></button>
        <button type="button" class="wa-sheet-row" data-start-call="${esc(peerId)}" data-call-kind="video">${ico('video')}<span>Encrypted video call</span></button>
        ${contact ? `<button type="button" class="wa-sheet-row danger" data-remove-contact="${esc(peerId)}">${ico('trash')}<span>Remove contact</span></button>` : ''}
      </div>
    `);
    if (peerPhoto) {
      G('#btnAboutPeerAvatar')?.addEventListener('click', () => {
        openModal(`
          <div class="wa-cat-back-head" style="margin-bottom:10px">
            <button type="button" class="icon-btn" id="btnBackPeerPhoto">${ico('back')}</button>
            <div id="modalTitle" class="sheet-title" style="margin:0">${esc(info.name)}</div>
          </div>
          <div style="text-align:center">
            <img src="${esc(peerPhoto)}" alt="${esc(info.name)}" style="width:100%;max-width:320px;border-radius:18px;display:block;margin:0 auto">
          </div>
        `);
        G('#btnBackPeerPhoto')?.addEventListener('click', () => openContactAboutModal(peerId));
      });
    }
  }

  function openCallChoiceModal(peerId: string): void {
    const info = resolvePeerInfo(peerId);
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('phone')}<span>Call ${esc(info.name)}</span></div>
      ${info.username ? `<div class="mono tiny muted" style="margin:-6px 0 12px">@${esc(info.username)}</div>` : ''}
      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" data-start-call="${esc(peerId)}" data-call-kind="audio">${ico('phone')}<span>Encrypted voice call</span></button>
        <button type="button" class="wa-sheet-row" data-start-call="${esc(peerId)}" data-call-kind="video">${ico('video')}<span>Encrypted video call</span></button>
      </div>
    `);
  }

  function openDisappearTimerModal(peerId: string, peerName: string): void {
    const ownerKey = state.userId || state.email;
    const curSec = getDisappearSeconds(ownerKey, peerId);
    openModal(`
      <div id="modalTitle" class="sheet-title">${ico('timer')}<span>Disappearing Messages</span></div>
      <p class="tiny muted" style="margin:-4px 0 12px">New messages you send to <strong>${esc(peerName)}</strong> will automatically disappear on both devices after the timer expires.</p>
      <div class="wa-sheet-list">
        ${DISAPPEAR_OPTIONS.map(
          (o) =>
            `<button type="button" class="wa-sheet-row" data-set-disappear="${o.seconds}">${ico(curSec === o.seconds ? 'check' : 'timer')}<span>${esc(o.label)}</span></button>`
        ).join('')}
      </div>
    `);
    document.querySelectorAll<HTMLButtonElement>('[data-set-disappear]').forEach((b) => {
      b.addEventListener('click', () => {
        const sec = Number(b.dataset.setDisappear || '0');
        setDisappearSeconds(ownerKey, peerId, sec);
        closeModal();
        void renderMailbox(false);
        showSuccessToast(
          sec > 0
            ? `Disappearing messages set to ${formatDisappearShort(sec)} for ${peerName}.`
            : `Disappearing messages turned off for ${peerName}.`
        );
      });
    });
  }

  function openThreadMoreModal(peerId: string, peerName: string, peerUsername: string): void {
    const isArchivedView = state.folder === 'archived';
    const ownerKey = state.userId || state.email;
    const curTimer = getDisappearSeconds(ownerKey, peerId);
    const blocked = isPeerBlocked(ownerKey, peerId);
    const hasCustomTheme = Boolean(loadPeerChatThemeOverride(ownerKey, peerId));
    openModal(`
      <div id="modalTitle" class="sheet-title">${esc(peerName)}</div>
      ${peerUsername ? `<div class="mono tiny muted" style="margin:-6px 0 12px">@${esc(peerUsername)}</div>` : ''}
      <div class="wa-sheet-list">
        <button type="button" class="wa-sheet-row" id="btnThreadMediaLinks">${ico('image')}<span>Media, links &amp; voice</span></button>
        <button type="button" class="wa-sheet-row" id="btnThreadChatTheme">${ico('palette')}<span>Chat theme &amp; wallpaper${hasCustomTheme ? ' · <strong>Custom</strong>' : ''}</span></button>
        <button type="button" class="wa-sheet-row" id="btnThreadDisappear">${ico('timer')}<span>Disappearing messages: <strong>${esc(formatDisappearShort(curTimer))}</strong></span></button>
        <button type="button" class="wa-sheet-row" data-about-contact="${esc(peerId)}">${ico('info')}<span>About ${esc(peerName)}</span></button>
        <button type="button" class="wa-sheet-row" data-verify-contact="${esc(peerId)}" data-verify-name="${esc(peerName)}" data-verify-username="${esc(peerUsername)}">${ico('shieldCheck')}<span>Verify key fingerprint</span></button>
        <button type="button" class="wa-sheet-row" id="btnThreadSelectMessages">${ico('check')}<span>Select messages</span></button>
        <button type="button" class="wa-sheet-row" data-archive-chat="${esc(peerId)}" data-archive-chat-mode="${isArchivedView ? 'unarchive_chat' : 'archive_chat'}">${ico('archive')}<span>${isArchivedView ? 'Unarchive chat' : 'Archive chat'}</span></button>
        <button type="button" class="wa-sheet-row danger" id="btnThreadBlockPeer">${ico('ban')}<span>${blocked ? `Unblock ${esc(peerName)}` : `Block ${esc(peerName)}`}</span></button>
        <button type="button" class="wa-sheet-row danger" data-delete-chat="${esc(peerId)}">${ico('trash')}<span>Clear chat (my side)</span></button>
      </div>
    `);
    G('#btnThreadMediaLinks')?.addEventListener('click', () => {
      void openChatMediaLinksModal(peerId, peerName);
    });
    G('#btnThreadChatTheme')?.addEventListener('click', () => {
      openChatThemeModal(peerId, peerName);
    });
    G('#btnThreadDisappear')?.addEventListener('click', () => {
      openDisappearTimerModal(peerId, peerName);
    });
    G('#btnThreadSelectMessages')?.addEventListener('click', () => {
      enterSelectMode();
    });
    G('#btnThreadBlockPeer')?.addEventListener('click', () => {
      toggleBlockPeerWithConfirm(peerId, peerName);
    });
  }

  function openChatThread(peerId: string): void {
    state.selectedChatPeerId = peerId;
    threadPendingMedia = null;
    threadEmojiOpen = false;
    pendingReply = null;
    if (activeVoiceRecorder) {
      activeVoiceRecorder.cancel();
      activeVoiceRecorder = null;
      syncVoiceRecBarUi(false);
    }
    selectMode = false;
    selectedMsgIds.clear();
    syncSelectHeaderUi();
    prewarmPeerKey(peerId);
    closeModal();
    renderReplyBar();
    renderThreadPendingMediaPreview();
    renderThreadEmojiPicker();
    syncComposerMicSendButton();
    if (SCREENS[currentIdx]?.num !== 8) {
      goToScreenNumber(8);
    } else {
      syncMobileThreadShell();
      void renderMailbox(true);
    }
  }

  function closeChatThread(): void {
    if (selectMode) {
      exitSelectMode();
      return;
    }
    if (activeVoiceRecorder) {
      activeVoiceRecorder.cancel();
      activeVoiceRecorder = null;
      syncVoiceRecBarUi(false);
    }
    pendingReply = null;
    renderReplyBar();
    state.selectedChatPeerId = '';
    threadPendingMedia = null;
    threadEmojiOpen = false;
    renderThreadPendingMediaPreview();
    renderThreadEmojiPicker();
    syncMobileThreadShell();
    void renderMailbox();
  }

  function syncMobileThreadShell(): void {
    const num = SCREENS[currentIdx]?.num ?? 1;
    const inOpenThread = num === 8 && Boolean(state.selectedChatPeerId);
    const listWrap = G<HTMLElement>('#waChatsListView');
    const listHeader = G<HTMLElement>('#waListHeaderWrap');
    const threadView = G<HTMLElement>('#waThreadView');
    if (listWrap) listWrap.style.display = inOpenThread ? 'none' : 'block';
    if (listHeader) listHeader.style.display = inOpenThread ? 'none' : 'block';
    if (threadView) threadView.hidden = !inOpenThread;

    const appTabScreens = new Set([8, 9, 10, 11, 12, 13, 14]);
    const showMobTabs = appTabScreens.has(num) && !inOpenThread;
    mobileNav.classList.toggle('visible', showMobTabs);
    document.body.classList.toggle('has-mobile-tabbar', showMobTabs);
    document.body.classList.toggle('in-wa-thread', inOpenThread);
  }

  function renderThreadPendingMediaPreview(): void {
    const box = G('#waThreadMediaPreview');
    if (!box) return;
    if (!threadPendingMedia) {
      box.innerHTML = '';
      return;
    }
    const kb = Math.max(1, Math.round(threadPendingMedia.size / 1024));
    box.innerHTML = `<div class="wa-attach-chip">
      ${ico('paperclip')}
      <span class="wa-attach-name">${esc(threadPendingMedia.name)} (${kb} KB)</span>
      <button type="button" class="icon-btn" id="waClearAttach" aria-label="Remove attachment" style="width:28px;height:28px">${ico('x')}</button>
    </div>`;
    G('#waClearAttach')?.addEventListener('click', () => {
      threadPendingMedia = null;
      const inp = G<HTMLInputElement>('#waThreadMediaInput');
      if (inp) inp.value = '';
      renderThreadPendingMediaPreview();
    });
  }

  function renderThreadEmojiPicker(): void {
    const host = G('#waThreadEmojiHost');
    if (!host) return;
    if (!threadEmojiOpen) {
      host.innerHTML = '';
      return;
    }
    const list = filterEmojis('', threadEmojiCat);
    host.innerHTML = `<div class="wa-emoji-tray">
      <div class="emoji-cat-tabs">
        ${EMOJI_CATEGORIES.map(
          (c) =>
            `<button type="button" class="emoji-cat-btn${c.id === threadEmojiCat ? ' active' : ''}" data-wa-emoji-cat="${c.id}" title="${esc(c.label)}">${c.icon}</button>`
        ).join('')}
      </div>
      <div class="wa-emoji-grid">
        ${list.map((em) => `<button type="button" class="emoji-cell" data-wa-insert-emoji="${esc(em.e)}" title="${esc(em.n)}">${em.e}</button>`).join('')}
      </div>
    </div>`;

    host.querySelectorAll<HTMLButtonElement>('[data-wa-emoji-cat]').forEach((b) => {
      b.onclick = () => {
        threadEmojiCat = (b.dataset.waEmojiCat as EmojiCategoryId) || 'smileys';
        renderThreadEmojiPicker();
      };
    });
    host.querySelectorAll<HTMLButtonElement>('[data-wa-insert-emoji]').forEach((b) => {
      b.onclick = () => {
        const ta = G<HTMLTextAreaElement>('#waThreadInput');
        if (!ta || !b.dataset.waInsertEmoji) return;
        ta.value = truncateToUtf8Bytes(ta.value + b.dataset.waInsertEmoji, 2000);
        ta.focus();
      };
    });
  }

  async function sendThreadEncryptedMessage(
    overrideFile?: File | null,
    overrideCaption?: string,
    opts?: { viewOnce?: boolean; voiceDuration?: number }
  ): Promise<void> {
    clearInlineError('#waThreadErr');
    const peerId = state.selectedChatPeerId;
    if (!peerId) return;

    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) {
      renderInlineError('#waThreadErr', new Error('Unlock your encryption key above before sending.'));
      G<HTMLInputElement>('#unlockPp')?.focus();
      return;
    }

    const ta = G<HTMLTextAreaElement>('#waThreadInput');
    const mediaToSend = overrideFile !== undefined ? overrideFile : threadPendingMedia;
    const bodyText = (overrideCaption !== undefined ? overrideCaption : ta?.value || '').trim();
    const isVoiceNote = Boolean(opts?.voiceDuration && mediaToSend);
    const isViewOnce = Boolean(opts?.viewOnce && mediaToSend && !isVoiceNote);
    if (!bodyText && !mediaToSend) return;

    const textBytes = utf8ByteLength(bodyText);
    if (textBytes > 2000) {
      renderInlineError('#waThreadErr', new Error('Message exceeds the 2,000-byte limit.'));
      return;
    }

    const ownerKey = state.userId || state.email;
    const replySnapshot = pendingReply ? { ...pendingReply } : null;
    const disappearSec = getDisappearSeconds(ownerKey, peerId);
    const expiresAtIso =
      disappearSec > 0 ? new Date(Date.now() + disappearSec * 1000).toISOString() : undefined;

    /* -------- Encrypted Group Chat Fan-Out Send -------- */
    if (isGroupChatKey(peerId)) {
      const gid = groupIdFromKey(peerId);
      const group = getGroupById(ownerKey, gid);
      if (!group || group.deleted) {
        renderInlineError('#waThreadErr', new Error('Group not found or has been deleted.'));
        return;
      }
      if (!isUserGroupMember(group, state.userId)) {
        renderInlineError('#waThreadErr', new Error('You are no longer a member of this group.'));
        return;
      }
      if (group.onlyAdminsCanSend && !isUserGroupAdmin(group, state.userId)) {
        renderInlineError('#waThreadErr', new Error('Only group admins can send messages in this group.'));
        return;
      }
      const otherMembers = group.members.filter((m) => m.id && m.id !== state.userId);
      if (otherMembers.length === 0) {
        renderInlineError('#waThreadErr', new Error('Add at least one member to send group messages.'));
        return;
      }

      if (ta) {
        ta.value = '';
        ta.style.height = 'auto';
      }
      threadPendingMedia = null;
      threadEmojiOpen = false;
      pendingReply = null;
      renderReplyBar();
      const inp = G<HTMLInputElement>('#waThreadMediaInput');
      if (inp) inp.value = '';
      renderThreadPendingMediaPreview();
      renderThreadEmojiPicker();
      syncComposerMicSendButton();
      hapticFeedback('tap');
      playMessageSentSound();

      const scroller = G<HTMLElement>('#waThreadMessages');
      const optId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let optRow: HTMLDivElement | null = null;
      if (scroller) {
        optRow = document.createElement('div');
        optRow.className = 'wa-msg-row out';
        optRow.id = optId;
        optRow.innerHTML = `<div class="wa-bubble is-sending">
          ${bodyText ? `<div class="wa-bubble-text">${esc(bodyText)}</div>` : `<div class="tiny muted">Encrypting for ${otherMembers.length} members…</div>`}
          <div class="wa-bubble-meta"><span>Sending…</span></div>
        </div>`;
        scroller.appendChild(optRow);
        scroller.scrollTop = scroller.scrollHeight;
      }

      try {
        const clientMsgId = `gmsg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const encryptedMedia = mediaToSend ? await encryptBinaryMediaFile(mediaToSend) : null;
        let sentCount = 0;

        await Promise.all(
          otherMembers.map(async (member) => {
            try {
              const peerKey = await getCachedOrFetchPeerKey(member.id, false);
              if (!peerKey?.publicJwk) return;

              let uploadedBlobId: string | undefined;
              let mediaMetaForMember: EncryptedAttachmentMeta | undefined;
              if (encryptedMedia && mediaToSend) {
                const upRes = await apiRequest<{ blob_id: string }>('/media', {
                  method: 'POST',
                  body: {
                    to_user_id: member.id,
                    ciphertext_b64: encryptedMedia.ciphertextB64,
                  },
                });
                uploadedBlobId = upRes.blob_id;
                mediaMetaForMember = {
                  blob_id: upRes.blob_id,
                  mime: mediaToSend.type,
                  name: mediaToSend.name,
                  size: mediaToSend.size,
                  file_key: encryptedMedia.fileKeyB64,
                  file_iv: encryptedMedia.fileIvB64,
                };
              }

              const grpPayload: Record<string, unknown> = {
                type: 'group_msg',
                group_id: group.id,
                group_name: group.name,
                members: group.members,
                sender_name: state.displayName || state.username || 'Member',
                client_msg_id: clientMsgId,
                text: bodyText,
              };
              if (mediaMetaForMember) grpPayload.media = mediaMetaForMember;
              if (isVoiceNote) grpPayload.voice_duration = opts?.voiceDuration || 1;
              if (isViewOnce) grpPayload.view_once = true;
              if (replySnapshot) grpPayload.reply_to = replySnapshot;
              if (expiresAtIso) grpPayload.expires_at = expiresAtIso;

              const envelope = await encryptMessageEnvelope(
                JSON.stringify(grpPayload),
                member.id,
                peerKey.publicJwk,
                state.publicJwk!,
                {
                  maxEnvelopeBytes: 3800,
                  reportedTextBytes: Math.max(1, textBytes),
                  mediaBlobId: uploadedBlobId,
                }
              );
              await apiRequest('/messages', { method: 'POST', body: envelope });
              sentCount += 1;
            } catch {
              // Skip unreachable member without blocking others
            }
          })
        );

        if (sentCount === 0) {
          throw new Error('Could not deliver to any group member (check internet connection).');
        }
        if (optRow && optRow.isConnected) {
          const metaEl = optRow.querySelector<HTMLElement>('.wa-bubble-meta');
          if (metaEl) metaEl.innerHTML = `<span>Just now</span>${renderTickIconHtml('sent')}`;
          optRow.querySelector('.wa-bubble')?.classList.remove('is-sending');
        }
        void fetchMessages(true);
      } catch (err) {
        if (optRow && optRow.isConnected) optRow.remove();
        if (ta && !ta.value && bodyText) ta.value = bodyText;
        syncComposerMicSendButton();
        renderInlineError('#waThreadErr', err);
      }
      return;
    }

    const peerInfo = resolvePeerInfo(peerId);

    const doSend = async (pubJwk: CanonicalRsaPublicJwk) => {
      // Clear input & show optimistic bubble IMMEDIATELY for instant WhatsApp-like feel!
      if (ta) {
        ta.value = '';
        ta.style.height = 'auto';
      }
      threadPendingMedia = null;
      threadEmojiOpen = false;
      pendingReply = null;
      renderReplyBar();
      const inp = G<HTMLInputElement>('#waThreadMediaInput');
      if (inp) inp.value = '';
      renderThreadPendingMediaPreview();
      renderThreadEmojiPicker();
      syncComposerMicSendButton();
      hapticFeedback('tap');
      playMessageSentSound();

      const scroller = G<HTMLElement>('#waThreadMessages');
      const optId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let optRow: HTMLDivElement | null = null;
      if (scroller) {
        optRow = document.createElement('div');
        optRow.className = 'wa-msg-row out';
        optRow.id = optId;
        const previewLabel = isVoiceNote
          ? `<div class="tiny muted" style="margin-bottom:3px">${ico('mic')} Encrypting voice note (${formatDurationMMSS(opts?.voiceDuration || 1)})…</div>`
          : mediaToSend
            ? `<div class="tiny muted" style="margin-bottom:3px">${ico('paperclip')} Encrypting ${isViewOnce ? 'view-once ' : ''}${esc(mediaToSend.name)}…</div>`
            : '';
        const quoteOptHtml = replySnapshot
          ? `<div class="wa-quote-block"><div class="wa-quote-sender">${esc(replySnapshot.sender)}</div><div class="wa-quote-text">${esc(replySnapshot.preview)}</div></div>`
          : '';
        optRow.innerHTML = `<div class="wa-bubble is-sending">
          ${quoteOptHtml}
          ${previewLabel}
          ${bodyText ? `<div class="wa-bubble-text">${esc(bodyText)}</div>` : ''}
          <div class="wa-bubble-meta"><span>Sending…</span></div>
        </div>`;
        scroller.appendChild(optRow);
        scroller.scrollTop = scroller.scrollHeight;
      }

      try {
        let payloadPlaintext = bodyText;
        let maxEnvBytes = 2000;
        let uploadedMediaBlobId: string | undefined;

        if (mediaToSend) {
          const encryptedMedia = await encryptBinaryMediaFile(mediaToSend);
          const upRes = await apiRequest<{ blob_id: string }>('/media', {
            method: 'POST',
            body: {
              to_user_id: peerId,
              ciphertext_b64: encryptedMedia.ciphertextB64,
            },
          });
          uploadedMediaBlobId = upRes.blob_id;
          const meta: EncryptedAttachmentMeta = {
            blob_id: upRes.blob_id,
            mime: mediaToSend.type,
            name: mediaToSend.name,
            size: mediaToSend.size,
            file_key: encryptedMedia.fileKeyB64,
            file_iv: encryptedMedia.fileIvB64,
          };
          const voiceDurSec = Math.max(1, Math.round(opts?.voiceDuration || 1));
          const mediaObj: Record<string, unknown> = isVoiceNote
            ? {
                type: 'media',
                voice: true,
                duration: voiceDurSec,
                text: `🎤 Voice note (${formatDurationMMSS(voiceDurSec)})`,
                media: meta,
              }
            : isViewOnce
              ? {
                  type: 'view_once',
                  view_once: true,
                  kind: mediaToSend.type.startsWith('video/') ? 'video' : 'photo',
                  text: bodyText,
                  media: meta,
                }
              : {
                  type: 'media',
                  text: bodyText,
                  media: meta,
                };
          if (replySnapshot) mediaObj.reply_to = replySnapshot;
          if (expiresAtIso) mediaObj.expires_at = expiresAtIso;
          payloadPlaintext = JSON.stringify(mediaObj);
          maxEnvBytes = 3800;
        } else if (burnAfterReadSeconds > 0 && !isGroupChatKey(peerId)) {
          const burnSec = burnAfterReadSeconds;
          burnAfterReadSeconds = 0;
          syncBurnBarUi();
          const burnObj: Record<string, unknown> = {
            type: 'burn_text',
            burn_seconds: burnSec,
            text: bodyText,
          };
          if (replySnapshot) burnObj.reply_to = replySnapshot;
          payloadPlaintext = JSON.stringify(burnObj);
          maxEnvBytes = 2800;
        } else if (replySnapshot || expiresAtIso) {
          const textObj: Record<string, unknown> = {
            type: 'reply',
            text: bodyText,
          };
          if (replySnapshot) textObj.reply_to = replySnapshot;
          if (expiresAtIso) textObj.expires_at = expiresAtIso;
          payloadPlaintext = JSON.stringify(textObj);
          maxEnvBytes = 2800;
        }

        const envelope = await encryptMessageEnvelope(
          payloadPlaintext,
          peerId,
          pubJwk,
          state.publicJwk!,
          {
            maxEnvelopeBytes: maxEnvBytes,
            reportedTextBytes: Math.max(1, textBytes),
            mediaBlobId: uploadedMediaBlobId,
          }
        );

        await apiRequest('/messages', { method: 'POST', body: envelope });

        if (optRow && optRow.isConnected) {
          const metaEl = optRow.querySelector<HTMLElement>('.wa-bubble-meta');
          if (metaEl) {
            metaEl.innerHTML = `<span>Just now</span><span class="wa-tick">${ico('check')}</span>`;
          }
          optRow.querySelector('.wa-bubble')?.classList.remove('is-sending');
        }
        void fetchMessages(true);
      } catch (err) {
        if (optRow && optRow.isConnected) optRow.remove();
        if (ta && !ta.value && bodyText) ta.value = bodyText;
        syncComposerMicSendButton();
        renderInlineError('#waThreadErr', err);
      }
    };

    try {
      const peerKey = await getCachedOrFetchPeerKey(peerId, false);
      if (!peerKey) {
        renderInlineError('#waThreadErr', new Error(`${peerInfo.name} has not created an encryption key yet.`));
        return;
      }

      const pin = evaluateContactPin(ownerKey, peerKey.userId, peerKey.fingerprint);
      const peerName = peerKey.displayName || peerInfo.name;

      if (pin.status === 'changed') {
        const safetyNumber = await computeSafetyNumber(ownerKey, state.publicJwk, peerKey.userId, peerKey.publicJwk);
        openModal(renderKeyChangeModalHtml(peerName, pin.oldFingerprint, pin.newFingerprint));
        G('#kcShow')?.addEventListener('click', () => {
          const b = G('#kcSafety');
          if (!b) return;
          b.innerHTML = b.innerHTML ? '' : `<div class="safety" style="margin-top:12px">${esc(safetyNumber)}</div>`;
        });
        G('#kcConfirm')?.addEventListener('click', () => {
          saveContactPin(ownerKey, peerKey.userId, peerName, peerKey.fingerprint);
          closeModal();
          void doSend(peerKey.publicJwk);
        });
        return;
      }

      if (pin.status === 'first') {
        saveContactPin(ownerKey, peerKey.userId, peerName, peerKey.fingerprint);
      }

      await doSend(peerKey.publicJwk);
    } catch (err) {
      renderInlineError('#waThreadErr', err);
    }
  }

  async function renderMailbox(scrollToBottom = false): Promise<void> {
    const box = G('#mailbox');
    const threadMsgBox = G('#waThreadMessages');
    if (!box) return;

    syncMobileThreadShell();

    if (!state.authenticated) {
      box.innerHTML = renderEmptyMailboxHtml('Sign in to view your end-to-end encrypted chats.');
      return;
    }

    if (state.messagesLoading && state.inbox.length === 0 && state.sent.length === 0 && state.archived.length === 0) {
      box.innerHTML = [0, 1, 2]
        .map(
          () =>
            `<div class="wa-chat-row"><div class="skel" style="width:44px;height:44px;border-radius:50%;flex:none"></div><div style="flex:1"><div class="skel" style="height:12px;width:45%;margin-bottom:8px"></div><div class="skel" style="height:10px;width:78%"></div></div></div>`
        )
        .join('');
      return;
    }

    const isUnlocked = state.keyState === 'unlocked' && state.privateKeyInMemory !== null;

    // Combine & deduplicate all records for decryption + reaction folding
    const uniqueAll = new Map<string, StoredMessageRecord>();
    for (const item of [...state.inbox, ...state.sent, ...state.archived]) {
      uniqueAll.set(item.id, item);
    }
    const chronologicalAll = Array.from(uniqueAll.values()).sort((a, b) =>
      a.created_at.localeCompare(b.created_at)
    );

    const decryptedCache = new Map<string, string>();
    const encryptedReactionsByTarget = new Map<string, MessageReactionSummary[]>();
    const reactionMessageIds = new Set<string>();

    if (isUnlocked && state.privateKeyInMemory) {
      const ledger = new Map<string, Map<string, Map<string, { name: string; count: number }>>>();

      await Promise.all(
        chronologicalAll.map(async (item) => {
          try {
            const plain = await decryptMessageEnvelope(
              item,
              state.privateKeyInMemory!,
              item.sender_id === state.userId
            );
            decryptedCache.set(item.id, plain);
          } catch {
            // Undecryptable (previous key)
          }
        })
      );

      const byIdMap = new Map(chronologicalAll.map((rec) => [rec.id, rec]));
      const revokedMsgIds = new Set<string>();
      const ownerKeyEarly = state.userId || state.email;
      peerReceiptMap.clear();
      peerLastSeenMap.clear();

      for (const item of chronologicalAll) {
        // Record passive last-seen from any real incoming message from a contact
        if (item.sender_id && item.sender_id !== state.userId) {
          recordPeerLastSeen(item.sender_id, item.created_at);
        }
        const plain = decryptedCache.get(item.id);
        if (!plain || !plain.startsWith('{')) continue;
        try {
          const parsed = JSON.parse(plain);
          if (
            parsed &&
            parsed.type === 'reaction' &&
            typeof parsed.target_id === 'string' &&
            typeof parsed.emoji === 'string'
          ) {
            reactionMessageIds.add(item.id);
            // Web-safe silent CY-CHATS signal packet (receipts & presence) hidden on all OSes
            if (parsed.target_id === CY_SIGNAL_TARGET_ID) {
              if (item.sender_id && item.sender_id !== state.userId) {
                if (parsed.cy_sig === 'receipt' && typeof parsed.up_to === 'string') {
                  const prev = peerReceiptMap.get(item.sender_id) || {
                    deliveredUpTo: '',
                    readUpTo: '',
                    lastOnlineAt: '',
                  };
                  if (parsed.status === 'read') {
                    if (!prev.readUpTo || parsed.up_to > prev.readUpTo) prev.readUpTo = parsed.up_to;
                    if (!prev.deliveredUpTo || parsed.up_to > prev.deliveredUpTo) prev.deliveredUpTo = parsed.up_to;
                  } else if (parsed.status === 'delivered') {
                    if (!prev.deliveredUpTo || parsed.up_to > prev.deliveredUpTo) prev.deliveredUpTo = parsed.up_to;
                  }
                  const onlineAt = typeof parsed.online_ts === 'string' ? parsed.online_ts : '';
                  if (onlineAt) {
                    if (!prev.lastOnlineAt || onlineAt > prev.lastOnlineAt) prev.lastOnlineAt = onlineAt;
                    recordPeerLastSeen(item.sender_id, onlineAt);
                  }
                  peerReceiptMap.set(item.sender_id, prev);
                } else if (parsed.cy_sig === 'presence') {
                  const pTs = typeof parsed.ts === 'string' ? parsed.ts : item.created_at;
                  recordPeerLastSeen(item.sender_id, pTs);
                  const prev = peerReceiptMap.get(item.sender_id) || {
                    deliveredUpTo: '',
                    readUpTo: '',
                    lastOnlineAt: '',
                  };
                  if (!prev.lastOnlineAt || pTs > prev.lastOnlineAt) prev.lastOnlineAt = pTs;
                  peerReceiptMap.set(item.sender_id, prev);
                } else if (parsed.cy_sig === 'revoke_msg' && typeof parsed.revoke_target_id === 'string') {
                  const targetRec = byIdMap.get(parsed.revoke_target_id);
                  if (!targetRec || targetRec.sender_id === item.sender_id) {
                    revokedMsgIds.add(parsed.revoke_target_id);
                  }
                } else if (parsed.cy_sig === 'avatar_sync') {
                  void ingestPeerAvatarSyncSignal(
                    item.sender_id,
                    String(parsed.updated_at || item.created_at),
                    Boolean(parsed.avatar_cleared),
                    (parsed.media as EncryptedAttachmentMeta) || null
                  );
                } else if (parsed.cy_sig === 'view_once_opened' && typeof parsed.opened_msg_id === 'string') {
                  markViewedOnce(ownerKeyEarly, parsed.opened_msg_id);
                } else if (parsed.cy_sig === 'burn_opened' && typeof parsed.burned_msg_id === 'string') {
                  markBurnMsgBurned(ownerKeyEarly, parsed.burned_msg_id);
                } else if (parsed.cy_sig === 'typing' && typeof parsed.activity === 'string') {
                  const tsMs = Date.parse(String(parsed.ts || item.created_at));
                  if (!Number.isNaN(tsMs) && Date.now() - tsMs < 9500) {
                    const prevT = peerTypingStateMap.get(item.sender_id);
                    if (!prevT || tsMs >= prevT.at) {
                      peerTypingStateMap.set(item.sender_id, {
                        activity: parsed.activity === 'recording' ? 'recording' : 'typing',
                        at: tsMs,
                      });
                    }
                  }
                } else if (parsed.cy_sig === 'poll_vote' && typeof parsed.poll_id === 'string') {
                  const pidPoll = parsed.poll_id;
                  const choices = Array.isArray(parsed.choices)
                    ? parsed.choices.map((n: unknown) => Number(n)).filter((n: number) => Number.isInteger(n) && n >= 0)
                    : [];
                  let voters = pollVotesByPollId.get(pidPoll);
                  if (!voters) {
                    voters = new Map();
                    pollVotesByPollId.set(pidPoll, voters);
                  }
                  voters.set(item.sender_id, {
                    name: String(parsed.voter_name || 'Member'),
                    choices,
                  });
                } else if (parsed.cy_sig === 'group_meta' && typeof parsed.group_id === 'string') {
                  upsertGroupRecord(
                    ownerKeyEarly,
                    {
                      id: parsed.group_id,
                      name: String(parsed.name || 'Group Chat'),
                      members: Array.isArray(parsed.members) ? parsed.members : [],
                      admins: Array.isArray(parsed.admins) ? parsed.admins.map(String) : undefined,
                      onlyAdminsCanEditInfo:
                        typeof parsed.only_admins_edit === 'boolean' ? parsed.only_admins_edit : true,
                      onlyAdminsCanSend: Boolean(parsed.only_admins_send),
                      createdBy: String(parsed.created_by || item.sender_id),
                      createdAt: String(parsed.created_at || item.created_at),
                    },
                    item.created_at
                  );
                } else if (parsed.cy_sig === 'group_event' && typeof parsed.group_id === 'string') {
                  applyVerifiedGroupEvent(
                    ownerKeyEarly,
                    state.userId,
                    item.sender_id,
                    String(parsed.ts || item.created_at),
                    parsed as GroupAdminEventPayload
                  );
                }
              }
              continue;
            }
            let emojiMap = ledger.get(parsed.target_id);
            if (!emojiMap) {
              emojiMap = new Map();
              ledger.set(parsed.target_id, emojiMap);
            }
            let senderMap = emojiMap.get(parsed.emoji);
            if (!senderMap) {
              senderMap = new Map();
              emojiMap.set(parsed.emoji, senderMap);
            }
            const cur = senderMap.get(item.sender_id) || {
              name: item.sender_username ? `@${item.sender_username}` : item.sender_name || 'Contact',
              count: 0,
            };
            cur.count += 1;
            senderMap.set(item.sender_id, cur);
          } else if (parsed && parsed.type === 'revoke_msg' && typeof parsed.target_id === 'string') {
            reactionMessageIds.add(item.id);
            // ONLY honor revoke_msg if sent by the original message sender!
            const targetRec = byIdMap.get(parsed.target_id);
            if (!targetRec || targetRec.sender_id === item.sender_id) {
              revokedMsgIds.add(parsed.target_id);
            }
          } else if (parsed && parsed.type === 'revoke_chat') {
            // Hide legacy revoke_chat control envelopes silently without wiping receiver chats
            reactionMessageIds.add(item.id);
          } else if (parsed && parsed.type === 'receipt' && typeof parsed.up_to === 'string') {
            reactionMessageIds.add(item.id);
            // Legacy receipt compatibility
            if (item.sender_id && item.sender_id !== state.userId) {
              const prev = peerReceiptMap.get(item.sender_id) || {
                deliveredUpTo: '',
                readUpTo: '',
                lastOnlineAt: '',
              };
              if (parsed.status === 'read') {
                if (!prev.readUpTo || parsed.up_to > prev.readUpTo) prev.readUpTo = parsed.up_to;
                if (!prev.deliveredUpTo || parsed.up_to > prev.deliveredUpTo) prev.deliveredUpTo = parsed.up_to;
              } else if (parsed.status === 'delivered') {
                if (!prev.deliveredUpTo || parsed.up_to > prev.deliveredUpTo) prev.deliveredUpTo = parsed.up_to;
              }
              if (!prev.lastOnlineAt || item.created_at > prev.lastOnlineAt) {
                prev.lastOnlineAt = item.created_at;
              }
              recordPeerLastSeen(item.sender_id, item.created_at);
              peerReceiptMap.set(item.sender_id, prev);
            }
          } else if (parsed && parsed.type === 'group_meta' && typeof parsed.group_id === 'string') {
            reactionMessageIds.add(item.id);
            upsertGroupRecord(
              ownerKeyEarly,
              {
                id: parsed.group_id,
                name: String(parsed.name || 'Group Chat'),
                members: Array.isArray(parsed.members) ? parsed.members : [],
                admins: Array.isArray(parsed.admins) ? parsed.admins.map(String) : undefined,
                createdBy: String(parsed.created_by || item.sender_id),
                createdAt: String(parsed.created_at || item.created_at),
              },
              item.created_at
            );
          } else if (parsed && parsed.type === 'group_msg' && typeof parsed.group_id === 'string') {
            // Ensure group exists in local directory even if member missed group_meta (never resurrects deleted group)
            upsertGroupRecord(
              ownerKeyEarly,
              {
                id: parsed.group_id,
                name: String(parsed.group_name || 'Group Chat'),
                members: Array.isArray(parsed.members) ? parsed.members : [],
                createdBy: item.sender_id,
                createdAt: item.created_at,
              },
              item.created_at
            );
          } else if (isOpaqueControlJson(parsed)) {
            // Universal cross-OS guard: NEVER display raw {type, status, timestamp, client_id} JSON!
            reactionMessageIds.add(item.id);
            if (item.sender_id && item.sender_id !== state.userId) {
              const tsCandidate =
                typeof parsed?.timestamp === 'string'
                  ? parsed.timestamp
                  : typeof parsed?.ts === 'string'
                    ? parsed.ts
                    : item.created_at;
              recordPeerLastSeen(item.sender_id, tsCandidate);
            }
          }
        } catch {
          // Regular text
        }
      }

      for (const item of chronologicalAll) {
        if (revokedMsgIds.has(item.id)) {
          reactionMessageIds.add(item.id);
          continue;
        }
        // Hide expired disappearing messages automatically on both sender & receiver
        const plain = decryptedCache.get(item.id);
        if (plain && plain.startsWith('{')) {
          try {
            const p = JSON.parse(plain);
            if (p && typeof p.expires_at === 'string' && Date.parse(p.expires_at) <= Date.now()) {
              reactionMessageIds.add(item.id);
            }
          } catch {
            // Regular text
          }
        }
      }

      for (const [targetId, emojiMap] of ledger.entries()) {
        const summaries: MessageReactionSummary[] = [];
        for (const [emoji, senderMap] of emojiMap.entries()) {
          const activeSenders: string[] = [];
          let byMe = false;
          for (const [sid, info] of senderMap.entries()) {
            if (info.count % 2 === 1) {
              activeSenders.push(info.name);
              if (sid === state.userId) byMe = true;
            }
          }
          if (activeSenders.length > 0) {
            summaries.push({
              emoji,
              count: activeSenders.length,
              reacted_by_me: byMe,
              users: activeSenders,
            });
          }
        }
        if (summaries.length > 0) {
          encryptedReactionsByTarget.set(targetId, summaries);
        }
      }
    }

    const ownerKey = state.userId || state.email;
    const pinMap = loadPinMap(ownerKey);
    const localHiddenIds = loadHiddenMessageIds(ownerKey);

    const sourceRecords: StoredMessageRecord[] =
      state.folder === 'archived'
        ? state.archived
        : Array.from(
            new Map([...state.inbox, ...state.sent].map((m) => [m.id, m])).values()
          );

    const nonReactionRecords = sourceRecords.filter(
      (m) => !reactionMessageIds.has(m.id) && !localHiddenIds.has(m.id)
    );

    // Separate Group messages from 1:1 DM records (and deduplicate our own fan-out copies via client_msg_id)
    const dmRecords: StoredMessageRecord[] = [];
    const groupMsgByGroupId = new Map<string, StoredMessageRecord[]>();
    const seenClientGroupMsgIds = new Set<string>();
    for (const m of nonReactionRecords) {
      const raw = decryptedCache.get(m.id);
      if (raw && raw.startsWith('{')) {
        try {
          const p = JSON.parse(raw);
          if (p && p.type === 'group_msg' && typeof p.group_id === 'string') {
            const cKey =
              typeof p.client_msg_id === 'string' && p.client_msg_id
                ? `${p.group_id}:${m.sender_id}:${p.client_msg_id}`
                : '';
            if (cKey && seenClientGroupMsgIds.has(cKey)) {
              continue;
            }
            if (cKey) seenClientGroupMsgIds.add(cKey);
            const list = groupMsgByGroupId.get(p.group_id) || [];
            list.push(m);
            groupMsgByGroupId.set(p.group_id, list);
            continue;
          }
        } catch {
          // Regular text
        }
      }
      dmRecords.push(m);
    }

    const manualUnreadSet = loadManualUnreadSet(ownerKey);
    const browserOnline = navigator.onLine !== false;

    /* -------- MODE A: WhatsApp Chats List (1:1 + Encrypted Groups) -------- */
    if (shouldRequireVaultLockOnCurrentScreen()) {
      // NEVER preview chats or groups until user successfully unlocks via Biometrics or Passphrase!
      box.innerHTML = '';
      if (threadMsgBox) threadMsgBox.innerHTML = '';
      if (appLockOverlay.hidden) showAppLockScreen(false);
      return;
    }

    if (!state.selectedChatPeerId) {
      const seenMap = loadSeenMap(ownerKey);
      const threads = new Map<
        string,
        {
          peerId: string;
          name: string;
          username: string;
          latest: StoredMessageRecord | null;
          latestIso: string;
          unread: number;
          isGroup: boolean;
          memberCount?: number;
        }
      >();

      for (const m of dmRecords) {
        const isSent = m.sender_id === state.userId;
        const pid = isSent ? m.recipient_id : m.sender_id;
        if (!pid) continue;
        const pname = (isSent ? m.recipient_name : m.sender_name) || 'Contact';
        const puname = (isSent ? m.recipient_username : m.sender_username) || '';
        const peerSeenTs = seenMap[pid.toLowerCase().trim()];
        const isUnreadIncoming = !isSent && (!peerSeenTs || m.created_at > peerSeenTs);
        const existing = threads.get(pid);
        if (!existing) {
          threads.set(pid, {
            peerId: pid,
            name: pname,
            username: puname,
            latest: m,
            latestIso: m.created_at,
            unread: isUnreadIncoming ? 1 : 0,
            isGroup: false,
          });
        } else {
          if (isUnreadIncoming) existing.unread += 1;
          if (m.created_at > existing.latestIso) {
            existing.latest = m;
            existing.latestIso = m.created_at;
          }
        }
      }

      // Add Encrypted Groups to Chats list (inbox folder)
      if (state.folder !== 'archived') {
        const groupsMap = loadGroupsMap(ownerKey);
        for (const grp of Object.values(groupsMap)) {
          if (grp.hidden) continue;
          const gKey = groupKeyFromId(grp.id);
          const gMsgs = (groupMsgByGroupId.get(grp.id) || []).sort((a, b) =>
            a.created_at.localeCompare(b.created_at)
          );
          const latestMsg = gMsgs.length > 0 ? gMsgs[gMsgs.length - 1] : null;
          const gSeenTs = seenMap[gKey.toLowerCase().trim()];
          let gUnread = 0;
          for (const gm of gMsgs) {
            if (gm.sender_id !== state.userId && (!gSeenTs || gm.created_at > gSeenTs)) {
              gUnread += 1;
            }
          }
          threads.set(gKey, {
            peerId: gKey,
            name: grp.name,
            username: `${grp.members.length} members`,
            latest: latestMsg,
            latestIso: latestMsg?.created_at || grp.createdAt,
            unread: gUnread,
            isGroup: true,
            memberCount: grp.members.length,
          });
        }
      }

      // Duress / Decoy Vault Mode: render believable decoy chats hiding all real encrypted chats!
      if (decoyVaultMode) {
        box.innerHTML = DECOY_VAULT_CHATS.map(
          (dc) => `<button type="button" class="wa-chat-row" data-decoy-open="${esc(dc.id)}">
            <div class="avatar wa-row-avatar">${esc(initialsFromIdentity(dc.name, null))}</div>
            <div class="wa-row-body">
              <div class="wa-row-top">
                <span class="wa-row-name">${esc(dc.name)}</span>
                <span class="wa-row-time">${esc(dc.time)}</span>
              </div>
              <div class="wa-row-sub"><span class="wa-row-preview">${esc(dc.preview)}</span></div>
            </div>
          </button>`
        ).join('');
        return;
      }

      const hiddenChatsSet = loadHiddenChatsSet(ownerKey);
      const secretCodeLower = getSecretFolderCode(ownerKey).trim().toLowerCase();
      const rawQ = chatSearchQuery.trim().toLowerCase();
      const secretFolderUnlocked = Boolean(rawQ && rawQ === secretCodeLower);

      const allSortedThreads = Array.from(threads.values()).sort((a, b) =>
        b.latestIso.localeCompare(a.latestIso)
      );
      const sortedThreads = secretFolderUnlocked
        ? allSortedThreads.filter((th) => hiddenChatsSet.has(th.peerId))
        : allSortedThreads.filter((th) => !hiddenChatsSet.has(th.peerId));

      // Secret Hidden Chats reveal banner when user types their Secret Code (default #777) in Search!
      if (secretFolderUnlocked) {
        if (sortedThreads.length === 0) {
          box.innerHTML = `<div class="wa-search-section-label">🔒 SECRET HIDDEN CHATS (0)</div>
            <div class="tiny muted" style="padding:20px;text-align:center">No hidden chats yet. Tap ⋮ on any chat and choose "Hide &amp; lock in Secret Folder".</div>`;
          return;
        }
        box.innerHTML =
          `<div class="wa-search-section-label">🔒 SECRET HIDDEN CHATS (${sortedThreads.length})</div>` +
          sortedThreads
            .map((th) => {
              const init = initialsFromIdentity(th.name, null);
              return `<div class="wa-chat-row-shell">
                <button type="button" class="wa-chat-row" data-open-chat="${esc(th.peerId)}">
                  <div class="avatar wa-row-avatar${th.isGroup ? ' wa-group-avatar' : ''}">${th.isGroup ? ico('users') : esc(init)}</div>
                  <div class="wa-row-body">
                    <div class="wa-row-top">
                      <span class="wa-row-name">${esc(th.name)}</span>
                      <span class="wa-row-time">${esc(formatShortTimestamp(th.latestIso))}</span>
                    </div>
                    <div class="wa-row-sub"><span class="wa-row-preview">🔒 Hidden encrypted chat</span></div>
                  </div>
                </button>
                <button type="button" class="wa-row-quick-more" data-chat-actions="${esc(th.peerId)}" data-chat-name="${esc(th.name)}" data-chat-unread="0" title="Chat options">${ico('more')}</button>
              </div>`;
            })
            .join('');
        return;
      }

      // Instant Private In-App Search (contacts + decrypted messages locally)
      const q = rawQ;
      if (q) {
        const matchedThreads = sortedThreads.filter(
          (th) => th.name.toLowerCase().includes(q) || th.username.toLowerCase().includes(q)
        );
        const matchedMessages: Array<{
          id: string;
          peerId: string;
          peerName: string;
          snippet: string;
          timeStr: string;
        }> = [];
        if (isUnlocked) {
          for (const m of nonReactionRecords) {
            const raw = decryptedCache.get(m.id);
            if (!raw) continue;
            let text = raw;
            let grpIdFound = '';
            if (raw.startsWith('{')) {
              try {
                const p = JSON.parse(raw);
                if (p?.type === 'group_msg' && p.group_id) grpIdFound = String(p.group_id);
                text = typeof p?.text === 'string' ? p.text : p?.type === 'voice' ? 'Voice note' : '';
              } catch {
                // plain text
              }
            }
            if (text && text.toLowerCase().includes(q)) {
              const pid = grpIdFound
                ? groupKeyFromId(grpIdFound)
                : m.sender_id === state.userId
                  ? m.recipient_id
                  : m.sender_id;
              const grpObj = grpIdFound ? getGroupById(ownerKey, grpIdFound) : null;
              const info = grpObj ? { name: grpObj.name } : resolvePeerInfo(pid);
              matchedMessages.push({
                id: m.id,
                peerId: pid,
                peerName: info.name,
                snippet: text.slice(0, 110),
                timeStr: formatShortTimestamp(m.created_at),
              });
              if (matchedMessages.length >= 25) break;
            }
          }
        }

        if (matchedThreads.length === 0 && matchedMessages.length === 0) {
          box.innerHTML = renderEmptyMailboxHtml(`No chats or messages matching "${chatSearchQuery}".`);
          return;
        }

        let html = '';
        if (matchedThreads.length > 0) {
          html += `<div class="wa-search-section-label">CHATS (${matchedThreads.length})</div>`;
          html += matchedThreads
            .map((th) => {
              const init = initialsFromIdentity(th.name, null);
              return `<button type="button" class="wa-chat-row" data-open-chat="${esc(th.peerId)}">
                <div class="avatar wa-row-avatar${th.isGroup ? ' wa-group-avatar' : ''}">${th.isGroup ? ico('users') : esc(init)}</div>
                <div class="wa-row-body">
                  <div class="wa-row-top">
                    <span class="wa-row-name">${esc(th.name)}</span>
                    <span class="wa-row-time">${esc(formatShortTimestamp(th.latestIso))}</span>
                  </div>
                  <div class="wa-row-sub"><span class="wa-row-preview">${th.isGroup ? esc(th.username) : th.username ? `@${esc(th.username)}` : 'Open encrypted chat'}</span></div>
                </div>
              </button>`;
            })
            .join('');
        }
        if (matchedMessages.length > 0) {
          html += `<div class="wa-search-section-label">MESSAGES (${matchedMessages.length})</div>`;
          html += matchedMessages
            .map(
              (mm) => `<button type="button" class="wa-chat-row" data-jump-msg="${esc(mm.id)}" data-jump-peer="${esc(mm.peerId)}">
                <div class="avatar wa-row-avatar">${esc(initialsFromIdentity(mm.peerName, null))}</div>
                <div class="wa-row-body">
                  <div class="wa-row-top">
                    <span class="wa-row-name">${esc(mm.peerName)}</span>
                    <span class="wa-row-time">${esc(mm.timeStr)}</span>
                  </div>
                  <div class="wa-row-sub"><span class="wa-row-preview">${esc(mm.snippet)}</span></div>
                </div>
              </button>`
            )
            .join('');
        } else if (!isUnlocked) {
          html += `<div class="wa-search-section-label">Unlock your key to search inside encrypted message text</div>`;
        }
        box.innerHTML = html;
        return;
      }

      if (sortedThreads.length === 0) {
        box.innerHTML = renderEmptyMailboxHtml(
          state.folder === 'archived'
            ? 'No archived chats.'
            : 'No chats yet. Tap the green button below to start an encrypted chat or group.'
        );
        return;
      }

      box.innerHTML = sortedThreads
        .map((th) => {
          const init = initialsFromIdentity(th.name, null);
          const latest = th.latest;
          const isSent = latest ? latest.sender_id === state.userId : false;
          const timeStr = formatShortTimestamp(th.latestIso);
          const pinned = !th.isGroup && Boolean(pinMap[th.peerId.toLowerCase().trim()]);
          const hasManualUnread = manualUnreadSet.has(th.peerId);
          const isUnread = th.unread > 0 || hasManualUnread;

          let tickPrefixHtml = '';
          if (latest && isSent && !th.isGroup) {
            const st = getMessageTickStatus(latest.created_at, peerReceiptMap.get(th.peerId), browserOnline);
            tickPrefixHtml = renderTickIconHtml(st);
          }

          let preview = th.isGroup ? `🔒 Encrypted group · ${th.memberCount || 2} members` : '🔒 Encrypted message — unlock key to read';
          if (latest && isUnlocked) {
            const raw = decryptedCache.get(latest.id);
            if (!raw) {
              preview = 'Encrypted to a previous key';
            } else if (raw.startsWith('{')) {
              try {
                const parsed = JSON.parse(raw);
                const senderPrefix =
                  th.isGroup && !isSent
                    ? `${String(parsed?.sender_name || latest.sender_name || 'Member')}: `
                    : isSent
                      ? ''
                      : '';
                if (parsed?.type === 'group_msg') {
                  if (parsed.voice_duration) {
                    preview = `${senderPrefix}🎤 Voice note (${formatDurationMMSS(Number(parsed.voice_duration || 1))})`;
                  } else if (parsed.media) {
                    const isVid = String(parsed.media?.mime || '').startsWith('video/');
                    const voTag = parsed.view_once ? '① ' : '';
                    preview = `${senderPrefix}${voTag}${isVid ? '🎥 Video' : '📷 Photo'}${parsed.text ? ` · ${parsed.text}` : ''}`;
                  } else {
                    preview = `${senderPrefix}${String(parsed.text || '')}`;
                  }
                } else if (
                  parsed?.type === 'voice' ||
                  (parsed?.type === 'media' && (parsed?.voice || String(parsed?.media?.mime || '').startsWith('audio/')))
                ) {
                  preview = `🎤 Voice note (${formatDurationMMSS(Number(parsed.duration || 1))})`;
                } else if (parsed?.type === 'view_once') {
                  const isVid =
                    parsed?.kind === 'video' || String(parsed?.media?.mime || '').startsWith('video/');
                  preview = `① View-once ${isVid ? '🎥 Video' : '📷 Photo'}`;
                } else if (parsed?.type === 'media') {
                  const isVid = String(parsed.media?.mime || '').startsWith('video/');
                  const voTag = parsed.view_once ? '① View-once ' : '';
                  preview = `${voTag}${isVid ? '🎥 Video' : '📷 Photo'}${parsed.text ? ` · ${parsed.text}` : ''}`;
                } else if (parsed?.type === 'reply' && typeof parsed.text === 'string') {
                  preview = parsed.text;
                } else if (parsed?.type === 'call') {
                  preview = `📞 ${parsed.outcome === 'missed' ? 'Missed' : parsed.outcome === 'declined' ? 'Declined' : 'Encrypted'} ${parsed.kind === 'video' ? 'video' : 'voice'} call`;
                } else {
                  const safeText = extractHumanTextFromJson(parsed);
                  preview = safeText !== null ? safeText : '🔒 Encrypted message';
                }
              } catch {
                preview = raw;
              }
            } else {
              preview = raw;
            }
          }

          const rowPresence = !th.isGroup ? formatLastSeenStatus(peerLastSeenMap.get(th.peerId)) : null;
          const rowOnlineDot = rowPresence?.isOnline
            ? `<span class="wa-row-online-dot" title="Online"></span>`
            : '';
          const rowPeerPhoto = !th.isGroup ? loadPeerAvatar(ownerKey, th.peerId) : null;

          return `<div class="wa-chat-row-shell${isUnread ? ' has-unread' : ''}" data-chat-key="${esc(th.peerId)}" data-chat-name="${esc(th.name)}" data-chat-unread="${isUnread ? '1' : '0'}">
            <button type="button" class="wa-chat-row${isUnread ? ' has-unread' : ''}" data-open-chat="${esc(th.peerId)}">
              <div class="avatar wa-row-avatar${th.isGroup ? ' wa-group-avatar' : ''}${rowPeerPhoto ? ' has-photo' : ''}">${th.isGroup ? ico('users') : renderAvatarInnerHtml(rowPeerPhoto, init)}${rowOnlineDot}</div>
              <div class="wa-row-body">
                <div class="wa-row-top">
                  <span class="wa-row-name">${esc(th.name)}${pinned ? `<span class="wa-verified-dot" title="Verified key">${ico('shieldCheck')}</span>` : ''}</span>
                  <span class="wa-row-time${isUnread ? ' is-unread' : ''}">${esc(timeStr)}</span>
                </div>
                <div class="wa-row-sub">
                  <span class="wa-row-preview">${tickPrefixHtml}${esc(preview)}</span>
                  ${
                    th.unread > 0
                      ? `<span class="wa-unread-badge" aria-label="${th.unread} unseen messages">${th.unread > 99 ? '99+' : th.unread}</span>`
                      : hasManualUnread
                        ? `<span class="wa-unread-dot" aria-label="Marked unseen"></span>`
                        : ''
                  }
                </div>
              </div>
            </button>
            <button type="button" class="wa-row-quick-more" data-chat-actions="${esc(th.peerId)}" data-chat-name="${esc(th.name)}" data-chat-unread="${isUnread ? '1' : '0'}" title="Chat options" aria-label="Options for ${esc(th.name)}">${ico('more')}</button>
          </div>`;
        })
        .join('');
      return;
    }

    /* -------- MODE B: Fullscreen WhatsApp Chat Thread (1:1 & Encrypted Groups) -------- */
    if (!threadMsgBox) return;

    const peerId = state.selectedChatPeerId;
    const isGroupThread = isGroupChatKey(peerId);
    const activeGroup = isGroupThread ? getGroupById(ownerKey, groupIdFromKey(peerId)) : null;

    // Apply per-chat or global Chat Theme & Wallpaper + Bubble Colors
    applyChatThemeToElement(G<HTMLElement>('#waThreadView'), resolveEffectiveChatTheme(ownerKey, peerId));

    // Toggle WhatsApp-style Blocked Contact / Group Restriction Banner vs Composer
    const isThisPeerBlocked = !isGroupThread && isPeerBlocked(ownerKey, peerId);
    const groupSendRestriction =
      isGroupThread && activeGroup
        ? activeGroup.removedByAdmin
          ? 'removed'
          : activeGroup.leftByMe
            ? 'left'
            : activeGroup.onlyAdminsCanSend && !isUserGroupAdmin(activeGroup, state.userId)
              ? 'admins_only'
              : null
        : null;
    const hideComposer = isThisPeerBlocked || Boolean(groupSendRestriction);
    const blockedBannerEl = G<HTMLButtonElement>('#waBlockedBanner');
    const composerRowEl = G<HTMLElement>('.wa-composer-row');
    if (blockedBannerEl) {
      blockedBannerEl.hidden = !hideComposer;
      if (isThisPeerBlocked) {
        const bName = resolvePeerInfo(peerId).name;
        blockedBannerEl.innerHTML = `${ico('ban')}<span>You blocked <strong>${esc(bName)}</strong>. Tap to unblock.</span>`;
        blockedBannerEl.onclick = () => toggleBlockPeerWithConfirm(peerId, bName);
      } else if (groupSendRestriction === 'removed' && activeGroup) {
        blockedBannerEl.innerHTML = `${ico('ban')}<span>You were removed from this group. Tap to delete group.</span>`;
        blockedBannerEl.onclick = () => openGroupInfoModal(activeGroup.id);
      } else if (groupSendRestriction === 'left' && activeGroup) {
        blockedBannerEl.innerHTML = `${ico('logout')}<span>You left this group. Tap to delete group.</span>`;
        blockedBannerEl.onclick = () => openGroupInfoModal(activeGroup.id);
      } else if (groupSendRestriction === 'admins_only') {
        blockedBannerEl.innerHTML = `${ico('lock')}<span>Only <strong>group admins</strong> can send messages in this group.</span>`;
        blockedBannerEl.onclick = () => {
          if (activeGroup) openGroupInfoModal(activeGroup.id);
        };
      }
    }
    if (composerRowEl) {
      composerRowEl.style.display = hideComposer ? 'none' : '';
    }
    const peerInfo = isGroupThread
      ? {
          name: activeGroup?.name || 'Group Chat',
          username: `${activeGroup?.members.length || 0} members`,
        }
      : resolvePeerInfo(peerId);
    const peerPin = !isGroupThread ? pinMap[peerId.toLowerCase().trim()] : undefined;
    const peerReceipt = !isGroupThread ? peerReceiptMap.get(peerId) : undefined;
    const activeDisappearSec = getDisappearSeconds(ownerKey, peerId);

    const avEl = G('#waThreadAvatar');
    const nmEl = G('#waThreadName');
    const subEl = G('#waThreadKeySub');
    const verBtn = G('#waThreadVerifyBtn');
    const callAudioEl = G('#waThreadCallAudio');
    const callVideoEl = G('#waThreadCallVideo');

    if (avEl) {
      const thPeerPhoto = !isGroupThread ? loadPeerAvatar(ownerKey, peerId) : null;
      avEl.classList.toggle('wa-group-avatar', isGroupThread);
      avEl.classList.toggle('has-photo', Boolean(thPeerPhoto));
      avEl.innerHTML = isGroupThread
        ? ico('users')
        : renderAvatarInnerHtml(thPeerPhoto, initialsFromIdentity(peerInfo.name, null));
    }
    if (nmEl) nmEl.textContent = peerInfo.name;
    if (subEl) {
      const timerPill =
        activeDisappearSec > 0
          ? ` <span class="wa-disappear-chip">${ico('timer')}${esc(formatDisappearShort(activeDisappearSec))}</span>`
          : '';
      if (isGroupThread) {
        subEl.innerHTML = `<span>${ico('users')}${esc(peerInfo.username)} · tap for info</span>${timerPill}`;
      } else {
        const typingInfo = peerTypingStateMap.get(peerId);
        const isFreshTyping = Boolean(typingInfo && Date.now() - typingInfo.at < 9500);
        const presence = formatLastSeenStatus(peerLastSeenMap.get(peerId));
        if (isFreshTyping && typingInfo) {
          subEl.innerHTML = `<span class="wa-online-sub">${typingInfo.activity === 'recording' ? '● recording voice note…' : '● typing…'}</span>${timerPill}`;
        } else if (presence) {
          subEl.innerHTML = presence.isOnline
            ? `<span class="wa-online-sub">● Online</span>${peerPin ? ` · <span class="wa-key-verified-sub">${ico('shieldCheck')}Verified</span>` : ''}${timerPill}`
            : `<span class="wa-lastseen-sub">${esc(presence.label)}</span>${timerPill}`;
        } else {
          subEl.innerHTML = peerPin
            ? `<span class="wa-key-verified-sub">${ico('shieldCheck')}Key verified</span>${timerPill}`
            : `<span>${ico('info')}Tap for About</span>${timerPill}`;
        }
      }
    }
    if (verBtn) {
      verBtn.style.display = isGroupThread ? 'none' : '';
      verBtn.classList.toggle('is-verified', Boolean(peerPin));
      verBtn.innerHTML = peerPin ? ico('shieldCheck') : ico('shield');
    }
    if (callAudioEl) callAudioEl.style.display = isGroupThread ? 'none' : '';
    if (callVideoEl) callVideoEl.style.display = isGroupThread ? 'none' : '';

    const threadRecords = isGroupThread
      ? (groupMsgByGroupId.get(groupIdFromKey(peerId)) || []).sort((a, b) =>
          a.created_at.localeCompare(b.created_at)
        )
      : dmRecords
          .filter((m) => m.sender_id === peerId || m.recipient_id === peerId)
          .sort((a, b) => a.created_at.localeCompare(b.created_at));

    // Mark all messages from this chat as SEEN right away + clear manual unread + send BLUE TICK read receipt & presence ping!
    const latestInThread = threadRecords[threadRecords.length - 1]?.created_at;
    setChatManualUnread(ownerKey, peerId, false);
    markPeerSeen(ownerKey, peerId, latestInThread);
    if (!isGroupThread && isUnlocked) {
      const latestIncomingFromPeer = threadRecords
        .filter((m) => m.sender_id === peerId)
        .map((m) => m.created_at)
        .pop();
      if (latestIncomingFromPeer) {
        void sendSilentReceipt(peerId, 'read', latestIncomingFromPeer);
      }
      void sendPresencePing(peerId);
      void syncOwnProfilePhotoToPeer(peerId);
    }
    syncAllBoundUi();

    lastMessageSnapshots.clear();

    if (threadRecords.length === 0) {
      threadMsgBox.innerHTML = isGroupThread
        ? `<div class="wa-thread-intro">
            <div class="wa-e2ee-notice">
              ${ico('lock')}
              <span>Messages in <strong>${esc(peerInfo.name)}</strong> are end-to-end encrypted to all ${activeGroup?.members.length || 0} members. Say hello!</span>
            </div>
          </div>`
        : `<div class="wa-thread-intro">
            <button type="button" class="wa-e2ee-notice" data-verify-contact="${esc(peerId)}" data-verify-name="${esc(peerInfo.name)}" data-verify-username="${esc(peerInfo.username)}">
              ${ico('lock')}
              <span>Messages with <strong>${esc(peerInfo.name)}</strong> are end-to-end encrypted. <strong>Tap to verify key fingerprint.</strong></span>
            </button>
          </div>`;
      return;
    }

    const bubblesHtml = await Promise.all(
      threadRecords.map(async (m) => {
        const isSentByMe = m.sender_id === state.userId;
        const timeStr = formatShortTimestamp(m.created_at);
        const isArchived = state.folder === 'archived' || Boolean(m.archived);
        const reactions = encryptedReactionsByTarget.get(m.id) || [];

        if (!isUnlocked || !state.privateKeyInMemory) {
          lastMessageSnapshots.set(m.id, {
            record: m,
            isSentByMe,
            peerId,
            peerName: peerInfo.name,
            displayText: '',
            isMedia: false,
            isCall: false,
            isLocked: true,
            isUndecryptable: false,
            isArchived,
            reactions,
          });
          return `<div class="wa-msg-row ${isSentByMe ? 'out' : 'in'}">
            <div class="wa-bubble locked" data-popout-msg="${esc(m.id)}">
              <div class="wa-bubble-text muted" style="font-style:italic">${ico('lock')} Key locked — unlock above to decrypt</div>
              <div class="wa-bubble-meta"><span>${esc(timeStr)}</span></div>
            </div>
          </div>`;
        }

        if (!decryptedCache.has(m.id)) {
          lastMessageSnapshots.set(m.id, {
            record: m,
            isSentByMe,
            peerId,
            peerName: peerInfo.name,
            displayText: '',
            isMedia: false,
            isCall: false,
            isLocked: false,
            isUndecryptable: true,
            isArchived,
            reactions,
          });
          return `<div class="wa-msg-row ${isSentByMe ? 'out' : 'in'}">
            <div class="wa-bubble locked" data-popout-msg="${esc(m.id)}">
              <div class="wa-bubble-text muted" style="font-style:italic">${ico('warn')} Encrypted to a previous key</div>
              <div class="wa-bubble-meta"><span>${esc(timeStr)}</span></div>
            </div>
          </div>`;
        }

        const rawPlaintext = decryptedCache.get(m.id)!;
        let displayBodyText = rawPlaintext;
        let mediaMeta: EncryptedAttachmentMeta | null = null;
        let isVoiceMessage = false;
        let voiceDuration = 0;
        let isViewOnceMedia = false;
        let isDocumentMedia = false;
        let pollMeta: { pollId: string; question: string; options: string[]; multi: boolean } | null = null;
        let burnTextMeta: { seconds: number; secretText: string } | null = null;
        let replyToMeta: { id: string; sender: string; preview: string } | null = null;
        let expiresAtStr: string | null = null;
        let groupSenderLabel = '';
        let callEventMeta: { duration: number; outcome: string; kind?: string } | null = null;

        if (rawPlaintext.startsWith('{')) {
          try {
            const parsed = JSON.parse(rawPlaintext);
            if (parsed && typeof parsed.expires_at === 'string') {
              expiresAtStr = parsed.expires_at;
            }
            if (parsed && parsed.reply_to && typeof parsed.reply_to.id === 'string') {
              replyToMeta = {
                id: parsed.reply_to.id,
                sender: String(parsed.reply_to.sender || 'Message'),
                preview: String(parsed.reply_to.preview || ''),
              };
            }
            if (parsed && parsed.type === 'group_msg') {
              groupSenderLabel = String(parsed.sender_name || m.sender_name || 'Member');
              displayBodyText = typeof parsed.text === 'string' ? parsed.text : '';
              if (parsed.poll && typeof parsed.poll.poll_id === 'string' && Array.isArray(parsed.poll.options)) {
                pollMeta = {
                  pollId: String(parsed.poll.poll_id),
                  question: String(parsed.poll.question || 'Poll'),
                  options: parsed.poll.options.map((o: unknown) => String(o)),
                  multi: Boolean(parsed.poll.multi),
                };
                displayBodyText = '';
              }
              if (parsed.media?.blob_id) {
                mediaMeta = parsed.media as EncryptedAttachmentMeta;
                if (parsed.document) {
                  isDocumentMedia = true;
                  displayBodyText = '';
                } else if (parsed.voice_duration) {
                  isVoiceMessage = true;
                  voiceDuration = Number(parsed.voice_duration || 1);
                } else {
                  isViewOnceMedia = Boolean(parsed.view_once);
                }
              }
            } else if (parsed && parsed.type === 'poll' && typeof parsed.poll_id === 'string' && Array.isArray(parsed.options)) {
              pollMeta = {
                pollId: String(parsed.poll_id),
                question: String(parsed.question || 'Poll'),
                options: parsed.options.map((o: unknown) => String(o)),
                multi: Boolean(parsed.multi),
              };
              displayBodyText = '';
            } else if (parsed && parsed.type === 'burn_text' && typeof parsed.text === 'string') {
              burnTextMeta = {
                seconds: Math.max(5, Number(parsed.burn_seconds || 15)),
                secretText: parsed.text,
              };
              displayBodyText = '';
            } else if (parsed && parsed.type === 'document' && parsed.media?.blob_id) {
              isDocumentMedia = true;
              displayBodyText = '';
              mediaMeta = parsed.media as EncryptedAttachmentMeta;
            } else if (
              parsed &&
              parsed.media?.blob_id &&
              (parsed.type === 'voice' ||
                (parsed.type === 'media' &&
                  (parsed.voice || String(parsed.media?.mime || '').startsWith('audio/'))))
            ) {
              isVoiceMessage = true;
              voiceDuration = Number(parsed.duration || 1);
              displayBodyText = '';
              mediaMeta = parsed.media as EncryptedAttachmentMeta;
            } else if (parsed && parsed.type === 'view_once' && parsed.media?.blob_id) {
              displayBodyText = typeof parsed.text === 'string' ? parsed.text : '';
              mediaMeta = parsed.media as EncryptedAttachmentMeta;
              isViewOnceMedia = true;
            } else if (parsed && parsed.type === 'media' && parsed.media?.blob_id) {
              displayBodyText = typeof parsed.text === 'string' ? parsed.text : '';
              mediaMeta = parsed.media as EncryptedAttachmentMeta;
              isViewOnceMedia = Boolean(parsed.view_once);
            } else if (parsed && parsed.type === 'reply' && typeof parsed.text === 'string') {
              displayBodyText = parsed.text;
            } else if (parsed && parsed.type === 'call' && typeof parsed.outcome === 'string') {
              callEventMeta = {
                duration: Number(parsed.duration || 0),
                outcome: parsed.outcome,
                kind: parsed.kind === 'video' ? 'video' : 'voice',
              };
            } else {
              const extracted = extractHumanTextFromJson(parsed);
              if (extracted !== null) {
                displayBodyText = extracted;
              }
            }
          } catch {
            // Regular message text
          }
        }

        lastMessageSnapshots.set(m.id, {
          record: m,
          isSentByMe,
          peerId,
          peerName: peerInfo.name,
          displayText: isVoiceMessage
            ? `Voice note (${formatDurationMMSS(voiceDuration)})`
            : isViewOnceMedia
              ? 'View-once media'
              : displayBodyText,
          isMedia: Boolean(mediaMeta),
          isCall: Boolean(callEventMeta),
          isLocked: false,
          isUndecryptable: false,
          isArchived,
          reactions,
        });

        if (callEventMeta) {
          const mins = Math.floor(callEventMeta.duration / 60);
          const secs = String(callEventMeta.duration % 60).padStart(2, '0');
          const summary =
            callEventMeta.outcome === 'missed'
              ? `Missed ${callEventMeta.kind} call`
              : callEventMeta.outcome === 'declined'
                ? `Declined ${callEventMeta.kind} call`
                : `${callEventMeta.kind === 'video' ? 'Video' : 'Voice'} call · ${mins}:${secs}`;
          return `<div class="wa-call-pill-row">
            <button type="button" class="wa-call-pill" data-popout-msg="${esc(m.id)}">
              ${ico(callEventMeta.kind === 'video' ? 'video' : 'phone')}
              <span>${esc(summary)}</span>
              <span class="tiny muted">${esc(timeStr)}</span>
            </button>
          </div>`;
        }

        decryptedEditDrafts.set(m.id, displayBodyText);
        let mediaHtml = '';
        if (mediaMeta) {
          if (isViewOnceMedia) {
            const alreadyOpened = loadViewedOnceIds(ownerKey).has(m.id);
            const isVid = Boolean(mediaMeta.mime.startsWith('video/'));
            if (alreadyOpened) {
              mediaHtml = `<div class="wa-view-once-pill is-opened">
                <span class="wa-vo-circle">1</span>
                <span>Opened</span>
              </div>`;
            } else if (isSentByMe) {
              mediaHtml = `<button type="button" class="wa-view-once-pill" data-vo-sent-info="1">
                <span class="wa-vo-circle">1</span>
                <span>${isVid ? 'Video' : 'Photo'} · View once</span>
              </button>`;
            } else {
              const resolvedMedia = await resolveDecryptedMediaObjectUrl(mediaMeta);
              if (!resolvedMedia) {
                mediaHtml = `<div class="wa-view-once-pill is-opened">
                  <span class="wa-vo-circle">1</span>
                  <span>View-once unavailable</span>
                </div>`;
              } else {
                mediaHtml = `<button type="button" class="wa-view-once-pill" data-open-view-once="${esc(m.id)}" data-vo-url="${esc(resolvedMedia.url)}" data-vo-blob="${esc(mediaMeta.blob_id)}" data-vo-sender="${esc(m.sender_id)}" data-vo-video="${isVid ? '1' : '0'}" data-vo-caption="${esc(displayBodyText)}">
                  <span class="wa-vo-circle">1</span>
                  <span>${isVid ? 'Video' : 'Photo'} · Tap to view once</span>
                </button>`;
              }
            }
          } else {
            const resolvedMedia = await resolveDecryptedMediaObjectUrl(mediaMeta);
            if (isDocumentMedia) {
              if (resolvedMedia) {
                const extBadge = fileExtensionBadge(mediaMeta.name || 'FILE', mediaMeta.mime || '');
                mediaHtml = `<a class="wa-doc-card" href="${esc(resolvedMedia.url)}" download="${esc(mediaMeta.name || 'encrypted-file')}" data-doc-download="1">
                  <span class="wa-doc-badge">${esc(extBadge)}</span>
                  <span class="wa-doc-info">
                    <strong class="wa-doc-name">${esc(mediaMeta.name || 'Encrypted document')}</strong>
                    <span class="tiny muted">${esc(formatBytesShort(mediaMeta.size || 0))} · E2EE File</span>
                  </span>
                  <span class="wa-doc-dl-ico">${ico('download')}</span>
                </a>`;
              } else {
                mediaHtml = `<div class="tiny muted" style="padding:4px 0">${ico('warn')} Encrypted document unavailable</div>`;
              }
            } else if (isVoiceMessage) {
              if (resolvedMedia) {
                const isPlaying = activeAudioMsgId === m.id && activeAudioEl && !activeAudioEl.paused;
                const bars = generateWaveformBars(m.id, 24);
                const barsHtml = bars
                  .map(
                    (h, idx) =>
                      `<span class="wa-wf-bar" data-wf-idx="${idx}" style="height:${h}%"></span>`
                  )
                  .join('');
                mediaHtml = `<div class="wa-voice-player">
                  <button type="button" class="wa-voice-play-btn${isPlaying ? ' playing' : ''}" data-voice-toggle="${esc(m.id)}" data-voice-url="${esc(resolvedMedia.url)}" aria-label="Play voice note">${ico(isPlaying ? 'pause' : 'play')}</button>
                  <div class="wa-voice-wave-wrap">
                    <div class="wa-wf-bars" data-voice-seek="${esc(m.id)}" data-voice-url="${esc(resolvedMedia.url)}" title="Tap waveform to seek">${barsHtml}</div>
                    <div class="wa-voice-meta-row">
                      <button type="button" class="wa-voice-speed-btn" data-voice-speed="1" title="Change playback speed">${activeVoiceRate}×</button>
                      <span class="mono" data-voice-time="${esc(m.id)}">${esc(formatDurationMMSS(voiceDuration))}</span>
                    </div>
                  </div>
                </div>`;
              } else {
                mediaHtml = `<div class="tiny muted" style="padding:4px 0">${ico('warn')} Voice note unavailable</div>`;
              }
            } else if (resolvedMedia) {
              if (resolvedMedia.mime.startsWith('video/')) {
                mediaHtml = `<div class="wa-media-wrap"><video controls playsinline preload="metadata" src="${esc(resolvedMedia.url)}" class="wa-media-video"></video></div>`;
              } else {
                mediaHtml = `<div class="wa-media-wrap"><img src="${esc(resolvedMedia.url)}" data-zoom-src="${esc(resolvedMedia.url)}" alt="${esc(resolvedMedia.name)}" class="wa-media-img"></div>`;
              }
            } else {
              mediaHtml = `<div class="tiny muted" style="padding:4px 0">${ico('warn')} Attachment unavailable</div>`;
            }
          }
        }

        // Render Encrypted Poll Card (v2.0)
        if (pollMeta) {
          const votersMap = pollVotesByPollId.get(pollMeta.pollId) || new Map();
          const tally = tallyPollVotes(pollMeta.options, votersMap, state.userId);
          mediaHtml += `<div class="wa-poll-card">
            <div class="wa-poll-head">${ico('barChart')}<span>${esc(pollMeta.question)}</span></div>
            <div class="wa-poll-opts">
              ${tally.rows
                .map((row) => {
                  return `<button type="button" class="wa-poll-opt-btn${row.votedByMe ? ' is-voted' : ''}" data-poll-vote="${esc(pollMeta!.pollId)}" data-poll-opt="${row.index}" data-poll-multi="${pollMeta!.multi ? '1' : '0'}">
                    <span class="wa-poll-bar" style="width:${row.percent}%"></span>
                    <span class="wa-poll-opt-row">
                      <span>${row.votedByMe ? '✓ ' : ''}${esc(row.label)}</span>
                      <span class="mono tiny">${row.count}${tally.totalVotes > 0 ? ` (${row.percent}%)` : ''}</span>
                    </span>
                  </button>`;
                })
                .join('')}
            </div>
            <div class="tiny muted" style="margin-top:4px">${tally.totalVotes} vote${tally.totalVotes === 1 ? '' : 's'} · ${pollMeta.multi ? 'Multiple choice' : 'Single choice'} · E2EE</div>
          </div>`;
        }

        // Render Burn-After-Reading Text Card (v2.0)
        if (burnTextMeta) {
          const isBurned = loadBurnedMsgIds(ownerKey).has(m.id);
          if (isBurned) {
            mediaHtml += `<div class="wa-burn-pill is-burned">${ico('flame')}<span>Message burned &amp; wiped</span></div>`;
          } else if (isSentByMe) {
            mediaHtml += `<div class="wa-burn-pill">${ico('flame')}<span>Burn-after-reading (${burnTextMeta.seconds}s) · Waiting to be opened</span></div>`;
          } else {
            mediaHtml += `<div class="wa-burn-box" data-burn-box="${esc(m.id)}">
              <button type="button" class="wa-burn-pill" data-burn-reveal="${esc(m.id)}" data-burn-secs="${burnTextMeta.seconds}" data-burn-sender="${esc(m.sender_id)}" data-burn-text="${esc(burnTextMeta.secretText)}">
                ${ico('flame')}<span>Tap to reveal secret (${burnTextMeta.seconds}s burn)</span>
              </button>
            </div>`;
          }
        }

        const quoteHtml = replyToMeta
          ? `<button type="button" class="wa-quote-block" data-jump-msg="${esc(replyToMeta.id)}">
              <div class="wa-quote-sender">${esc(replyToMeta.sender)}</div>
              <div class="wa-quote-text">${esc(replyToMeta.preview)}</div>
            </button>`
          : '';

        const expBadgeHtml = expiresAtStr
          ? `<span class="wa-exp-badge" data-has-expiry="1" title="Disappearing message">${ico('timer')}${esc(formatTimeRemaining(expiresAtStr))}</span>`
          : '';

        const reactCornerHtml = renderCompactBubbleReactionsHtml(m.id, reactions);
        const isSel = selectMode && selectedMsgIds.has(m.id);
        const selBoxHtml = selectMode
          ? `<span class="wa-sel-box${isSel ? ' checked' : ''}" data-select-box="${esc(m.id)}">${isSel ? ico('check') : ''}</span>`
          : '';

        const groupSenderHtml =
          isGroupThread && !isSentByMe && groupSenderLabel
            ? `<div class="wa-group-sender-name" style="color:${colorForSenderId(m.sender_id)}">${esc(groupSenderLabel)}</div>`
            : '';

        const tickHtml = isSentByMe
          ? renderTickIconHtml(
              isGroupThread
                ? browserOnline
                  ? 'delivered'
                  : 'sent'
                : getMessageTickStatus(m.created_at, peerReceipt, browserOnline)
            )
          : '';

        return `<div class="wa-msg-row ${isSentByMe ? 'out' : 'in'}${selectMode ? ' in-select-mode' : ''}">
          ${!isSentByMe ? selBoxHtml : ''}
          <div class="wa-bubble${reactions.length ? ' has-reacts' : ''}${isSel ? ' is-selected' : ''}" data-popout-msg="${esc(m.id)}">
            ${groupSenderHtml}
            ${quoteHtml}
            ${mediaHtml}
            ${displayBodyText && !isViewOnceMedia ? `<div class="wa-bubble-text">${esc(displayBodyText)}</div>` : ''}
            <div class="wa-bubble-meta">
              ${expBadgeHtml}
              ${m.edited_at ? '<span>Edited</span>' : ''}
              <span>${esc(timeStr)}</span>
              ${tickHtml}
            </div>
            ${reactCornerHtml}
          </div>
          ${isSentByMe ? selBoxHtml : ''}
        </div>`;
      })
    );

    const e2eeBanner = `<div class="wa-thread-intro">
      <button type="button" class="wa-e2ee-notice" data-verify-contact="${esc(peerId)}" data-verify-name="${esc(peerInfo.name)}" data-verify-username="${esc(peerInfo.username)}">
        ${ico(peerPin ? 'shieldCheck' : 'lock')}
        <span>${peerPin ? `End-to-end encrypted · Key verified` : `End-to-end encrypted · Tap to verify key fingerprint`}</span>
      </button>
    </div>`;

    const lockInlineBanner = !isUnlocked
      ? `<div class="wa-thread-intro"><button type="button" class="wa-e2ee-notice" id="waThreadUnlockPrompt">${ico('lock')}<span>Your key is locked — <strong>tap here to unlock</strong> and decrypt this chat.</span></button></div>`
      : '';

    const wasNearBottom =
      threadMsgBox.scrollHeight - threadMsgBox.scrollTop - threadMsgBox.clientHeight < 120;
    threadMsgBox.innerHTML = e2eeBanner + lockInlineBanner + bubblesHtml.join('');
    G('#waThreadUnlockPrompt')?.addEventListener('click', () => {
      closeChatThread();
      window.setTimeout(() => G<HTMLInputElement>('#unlockPp')?.focus(), 80);
    });
    if (scrollToBottom || wasNearBottom) {
      requestAnimationFrame(() => {
        threadMsgBox.scrollTop = threadMsgBox.scrollHeight;
      });
    }
  }

  async function fetchMessages(quiet = false): Promise<void> {
    if (!state.authenticated || !state.mfaVerified) return;
    if (!quiet) state.messagesLoading = true;
    try {
      const data = await apiRequest<any>('/messages');
      let nextInbox: StoredMessageRecord[] = [];
      let nextSent: StoredMessageRecord[] = [];
      let nextArchived: StoredMessageRecord[] = [];

      if (Array.isArray(data)) {
        nextInbox = data.filter((m) => m.recipient_id === state.userId && !m.archived);
        nextSent = data.filter((m) => m.sender_id === state.userId && !m.archived);
        nextArchived = data.filter((m) => Boolean(m.archived));
      } else {
        nextInbox = Array.isArray(data?.inbox) ? data.inbox : [];
        nextSent = Array.isArray(data?.sent) ? data.sent : [];
        nextArchived = Array.isArray(data?.archived) ? data.archived : [];
      }

      // Pop-out notification for newly arrived messages — shows ONLY sender @username, NEVER message content!
      if (hasHydratedInboxOnce) {
        for (const m of nextInbox) {
          if (!knownInboxMessageIds.has(m.id) && m.sender_id !== state.userId) {
            let isSilentControl = false;
            if (state.keyState === 'unlocked' && state.privateKeyInMemory) {
              try {
                const dec = await decryptMessageEnvelope(m, state.privateKeyInMemory, false);
                if (dec.startsWith('{')) {
                  const parsed = JSON.parse(dec);
                  if (isOpaqueControlJson(parsed)) {
                    isSilentControl = true;
                  }
                }
              } catch {
                // Keep notification for opaque ciphertext
              }
            }
            if (!isSilentControl && !isPeerBlocked(state.userId || state.email, m.sender_id)) {
              showSenderOnlyMessageNotification(m.sender_username || m.sender_name || 'contact');
            }
          }
        }
      }

      // Automatically send silent DELIVERED receipts (Double Grey Tick) when online & unlocked!
      if (navigator.onLine !== false && state.keyState === 'unlocked' && state.privateKeyInMemory) {
        const latestBySender = new Map<string, string>();
        for (const m of nextInbox) {
          if (!m.sender_id || m.sender_id === state.userId) continue;
          const prev = latestBySender.get(m.sender_id);
          if (!prev || m.created_at > prev) {
            latestBySender.set(m.sender_id, m.created_at);
          }
        }
        for (const [sid, latestIso] of latestBySender.entries()) {
          void sendSilentReceipt(sid, 'delivered', latestIso);
        }
      }
      for (const m of [...nextInbox, ...nextArchived]) {
        knownInboxMessageIds.add(m.id);
      }
      hasHydratedInboxOnce = true;

      state.inbox = nextInbox;
      state.sent = nextSent;
      state.archived = nextArchived;
      state.messagesLoading = false;
      syncAllBoundUi();
      if (SCREENS[currentIdx]?.num === 8 && !state.editingMessageId) {
        await renderMailbox();
      }
    } catch (err) {
      state.messagesLoading = false;
      if (err instanceof ApiError && err.status === 401) {
        state.authenticated = false;
        setDeviceKeyState('locked', null);
        stopMessagePolling();
      }
    }
  }

  let pollIntervalId: number | undefined;
  let callPollIntervalId: number | undefined;
  function startMessagePolling(): void {
    stopMessagePolling();
    if (state.authenticated && state.mfaVerified && state.userId) {
      getCyAndroid()?.startBackgroundSync?.(state.userId);
    }
    // Keep polling active even when minimized so native Android heads-up alerts & ringtones fire like WhatsApp
    pollIntervalId = window.setInterval(() => {
      if (state.authenticated && state.mfaVerified) {
        void fetchMessages(true);
        void fetchContactsData(true);
      }
    }, 4000);
    callPollIntervalId = window.setInterval(() => {
      if (state.authenticated && state.mfaVerified) {
        void callController.pollIncomingSignals();
      }
    }, 2200);
  }

  function stopMessagePolling(): void {
    if (pollIntervalId !== undefined) {
      window.clearInterval(pollIntervalId);
      pollIntervalId = undefined;
    }
    if (callPollIntervalId !== undefined) {
      window.clearInterval(callPollIntervalId);
      callPollIntervalId = undefined;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.authenticated && state.mfaVerified) {
      void fetchMessages(true);
      void fetchContactsData(true);
    }
  });

  /* ============== "My contacts" — Contacts, Requests & Add Contact by @username ============== */
  function renderAcceptedContactRowHtml(c: AcceptedContactItem, _showRemove = true): string {
    const initials = initialsFromIdentity(c.display_name, null);
    const ownerKey = state.userId || state.email;
    const pinMap = loadPinMap(ownerKey);
    const isVerified = Boolean(pinMap[c.user_id.toLowerCase().trim()]);
    const peerPhoto = loadPeerAvatar(ownerKey, c.user_id);
    const actionsHtml = c.has_keys
      ? `<button type="button" class="icon-btn" data-message-userid="${esc(c.user_id)}" title="Message ${esc(c.display_name)}" aria-label="Message ${esc(c.display_name)}">${ico('chat')}</button>
         <button type="button" class="icon-btn" data-call-choice="${esc(c.user_id)}" title="Call ${esc(c.display_name)}" aria-label="Call ${esc(c.display_name)}">${ico('phone')}</button>
         <button type="button" class="icon-btn" data-about-contact="${esc(c.user_id)}" title="About ${esc(c.display_name)}" aria-label="About ${esc(c.display_name)}">${ico('info')}</button>`
      : `<span class="chip caution">Pending</span>
         <button type="button" class="icon-btn" data-about-contact="${esc(c.user_id)}" title="About ${esc(c.display_name)}" aria-label="About ${esc(c.display_name)}">${ico('info')}</button>`;
    const unameBadge = c.username ? `@${c.username}` : 'Accepted contact';

    return `<div class="wa-contact-row">
      <button type="button" class="wa-contact-main" data-message-userid="${esc(c.user_id)}">
        <div class="avatar${peerPhoto ? ' has-photo' : ''}">${renderAvatarInnerHtml(peerPhoto, initials)}</div>
        <div class="wa-contact-meta">
          <div class="wa-row-name">${esc(c.display_name)}${isVerified ? `<span class="wa-verified-dot" title="Verified key">${ico('shieldCheck')}</span>` : ''}</div>
          <div class="tiny muted mono">${esc(unameBadge)}</div>
        </div>
      </button>
      <div class="wa-contact-actions">
        ${actionsHtml}
      </div>
    </div>`;
  }

  async function handleSaveOwnUsername(btn: HTMLButtonElement): Promise<void> {
    clearInlineError('#contactsErr');
    const inp = G<HTMLInputElement>('#ownUsernameInput');
    const candidate = (inp?.value || '').trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(candidate)) {
      renderInlineError(
        '#contactsErr',
        new Error('Username must be 3–24 characters using letters, numbers, underscores, or periods.')
      );
      inp?.focus();
      return;
    }

    await withButtonBusy(btn, 'Saving…', async () => {
      try {
        const res = await apiRequest<{ ok: boolean; username: string }>('/auth/me', {
          method: 'PUT',
          body: { username: candidate },
        });
        state.username = res.username;
        state.editingUsername = false;
        syncAllBoundUi();
        renderContactsDom();
        showSuccessToast(`Username updated to @${res.username}.`);
      } catch (err) {
        renderInlineError('#contactsErr', err);
      }
    });
  }

  async function handleSendContactRequest(ev: Event): Promise<void> {
    ev.preventDefault();
    const input = G<HTMLInputElement>('#contactReqUsername');
    const btn = G<HTMLButtonElement>('#btnSendContactReq');
    const fb = G('#contactReqFeedback');
    clearInlineError('#contactReqFeedback');

    const username = (input?.value || '').trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(username)) {
      renderInlineError(
        '#contactReqFeedback',
        new Error('Enter a valid @username (3–24 letters, numbers, underscores, or periods).')
      );
      input?.focus();
      return;
    }

    await withButtonBusy(btn, 'Sending…', async () => {
      try {
        const res = await apiRequest<{ status: 'sent' | 'incoming'; request_id?: string }>('/contacts/request', {
          method: 'POST',
          body: { username },
        });
        if (input) input.value = '';

        if (res.status === 'incoming' && res.request_id) {
          if (fb) {
            fb.innerHTML = `<div class="alert info" style="margin-bottom:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">
              <div style="display:flex;gap:10px;align-items:center">${ico('info')}<span>@${esc(username)} already sent you a pending friend request.</span></div>
              <button type="button" class="btn btn-primary btn-sm" data-accept-req="${esc(res.request_id)}">Accept instead</button>
            </div>`;
          }
        } else {
          showSuccessToast('Request sent.');
          if (fb) fb.innerHTML = '';
        }

        await fetchContactsData(false);
      } catch (err) {
        renderInlineError('#contactReqFeedback', err);
      }
    });
  }

  async function handleContactRequestAction(
    btn: HTMLButtonElement,
    requestId: string,
    action: 'accept' | 'decline' | 'cancel'
  ): Promise<void> {
    clearInlineError('#contactsErr');
    const label = action === 'accept' ? 'Accepting…' : action === 'decline' ? 'Declining…' : 'Cancelling…';
    const incomingMatch = state.incomingRequests.find((r) => r.request_id === requestId);

    await withButtonBusy(btn, label, async () => {
      try {
        if (action === 'cancel') {
          await apiRequest(`/contacts/requests/${encodeURIComponent(requestId)}`, {
            method: 'DELETE',
          });
        } else {
          await apiRequest(`/contacts/requests/${encodeURIComponent(requestId)}/${action}`, {
            method: 'POST',
            body: {},
          });
          if (action === 'accept' && incomingMatch) {
            showSuccessToast(`You and ${incomingMatch.display_name} can now exchange encrypted messages.`);
          }
        }
        clearInlineError('#contactReqFeedback');
        await fetchContactsData(true);
      } catch (err) {
        renderInlineError('#contactsErr', err);
      }
    });
  }

  async function handleRemoveContact(btn: HTMLButtonElement, contactUserId: string): Promise<void> {
    clearInlineError('#contactsErr');
    await withButtonBusy(btn, 'Removing…', async () => {
      try {
        await apiRequest(`/contacts/${encodeURIComponent(contactUserId)}`, {
          method: 'DELETE',
        });
        showSuccessToast('Contact removed.');
        await fetchContactsData(true);
      } catch (err) {
        renderInlineError('#contactsErr', err);
      }
    });
  }

  async function fetchContactsData(silentPoll = false): Promise<void> {
    if (!state.authenticated || !state.mfaVerified) {
      renderContactsDom();
      return;
    }
    if (!silentPoll) clearInlineError('#contactsErr');
    try {
      const [accepted, incoming, outgoing] = await Promise.all([
        apiRequest<AcceptedContactItem[]>('/contacts'),
        apiRequest<PendingContactRequestItem[]>('/contacts/requests?box=incoming'),
        apiRequest<PendingContactRequestItem[]>('/contacts/requests?box=outgoing'),
      ]);

      const nextContacts = Array.isArray(accepted) ? accepted : [];
      const nextIncoming = Array.isArray(incoming) ? incoming : [];
      const nextOutgoing = Array.isArray(outgoing) ? outgoing : [];

      // Detect newly accepted outgoing request -> show "X accepted your request — you can now exchange encrypted messages."
      if (hasHydratedContactsOnce) {
        for (const c of nextContacts) {
          const pendingName = knownOutgoingByUserId.get(c.user_id);
          if (pendingName) {
            showSuccessToast(`${c.display_name || pendingName} accepted your request — you can now exchange encrypted messages.`);
            knownOutgoingByUserId.delete(c.user_id);
          }
        }
      }

      knownOutgoingByUserId.clear();
      for (const o of nextOutgoing) {
        knownOutgoingByUserId.set(o.user_id, o.display_name);
      }
      hasHydratedContactsOnce = true;

      state.contacts = nextContacts;
      state.incomingRequests = nextIncoming;
      state.outgoingRequests = nextOutgoing;
      const ownOwnerKey = state.userId || state.email;
      void syncOwnProfilePhotoToAllContacts(false);
      for (const c of nextContacts) {
        recordFriendSinceIfMissing(
          ownOwnerKey,
          c.user_id,
          c.accepted_at || c.created_at || c.created_ts || c.connected_at || c.since
        );
      }
      renderContactsDom();
      populateComposeContactSelect();
    } catch (err) {
      if (!silentPoll) renderInlineError('#contactsErr', err);
    }
  }

  function populateComposeContactSelect(): void {
    const sel = G<HTMLSelectElement>('#recipientSelect');
    if (sel) {
      const prevVal = state.composeRecipientUserIdPrefill || sel.value;
      const opts = [
        `<option value="">${
          state.contacts.length === 0 ? 'No accepted contacts yet' : 'Select an accepted contact…'
        }</option>`,
        ...state.contacts.map(
          (c) =>
            `<option value="${esc(c.user_id)}">${esc(c.display_name)}${c.username ? ` (@${esc(c.username)})` : ''}${c.has_keys ? '' : ' — Setup pending'}</option>`
        ),
      ];
      sel.innerHTML = opts.join('');
      if (prevVal && state.contacts.some((c) => c.user_id === prevVal)) {
        sel.value = prevVal;
      }
    }

    const inspSel = G<HTMLSelectElement>('#inspectorPeerSelect');
    if (inspSel) {
      const prev = inspSel.value;
      inspSel.innerHTML = [
        `<option value="">${
          state.contacts.length === 0 ? 'No accepted contacts yet' : 'Select an accepted contact…'
        }</option>`,
        ...state.contacts.map(
          (c) =>
            `<option value="${esc(c.user_id)}">${esc(c.display_name)}${c.username ? ` (@${esc(c.username)})` : ''}${c.has_keys ? '' : ' — Setup pending'}</option>`
        ),
      ].join('');
      if (prev && state.contacts.some((c) => c.user_id === prev)) {
        inspSel.value = prev;
      }
    }
  }

  function renderContactsDom(): void {
    const countLabel = `(${state.contacts.length})`;
    const dashTotal = G('#dashContactsTotal');
    if (dashTotal) dashTotal.textContent = countLabel;
    const dirTotal = G('#myContactsTotalCount');
    if (dirTotal) dirTotal.textContent = countLabel;

    // Own card in Contacts header shows ONLY Name, @username, and Profile Photo (NO email)
    const ownHeaderCard = G('#ownContactHeaderCard');
    if (ownHeaderCard) {
      if (state.authenticated) {
        const ownerId = state.userId || state.email;
        const ownPhoto = loadProfilePhoto(ownerId);
        const myInit = initialsFromIdentity(state.displayName, state.username);
        const handleEditorHtml = state.editingUsername
          ? `<div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap">
              <input type="text" id="ownUsernameInput" value="${esc(state.username)}" placeholder="your_handle" maxlength="24" style="max-width:210px;padding:7px 11px;font-size:13.5px">
              <button type="button" class="btn btn-primary btn-sm" data-save-username>Save</button>
              <button type="button" class="btn btn-ghost btn-sm" data-toggle-edit-username>Cancel</button>
            </div>`
          : '';
        ownHeaderCard.innerHTML = `<div class="member" style="border-bottom:none;padding:4px 0;flex-wrap:wrap;gap:10px">
          <button type="button" class="wa-photo-avatar-btn" data-pick-profile-photo title="Add or update profile photo" aria-label="Add or update profile photo">
            <div class="avatar you-badge${ownPhoto ? ' has-photo' : ''}">${renderAvatarInnerHtml(ownPhoto, myInit)}</div>
            <span class="wa-photo-cam">${ico('camera')}</span>
          </button>
          <div class="mi">
            <div class="nm">${esc(state.displayName || 'CY-CHATS User')} <span class="tag">You</span></div>
            <div class="mono tiny muted" style="margin-top:2px">${state.username ? `@${esc(state.username)}` : 'Set your @username'}</div>
            ${handleEditorHtml}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${!state.editingUsername ? `<button type="button" class="btn btn-ghost btn-sm" data-toggle-edit-username>Edit @</button>` : ''}
          </div>
        </div>`;
      } else {
        ownHeaderCard.innerHTML = `<div class="tiny muted" style="padding:4px 0">Sign in to view your @username and contacts.</div>`;
      }
    }

    const tabContactsCount = G('#tabContactsCount');
    if (tabContactsCount) {
      tabContactsCount.textContent = state.contacts.length > 0 ? `(${state.contacts.length})` : '';
    }
    const totalPending = state.incomingRequests.length + state.outgoingRequests.length;
    const tabRequestsCount = G('#tabRequestsCount');
    if (tabRequestsCount) {
      tabRequestsCount.textContent = totalPending > 0 ? `(${totalPending})` : '';
    }

    // Dashboard compact contacts panel
    const compactEl = G('#dashContactsCompact');
    if (compactEl) {
      if (!state.authenticated) {
        compactEl.innerHTML = `<div class="tiny muted" style="padding:14px 4px">Sign in to view your contacts.</div>`;
      } else if (state.contacts.length === 0 && state.incomingRequests.length === 0) {
        compactEl.innerHTML = `<div class="tiny muted" style="padding:14px 4px">No contacts yet. Someone has to send the first request.</div>`;
      } else {
        const pendingNotice =
          state.incomingRequests.length > 0
            ? `<div class="alert info" style="margin:8px 0">${ico('info')}<span>You have <strong>${state.incomingRequests.length}</strong> incoming contact request${state.incomingRequests.length === 1 ? '' : 's'}. <button type="button" class="link-btn" data-go="13">Review requests</button></span></div>`
            : '';
        compactEl.innerHTML =
          pendingNotice +
          (state.contacts.length > 0
            ? state.contacts.slice(0, 4).map((c) => renderAcceptedContactRowHtml(c, false)).join('')
            : '');
      }
    }

    // Tab 1: Accepted Contacts
    const dirList = G('#contactsList');
    if (dirList) {
      if (!state.authenticated || state.contacts.length === 0) {
        dirList.innerHTML = `<div class="muted" style="padding:20px 4px;font-size:14px">No contacts yet. Someone has to send the first request.</div>`;
      } else {
        dirList.innerHTML = state.contacts.map((c) => renderAcceptedContactRowHtml(c, true)).join('');
      }
    }

    // Tab 2: Requests (Incoming + Outgoing, display name & time ONLY — NO emails)
    const reqEmptyNotice = G('#requestsEmptyNotice');
    const reqGroupsGrid = G('#requestsGroupsGrid');
    if (reqEmptyNotice && reqGroupsGrid) {
      if (totalPending === 0) {
        reqEmptyNotice.innerHTML = `<div class="card" style="padding:24px;margin-bottom:18px"><div class="muted" style="font-size:14px">No pending requests.</div></div>`;
      } else {
        reqEmptyNotice.innerHTML = '';
      }
    }

    const inCount = G('#incomingReqCount');
    if (inCount) inCount.textContent = `(${state.incomingRequests.length})`;
    const inList = G('#incomingReqList');
    if (inList) {
      if (state.incomingRequests.length === 0) {
        inList.innerHTML = `<div class="tiny muted">No pending requests.</div>`;
      } else {
        inList.innerHTML = state.incomingRequests
          .map(
            (r) => `<div class="member">
              <div class="avatar">${esc(initialsFromIdentity(r.display_name, null))}</div>
              <div class="mi">
                <div class="nm">${esc(r.display_name)} ${r.username ? `<span class="mono tiny muted">@${esc(r.username)}</span>` : ''}</div>
                <div class="em">${esc(formatShortTimestamp(r.created_ts))}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-primary btn-sm" data-accept-req="${esc(r.request_id)}">Accept</button>
                <button type="button" class="btn btn-ghost btn-sm" data-decline-req="${esc(r.request_id)}">Decline</button>
              </div>
            </div>`
          )
          .join('');
      }
    }

    const outCount = G('#outgoingReqCount');
    if (outCount) outCount.textContent = `(${state.outgoingRequests.length})`;
    const outList = G('#outgoingReqList');
    if (outList) {
      if (state.outgoingRequests.length === 0) {
        outList.innerHTML = `<div class="tiny muted">No pending requests.</div>`;
      } else {
        outList.innerHTML = state.outgoingRequests
          .map(
            (r) => `<div class="member">
              <div class="avatar">${esc(initialsFromIdentity(r.display_name, null))}</div>
              <div class="mi">
                <div class="nm">${esc(r.display_name)} ${r.username ? `<span class="mono tiny muted">@${esc(r.username)}</span>` : ''} <span class="tag">Pending</span></div>
                <div class="em">${esc(formatShortTimestamp(r.created_ts))}</div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-cancel-req="${esc(r.request_id)}">Cancel</button>
            </div>`
          )
          .join('');
      }
    }
  }

  /* ============== Compose, Contact Key Pinning & Key-Change Blocking Modal ============== */
  let lookupSeq = 0;

  function renderPinnedSidebar(): void {
    const container = G('#pinnedContactsList');
    if (!container) return;
    const ownerKey = state.userId || state.email;
    if (!state.authenticated || !ownerKey) {
      container.innerHTML = `<div class="tiny muted">Sign in to manage pinned contact keys on this device.</div>`;
      return;
    }
    const pins = listPinnedContacts(ownerKey);
    if (pins.length === 0) {
      container.innerHTML = `<div class="tiny muted" style="padding:10px 0">No verified keys pinned on this browser yet. Select an accepted contact and mark their safety number as verified.</div>`;
      return;
    }
    container.innerHTML = pins
      .map(
        (p) => `<div style="padding:9px 0;border-bottom:1px solid var(--hairline)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <strong style="font-size:13px;word-break:break-all">${esc(p.displayName)}</strong>
            <button class="link-btn" data-select-pinned-id="${esc(p.userId)}" style="font-size:12px">Select</button>
          </div>
          <div class="mono tiny muted" style="margin-top:3px;word-break:break-all">${esc(p.fingerprint)}</div>
          <div class="tiny muted">Pinned ${esc(formatShortDate(p.verifiedAt))}</div>
        </div>`
      )
      .join('');
  }

  function renderComposeKeyStatusUI(): void {
    const statusEl = G('#keyStatus');
    const sendBtn = G<HTMLButtonElement>('#sendBtn');
    if (!statusEl || !sendBtn) return;

    const rec = state.activeRecipient;
    if (!rec) {
      if (state.authenticated && state.contacts.length === 0) {
        statusEl.innerHTML = `<div class="keyrow first"><div class="krtop">${ico('info')}No contacts yet</div><div style="margin-top:5px">Add and accept a contact first in <button type="button" class="link-btn" data-go="13">My contacts</button> before sending an encrypted message.</div></div>`;
        sendBtn.disabled = true;
        sendBtn.innerHTML = `${ico('lock')}Select an accepted contact`;
        return;
      }
      statusEl.innerHTML = '';
      sendBtn.disabled = state.keyState !== 'unlocked';
      sendBtn.innerHTML =
        state.keyState !== 'unlocked'
          ? `${ico('lock')}Unlock your key on Dashboard before sending`
          : `${ico('lock')}Send encrypted message`;
      return;
    }

    if (!rec.hasKey || !rec.publicJwk || !rec.fingerprint || !rec.pin) {
      statusEl.innerHTML = `<div class="keyrow first"><div class="krtop">${ico('clockm')}Setup pending</div><div style="margin-top:5px">${esc(rec.displayName)} has not uploaded an encryption public key yet.</div></div>`;
      sendBtn.disabled = true;
      sendBtn.innerHTML = `${ico('lock')}Recipient setup pending`;
      return;
    }

    const pin = rec.pin;
    if (pin.status === 'pinned') {
      statusEl.innerHTML = `<div class="keyrow pinned wa-key-compact">
        <div class="krtop">${ico('shieldCheck')}Key verified</div>
        <button type="button" class="btn btn-ghost btn-sm" data-verify-contact="${esc(rec.userId)}" data-verify-name="${esc(rec.displayName)}">Verify fingerprint</button>
      </div>`;
      sendBtn.disabled = state.keyState !== 'unlocked';
      sendBtn.innerHTML =
        state.keyState !== 'unlocked'
          ? `${ico('lock')}Unlock your key before sending`
          : `${ico('lock')}Send encrypted message`;
      return;
    }

    if (pin.status === 'first') {
      statusEl.innerHTML = `<div class="keyrow first wa-key-compact">
        <div class="krtop">${ico('warn')}Key not verified yet</div>
        <button type="button" class="btn btn-primary btn-sm" data-verify-contact="${esc(rec.userId)}" data-verify-name="${esc(rec.displayName)}">Verify fingerprint</button>
      </div>`;
      sendBtn.disabled = state.keyState !== 'unlocked';
      sendBtn.innerHTML =
        state.keyState !== 'unlocked'
          ? `${ico('lock')}Unlock your key before sending`
          : `${ico('lock')}Send encrypted message`;
      return;
    }

    statusEl.innerHTML = `<div class="keyrow changed">
      <div class="krtop">${ico('warn')}This person's encryption key changed</div>
      <div style="margin-top:6px">Sending is blocked until you confirm the new key. This can happen after a passphrase reset — or indicate interception.</div>
      <div style="margin-top:10px"><button class="btn btn-danger btn-sm" id="openKeyChange2">Review key change</button></div>
    </div>`;
    sendBtn.disabled = true;
    sendBtn.innerHTML = `${ico('lock')}Sending blocked — resolve key change`;

    G('#openKeyChange2')?.addEventListener('click', () => {
      openBlockingKeyChangeModal(rec);
    });
  }

  function openBlockingKeyChangeModal(rec: ActiveRecipientLookup): void {
    if (!rec.pin || rec.pin.status !== 'changed') return;
    const ownerKey = state.userId || state.email;
    openModal(renderKeyChangeModalHtml(rec.displayName, rec.pin.oldFingerprint, rec.pin.newFingerprint));

    G('#kcShow')?.addEventListener('click', () => {
      const b = G('#kcSafety');
      if (!b || !rec.safetyNumber) return;
      b.innerHTML = b.innerHTML ? '' : `<div class="safety" style="margin-top:12px">${esc(rec.safetyNumber)}</div>`;
    });

    G('#kcConfirm')?.addEventListener('click', () => {
      if (!rec.fingerprint || !ownerKey) return;
      const saved = saveContactPin(ownerKey, rec.userId, rec.displayName, rec.fingerprint);
      rec.pin = {
        status: 'pinned',
        currentFingerprint: saved.fingerprint,
        verifiedAt: saved.verifiedAt,
      };
      closeModal();
      renderComposeKeyStatusUI();
      renderPinnedSidebar();
      showSuccessToast('New key confirmed and pinned.');
    });
  }

  async function lookupRecipientKeyByUserId(rawUserId: string): Promise<void> {
    const targetUserId = rawUserId.trim();
    const statusEl = G('#keyStatus');
    clearInlineError('#composeErr');

    if (!targetUserId) {
      state.activeRecipient = null;
      renderComposeKeyStatusUI();
      return;
    }

    if (!state.authenticated || !state.publicJwk || !state.userId) {
      if (statusEl) {
        statusEl.innerHTML = `<div class="keyrow first"><div class="krtop">${ico('info')}Sign in required</div><div style="margin-top:4px">Sign in and generate your own keypair to verify contacts and send encrypted messages.</div></div>`;
      }
      return;
    }

    const seq = ++lookupSeq;
    if (statusEl) {
      statusEl.innerHTML = `<div class="tiny muted" style="margin-top:8px">Fetching contact's public key…</div>`;
    }

    try {
      const data = await apiRequest<{
        user_id: string;
        display_name: string;
        has_key: boolean;
        public_jwk: CanonicalRsaPublicJwk | null;
      }>(`/auth/keys?user_id=${encodeURIComponent(targetUserId)}`);
      if (seq !== lookupSeq) return;

      if (!data.has_key || !data.public_jwk) {
        state.activeRecipient = {
          userId: data.user_id,
          displayName: data.display_name || 'Contact',
          hasKey: false,
          publicJwk: null,
          fingerprint: null,
          safetyNumber: null,
          pin: null,
        };
        renderComposeKeyStatusUI();
        return;
      }

      const [remoteFp, safetyNum] = await Promise.all([
        computeFingerprint(data.public_jwk),
        computeSafetyNumber(state.userId, state.publicJwk, data.user_id, data.public_jwk),
      ]);
      if (seq !== lookupSeq) return;

      const ownerKey = state.userId || state.email;
      const pinEval = evaluateContactPin(ownerKey, data.user_id, remoteFp);
      const active: ActiveRecipientLookup = {
        userId: data.user_id,
        displayName: data.display_name || 'Contact',
        hasKey: true,
        publicJwk: data.public_jwk,
        fingerprint: remoteFp,
        safetyNumber: safetyNum,
        pin: pinEval,
      };
      state.activeRecipient = active;
      renderComposeKeyStatusUI();

      if (pinEval.status === 'changed') {
        openBlockingKeyChangeModal(active);
      }
    } catch (err) {
      if (seq !== lookupSeq) return;
      state.activeRecipient = null;
      if (statusEl) {
        const msg = err instanceof Error ? err.message : 'Unable to look up contact key.';
        statusEl.innerHTML = `<div class="keyrow changed"><div class="krtop">${ico('warn')}${esc(msg)}</div></div>`;
      }
      const sendBtn = G<HTMLButtonElement>('#sendBtn');
      if (sendBtn) sendBtn.disabled = true;
    }
  }

  function renderComposerEmojiPicker(): void {
    const host = G('#emojiPickerHost');
    const toggleBtn = G<HTMLButtonElement>('#btnToggleEmojiPicker');
    if (!host) return;
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', emojiPickerOpen ? 'true' : 'false');
    if (!emojiPickerOpen) {
      host.innerHTML = '';
      return;
    }

    const matches = filterEmojis(emojiPickerQuery, emojiPickerCategory);
    host.innerHTML = `<div class="emoji-popover" role="region" aria-label="Emoji picker">
      <div class="emoji-cats" role="tablist">
        ${EMOJI_CATEGORIES.map(
          (cat) =>
            `<button type="button" class="emoji-cat-btn${emojiPickerCategory === cat.id ? ' active' : ''}" data-emoji-cat="${cat.id}" role="tab" aria-selected="${emojiPickerCategory === cat.id ? 'true' : 'false'}"><span>${cat.icon}</span><span>${esc(cat.label)}</span></button>`
        ).join('')}
      </div>
      <input type="text" id="emojiSearchInput" value="${esc(emojiPickerQuery)}" placeholder="Search emojis (e.g. smile, lock, family, rainbow)…" autocomplete="off" style="padding:8px 11px;font-size:13.5px">
      <div class="emoji-grid" id="emojiGridCells">
        ${
          matches.length > 0
            ? matches
                .map(
                  (it) =>
                    `<button type="button" class="emoji-cell" data-insert-emoji="${esc(it.e)}" title="${esc(it.n)}">${it.e}</button>`
                )
                .join('')
            : `<div class="tiny muted" style="grid-column:1/-1;padding:10px 4px">No matching emojis.</div>`
        }
      </div>
    </div>`;

    const searchInp = G<HTMLInputElement>('#emojiSearchInput');
    if (searchInp) {
      searchInp.oninput = () => {
        emojiPickerQuery = searchInp.value;
        const grid = G('#emojiGridCells');
        if (!grid) return;
        const filtered = filterEmojis(emojiPickerQuery, emojiPickerCategory);
        grid.innerHTML =
          filtered.length > 0
            ? filtered
                .map(
                  (it) =>
                    `<button type="button" class="emoji-cell" data-insert-emoji="${esc(it.e)}" title="${esc(it.n)}">${it.e}</button>`
                )
                .join('')
            : `<div class="tiny muted" style="grid-column:1/-1;padding:10px 4px">No matching emojis.</div>`;
      };
    }

    host.querySelectorAll<HTMLButtonElement>('[data-emoji-cat]').forEach((btn) => {
      btn.onclick = () => {
        emojiPickerCategory = (btn.dataset.emojiCat as EmojiCategoryId) || 'all';
        renderComposerEmojiPicker();
      };
    });

    host.onclick = (ev) => {
      const cell = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-insert-emoji]');
      if (!cell || !cell.dataset.insertEmoji) return;
      const ta = G<HTMLTextAreaElement>('#composeBody');
      const cnt = G('#composeCount');
      if (!ta) return;
      const em = cell.dataset.insertEmoji;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      const candidate = ta.value.slice(0, start) + em + ta.value.slice(end);
      const bounded = truncateToUtf8Bytes(candidate, 2000);
      ta.value = bounded;
      const cursor = Math.min(bounded.length, start + em.length);
      ta.focus();
      ta.setSelectionRange(cursor, cursor);
      if (cnt) cnt.textContent = String(utf8ByteLength(ta.value));
    };
  }

  function renderPendingMediaPreview(): void {
    const box = G('#attachedMediaPreview');
    if (!box) return;
    if (!pendingMediaFile) {
      box.innerHTML = '';
      return;
    }
    const kb = Math.max(1, Math.round(pendingMediaFile.size / 1024));
    box.innerHTML = `<div class="media-preview-chip">
      ${ico('lock')}
      <span>${esc(pendingMediaFile.name)} (${kb} KB · encrypted before upload)</span>
      <button type="button" class="notify-close" id="btnClearMedia" aria-label="Remove attachment">${ico('x')}</button>
    </div>`;
    G('#btnClearMedia')?.addEventListener('click', () => {
      pendingMediaFile = null;
      const inp = G<HTMLInputElement>('#mediaFileInput');
      if (inp) inp.value = '';
      renderPendingMediaPreview();
    });
  }

  async function executeEncryptedSend(): Promise<void> {
    const sendBtn = G<HTMLButtonElement>('#sendBtn');
    const ta = G<HTMLTextAreaElement>('#composeBody');
    const cnt = G('#composeCount');
    clearInlineError('#composeErr');

    if (state.keyState !== 'unlocked' || !state.privateKeyInMemory || !state.publicJwk) {
      renderInlineError('#composeErr', new Error('Unlock your private key on the Dashboard before sending messages.'));
      return;
    }

    const rec = state.activeRecipient;
    if (!rec || !rec.hasKey || !rec.publicJwk || !rec.pin) {
      renderInlineError('#composeErr', new Error('Select an accepted contact with an active encryption key.'));
      return;
    }
    if (rec.pin.status === 'changed') {
      openBlockingKeyChangeModal(rec);
      return;
    }

    const bodyText = ta?.value || '';
    const textBytes = utf8ByteLength(bodyText);
    if (!bodyText.trim() && !pendingMediaFile) {
      renderInlineError('#composeErr', new Error('Write a message or attach an image/video before sending.'));
      ta?.focus();
      return;
    }
    if (textBytes > 2000) {
      renderInlineError('#composeErr', new Error('Message exceeds the 2,000-byte UTF-8 limit.'));
      return;
    }

    const ownerKey = state.userId || state.email;
    if (rec.pin.status === 'first' && rec.safetyNumber && rec.fingerprint) {
      openModal(renderFirstContactModalHtml(rec.displayName, rec.safetyNumber));
      G('#fcVerify')?.addEventListener('click', () => {
        if (!rec.fingerprint || !ownerKey) return;
        const saved = saveContactPin(ownerKey, rec.userId, rec.displayName, rec.fingerprint);
        rec.pin = {
          status: 'pinned',
          currentFingerprint: saved.fingerprint,
          verifiedAt: saved.verifiedAt,
        };
        closeModal();
        renderComposeKeyStatusUI();
        renderPinnedSidebar();
        void executeEncryptedSend();
      });
      return;
    }

    await withButtonBusy(sendBtn, pendingMediaFile ? 'Encrypting attachment & sending…' : 'Encrypting & sending…', async () => {
      try {
        let payloadPlaintext = bodyText;
        let maxEnvBytes = 2000;
        let uploadedMediaBlobId: string | undefined;

        if (pendingMediaFile) {
          const encryptedMedia = await encryptBinaryMediaFile(pendingMediaFile);
          const upRes = await apiRequest<{ blob_id: string }>('/media', {
            method: 'POST',
            body: {
              to_user_id: rec.userId,
              ciphertext_b64: encryptedMedia.ciphertextB64,
            },
          });
          uploadedMediaBlobId = upRes.blob_id;
          const meta: EncryptedAttachmentMeta = {
            blob_id: upRes.blob_id,
            mime: pendingMediaFile.type,
            name: pendingMediaFile.name,
            size: pendingMediaFile.size,
            file_key: encryptedMedia.fileKeyB64,
            file_iv: encryptedMedia.fileIvB64,
          };
          payloadPlaintext = JSON.stringify({
            type: 'media',
            text: bodyText,
            media: meta,
          });
          maxEnvBytes = 3800;
        }

        const envelope = await encryptMessageEnvelope(
          payloadPlaintext,
          rec.userId,
          rec.publicJwk!,
          state.publicJwk!,
          {
            maxEnvelopeBytes: maxEnvBytes,
            reportedTextBytes: Math.max(1, textBytes),
            mediaBlobId: uploadedMediaBlobId,
          }
        );
        await apiRequest('/messages', {
          method: 'POST',
          body: envelope,
        });
        if (ta) ta.value = '';
        if (cnt) cnt.textContent = '0';
        pendingMediaFile = null;
        emojiPickerOpen = false;
        renderComposerEmojiPicker();
        renderPendingMediaPreview();
        const fileInp = G<HTMLInputElement>('#mediaFileInput');
        if (fileInp) fileInp.value = '';
        showSuccessToast('End-to-end encrypted message sent.');
        await fetchMessages(true);
      } catch (err) {
        renderInlineError('#composeErr', err);
      }
    });
  }

  /* ============== Re-Auth Keypair Replacement Modal ============== */
  function launchReauthReplaceModal(): void {
    openModal(renderReauthModalHtml());
    const btn = G<HTMLButtonElement>('#raGo');
    btn?.addEventListener('click', async () => {
      clearInlineError('#raErr');
      const pp1 = G<HTMLInputElement>('#raPp')?.value || '';
      const pp2 = G<HTMLInputElement>('#raPp2')?.value || '';
      const code = (G<HTMLInputElement>('#raCode')?.value || '').replace(/\s+/g, '');

      if (!isStrongPassphrase(pp1)) {
        renderInlineError(
          '#raErr',
          new Error('Passphrase must be at least 12 characters and include upper/lowercase letters, a number, and a symbol.')
        );
        return;
      }
      if (pp1 !== pp2) {
        renderInlineError('#raErr', new Error('Passphrases do not match.'));
        return;
      }
      if (!/^\d{6}$/.test(code)) {
        renderInlineError('#raErr', new Error('Enter the current 6-digit code from your authenticator app.'));
        return;
      }

      await withButtonBusy(btn, 'Replacing keypair…', async () => {
        try {
          const generated = await generateAndWrapIdentityKeys(pp1);
          await apiRequest('/auth/keys', {
            method: 'POST',
            body: {
              public_jwk: generated.publicJwk,
              wrapped_private_key: generated.wrappedPrivateKey,
              totp_code: code,
            },
          });

          state.hasKeys = true;
          state.publicJwk = generated.publicJwk;
          state.wrappedPrivateKey = generated.wrappedPrivateKey;
          state.ownFingerprint = generated.fingerprint;
          const ownerKey = state.userId || state.email;
          if (ownerKey) cacheWrappedBundleLocally(ownerKey, generated.wrappedPrivateKey);
          setDeviceKeyState('unlocked', generated.privateKey);

          closeModal();
          showSuccessToast('New keypair created. Ask contacts to verify your updated safety number.');
          goToScreenNumber(8, true);
        } catch (err) {
          renderInlineError('#raErr', err);
        }
      });
    });
  }

  /* ============== Security Inspector Live View & Real Web Crypto AEAD Tamper Lab ============== */
  let tamperFixture: LiveTamperFixture | null = null;

  async function renderSecurityInspector(): Promise<void> {
    syncAllBoundUi();
    if (state.authenticated && state.mfaVerified && state.contacts.length === 0) {
      await fetchContactsData(true);
    }
    populateComposeContactSelect();

    const vaultEl = G('#inspectorVault');
    if (vaultEl) {
      if (state.publicJwk && state.wrappedPrivateKey) {
        const pubPreview = {
          kty: state.publicJwk.kty,
          alg: state.publicJwk.alg,
          e: state.publicJwk.e,
          n: `${state.publicJwk.n.slice(0, 28)}…${state.publicJwk.n.slice(-14)}`,
        };
        const privPreview = {
          iv: state.wrappedPrivateKey.iv,
          salt: state.wrappedPrivateKey.salt,
          iter: state.wrappedPrivateKey.iter,
          ct: `${state.wrappedPrivateKey.ct.slice(0, 32)}… (${state.wrappedPrivateKey.ct.length} b64 chars)`,
        };
        vaultEl.innerHTML = `<span class="k">public_key (JWK)</span><br>${esc(JSON.stringify(pubPreview))}<br><br><span class="k">private_key (encrypted bundle)</span><br>${esc(JSON.stringify(privPreview))}<br><br><span class="note">// wrapped locally with your passphrase via PBKDF2-SHA256 (${state.wrappedPrivateKey.iter} iterations).<br>// unwrapped CryptoKey lives only in browser memory (${state.keyState}).</span>`;
      } else {
        vaultEl.innerHTML = `<span class="note">// Not signed in or keys not yet generated in this session.<br>// When you create your RSA-OAEP-2048 keypair in Step 03, your real JWK and PBKDF2-wrapped bundle appear here.</span>`;
      }
    }

    const storedCipherEl = G('#inspectorStoredCipher');
    const decViewEl = G('#inspectorDecryptedView');
    const latestMsg = state.inbox[0] || state.sent[0] || null;
    if (storedCipherEl && decViewEl) {
      if (!latestMsg) {
        storedCipherEl.innerHTML = `<span class="note">// No encrypted messages stored in your mailbox yet.<br>// Send a message to inspect the exact server-stored ciphertext envelope here.</span>`;
        decViewEl.innerHTML = `<span class="muted tiny">A fresh start — send or receive a message to compare ciphertext vs local decryption.</span>`;
      } else {
        const isSent = latestMsg.sender_id === state.userId;
        storedCipherEl.innerHTML = `{<br>&nbsp;"to_user_id":"${esc(latestMsg.recipient_id)}",<br>&nbsp;"iv":"<span class="vault-val">${esc(latestMsg.iv)}</span>",<br>&nbsp;"wrapped_key":"<span class="vault-val">${esc(latestMsg.wrapped_key.slice(0, 28))}…</span>",<br>&nbsp;"ciphertext":"<span class="vault-val">${esc(latestMsg.ciphertext.slice(0, 34))}…</span>",<br>&nbsp;"tag":"<span class="vault-val">${esc(latestMsg.tag || '')}</span>"<br>}`;
        if (state.keyState === 'unlocked' && state.privateKeyInMemory) {
          try {
            const plain = await decryptMessageEnvelope(latestMsg, state.privateKeyInMemory, isSent);
            decViewEl.textContent = plain;
          } catch {
            decViewEl.innerHTML = `<em class="muted">Encrypted to a key this device no longer holds</em>`;
          }
        } else {
          decViewEl.innerHTML = `<em class="muted">Private key is locked on this device — unlock on Dashboard to view decrypted plaintext.</em>`;
        }
      }
    }

    const peerBtn = G<HTMLButtonElement>('#btnInspectorSafety');
    const peerSel = G<HTMLSelectElement>('#inspectorPeerSelect');
    const peerOut = G('#inspectorSafetyOutput');
    if (peerBtn && peerSel && peerOut) {
      peerBtn.onclick = async () => {
        const peerId = peerSel.value.trim();
        if (!state.authenticated || !state.publicJwk || !state.userId) {
          peerOut.innerHTML = `<div class="alert caution">${ico('info')}<span>Sign in and create your keypair first to compute a bilateral safety number.</span></div>`;
          return;
        }
        if (!peerId) {
          peerOut.innerHTML = `<div class="alert danger">${ico('warn')}<span>Select one of your accepted contacts first.</span></div>`;
          return;
        }
        await withButtonBusy(peerBtn, 'Computing…', async () => {
          try {
            const data = await apiRequest<{
              user_id: string;
              display_name: string;
              has_key: boolean;
              public_jwk: CanonicalRsaPublicJwk | null;
            }>(`/auth/keys?user_id=${encodeURIComponent(peerId)}`);
            if (!data.has_key || !data.public_jwk) {
              peerOut.innerHTML = `<div class="alert caution">${ico('clockm')}<span>${esc(data.display_name || 'Contact')} has not uploaded an encryption key yet (Setup pending).</span></div>`;
              return;
            }
            const sn = await computeSafetyNumber(state.userId, state.publicJwk!, data.user_id, data.public_jwk);
            peerOut.innerHTML = `<div class="safety">${esc(sn)}</div>`;
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Lookup failed.';
            peerOut.innerHTML = `<div class="alert danger">${ico('warn')}<span>${esc(msg)}</span></div>`;
          }
        });
      };
    }

    if (!tamperFixture) {
      tamperFixture = await createLiveTamperFixture();
    }
    const tamperBox = G<HTMLTextAreaElement>('#tamperBox');
    const tamperRes = G('#tamperResult');
    const tamperReset = G<HTMLButtonElement>('#tamperReset');
    if (tamperBox && tamperRes && tamperReset && tamperFixture) {
      if (!tamperBox.value) {
        tamperBox.value = tamperFixture.originalBase64;
      }
      const runCheck = async () => {
        if (!tamperFixture) return;
        const res = await verifyLiveTamperCiphertext(tamperFixture, tamperBox.value);
        if (res.valid) {
          tamperRes.innerHTML = `<span class="chip success">${ico('check')}Integrity verified (Web Crypto AES-GCM)</span>`;
        } else {
          tamperRes.innerHTML = `<span class="chip danger">${ico('warn')}Integrity tag mismatch — decryption refused</span>`;
        }
      };
      tamperBox.oninput = () => void runCheck();
      tamperReset.onclick = () => {
        if (!tamperFixture) return;
        tamperBox.value = tamperFixture.originalBase64;
        void runCheck();
      };
      await runCheck();
    }
  }

  /* ============== Per-Screen Entry Wiring ============== */
  async function onEnterScreen(num: number): Promise<void> {
    applyTheme(state.theme, false);

    if (num === 1) {
      const btnEmail = G<HTMLButtonElement>('#btnLandingEmail');
      if (btnEmail) {
        btnEmail.onclick = () => {
          if (state.authenticated) {
            goToScreenNumber(resolveRequiredScreenForSession(), true);
          } else {
            state.focusEmailOnSignIn = true;
            goToScreenNumber(2, true);
          }
        };
      }
    }

    if (num === 2) {
      setAuthMode(state.authMode);
      const emailForm = G<HTMLFormElement>('#emailAuthForm');
      if (emailForm) {
        emailForm.onsubmit = (ev) => void handleEmailAuthSubmit(ev);
      }
      if (state.focusEmailOnSignIn) {
        state.focusEmailOnSignIn = false;
        G<HTMLInputElement>('#authEmail')?.focus();
      }
    }

    if (num === 3) {
      const btn = G<HTMLButtonElement>('#btnConfirmEnroll');
      if (btn) btn.onclick = () => void handleConfirmEnrollment();
      const input = G<HTMLInputElement>('#enrollCode');
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === 'Enter') void handleConfirmEnrollment();
        };
      }
      await loadTotpEnrollment();
    }

    if (num === 4) {
      const btn = G<HTMLButtonElement>('#btnVerifyMfa');
      if (btn) btn.onclick = () => void handleVerifyTotpMfa();
      const input = G<HTMLInputElement>('#mfaCode');
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === 'Enter') void handleVerifyTotpMfa();
        };
        input.focus();
      }
    }

    if (num === 5) {
      const btn = G<HTMLButtonElement>('#btnVerifyRecovery');
      if (btn) btn.onclick = () => void handleVerifyRecoveryCode();
      const input = G<HTMLInputElement>('#recInput');
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === 'Enter') void handleVerifyRecoveryCode();
        };
        input.focus();
      }
    }

    if (num === 6) {
      const grid = G('#recoveryCodes');
      const cb = G<HTMLInputElement>('#savedCheck');
      const cont = G<HTMLButtonElement>('#continueAccount');
      const copyBtn = G<HTMLButtonElement>('#copyCodes');

      if (grid) {
        if (state.issuedRecoveryCodes && state.issuedRecoveryCodes.length > 0) {
          grid.innerHTML = state.issuedRecoveryCodes.map((c) => `<div>${esc(c)}</div>`).join('');
        } else {
          grid.innerHTML = `<div style="grid-column:1/-1;font-family:var(--sans);font-size:13.5px" class="muted">Recovery codes are shown only once immediately after authenticator enrollment.</div>`;
        }
      }
      if (cb && cont) {
        cb.checked = false;
        cont.disabled = !state.issuedRecoveryCodes || state.issuedRecoveryCodes.length === 0 || !cb.checked;
        cb.onchange = () => {
          cont.disabled = !cb.checked;
        };
        cont.onclick = () => {
          state.issuedRecoveryCodes = null;
          goToScreenNumber(state.hasKeys ? 8 : 7, true);
        };
      }
      if (copyBtn) {
        copyBtn.onclick = () => {
          if (!state.issuedRecoveryCodes?.length) return;
          const txt = state.issuedRecoveryCodes.join('\n');
          navigator.clipboard?.writeText(txt).then(() => {
            showSuccessToast('Recovery codes copied to clipboard.');
          });
        };
      }
    }

    if (num === 7) {
      wireScreen7Passphrase();
    }

    if (num === 8) {
      const ti = G<HTMLButtonElement>('#tabInbox');
      const ta = G<HTMLButtonElement>('#tabArchived');
      const syncFolderTabs = (next: MailFolder) => {
        state.folder = next;
        state.editingMessageId = null;
        ti?.classList.toggle('active', next !== 'archived');
        ta?.classList.toggle('active', next === 'archived');
        void renderMailbox();
      };
      if (ti && ta) {
        ti.classList.toggle('active', state.folder !== 'archived');
        ta.classList.toggle('active', state.folder === 'archived');
        ti.onclick = () => syncFolderTabs('inbox');
        ta.onclick = () => syncFolderTabs('archived');
      }

      const alertBtn = G<HTMLButtonElement>('#btnToggleAlerts');
      if (alertBtn && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        alertBtn.style.display = 'inline-flex';
        alertBtn.onclick = async () => {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            alertBtn.style.display = 'none';
            showSuccessToast('Sender-only message alerts enabled.');
          }
        };
      } else if (alertBtn) {
        alertBtn.style.display = 'none';
      }

      const unlockBtn = G<HTMLButtonElement>('#unlockBtn');
      const unlockPp = G<HTMLInputElement>('#unlockPp');
      if (unlockBtn) unlockBtn.onclick = () => void handleUnlockPrivateKey();
      const bioUnlockBtn = G<HTMLButtonElement>('#bioUnlockBtn');
      if (bioUnlockBtn) {
        bioUnlockBtn.onclick = () => {
          if (state.userId) getCyAndroid()?.unlockWithBiometric?.(state.userId);
        };
      }
      if (unlockPp) {
        unlockPp.onkeydown = (e) => {
          if (e.key === 'Enter') void handleUnlockPrivateKey();
        };
      }

      const newGroupQuickBtn = G<HTMLButtonElement>('#btnNewGroupQuick');
      if (newGroupQuickBtn) {
        newGroupQuickBtn.onclick = () => {
          hapticFeedback('tap');
          openCreateGroupModal();
        };
      }

      const refreshBtn = G<HTMLButtonElement>('#refreshMsgs');
      if (refreshBtn) {
        refreshBtn.onclick = () => void runManualRefresh('chats');
      }

      const fabBtn = G<HTMLButtonElement>('#waFabNewChat');
      if (fabBtn) {
        fabBtn.onclick = () => {
          hapticFeedback('tap');
          openNewChatPickerModal();
        };
      }

      const backBtn = G<HTMLButtonElement>('#waThreadBack');
      if (backBtn) backBtn.onclick = () => closeChatThread();

      const peerHeaderBtn = G<HTMLButtonElement>('#waThreadPeerBtn');
      const verifyBtn = G<HTMLButtonElement>('#waThreadVerifyBtn');
      if (peerHeaderBtn) {
        peerHeaderBtn.onclick = () => {
          if (!state.selectedChatPeerId) return;
          if (isGroupChatKey(state.selectedChatPeerId)) {
            openGroupInfoModal(groupIdFromKey(state.selectedChatPeerId));
            return;
          }
          openContactAboutModal(state.selectedChatPeerId);
        };
      }
      if (verifyBtn) {
        verifyBtn.onclick = () => {
          if (!state.selectedChatPeerId) return;
          const info = resolvePeerInfo(state.selectedChatPeerId);
          void openVerifyKeyModal(state.selectedChatPeerId, info.name, info.username);
        };
      }

      const callAudioBtn = G<HTMLButtonElement>('#waThreadCallAudio');
      const callVideoBtn = G<HTMLButtonElement>('#waThreadCallVideo');
      if (callAudioBtn) {
        callAudioBtn.onclick = () => {
          if (state.selectedChatPeerId) void callController.startOutgoingCall(state.selectedChatPeerId, 'audio');
        };
      }
      if (callVideoBtn) {
        callVideoBtn.onclick = () => {
          if (state.selectedChatPeerId) void callController.startOutgoingCall(state.selectedChatPeerId, 'video');
        };
      }

      const moreBtn = G<HTMLButtonElement>('#waThreadMoreBtn');
      if (moreBtn) {
        moreBtn.onclick = () => {
          if (!state.selectedChatPeerId) return;
          if (isGroupChatKey(state.selectedChatPeerId)) {
            openGroupInfoModal(groupIdFromKey(state.selectedChatPeerId));
            return;
          }
          const info = resolvePeerInfo(state.selectedChatPeerId);
          openThreadMoreModal(state.selectedChatPeerId, info.name, info.username);
        };
      }

      const btnToggleSearch = G<HTMLButtonElement>('#btnToggleSearch');
      const searchWrap = G<HTMLElement>('#waSearchBarWrap');
      const searchInp = G<HTMLInputElement>('#waSearchInput');
      const searchClear = G<HTMLButtonElement>('#waSearchClearBtn');
      if (btnToggleSearch && searchWrap && searchInp) {
        btnToggleSearch.onclick = () => {
          const willOpen = searchWrap.hidden;
          searchWrap.hidden = !willOpen;
          if (willOpen) {
            searchInp.focus();
          } else {
            chatSearchQuery = '';
            searchInp.value = '';
            void renderMailbox(false);
          }
        };
        searchInp.oninput = () => {
          chatSearchQuery = searchInp.value;
          void renderMailbox(false);
        };
      }
      if (searchClear && searchWrap && searchInp) {
        searchClear.onclick = () => {
          chatSearchQuery = '';
          searchInp.value = '';
          searchWrap.hidden = true;
          void renderMailbox(false);
        };
      }

      const thInput = G<HTMLTextAreaElement>('#waThreadInput');
      const thSend = G<HTMLButtonElement>('#waThreadSendBtn');
      const voiceCancelBtn = G<HTMLButtonElement>('#waVoiceCancelBtn');
      const voiceSendBtn = G<HTMLButtonElement>('#waVoiceSendBtn');
      const voiceTimerEl = G<HTMLElement>('#waVoiceTimer');

      if (thInput) {
        thInput.oninput = () => {
          thInput.style.height = 'auto';
          thInput.style.height = `${Math.min(110, thInput.scrollHeight)}px`;
          syncComposerMicSendButton();
          if (thInput.value.trim().length > 0 && state.selectedChatPeerId) {
            void sendTypingActivitySignal(state.selectedChatPeerId, 'typing');
          }
        };
        thInput.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 860) {
            e.preventDefault();
            void sendThreadEncryptedMessage();
          }
        };
      }
      syncComposerMicSendButton();
      syncPrivacyCurtainButtons();
      syncBurnBarUi();

      const savedVaultBtn = G<HTMLButtonElement>('#btnOpenSavedVault');
      if (savedVaultBtn) savedVaultBtn.onclick = () => openSavedVaultModal();
      const blurChatsBtn = G<HTMLButtonElement>('#btnPrivacyCurtainChats');
      if (blurChatsBtn) blurChatsBtn.onclick = () => togglePrivacyCurtain();
      const blurThreadBtn = G<HTMLButtonElement>('#waThreadBlurBtn');
      if (blurThreadBtn) blurThreadBtn.onclick = () => togglePrivacyCurtain();

      // Tap Mic for regular voice note OR Hold Mic (>350ms) for Walkie-Talkie Push-to-Talk instant send!
      let pttHoldTimer: number | undefined;
      let pttActive = false;

      if (thSend) {
        thSend.onpointerdown = () => {
          if ((thSend.dataset.composerMode || 'mic') !== 'mic') return;
          if (state.keyState !== 'unlocked' || activeVoiceRecorder) return;
          pttActive = false;
          pttHoldTimer = window.setTimeout(() => {
            pttActive = true;
            clearInlineError('#waThreadErr');
            if (state.selectedChatPeerId) void sendTypingActivitySignal(state.selectedChatPeerId, 'recording');
            void startVoiceNoteRecording((secs) => {
              if (voiceTimerEl) voiceTimerEl.textContent = formatDurationMMSS(secs);
            })
              .then((rec) => {
                activeVoiceRecorder = rec;
                if (voiceTimerEl) voiceTimerEl.textContent = '0:00';
                syncVoiceRecBarUi(true);
                hapticFeedback('tap');
              })
              .catch((err) => {
                pttActive = false;
                renderInlineError('#waThreadErr', err);
              });
          }, 350);
        };

        const finishPtt = () => {
          if (pttHoldTimer !== undefined) {
            window.clearTimeout(pttHoldTimer);
            pttHoldTimer = undefined;
          }
          if (pttActive && activeVoiceRecorder) {
            pttActive = false;
            const rec = activeVoiceRecorder;
            activeVoiceRecorder = null;
            syncVoiceRecBarUi(false);
            void rec
              .stopAndSave()
              .then((res) => {
                if (!res) return;
                void sendThreadEncryptedMessage(res.file, '', { voiceDuration: res.durationSec });
              })
              .catch((err: unknown) => {
                renderInlineError('#waThreadErr', err);
              });
          }
        };
        thSend.onpointerup = finishPtt;
        thSend.onpointercancel = finishPtt;

        thSend.onclick = () => {
          if (pttActive) return;
          const mode = thSend.dataset.composerMode || 'mic';
          if (mode === 'send') {
            void sendThreadEncryptedMessage();
            return;
          }
          // Mic tap mode -> start encrypted voice note recording!
          if (state.keyState !== 'unlocked') {
            renderInlineError('#waThreadErr', new Error('Unlock your encryption key before recording a voice note.'));
            return;
          }
          if (activeVoiceRecorder) return;
          clearInlineError('#waThreadErr');
          if (state.selectedChatPeerId) void sendTypingActivitySignal(state.selectedChatPeerId, 'recording');
          void startVoiceNoteRecording((secs) => {
            if (voiceTimerEl) voiceTimerEl.textContent = formatDurationMMSS(secs);
          })
            .then((rec) => {
              activeVoiceRecorder = rec;
              if (voiceTimerEl) voiceTimerEl.textContent = '0:00';
              syncVoiceRecBarUi(true);
              hapticFeedback('tap');
            })
            .catch((err) => {
              renderInlineError('#waThreadErr', err);
            });
        };
      }

      if (voiceCancelBtn) {
        voiceCancelBtn.onclick = () => {
          if (activeVoiceRecorder) {
            activeVoiceRecorder.cancel();
            activeVoiceRecorder = null;
          }
          syncVoiceRecBarUi(false);
          hapticFeedback('tap');
        };
      }

      if (voiceSendBtn) {
        voiceSendBtn.onclick = () => {
          if (!activeVoiceRecorder) return;
          const rec = activeVoiceRecorder;
          activeVoiceRecorder = null;
          syncVoiceRecBarUi(false);
          void rec
            .stopAndSave()
            .then((res) => {
              if (!res) return;
              void sendThreadEncryptedMessage(res.file, '', { voiceDuration: res.durationSec });
            })
            .catch((err: unknown) => {
              renderInlineError('#waThreadErr', err);
            });
        };
      }

      const thEmojiBtn = G<HTMLButtonElement>('#waThreadEmojiBtn');
      if (thEmojiBtn) {
        thEmojiBtn.onclick = () => {
          threadEmojiOpen = !threadEmojiOpen;
          renderThreadEmojiPicker();
        };
      }

      const selCancelBtn = G<HTMLButtonElement>('#waSelectCancelBtn');
      if (selCancelBtn) selCancelBtn.onclick = () => exitSelectMode();

      const selDeleteBtn = G<HTMLButtonElement>('#waSelectDeleteBtn');
      if (selDeleteBtn) {
        selDeleteBtn.onclick = () => {
          const ids = Array.from(selectedMsgIds);
          if (ids.length > 0) {
            openDeleteMessagesModal(ids, state.selectedChatPeerId);
          }
        };
      }

      const thAttachBtn = G<HTMLButtonElement>('#waThreadAttachBtn');
      const thMediaInp = G<HTMLInputElement>('#waThreadMediaInput');
      const thDocInp = G<HTMLInputElement>('#waThreadDocInput');
      if (thAttachBtn) {
        thAttachBtn.onclick = () => openThreadToolsSheet();
      }
      if (thDocInp) {
        thDocInp.onchange = () => {
          clearInlineError('#waThreadErr');
          const f = thDocInp.files?.[0] || null;
          thDocInp.value = '';
          if (!f) return;
          void sendEncryptedDocumentFile(f).catch((err) => renderInlineError('#waThreadErr', err));
        };
      }
      if (thMediaInp) {
        thMediaInp.onchange = () => {
          clearInlineError('#waThreadErr');
          const f = thMediaInp.files?.[0] || null;
          if (!f) return;
          if (!f.type.startsWith('image/') && !f.type.startsWith('video/')) {
            renderInlineError('#waThreadErr', new Error('Choose an image or video file.'));
            thMediaInp.value = '';
            return;
          }
          // Allow larger images since the editor compresses them to <= 1280px JPEG before encrypting
          const maxBytes = f.type.startsWith('image/') ? 12 * 1024 * 1024 : 3 * 1024 * 1024;
          if (f.size > maxBytes) {
            renderInlineError(
              '#waThreadErr',
              new Error(f.type.startsWith('image/') ? 'Image must be 12 MB or smaller.' : 'Video must be 3 MB or smaller.')
            );
            thMediaInp.value = '';
            return;
          }
          const curCaption = (G<HTMLTextAreaElement>('#waThreadInput')?.value || '').trim();
          const recInfo = state.selectedChatPeerId && !isGroupChatKey(state.selectedChatPeerId)
            ? resolvePeerInfo(state.selectedChatPeerId)
            : null;
          openMediaPreviewEditor({
            file: f,
            initialCaption: curCaption,
            recipientLabel: recInfo?.username ? `@${recInfo.username}` : recInfo?.name || 'CONFIDENTIAL',
            openModal,
            closeModal,
            onConfirmSend: ({ file: editedFile, caption, copies, viewOnce }) => {
              thMediaInp.value = '';
              void (async () => {
                for (let i = 0; i < copies; i++) {
                  await sendThreadEncryptedMessage(editedFile, caption, { viewOnce });
                }
              })();
            },
            onCancel: () => {
              thMediaInp.value = '';
            },
          });
        };
      }

      await renderMailbox(Boolean(state.selectedChatPeerId));
      if (state.authenticated && state.mfaVerified) {
        startMessagePolling();
        await Promise.all([fetchMessages(false), fetchContactsData(false)]);
      } else {
        renderContactsDom();
      }
    }

    if (num === 9) {
      if (state.authenticated && state.mfaVerified && state.contacts.length === 0) {
        await fetchContactsData(true);
      }
      populateComposeContactSelect();
      renderPinnedSidebar();

      const recSel = G<HTMLSelectElement>('#recipientSelect');
      const ta = G<HTMLTextAreaElement>('#composeBody');
      const cnt = G('#composeCount');
      const sendBtn = G<HTMLButtonElement>('#sendBtn');

      if (ta && cnt) {
        cnt.textContent = String(utf8ByteLength(ta.value));
        ta.oninput = () => {
          if (utf8ByteLength(ta.value) > 2000) {
            ta.value = truncateToUtf8Bytes(ta.value, 2000);
          }
          cnt.textContent = String(utf8ByteLength(ta.value));
        };
      }

      const emojiToggleBtn = G<HTMLButtonElement>('#btnToggleEmojiPicker');
      if (emojiToggleBtn) {
        emojiToggleBtn.onclick = () => {
          emojiPickerOpen = !emojiPickerOpen;
          renderComposerEmojiPicker();
        };
      }
      renderComposerEmojiPicker();

      const attachBtn = G<HTMLButtonElement>('#btnAttachMedia');
      const mediaInp = G<HTMLInputElement>('#mediaFileInput');
      if (attachBtn && mediaInp) {
        attachBtn.onclick = () => mediaInp.click();
        mediaInp.onchange = () => {
          clearInlineError('#composeErr');
          const f = mediaInp.files?.[0] || null;
          if (f) {
            if (!f.type.startsWith('image/') && !f.type.startsWith('video/')) {
              renderInlineError('#composeErr', new Error('Choose an image or video file.'));
              mediaInp.value = '';
              return;
            }
            if (f.size > 3 * 1024 * 1024) {
              renderInlineError('#composeErr', new Error('Attachment must be 3 MB or smaller.'));
              mediaInp.value = '';
              return;
            }
            pendingMediaFile = f;
          }
          renderPendingMediaPreview();
        };
      }
      renderPendingMediaPreview();

      if (recSel) {
        if (state.composeRecipientUserIdPrefill) {
          recSel.value = state.composeRecipientUserIdPrefill;
          state.composeRecipientUserIdPrefill = '';
        }
        recSel.onchange = () => {
          void lookupRecipientKeyByUserId(recSel.value);
        };
        if (recSel.value.trim()) {
          await lookupRecipientKeyByUserId(recSel.value);
        } else {
          state.activeRecipient = null;
          renderComposeKeyStatusUI();
        }
      }

      const pinsBox = G('#pinnedContactsList');
      if (pinsBox && recSel) {
        pinsBox.onclick = (e) => {
          const sel = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-select-pinned-id]');
          if (sel && sel.dataset.selectPinnedId) {
            recSel.value = sel.dataset.selectPinnedId;
            void lookupRecipientKeyByUserId(recSel.value);
          }
        };
      }

      if (sendBtn) {
        sendBtn.onclick = () => void executeEncryptedSend();
      }
    }

    if (num === 10) {
      const host = G('#keyChangeScreenHost');
      if (host) {
        if (state.activeRecipient?.pin?.status === 'changed') {
          const r = state.activeRecipient;
          host.innerHTML = `<div class="alert danger" style="margin-bottom:14px">${ico('warn')}<span>Active key change detected for <strong>${esc(r.displayName)}</strong>.</span></div>
            <button class="btn btn-danger" id="btnOpenLiveKeyChange">Review blocking key-change dialog</button>`;
          G('#btnOpenLiveKeyChange')?.addEventListener('click', () => openBlockingKeyChangeModal(r));
        } else {
          host.innerHTML = `<div class="alert soft">${ico('shield')}<span>No unconfirmed key changes right now. If any pinned contact replaces their RSA-OAEP-2048 keypair, Compose automatically launches the blocking comparison dialog with their old vs new SHA-256 fingerprint and 60-digit safety number.</span></div>`;
        }
      }
    }

    if (num === 11) {
      const tryAgainBtn = G<HTMLButtonElement>('#btnTryUnlockAgain');
      if (tryAgainBtn) {
        tryAgainBtn.onclick = () => {
          goToScreenNumber(8);
          window.setTimeout(() => G<HTMLInputElement>('#unlockPp')?.focus(), 80);
        };
      }
      const startBtn = G<HTMLButtonElement>('#startNewKeypair');
      if (startBtn) {
        startBtn.onclick = () => {
          goToScreenNumber(12, true);
          window.setTimeout(() => launchReauthReplaceModal(), 80);
        };
      }
    }

    if (num === 12) {
      const openBtn = G<HTMLButtonElement>('#openReauth');
      if (openBtn) openBtn.onclick = () => launchReauthReplaceModal();
    }

    if (num === 13) {
      setContactsTab(state.contactsTab);
      const reqForm = G<HTMLFormElement>('#contactRequestForm');
      if (reqForm) {
        reqForm.onsubmit = (ev) => void handleSendContactRequest(ev);
      }
      const refreshBtn = G<HTMLButtonElement>('#refreshContacts');
      if (refreshBtn) {
        refreshBtn.onclick = () => void runManualRefresh('contacts');
      }
      await fetchContactsData(false);
    }

    if (num === 14) {
      await renderSecurityInspector();
    }

    if (num === 15) {
      updateRateLimitNodes();
      const healthBox = G('#globalHealthStatus');
      const checkBtn = G<HTMLButtonElement>('#btnCheckHealth');
      const runHealth = async () => {
        if (!healthBox) return;
        try {
          const res = await apiRequest<{ ok: boolean; status?: string }>('/health');
          healthBox.innerHTML = `<div class="alert soft">${ico('check')}<span>Backend reachable via same-origin proxy (<code>/api/health</code> · ${esc(res.status || 'healthy')}).</span></div>`;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Backend unavailable.';
          healthBox.innerHTML = `<div class="alert danger">${ico('warn')}<span>${esc(msg)}</span></div>`;
        }
      };
      if (checkBtn) {
        checkBtn.onclick = () => withButtonBusy(checkBtn, 'Checking…', runHealth);
      }
      await runHealth();
    }
  }

  /* ============== Initial Bootstrap (/api/auth/me) ============== */
  async function bootstrap(): Promise<void> {
    setDeviceKeyState('locked', null);
    showByIndex(0, true);

    try {
      const me = await apiRequest<any>('/auth/me');
      if (me && me.authenticated !== false && me.email) {
        state.authenticated = true;
        state.userId = me.user_id || '';
        state.username = me.username || '';
        state.email = me.email;
        state.displayName = me.display_name || me.username || me.email.split('@')[0];
        state.totpEnrolled = Boolean(me.totp_enrolled);
        state.mfaVerified = Boolean(me.mfa_verified);
        await hydrateAuthenticatedKeyMetadata(me);
        setDeviceKeyState('locked', null);
        if (state.mfaVerified) {
          startMessagePolling();
          void fetchMessages(true);
        }

        const targetScreen = resolveRequiredScreenForSession();
        goToScreenNumber(targetScreen, true);
      }
    } catch {
      state.authenticated = false;
      setDeviceKeyState('locked', null);
      goToScreenNumber(1, true);
    }
  }

  initAndroidShell({
    onHardwareBack: () => {
      const bd = G('#backdrop');
      if (bd?.classList.contains('open')) {
        closeModal();
        return true;
      }
      if (threadEmojiOpen) {
        threadEmojiOpen = false;
        renderThreadEmojiPicker();
        return true;
      }
      const num = SCREENS[currentIdx]?.num ?? 1;
      if (num === 8 && state.selectedChatPeerId) {
        closeChatThread();
        return true;
      }
      if (num === 9 || num === 10 || num === 11 || num === 12 || num === 13 || num === 14) {
        goToScreenNumber(state.authenticated ? 8 : 1);
        return true;
      }
      if (num === 5) {
        goToScreenNumber(4);
        return true;
      }
      if (num === 2) {
        goToScreenNumber(1);
        return true;
      }
      return false;
    },
    onResume: () => {
      if (state.authenticated && state.mfaVerified) {
        if (isAppLaunchLockEnabled() && state.hasKeys && state.keyState === 'unlocked') {
          const delayMins = getAppLockDelayMinutes();
          const elapsed = lastBackgroundedAt > 0 ? Date.now() - lastBackgroundedAt : Number.POSITIVE_INFINITY;
          if (delayMins === 0 || elapsed >= delayMins * 60_000) {
            showAppLockScreen(true);
          }
        } else if (shouldRequireVaultLockOnCurrentScreen() && appLockOverlay.hidden) {
          showAppLockScreen(true);
        }
        void fetchMessages(true);
        void fetchContactsData(true);
      }
    },
  });

  void bootstrap().then(() => {
    // Always show the engaging Vault Lock Screen when signed in & key is locked — ZERO chats previewed before auth!
    if (state.authenticated && state.mfaVerified && state.hasKeys && state.keyState !== 'unlocked') {
      showAppLockScreen(true);
    }
  });
}
