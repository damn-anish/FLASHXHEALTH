import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function calculateAge(dobString?: string): number | null {
  if (!dobString) return null;
  try {
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    const diff = Date.now() - dob.getTime();
    const ageDt = new Date(diff);
    return Math.abs(ageDt.getUTCFullYear() - 1970);
  } catch {
    return null;
  }
}

export function checkRateLimit(loginType: string, identifier: string): { allowed: boolean; remainingMs?: number } {
  if (typeof window === 'undefined') return { allowed: true };
  
  const KEY = `login_attempts_${loginType}_${identifier}`;
  const now = Date.now();
  const ONE_HOUR = 60 * 60 * 1000;
  
  const stored = localStorage.getItem(KEY);
  if (!stored) return { allowed: true };
  
  try {
    const data: { attempts: number; firstAttempt: number } = JSON.parse(stored);
    if (now - data.firstAttempt > ONE_HOUR) {
      localStorage.removeItem(KEY);
      return { allowed: true };
    }
    
    if (data.attempts >= 5) {
      return { allowed: false, remainingMs: ONE_HOUR - (now - data.firstAttempt) };
    }
  } catch (e) {
    localStorage.removeItem(KEY);
  }
  return { allowed: true };
}

export function recordFailedLogin(loginType: string, identifier: string): void {
  if (typeof window === 'undefined') return;
  
  const KEY = `login_attempts_${loginType}_${identifier}`;
  const now = Date.now();
  const ONE_HOUR = 60 * 60 * 1000;
  
  const stored = localStorage.getItem(KEY);
  let data = { attempts: 0, firstAttempt: now };
  
  if (stored) {
    try {
      data = JSON.parse(stored);
      if (now - data.firstAttempt > ONE_HOUR) {
        data = { attempts: 0, firstAttempt: now };
      }
    } catch (e) {}
  }
  
  data.attempts += 1;
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function clearFailedLogin(loginType: string, identifier: string): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(`login_attempts_${loginType}_${identifier}`);
}
