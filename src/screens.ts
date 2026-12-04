import { clock, countdownRing, esc, ico, wordmark } from './icons';

export interface ScreenDefinition {
  num: number;
  title: string;
  html: string;
}

export function themeToggleButton(): string {
  return `<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Switch to dark theme" title="Switch to dark theme">${ico('moon')}</button>`;
}

function siteHeader(): string {
  return `<header class="site-header">${wordmark()}
  <nav class="site-nav">
    <a href="#" data-go="13">My contacts</a>
    <a href="#" data-go="14">Security</a>
    ${themeToggleButton()}
    <a href="#" data-go="2" class="btn btn-ghost btn-sm" style="min-height:38px" data-nav-signin>Sign in</a>
  </nav></header>`;
}

function dashHeader(): string {
  return `<header class="dash-header android-appbar">
  <a href="#" data-go="8" class="appbar-brand" style="text-decoration:none">${wordmark()}</a>
  <div class="appbar-actions">
    <nav class="site-nav desktop-only-nav"><a href="#" data-go="8">Chats</a><a href="#" data-go="13">Contacts</a><a href="#" data-go="14">Security</a></nav>
    <button type="button" class="icon-btn key-status-btn" data-open-key-sheet data-key-unlock-chip title="Encryption key status" aria-label="Encryption key status">${ico('lock')}</button>
    ${themeToggleButton()}
    <button type="button" class="avatar you-badge avatar-btn" data-user-avatar data-open-account-sheet title="Account & settings" aria-label="Account and settings">--</button>
  </div>
</header>`;
}

function authShell(step: string, bodyHTML: string, leftHTML: string): string {
  return `
<div class="auth">
  <div class="auth-left">${leftHTML}</div>
  <div class="authcard">
    <div class="authcard-top">
      <span class="eyebrow">CY-CHATS ACCESS</span>
      <div style="display:flex;align-items:center;gap:8px">
        ${themeToggleButton()}
        <span class="stepchip">${step} / 03</span>
      </div>
    </div>
    ${bodyHTML}
  </div>
</div>`;
}

function authLeft(eyebrow: string, headPre: string, headGreen: string, headPost: string, intro: string): string {
  return `
  <div class="eyebrow">${eyebrow}</div>
  <h1>${headPre}<span class="muted-green">${headGreen}</span>${headPost}</h1>
  <p class="intro">${intro}</p>
  <div class="clock-wrap">${clock(230)}</div>
  <div class="trustnote">${ico('shield')}<span>Messages are encrypted in your browser. The server stores only ciphertext. Compare safety numbers to rule out interception.</span></div>`;
}

