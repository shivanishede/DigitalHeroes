import { FittingRules } from '@/lib/catalogue/divisions';

export interface MergedRowOutput {
  rowIndex: number;
  filename: string;
  fields: Record<
    string,
    {
      value: string;
      computedFontSizePt: number;
      tracking: number;
    }
  >;
}

/**
 * Computes fitted font size for a variable-data placeholder (§07).
 * Shrinks font size between minFontSizePt and maxFontSizePt so text fits
 * within the available placeholder width.
 */
export function fitTextToPlaceholder(
  text: string,
  placeholderWidthMm: number,
  rules: FittingRules
): { fontSizePt: number; tracking: number } {
  if (!rules.shrinkToFit || text.length === 0) {
    return { fontSizePt: rules.maxFontSizePt, tracking: rules.tracking };
  }

  // Approximate character width in mm at 1pt ≈ 0.21mm
  const maxCharsAtMaxFont = placeholderWidthMm / (rules.maxFontSizePt * 0.21);
  if (text.length <= maxCharsAtMaxFont) {
    return { fontSizePt: rules.maxFontSizePt, tracking: rules.tracking };
  }

  const ratio = maxCharsAtMaxFont / text.length;
  const scaledPt = Math.floor(rules.maxFontSizePt * ratio);
  const clampedPt = Math.max(
    rules.minFontSizePt,
    Math.min(rules.maxFontSizePt, scaledPt)
  );

  return {
    fontSizePt: clampedPt,
    tracking: clampedPt === rules.minFontSizePt ? Math.min(rules.tracking, -0.5) : rules.tracking,
  };
}

/**
 * Generates per-row variable-data merge manifests for race numbers & bulk jobs.
 */
export function mergeCsvRows(params: {
  orderNumber: string;
  rows: Record<string, string>[];
  placeholderWidthMm: number;
  rules: FittingRules;
}): MergedRowOutput[] {
  return params.rows.map((row, idx) => {
    const fields: MergedRowOutput['fields'] = {};
    for (const [key, value] of Object.entries(row)) {
      const fitted = fitTextToPlaceholder(
        String(value ?? ''),
        params.placeholderWidthMm,
        params.rules
      );
      fields[key] = {
        value: String(value ?? ''),
        computedFontSizePt: fitted.fontSizePt,
        tracking: fitted.tracking,
      };
    }

    return {
      rowIndex: idx + 1,
      filename: `${params.orderNumber}_row_${String(idx + 1).padStart(4, '0')}.pdf`,
      fields,
    };
  });
}
