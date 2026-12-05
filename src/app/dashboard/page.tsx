'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  FileCheck,
  LogOut,
  Plus,
  RefreshCw,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { PARAMETER_PRODUCTS } from '@/lib/catalogue/divisions';

interface ProofRecord {
  id: string;
  version: number;
  file_url: string;
  status: 'pending' | 'changes_requested' | 'approved';
  customer_notes: string | null;
}

interface OrderRecord {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
  xero_payload: Record<string, unknown>;
  proofs: ProofRecord[];
}

interface SavedDesignRecord {
  id: string;
  product_id: string;
  name: string;
  config: {
    widthMm: number;
    heightMm: number;
    materialId: string;
    orientation: 'portrait' | 'landscape';
    quantity: number;
  };
  created_at: string;
}

export default function CustomerDashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string>('');
  const [role, setRole] = useState<string>('customer');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [designs, setDesigns] = useState<SavedDesignRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [noteByProof, setNoteByProof] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setEmail(user.email ?? '');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    if (profile?.role) {
      setRole(profile.role);
    }

    const [ordersRes, designsRes] = await Promise.all([
      fetch('/api/orders'),
      fetch('/api/designs'),
    ]);

    if (ordersRes.ok) {
      const oData = await ordersRes.json();
      setOrders(oData.orders ?? []);
    }
    if (designsRes.ok) {
      const dData = await designsRes.json();
      setDesigns(dData.designs ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  const handleProofAction = async (
    proofId: string,
    action: 'approve' | 'request_changes'
  ) => {
    setStatusMsg(null);
    const res = await fetch('/api/proofs', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proofId,
        action,
        customerNotes: noteByProof[proofId] ?? '',
      }),
    });
    if (res.ok) {
      setStatusMsg(
        action === 'approve'
          ? 'Proof approved — order moved to production.'
          : 'Change request logged.'
      );
      loadData();
    }
  };

  const handleOneClickReorder = async (design: SavedDesignRecord) => {
    setStatusMsg(null);
    const product =
      PARAMETER_PRODUCTS.find((p) => p.id === design.product_id) ??
      PARAMETER_PRODUCTS[0];
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productSlug: product.slug,
        config: design.config,
        designId: design.id,
      }),
    });
    if (res.ok) {
      setStatusMsg(`Reordered "${design.name}" successfully.`);
      loadData();
    }
  };

  const downloadInvoice = (order: OrderRecord) => {
    const xero = order.xero_payload as {
      Contact?: { Name?: string; EmailAddress?: string };
      Date?: string;
      CurrencyCode?: string;
      LineItems?: { Description?: string; Quantity?: number; UnitAmount?: number }[];
    };
    const lineItems = xero?.LineItems ?? [];
    const rowsHtml = lineItems
      .map(
        (li) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;">${li.Description ?? ''}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${li.Quantity ?? 1}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">₹${Number(li.UnitAmount ?? 0).toFixed(2)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">₹${(Number(li.Quantity ?? 1) * Number(li.UnitAmount ?? 0)).toFixed(2)}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${order.order_number}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #121417; padding: 40px; max-width: 720px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #121417; padding-bottom: 16px; margin-bottom: 24px; }
    .meta { font-size: 13px; color: #555A64; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; border-bottom: 1px solid #121417; padding-bottom: 8px; font-size: 11px; text-transform: uppercase; }
    .total { margin-top: 24px; text-align: right; font-size: 18px; font-weight: 700; }
    @media print { body { padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <strong style="font-size:20px;">DIGITAL HEROES</strong>
      <div style="font-size:12px;color:#555A64;">Tax Invoice / Receipt</div>
    </div>
    <div style="text-align:right;font-size:13px;">
      <div><strong>${order.order_number}</strong></div>
      <div>Date: ${xero?.Date ?? new Date(order.created_at).toISOString().split('T')[0]}</div>
    </div>
  </div>
  <div class="meta">
    <div><strong>Billed To:</strong> ${xero?.Contact?.Name ?? email}</div>
    <div><strong>Status:</strong> ${order.status.toUpperCase()}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="total">Total (Incl. 18% GST/VAT): ₹${Number(order.total_amount).toFixed(2)}</div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=800,height=900');
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
            § 10 · Customer Dashboard
          </span>
          <h1 className="font-display text-3xl font-bold mt-1">
            Your Print Account
          </h1>
          <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-ink-muted)] mt-1">
            <User className="w-3.5 h-3.5" /> {email || 'Loading...'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--color-forest)] text-white text-xs font-semibold hover:opacity-90"
            >
              Admin Dashboard
            </Link>
          )}
          <Link
            href="/designer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)]"
          >
            <Plus className="w-3.5 h-3.5" /> New Design
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[var(--color-border)] text-xs font-mono hover:border-[var(--color-ink)]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-800">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <p className="font-mono text-xs text-[var(--color-ink-muted)]">
          Loading account data...
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Orders & Active Proofs */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-bold">
              Order History &amp; Active Proofs
            </h2>
            {orders.length === 0 ? (
              <div className="p-6 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-[var(--color-ink-muted)]">
                No orders yet. Configure a job or save a design to place your
                first order.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold">
                        {order.order_number}
                      </span>
                      <span className="ml-2 font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-[var(--color-surface-muted)]">
                        {order.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold">
                        ₹{Number(order.total_amount).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadInvoice(order)}
                        className="inline-flex items-center gap-1 text-xs font-mono text-[var(--color-accent)] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" /> Invoice
                      </button>
                    </div>
                  </div>

                  {/* Proofs */}
                  {order.proofs && order.proofs.length > 0 && (
                    <div className="border-t border-[var(--color-border)] pt-3 space-y-2.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1">
                        <FileCheck className="w-3.5 h-3.5" /> Proof Versions
                      </span>
                      {order.proofs.map((proof) => (
                        <div
                          key={proof.id}
                          className="p-3 rounded bg-[var(--color-bg)] border border-[var(--color-border)] space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span>
                              v{proof.version} · {proof.status.toUpperCase()}
                            </span>
                            <a
                              href={proof.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-[var(--color-accent)]"
                            >
                              View Proof
                            </a>
                          </div>
                          {proof.status === 'pending' && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <input
                                type="text"
                                placeholder="Optional revision notes..."
                                value={noteByProof[proof.id] ?? ''}
                                onChange={(e) =>
                                  setNoteByProof((prev) => ({
                                    ...prev,
                                    [proof.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-[160px] px-2.5 py-1 rounded border border-[var(--color-border)] bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleProofAction(proof.id, 'request_changes')
                                }
                                className="px-2.5 py-1 rounded border border-[var(--color-border)] text-xs font-mono hover:border-[var(--color-ink)]"
                              >
                                Request Changes
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleProofAction(proof.id, 'approve')
                                }
                                className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[var(--color-forest)] text-white text-xs font-mono"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Saved Designs & 1-Click Reorder */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-xl font-bold">
              Saved Designs (1-Click Reorder)
            </h2>
            {designs.length === 0 ? (
              <div className="p-6 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-[var(--color-ink-muted)]">
                No saved designs yet.
              </div>
            ) : (
              designs.map((design) => (
                <div
                  key={design.id}
                  className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-display font-bold text-sm">
                      {design.name}
                    </h3>
                    <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                      {design.config.widthMm}×{design.config.heightMm}mm ·{' '}
                      {design.config.quantity} units
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOneClickReorder(design)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--color-ink)] text-white text-xs font-mono hover:bg-[var(--color-accent)] transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Reorder
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