export function buildScreens(): ScreenDefinition[] {
  const screens: ScreenDefinition[] = [];
  const add = (num: number, title: string, html: string) => screens.push({ num, title, html });

  /* ===== 1. Landing ===== */
  add(
    1,
    'Landing',
    `
${siteHeader()}
<div class="auth landing-grid" style="min-height:auto">
  <div class="auth-left">
    <div class="eyebrow" style="margin-bottom:20px">END-TO-END ENCRYPTED MESSAGING</div>
    <h1 style="margin-bottom:22px;max-width:16ch">A second layer.<br><span class="muted-green">A safer space.</span></h1>
    <p class="intro">CY-CHATS lets you send private messages encrypted right here in your browser. Sign in with your email address, confirm with your authenticator app, and exchange ciphertext the server can never read.</p>
    <div id="landingErr" aria-live="assertive"></div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px">
      <button class="btn btn-primary" id="btnLandingEmail">${ico('mail')}<span>Sign in with email</span></button>
      <button class="btn btn-ghost" data-go="14">See how it works</button>
    </div>
    <div class="trustnote" style="border:none;padding:0;margin-top:20px">${ico('shield')}<span>Messages are encrypted in your browser. The server stores only ciphertext. Compare safety numbers to rule out interception.</span></div>
  </div>
  <div class="landing-clock" style="display:grid;place-items:center">
    ${clock(300)}
  </div>
</div>
<div class="strip">
  <div><div class="eyebrow">01</div><strong>Encrypted in your browser</strong><div class="tiny muted" style="margin-top:4px">Your keys are generated and used on your device.</div></div>
  <div><div class="eyebrow">02</div><strong>Email sign-in + authenticator</strong><div class="tiny muted" style="margin-top:4px">Scrypt password verification, plus a one-time code every time.</div></div>
  <div><div class="eyebrow">03</div><strong>Verify keys with safety numbers</strong><div class="tiny muted" style="margin-top:4px">Compare a short number to rule out a middleman.</div></div>
</div>`
  );

  /* ===== 2. Sign in (Email + Password) ===== */
  add(
    2,
    'Sign in',
    authShell(
      '01',
      `
  <h2 id="authHeading" style="margin-bottom:8px">Sign in to CY-CHATS</h2>
  <p class="muted" id="authSubcopy" style="font-size:14px;margin-bottom:18px">Sign in with your email address and password, or create a new account.</p>
  <div class="auth-tabs" role="tablist" aria-label="Authentication mode">
    <button type="button" class="auth-tab active" role="tab" aria-selected="true" data-auth-mode="login">Sign in</button>
    <button type="button" class="auth-tab" role="tab" aria-selected="false" data-auth-mode="signup">Create account</button>
  </div>
  <div id="signinErr" aria-live="assertive"></div>
  <form id="emailAuthForm" novalidate style="margin-bottom:18px">
    <div class="field collapse-field is-hidden" id="authNameWrap">
      <label class="label" for="authName">Display name</label>
      <input type="text" id="authName" placeholder="How contacts see your name" autocomplete="name" maxlength="60">
    </div>
    <div class="field collapse-field is-hidden" id="authUsernameWrap">
      <label class="label" for="authUsername">Username</label>
      <input type="text" id="authUsername" placeholder="your_handle (3–24 letters, numbers, _)" autocomplete="username" maxlength="24">
    </div>
    <div class="field">
      <label class="label" id="authEmailLabel" for="authEmail">Email or @username</label>
      <input type="text" id="authEmail" placeholder="you@domain.com or @username" autocomplete="username" required>
    </div>
    <div class="field">
      <label class="label" for="authPassword">Account password</label>
      <input type="password" id="authPassword" placeholder="Your account password" autocomplete="current-password" required>
    </div>
    <button type="submit" class="btn btn-primary btn-block" id="btnSubmitEmailAuth">${ico('mail')}<span>Sign in with email</span></button>
  </form>
  <div class="alert soft">${ico('info')}<span>Account passwords are verified with scrypt and paired with two-factor authentication + a separate local encryption passphrase.</span></div>
`,
      authLeft(
        'STEP ONE',
        'Sign in with ',
        'your email',
        '.',
        'Verify your account with an email address and password, then add RFC 6238 TOTP two-factor authentication and local end-to-end encryption.'
      )
    )
  );

  /* ===== 3. Authenticator enrollment ===== */
  add(
    3,
    'Authenticator enrollment',
    authShell(
      '02',
      `
  <h2 style="margin-bottom:8px">Add an authenticator app</h2>
  <p class="muted" style="font-size:14px;margin-bottom:20px">Scan this with Google Authenticator, 1Password, Authy or similar. It generates the one-time codes you'll use to sign in.</p>
  <div id="enrollErr" aria-live="assertive"></div>
  <div id="enrollQrBox" style="display:flex;justify-content:center;margin-bottom:18px;min-height:184px;align-items:center">
    <div class="skel" style="width:184px;height:184px;border-radius:12px"></div>
  </div>
  <details style="margin-bottom:20px;border:1px solid var(--hairline);border-radius:10px;padding:12px 14px">
    <summary style="font-size:13.5px;font-weight:600;cursor:pointer;color:var(--primary)">Can't scan? Enter a setup key</summary>
    <div style="margin-top:12px">
      <div class="setup-key-box" id="enrollSetupKey">Loading setup key…</div>
      <div class="tiny muted" style="margin-top:9px">time-based · 6 digits · 30 seconds · SHA-1</div>
    </div>
  </details>
  <div class="field">
    <label class="label" for="enrollCode">Enter the 6-digit code from your app</label>
    <input class="code-input" id="enrollCode" type="text" inputmode="numeric" maxlength="6" placeholder="••••••" autocomplete="one-time-code">
  </div>
  <div class="ring-wrap" style="margin-bottom:18px">${countdownRing('enrollRing')}<div><div style="font-size:13.5px;font-weight:600">Codes refresh every 30 seconds</div><div class="tiny muted" data-ring-txt>New code in 30s</div></div></div>
  <button class="btn btn-primary btn-block" id="btnConfirmEnroll" style="margin-bottom:12px">Connect authenticator</button>
  <div style="text-align:center"><button type="button" class="link-btn" data-action="logout">Sign out &amp; switch account</button></div>
`,
      authLeft(
        'STEP TWO',
        'A one-time code, ',
        'every time you sign in',
        '.',
        "Even if someone learns your account password, they still can't get in without the rotating code on your phone."
      )
    )
  );

  /* ===== 4. MFA ===== */
  add(
    4,
    'Two-factor code',
    authShell(
      '02',
      `
  <h2 style="margin-bottom:8px">Enter your one-time code</h2>
  <p class="muted" style="font-size:14px;margin-bottom:22px">Open your authenticator app and type the current 6-digit code for CY-CHATS.</p>
  <div id="mfaErr" aria-live="assertive"></div>
  <div class="field">
    <label class="label" for="mfaCode">Authenticator code</label>
    <input class="code-input" id="mfaCode" type="text" inputmode="numeric" maxlength="6" placeholder="••••••" autocomplete="one-time-code">
  </div>
  <div class="ring-wrap" style="margin-bottom:22px">${countdownRing('mfaRing')}<div><div style="font-size:13.5px;font-weight:600">Codes refresh every 30 seconds</div><div class="tiny muted" id="mfaRingTxt" data-ring-txt>New code in 30s</div></div></div>
  <button class="btn btn-primary btn-block" id="btnVerifyMfa" style="margin-bottom:14px">Verify and continue</button>
  <div style="text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center">
    <button class="link-btn" data-go="5">Lost access to your app? Use a recovery code</button>
    <button type="button" class="link-btn" data-action="logout">Sign out &amp; switch account</button>
  </div>
`,
      authLeft(
        'STEP TWO',
        "Confirm it's ",
        'really you',
        '.',
        'This extra step runs every time you sign in on a new device — a small moment that keeps your account yours.'
      )
    )
  );

  /* ===== 5. Recovery code ===== */
  add(
    5,
    'Recovery code',
    authShell(
      '02',
      `
  <h2 style="margin-bottom:8px">Use a recovery code</h2>
  <p class="muted" style="font-size:14px;margin-bottom:22px">If you can't reach your authenticator app, enter one of the backup codes you saved when you set up your account.</p>
  <div id="recErr" aria-live="assertive"></div>
  <div class="field">
    <label class="label" for="recInput">Recovery code</label>
    <input class="mono" id="recInput" type="text" maxlength="19" placeholder="XXXX-XXXX" style="font-size:16px;letter-spacing:2px;text-align:center" autocomplete="off">
    <div class="tiny muted" style="margin-top:8px">Each code works once. After you use it, it is permanently dead — cross it off your list.</div>
  </div>
  <button class="btn btn-primary btn-block" id="btnVerifyRecovery" style="margin-bottom:14px">Verify recovery code</button>
  <div style="text-align:center"><button class="link-btn" data-go="4">Use an authenticator code instead</button></div>
`,
      authLeft(
        'STEP TWO',
        'A way back in, ',
        'just in case',
        '.',
        'Lost your phone? Recovery codes are your spare key. Keep them somewhere safe and offline.'
      )
    )
  );

  /* ===== 6. Save recovery codes ===== */
  add(
    6,
    'Save recovery codes',
    authShell(
      '02',
      `
  <h2 style="margin-bottom:8px">Save your recovery codes</h2>
  <p class="muted" style="font-size:14px;margin-bottom:18px">Store these eight codes somewhere safe. Each one lets you sign in once if you lose your authenticator app — once used, a code is permanently deactivated.</p>
  <div class="copybar"><span class="eyebrow">8 BACKUP CODES</span><button class="btn btn-ghost btn-sm" id="copyCodes">${ico('copy')}Copy all</button></div>
  <div class="codegrid" id="recoveryCodes"></div>
  <label class="cbrow" style="margin-top:16px"><input type="checkbox" id="savedCheck"><span>I've saved these codes somewhere safe. I understand they are shown only once and are the only way back in if I lose my authenticator.</span></label>
  <button class="btn btn-primary btn-block" id="continueAccount" disabled>Continue to account</button>
`,
      authLeft(
        'STEP TWO',
        'Your spare keys, ',
        'written down once',
        '.',
        'We show these to you a single time. CY-CHATS keeps only a hashed copy, so save them now.'
      )
    )
  );

  /* ===== 7. Create encryption passphrase ===== */
  add(
    7,
    'Create passphrase',
    authShell(
      '03',
      `
  <h2 style="margin-bottom:8px">Create your encryption passphrase</h2>
  <p class="muted" style="font-size:14px;margin-bottom:20px">This passphrase locks the private key that decrypts your messages. It never leaves this browser — CY-CHATS never receives or sees it.</p>
  <div id="ppErr" aria-live="assertive"></div>
  <div class="field">
    <label class="label" for="ppNew">Encryption passphrase</label>
    <input type="password" id="ppNew" placeholder="At least 12 characters" autocomplete="new-password" aria-describedby="ppRules">
    <div class="meter"><i id="ppBar"></i></div>
    <div class="tiny muted" id="ppStrength">Strength — start typing</div>
    <ul class="rules" id="ppRules">
      <li data-rule="len"><span class="rbox">${ico('check')}</span>At least 12 characters</li>
      <li data-rule="case"><span class="rbox">${ico('check')}</span>Upper and lowercase letters</li>
      <li data-rule="num"><span class="rbox">${ico('check')}</span>A number</li>
      <li data-rule="sym"><span class="rbox">${ico('check')}</span>A symbol</li>
    </ul>
  </div>
  <div class="field">
    <label class="label" for="ppConfirm">Confirm passphrase</label>
    <input type="password" id="ppConfirm" placeholder="Type it again" autocomplete="new-password">
    <div class="tiny" id="ppMatch" style="margin-top:7px"></div>
  </div>
  <div class="alert caution" style="margin-bottom:18px">${ico('warn')}<span>If you forget it, your past messages can't be recovered — you'd need a new key and a fresh start.</span></div>
  <button class="btn btn-primary btn-block" id="createKeys" disabled>Create my keys</button>
`,
      authLeft(
        'STEP THREE',
        'One passphrase that ',
        'stays with you',
        '.',
        'Your account password authenticates your session, while a separate encryption passphrase locks your private key locally — and only you hold it.'
      )
    )
  );

  /* ===== 8. Dashboard — messages (WhatsApp-style Android Chats + Thread) ===== */
  add(
    8,
    'Chats',
    `
<div id="waListHeaderWrap">
  ${dashHeader()}
</div>

<div class="wa-lock-strip" id="lockedBanner">
  <div class="wa-lock-row">
    <span class="wa-lock-ico" aria-hidden="true">${ico('lock')}</span>
    <input type="password" id="unlockPp" class="wa-lock-input" placeholder="Enter passphrase to unlock chats" autocomplete="current-password">
    <button type="button" class="icon-btn wa-bio-btn" id="bioUnlockBtn" title="Unlock with fingerprint" aria-label="Unlock with fingerprint" style="display:none">${ico('fingerprint')}</button>
    <button class="btn btn-primary btn-sm wa-lock-btn" id="unlockBtn">Unlock</button>
  </div>
  <div class="wa-lock-sub">
    <span class="tiny muted" id="waLockSubLabel">Key locked locally · AES-256-GCM</span>
    <button type="button" class="link-btn tiny" data-go="11">Forgot?</button>
  </div>
  <div id="unlockErr" aria-live="assertive"></div>
</div>

<div id="dashBannerInfo" aria-live="polite"></div>

<div id="waChatsListView" class="wa-chats-list-view">
  <div class="wa-list-toolbar">
    <div class="wa-filter-pills" role="tablist">
      <button class="wa-pill active" role="tab" id="tabInbox" data-folder="inbox">Chats</button>
      <button class="wa-pill" role="tab" id="tabArchived" data-folder="archived">Archived <span id="tabArchivedCount"></span></button>
    </div>
    <div style="display:flex;align-items:center;gap:4px">
      <button class="icon-btn" id="btnOpenSavedVault" title="Saved Vault (Note to Self)" aria-label="Saved Vault">${ico('vault')}</button>
      <button class="icon-btn" id="btnPrivacyCurtainChats" title="Privacy Curtain (Blur Shield)" aria-label="Toggle privacy blur shield">${ico('eyeOff')}</button>
      <button class="icon-btn" id="btnNewGroupQuick" title="Create group" aria-label="Create group">${ico('users')}</button>
      <button class="icon-btn" id="btnToggleSearch" title="Search chats &amp; messages" aria-label="Search chats and messages">${ico('search')}</button>
      <button class="icon-btn" id="btnToggleAlerts" style="display:none" title="Enable alerts" aria-label="Enable alerts">${ico('bell')}</button>
      <button class="icon-btn" id="refreshMsgs" title="Refresh chats" aria-label="Refresh chats">${ico('refresh')}</button>
    </div>
  </div>

  <div id="waSearchBarWrap" class="wa-search-wrap" hidden>
    <span class="wa-search-ico">${ico('search')}</span>
    <input type="search" id="waSearchInput" class="wa-search-input" placeholder="Search contacts &amp; decrypted messages…" autocomplete="off">
    <button type="button" class="icon-btn" id="waSearchClearBtn" aria-label="Close search" style="width:32px;height:32px">${ico('x')}</button>
  </div>

  <div id="mailbox" class="wa-chat-list"></div>

  <button type="button" class="wa-fab" id="waFabNewChat" aria-label="New encrypted chat" title="New encrypted chat">
    ${ico('chat')}
  </button>
</div>`
  );

  /* ===== 9. Dashboard — compose ===== */
  add(
    9,
    'Dashboard — compose',
    `
${dashHeader()}
<div class="welcome" style="margin-bottom:18px">
  <div><div class="eyebrow" style="margin-bottom:8px">NEW MESSAGE</div><h2>Compose an encrypted message</h2></div>
  <button class="btn btn-ghost btn-sm" data-go="8">‹ Back to messages</button>
</div>
<div class="grid-2">
  <div class="card" style="padding:24px">
    <div id="composeErr" aria-live="assertive"></div>
    <div class="field">
      <label class="label" for="recipientSelect">Accepted contact</label>
      <select id="recipientSelect">
        <option value="">Select an accepted contact…</option>
      </select>
      <div id="keyStatus"></div>
    </div>
    <div class="field emoji-picker-wrap">
      <div class="media-attach-bar">
        <label class="label" for="composeBody" style="margin-bottom:0">Message</label>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost btn-sm" id="btnToggleEmojiPicker" aria-expanded="false" style="min-height:32px;padding:4px 10px;font-size:12.5px">${ico('smile')}Emoji</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btnAttachMedia" style="min-height:32px;padding:4px 10px;font-size:12.5px">${ico('paperclip')}Image / video</button>
          <input type="file" id="mediaFileInput" accept="image/*,video/*" hidden>
        </div>
      </div>
      <div id="emojiPickerHost"></div>
      <textarea id="composeBody" placeholder="Type your message. Encrypted on this device before sending."></textarea>
      <div id="attachedMediaPreview"></div>
      <div class="counter"><span id="composeCount">0</span> / 2,000 bytes</div>
    </div>
    <button class="btn btn-primary btn-block" id="sendBtn">${ico('lock')}Send encrypted message</button>
    <div class="alert soft" style="margin-top:16px">${ico('shield')}<span>You can only message accepted contacts. Encrypted on this device — the server only ever sees ciphertext.</span></div>
  </div>
  <aside class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">VERIFIED CONTACTS ON THIS DEVICE</div>
    <p class="tiny muted" style="margin-bottom:14px">Contact fingerprints you mark as verified are pinned in this browser. If a contact replaces their keypair, sending is blocked until you confirm the new safety number.</p>
    <div id="pinnedContactsList"></div>
    <div style="margin-top:18px;border-top:1px solid var(--hairline);padding-top:14px">
      <div class="tiny muted" style="margin-bottom:6px">Your fingerprint</div>
      <div class="mono tiny" id="ownFingerprintCompose" data-own-fingerprint style="word-break:break-all;color:var(--ink)">Not yet generated</div>
    </div>
  </aside>
</div>`
  );

  /* ===== 10. Key-change warning ===== */
  add(
    10,
    'Key-change warning',
    `
${dashHeader()}
<div class="welcome"><div><div class="eyebrow" style="margin-bottom:8px">BLOCKING MODAL</div><h2>Key-change warning</h2><p class="muted" style="font-size:14px;max-width:48ch;margin-top:8px">When a contact's public key on the server no longer matches the fingerprint pinned in this browser, compose opens this blocking dialog and disables sending until resolved.</p></div></div>
<div class="card" style="padding:24px;max-width:600px" id="keyChangeScreenHost"></div>`
  );

  /* ===== 11. Forgot passphrase (mobile-friendly single-column recovery screen) ===== */
  add(
    11,
    'Forgot passphrase',
    `
${dashHeader()}
<div class="wa-forgot-wrap">
  <div class="wa-forgot-topbar">
    <button type="button" class="icon-btn" data-go="8" aria-label="Back to chats">${ico('back')}</button>
    <h2 style="font-size:19px;margin:0">Forgot passphrase?</h2>
  </div>

  <div class="card wa-forgot-card">
    <div class="chip caution" style="margin-bottom:12px">${ico('lock')}Private key stays on your device</div>
    <h3 style="margin:0 0 8px;font-size:18px;line-height:1.3">Your passphrase is never sent to our servers</h3>
    <p class="muted" style="font-size:14px;line-height:1.5;margin:0 0 14px">
      Because CY-CHATS is end-to-end encrypted, only your passphrase can unlock your past messages. There is no password-reset email for your encryption key.
    </p>

    <div class="wa-fp-box" style="margin-bottom:14px">
      <div class="eyebrow" style="margin-bottom:8px">BEFORE STARTING FRESH</div>
      <ul class="wa-forgot-tips">
        <li>Check your phone's password manager or notes for the passphrase you created during setup.</li>
        <li>Remember: your <strong>encryption passphrase</strong> is separate from your account login password.</li>
        <li>Once unlocked, you can enable <strong>Fingerprint / Biometric Unlock</strong> in Account settings so you won't need to type it again.</li>
      </ul>
    </div>

    <div class="alert danger" style="margin-bottom:16px">
      ${ico('warn')}
      <span>Creating a new keypair lets you keep chatting immediately, but older messages encrypted to your lost key cannot be decrypted.</span>
    </div>

    <div class="wa-sheet-actions" style="margin-top:0">
      <button type="button" class="btn btn-primary btn-block" id="btnTryUnlockAgain">${ico('key')}<span>Try unlocking again</span></button>
      <button type="button" class="btn btn-danger btn-block" id="startNewKeypair">${ico('refresh')}<span>Create a new keypair</span></button>
    </div>
  </div>
</div>`
  );

  /* ===== 12. Re-auth + new keypair ===== */
  add(
    12,
    'Re-auth + new keypair',
    `
${dashHeader()}
<div class="welcome"><div><div class="eyebrow" style="margin-bottom:8px">SENSITIVE ACTION · MODAL</div><h2>Confirm it's you &amp; replace keypair</h2><p class="muted" style="font-size:14px;max-width:52ch;margin-top:8px">A fresh authenticator code is required — the code you used to sign in cannot be reused for a key-affecting action.</p></div></div>
<button class="btn btn-primary" id="openReauth">Open re-authentication dialog</button>
<div class="card" style="margin-top:24px;padding:24px;max-width:560px">
  <div class="eyebrow" style="margin-bottom:8px">REPLAY PROTECTION</div>
  <p class="tiny muted" style="margin:0">Replacing your keypair generates a new RSA-OAEP-2048 identity in your browser, wraps the private key with your new passphrase (PBKDF2-SHA256, 210,000 iterations), and requires an unused 6-digit TOTP code before the server accepts the new public key.</p>
</div>`
  );

  /* ===== 13. My contacts ===== */
  add(
    13,
    'Contacts',
    `
${dashHeader()}
<div class="wa-list-toolbar" style="margin-bottom:8px">
  <h2 style="font-size:20px;margin:0">Contacts <span class="muted" style="font-weight:500;font-size:15px" id="myContactsTotalCount">(0)</span></h2>
  <button class="icon-btn" id="refreshContacts" title="Refresh contacts" aria-label="Refresh contacts">${ico('refresh')}</button>
</div>

<div class="card compact-card" id="ownContactHeaderCard"></div>

<div class="wa-filter-pills" role="tablist" aria-label="Contacts sections" style="margin:10px 0 12px">
  <button type="button" class="wa-pill active" role="tab" aria-selected="true" data-contacts-tab="contacts">Contacts <span id="tabContactsCount"></span></button>
  <button type="button" class="wa-pill" role="tab" aria-selected="false" data-contacts-tab="requests">Requests <span id="tabRequestsCount"></span></button>
  <button type="button" class="wa-pill" role="tab" aria-selected="false" data-contacts-tab="add">Add @user</button>
</div>

<div id="contactsErr" aria-live="assertive"></div>

<div id="contactsPaneContacts">
  <div class="wa-chat-list" id="contactsList"></div>
</div>

<div id="contactsPaneRequests" style="display:none">
  <div id="requestsEmptyNotice"></div>
  <div class="grid-2" id="requestsGroupsGrid">
    <div class="card" style="padding:18px 22px">
      <div class="eyebrow" style="margin-bottom:10px">INCOMING <span id="incomingReqCount">(0)</span></div>
      <div id="incomingReqList"></div>
    </div>
    <div class="card" style="padding:18px 22px">
      <div class="eyebrow" style="margin-bottom:10px">OUTGOING <span id="outgoingReqCount">(0)</span></div>
      <div id="outgoingReqList"></div>
    </div>
  </div>
</div>

<div id="contactsPaneAdd" style="display:none">
  <div class="card" style="padding:24px;max-width:600px">
    <div class="eyebrow" style="margin-bottom:8px">ADD CONTACT BY USERNAME</div>
    <h3 style="margin-bottom:8px">Send a friend request</h3>
    <p class="muted" style="font-size:14px;margin-bottom:16px">Enter their exact <code>@username</code> to send a friend request. They'll see your name and username — neither person's email address is ever shared.</p>
    <div id="contactReqFeedback" aria-live="polite"></div>
    <form id="contactRequestForm" style="display:flex;gap:10px;flex-wrap:wrap" novalidate>
      <input type="text" id="contactReqUsername" placeholder="@username" style="flex:1;min-width:220px" autocomplete="off" maxlength="25" required>
      <button type="submit" class="btn btn-primary btn-sm" id="btnSendContactReq" style="min-height:46px">Send request</button>
    </form>
  </div>
</div>`
  );

  /* ===== 14. Security — CIA Triad ===== */
  add(
    14,
    'Security',
    `
${dashHeader()}
<div class="wa-list-toolbar" style="margin-bottom:10px">
  <div>
    <h2 style="font-size:20px;margin:0">Security · CIA Triad</h2>
    <div class="tiny muted" style="margin-top:2px">End-to-end encryption principles protecting your chats</div>
  </div>
</div>

<div class="triad wa-cia-triad">
  <div class="card spec">
    <div class="chip chip-lime" style="margin-bottom:10px">${ico('lock')}Confidentiality</div>
    <h3>Only the recipient reads it</h3>
    <ul>
      <li><span>Message cipher</span><span class="v">AES-256-GCM</span></li>
      <li><span>Key wrapping</span><span class="v">RSA-OAEP-2048</span></li>
      <li><span>Key derivation</span><span class="v">PBKDF2-SHA256 (210k)</span></li>
      <li><span>Server sees</span><span class="v">Ciphertext only</span></li>
    </ul>
  </div>
  <div class="card spec">
    <div class="chip chip-lime" style="margin-bottom:10px">${ico('shieldCheck')}Integrity</div>
    <h3>Tampering is detectable</h3>
    <ul>
      <li><span>Auth tag</span><span class="v">GCM 128-bit</span></li>
      <li><span>Per-message IV</span><span class="v">96-bit random</span></li>
      <li><span>On mismatch</span><span class="v">Decrypt fails</span></li>
      <li><span>Key pinning</span><span class="v">SHA-256 JWK</span></li>
    </ul>
  </div>
  <div class="card spec">
    <div class="chip chip-lime" style="margin-bottom:10px">${ico('check')}Availability</div>
    <h3>Reliable &amp; verified access</h3>
    <ul>
      <li><span>Identity</span><span class="v">scrypt + TOTP MFA</span></li>
      <li><span>Rate limiting</span><span class="v">429 + Retry-After</span></li>
      <li><span>Recovery</span><span class="v">8 one-time codes</span></li>
    </ul>
  </div>
</div>`
  );

  /* ===== 15. Global states ===== */
  add(
    15,
    'Global states',
    `
${dashHeader()}
<div class="welcome" style="margin-bottom:20px"><div><div class="eyebrow" style="margin-bottom:8px">SYSTEM STATES</div><h2>Loading, empty &amp; session states</h2></div></div>
<div class="grid-2">
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">LOADING SKELETON</div>
    ${[0, 1, 2]
      .map(
        () =>
          `<div style="display:flex;gap:12px;margin-bottom:16px"><div class="skel" style="width:38px;height:38px;border-radius:10px;flex:none"></div><div style="flex:1"><div class="skel" style="height:12px;width:40%;margin-bottom:8px"></div><div class="skel" style="height:10px;width:90%;margin-bottom:6px"></div><div class="skel" style="height:10px;width:70%"></div></div></div>`
      )
      .join('')}
  </div>
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">EMPTY MAILBOX</div>
    <div style="text-align:center;padding:26px 10px;color:var(--muted)">
      <div style="opacity:.75;margin-bottom:10px">${clock(100)}</div>
      <div style="font-family:var(--head);font-weight:700;font-size:18px;color:var(--ink)">A fresh start.</div>
      <div class="tiny">No messages yet. When someone writes, it'll appear here — decrypted on your device.</div>
    </div>
  </div>
</div>
<div class="grid-2" style="margin-top:22px">
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">LIVE BACKEND HEALTH</div>
    <div id="globalHealthStatus" style="margin-bottom:12px"></div>
    <button class="btn btn-ghost btn-sm" id="btnCheckHealth">${ico('refresh')}Check /api/health</button>
  </div>
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">ACTIVE RATE-LIMIT WINDOW</div>
    <div id="globalRateLimitStatus">
      <div class="alert soft">${ico('clockm')}<span>No active 429 rate-limit cooldown right now. When the backend returns HTTP 429, its live countdown renders inline.</span></div>
    </div>
  </div>
</div>
<div class="grid-2" style="margin-top:22px">
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">SESSION EXPIRED</div>
    <div class="alert info" style="margin-bottom:12px">${ico('info')}<span>Your session expired after a period of inactivity. Sign in again to continue — your messages stay encrypted.</span></div>
    <button class="btn btn-primary btn-sm" data-go="2">Sign in again</button>
  </div>
  <div class="card" style="padding:22px">
    <div class="eyebrow" style="margin-bottom:12px">SIGNED OUT</div>
    <div class="alert soft" style="margin-bottom:12px">${ico('check')}<span>When signed out, your server session is cleared and your unwrapped private key is wiped from memory.</span></div>
    <div style="display:flex;gap:10px"><button class="btn btn-primary btn-sm" data-go="1">Return home</button><button class="btn btn-ghost btn-sm" data-go="2">Sign in</button></div>
  </div>
</div>`
  );

  return screens;
}

