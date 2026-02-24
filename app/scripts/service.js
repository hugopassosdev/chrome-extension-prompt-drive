import { GOD_KEY_TO_PREMIUM_ACTIVATE, PREMIUM_LICENSE_DURATION_DAYS } from './constants.js';

export function generateUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // Fallback simples (não criptográfico) — Chrome moderno deve ter randomUUID.
  const s4 = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
  return `${s4()}${s4()}-${s4()}-${s4()}-${s4()}-${s4()}${s4()}${s4()}`;
}

export function isUuid(value) {
  if (typeof value !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function nowMs() {
  return Date.now();
}

export function cleanJsonText(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/^\uFEFF/, '')
    .replace(/^[\u200B-\u200D\u2060]+/, '')
    .trim();
}

export function parseJsonSafe(text) {
  const cleanText = cleanJsonText(text);
  try {
    return { ok: true, value: JSON.parse(cleanText) };
  } catch (err) {
    const head = cleanText.slice(0, 200);
    const firstCharCode = cleanText.length > 0 ? cleanText.charCodeAt(0) : null;
    return {
      ok: false,
      error: err,
      debug: { head, firstCharCode }
    };
  }
}

export async function readFileAsText(file) {
  if (!file) return '';
  return await file.text();
}

export async function copyToClipboard(text) {
  await navigator.clipboard.writeText(text);
}

export function downloadJson(filename, jsonText) {
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function openSalesLandingPage(url) {
  try {
    if (globalThis.chrome?.tabs?.create) chrome.tabs.create({ url });
    else window.open(url, '_blank', 'noopener,noreferrer');
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function validateLicenseKey(key) {
  if (typeof key !== 'string') return { ok: false };
  const trimmed = key.trim();
  if (!trimmed) return { ok: false };
  if (trimmed !== GOD_KEY_TO_PREMIUM_ACTIVATE) return { ok: false };
  const expiresAt = nowMs() + PREMIUM_LICENSE_DURATION_DAYS * 24 * 60 * 60 * 1000;
  return { ok: true, expiresAt };
}

export function ensureUniqueName(baseName, existingNames) {
  const used = new Set(existingNames);
  if (!used.has(baseName)) return baseName;
  let i = 1;
  while (used.has(`${baseName} (${i})`)) i += 1;
  return `${baseName} (${i})`;
}

