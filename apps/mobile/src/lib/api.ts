import Constants from 'expo-constants';

import type { components } from './api-types';

export type Health = components['schemas']['HealthResponse'];

const TIMEOUT_MS = 8000;

/**
 * The live app uses EXPO_PUBLIC_API_URL. While developing, the phone already knows
 * your PC's address because Expo sent the app from there, so the backend is on the same PC.
 */
function findApiUrl(): string | null {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured;
  const pc = Constants.expoConfig?.hostUri?.split(':')[0];
  if (pc) return `http://${pc}:8000`;
  return __DEV__ ? 'http://localhost:8000' : null;
}

export const apiUrl = findApiUrl();

export async function getHealth(): Promise<Health> {
  if (!apiUrl) throw new Error('EXPO_PUBLIC_API_URL is not set.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${apiUrl}/api/v1/health`, { signal: controller.signal });
    if (!response.ok) throw new Error(`The backend answered with error ${response.status}.`);
    return (await response.json()) as Health;
  } finally {
    clearTimeout(timer);
  }
}