export function renderEmptyMailboxHtml(subtitle = 'No messages in this folder yet.'): string {
  return `<div class="card" style="text-align:center;padding:38px 18px;color:var(--muted)">
    <div style="opacity:.75;margin-bottom:10px">${clock(96)}</div>
    <div style="font-family:var(--head);font-weight:700;font-size:18px;color:var(--ink)">A fresh start.</div>
    <div class="tiny" style="margin-top:4px">${esc(subtitle)}</div>
  </div>`;
}

export function renderKeyChangeModalHtml(
  contactDisplayName: string,
  oldFingerprint: string,
  newFingerprint: string
): string {
  return `<div id="modalTitle" style="position:absolute;left:-9999px">Key changed</div>
<div class="chip danger" style="margin-bottom:14px">${ico('warn')}Key changed</div>
<h2 style="margin-bottom:10px">This person's encryption key changed.</h2>
<p class="muted" style="font-size:14px">The public key for <strong>${esc(contactDisplayName)}</strong> no longer matches the fingerprint pinned on this device. This happens when they create a new keypair — or if someone is intercepting. Sending stays disabled until you confirm the new safety number.</p>
<div class="sidebyside" style="margin:16px 0">
  <div style="background:var(--soft);border:1px solid var(--soft-border);border-radius:10px;padding:12px"><div class="eyebrow" style="margin-bottom:6px">OLD FINGERPRINT</div><div class="mono tiny" style="word-break:break-all">${esc(oldFingerprint)}</div></div>
  <div style="background:var(--danger-bg);border:1px solid var(--danger-border);border-radius:10px;padding:12px"><div class="eyebrow" style="margin-bottom:6px;color:var(--danger-text)">NEW FINGERPRINT</div><div class="mono tiny" style="word-break:break-all;color:var(--danger-text)">${esc(newFingerprint)}</div></div>
</div>
<div id="kcSafety"></div>
<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
  <button class="btn btn-ghost btn-sm" id="kcShow">${ico('eye')}Show safety number</button>
  <button class="btn btn-primary btn-sm" id="kcConfirm">I've confirmed — pin new key</button>
  <button class="btn btn-ghost btn-sm" data-close-modal>Cancel</button>
</div>`;
}

