"use client";

import { useActionState } from "react";
import { submitPaymentAction, type PaymentActionState } from "@/app/student/payments/actions";

export function PaymentForm() {
  const [state, action, pending] = useActionState<PaymentActionState, FormData>(submitPaymentAction, {});

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Submit term fee payment</h2>
      <p className="mt-1 text-sm text-zinc-600">Upload proof of payment for cashier verification.</p>

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-1">
          <span className="text-sm font-medium">Amount</span>
          <input
            name="amount"
            type="number"
            min={0}
            required
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>

        <label className="flex flex-col gap-1 sm:col-span-1">
          <span className="text-sm font-medium">Proof (PNG/JPG/WebP)</span>
          <input name="proof" type="file" accept="image/*" required className="h-11 rounded-lg border bg-white px-3 py-2" />
        </label>

        {state.error ? (
          <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {state.error}
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
            {pending ? "Submitting…" : "Submit payment"}
          </button>
        </div>
      </form>
    </section>
  );
}

