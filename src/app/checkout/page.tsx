'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import {
  Orientation,
  PARAMETER_PRODUCTS,
} from '@/lib/catalogue/divisions';
import { calculateDynamicPrice } from '@/lib/pricing/engine';

export default function CheckoutPage() {
  const router = useRouter();
  const [productSlug, setProductSlug] = useState(PARAMETER_PRODUCTS[0].slug);
  const product = useMemo(
    () =>
      PARAMETER_PRODUCTS.find((p) => p.slug === productSlug) ??
      PARAMETER_PRODUCTS[0],
    [productSlug]
  );

  const [widthMm, setWidthMm] = useState(product.defaultWidthMm);
  const [heightMm, setHeightMm] = useState(product.defaultHeightMm);
  const [materialId, setMaterialId] = useState(product.materials[0].id);
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [quantity, setQuantity] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: product.slug,
          config: {
            widthMm,
            heightMm,
            materialId,
            orientation,
            quantity,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Please sign in to complete your order.');
        setSubmitting(false);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error while placing order.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[var(--color-border)] pb-5">
        <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
          § 05 · Per-Order Checkout
        </span>
        <h1 className="font-display text-3xl font-bold mt-1">
          Confirm &amp; Pay Per Order
        </h1>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          No subscriptions. Xero-ready invoice generated automatically on order
          capture.
        </p>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 md:grid-cols-12 gap-8"
      >
        <div className="md:col-span-7 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Job Configuration</h2>

          <div>
            <label className="block font-mono text-xs uppercase text-[var(--color-ink-muted)] mb-1">
              Product
            </label>
            <select
              value={productSlug}
              onChange={(e) => {
                const next = PARAMETER_PRODUCTS.find(
                  (p) => p.slug === e.target.value
                );
                if (!next) return;
                setProductSlug(next.slug);
                setWidthMm(next.defaultWidthMm);
                setHeightMm(next.defaultHeightMm);
                setMaterialId(next.materials[0].id);
              }}
              className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-sm"
            >
              {PARAMETER_PRODUCTS.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-mono text-xs uppercase text-[var(--color-ink-muted)] mb-1">
                Width (mm)
              </label>
              <input
                type="number"
                value={widthMm}
                min={product.minWidthMm}
                max={product.maxWidthMm}
                onChange={(e) => setWidthMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase text-[var(--color-ink-muted)] mb-1">
                Height (mm)
              </label>
              <input
                type="number"
                value={heightMm}
                min={product.minHeightMm}
                max={product.maxHeightMm}
                onChange={(e) => setHeightMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase text-[var(--color-ink-muted)] mb-1">
                Qty
              </label>
              <input
                type="number"
                value={quantity}
                min={1}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2 text-xs font-mono text-[var(--color-forest)]">
            <ShieldCheck className="w-4 h-4" />
            <span>PCI-compliant per-order capture (Stripe-ready)</span>
          </div>
        </div>

        <div className="md:col-span-5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-6 space-y-4 h-fit">
          <h2 className="font-display font-bold text-lg">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Subtotal</span>
              <span className="font-mono">₹{pricing.subtotal.toFixed(2)}</span>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-[var(--color-success)]">
                <span>Volume Discount ({pricing.discountPercent}%)</span>
                <span className="font-mono">
                  -₹{pricing.discountAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">GST / VAT (18%)</span>
              <span className="font-mono">₹{pricing.taxAmount.toFixed(2)}</span>
            </div>
            <div className="border-t border-[var(--color-border)] pt-3 flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="font-mono">
                ₹{pricing.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs font-mono text-red-600 bg-red-50 border border-red-200 rounded p-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            <CreditCard className="w-4 h-4" />
            {submitting ? 'Processing Order...' : 'Pay & Place Order'}
          </button>
          <p className="flex items-center justify-center gap-1 text-[11px] font-mono text-[var(--color-ink-muted)]">
            <Lock className="w-3 h-3" />
            <CheckCircle2 className="w-3 h-3 text-[var(--color-forest)]" />
            Proofing starts immediately after order capture
          </p>
        </div>
      </form>
    </div>
  );
}
