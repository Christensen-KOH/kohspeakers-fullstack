'use client';

import PocketBase from 'pocketbase';
import { POCKETBASE_URL } from './pocketbase-config';

let instance: PocketBase | null = null;

/**
 * Browser PocketBase client (auth, uploads, admin edits). One shared instance per tab.
 * The auth state is mirrored into the `pb_auth` cookie so server components and route
 * handlers can read it for SSR (see pocketbase-server.ts).
 */
export function getBrowserClient(): PocketBase {
  if (instance) return instance;
  const pb = new PocketBase(POCKETBASE_URL);
  pb.autoCancellation(false);
  if (typeof document !== 'undefined') {
    // Cookie wins over localStorage so a server-side sign-out is respected.
    if (document.cookie.includes('pb_auth=')) pb.authStore.loadFromCookie(document.cookie);
    const sync = () => {
      document.cookie = pb.authStore.exportToCookie({
        httpOnly: false,
        secure: location.protocol === 'https:',
        sameSite: 'Lax',
        path: '/',
      });
    };
    sync();
    pb.authStore.onChange(sync);
  }
  instance = pb;
  return pb;
}
