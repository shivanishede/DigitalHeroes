'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  FileOutput,
  Lock,
  Search,
} from 'lucide-react';
import { DIVISIONS, PARAMETER_PRODUCTS } from '@/lib/catalogue/divisions';

const STAGES = [
  'quote',
  'order',
  'artwork',
  'proof',
  'production',
  'completed',
] as const;

interface AdminOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  is_archived: boolean;
  created_at: string;
  xero_payload?: { Contact?: { EmailAddress?: string; Name?: string } };
  order_items?: { product_id: string }[];
  proofs: { id: string; version: number; status: string }[];
  production_outputs?: {
    directory_name: string;
    pdf_path: string | null;
    png_path: string | null;
    csv_bundle_path: string | null;
    unlocked: boolean;
  } | null;
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [showArchived, setShowArchived] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadOrders = async () => {
    const res = await fetch('/api/orders');
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const getOrderDivision = (order: AdminOrder): string => {
    const prodId = order.order_items?.[0]?.product_id;
    const prod = PARAMETER_PRODUCTS.find((p) => p.id === prodId);
    return prod?.division ?? 'unknown';
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!showArchived && o.is_archived) return false;
      if (showArchived && !o.is_archived) return false;
      if (stageFilter !== 'all' && o.status !== stageFilter) return false;
      if (divisionFilter !== 'all' && getOrderDivision(o) !== divisionFilter) {
        return false;
      }
      if (dateFilter && !o.created_at.startsWith(dateFilter)) {
        return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const customerEmail =
          o.xero_payload?.Contact?.EmailAddress?.toLowerCase() ?? '';
        const matchesOrder = o.order_number.toLowerCase().includes(q);
        const matchesCustomer = customerEmail.includes(q);
        if (!matchesOrder && !matchesCustomer) return false;
      }
      return true;
    });
  }, [orders, search, stageFilter, divisionFilter, dateFilter, showArchived]);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total_amount ?? 0), 0),
    [orders]
  );

  const divisionThroughput = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of DIVISIONS) counts[d.id] = 0;
    for (const o of orders) {
      const div = getOrderDivision(o);
      if (counts[div] !== undefined) counts[div] += 1;
    }
    return counts;
  }, [orders]);

  const updateOrder = async (
    orderId: string,
    patch: { status?: string; isArchived?: boolean }
  ) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, ...patch }),
    });
    if (res.ok) {
      setMessage('Order updated.');
      loadOrders();
    }
  };

  const generateProductionOutput = async (orderId: string) => {
    setMessage(null);
    const res = await fetch('/api/production/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error ?? 'Failed to generate output.');
    } else {
      setMessage(
        `Generated ${data.output.directory_name} (${data.mergedRowCount} CSV rows).`
      );
      loadOrders();
    }
  };

  const downloadOutputManifest = (path: string) => {
    const blob = new Blob([`Production file reference: ${path}\n`], {
      type: 'text/plain',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = path.split('/').pop() ?? 'production-file.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[var(--color-border)] pb-6">
        <span className="font-mono text-xs uppercase tracking-widest text-[var(--color-ink-muted)]">
          § 11 · Production Dashboard
        </span>
        <h1 className="font-display text-3xl font-bold mt-1">
          Internal Job Pipeline
        </h1>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5">
          <span className="font-mono text-xs uppercase text-[var(--color-ink-muted)]">
            Total Orders
          </span>
          <p className="font-mono text-2xl font-bold mt-1">{orders.length}</p>
        </div>
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5">
          <span className="font-mono text-xs uppercase text-[var(--color-ink-muted)]">
            Total Revenue
          </span>
          <p className="font-mono text-2xl font-bold mt-1">
            ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5">
          <span className="font-mono text-xs uppercase text-[var(--color-ink-muted)]">
            Active Queue
          </span>
          <p className="font-mono text-2xl font-bold mt-1">
            {orders.filter((o) => !o.is_archived).length}
          </p>
        </div>
      </div>

      {/* Product-Family Throughput */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-4">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)] block mb-3">
          Product-Family Throughput
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {DIVISIONS.map((d) => (
            <div
              key={d.id}
              className="p-2.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)]"
            >
              <span className="font-mono text-[10px] text-[var(--color-ink-muted)] block truncate">
                {d.name}
              </span>
              <span className="font-mono text-lg font-bold">
                {divisionThroughput[d.id] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded bg-[var(--color-surface-muted)] border border-[var(--color-border)] font-mono text-xs">
          {message}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--color-ink-muted)]" />
          <input
            type="text"
            placeholder="Search Order # or Customer email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-mono"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-mono uppercase"
        >
          <option value="all">All Stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value)}
          className="px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-mono"
        >
          <option value="all">All Divisions</option>
          {DIVISIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-mono"
        />

        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-mono ${
            showArchived
              ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)]'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          {showArchived ? 'Viewing Archive' : 'View Archive'}
        </button>
      </div>

      {/* Job Queue */}
      <div className="space-y-3">
        {filteredOrders.map((order) => {
          const isApproved = order.proofs?.some((p) => p.status === 'approved');
          const out = order.production_outputs;
          return (
            <div
              key={order.id}
              className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-sm">
                      {order.order_number}
                    </span>
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        <CheckCircle2 className="w-3 h-3" /> Proof Approved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        <Lock className="w-3 h-3" /> Proof Locked
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                    {order.xero_payload?.Contact?.EmailAddress ?? 'Customer'} · Total: ₹
                    {Number(order.total_amount).toFixed(2)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      updateOrder(order.id, { status: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-xs uppercase"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => generateProductionOutput(order.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--color-accent)] text-white text-xs font-mono hover:bg-[var(--color-accent-hover)]"
                  >
                    <FileOutput className="w-3.5 h-3.5" /> Generate Output
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateOrder(order.id, { isArchived: !order.is_archived })
                    }
                    className="px-2.5 py-1.5 rounded border border-[var(--color-border)] text-xs font-mono hover:border-[var(--color-ink)]"
                  >
                    {order.is_archived ? 'Unarchive' : 'Archive'}
                  </button>
                </div>
              </div>

              {out?.unlocked && (
                <div className="pt-2 border-t border-[var(--color-border)] flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="text-[var(--color-forest)] font-semibold">
                    {out.directory_name}:
                  </span>
                  {out.pdf_path && (
                    <button
                      type="button"
                      onClick={() => downloadOutputManifest(out.pdf_path!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-ink)]"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  )}
                  {out.png_path && (
                    <button
                      type="button"
                      onClick={() => downloadOutputManifest(out.png_path!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-ink)]"
                    >
                      <Download className="w-3 h-3" /> PNG
                    </button>
                  )}
                  {out.csv_bundle_path && (
                    <button
                      type="button"
                      onClick={() => downloadOutputManifest(out.csv_bundle_path!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-ink)]"
                    >
                      <Download className="w-3 h-3" /> CSV Bundle
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
