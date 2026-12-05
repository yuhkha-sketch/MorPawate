/**
 * Doctor / Admin PIN Configuration
 *
 * The organizer can change the default PIN here before building,
 * or update it directly inside "โหมดคุณหมอ" -> "ตั้งค่ารหัส PIN"
 * (saved as a SHA-256 hash in Firestore `appSettings/doctor`).
 */
export const DEFAULT_DOCTOR_PIN = '1234';

export const DOCTOR_SESSION_STORAGE_KEY = 'doctor_mode_unlocked_v1';

export async function hashPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  const encoder = new TextEncoder();
  const data = encoder.encode(`doctor-qa-pin::${normalized}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
