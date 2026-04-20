"use client";

import { useCallback, useEffect, useState } from "react";

type Summary = {
  termId: string;
  feeAmount: number;
  totalStudents: number;
  paidCount: number;
  unpaidCount: number;
  pendingPayments: number;
  rejectedPayments: number;
};

type Item = { admissionNo: string; firstName: string; lastName: string; classroomName: string; paid: boolean };

export default function CashierReportsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [paid, setPaid] = useState<Item[]>([]);
  const [unpaid, setUnpaid] = useState<Item[]>([]);

  const load = useCallback(async () => {
    const s = await fetch("/api/cashier/reports/summary", { cache: "no-store" }).then((r) => r.json());
    if (s.ok) setSummary(s.data);

    const p = await fetch("/api/cashier/reports/paid-unpaid?status=PAID", { cache: "no-store" }).then((r) => r.json());
    if (p.ok) setPaid(p.data.items);

    const u = await fetch("/api/cashier/reports/paid-unpaid?status=UNPAID", { cache: "no-store" }).then((r) => r.json());
    if (u.ok) setUnpaid(u.data.items);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Reports</h2>
        <p className="mt-1 text-sm text-zinc-600">Paid/unpaid overview (active term).</p>

        {summary ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-zinc-50 p-4">
              <div className="text-xs text-zinc-600">Fee</div>
              <div className="mt-1 text-lg font-semibold text-zinc-900">₦{summary.feeAmount.toLocaleString()}</div>
            </div>
            <div className="rounded-xl border bg-zinc-50 p-4">
              <div className="text-xs text-zinc-600">Students</div>
              <div className="mt-1 text-lg font-semibold text-zinc-900">{summary.totalStudents}</div>
            </div>
            <div className="rounded-xl border bg-emerald-50 p-4">
              <div className="text-xs text-emerald-900/70">Paid</div>
              <div className="mt-1 text-lg font-semibold text-emerald-900">{summary.paidCount}</div>
            </div>
            <div className="rounded-xl border bg-amber-50 p-4">
              <div className="text-xs text-amber-900/70">Unpaid</div>
              <div className="mt-1 text-lg font-semibold text-amber-900">{summary.unpaidCount}</div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">Loading…</div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <a className="h-9 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800" href="/api/cashier/reports/export?status=PAID">
            Export paid CSV
          </a>
          <a className="h-9 rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50" href="/api/cashier/reports/export?status=UNPAID">
            Export unpaid CSV
          </a>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Unpaid students</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b text-xs text-zinc-600">
              <tr>
                <th className="py-2 pr-4">Admission No</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Class</th>
              </tr>
            </thead>
            <tbody>
              {unpaid.map((s) => (
                <tr key={s.admissionNo} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-mono text-xs">{s.admissionNo}</td>
                  <td className="py-2 pr-4">{s.firstName} {s.lastName}</td>
                  <td className="py-2 pr-4">{s.classroomName}</td>
                </tr>
              ))}
              {!unpaid.length ? (
                <tr><td className="py-3 text-zinc-600" colSpan={3}>No unpaid students.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Paid students</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b text-xs text-zinc-600">
              <tr>
                <th className="py-2 pr-4">Admission No</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Class</th>
              </tr>
            </thead>
            <tbody>
              {paid.map((s) => (
                <tr key={s.admissionNo} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-mono text-xs">{s.admissionNo}</td>
                  <td className="py-2 pr-4">{s.firstName} {s.lastName}</td>
                  <td className="py-2 pr-4">{s.classroomName}</td>
                </tr>
              ))}
              {!paid.length ? (
                <tr><td className="py-3 text-zinc-600" colSpan={3}>No paid students.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

