'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import { getBrowserClient } from '../lib/pocketbase-client';
import { useAuth } from '../lib/useAuth';
import { useQueryParams } from '../lib/useQueryParams';

type Mode = 'signin' | 'register';

/** Only same-site relative paths, so ?next= can't redirect off-site. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard';
}

export default function Account() {
  const [params] = useQueryParams();
  const router = useRouter();
  const { user, ready, isAdmin, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'register' ? 'register' : 'signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = safeNext(params.get('next'));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') ?? '').trim();
    const password = String(f.get('password') ?? '');
    const name = String(f.get('name') ?? '').trim();
    const pb = getBrowserClient();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'register') {
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
        // `role` is never sent: the server defaults it to "student" and rejects client-set roles.
        await pb.collection('users').create({ email, password, passwordConfirm: password, name, emailVisibility: false });
      }
      await pb.collection('users').authWithPassword(email, password);
      router.push(next);
      router.refresh();
    } catch (err) {
      const pbErr = err as { status?: number; response?: { data?: Record<string, { message?: string }> } };
      const field = Object.entries(pbErr.response?.data ?? {})[0];
      setError(
        field
          ? `${field[0]}: ${field[1]?.message ?? 'invalid'}`
          : pbErr.status === 400 && mode === 'signin'
            ? 'Invalid email or password.'
            : err instanceof Error
              ? err.message
              : 'Something went wrong.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (ready && user) {
    return (
      <div className="container auth-wrap">
        <div className="card auth-card">
          <Logo />
          <h1>You’re signed in</h1>
          <p>{user.email}</p>
          <div className="form">
            <Link href={isAdmin ? '/admin' : '/dashboard'} className="btn btn-primary btn-lg btn-block">
              <Icon name={isAdmin ? 'layout' : 'trophy'} /> {isAdmin ? 'Open Teacher Studio' : 'Go to my dashboard'}
            </Link>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => signOut()}>
              <Icon name="logout" /> Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-wrap">
      <div className="card auth-card">
        <Logo />
        <h1>{mode === 'register' ? 'Create your student account' : 'Student sign-in'}</h1>
        <p>Save your game scores, track completed lessons and access unlocked courses.</p>
        <div className="tabs" role="tablist" aria-label="Account" style={{ marginBottom: 16 }}>
          {(['signin', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={`tab${mode === m ? ' active' : ''}`}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
            >
              {m === 'signin' ? 'Sign in' : 'Register'}
            </button>
          ))}
        </div>
        <form className="form" onSubmit={onSubmit}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="acc-name">Your name</label>
              <input id="acc-name" name="name" type="text" autoComplete="name" maxLength={80} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="acc-email">Email</label>
            <input id="acc-email" name="email" type="email" autoComplete="username" required />
          </div>
          <div className="field">
            <label htmlFor="acc-password">Password</label>
            <input
              id="acc-password"
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              minLength={mode === 'register' ? 8 : undefined}
              required
            />
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
          <Link href="/admin" className="hint center">Teacher? Sign in to the Studio →</Link>
        </form>
      </div>
    </div>
  );
}