export function renderFirstContactModalHtml(contactDisplayName: string, safetyNumber: string): string {
  return `<div id="modalTitle" style="position:absolute;left:-9999px">First contact</div>
<div class="chip caution" style="margin-bottom:14px">${ico('warn')}First contact</div>
<h2 style="margin-bottom:10px">You haven't verified this key yet.</h2>
<p class="muted" style="font-size:14px">This is the first time you're messaging <strong>${esc(contactDisplayName)}</strong> from this browser. Compare this 60-digit safety number together in person or on a call, then pin the key.</p>
<div class="safety" style="margin:14px 0">${esc(safetyNumber)}</div>
<div style="display:flex;gap:10px;flex-wrap:wrap">
  <button class="btn btn-primary btn-sm" id="fcVerify">Mark as verified &amp; send</button>
  <button class="btn btn-ghost btn-sm" data-close-modal>Not now</button>
</div>`;
}

export function renderReauthModalHtml(): string {
  return `<div id="modalTitle" style="position:absolute;left:-9999px">Re-authenticate to replace keypair</div>
<div class="chip caution" style="margin-bottom:14px">${ico('key')}Re-authenticate</div>
<h2 style="margin-bottom:10px">Confirm it's you.</h2>
<p class="muted" style="font-size:14px">Creating a new keypair replaces the key your contacts use to reach you. Choose a new passphrase and enter the <em>current</em> code from your authenticator — the code you used to sign in cannot be reused.</p>
<div class="alert danger" style="margin:14px 0">${ico('warn')}<span>A new keypair lets you send and receive new messages, but every message encrypted to your old key can no longer be decrypted.</span></div>
<div id="raErr" aria-live="assertive"></div>
<div class="field"><label class="label" for="raPp">New encryption passphrase</label><input type="password" id="raPp" placeholder="At least 12 characters, upper/lower, number, symbol" autocomplete="new-password"></div>
<div class="field"><label class="label" for="raPp2">Confirm passphrase</label><input type="password" id="raPp2" placeholder="Type it again" autocomplete="new-password"></div>
<div class="field"><label class="label" for="raCode">Current authenticator code</label><div class="ring-wrap"><input class="code-input" id="raCode" type="text" style="flex:1" inputmode="numeric" maxlength="6" placeholder="••••••" autocomplete="one-time-code">${countdownRing('raRing')}</div><div class="tiny muted" style="margin-top:6px">Must be the code showing right now — not the one you signed in with.</div></div>
<details style="margin:4px 0 16px"><summary style="font-size:13px;font-weight:600;color:var(--primary);cursor:pointer">Why is this needed?</summary><p class="tiny muted" style="margin-top:8px">Replacing a keypair is as sensitive as changing a password. Requiring a fresh, unused code proves you still hold the authenticator right now — not just earlier in this session.</p></details>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-danger" id="raGo">Replace my keypair</button><button class="btn btn-ghost" data-close-modal>Cancel</button></div>`;
}

