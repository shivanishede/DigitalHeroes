'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers, Ruler, Tag } from 'lucide-react';
import {
  Orientation,
  PARAMETER_PRODUCTS,
  ParameterProduct,
} from '@/lib/catalogue/divisions';
import { calculateDynamicPrice } from '@/lib/pricing/engine';
import { LivePrintSpecPreview } from '@/components/LivePrintSpecPreview';

export function InstantCalculator({
  initialProductSlug,
  controlledSlug,
  onSlugChange,
}: {
  initialProductSlug?: string;
  controlledSlug?: string;
  onSlugChange?: (slug: string) => void;
}) {
  const [internalSlug, setInternalSlug] = useState<string>(
    initialProductSlug ?? PARAMETER_PRODUCTS[0].slug
  );
  const selectedSlug = controlledSlug ?? internalSlug;

  const product: ParameterProduct = useMemo(
    () =>
      PARAMETER_PRODUCTS.find((p) => p.slug === selectedSlug) ??
      PARAMETER_PRODUCTS[0],
    [selectedSlug]
  );

  const [widthMm, setWidthMm] = useState<number>(product.defaultWidthMm);
  const [heightMm, setHeightMm] = useState<number>(product.defaultHeightMm);
  const [materialId, setMaterialId] = useState<string>(product.materials[0].id);
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [quantity, setQuantity] = useState<number>(100);

  useEffect(() => {
    if (!controlledSlug) return;
    const next = PARAMETER_PRODUCTS.find((p) => p.slug === controlledSlug);
    if (!next) return;
    setWidthMm(next.defaultWidthMm);
    setHeightMm(next.defaultHeightMm);
    setMaterialId(next.materials[0].id);
  }, [controlledSlug]);

  const handleProductChange = (slug: string) => {
    const next = PARAMETER_PRODUCTS.find((p) => p.slug === slug);
    if (!next) return;
    if (onSlugChange) {
      onSlugChange(slug);
    } else {
      setInternalSlug(slug);
    }
    setWidthMm(next.defaultWidthMm);
    setHeightMm(next.defaultHeightMm);
    setMaterialId(next.materials[0].id);
  };

  const pricing = useMemo(
    () =>
      calculateDynamicPrice({
        product,
        widthMm,
        heightMm,
        materialId,
        orientation,
        quantity,
      }),
    [product, widthMm, heightMm, materialId, orientation, quantity]
  );

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-[var(--color-accent)]" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">
            Instant Parameter Pricing Engine
          </span>
        </div>
        <span className="font-mono text-xs text-[var(--color-ink-muted)]">
          Bleed: {product.bleedMm}mm · Safe: {product.safeMarginMm}mm · {product.dpi} DPI
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="lg:col-span-7 p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-[var(--color-border)]">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
              1. Product Division
            </label>
            <select
              value={product.slug}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-medium focus:outline-none focus:border-[var(--color-ink)]"
            >
              {PARAMETER_PRODUCTS.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
                Width ({product.minWidthMm}–{product.maxWidthMm} mm)
              </label>
              <input
                type="number"
                min={product.minWidthMm}
                max={product.maxWidthMm}
                value={widthMm}
                onChange={(e) => setWidthMm(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-sm focus:outline-none focus:border-[var(--color-ink)]"
              />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
                Height ({product.minHeightMm}–{product.maxHeightMm} mm)
              </label>
              <input
                type="number"
                min={product.minHeightMm}
                max={product.maxHeightMm}
                value={heightMm}
                onChange={(e) => setHeightMm(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-sm focus:outline-none focus:border-[var(--color-ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
                Material / Substrate
              </label>
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
              >
                {product.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.finish})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
                Orientation
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['landscape', 'portrait'] as Orientation[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOrientation(o)}
                    className={`py-2 px-3 rounded border text-xs font-mono uppercase tracking-wider transition-colors ${
                      orientation === o
                        ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                        : 'bg-[var(--color-bg)] text-[var(--color-ink-muted)] border-[var(--color-border)] hover:border-[var(--color-ink)]'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">
                Quantity
              </label>
              {pricing.discountPercent > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--color-success)]">
                  <Tag className="w-3 h-3" />
                  {pricing.discountPercent}% Volume Discount Applied
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[25, 50, 100, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(preset)}
                  className={`px-3 py-1.5 rounded border font-mono text-xs transition-colors ${
                    quantity === preset
                      ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                      : 'bg-[var(--color-bg)] border-[var(--color-border)] hover:border-[var(--color-ink)]'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-24 px-3 py-1.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-xs focus:outline-none focus:border-[var(--color-ink)]"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Quote Summary */}
        <div className="lg:col-span-5 p-6 bg-[var(--color-bg)]/60 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">
                Live Estimate
              </span>
              <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                {pricing.areaSqCm} cm² / unit
              </span>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--color-ink-muted)]">Unit Price</span>
                <span className="font-mono font-medium">
                  ₹{pricing.discountedUnitPrice.toFixed(2)}
                  {pricing.discountPercent > 0 && (
                    <span className="ml-2 line-through text-xs text-[var(--color-ink-muted)]">
                      ₹{pricing.baseUnitPrice.toFixed(2)}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-ink-muted)]">Setup & Pre-Press</span>
                <span className="font-mono font-medium">₹{pricing.setupFee.toFixed(2)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-[var(--color-success)]">
                  <span>Volume Savings</span>
                  <span className="font-mono font-medium">
                    -₹{pricing.discountAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--color-ink-muted)]">GST / VAT (18%)</span>
                <span className="font-mono font-medium">₹{pricing.taxAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 flex items-baseline justify-between">
              <span className="font-display font-bold text-base">Total (Tax Incl.)</span>
              <span className="font-mono font-bold text-2xl text-[var(--color-ink)] tabular-nums transition-all duration-200">
                ₹{pricing.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <LivePrintSpecPreview
              product={product}
              widthMm={widthMm}
              heightMm={heightMm}
              orientation={orientation}
              materialId={materialId}
            />

            {product.supportsCsvMerge && (
              <div className="flex items-start gap-2 p-3 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-xs text-[var(--color-ink-muted)]">
                <Layers className="w-4 h-4 text-[var(--color-forest)] shrink-0 mt-0.5" />
                <span>
                  Supports <strong>CSV Variable-Data Merge</strong> with automatic
                  shrink-to-fit rules.
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <Link
              href={`/login?redirect=/dashboard`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold text-sm transition-colors"
            >
              Launch Designer & Order
              <ArrowRight className="w-4 h-4" />
            </Link>
            <p className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[var(--color-ink-muted)]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-forest)]" />
              Per-order checkout · Xero-ready invoicing
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
