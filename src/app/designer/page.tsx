import { WebToPrintDesigner } from '@/components/designer/WebToPrintDesigner';

export default function DesignerPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
          § 06 · Web-to-Print Designer
        </span>
        <h1 className="font-display text-3xl font-bold mt-1">
          Design inside the lines.
        </h1>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          All elements are strictly constrained to the printable safe zone.
        </p>
      </div>
      <WebToPrintDesigner />
    </div>
  );
}