export function renderWaThreadShellHtml(): string {
  return `
<div id="waThreadView" class="wa-thread-view" hidden>
  <header class="wa-thread-header" id="waThreadHeaderMain">
    <button type="button" class="icon-btn" id="waThreadBack" aria-label="Back to chats">${ico('back')}</button>
    <button type="button" class="wa-thread-peer" id="waThreadPeerBtn" aria-label="Contact info and about">
      <div class="avatar wa-thread-avatar" id="waThreadAvatar">--</div>
      <div class="wa-thread-peer-meta">
        <div class="wa-thread-name" id="waThreadName">Contact</div>
        <div class="wa-thread-sub" id="waThreadKeySub">Tap for contact info</div>
      </div>
    </button>
    <div class="wa-thread-actions">
      <button type="button" class="icon-btn" id="waThreadBlurBtn" title="Privacy blur shield" aria-label="Toggle privacy blur shield">${ico('eyeOff')}</button>
      <button type="button" class="icon-btn" id="waThreadVerifyBtn" title="Verify key fingerprint" aria-label="Verify key fingerprint">${ico('shield')}</button>
      <button type="button" class="icon-btn" id="waThreadCallAudio" title="Voice call" aria-label="Encrypted voice call">${ico('phone')}</button>
      <button type="button" class="icon-btn" id="waThreadCallVideo" title="Video call" aria-label="Encrypted video call">${ico('video')}</button>
      <button type="button" class="icon-btn" id="waThreadMoreBtn" title="Chat options" aria-label="Chat options">${ico('more')}</button>
    </div>
  </header>
  <header class="wa-thread-header wa-select-header" id="waSelectHeader" hidden>
    <button type="button" class="icon-btn" id="waSelectCancelBtn" aria-label="Exit selection">${ico('x')}</button>
    <div class="wa-select-title" id="waSelectCount">0 selected</div>
    <div class="wa-thread-actions">
      <button type="button" class="icon-btn danger-ico" id="waSelectDeleteBtn" title="Delete selected messages" aria-label="Delete selected messages">${ico('trash')}</button>
    </div>
  </header>

  <div id="waThreadErr" aria-live="assertive" style="padding:0 12px"></div>
  <div id="waThreadMessages" class="wa-thread-messages"></div>

  <div class="wa-composer-wrap">
    <button type="button" id="waBlockedBanner" class="wa-blocked-banner" hidden></button>
    <div id="waBurnBar" class="wa-burn-bar" hidden></div>
    <div id="waReplyBarHost"></div>
    <div id="waThreadEmojiHost"></div>
    <div id="waThreadMediaPreview"></div>
    <div id="waVoiceRecBar" class="wa-voice-rec-bar" hidden>
      <button type="button" class="icon-btn danger-ico" id="waVoiceCancelBtn" aria-label="Cancel voice note" title="Cancel">${ico('trash')}</button>
      <div class="wa-voice-rec-info">
        <span class="wa-rec-dot" aria-hidden="true"></span>
        <span class="mono" id="waVoiceTimer">0:00</span>
        <span class="tiny muted">Recording voice note…</span>
      </div>
      <button type="button" class="wa-send-btn" id="waVoiceSendBtn" aria-label="Send encrypted voice note" title="Send voice note">${ico('send')}</button>
    </div>
    <div class="wa-composer-bar" id="waComposerBarMain">
      <button type="button" class="icon-btn wa-comp-ico" id="waThreadEmojiBtn" aria-label="Emoji" title="Emoji">${ico('smile')}</button>
      <textarea id="waThreadInput" class="wa-comp-input" rows="1" placeholder="Encrypted message" maxlength="2000"></textarea>
      <button type="button" class="icon-btn wa-comp-ico" id="waThreadAttachBtn" aria-label="Attach, Poll, Burn, Schedule" title="Attach, Poll, Burn, Schedule">${ico('paperclip')}</button>
      <input type="file" id="waThreadMediaInput" accept="image/*,video/*" hidden>
      <input type="file" id="waThreadDocInput" accept=".pdf,.zip,.txt,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.md,application/pdf,application/zip,text/plain,*/*" hidden>
      <button type="button" class="wa-send-btn" id="waThreadSendBtn" data-composer-mode="mic" aria-label="Tap or hold to talk" title="Tap for voice note / Hold for Walkie-Talkie">${ico('mic')}</button>
    </div>
  </div>
</div>`;
}

