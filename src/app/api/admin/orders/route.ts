import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthContext } from '@/lib/auth/roles';
import { sendTransactionalEmail } from '@/lib/notifications/email';

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (ctx.role !== 'admin') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { orderId, status, isArchived } = await request.json();
  if (!orderId) {
    return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (status) updates.status = status;
  if (typeof isArchived === 'boolean') updates.is_archived = isArchived;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('orders')
    .update(updates)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (status === 'completed' && data) {
    await sendTransactionalEmail({
      to: data.xero_payload?.Contact?.EmailAddress ?? ctx.email ?? 'customer@digitalheroes.co.in',
      subject: `Order Completed: ${data.order_number}`,
      text: `Your Digital Heroes order ${data.order_number} is now completed and ready for dispatch.`,
    });
  }

  return NextResponse.json({ order: data });
}
