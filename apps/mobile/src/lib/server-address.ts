import { ApiError } from './client';

/** Home networks use these numbers. The internet never does. */
const PART = '(25[0-5]|2[0-4]\\d|1?\\d?\\d)';
const HOME = new RegExp(
  `^((10|127)\\.${PART}|192\\.168|172\\.(1[6-9]|2\\d|3[01]))\\.${PART}\\.${PART}$|^localhost$|\\.local$`
);

const hostOf = (address: string) => address.replace(/^https?:\/\//, '').replace(/:\d+$/, '');

/** Is this a PC on the same Wi-Fi? */
export const isLocal = (address: string) => HOME.test(hostOf(address));

/**
 * Turns what somebody typed into the address of a KothaBolo server.
 * Unencrypted "http" is allowed only inside a home network, because passwords travel over it.
 */
export function readAddress(typed: string): string {
  const parts = typed
    .trim()
    .toLowerCase()
    .match(/^(?:(https?):\/\/)?([a-z0-9.-]+)(?::(\d{1,5}))?(?:\/.*)?$/);
  const [, scheme, host = '', port] = parts ?? [];
  const local = HOME.test(host);
  if (!local && !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host)) {
    throw new ApiError('bad_address', 'This is not a complete address. It looks like 192.168.1.5:8000 or name.vercel.app');
  }
  if (!local && scheme === 'http') {
    throw new ApiError('not_safe', 'An address on the internet must start with https:// to keep your password safe.');
  }
  if (local && scheme !== 'https') return `http://${host}:${port ?? 8000}`;
  return `https://${host}${port ? `:${port}` : ''}`;
}
