/**
 * Real browser HTTP client for the Raspberry Pi Pico W firmware (`pico_w/main.py`).
 * Matches the verified endpoints: /status, /data, /live_raw, /start, /stop, /capture, /reset.
 */

export const DEFAULT_PICO_IP = '10.190.9.190';
export const PICO_IP_STORAGE_KEY = 'mpds_pico_ip';

export interface PicoStatus {
  state?: string;
  running?: boolean;
  rssi?: number;
  free_ram?: number;
  free_flash?: number;
  max_capture_s?: number;
  adxl_ok?: boolean;
  motor_on?: boolean;
  files?: string[];
  ip?: string;
  [key: string]: unknown;
}

export interface PicoLiveSample {
  timestampMs: number;
  current_a: number;
  amag_g: number;
  ax_g: number;
  ay_g: number;
  az_g: number;
  motor_on: boolean;
}

export interface PicoCaptureResult {
  csvText: string;
  filename: string;
  durationSec: number;
  requestedSec: number;
  note?: string;
}

export function normalizePicoBaseUrl(rawIp: string): string {
  const cleaned = rawIp.trim().replace(/\/+$/, '');
  if (!cleaned) return `http://${DEFAULT_PICO_IP}`;
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  return `http://${cleaned}`;
}

export function isHttpsMixedContentBlocked(baseUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.protocol === 'https:' &&
    baseUrl.toLowerCase().startsWith('http://')
  );
}

export function loadSavedPicoIp(): string {
  if (typeof window === 'undefined') return DEFAULT_PICO_IP;
  try {
    return window.localStorage.getItem(PICO_IP_STORAGE_KEY) || DEFAULT_PICO_IP;
  } catch {
    return DEFAULT_PICO_IP;
  }
}

export function savePicoIp(ip: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PICO_IP_STORAGE_KEY, ip.trim());
  } catch {
    // Ignore storage errors in private browsing
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function getPicoStatus(rawIp: string): Promise<PicoStatus> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(`${base}/status`, { method: 'GET' }, 4500);
  if (!res.ok) throw new Error(`Pico returned HTTP ${res.status} on /status`);
  return (await res.json()) as PicoStatus;
}

export async function getPicoLiveData(rawIp: string): Promise<PicoLiveSample> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(`${base}/data`, { method: 'GET' }, 4000);
  if (!res.ok) throw new Error(`Pico returned HTTP ${res.status} on /data`);
  const d = (await res.json()) as Record<string, unknown>;
  const ax = Number(d.ax_g ?? d.ax ?? 0);
  const ay = Number(d.ay_g ?? d.ay ?? 0);
  const az = Number(d.az_g ?? d.az ?? 0);
  const current = Number(d.current_a ?? d.current ?? d.irms ?? 0);
  const amag = Number(
    d.amag_g ?? d.amag ?? Math.sqrt(ax * ax + ay * ay + az * az)
  );
  return {
    timestampMs: Date.now(),
    current_a: current,
    amag_g: amag,
    ax_g: ax,
    ay_g: ay,
    az_g: az,
    motor_on: Boolean(d.motor_on ?? current >= 1.0),
  };
}

export async function postPicoStart(rawIp: string): Promise<void> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(`${base}/start`, { method: 'POST' }, 4500);
  if (!res.ok) throw new Error(`Pico returned HTTP ${res.status} on /start`);
}

export async function postPicoStop(rawIp: string): Promise<void> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(`${base}/stop`, { method: 'POST' }, 4500);
  if (!res.ok) throw new Error(`Pico returned HTTP ${res.status} on /stop`);
}

export async function postPicoReset(rawIp: string): Promise<void> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(`${base}/reset`, { method: 'POST' }, 6000);
  if (!res.ok) throw new Error(`Pico returned HTTP ${res.status} on /reset`);
}

export async function postPicoCapture(
  rawIp: string,
  sec: 3 | 5
): Promise<PicoCaptureResult> {
  const base = normalizePicoBaseUrl(rawIp);
  const res = await fetchWithTimeout(
    `${base}/capture?sec=${sec}`,
    { method: 'POST' },
    35000
  );
  if (!res.ok) {
    throw new Error(`Pico returned HTTP ${res.status} on /capture?sec=${sec}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const info = (await res.json()) as Record<string, unknown>;
    const file = String(info.file ?? info.filename ?? `pico_capture_${sec}s.csv`);
    const csvRes = await fetchWithTimeout(
      `${base}/file?name=${encodeURIComponent(file)}`,
      { method: 'GET' },
      20000
    );
    if (!csvRes.ok) {
      throw new Error(`Capture saved on Pico as ${file}, but reading it failed (HTTP ${csvRes.status}).`);
    }
    const csvText = await csvRes.text();
    const actualSec = Number(info.actual_sec ?? info.sec ?? sec);
    return {
      csvText,
      filename: file,
      durationSec: actualSec,
      requestedSec: sec,
      note: actualSec < sec ? `Pico reduced capture from ${sec} s to ${actualSec} s due to free RAM.` : undefined,
    };
  }
  const csvText = await res.text();
  return {
    csvText,
    filename: `pico_capture_${sec}s.csv`,
    durationSec: sec,
    requestedSec: sec,
  };
}
