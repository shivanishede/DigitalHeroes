'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function Navbar() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkRole = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const metaRole =
        (user.app_metadata?.role as string | undefined) ??
        (user.user_metadata?.role as string | undefined);
      if (metaRole === 'admin') {
        setIsAdmin(true);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (profile?.role === 'admin') {
        setIsAdmin(true);
      }
    };
    checkRole();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)]/80 liquid-glass-nav transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded bg-[var(--color-ink)] text-white flex items-center justify-center group-hover:bg-[var(--color-accent)] transition-colors">
            <Printer className="w-4 h-4" />
          </div>
          <div className="leading-none">
            <span className="font-display font-bold text-base tracking-tight block">
              DIGITAL HEROES
            </span>
            <span className="font-mono text-[10px] text-[var(--color-ink-muted)] uppercase tracking-widest">
              Web-to-Print
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--color-ink-muted)]">
          <Link href="/#divisions" className="hover:text-[var(--color-ink)] transition-colors">
            Divisions
          </Link>
          <Link href="/#calculator" className="hover:text-[var(--color-ink)] transition-colors">
            Instant Price
          </Link>
          <Link href="/#gallery" className="hover:text-[var(--color-ink)] transition-colors">
            Work Gallery
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded bg-[var(--color-forest)] text-white"
            >
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-medium px-3.5 py-2 rounded border border-[var(--color-border)] hover:border-[var(--color-ink)] transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/#calculator"
            className="text-sm font-semibold px-4 py-2 rounded bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
          >
            Configure Job
          </Link>
        </div>
      </div>
    </header>
  );
}
