import { Orientation, ParameterProduct } from '@/lib/catalogue/divisions';

export interface PricingInput {
  product: ParameterProduct;
  widthMm: number;
  heightMm: number;
  materialId: string;
  orientation: Orientation;
  quantity: number;
}

export interface PricingBreakdown {
  areaSqCm: number;
  baseUnitPrice: number;
  discountPercent: number;
  discountedUnitPrice: number;
  setupFee: number;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  currency: 'INR';
  appliedTierMinQty: number;
}

export const TAX_RATE = 0.18; // 18% GST/VAT

/**
 * Parameter-driven dynamic pricing engine (§04–§05).
 * Calculates live per-unit price, automatic volume discounts, and VAT/GST.
 */
export function calculateDynamicPrice(input: PricingInput): PricingBreakdown {
  const { product, widthMm, heightMm, materialId, quantity } = input;

  const clampedWidth = Math.max(product.minWidthMm, Math.min(product.maxWidthMm, widthMm));
  const clampedHeight = Math.max(product.minHeightMm, Math.min(product.maxHeightMm, heightMm));
  const safeQty = Math.max(1, Math.floor(quantity));

  const areaSqCm = (clampedWidth * clampedHeight) / 100;
  const material =
    product.materials.find((m) => m.id === materialId) ?? product.materials[0];
  const materialMultiplier = material ? material.multiplier : 1;

  const baseUnitPrice = round2(areaSqCm * product.ratePerSqCm * materialMultiplier);

  // Find highest applicable volume tier
  const sortedTiers = [...product.volumeTiers].sort((a, b) => b.minQty - a.minQty);
  const activeTier = sortedTiers.find((t) => safeQty >= t.minQty) ?? {
    minQty: 1,
    discountPercent: 0,
  };

  const discountedUnitPrice = round2(
    baseUnitPrice * (1 - activeTier.discountPercent / 100)
  );

  const rawPrintTotal = round2(baseUnitPrice * safeQty);
  const discountedPrintTotal = round2(discountedUnitPrice * safeQty);
  const discountAmount = round2(rawPrintTotal - discountedPrintTotal);

  const subtotal = round2(discountedPrintTotal + product.baseSetupFee);
  const taxAmount = round2(subtotal * TAX_RATE);
  const totalAmount = round2(subtotal + taxAmount);

  return {
    areaSqCm: round2(areaSqCm),
    baseUnitPrice,
    discountPercent: activeTier.discountPercent,
    discountedUnitPrice,
    setupFee: product.baseSetupFee,
    subtotal,
    discountAmount,
    taxRate: TAX_RATE,
    taxAmount,
    totalAmount,
    currency: 'INR',
    appliedTierMinQty: activeTier.minQty,
  };
}

/**
 * Builds a Xero-ready invoice payload (§05 & §14) for clean accounting export.
 */
export function buildXeroOrderPayload(params: {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  productName: string;
  configSummary: string;
  quantity: number;
  pricing: PricingBreakdown;
}) {
  return {
    Type: 'ACCREC',
    Contact: {
      Name: params.customerName || params.customerEmail,
      EmailAddress: params.customerEmail,
    },
    Date: new Date().toISOString().split('T')[0],
    Reference: params.orderNumber,
    CurrencyCode: params.pricing.currency,
    LineAmountTypes: 'Exclusive',
    LineItems: [
      {
        Description: `${params.productName} (${params.configSummary})`,
        Quantity: params.quantity,
        UnitAmount: params.pricing.discountedUnitPrice,
        AccountCode: '200',
        TaxType: 'OUTPUT2',
      },
      ...(params.pricing.setupFee > 0
        ? [
            {
              Description: 'Pre-press & Machine Setup Fee',
              Quantity: 1,
              UnitAmount: params.pricing.setupFee,
              AccountCode: '200',
              TaxType: 'OUTPUT2',
            },
          ]
        : []),
    ],
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