export function renderDesignNotesFooterHtml(): string {
  return `<h3>Design notes — deliberate choices &amp; security boundaries</h3>
<ul>
<li>Wordmark "C" mark uses a lime glyph on deep green; a two-state Light / Dark icon toggle in the header switches between warm paper and dark forest-tinted surfaces without first-paint flash.</li>
<li>The pocket-clock motif recurs on landing, auth, forgot-passphrase and empty states; its second hand ticks once per second via CSS steps(60) and recolours solely via CSS tokens.</li>
<li>Step chips read 01–03 / 03 across the three enrolment stages (Email authentication, RFC 6238 authenticator, encryption passphrase); MFA and recovery sit within stage 02.</li>
<li>Email sign-in hashes passwords with <code>scrypt</code> and issues an <code>HttpOnly</code> server session cookie gated behind TOTP verification.</li>
<li>Countdown rings are driven from real UTC time (<code>30 - (Date.now()/1000 % 30)</code>); key replacement rejects the TOTP code used at sign-in.</li>
<li>Private keys are generated with Web Crypto (RSA-OAEP-2048), wrapped with PBKDF2-SHA256 (210,000 iterations, 16-byte salt) + AES-256-GCM, and kept only in memory once unlocked.</li>
<li>Contact fingerprints (SHA-256 over canonical JWK) are pinned in localStorage; key changes open a blocking modal and disable sending until confirmed.</li>
<li>Safety numbers are 60 deterministic digits in 12 groups of five computed symmetrically from both peers' canonical public keys.</li>
<li>Messages use a fresh AES-256-GCM key per send, enforce a 2,000-character limit, and poll every 5 seconds while the tab is visible.</li>
<li>Exact-email request addressing is retained (email stays the lookup key): while <code>POST /api/contacts/request</code> returns a generic <code>{status:"sent"}</code> response, a requester who already knows an address learns it exists via the outgoing-request entry — an accepted trade-off, while all other surfaces, contacts, messages, reactions, and key lookups stay strictly email-free.</li>
<li>Removing a contact ("Remove contact") is mutual and immediately blocks future messages and public-key lookups, while both sides keep old ciphertext they already hold and can still decrypt it locally — an inherent trade-off of end-to-end encryption stated openly in the Security inspector.</li>
<li>Honest comparison table marks unbuilt features "Not yet" and labels the project an unaudited prototype — no overclaims, no "military-grade".</li>
</ul>
<div style="margin-top:22px;border-top:1px solid var(--hairline);padding-top:16px">${wordmark()} <span class="muted tiny" style="margin-left:10px">A second layer. A safer space. · End-to-end encrypted messaging — unaudited prototype.</span></div>`;
}
