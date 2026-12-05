import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthContext } from '@/lib/auth/roles';
import { PARAMETER_PRODUCTS } from '@/lib/catalogue/divisions';
import {
  buildXeroOrderPayload,
  calculateDynamicPrice,
} from '@/lib/pricing/engine';
import { sendTransactionalEmail } from '@/lib/notifications/email';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();
  const selectFields =
    ctx.role === 'admin'
      ? '*, order_items(*), proofs(*), production_outputs(*)'
      : '*, order_items(*), proofs(*)';
  const query = supabase
    .from('orders')
    .select(selectFields)
    .order('created_at', { ascending: false });

  if (ctx.role !== 'admin') {
    query.eq('user_id', ctx.userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ orders: data });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.userId || !ctx.email) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await request.json();
  const { productSlug, config, designId, csvData } = body;

  const product = PARAMETER_PRODUCTS.find((p) => p.slug === productSlug);
  if (!product) {
    return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
  }

  const pricing = calculateDynamicPrice({
    product,
    widthMm: config.widthMm,
    heightMm: config.heightMm,
    materialId: config.materialId,
    orientation: config.orientation ?? 'landscape',
    quantity: config.quantity ?? 1,
  });

  const orderNumber = `DH-${Date.now().toString().slice(-6)}`;
  const xeroPayload = buildXeroOrderPayload({
    orderNumber,
    customerEmail: ctx.email,
    customerName: ctx.email,
    productName: product.name,
    configSummary: `${config.widthMm}x${config.heightMm}mm · ${config.materialId}`,
    quantity: config.quantity,
    pricing,
  });

  const supabase = await createClient();
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: ctx.userId,
      status: 'order',
      subtotal: pricing.subtotal,
      discount_amount: pricing.discountAmount,
      tax_amount: pricing.taxAmount,
      total_amount: pricing.totalAmount,
      currency: pricing.currency,
      payment_status: 'paid',
      xero_payload: xeroPayload,
    })
    .select()
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: orderErr?.message ?? 'Order creation failed' },
      { status: 500 }
    );
  }

  await supabase.from('order_items').insert({
    order_id: order.id,
    product_id: product.id,
    design_id: designId ?? null,
    config,
    unit_price: pricing.discountedUnitPrice,
    quantity: config.quantity,
    line_total: pricing.subtotal,
    csv_data: csvData ?? null,
  });

  await sendTransactionalEmail({
    to: ctx.email,
    subject: `Order Confirmed: ${orderNumber}`,
    text: `Your Digital Heroes order ${orderNumber} (${product.name}) has been received. Total: INR ${pricing.totalAmount.toFixed(2)}.`,
  });

  return NextResponse.json({ order }, { status: 201 });
}
