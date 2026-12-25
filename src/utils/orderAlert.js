let sharedAudioCtx = null;

export const DEFAULT_DINE_IN_SOUND_TONE = 'counter-bell';
export const DEFAULT_OUTSIDE_SOUND_TONE = 'outside-doorbell';

/**
 * Returns true when an order was placed from outside the café premises
 * (Takeaway with insideBillMart === false, or any non-Dine-In order not marked inside).
 */
export function isOutsideCafeOrder(order) {
  if (!order) return false;
  if (order.insideBillMart === false) return true;
  if (order.insideBillMart === true) return false;
  return !String(order.orderType || '')
    .trim()
    .toLowerCase()
    .startsWith('dine-in');
}

/**
 * Returns the dedicated sound tone id for an in-café or outside-café order.
 */
export function getToneForOrder(order) {
  return isOutsideCafeOrder(order)
    ? DEFAULT_OUTSIDE_SOUND_TONE
    : DEFAULT_DINE_IN_SOUND_TONE;
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function createMasterBus(ctx) {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, ctx.currentTime);
  compressor.knee.setValueAtTime(18, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  compressor.release.setValueAtTime(0.15, ctx.currentTime);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.95, ctx.currentTime);

  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);
  return compressor;
}

/**
 * Unlocks or resumes the shared Web Audio context after a user interaction
 * so incoming real-time orders can play sound without autoplay blocking.
 */
export async function unlockOrderAudio() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

function playMetallicBell(ctx, dest, startTime, baseFreq = 1318.5) {
  const partials = [
    { freq: baseFreq, gain: 0.7, dur: 0.9 },
    { freq: baseFreq * 2.0, gain: 0.45, dur: 0.65 },
    { freq: baseFreq * 2.76, gain: 0.35, dur: 0.45 },
    { freq: baseFreq * 4.07, gain: 0.25, dur: 0.25 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, startTime);
    env.gain.setValueAtTime(0.001, startTime);
    env.gain.exponentialRampToValueAtTime(p.gain, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + p.dur);
    osc.connect(env);
    env.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + p.dur + 0.02);
  }
}

function playSoundPattern(ctx, dest, toneId) {
  const now = ctx.currentTime;

  if (toneId === DEFAULT_OUTSIDE_SOUND_TONE) {
    // Resonant front-doorbell "DING-DONG! ... DING-DONG!" for outside orders
    for (let cycle = 0; cycle < 2; cycle += 1) {
      const base = now + cycle * 0.72;
      playMetallicBell(ctx, dest, base, 880.0);
      playMetallicBell(ctx, dest, base + 0.26, 659.25);
    }
    return 1650;
  }

  // Sharp double counter service bell ("DING! ... DING!") for in-café / dine-in orders
  playMetallicBell(ctx, dest, now, 1318.5);
  playMetallicBell(ctx, dest, now + 0.36, 1318.5);
  return 1250;
}

/**
 * Plays the selected café order alert tone and triggers subtle mobile vibration.
 */
export async function playOrderBell(toneId = DEFAULT_DINE_IN_SOUND_TONE) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return { played: false, durationMs: 0 };
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') return { played: false, durationMs: 0 };

    const dest = createMasterBus(ctx);
    const durationMs = playSoundPattern(ctx, dest, toneId);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([220, 90, 220]);
    }
    return { played: true, durationMs };
  } catch {
    return { played: false, durationMs: 0 };
  }
}

/**
 * Speaks a short spoken hint distinguishing In-Café / Dine-In vs. Outside Café orders.
 */
