'use client';

import { useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import {
  DIVISIONS,
  PARAMETER_PRODUCTS,
  ProductDivisionId,
} from '@/lib/catalogue/divisions';
import { calculateDynamicPrice } from '@/lib/pricing/engine';
import { InstantCalculator } from '@/components/InstantCalculator';
import { ShopFloorGallery } from '@/components/ShopFloorGallery';

function DivisionTechnicalSvg({ division }: { division: ProductDivisionId }) {
  switch (division) {
    case 'labels-stickers':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <rect x="6" y="6" width="68" height="28" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
          <rect x="11" y="10" width="58" height="20" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'race-event-numbers':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <rect x="8" y="5" width="64" height="30" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="14" cy="11" r="1.5" fill="currentColor" />
          <circle cx="66" cy="11" r="1.5" fill="currentColor" />
          <circle cx="14" cy="29" r="1.5" fill="currentColor" />
          <circle cx="66" cy="29" r="1.5" fill="currentColor" />
          <rect x="24" y="14" width="32" height="12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
        </svg>
      );
    case 'mtb-boards':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <path d="M18 6 L62 6 L70 18 L58 34 L22 34 L10 18 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="26" y="9" width="8" height="2.5" rx="1" fill="currentColor" />
          <rect x="46" y="9" width="8" height="2.5" rx="1" fill="currentColor" />
        </svg>
      );
    case 'stamps':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <rect x="14" y="12" width="52" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <line x1="20" y1="20" x2="60" y2="20" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2" />
        </svg>
      );
    case 'trophies':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <polygon points="28,6 52,6 58,28 22,28" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="20" y="28" width="40" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'laser-cut':
      return (
        <svg viewBox="0 0 80 40" className="w-16 h-8 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)] transition-colors">
          <rect x="10" y="6" width="60" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="24" cy="20" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="40" y="14" width="20" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function LandingInteractiveHub() {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    PARAMETER_PRODUCTS[0].slug
  );

  const handleSelectDivision = (slug: string) => {
    setSelectedSlug(slug);
    document
      .getElementById('calculator')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Equal-Weight 6-Division Product Hub (§12) */}
      <section id="divisions" className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
              § 04 · Product Divisions
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Six specialized production lines.
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DIVISIONS.map((div, idx) => {
            const product =
              PARAMETER_PRODUCTS.find((p) => p.division === div.id) ??
              PARAMETER_PRODUCTS[0];
            const isActive = selectedSlug === product.slug;
            const startingPrice = calculateDynamicPrice({
              product,
              widthMm: product.defaultWidthMm,
              heightMm: product.defaultHeightMm,
              materialId: product.materials[0].id,
              orientation: 'landscape',
              quantity: 100,
            }).discountedUnitPrice;

            return (
              <button
                key={div.id}
                type="button"
                onClick={() => handleSelectDivision(product.slug)}
                className={`group text-left bg-[var(--color-surface)] border rounded-lg p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 hover:shadow-sm focus:outline-none ${
                  isActive
                    ? 'border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]'
                    : 'border-[var(--color-border)] hover:border-[var(--color-ink)]'
                }`}
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                      0{idx + 1}
                    </span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--color-surface-muted)] text-[var(--color-forest)]">
                      From ₹{startingPrice.toFixed(2)}/ea
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-bold group-hover:text-[var(--color-accent)] transition-colors">
                      {div.name}
                    </h3>
                    <DivisionTechnicalSvg division={div.id} />
                  </div>

                  <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                    {div.shortDesc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--color-border)] w-full flex items-center justify-between text-xs font-mono uppercase tracking-wider">
                  <span>{div.specBadge}</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Instant Price Calculator (§05) */}
      <section id="calculator" className="space-y-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
            § 05 · Live Pricing
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Instant calculator. Zero quote waiting.
          </h2>
        </div>
        <InstantCalculator
          controlledSlug={selectedSlug}
          onSlugChange={setSelectedSlug}
        />
      </section>

      {/* Work Gallery (§12) */}
      <section id="gallery" className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
              § 12 · Production Archive
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Recent shop floor output.
            </h2>
          </div>
          <Sparkles className="w-5 h-5 text-[var(--color-accent)] hidden sm:block" />
        </div>

        <ShopFloorGallery onConfigureSimilar={setSelectedSlug} />
      </section>
    </>
  );
}
