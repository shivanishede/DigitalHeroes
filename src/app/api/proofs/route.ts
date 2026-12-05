import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthContext } from '@/lib/auth/roles';
import { sendTransactionalEmail } from '@/lib/notifications/email';

/**
 * POST /api/proofs — Admin uploads a new versioned proof (v1, v2, ...)
 */
export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (ctx.role !== 'admin') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { orderId, fileUrl } = await request.json();
  if (!orderId || !fileUrl) {
    return NextResponse.json(
      { error: 'orderId and fileUrl are required' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from('proofs')
    .select('version')
    .eq('order_id', orderId)
    .order('version', { ascending: false })
    .limit(1);

  const nextVersion = (existing?.[0]?.version ?? 0) + 1;

  const { data: proof, error } = await supabase
    .from('proofs')
    .insert({
      order_id: orderId,
      version: nextVersion,
      file_url: fileUrl,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from('orders')
    .update({ status: 'proof', updated_at: new Date().toISOString() })
    .eq('id', orderId);

  await sendTransactionalEmail({
    to: ctx.email ?? 'customer@digitalheroes.co.in',
    subject: `New Proof v${nextVersion} Ready for Review`,
    text: `Proof v${nextVersion} has been uploaded for your order. Please review and approve it in your dashboard.`,
  });

  return NextResponse.json({ proof }, { status: 201 });
}

/**
 * PATCH /api/proofs — Customer approves proof or requests changes (§08 Approval Gate)
 */
export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { proofId, action, customerNotes } = await request.json();
  if (!proofId || !['approve', 'request_changes'].includes(action)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const supabase = await createClient();
  const updatePayload =
    action === 'approve'
      ? {
          status: 'approved',
          approved_by: ctx.userId,
          approved_at: new Date().toISOString(),
          customer_notes: customerNotes ?? null,
        }
      : {
          status: 'changes_requested',
          customer_notes: customerNotes ?? 'Revision requested',
        };

  const { data: proof, error } = await supabase
    .from('proofs')
    .update(updatePayload)
    .eq('id', proofId)
    .select()
    .single();

  if (error || !proof) {
    return NextResponse.json(
      { error: error?.message ?? 'Proof update failed' },
      { status: 500 }
    );
  }

  if (action === 'approve') {
    await supabase
      .from('orders')
      .update({ status: 'production', updated_at: new Date().toISOString() })
      .eq('id', proof.order_id);

    // Approval Gate: unlock production outputs only once a proof is approved
    await supabase
      .from('production_outputs')
      .update({ unlocked: true })
      .eq('order_id', proof.order_id);
  }

  await sendTransactionalEmail({
    to: ctx.email ?? 'production@digitalheroes.co.in',
    subject:
      action === 'approve'
        ? `Proof v${proof.version} Approved`
        : `Proof v${proof.version} Changes Requested`,
    text:
      action === 'approve'
        ? `Proof v${proof.version} was approved and unlocked for production.`
        : `Changes requested on proof v${proof.version}: ${customerNotes ?? ''}`,
  });

  return NextResponse.json({ proof });
}
