'use client';

import { useEffect, useState } from 'react';
import { getBrowserClient } from './pocketbase-client';
import type { UserRecord } from './types';

/** Current PocketBase user and whether they are an admin (null while unknown / signed out). */
export function useAuth() {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const pb = getBrowserClient();
    const read = () => setUser(pb.authStore.isValid ? (pb.authStore.record as unknown as UserRecord | null) : null);
    read();
    setReady(true);
    const unsubscribe = pb.authStore.onChange(read);
    // Refresh once so a role changed on the server (e.g. promoted to admin) is picked up.
    if (pb.authStore.isValid && pb.authStore.record?.collectionName === 'users') {
      pb.collection('users').authRefresh().catch(() => pb.authStore.clear());
    }
    return unsubscribe;
  }, []);

  const isAdmin = user ? user.role === 'admin' : null;
  return { user, ready, isAdmin, signOut: () => getBrowserClient().authStore.clear() };
}
