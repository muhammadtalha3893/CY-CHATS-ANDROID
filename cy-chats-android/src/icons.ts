export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);

// Tilted pocket-clock illustration recoloured purely via CSS custom properties (--clock-*)
export function clock(size = 220): string {
  return `
<svg class="clockmotif" width="${size}" height="${size}" viewBox="0 0 200 200" fill="none" aria-hidden="true" style="transform:rotate(-7deg)">
  <circle class="spin-orbit" cx="100" cy="100" r="92" style="stroke:var(--clock-orbit)" stroke-width="1" stroke-dasharray="3 7" opacity=".7"/>
  <ellipse cx="100" cy="100" rx="88" ry="54" style="stroke:var(--clock-ellipse)" stroke-width="1" opacity=".55" transform="rotate(28 100 100)"/>
  <ellipse cx="100" cy="100" rx="88" ry="54" style="stroke:var(--clock-ellipse)" stroke-width="1" opacity=".55" transform="rotate(-32 100 100)"/>
  <circle cx="100" cy="100" r="62" style="fill:var(--clock-face)"/>
  <circle cx="100" cy="100" r="62" style="stroke:var(--clock-rim)" stroke-width="5"/>
  <circle cx="100" cy="100" r="54" style="stroke:var(--clock-dash)" stroke-width="1.4" stroke-dasharray="2 5"/>
  <rect x="92" y="30" width="16" height="9" rx="3" style="fill:var(--clock-crown)"/>
  <line x1="100" y1="100" x2="100" y2="66" style="stroke:var(--clock-hand)" stroke-width="3.4" stroke-linecap="round"/>
  <line x1="100" y1="100" x2="126" y2="112" style="stroke:var(--clock-hand)" stroke-width="3.4" stroke-linecap="round"/>
  <line class="sec-hand" x1="100" y1="112" x2="100" y2="54" style="stroke:var(--clock-sec)" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="100" cy="100" r="4.2" style="fill:var(--clock-hand)"/>
  <g transform="translate(140 138)">
    <circle cx="0" cy="0" r="17" style="fill:var(--clock-badge-bg)"/>
    <path d="M-7 1 L-2 6 L8 -6" style="stroke:var(--clock-badge-fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>`;
}

export function wordmark(): string {
  return `<span class="wordmark"><span class="cmark" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="11.2" r="9.2" fill="#FCFFFC"/><polygon points="4.5,14.5 2.4,21 9.8,19.4" fill="#FCFFFC"/><polygon points="12,6 16.5,7.8 16.2,12 14.7,14.8 12,16.8 9.3,14.8 7.8,12 7.5,7.8" fill="#12563E"/><circle cx="12" cy="10.8" r="1.5" fill="#DAF898"/><polygon points="11.3,11.6 12.7,11.6 13.1,13.8 10.9,13.8" fill="#DAF898"/></svg></span>CY-CHATS<sup>®</sup></span>`;
}

