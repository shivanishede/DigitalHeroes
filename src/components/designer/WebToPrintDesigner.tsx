'use client';

import { useMemo, useState } from 'react';
import {
  Eye,
  FileUp,
  ImagePlus,
  Layers,
  Lock,
  RotateCw,
  Save,
  Trash2,
  Type,
} from 'lucide-react';
import {
  Orientation,
  PARAMETER_PRODUCTS,
  ParameterProduct,
} from '@/lib/catalogue/divisions';

export interface CanvasElement {
  id: string;
  type: 'text' | 'logo';
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotation: number;
  text?: string;
  fontFamily?: string;
  fontSizePt?: number;
  color?: string;
  imageUrl?: string;
}

const FONTS = ['Space Grotesk', 'Inter', 'JetBrains Mono', 'Georgia'];
const ACCEPTED_ARTWORK = '.pdf,.svg,.ai,.png';

export function WebToPrintDesigner({
  initialSlug,
}: {
  initialSlug?: string;
}) {
  const [productSlug, setProductSlug] = useState(
    initialSlug ?? PARAMETER_PRODUCTS[0].slug
  );
  const product: ParameterProduct = useMemo(
    () =>
      PARAMETER_PRODUCTS.find((p) => p.slug === productSlug) ??
      PARAMETER_PRODUCTS[0],
    [productSlug]
  );

  const [widthMm, setWidthMm] = useState(product.defaultWidthMm);
  const [heightMm, setHeightMm] = useState(product.defaultHeightMm);
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [materialId, setMaterialId] = useState(product.materials[0].id);

  const [mode, setMode] = useState<'designer' | 'upload'>('designer');
  const [proofPreview, setProofPreview] = useState(false);
  const [elements, setElements] = useState<CanvasElement[]>([
    {
      id: 'el-1',
      type: 'text',
      xMm: 15,
      yMm: 20,
      widthMm: 50,
      heightMm: 14,
      rotation: 0,
      text: 'DIGITAL HEROES',
      fontFamily: 'Space Grotesk',
      fontSizePt: 18,
      color: '#121417',
    },
  ]);
  const [selectedId, setSelectedId] = useState<string | null>('el-1');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [designName, setDesignName] = useState('Untitled Print Job');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origXMm: number;
    origYMm: number;
  } | null>(null);

  const effectiveW = orientation === 'landscape' ? widthMm : heightMm;
  const effectiveH = orientation === 'landscape' ? heightMm : widthMm;
  const safe = product.safeMarginMm;

  const selectedEl = elements.find((el) => el.id === selectedId) ?? null;

  // Clamp coordinates strictly inside the printable safe zone (§06)
  const clampToSafeZone = (el: CanvasElement): CanvasElement => {
    const minX = safe;
    const minY = safe;
    const maxX = Math.max(minX, effectiveW - safe - el.widthMm);
    const maxY = Math.max(minY, effectiveH - safe - el.heightMm);
    return {
      ...el,
      xMm: Math.max(minX, Math.min(maxX, el.xMm)),
      yMm: Math.max(minY, Math.min(maxY, el.yMm)),
    };
  };

  const updateSelected = (patch: Partial<CanvasElement>) => {
    if (!selectedId) return;
    setElements((prev) =>
      prev.map((el) =>
        el.id === selectedId ? clampToSafeZone({ ...el, ...patch }) : el
      )
    );
  };

  const addTextElement = () => {
    const newEl: CanvasElement = clampToSafeZone({
      id: `el-${Date.now()}`,
      type: 'text',
      xMm: safe + 4,
      yMm: safe + 4,
      widthMm: 45,
      heightMm: 12,
      rotation: 0,
      text: 'NEW TEXT',
      fontFamily: 'Inter',
      fontSizePt: 14,
      color: '#121417',
    });
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const newEl: CanvasElement = clampToSafeZone({
      id: `logo-${Date.now()}`,
      type: 'logo',
      xMm: safe + 5,
      yMm: safe + 5,
      widthMm: 30,
      heightMm: 30,
      rotation: 0,
      imageUrl: url,
    });
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  };

  const handleFinishedArtworkUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
  };

  const handleSaveDesign = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          name: designName,
          config: {
            widthMm: effectiveW,
            heightMm: effectiveH,
            materialId,
            orientation,
            quantity: 100,
          },
          canvasState: mode === 'designer' ? elements : null,
          uploadedFilePath: mode === 'upload' ? uploadedFileName : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMessage(data.error ?? 'Sign in required to save designs.');
      } else {
        setSaveMessage('Design saved to your account.');
      }
    } catch {
      setSaveMessage('Network error while saving design.');
    } finally {
      setSaving(false);
    }
  };

  // Scale mm to px for responsive viewport display
  const pxPerMm = Math.min(460 / effectiveW, 320 / effectiveH, 3.2);
  const canvasW = effectiveW * pxPerMm;
  const canvasH = effectiveH * pxPerMm;
  const bleedPx = product.bleedMm * pxPerMm;
  const safePx = safe * pxPerMm;

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg overflow-hidden">
      {/* Top Toolbar */}
      <div className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('designer')}
            className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
              mode === 'designer'
                ? 'bg-[var(--color-ink)] text-white'
                : 'bg-[var(--color-surface)] border border-[var(--color-border)]'
            }`}
          >
            In-Browser Designer
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
              mode === 'upload'
                ? 'bg-[var(--color-ink)] text-white'
                : 'bg-[var(--color-surface)] border border-[var(--color-border)]'
            }`}
          >
            Upload Finished File
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProofPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono uppercase tracking-wider ${
              proofPreview
                ? 'bg-[var(--color-forest)] text-white border-[var(--color-forest)]'
                : 'bg-[var(--color-surface)] border-[var(--color-border)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {proofPreview ? 'Proof Mode ON' : 'Live Proof Preview'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Canvas / Upload Area */}
        <div className="lg:col-span-8 p-6 bg-[var(--color-bg)] flex flex-col items-center justify-center min-h-[420px] border-b lg:border-b-0 lg:border-r border-[var(--color-border)]">
          {mode === 'upload' ? (
            <div className="w-full max-w-md border-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)] rounded-lg p-8 text-center space-y-4">
              <FileUp className="w-8 h-8 mx-auto text-[var(--color-accent)]" />
              <div>
                <h3 className="font-display font-bold text-base">
                  Upload Print-Ready Artwork
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  Accepted formats: PDF, SVG, AI, PNG (min {product.dpi} DPI,{' '}
                  {product.bleedMm}mm bleed)
                </p>
              </div>
              <label className="inline-block cursor-pointer px-4 py-2 rounded bg-[var(--color-ink)] text-white text-xs font-mono uppercase tracking-wider">
                Select File
                <input
                  type="file"
                  accept={ACCEPTED_ARTWORK}
                  onChange={handleFinishedArtworkUpload}
                  className="hidden"
                />
              </label>
              {uploadedFileName && (
                <p className="font-mono text-xs text-[var(--color-forest)]">
                  Attached: {uploadedFileName}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 flex flex-col items-center">
              <div className="flex items-center gap-4 font-mono text-[11px] text-[var(--color-ink-muted)]">
                <span>
                  {effectiveW} × {effectiveH} mm
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--color-forest)]">
                  <Lock className="w-3 h-3" /> Safe Zone Locked ({safe}mm)
                </span>
              </div>

              {/* Bleed + Trim + Safe Zone Stage */}
              <div
                className="relative bg-white shadow-md select-none"
                style={{
                  width: canvasW + bleedPx * 2,
                  height: canvasH + bleedPx * 2,
                  padding: bleedPx,
                }}
              >
                {/* Bleed indicator */}
                {!proofPreview && product.bleedMm > 0 && (
                  <div className="absolute inset-0 border border-dashed border-red-400 pointer-events-none" />
                )}

                {/* Trim Box */}
                <div
                  className="relative w-full h-full border border-[var(--color-ink)] overflow-hidden bg-white"
                >
                  {/* Safe Zone */}
                  {!proofPreview && (
                    <div
                      className="absolute border border-dashed border-emerald-500/70 pointer-events-none"
                      style={{
                        top: safePx,
                        left: safePx,
                        right: safePx,
                        bottom: safePx,
                      }}
                    />
                  )}

                  {/* Elements */}
                  {elements.map((el) => {
                    const isSelected = el.id === selectedId && !proofPreview;
                    return (
                      <div
                        key={el.id}
                        onPointerDown={(e) => {
                          if (proofPreview) return;
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setSelectedId(el.id);
                          setDragState({
                            id: el.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origXMm: el.xMm,
                            origYMm: el.yMm,
                          });
                        }}
                        onPointerMove={(e) => {
                          if (!dragState || dragState.id !== el.id || proofPreview) return;
                          const dxMm = (e.clientX - dragState.startClientX) / pxPerMm;
                          const dyMm = (e.clientY - dragState.startClientY) / pxPerMm;
                          setElements((prev) =>
                            prev.map((item) =>
                              item.id === el.id
                                ? clampToSafeZone({
                                    ...item,
                                    xMm: dragState.origXMm + dxMm,
                                    yMm: dragState.origYMm + dyMm,
                                  })
                                : item
                            )
                          );
                        }}
                        onPointerUp={(e) => {
                          if (dragState?.id === el.id) {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                            setDragState(null);
                          }
                        }}
                        onPointerCancel={() => setDragState(null)}
                        style={{
                          position: 'absolute',
                          left: el.xMm * pxPerMm,
                          top: el.yMm * pxPerMm,
                          width: el.widthMm * pxPerMm,
                          height: el.heightMm * pxPerMm,
                          transform: `rotate(${el.rotation}deg)`,
                          cursor: proofPreview ? 'default' : dragState?.id === el.id ? 'grabbing' : 'grab',
                          touchAction: 'none',
                        }}
                        className={`flex items-center justify-center ${
                          isSelected
                            ? 'ring-2 ring-[var(--color-accent)] bg-[var(--color-accent)]/5'
                            : ''
                        }`}
                      >
                        {el.type === 'text' ? (
                          <span
                            style={{
                              fontFamily: el.fontFamily,
                              fontSize: `${(el.fontSizePt ?? 14) * (pxPerMm / 2.8)}px`,
                              color: el.color,
                              lineHeight: 1.1,
                            }}
                            className="font-bold whitespace-nowrap overflow-hidden text-ellipsis"
                          >
                            {el.text}
                          </span>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={el.imageUrl}
                            alt="Uploaded logo"
                            className="w-full h-full object-contain pointer-events-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Inspector & Save */}
        <div className="lg:col-span-4 p-5 space-y-5">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
              Product &amp; Spec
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
              className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-xs font-medium"
            >
              {PARAMETER_PRODUCTS.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {mode === 'designer' && (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addTextElement}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-[var(--color-border)] hover:border-[var(--color-ink)] text-xs font-mono"
                >
                  <Type className="w-3.5 h-3.5" /> Add Text
                </button>
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-[var(--color-border)] hover:border-[var(--color-ink)] text-xs font-mono cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" /> Add Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {selectedEl && (
                <div className="p-3.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)]">
                      Selected {selectedEl.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setElements((prev) =>
                          prev.filter((e) => e.id !== selectedEl.id)
                        );
                        setSelectedId(null);
                      }}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {selectedEl.type === 'text' && (
                    <>
                      <input
                        type="text"
                        value={selectedEl.text ?? ''}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded border border-[var(--color-border)] bg-white text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={selectedEl.fontFamily}
                          onChange={(e) =>
                            updateSelected({ fontFamily: e.target.value })
                          }
                          className="px-2 py-1.5 rounded border border-[var(--color-border)] bg-white text-xs"
                        >
                          {FONTS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                        <input
                          type="color"
                          value={selectedEl.color ?? '#121417'}
                          onChange={(e) =>
                            updateSelected({ color: e.target.value })
                          }
                          className="w-full h-8 rounded border border-[var(--color-border)] cursor-pointer"
                        />
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                    <div>
                      <span className="text-[var(--color-ink-muted)]">X (mm)</span>
                      <input
                        type="number"
                        value={Math.round(selectedEl.xMm)}
                        onChange={(e) =>
                          updateSelected({ xMm: Number(e.target.value) })
                        }
                        className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-white"
                      />
                    </div>
                    <div>
                      <span className="text-[var(--color-ink-muted)]">Y (mm)</span>
                      <input
                        type="number"
                        value={Math.round(selectedEl.yMm)}
                        onChange={(e) =>
                          updateSelected({ yMm: Number(e.target.value) })
                        }
                        className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-white"
                      />
                    </div>
                    <div>
                      <span className="text-[var(--color-ink-muted)] flex items-center gap-1">
                        <RotateCw className="w-2.5 h-2.5" /> Deg
                      </span>
                      <input
                        type="number"
                        value={selectedEl.rotation}
                        onChange={(e) =>
                          updateSelected({ rotation: Number(e.target.value) })
                        }
                        className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
            <input
              type="text"
              value={designName}
              onChange={(e) => setDesignName(e.target.value)}
              placeholder="Design name..."
              className="w-full px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-xs"
            />
            <button
              type="button"
              onClick={handleSaveDesign}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold text-xs transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Design to Account'}
            </button>
            {saveMessage && (
              <p className="font-mono text-[11px] text-[var(--color-forest)]">
                {saveMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
