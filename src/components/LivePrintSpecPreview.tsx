'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Orientation, ParameterProduct } from '@/lib/catalogue/divisions';
import { fitTextToPlaceholder } from '@/lib/print-engine/csvMerge';

const SAMPLE_CSV_ROWS = [
  'RIDER #104 — ANANYA S.',
  'RIDER #218 — VIKRAMADITYA DESHMUKH',
  'RIDER #009 — ROHAN K.',
];

export function LivePrintSpecPreview({
  product,
  widthMm,
  heightMm,
  orientation,
  materialId,
}: {
  product: ParameterProduct;
  widthMm: number;
  heightMm: number;
  orientation: Orientation;
  materialId: string;
}) {
  const [showBleed, setShowBleed] = useState(true);
  const [showTrim, setShowTrim] = useState(true);
  const [showSafe, setShowSafe] = useState(true);
  const [csvPreview, setCsvPreview] = useState(product.supportsCsvMerge);
  const [csvIndex, setCsvIndex] = useState(0);

  const w = orientation === 'landscape' ? widthMm : heightMm;
  const h = orientation === 'landscape' ? heightMm : widthMm;
  const bleed = product.bleedMm;
  const safe = product.safeMarginMm;

  const totalW = w + bleed * 2;
  const totalH = h + bleed * 2;

  const material =
    product.materials.find((m) => m.id === materialId) ?? product.materials[0];

  const activeText = csvPreview
    ? SAMPLE_CSV_ROWS[csvIndex]
    : product.name.toUpperCase();

  const fitted = fitTextToPlaceholder(
    activeText,
    Math.max(20, w - safe * 2),
    product.fittingRules
  );

  // Convert pt to SVG user units (mm-based viewBox)
  const svgFontSize = Math.max(4, Math.min(18, fitted.fontSizePt * 0.28));

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-ink-muted)]">
          Live Blueprint · {w}×{h}mm · {material?.finish ?? 'Standard'}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: `Bleed ${bleed}mm`, active: showBleed, toggle: () => setShowBleed((v) => !v), color: 'text-red-600' },
            { label: 'Trim', active: showTrim, toggle: () => setShowTrim((v) => !v), color: 'text-[var(--color-ink)]' },
            { label: `Safe ${safe}mm`, active: showSafe, toggle: () => setShowSafe((v) => !v), color: 'text-emerald-700' },
          ].map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={g.toggle}
              className={`px-2 py-0.5 rounded border font-mono text-[10px] transition-colors ${
                g.active
                  ? `bg-[var(--color-surface-muted)] border-[var(--color-ink)]/40 ${g.color} font-semibold`
                  : 'bg-transparent border-[var(--color-border)] text-[var(--color-ink-muted)] opacity-60'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scalable SVG Blueprint */}
      <div className="w-full h-40 bg-[var(--color-bg)] rounded border border-[var(--color-border)] flex items-center justify-center p-3 overflow-hidden">
        <svg
          viewBox={`-8 -8 ${totalW + 16} ${totalH + 16}`}
          className="w-full h-full max-h-36 transition-all duration-300"
          role="img"
          aria-label={`Print specification preview for ${w} by ${h} mm`}
        >
          {/* Substrate */}
          <rect
            x={0}
            y={0}
            width={totalW}
            height={totalH}
            fill="#FFFFFF"
            rx={1.5}
          />

          {/* Bleed Box */}
          {showBleed && bleed > 0 && (
            <rect
              x={0}
              y={0}
              width={totalW}
              height={totalH}
              fill="none"
              stroke="#EF4444"
              strokeWidth={0.6}
              strokeDasharray="2 1.5"
              className="svg-draw-line"
            />
          )}

          {/* Trim Box */}
          {showTrim && (
            <rect
              x={bleed}
              y={bleed}
              width={w}
              height={h}
              fill="none"
              stroke="#121417"
              strokeWidth={0.8}
              className="svg-draw-line"
            />
          )}

          {/* Safe Zone */}
          {showSafe && (
            <rect
              x={bleed + safe}
              y={bleed + safe}
              width={Math.max(4, w - safe * 2)}
              height={Math.max(4, h - safe * 2)}
              fill="none"
              stroke="#15803D"
              strokeWidth={0.5}
              strokeDasharray="1.5 1.5"
            />
          )}

          {/* Center variable-data / title text */}
          <text
            x={totalW / 2}
            y={totalH / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#121417"
            fontSize={svgFontSize}
            fontFamily="var(--font-mono), monospace"
            fontWeight="700"
            letterSpacing={fitted.tracking}
          >
            {activeText}
          </text>
        </svg>
      </div>

      {/* CSV Variable-Data Preview Toggle */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setCsvPreview((v) => !v)}
          className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded border transition-colors ${
            csvPreview
              ? 'bg-[var(--color-forest)] text-white border-[var(--color-forest)]'
              : 'bg-[var(--color-bg)] text-[var(--color-ink-muted)] border-[var(--color-border)] hover:border-[var(--color-ink)]'
          }`}
        >
          {csvPreview ? 'CSV Merge Preview: ON' : 'CSV Merge Preview: OFF'}
        </button>

        {csvPreview && (
          <button
            type="button"
            onClick={() => setCsvIndex((i) => (i + 1) % SAMPLE_CSV_ROWS.length)}
            className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--color-accent)] hover:underline"
          >
            <RefreshCw className="w-3 h-3" />
            Next Row ({csvIndex + 1}/{SAMPLE_CSV_ROWS.length}) · {fitted.fontSizePt}pt
          </button>
        )}
      </div>
    </div>
  );
}