export function ico(name: string): string {
  const p: Record<string, string> = {
    check: '<path d="M4 10.5l4 4 8-9"/>',
    lock: '<rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 016 0V9"/>',
    shield: '<path d="M10 2.5l6 2.5v4.5c0 4-2.6 6.6-6 8-3.4-1.4-6-4-6-8V5l6-2.5z"/>',
    key: '<circle cx="7" cy="13" r="3.2"/><path d="M9.3 11L17 3.3M14 6l2 2M12.4 7.6l1.6 1.6"/>',
    info: '<circle cx="10" cy="10" r="7.5"/><path d="M10 9v5M10 6.2v.2"/>',
    warn: '<path d="M10 3l7.5 13H2.5L10 3z"/><path d="M10 8.5v3.5M10 14v.2"/>',
    arrow: '<path d="M5 10h10M11 6l4 4-4 4"/>',
    reply: '<path d="M9 5L4 10l5 5M4 10h7a5 5 0 015 5"/>',
    refresh: '<path d="M15.5 6.5A6 6 0 104 10M15.5 4v2.5H13"/>',
    copy: '<rect x="7" y="7" width="9" height="9" rx="2"/><path d="M4 12.5V4.5a1.5 1.5 0 011.5-1.5H12"/>',
    eye: '<path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.3"/>',
    x: '<path d="M5 5l10 10M15 5L5 15"/>',
    user: '<circle cx="10" cy="7" r="3.2"/><path d="M4 16.5a6 6 0 0112 0"/>',
    bolt: '<path d="M11 2L4 11h5l-1 7 7-9h-5l1-7z"/>',
    clockm: '<circle cx="10" cy="10" r="7.5"/><path d="M10 5.5V10l3 2"/>',
    moon: '<path d="M15.8 12.6A6.5 6.5 0 017.4 4.2a6.5 6.5 0 108.4 8.4z"/>',
    sun: '<circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"/>',
    mail: '<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="M3 5.5l7 5 7-5"/>',
    smile: '<circle cx="10" cy="10" r="7.5"/><path d="M7 11.8c.8 1.2 2 1.7 3 1.7s2.2-.5 3-1.7"/><circle cx="7.5" cy="8.2" r=".7" fill="currentColor"/><circle cx="12.5" cy="8.2" r=".7" fill="currentColor"/>',
    edit: '<path d="M12.8 3.6l3.6 3.6L6.6 17H3v-3.6l9.8-9.8z"/><path d="M11 5.4l3.6 3.6"/>',
    archive: '<rect x="2.5" y="3.5" width="15" height="3.5" rx="1"/><path d="M4 7v8.5a1.5 1.5 0 001.5 1.5h9a1.5 1.5 0 001.5-1.5V7"/><path d="M8.2 10.8h3.6"/>',
    trash: '<path d="M3.5 5.5h13M7.5 5.5V3.8a1 1 0 011-1h3a1 1 0 011 1v1.7M5.5 5.5l.8 10.5a1.5 1.5 0 001.5 1.4h4.4a1.5 1.5 0 001.5-1.4l.8-10.5"/>',
    bell: '<path d="M10 3a4.5 4.5 0 00-4.5 4.5c0 4.2-1.8 5.5-1.8 5.5h12.6s-1.8-1.3-1.8-5.5A4.5 4.5 0 0010 3z"/><path d="M8.5 15.5a1.8 1.8 0 003 0"/>',
    paperclip: '<path d="M14.5 9.5l-5.6 5.6a3.5 3.5 0 01-5-5l6.2-6.2a2.3 2.3 0 013.2 3.2l-6 6a1.1 1.1 0 01-1.6-1.6l5.3-5.3"/>',
    phone: '<path d="M4.2 3.5h2.6l1.2 3-1.6 1.2a10.5 10.5 0 005.9 5.9l1.2-1.6 3 1.2v2.6a1.5 1.5 0 01-1.6 1.5A13.5 13.5 0 012.7 5.1 1.5 1.5 0 014.2 3.5z"/>',
    video: '<rect x="2.5" y="5" width="10.5" height="10" rx="2"/><path d="M13 8.5l4.5-2.5v8L13 11.5z"/>',
    back: '<path d="M13 4.5L7.5 10l5.5 5.5"/>',
    send: '<path d="M3 10l14-6.5L13.5 17l-3.2-4.5L3 10z"/><path d="M17 3.5L10.3 12.5"/>',
    more: '<circle cx="10" cy="4.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="10" cy="15.5" r="1.2" fill="currentColor" stroke="none"/>',
    plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    chat: '<path d="M4 5.5A2.5 2.5 0 016.5 3h7A2.5 2.5 0 0116 5.5v5a2.5 2.5 0 01-2.5 2.5H9l-3.8 3v-3H6.5A2.5 2.5 0 014 10.5v-5z"/>',
    shieldCheck: '<path d="M10 2.5l6 2.5v4.5c0 4-2.6 6.6-6 8-3.4-1.4-6-4-6-8V5l6-2.5z"/><path d="M7.3 10.2l1.8 1.8 3.6-3.8"/>',
    camera: '<path d="M3 7.5A2 2 0 015 5.5h1.7l1.1-1.5h4.4l1.1 1.5H15a2 2 0 012 2V15a2 2 0 01-2 2H5a2 2 0 01-2-2V7.5z"/><circle cx="10" cy="11" r="2.6"/>',
    volume: '<path d="M3.5 8v4h3l4 3.5v-11L6.5 8h-3z"/><path d="M13.5 7.5a3.5 3.5 0 010 5M15.8 5.3a6.5 6.5 0 010 9.4"/>',
    volumeOff: '<path d="M3.5 8v4h3l4 3.5v-11L6.5 8h-3z"/><path d="M13.5 8l4 4M17.5 8l-4 4"/>',
    fingerprint: '<path d="M6 10.5a4 4 0 018 0c0 2.5-.5 4.7-1.6 6.2"/><path d="M8.5 10.5a1.5 1.5 0 013 0c0 2-.5 3.8-1.3 5.2"/><path d="M4 9.5A6 6 0 0116 9.5c0 2.2-.3 4.2-1 5.8"/><path d="M6.2 14.5c-.2.8-.6 1.6-1 2.2"/>',
    mic: '<rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M5 9.5a5 5 0 0010 0M10 14.5V17.5M7.5 17.5h5"/>',
    play: '<polygon points="6.5,4.5 16,10 6.5,15.5" fill="currentColor" stroke="none"/>',
    pause: '<rect x="5.5" y="4.5" width="3.2" height="11" rx="1" fill="currentColor" stroke="none"/><rect x="11.3" y="4.5" width="3.2" height="11" rx="1" fill="currentColor" stroke="none"/>',
    search: '<circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2L17 17"/>',
    timer: '<circle cx="10" cy="11" r="6.2"/><path d="M10 7.8V11l2.2 1.6M8 2.8h4"/>',
    qr: '<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="12" y="3" width="5" height="5" rx="1"/><rect x="3" y="12" width="5" height="5" rx="1"/><path d="M12 12h2v2h-2zM15.5 12H17v2h-1.5zM12 15.5h2V17h-2zM15.5 15.5H17V17h-1.5z"/>',
    checkDouble: '<path d="M2.2 10.6l3.2 3.2L12.2 7"/><path d="M7.6 10.6l3.2 3.2L17.8 7"/>',
    users: '<circle cx="7.5" cy="7.5" r="2.7"/><path d="M2.8 15.8c.4-2.4 2.2-3.8 4.7-3.8s4.3 1.4 4.7 3.8"/><circle cx="13.8" cy="8.2" r="2.1"/><path d="M12.6 12.2c1.9.3 3.4 1.5 3.8 3.6"/>',
    screenShare: '<rect x="2.5" y="4" width="15" height="10" rx="2"/><path d="M7 17h6M10 14v3M10 11.2V6.8M7.8 9L10 6.8 12.2 9"/>',
    screenShareOff: '<rect x="2.5" y="4" width="15" height="10" rx="2"/><path d="M7 17h6M10 14v3M3 3l14 14"/>',
    atSign: '<circle cx="10" cy="10" r="2.8"/><path d="M12.8 10v.8a2 2 0 004 0V10a6.8 6.8 0 10-2.6 5.4"/>',
    mailUnread: '<rect x="2.5" y="5" width="15" height="10.5" rx="2"/><path d="M3.5 6l6.5 4.8L16.5 6"/>',
    chevronRight: '<path d="M7.5 4.5L13 10l-5.5 5.5"/>',
    palette: '<path d="M10 3a7 7 0 100 14h1.3a1.7 1.7 0 001.2-2.9 1.5 1.5 0 011.1-2.5H15a2 2 0 002-2A6.6 6.6 0 0010 3z"/><circle cx="7" cy="8.5" r=".9" fill="currentColor" stroke="none"/><circle cx="10" cy="6.5" r=".9" fill="currentColor" stroke="none"/><circle cx="13" cy="8.5" r=".9" fill="currentColor" stroke="none"/>',
    ban: '<circle cx="10" cy="10" r="7"/><path d="M5.2 5.2l9.6 9.6"/>',
    image: '<rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.2" cy="8" r="1.2"/><path d="M4 14l3.8-3.8 2.8 2.6 2.2-2 3.2 3.2"/>',
    link: '<path d="M8.5 11.5l3-3"/><path d="M7.2 13.8a3 3 0 010-4.2l1.6-1.6a3 3 0 014.2 0"/><path d="M12.8 6.2a3 3 0 010 4.2l-1.6 1.6a3 3 0 01-4.2 0"/>',
    noiseCancel: '<path d="M3 10h2M6.5 7v6M10 4.5v11M13.5 7v6M17 10h0"/><circle cx="16.2" cy="5.2" r="2.2"/>',
    flame: '<path d="M10.4 2.6c.4 2.4-1.2 3.8-2.2 5-.9 1-1.7 2.2-1.7 3.8a3.8 3.8 0 007.6 0c0-2.1-1.3-3.5-2-4.6-.4-.6-.6-1.3-.3-2.2 1.8 1.2 4.2 3.5 4.2 7a6 6 0 11-12 0c0-3.3 2.5-6.2 6.4-9z"/>',
    barChart: '<path d="M4 16V9M10 16V4M16 16v-5M2.5 16h15"/>',
    fileText: '<path d="M5.5 2.5h6l4 4v11a1.2 1.2 0 01-1.2 1.2H5.5a1.2 1.2 0 01-1.2-1.2V3.7a1.2 1.2 0 011.2-1.2z"/><path d="M11.5 2.5v4h4M7 10.5h6M7 13.5h4.2"/>',
    download: '<path d="M10 3v9.5M6.2 9l3.8 3.8L13.8 9M3.5 16h13"/>',
    eyeOff: '<path d="M2.5 10s2.8-4.5 7.5-4.5c1.5 0 2.8.4 3.9 1.1M17.5 10s-2.8 4.5-7.5 4.5c-1.5 0-2.8-.4-3.9-1.1"/><path d="M3 3l14 14"/>',
    clock: '<circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.2l2.8 1.6"/>',
    sparkles: '<path d="M10 2.5l1.4 3.6L15 7.5l-3.6 1.4L10 12.5l-1.4-3.6L5 7.5l3.6-1.4L10 2.5z"/><path d="M15.5 12.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z"/>',
    vault: '<rect x="3" y="3.5" width="14" height="13" rx="2.4"/><circle cx="10" cy="10" r="2.8"/><path d="M10 7.2V6M10 14v-1.2M7.2 10H6M14 10h-1.2"/>',
    voiceMod: '<path d="M4 8v4M7 5.5v9M10 3.5v13M13 6.5v7M16 8.5v3"/>',
  };
  return `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || ''}</svg>`;
}

export function countdownRing(id: string): string {
  return `<svg class="ring" id="${id}" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
  <circle class="track" cx="23" cy="23" r="19" fill="none" stroke-width="4"/>
  <circle class="prog" cx="23" cy="23" r="19" fill="none" stroke-width="4" stroke-dasharray="119.4" stroke-dashoffset="0" transform="rotate(-90 23 23)"/>
</svg>`;
}

export function initialsFromIdentity(name?: string | null, email?: string | null): string {
  const source = (name || email || '?').trim();
  const parts = source.split(/[\s._@-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatShortTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}
