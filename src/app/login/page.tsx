'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Lock } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    if (mode === 'signup') {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } else {
      const { data: authData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });
      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      const user = authData.user;
      let resolvedRole =
        (user?.app_metadata?.role as string | undefined) ??
        (user?.user_metadata?.role as string | undefined);

      if (user && resolvedRole !== 'admin') {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        if (profile?.role) {
          resolvedRole = profile.role;
        }
      }

      router.push(resolvedRole === 'admin' ? '/admin' : '/dashboard');
      router.refresh();
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--color-forest)]">
            <Lock className="w-3.5 h-3.5" />
            Account Access
          </div>
          <h1 className="font-display text-2xl font-bold">
            {mode === 'login' ? 'Sign in to Digital Heroes' : 'Create customer account'}
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Access your saved designs, active proofs, and one-click reorders.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm"
            />
          </div>

          {error && (
            <p className="text-xs font-mono text-red-600 bg-red-50 border border-red-200 rounded p-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {loading
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="border-t border-[var(--color-border)] pt-4 text-center text-xs text-[var(--color-ink-muted)]">
          {mode === 'login' ? (
            <>
              New to Digital Heroes?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                className="font-semibold text-[var(--color-ink)] underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-semibold text-[var(--color-ink)] underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
