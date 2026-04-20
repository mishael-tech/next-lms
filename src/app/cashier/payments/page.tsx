"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReviewButtons } from "@/app/cashier/payments/review-buttons";

type Payment = {
  id: string;
  amount: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reference: string;
  proofUrl: string | null;
  notes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: { email: string } | null;
  student: { admissionNo: string; firstName: string; lastName: string };
  term: { name: string; academicSession: { name: string } };
};

type Tx = { id: string; action: string; createdAt: string; actor: { email: string; role: string } | null; meta: unknown };

export default function CashierPaymentsPage() {
  const [status, setStatus] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [tx, setTx] = useState<Tx[]>([]);

  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / 25)), [total]);

  const load = useCallback(async () => {
    setLoading(true);
    const url = new URL(window.location.origin + "/api/cashier/payments");
    url.searchParams.set("status", status);
    url.searchParams.set("q", q);
    url.searchParams.set("page", String(page));
    const res = await fetch(url.toString(), { cache: "no-store" });
    const json = (await res.json()) as { ok: boolean; data?: { items: Payment[]; total: number } };
    if (json.ok && json.data) {
      setItems(json.data.items);
      setTotal(json.data.total);
    }
    setLoading(false);
  }, [page, q, status]);

  async function loadTx(paymentId: string) {
    setSelectedPaymentId(paymentId);
    const url = new URL(window.location.origin + "/api/cashier/transactions");
    url.searchParams.set("paymentId", paymentId);
    const res = await fetch(url.toString(), { cache: "no-store" });
    const json = (await res.json()) as { ok: boolean; data?: { items: Tx[] } };
    if (json.ok && json.data) setTx(json.data.items);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Payments</h2>
        <p className="mt-1 text-sm text-zinc-600">Search, review, and audit payment verification.</p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as "ALL" | "PENDING" | "APPROVED" | "REJECTED");
            }}
            className="h-10 rounded-lg border px-3 text-sm"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All</option>
          </select>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by reference, admission no, name…"
            className="h-10 flex-1 rounded-lg border px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
          <button
            onClick={() => { setPage(1); void load(); }}
            className="h-10 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Search
          </button>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-zinc-900">Results</div>
          <div className="text-xs text-zinc-600">
            Page {page} / {pageCount} • {total} total
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">Loading…</div>
          ) : items.length ? (
            items.map((p) => (
              <div key={p.id} className="rounded-xl border p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900">
                      ₦{p.amount.toLocaleString()} • <span className="font-mono text-xs">{p.reference}</span>{" "}
                      <span className="ml-2 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">{p.status}</span>
                    </div>
                    <div className="mt-1 text-xs text-zinc-600">
                      {p.student.firstName} {p.student.lastName} ({p.student.admissionNo}) • {p.term.academicSession.name} • {p.term.name}
                    </div>
                    <div className="mt-1 text-xs text-zinc-500">
                      Submitted {new Date(p.createdAt).toLocaleString()}
                      {p.reviewedAt ? ` • Reviewed ${new Date(p.reviewedAt).toLocaleString()} by ${p.reviewedBy?.email ?? "—"}` : ""}
                    </div>
                    {p.proofUrl ? (
                      <a className="mt-2 inline-block text-sm font-medium text-zinc-900 underline underline-offset-4" href={p.proofUrl} target="_blank" rel="noreferrer">
                        View proof
                      </a>
                    ) : null}
                    <div className="mt-2">
                      <button onClick={() => void loadTx(p.id)} className="text-xs font-medium text-zinc-900 underline underline-offset-4">
                        View transaction log
                      </button>
                    </div>
                  </div>

                  {p.status === "PENDING" ? <ReviewButtons paymentId={p.id} /> : null}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No payments.</div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="h-9 rounded-lg border px-3 text-sm disabled:opacity-50">
            Prev
          </button>
          <button disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} className="h-9 rounded-lg border px-3 text-sm disabled:opacity-50">
            Next
          </button>
        </div>
      </section>

      {selectedPaymentId ? (
        <section className="rounded-2xl border bg-white p-5">
          <div className="text-sm font-semibold text-zinc-900">Transaction log</div>
          <div className="mt-2 text-xs text-zinc-600">Payment: <span className="font-mono">{selectedPaymentId}</span></div>
          <div className="mt-4 space-y-2">
            {tx.length ? (
              tx.map((t) => (
                <div key={t.id} className="rounded-xl border bg-zinc-50 p-3 text-sm">
                  <div className="font-medium text-zinc-900">{t.action}</div>
                  <div className="mt-1 text-xs text-zinc-600">{new Date(t.createdAt).toLocaleString()} • {t.actor ? `${t.actor.email} (${t.actor.role})` : "system"}</div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border bg-zinc-50 p-3 text-sm text-zinc-700">No transactions.</div>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}

