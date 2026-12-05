import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthContext } from '@/lib/auth/roles';
import { PARAMETER_PRODUCTS } from '@/lib/catalogue/divisions';
import { mergeCsvRows } from '@/lib/print-engine/csvMerge';

/**
 * POST /api/production/generate — Server-side print & CSV merge engine (§07).
 * Strictly Admin-only and gated by Proof Approval (§08).
 */
export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (ctx.role !== 'admin') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { orderId } = await request.json();
  if (!orderId) {
    return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
  }

  const supabase = await createClient();

  // 1. Verify Approval Gate
  const { data: approvedProof } = await supabase
    .from('proofs')
    .select('id, version')
    .eq('order_id', orderId)
    .eq('status', 'approved')
    .limit(1)
    .single();

  if (!approvedProof) {
    return NextResponse.json(
      { error: 'Approval gate locked: no approved proof for this order.' },
      { status: 409 }
    );
  }

  // 2. Fetch order & items
  const { data: order } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const firstItem = order.order_items?.[0];
  const product =
    PARAMETER_PRODUCTS.find((p) => p.id === firstItem?.product_id) ??
    PARAMETER_PRODUCTS[0];

  const dateStamp = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const directoryName = `${order.order_number}_${product.division}_${dateStamp}_Output`;

  // 3. Run CSV variable-data merge if csv_data is present
  const csvRows = Array.isArray(firstItem?.csv_data) ? firstItem.csv_data : [];
  const mergedManifest =
    csvRows.length > 0
      ? mergeCsvRows({
          orderNumber: order.order_number,
          rows: csvRows,
          placeholderWidthMm:
            (firstItem?.config?.widthMm ?? product.defaultWidthMm) -
            product.safeMarginMm * 2,
          rules: product.fittingRules,
        })
      : [];

  const pdfPath = `${directoryName}/${order.order_number}_print_ready_${product.dpi}dpi.pdf`;
  const pngPath = `${directoryName}/${order.order_number}_preview_${product.dpi}dpi.png`;
  const csvBundlePath =
    mergedManifest.length > 0
      ? `${directoryName}/${order.order_number}_csv_merge_manifest.json`
      : null;

  const { data: output, error } = await supabase
    .from('production_outputs')
    .upsert(
      {
        order_id: orderId,
        directory_name: directoryName,
        pdf_path: pdfPath,
        png_path: pngPath,
        csv_bundle_path: csvBundlePath,
        unlocked: true,
        generated_at: new Date().toISOString(),
      },
      { onConflict: 'order_id' }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    output,
    mergedRowCount: mergedManifest.length,
    mergedManifest,
  });
}
