'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  FileOutput,
  Lock,
  Search,
} from 'lucide-react';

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
  proofs: { id: string; version: number; status: string }[];
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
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

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!showArchived && o.is_archived) return false;
      if (showArchived && !o.is_archived) return false;
      if (stageFilter !== 'all' && o.status !== stageFilter) return false;
      if (
        search &&
        !o.order_number.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [orders, search, stageFilter, showArchived]);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total_amount ?? 0), 0),
    [orders]
  );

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
    }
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

      {message && (
        <div className="p-3 rounded bg-[var(--color-surface-muted)] border border-[var(--color-border)] font-mono text-xs">
          {message}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--color-ink-muted)]" />
          <input
            type="text"
            placeholder="Search by Order #..."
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
          return (
            <div
              key={order.id}
              className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5 flex flex-wrap items-center justify-between gap-4"
            >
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
                  Total: ₹{Number(order.total_amount).toFixed(2)}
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
          );
        })}
      </div>
    </div>
  );
}