export function announceNewOrder(order) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (!synth) return;

    const outside = isOutsideCafeOrder(order);
    const customer = order?.customerName?.trim();
    const tableMatch = String(order?.orderType || '').match(/table\s+([^)]+)/i);
    const tableLabel = tableMatch?.[1]?.trim().replace(/^table\s+/i, '');

    let prefix;
    if (outside) {
      prefix = 'New outside takeaway order';
    } else if (tableLabel) {
      prefix = `New dine-in order for table ${tableLabel}`;
    } else if (order?.insideBillMart === true) {
      prefix = 'New inside premises order';
    } else {
      prefix = 'New dine-in order';
    }

    const message = customer ? `${prefix} from ${customer}` : `${prefix} received`;

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 1.02;
    utterance.pitch = 1.05;
    utterance.volume = 1;
    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis failures on unsupported devices
  }
}

/**
 * Plays the order alert sound and optionally follows with a spoken announcement.
 */
export async function triggerOrderAlert(
  order,
  { voiceEnabled = false, toneId = getToneForOrder(order) } = {}
) {
  const { played, durationMs } = await playOrderBell(toneId);
  if (voiceEnabled) {
    setTimeout(() => {
      announceNewOrder(order);
    }, Math.max(700, durationMs));
  }
  return played;
}

export function isBrowserNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

/**
 * Requests browser notification permission from a user interaction.
 */
export async function requestNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission || 'default';
  }
}

function buildOrderNotificationContent(order, { cafeName = '', currency = '₹' } = {}) {
  const outside = isOutsideCafeOrder(order);
  const tableMatch = String(order?.orderType || '').match(/table\s+([^)]+)/i);
  const tableLabel = tableMatch?.[1]?.trim().replace(/^table\s+/i, '');

  let title;
  if (outside) {
    title = 'New Outside Takeaway Order';
  } else if (tableLabel) {
    title = `New Dine-In Order (Table ${tableLabel})`;
  } else if (order?.insideBillMart === true) {
    title = 'New Inside Premises Order';
  } else {
    title = 'New Dine-In Order';
  }

  if (cafeName) {
    title = `${title} • ${cafeName}`;
  }

  const parts = [];
  if (order?.orderId) parts.push(order.orderId);
  if (order?.customerName?.trim()) parts.push(order.customerName.trim());
  if (Number(order?.total) > 0) parts.push(`${currency}${Number(order.total)}`);

  const itemsText = Array.isArray(order?.items)
    ? order.items
        .slice(0, 3)
        .map((i) => `${i.quantity}x ${i.name}`)
        .join(', ')
    : '';
  const locationText =
    outside && order?.customerLocation?.trim()
      ? `Location: ${order.customerLocation.trim()}`
      : '';

  const lines = [parts.join(' • '), itemsText, locationText].filter(Boolean);
  return {
    title,
    body: lines.join('\n') || 'Tap to view order details in Admin.',
  };
}

/**
 * Displays a confirmation notification when desktop alerts are enabled.
 */
export function showAlertsEnabledNotification(cafeName = '') {
  if (!isBrowserNotificationSupported() || window.Notification.permission !== 'granted') {
    return null;
  }
  try {
    const title = cafeName
      ? `Desktop Alerts Enabled • ${cafeName}`
      : 'Desktop Alerts Enabled';
    return new window.Notification(title, {
      body: 'Live Dine-In and Outside Takeaway order notifications will appear here.',
      icon: '/favicon.png',
      badge: '/favicon-32x32.png',
      tag: 'rcx-alerts-enabled',
    });
  } catch {
    return null;
  }
}

/**
 * Displays a native browser/OS desktop notification for an incoming order.
 */
export function showOrderNotification(
  order,
  { cafeName = '', currency = '₹', onClick } = {}
) {
  if (!isBrowserNotificationSupported() || window.Notification.permission !== 'granted') {
    return null;
  }

  try {
    const { title, body } = buildOrderNotificationContent(order, { cafeName, currency });
    const notification = new window.Notification(title, {
      body,
      icon: '/favicon.png',
      badge: '/favicon-32x32.png',
      tag: order?.id ? `rcx-order-${order.id}` : 'rcx-order-alert',
      renotify: true,
      requireInteraction: true,
    });

    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus restrictions
      }
      notification.close();
      onClick?.();
    };

    return notification;
  } catch {
    return null;
  }
}
