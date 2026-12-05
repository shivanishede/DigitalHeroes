import Link from 'next/link';
import { ArrowUpRight, ShieldCheck, Terminal } from 'lucide-react';
import { HeroCyclingPhrase } from '@/components/HeroCyclingPhrase';
import { LandingInteractiveHub } from '@/components/LandingInteractiveHub';

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-20">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[var(--color-border)] pb-12">
        <div className="lg:col-span-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] font-mono text-xs uppercase tracking-wider text-[var(--color-forest)]">
            <Terminal className="w-3.5 h-3.5" />
            Six Print Divisions · One Owned Platform
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[var(--color-ink)] leading-[1.05]">
            Configure, proof, and ship{' '}
            <HeroCyclingPhrase />{' '}
            print.
          </h1>
          <p className="text-base sm:text-lg text-[var(--color-ink-muted)] max-w-2xl">
            Parameter-driven sizing, instant volume pricing, constrained in-browser
            design, and automated server-side print &amp; CSV merge output.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
          <Link
            href="#calculator"
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold text-sm transition-colors"
          >
            Calculate Instant Price
            <ArrowUpRight className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-ink-muted)] px-2">
            <ShieldCheck className="w-4 h-4 text-[var(--color-forest)]" />
            <span>No subscriptions · Pay per order</span>
          </div>
        </div>
      </section>

      <LandingInteractiveHub />
    </div>
  );
}
