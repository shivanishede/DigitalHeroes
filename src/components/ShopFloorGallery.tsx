'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, FolderOutput, Layers, X } from 'lucide-react';

interface GalleryItem {
  id: string;
  productSlug: string;
  division: string;
  title: string;
  spec: string;
  bleed: string;
  dpi: string;
  substrate: string;
  accent: string;
  label: string;
  outputFolder: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'craft-label',
    productSlug: 'custom-vinyl-labels',
    division: 'Labels & Stickers',
    title: 'Craft Brewery Waterproof Roll',
    spec: '90 × 120mm · Matte Vinyl · 3mm Bleed',
    bleed: '3.0mm',
    dpi: '300 DPI',
    substrate: 'Matte White Vinyl',
    accent: '#E04F16',
    label: 'HIMALAYAN IPA · 5.8%',
    outputFolder: 'DH-842109_labels-stickers_20261201_Output',
  },
  {
    id: 'trail-bib',
    productSlug: 'tyvek-race-bibs',
    division: 'Race & Event Numbers',
    title: 'Himalayan Trail 50K Bibs',
    spec: '210 × 150mm · Tyvek 105gsm · CSV Merge',
    bleed: '3.0mm',
    dpi: '300 DPI',
    substrate: 'DuPont Tyvek 105gsm',
    accent: '#1C3829',
    label: 'BIB #0428 · 50K',
    outputFolder: 'DH-842114_race-event-numbers_20261202_Output',
  },
  {
    id: 'mtb-plate',
    productSlug: 'mtb-handlebar-plate',
    division: 'MTB Boards',
    title: 'Enduro National Series Plate',
    spec: '185 × 195mm · 1.2mm PP · UV Ink',
    bleed: '3.0mm',
    dpi: '300 DPI',
    substrate: '1.2mm Polypropylene',
    accent: '#121417',
    label: 'ENDURO #17',
    outputFolder: 'DH-842128_mtb-boards_20261203_Output',
  },
  {
    id: 'laser-plate',
    productSlug: 'precision-laser-cut-parts',
    division: 'Laser-Cut Work',
    title: 'Anodized Control Faceplate',
    spec: '150 × 100mm · 3mm Delrin · ±0.1mm',
    bleed: '0.0mm',
    dpi: 'Vector Cut',
    substrate: '3mm Acetal / Delrin',
    accent: '#E04F16',
    label: 'PWR · AUX · CNC',
    outputFolder: 'DH-842140_laser-cut_20261204_Output',
  },
];

export function ShopFloorGallery({
  onConfigureSimilar,
}: {
  onConfigureSimilar?: (productSlug: string) => void;
}) {
  const [wireframe, setWireframe] = useState(false);
  const [activeJob, setActiveJob] = useState<GalleryItem | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-mono text-xs uppercase tracking-wider transition-colors ${
            wireframe
              ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-ink)]'
          }`}
        >
          {wireframe ? <Layers className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {wireframe ? 'View: Production Spec / Wireframe' : 'View: Finished Print'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {GALLERY_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveJob(item)}
            className="text-left bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-ink)] rounded-lg p-5 space-y-3 transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          >
            <div className="h-32 rounded bg-[var(--color-bg)] border border-[var(--color-border)] flex items-center justify-center p-3 overflow-hidden">
              <svg
                viewBox="0 0 160 100"
                className="w-full h-full"
                role="img"
                aria-label={item.title}
              >
                {wireframe ? (
                  <>
                    <rect
                      x={6}
                      y={6}
                      width={148}
                      height={88}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth={1}
                      strokeDasharray="3 2"
                    />
                    <rect
                      x={12}
                      y={12}
                      width={136}
                      height={76}
                      fill="#FFFFFF"
                      stroke="#121417"
                      strokeWidth={1.2}
                    />
                    <rect
                      x={18}
                      y={18}
                      width={124}
                      height={64}
                      fill="none"
                      stroke="#15803D"
                      strokeWidth={0.8}
                      strokeDasharray="2 2"
                    />
                    <text
                      x={80}
                      y={46}
                      textAnchor="middle"
                      fontSize={8}
                      fontFamily="var(--font-mono), monospace"
                      fill="#121417"
                      fontWeight="700"
                    >
                      {item.dpi} · BLEED {item.bleed}
                    </text>
                    <text
                      x={80}
                      y={60}
                      textAnchor="middle"
                      fontSize={7}
                      fontFamily="var(--font-mono), monospace"
                      fill="#555A64"
                    >
                      {item.substrate}
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={12}
                      y={12}
                      width={136}
                      height={76}
                      rx={4}
                      fill={item.accent}
                    />
                    <rect
                      x={18}
                      y={18}
                      width={124}
                      height={64}
                      rx={2}
                      fill="none"
                      stroke="rgba(255,255,255,0.3)"
                      strokeWidth={1}
                    />
                    <text
                      x={80}
                      y={53}
                      textAnchor="middle"
                      fontSize={10}
                      fontFamily="var(--font-mono), monospace"
                      fill="#FFFFFF"
                      fontWeight="700"
                    >
                      {item.label}
                    </text>
                  </>
                )}
              </svg>
            </div>

            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-accent)]">
                {item.division}
              </span>
              <h3 className="font-display font-bold text-sm mt-0.5">{item.title}</h3>
              <p className="font-mono text-xs text-[var(--color-ink-muted)] mt-1">
                {item.spec}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Job Spec Modal */}
      {activeJob && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveJob(null)}
        >
          <div
            className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg max-w-lg w-full p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" /> v2 Proof Approved
                </span>
                <h3 className="font-display text-xl font-bold mt-2">
                  {activeJob.title}
                </h3>
                <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                  {activeJob.division} · {activeJob.spec}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="p-1.5 rounded border border-[var(--color-border)] hover:border-[var(--color-ink)]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-[var(--color-bg)] p-3.5 rounded border border-[var(--color-border)]">
              <div>
                <span className="text-[var(--color-ink-muted)] block">Substrate</span>
                <span className="font-semibold">{activeJob.substrate}</span>
              </div>
              <div>
                <span className="text-[var(--color-ink-muted)] block">Resolution / Bleed</span>
                <span className="font-semibold">
                  {activeJob.dpi} · {activeJob.bleed}
                </span>
              </div>
              <div className="col-span-2 pt-1 border-t border-[var(--color-border)]">
                <span className="text-[var(--color-ink-muted)] flex items-center gap-1">
                  <FolderOutput className="w-3.5 h-3.5" /> Production Output
                </span>
                <span className="font-semibold text-[var(--color-forest)] break-all">
                  {activeJob.outputFolder}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="px-4 py-2 rounded border border-[var(--color-border)] text-xs font-mono"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const slug = activeJob.productSlug;
                  setActiveJob(null);
                  onConfigureSimilar?.(slug);
                  document
                    .getElementById('calculator')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-xs font-semibold"
              >
                Configure Similar Job
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
