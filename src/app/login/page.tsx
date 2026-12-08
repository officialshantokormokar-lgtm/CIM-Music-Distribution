
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Login() {
  const [email, E] = useState('');
  const [password, P] = useState('');
  const [role, R] = useState('artist');
  const [msg, M] = useState('');
  const [busy, B] = useState(false);

  const router = useRouter();

  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    B(true);
    M('');

    try {
      const sb = supabaseBrowser();

      const { data, error } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        M('Login failed: ' + error.message);
        return;
      }

      if (!data.user) {
        M('Login failed: User information not found.');
        return;
      }

      const { data: profile, error: profileError } = await sb
        .from('profiles')
        .select('id, role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) {
        M('Profile database error: ' + profileError.message);
        return;
      }

      if (!profile) {
        M('Profile missing for this Auth User ID.');
        return;
      }

      if (profile.role !== role) {
        M(`This account is not registered as ${role}. Choose the correct login type.`);
        return;
      }

      router.replace(role === 'admin' ? '/admin' : '/dashboard');
      router.refresh();

    } catch (error) {
      M(error instanceof Error ? error.message : 'Unexpected login error.');
    } finally {
      B(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <form onSubmit={go} className="glass rounded-3xl p-8">
        <h1 className="mb-2 text-3xl font-bold">Sign in</h1>

        <p className="mb-5 text-sm text-slate-500">
          Choose your account type before signing in.
        </p>

        <label className="mb-3 block text-sm">
          Login as
          <select
            className="field mt-1"
            value={role}
            onChange={(e) => R(e.target.value)}
          >
            <option value="artist">Artist</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        <input
          className="field mb-3"
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => E(e.target.value)}
          required
        />

        <input
          className="field mb-4"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => P(e.target.value)}
          required
        />

        <button className="btn w-full" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>

        {msg && (
          <p className="mt-3 break-words text-sm text-red-600">
            {msg}
          </p>
        )}

        <p className="mt-5 text-sm">
          New artist?{' '}
          <Link className="text-violet-700" href="/signup">
            Create account
          </Link>
        </p>
      </form>
    </main>
  );
}
